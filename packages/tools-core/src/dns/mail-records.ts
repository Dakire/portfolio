// Générateur SPF et DMARC : construit les deux enregistrements, puis les contrôle avec les mêmes analyses que le DNS Lookup
// (comptage récursif des requêtes SPF, autorisation des adresses de rapport) et les compare à ce qui est déjà publié.
import { analyzeDmarc, isDmarcRecord, parseDmarcTags, parseReportUris } from './dmarc.js';
import { orgDomain } from './domain.js';
import { finding, type Finding } from './findings.js';
import { isIPv4, isIPv6 } from './ip.js';
import { RCODE, txtRecords, TYPE, type DnsResult, type Resolver } from './resolver.js';
import { analyzeSpf, isSpfRecord, parseSpf, parseTerm, type SpfNode } from './spf.js';

/**
 * Expéditeurs proposés : seulement ceux dont la documentation demande un include à la racine du domaine. Les services qui envoient
 * avec leur propre adresse de retour (Amazon SES, Mailchimp, SendGrid…) n'y sont pas : l'include consommerait des requêtes pour rien.
 */
export const SENDERS = [
  { id: 'google', name: 'Google Workspace', include: '_spf.google.com' },
  { id: 'microsoft', name: 'Microsoft 365', include: 'spf.protection.outlook.com' },
  { id: 'ovh', name: 'OVHcloud', include: 'mx.ovh.com' },
  { id: 'infomaniak', name: 'Infomaniak', include: 'spf.infomaniak.ch' },
  { id: 'gandi', name: 'Gandi', include: '_mailcust.gandi.net' },
  { id: 'ionos', name: 'IONOS', include: '_spf-eu.ionos.com' },
  { id: 'proton', name: 'Proton Mail', include: '_spf.protonmail.ch' },
  { id: 'fastmail', name: 'Fastmail', include: 'spf.messagingengine.com' },
  { id: 'mailjet', name: 'Mailjet', include: 'spf.mailjet.com' },
  { id: 'zendesk', name: 'Zendesk', include: 'mail.zendesk.com' },
] as const;

