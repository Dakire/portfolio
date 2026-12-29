// Rapports DMARC agrégés (XML envoyé chaque jour par Google, Microsoft, Yahoo…) : lecture, regroupement par domaine et par
// adresse d'envoi, constats. Fonctions pures ; les textes sont dans l'interface.
import type { Delimiter } from '../csv.js';
import { orgDomain } from '../dns/domain.js';
import { finding, type Finding } from '../dns/findings.js';
import { decodeText } from '../text-file.js';
import { ArchiveError, gunzip, isGzip, isZip, zipEntries, type Budget } from '../unzip.js';
import { readXml, type XmlElement } from '../xml.js';

export interface AuthResult {
  domain: string;
  result: string;
  selector: string;
}
export interface DmarcRecord {
  ip: string;
  count: number;
  disposition: 'none' | 'quarantine' | 'reject';
  /** Résultats alignés : ceux qui comptent pour DMARC. */
  dkimAligned: boolean;
  spfAligned: boolean;
  /** Motifs pour lesquels le destinataire n'a pas appliqué la politique. */
  reasons: string[];
  headerFrom: string;
  /** Résultats bruts, avant contrôle d'alignement. */
  dkim: AuthResult[];
  spf: AuthResult[];
}
export interface DmarcPolicy {
  p: string;
  sp: string;
  adkim: string;
  aspf: string;
  pct: number;
  testing: boolean;
}
export interface DmarcReport {
  org: string;
  id: string;
  domain: string;
  /** Début et fin de période, en millisecondes ; 0 si absents. */
  begin: number;
  end: number;
  policy: DmarcPolicy;
  records: DmarcRecord[];
}

// --- Lecture du XML ---

const child = (e: XmlElement | undefined, name: string): XmlElement | undefined =>
  e?.children.find((c) => c.name === name);
const all = (e: XmlElement | undefined, name: string): XmlElement[] =>
  e?.children.filter((c) => c.name === name) ?? [];
const text = (e: XmlElement | undefined, name: string): string => child(e, name)?.text ?? '';
const lower = (e: XmlElement | undefined, name: string): string => text(e, name).toLowerCase();
const host = (e: XmlElement | undefined, name: string): string => lower(e, name).replace(/\.$/, '');
const integer = (value: string): number => (/^\d{1,15}$/.test(value) ? Number(value) : 0);

const authResults = (record: XmlElement, method: string): AuthResult[] =>
  all(child(record, 'auth_results'), method).map((a) => ({
    domain: host(a, 'domain'),
    result: lower(a, 'result'),
    selector: text(a, 'selector'),
  }));

/** Rapport agrégé, ou null si le document n'en est pas un. */
export function parseDmarcReport(source: string): DmarcReport | null {
  const root = readXml(source);
  const published = child(root ?? undefined, 'policy_published');
  const domain = host(published, 'domain');
  if (!root || root.name !== 'feedback' || !domain) return null;
  const meta = child(root, 'report_metadata');
  const range = child(meta, 'date_range');
  const pct = text(published, 'pct');
  return {
    org: text(meta, 'org_name') || text(meta, 'email') || '?',
    id: text(meta, 'report_id'),
    domain,
    begin: integer(text(range, 'begin')) * 1000,
    end: integer(text(range, 'end')) * 1000,
    policy: {
      p: lower(published, 'p') || 'none',
      sp: lower(published, 'sp'),
      adkim: lower(published, 'adkim') || 'r',
      aspf: lower(published, 'aspf') || 'r',
      pct: pct === '' ? 100 : integer(pct),
      testing: lower(published, 'testing') === 'y',
    },
    records: all(root, 'record').map((record) => {
      const row = child(record, 'row');
      const evaluated = child(row, 'policy_evaluated');
      const disposition = lower(evaluated, 'disposition');
      return {
        ip: lower(row, 'source_ip'),
        count: integer(text(row, 'count')),
        disposition:
          disposition === 'quarantine' || disposition === 'reject' ? disposition : 'none',
        dkimAligned: lower(evaluated, 'dkim') === 'pass',
        spfAligned: lower(evaluated, 'spf') === 'pass',
        reasons: all(evaluated, 'reason').flatMap((r) => lower(r, 'type') || []),
        headerFrom: host(child(record, 'identifiers'), 'header_from') || domain,
        dkim: authResults(record, 'dkim'),
        spf: authResults(record, 'spf'),
      };
    }),
  };
}

// --- Lecture des fichiers et archives ---

