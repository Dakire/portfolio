// Listes noires (DNSBL, RFC 5782) : une adresse inversée (ou un domaine) suivie du nom de la liste ; une réponse en 127.0.0.0/8
// signifie « listé », un nom inexistant « pas listé ». Tout part du navigateur vers les résolveurs DNS publics (resolver.ts).
//
// Le piège : beaucoup de listes refusent les résolveurs publics, et ce refus ressemble à une réponse. Mesuré le 22 décembre 2026 :
// Spamhaus renvoie 127.255.255.254 via Cloudflare (faux « listé ») et « inexistant » via Google, même pour son entrée de test
// (faux « propre ») ; URIBL renvoie 127.0.0.1 pour tout. D'où deux règles :
//  - seules figurent ici des listes qui répondent à ces résolveurs, dont l'usage est libre et la page de consultation en ligne ;
//  - à chaque analyse et pour chaque résolveur, la liste doit d'abord reconnaître son entrée de test (toujours listée) et ignorer
//    son contraire (jamais listé). Sinon elle est « sans réponse », jamais « propre ».
import { normalizeDomain } from './domain.js';
import { isIPv4, isIPv6, isPrivateIPv4, isPrivateIPv6 } from './ip.js';
import {
  createResolver,
  DnsUnavailableError,
  ENDPOINTS,
  mapLimit,
  RCODE,
  recordsOf,
  stripDot,
  txtRecords,
  type Resolver,
} from './resolver.js';

export interface Blocklist {
  id: string;
  name: string;
  zone: string;
  kind: 'ip' | 'domain';
  /** La liste publie une entrée de test IPv6 (::FFFF:7F00:2) que les résolveurs publics voient. */
  ipv6?: boolean;
  /** Codes qui décrivent l'adresse sans la mettre en cause : ni une inscription, ni une absence. */
  neutral?: string[];
  /** Page de l'opérateur : motif et demande de retrait. `{q}` est remplacé par l'adresse. */
  page: string;
}

export const BLOCKLISTS: Blocklist[] = [
  {
    id: 'spamcop',
    name: 'SpamCop',
    zone: 'bl.spamcop.net',
    kind: 'ip',
    ipv6: true,
    page: 'https://www.spamcop.net/bl.shtml?{q}',
  },
  {
    id: 'mailspike',
    name: 'Mailspike',
    zone: 'bl.mailspike.net',
    kind: 'ip',
    page: 'https://mailspike.io/ip_verify',
  },
  {
    id: 'psbl',
    name: 'PSBL',
    zone: 'psbl.surriel.com',
    kind: 'ip',
    page: 'https://psbl.org/listing?ip={q}',
  },
  {
    id: 'uceprotect-1',
    name: 'UCEPROTECT 1',
    zone: 'dnsbl-1.uceprotect.net',
    kind: 'ip',
    page: 'https://www.uceprotect.net/en/rblcheck.php?ipr={q}',
  },
  {
    id: 'blocklist-de',
    name: 'blocklist.de',
    zone: 'bl.blocklist.de',
    kind: 'ip',
    ipv6: true,
    page: 'https://www.blocklist.de/en/search.html?ip={q}',
  },
  {
    id: 'dronebl',
    name: 'DroneBL',
    zone: 'dnsbl.dronebl.org',
    kind: 'ip',
    ipv6: true,
    page: 'https://dronebl.org/lookup?ip={q}',
  },
  {
    id: 'spfbl',
    name: 'SPFBL',
    zone: 'dnsbl.spfbl.net',
    kind: 'ip',
    ipv6: true,
    // « Pas de serveur d'e-mail » (plage résidentielle ou dynamique), sans rapport avec un abus et non retirable, selon spfbl.net
    neutral: ['127.0.0.4'],
    page: 'https://matrix.spfbl.net/{q}',
  },
  {
    id: 'interserver',
    name: 'InterServer',
    zone: 'rbl.interserver.net',
    kind: 'ip',
    ipv6: true,
    page: 'https://sigs.interserver.net/ip?ip={q}',
  },
  {
    id: 'nordspam',
    name: 'NordSpam',
    zone: 'bl.nordspam.com',
    kind: 'ip',
    ipv6: true,
    page: 'https://www.nordspam.com/delist/',
  },
  { id: '0spam', name: '0spam', zone: 'bl.0spam.org', kind: 'ip', page: 'https://0spam.org/' },
  {
    id: 's5h',
    name: 's5h.net',
    zone: 'all.s5h.net',
    kind: 'ip',
    ipv6: true,
    page: 'https://www.usenix.org.uk/content/rbl.html',
  },
  {
    id: 'nordspam-dbl',
    name: 'NordSpam DBL',
    zone: 'dbl.nordspam.com',
    kind: 'domain',
    page: 'https://www.nordspam.com/delist/',
  },
  {
    id: 'suomispam-dbl',
    name: 'Suomispam DBL',
    zone: 'dbl.suomispam.net',
    kind: 'domain',
    page: 'https://suomispam.net/',
  },
];