const ALLOWED = new Set(['include', 'a', 'mx', 'ip4', 'ip6', 'exists']);
const HOSTNAME = /^(?:[a-z0-9_](?:[a-z0-9_-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/i;

/** Une saisie libre (adresse IP, plage, domaine d'un service ou mécanisme SPF complet) -> mécanisme SPF, ou null. */
export function toMechanism(token: string): string | null {
  const address = token.split('/')[0] ?? '';
  const candidate = isIPv4(address) ? `ip4:${token}` : isIPv6(address) ? `ip6:${token}` : token;
  const term = parseTerm(candidate);
  if (term.kind === 'directive' && ALLOWED.has(term.mechanism) && term.errors.length === 0) {
    // Une plage /0 autoriserait tout Internet
    if (term.qualifier !== '+' || term.cidr4 === 0 || term.cidr6 === 0) return null;
    return candidate.replace(/^\+/, '').toLowerCase();
  }
  return HOSTNAME.test(token) ? `include:${token.toLowerCase()}` : null;
}

/** Saisie libre (espaces, virgules, points-virgules ou lignes) -> mécanismes valides et saisies refusées. */
export function parseSenders(input: string): { terms: string[]; invalid: string[] } {
  const terms = new Set<string>();
  const invalid: string[] = [];
  for (const token of input.split(/[\s,;]+/).filter(Boolean)) {
    const term = toMechanism(token);
    if (term) terms.add(term);
    else invalid.push(token);
  }
  return { terms: [...terms], invalid };
}

/** Enregistrement SPF, ou null si aucun expéditeur n'est indiqué. Les adresses IP passent devant : elles évitent des requêtes DNS. */
export function buildSpf(terms: string[], all: '~all' | '-all'): string | null {
  const unique = [...new Set(terms)];
  if (unique.length === 0) return null;
  const isIp = (t: string) => /^ip[46]:/.test(t);
  return ['v=spf1', ...unique.filter(isIp), ...unique.filter((t) => !isIp(t)), all].join(' ');
}

/** SPF d'un domaine qui n'envoie aucun e-mail (RFC 7208 §10.1.2). */
export const NO_MAIL_SPF = 'v=spf1 -all';

export type Policy = 'none' | 'quarantine' | 'reject';
export interface DmarcOptions {
  policy: Policy;
  /** Politique des sous-domaines ; absente : la même que le domaine. */
  subdomains?: Policy | undefined;
  /** Adresses qui reçoivent les rapports agrégés, déjà validées. */
  reports?: string[];
  /** Mode test (t=y, RFC 9989) : sans effet avec p=none. */
  test?: boolean;
  strict?: boolean;
}

export function buildDmarc({
  policy,
  subdomains,
  reports = [],
  test,
  strict,
}: DmarcOptions): string {
  const tags = ['v=DMARC1', `p=${policy}`];
  if (subdomains && subdomains !== policy) tags.push(`sp=${subdomains}`);
  if (strict) tags.push('adkim=s', 'aspf=s');
  if (test && policy !== 'none') tags.push('t=y');
  if (reports.length) tags.push(`rua=${reports.map((r) => `mailto:${r}`).join(',')}`);
  return tags.join('; ');
}

/** Adresses de rapport saisies -> adresses valides et saisies refusées. */
export function parseReportAddresses(input: string): { addresses: string[]; invalid: string[] } {
  const addresses = new Set<string>();
  const invalid: string[] = [];
  for (const token of input.split(/[\s,;]+/).filter(Boolean)) {
    const [uri] = parseReportUris(`mailto:${token.replace(/^mailto:/i, '')}`);
    if (uri?.valid && uri.address) addresses.add(uri.address);
    else invalid.push(token);
  }
  return { addresses: [...addresses], invalid };
}

/** Noms à saisir dans la zone DNS : « @ » et « _dmarc », ou relatifs au domaine principal pour un sous-domaine. */
export function hostLabels(domain: string): { spf: string; dmarc: string } {
  const org = domain ? orgDomain(domain) : '';
  if (domain === org) return { spf: '@', dmarc: '_dmarc' };
  const label = domain.slice(0, -org.length - 1);
  return { spf: label, dmarc: `_dmarc.${label}` };
}

/** Une chaîne TXT est limitée à 255 octets : au-delà, la valeur s'écrit en plusieurs chaînes entre guillemets. */
export const txtChunks = (record: string): string =>
  (record.match(/.{1,255}/g) ?? []).map((part) => `"${part}"`).join(' ');

/** Mécanismes SPF d'un enregistrement, sous une forme comparable (« all » et exp exclus, redirect compris). */
const senderTerms = (record: string): string[] =>
  parseSpf(record).terms.flatMap((t) => {
    if (t.kind === 'modifier') return t.name === 'redirect' ? [t.raw.toLowerCase()] : [];
    if (t.kind === 'directive' && t.mechanism !== 'all' && !t.unknown)
      return [t.raw.replace(/^\+/, '').toLowerCase()];
    return [];
  });

export interface TermCost {
  term: string;
  lookups: number;
}

const ownLookups = (node: SpfNode): number =>
  node.terms.reduce((n, t) => {
    if (t.kind === 'directive')
      return n + (['include', 'a', 'mx', 'ptr', 'exists'].includes(t.mechanism) ? 1 : 0);
    return (
      n +
      (node.children.some((c) => c.via === 'redirect') &&
      t.kind === 'modifier' &&
      t.name === 'redirect'
        ? 1
        : 0)
    );
  }, 0) + node.children.reduce((n, c) => n + ownLookups(c), 0);

/** Requêtes DNS consommées par chaque mécanisme de l'enregistrement, include imbriqués compris. */
export const lookupCosts = (tree: SpfNode): TermCost[] =>
  tree.terms.flatMap((t) => {
    if (t.kind !== 'directive' || t.mechanism === 'all') return [];
    if (t.mechanism.startsWith('ip')) return [{ term: t.raw, lookups: 0 }];
    const child =
      t.mechanism === 'include'
        ? tree.children.find((c) => c.domain === t.value?.toLowerCase())
        : undefined;
    return [{ term: t.raw, lookups: 1 + (child ? ownLookups(child) : 0) }];
  });

const RANK: Record<string, number> = { none: 0, quarantine: 1, reject: 2 };

export interface MailReview {
  lookups: number;
  costs: TermCost[];
  spf: Finding[];
  dmarc: Finding[];
  published: { spf: string[]; dmarc: string[] };
  /** Expéditeurs du SPF publié absents du nouveau. */
  lost: string[];
}

/** Contrôle les deux enregistrements proposés pour `domain` dans le DNS réel. */
export async function reviewMailRecords({
  domain,
  spf,
  dmarc,
  resolver,
}: {
  domain: string;
  spf: string;
  dmarc: string;
  resolver: Resolver;
}): Promise<MailReview> {
  const name = `_dmarc.${domain}`;
  // L'analyse DMARC attend une réponse DNS : on lui donne celle que le domaine fera une fois l'enregistrement publié
  const planned: DnsResult = {
    name,
    qtype: TYPE.TXT,
    status: RCODE.NOERROR,
    ad: false,
    endpoint: '',
    answers: [{ name, type: TYPE.TXT, ttl: 0, data: dmarc }],
    authority: [],
  };
  const [root, current, spfReport, dmarcReport] = await Promise.all([
    resolver.query(domain, 'TXT'),
    resolver.query(name, 'TXT'),
    analyzeSpf({ domain, texts: [spf], resolver }),
    analyzeDmarc({ domain, first: planned, resolver }),
  ]);
  // Un échec du serveur DNS ne dit pas « rien n'est publié »
  for (const r of [root, current])
    if (r.status !== RCODE.NOERROR && r.status !== RCODE.NXDOMAIN)
      throw new Error(`Réponse DNS ${r.status} pour ${r.name}`);

  const published = {
    spf: txtRecords(root)
      .map((r) => r.text)
      .filter(isSpfRecord),
    dmarc: txtRecords(current)
      .map((r) => r.text)
      .filter(isDmarcRecord),
  };
  const kept = new Set(senderTerms(spf));
  const lost = [...new Set(published.spf.flatMap(senderTerms))].filter((t) => !kept.has(t));

  const spfFindings: Finding[] = [];
  if (root.status === RCODE.NXDOMAIN)
    spfFindings.push(finding('gen.noDomain', 'error', { domain }));
  else if (published.spf.length > 1)
    spfFindings.push(finding('gen.spfSeveral', 'error', { count: published.spf.length }));
  else if (published.spf[0] === undefined) spfFindings.push(finding('gen.spfNew', 'info'));
  else if (published.spf[0].trim() === spf) spfFindings.push(finding('gen.same', 'ok'));
  else spfFindings.push(finding('gen.spfReplace', 'warn'));
  if (lost.length) spfFindings.push(finding('gen.spfLost', 'warn', { terms: lost.join(', ') }));

  const dmarcFindings: Finding[] = [];
  if (published.dmarc.length > 1)
    dmarcFindings.push(finding('gen.dmarcSeveral', 'error', { count: published.dmarc.length }));
  else if (published.dmarc[0] === undefined) dmarcFindings.push(finding('gen.dmarcNew', 'info'));
  else if (published.dmarc[0].trim() === dmarc) dmarcFindings.push(finding('gen.same', 'ok'));
  else dmarcFindings.push(finding('gen.dmarcReplace', 'warn'));
  const before = parseDmarcTags(published.dmarc[0] ?? '').tags.p?.toLowerCase() ?? '';
  const after = parseDmarcTags(dmarc).tags.p ?? '';
  if ((RANK[before] ?? 0) > (RANK[after] ?? 0))
    dmarcFindings.push(finding('gen.dmarcWeaker', 'warn', { before, after }));

  return {
    lookups: spfReport.lookups,
    costs: lookupCosts(spfReport.tree),
    // Les remarques sur le contenu des include tiers n'appellent aucune action ici : seuls leurs défauts réels comptent
    spf: [
      ...spfFindings,
      ...spfReport.findings.filter(
        (f) =>
          f.code !== 'spf.provider' &&
          (f.severity !== 'info' || !f.params.domain || f.params.domain === domain),
      ),
    ],
    // p=none est ici un point de départ voulu, pas un défaut
    dmarc: [
      ...dmarcFindings,
      ...dmarcReport.findings.map((f) =>
        f.code === 'dmarc.policyNone' ? { ...f, severity: 'info' as const } : f,
      ),
    ],
    published,
    lost,
  };
}