export type FileProblem = 'corrupt' | 'encrypted' | 'unsupported' | 'tooBig' | 'notDmarc';
export interface ReadResult {
  reports: DmarcReport[];
  /** Fichiers illisibles ou qui ne sont pas des rapports. */
  problems: { name: string; code: FileProblem }[];
  /** Rapports reçus en double, comptés une seule fois. */
  duplicates: number;
}
export interface SourceFile {
  name: string;
  /** Lu au dernier moment : un seul fichier en mémoire à la fois. */
  read: () => Promise<Uint8Array>;
}

export const MAX_UNPACKED = 300 * 1024 * 1024;
/** Une archive de rapports déjà compressés (.zip ou .gz) est ouverte ; au-delà, ce n'est plus un envoi normal. */
const MAX_DEPTH = 3;
const JUNK = /(^|\/)(__MACOSX\/|\.|Thumbs\.db$|desktop\.ini$)/i;

/** Ouvre .xml, .gz et .zip (y compris imbriqués), reconnus à leur contenu et non à leur extension. */
export async function readReports(
  files: SourceFile[],
  { maxUnpacked = MAX_UNPACKED }: { maxUnpacked?: number } = {},
): Promise<ReadResult> {
  const budget: Budget = { bytes: maxUnpacked };
  const result: ReadResult = { reports: [], problems: [], duplicates: 0 };
  const seen = new Set<string>();

  const open = async (name: string, read: () => Promise<Uint8Array>, depth: number) => {
    try {
      const bytes = await read();
      if (depth < MAX_DEPTH && isZip(bytes)) {
        for (const entry of zipEntries(bytes))
          if (!JUNK.test(entry.name)) await open(entry.name, () => entry.read(budget), depth + 1);
        return;
      }
      if (depth < MAX_DEPTH && isGzip(bytes)) {
        await open(name, () => gunzip(bytes, budget), depth + 1);
        return;
      }
      const report = parseDmarcReport(decodeText(bytes)?.text ?? '');
      if (!report) {
        result.problems.push({ name, code: 'notDmarc' });
        return;
      }
      const key = JSON.stringify([report.org, report.id, report.domain, report.begin, report.end]);
      if (report.id && seen.has(key)) result.duplicates += 1;
      else {
        seen.add(key);
        result.reports.push(report);
      }
    } catch (e) {
      result.problems.push({ name, code: e instanceof ArchiveError ? e.code : 'corrupt' });
    }
  };
  for (const file of files) await open(file.name, file.read, 0);
  return result;
}

// --- Analyse ---

/**
 * Pourquoi un message échoue, du plus au moins probablement légitime :
 * `forwarded` : le destinataire a reconnu un transfert ou une liste de diffusion ;
 * `broken` : signé au nom du domaine, mais la signature n'est plus valide ;
 * `misaligned` : authentifié, au nom d'un autre domaine ;
 * `unauthenticated` : rien ne prouve d'où il vient.
 */
export const CAUSES = ['broken', 'misaligned', 'unauthenticated', 'forwarded'] as const;
export type Cause = (typeof CAUSES)[number];

const FORWARDED = new Set(['forwarded', 'trusted_forwarder', 'mailing_list']);
const passes = (r: DmarcRecord): boolean => r.dkimAligned || r.spfAligned;

export function causeOf(r: DmarcRecord): Cause | null {
  if (passes(r)) return null;
  if (r.reasons.some((x) => FORWARDED.has(x))) return 'forwarded';
  const org = orgDomain(r.headerFrom);
  const own = r.dkim.filter((d) => orgDomain(d.domain) === org);
  if (own.some((d) => !['pass', 'none', ''].includes(d.result))) return 'broken';
  if ([...r.dkim, ...r.spf].some((a) => a.result === 'pass')) return 'misaligned';
  return 'unauthenticated';
}

/** Services d'envoi reconnus au domaine qui a authentifié le message (jamais à une simple déclaration). */
const SENDERS: [RegExp, string][] = [
  [/(^|\.)(gappssmtp|google|gmail|googlemail)\.com$/, 'Google'],
  [/(^|\.)(onmicrosoft|outlook|microsoft)\.com$/, 'Microsoft'],
  [/(^|\.)amazonses\.com$/, 'Amazon SES'],
  [/(^|\.)sendgrid\.(net|com|info)$/, 'SendGrid'],
  [/(^|\.)(mcsv|mcdlv|rsgsv|mailchimpapp)\.net$|(^|\.)mandrillapp\.com$/, 'Mailchimp'],
  [/(^|\.)mailgun\.(org|net)$/, 'Mailgun'],
  [/(^|\.)(sendinblue|brevo)\.com$/, 'Brevo'],
  [/(^|\.)mailjet\.com$/, 'Mailjet'],
  [/(^|\.)mtasv\.net$/, 'Postmark'],
  [/(^|\.)zendesk\.com$/, 'Zendesk'],
  [/(^|\.)hubspot(email)?\.(net|com)$/, 'HubSpot'],
  [/(^|\.)(salesforce|exacttarget)\.com$/, 'Salesforce'],
  [/(^|\.)ovh\.(net|com)$/, 'OVHcloud'],
];
const senderName = (domain: string): string | undefined =>
  SENDERS.find(([re]) => re.test(domain))?.[1];