/** Listes importantes qui refusent les résolveurs publics ou demandent une inscription : à consulter chez l'opérateur. */
export const MANUAL_LISTS = [
  { name: 'Spamhaus', page: 'https://check.spamhaus.org/' },
  { name: 'Barracuda', page: 'https://www.barracudacentral.org/lookups' },
  { name: 'SURBL', page: 'https://surbl.org/surbl-analysis' },
  { name: 'URIBL', page: 'https://admin.uribl.com/' },
] as const;

/** Entrée de test des listes IPv4 : acceptée comme saisie pour voir à quoi ressemble une adresse listée. */
export const TEST_ADDRESS = '127.0.0.2';

export type TargetKind = 'ipv4' | 'ipv6' | 'domain';
export interface Target {
  kind: TargetKind;
  value: string;
  /** D'où vient la cible : saisie, serveur de réception (MX) ou adresse autorisée par le SPF. */
  source: 'input' | 'mx' | 'spf';
  /** Nom du serveur MX. */
  host?: string;
}

/** Forme compressée standard d'une adresse IPv6 (celle de l'analyseur d'URL). */
const canonicalIPv6 = (ip: string): string => new URL(`http://[${ip}]/`).hostname.slice(1, -1);

export function parseTarget(
  input: unknown,
): Target | { error: 'empty' | 'invalid' | 'private' | 'range' } {
  const raw = String(input ?? '')
    .trim()
    .replace(/^\[(.*)\]$/, '$1'); // [192.0.2.1] : forme des en-têtes d'e-mail
  if (/^[0-9a-f.:]+\/\d{1,3}$/i.test(raw)) return { error: 'range' };
  if (isIPv4(raw)) {
    if (isPrivateIPv4(raw) && raw !== TEST_ADDRESS) return { error: 'private' };
    return { kind: 'ipv4', value: raw, source: 'input' };
  }
  if (isIPv6(raw)) {
    const value = canonicalIPv6(raw);
    if (isPrivateIPv6(value)) return { error: 'private' };
    return { kind: 'ipv6', value, source: 'input' };
  }
  const parsed = normalizeDomain(raw);
  if ('error' in parsed) return { error: parsed.error === 'empty' ? 'empty' : 'invalid' };
  return { kind: 'domain', value: parsed.domain, source: 'input' };
}

/** 2001:db8::1 -> ses 32 chiffres hexadécimaux. */
function expandIPv6(ip: string): string {
  const [head = '', tail] = canonicalIPv6(ip).split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups =
    tail === undefined
      ? left
      : [...left, ...Array<string>(8 - left.length - right.length).fill('0'), ...right];
  return groups.map((g) => g.padStart(4, '0')).join('');
}

/** Nom à demander au DNS pour savoir si `value` figure dans `zone`. */
export function lookupName(kind: TargetKind, value: string, zone: string): string {
  if (kind === 'ipv4') return `${value.split('.').reverse().join('.')}.${zone}`;
  if (kind === 'ipv6') return `${[...expandIPv6(value)].reverse().join('.')}.${zone}`;
  return `${value}.${zone}`;
}