export interface DmarcSource {
  ip: string;
  count: number;
  pass: number;
  dkim: number;
  spf: number;
  quarantine: number;
  reject: number;
  /** Cause la plus fréquente parmi les messages en échec. */
  cause: Cause | null;
  /** Domaines qui ont authentifié des messages (DKIM ou SPF réussi). */
  domains: string[];
  /** Service d'envoi reconnu d'après ces domaines. */
  sender: string | null;
}

export interface DomainSummary {
  domain: string;
  total: number;
  pass: number;
  dkim: number;
  spf: number;
  quarantine: number;
  reject: number;
  causes: Record<Cause, number>;
  begin: number;
  end: number;
  /** Politique du rapport le plus récent. */
  policy: DmarcPolicy;
  /** Expéditeurs, les échecs les plus nombreux d'abord. */
  sources: DmarcSource[];
  reporters: { org: string; reports: number; count: number; pass: number }[];
  findings: Finding[];
}

/** Pourcentage à une décimale, arrondi vers le bas : 99,99 % ne s'affiche pas « 100 ». */
export const percent = (part: number, total: number): number =>
  total ? Math.floor((part * 1000) / total) / 10 : 0;

const mostly = (counts: Record<Cause, number>): Cause | null =>
  CAUSES.reduce<Cause | null>(
    (best, c) => (counts[c] > (best ? counts[best] : 0) ? c : best),
    null,
  );
const noCauses = (): Record<Cause, number> => ({
  broken: 0,
  misaligned: 0,
  unauthenticated: 0,
  forwarded: 0,
});

function findingsOf(s: Omit<DomainSummary, 'findings'>, blocked: number): Finding[] {
  const list: Finding[] = [];
  const { causes, policy, total, pass } = s;
  const add = (code: string, severity: Finding['severity'], params: Finding['params'] = {}) =>
    list.push(finding(code, severity, params));
  if (!total) return list;
  const sources = (cause: Cause) => s.sources.filter((x) => x.cause === cause);
  const enforced = policy.p === 'quarantine' || policy.p === 'reject';

  if (blocked) add('blocked', 'error', { n: blocked });
  if (causes.misaligned) {
    const names = [...new Set(sources('misaligned').flatMap((x) => x.sender ?? x.domains))];
    add('misaligned', 'warn', { n: causes.misaligned, names: names.slice(0, 4).join(', ') });
  }
  if (causes.broken) add('broken', 'warn', { n: causes.broken });
  if (causes.unauthenticated)
    add(enforced ? 'unauthenticatedEnforced' : 'unauthenticated', enforced ? 'info' : 'warn', {
      n: causes.unauthenticated,
      p: policy.p,
    });
  if (causes.forwarded) add('forwarded', 'info', { n: causes.forwarded });
  if (pass && !s.dkim) add('noDkim', 'warn');
  if (pass && !s.spf) add('noSpf', 'info');
  if (enforced && policy.sp === 'none') add('subdomainsOpen', 'warn', { p: policy.p });
  if (enforced && (policy.testing || policy.pct < 100))
    add('partial', 'info', { tag: policy.testing ? 't=y' : `pct=${policy.pct}` });

  // Prêt à durcir : presque rien, hors envois sans aucune authentification, n'échoue
  const doubtful = causes.misaligned + causes.broken;
  const ready = pass > 0 && doubtful <= (pass + doubtful) * 0.02;
  if (policy.p === 'reject') add('policyReject', 'ok');
  else if (policy.p === 'quarantine') add(ready ? 'readyReject' : 'stayQuarantine', 'info');
  else add(ready ? 'readyQuarantine' : 'stayNone', ready ? 'warn' : 'info');
  if (pass === total) add('allPass', 'ok');
  return list;
}

/** Un bilan par domaine, celui qui a le plus de messages d'abord. */
export function summarizeReports(reports: DmarcReport[]): DomainSummary[] {
  const byDomain = new Map<string, DmarcReport[]>();
  for (const r of reports) {
    const same = byDomain.get(r.domain);
    if (same) same.push(r);
    else byDomain.set(r.domain, [r]);
  }
  const summaries = [...byDomain].map(([domain, list]): DomainSummary => {
    const totals = { total: 0, pass: 0, dkim: 0, spf: 0, quarantine: 0, reject: 0 };
    const causes = noCauses();
    let blocked = 0; // refusés ou mis en spam alors qu'ils viennent peut-être d'un service légitime
    const sources = new Map<
      string,
      DmarcSource & { causes: Record<Cause, number>; names: Set<string> }
    >();
    const reporters = new Map<string, DomainSummary['reporters'][number]>();
    let latest = list[0]!;
    let begin = Infinity;

    for (const report of list) {
      if (report.end > latest.end) latest = report;
      if (report.begin) begin = Math.min(begin, report.begin);
      let reporter = reporters.get(report.org);
      if (!reporter)
        reporters.set(report.org, (reporter = { org: report.org, reports: 0, count: 0, pass: 0 }));
      reporter.reports += 1;

      for (const r of report.records) {
        let source = sources.get(r.ip);
        if (!source)
          sources.set(
            r.ip,
            (source = {
              ip: r.ip,
              count: 0,
              pass: 0,
              dkim: 0,
              spf: 0,
              quarantine: 0,
              reject: 0,
              cause: null,
              domains: [],
              sender: null,
              causes: noCauses(),
              names: new Set(),
            }),
          );
        const ok = passes(r) ? r.count : 0;
        totals.total += r.count;
        source.count += r.count;
        reporter.count += r.count;
        reporter.pass += ok;
        for (const x of [totals, source]) {
          x.pass += ok;
          if (r.dkimAligned) x.dkim += r.count;
          if (r.spfAligned) x.spf += r.count;
          if (r.disposition !== 'none') x[r.disposition] += r.count;
        }
        const cause = causeOf(r);
        if (cause) {
          causes[cause] += r.count;
          source.causes[cause] += r.count;
          if (r.disposition !== 'none' && (cause === 'misaligned' || cause === 'broken'))
            blocked += r.count;
        }
        for (const a of [...r.dkim, ...r.spf])
          if (a.result === 'pass' && a.domain) source.names.add(a.domain);
      }
    }
    const base = {
      domain,
      ...totals,
      causes,
      begin: Number.isFinite(begin) ? begin : 0,
      end: latest.end,
      policy: latest.policy,
      sources: [...sources.values()]
        .map(({ causes: own, names, ...source }): DmarcSource => {
          const domains = [...names];
          return {
            ...source,
            cause: mostly(own),
            domains,
            sender: domains.map(senderName).find(Boolean) ?? null,
          };
        })
        .sort((a, b) => b.count - b.pass - (a.count - a.pass) || b.count - a.count),
      reporters: [...reporters.values()].sort((a, b) => b.count - a.count),
    };
    return { ...base, findings: findingsOf(base, blocked) };
  });
  return summaries.sort((a, b) => b.total - a.total);
}

// --- Export ---

export const CSV_COLUMNS = [
  'domain',
  'org',
  'begin',
  'end',
  'ip',
  'count',
  'result',
  'dkimAligned',
  'spfAligned',
  'disposition',
  'headerFrom',
  'dkim',
  'spf',
  'reasons',
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];

/** Toutes les lignes de tous les rapports. Un texte qui ressemble à une formule est rendu inerte pour le tableur. */
export function reportsToCsv(
  reports: DmarcReport[],
  labels: Record<CsvColumn, string>,
  delimiter: Delimiter,
): string {
  const cell = (value: string | number): string => {
    const raw = String(value);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return safe.includes(delimiter) || /["\r\n]/.test(safe)
      ? `"${safe.replace(/"/g, '""')}"`
      : safe;
  };
  const day = (ms: number): string =>
    ms ? new Date(ms).toISOString().slice(0, 16).replace('T', ' ') : '';
  const auth = (list: AuthResult[]): string =>
    list.map((a) => `${a.domain}: ${a.result}`).join(' | ');
  const pass = (ok: boolean): string => (ok ? 'pass' : 'fail');
  const lines = [CSV_COLUMNS.map((c) => cell(labels[c])).join(delimiter)];
  for (const report of reports)
    for (const r of report.records)
      lines.push(
        [
          report.domain,
          report.org,
          day(report.begin),
          day(report.end),
          r.ip,
          r.count,
          pass(passes(r)),
          pass(r.dkimAligned),
          pass(r.spfAligned),
          r.disposition,
          r.headerFrom,
          auth(r.dkim),
          auth(r.spf),
          r.reasons.join(' | '),
        ]
          .map(cell)
          .join(delimiter),
      );
  return `${lines.join('\r\n')}\r\n`;
}