/** Entrées de contrôle de la RFC 5782 (§5) : la première est toujours listée, la seconde jamais. */
const CONTROLS: Record<TargetKind, { listed: string; clean: string }> = {
  ipv4: { listed: TEST_ADDRESS, clean: '127.0.0.1' },
  ipv6: { listed: '::ffff:7f00:2', clean: '::ffff:7f00:1' },
  domain: { listed: 'test', clean: 'invalid' },
};

export const listsFor = (kind: TargetKind, lists: Blocklist[] = BLOCKLISTS): Blocklist[] =>
  lists.filter((l) =>
    kind === 'domain' ? l.kind === 'domain' : l.kind === 'ip' && (kind === 'ipv4' || l.ipv6),
  );

export const listPage = (list: Blocklist, value: string): string =>
  list.page.replace('{q}', encodeURIComponent(value));

type Answer = 'listed' | 'neutral' | 'clean' | 'unknown';

async function ask(
  resolver: Resolver,
  name: string,
  neutral: string[],
  signal: AbortSignal | undefined,
): Promise<Answer> {
  try {
    const result = await resolver.query(name, 'A');
    if (result.status === RCODE.NXDOMAIN) return 'clean';
    if (result.status !== RCODE.NOERROR) return 'unknown';
    const codes = recordsOf(result, 'A').map((r) => r.data);
    if (codes.length === 0) return 'clean';
    // 127.255.255.x : codes d'erreur (résolveur public, trop de requêtes). Hors de 127/8 : domaine repris ou page d'attente.
    if (!codes.every((c) => c.startsWith('127.') && !c.startsWith('127.255.255.')))
      return 'unknown';
    return codes.every((c) => neutral.includes(c)) ? 'neutral' : 'listed';
  } catch (error) {
    if (signal?.aborted || !(error instanceof DnsUnavailableError)) throw error;
    return 'unknown';
  }
}

export interface ListResult {
  list: Blocklist;
  target: Target;
  state: Answer;
  /** Motif publié par la liste (TXT), s'il existe. */
  reason: string;
}

async function checkList(
  list: Blocklist,
  kind: TargetKind,
  targets: Target[],
  resolvers: Resolver[],
  signal: AbortSignal | undefined,
  onResult: (result: ListResult) => void,
): Promise<ListResult[]> {
  const done: ListResult[] = [];
  const neutral = list.neutral ?? [];
  const settle = (target: Target, state: Answer, reason = '') => {
    const result = { list, target, state, reason };
    done.push(result);
    onResult(result);
  };
  let waiting = targets;
  // Un résolveur n'est cru que s'il voit lui-même les deux entrées de contrôle : l'un peut être refusé et pas l'autre.
  for (const resolver of resolvers) {
    if (waiting.length === 0) break;
    const control = CONTROLS[kind];
    const [listed, clean] = await Promise.all([
      ask(resolver, lookupName(kind, control.listed, list.zone), neutral, signal),
      ask(resolver, lookupName(kind, control.clean, list.zone), neutral, signal),
    ]);
    if (listed !== 'listed' || clean !== 'clean') continue;
    const retry: Target[] = [];
    for (const target of waiting) {
      const name = lookupName(kind, target.value, list.zone);
      const state = await ask(resolver, name, neutral, signal);
      if (state === 'unknown') {
        retry.push(target);
        continue;
      }
      let reason = '';
      if (state === 'listed') {
        try {
          reason = txtRecords(await resolver.query(name, 'TXT'))
            .map((t) => t.text)
            .join(' · ')
            .slice(0, 300);
        } catch (error) {
          if (signal?.aborted) throw error; // sinon : le motif est facultatif
        }
      }
      settle(target, state, reason);
    }
    waiting = retry;
  }
  for (const target of waiting) settle(target, 'unknown');
  return done;
}

/** Cherche chaque cible dans les listes qui la concernent. `onResult` reçoit chaque réponse dès qu'elle arrive. */
export async function checkBlocklists({
  targets,
  signal,
  resolvers = ENDPOINTS.map((e) =>
    createResolver({ endpoints: [e], timeoutMs: 5000, ...(signal && { signal }) }),
  ),
  lists = BLOCKLISTS,
  onResult = () => {},
}: {
  targets: Target[];
  signal?: AbortSignal;
  resolvers?: Resolver[];
  lists?: Blocklist[];
  onResult?: (result: ListResult) => void;
}): Promise<ListResult[]> {
  const jobs = (['ipv4', 'ipv6', 'domain'] as const).flatMap((kind) => {
    const concerned = targets.filter((t) => t.kind === kind);
    return concerned.length ? listsFor(kind, lists).map((list) => ({ kind, list, concerned })) : [];
  });
  const results = await mapLimit(jobs, 6, ({ kind, list, concerned }) =>
    checkList(list, kind, concerned, resolvers, signal, onResult),
  );
  return results.flat();
}

export const MAX_ADDRESSES = 6;

export interface DomainTargets {
  exists: boolean;
  targets: Target[];
  /** Adresses trouvées mais non vérifiées (au-delà de MAX_ADDRESSES). */
  skipped: number;
  /** Le SPF passe par des services ou des plages : leurs adresses d'envoi ne se devinent pas. */
  indirect: boolean;
}

/**
 * Domaine -> cibles : le domaine, les adresses isolées de son SPF (celles qui envoient) et celles de ses serveurs MX.
 * Lève DnsUnavailableError si le DNS ne répond pas : ce n'est pas « aucune adresse ».
 */
export async function domainTargets(domain: string, resolver: Resolver): Promise<DomainTargets> {
  const query = async (name: string, type: 'MX' | 'TXT' | 'A' | 'AAAA') => {
    const result = await resolver.query(name, type);
    if (result.status !== RCODE.NOERROR && result.status !== RCODE.NXDOMAIN)
      throw new DnsUnavailableError();
    return result;
  };
  const [mx, txt] = await Promise.all([query(domain, 'MX'), query(domain, 'TXT')]);
  const self: Target = { kind: 'domain', value: domain, source: 'input' };
  if (mx.status === RCODE.NXDOMAIN)
    return { exists: false, targets: [self], skipped: 0, indirect: false };

  const found = new Map<string, Target>();
  const add = (value: string, source: 'mx' | 'spf', host?: string) => {
    const parsed = parseTarget(value);
    if ('error' in parsed || parsed.kind === 'domain' || parsed.value === TEST_ADDRESS) return;
    if (!found.has(parsed.value))
      found.set(parsed.value, { ...parsed, source, ...(host && { host }) });
  };

  const spf = txtRecords(txt).find((t) => /^v=spf1(\s|$)/i.test(t.text))?.text ?? '';
  let indirect = false;
  for (const term of spf.split(/\s+/).slice(1)) {
    const ip = /^\+?ip[46]:(.+)$/i.exec(term)?.[1];
    if (ip === undefined) {
      if (/^\+?(include:|redirect=|a\b|mx:|exists:|ptr\b)/i.test(term)) indirect = true;
    } else if (ip.includes('/') && !/:.*\/128$|^[\d.]+\/32$/.test(ip)) indirect = true;
    else add(ip.replace(/\/\d+$/, ''), 'spf');
  }

  const hosts = recordsOf(mx, 'MX')
    .map((r) => r.data.trim().split(/\s+/))
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, host]) => stripDot(host ?? ''))
    .filter(Boolean); // « 0 . » (null MX) : pas de serveur
  const addresses = await mapLimit(hosts.slice(0, 5), 5, async (host) => ({
    host,
    ips: (await Promise.all([query(host, 'A'), query(host, 'AAAA')])).flatMap((r, i) =>
      recordsOf(r, i === 0 ? 'A' : 'AAAA').map((a) => a.data),
    ),
  }));
  for (const { host, ips } of addresses) for (const ip of ips) add(ip, 'mx', host);

  const all = [...found.values()];
  return {
    exists: true,
    targets: [self, ...all.slice(0, MAX_ADDRESSES)],
    skipped: Math.max(0, all.length - MAX_ADDRESSES),
    indirect,
  };
}
