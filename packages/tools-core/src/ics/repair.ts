// Vérification et réparation d'un fichier .ics refusé à l'import. Chaque constat dit s'il est corrigé dans le fichier produit ;
// ce qui ne peut pas être réparé sans inventer (un événement sans date) est retiré et signalé.
import { buildCalendar, byteLength, escapeText } from './build.js';
import { parseDuration, parseIcsDate, resolveZone } from './dates.js';
import {
  eventKey,
  param,
  parseContentLine,
  parseIcs,
  propValue,
  unescapeText,
  unfold,
  type IcsComponent,
  type IcsProp,
} from './parse.js';

export type RepairCode =
  // Structure
  | 'noCalendar'
  | 'outside'
  | 'severalCalendars'
  | 'version'
  | 'prodid'
  | 'unclosed'
  | 'strayEnd'
  | 'brokenText'
  | 'unreadable'
  // Événements
  | 'uid'
  | 'dtstamp'
  | 'dateFormat'
  | 'dateValue'
  | 'endBeforeStart'
  | 'endAndDuration'
  | 'duplicate'
  | 'sameUid'
  | 'zoneName'
  | 'zoneUnknown'
  | 'rrule'
  | 'noStart'
  // Écriture
  | 'encoding'
  | 'lineEndings'
  | 'longLines'
  | 'method'
  | 'tooBig'
  | 'noEvents';
/** `error` : fait échouer un import ; `warn` : peut fausser un événement ; `info` : écart sans conséquence connue. */
export type RepairSeverity = 'error' | 'warn' | 'info';

export interface RepairFinding {
  code: RepairCode;
  severity: RepairSeverity;
  count: number;
  /** Vrai si le fichier produit ne contient plus ce problème. */
  fixed: boolean;
  /** Titres d'événements, noms de fuseaux… (5 au plus). */
  examples: string[];
}
export interface RepairResult {
  findings: RepairFinding[];
  text: string;
  bytes: number;
  events: number;
  others: number;
  /** Aucun écart, sinon des remarques sans conséquence. */
  valid: boolean;
}

const RULES: Record<RepairCode, [RepairSeverity, fixed: boolean]> = {
  noCalendar: ['error', true],
  outside: ['error', true],
  severalCalendars: ['warn', true],
  version: ['error', true],
  prodid: ['error', true],
  unclosed: ['error', true],
  strayEnd: ['error', true],
  brokenText: ['error', true],
  unreadable: ['error', true],
  uid: ['error', true],
  dtstamp: ['warn', true],
  dateFormat: ['error', true],
  dateValue: ['error', true],
  endBeforeStart: ['error', true],
  endAndDuration: ['error', true],
  duplicate: ['warn', true],
  sameUid: ['error', true],
  zoneName: ['warn', true],
  zoneUnknown: ['warn', false],
  rrule: ['error', false],
  noStart: ['error', true],
  encoding: ['error', true],
  lineEndings: ['info', true],
  longLines: ['info', true],
  method: ['info', true],
  tooBig: ['warn', false],
  noEvents: ['error', false],
};
const ITEMS = ['VEVENT', 'VTODO', 'VJOURNAL', 'VFREEBUSY'];
const TEXT_PROPS = ['SUMMARY', 'DESCRIPTION', 'LOCATION', 'COMMENT', 'CONTACT', 'X-ALT-DESC'];
/** Propriétés courantes : dans un texte coupé, « Zoom:… » ressemble à une propriété mais n'en est pas une. */
const KNOWN = new Set(
  (
    'BEGIN END ACTION ATTACH ATTENDEE CALSCALE CATEGORIES CLASS COLOR COMMENT COMPLETED CONFERENCE CONTACT CREATED DESCRIPTION ' +
    'DTEND DTSTAMP DTSTART DUE DURATION EXDATE EXRULE FREEBUSY GEO IMAGE LAST-MODIFIED LOCATION METHOD NAME ORGANIZER ' +
    'PERCENT-COMPLETE PRIORITY PRODID RDATE RECURRENCE-ID REFRESH-INTERVAL RELATED-TO REPEAT REQUEST-STATUS RESOURCES RRULE ' +
    'SEQUENCE SOURCE STATUS SUMMARY TRANSP TRIGGER TZID TZNAME TZOFFSETFROM TZOFFSETTO TZURL UID URL VERSION ACKNOWLEDGED ' +
    'TZUNTIL TZID-ALIAS-OF STRUCTURED-DATA STYLED-DESCRIPTION PARTICIPANT-TYPE CALENDAR-ADDRESS LOCATION-TYPE PROXIMITY'
  ).split(' '),
);
const GOOGLE_LIMIT = 1_000_000;

class Report {
  private readonly found = new Map<RepairCode, RepairFinding>();
  add(code: RepairCode, example = '', count = 1): void {
    const [severity, fixed] = RULES[code];
    let f = this.found.get(code);
    if (!f) this.found.set(code, (f = { code, severity, count: 0, fixed, examples: [] }));
    f.count += count;
    if (example && f.examples.length < 5 && !f.examples.includes(example)) f.examples.push(example);
  }
  list(): RepairFinding[] {
    const rank = { error: 0, warn: 1, info: 2 };
    return [...this.found.values()].sort((a, b) => rank[a.severity] - rank[b.severity]);
  }
}

/** Rend le texte lisible ligne à ligne : blocs refermés, lignes coupées recollées, tout ce qui est hors du calendrier écarté. */
function balance(text: string, report: Report): string[] {
  const out: string[] = [];
  const stack: string[] = [];
  let ended = false;
  const close = (until: number): void => {
    while (stack.length > until) {
      const type = stack.pop() as string;
      out.push(`END:${type}`);
      report.add('unclosed', type);
    }
  };
  for (const line of unfold(text)) {
    if (!line.trim()) continue;
    const p = parseContentLine(line);
    const token = p && /^[A-Z0-9-]+$/.test(p.name) ? p : null;
    if (token?.name === 'BEGIN') {
      const type = token.value.trim().toUpperCase();
      if (type === 'VCALENDAR') close(0);
      else if (ITEMS.includes(type) || type === 'VTIMEZONE') {
        // Un événement n'en contient jamais un autre : le précédent n'a pas été refermé
        close(stack[0] === 'VCALENDAR' ? 1 : 0);
        if (!stack.length) {
          report.add('noCalendar');
          stack.push('VCALENDAR');
          out.push('BEGIN:VCALENDAR');
        }
      }
      stack.push(type);
      out.push(`BEGIN:${type}`);
      continue;
    }
    if (token?.name === 'END') {
      const type = token.value.trim().toUpperCase();
      const at = stack.lastIndexOf(type);
      if (at === -1) report.add('strayEnd', type);
      else {
        close(at + 1);
        stack.pop();
        out.push(`END:${type}`);
        if (type === 'VCALENDAR') ended = true;
      }
      continue;
    }
    if (!stack.length) {
      report.add('outside', ended ? '' : line.trim().slice(0, 40));
      continue;
    }
    if (token && (KNOWN.has(token.name) || token.name.startsWith('X-'))) {
      out.push(line);
      continue;
    }
    const previous = parseContentLine(out.at(-1) ?? '');
    if (previous && TEXT_PROPS.includes(previous.name)) {
      // Retour à la ligne écrit tel quel dans un texte : il s'écrit « \n »
      out[out.length - 1] += `\\n${escapeText(unescapeText(line))}`;
      report.add('brokenText', unescapeText(previous.value).slice(0, 40));
    } else if (token) out.push(line);
    else report.add('unreadable', line.trim().slice(0, 40));
  }
  close(0);
  return out;
}

const LOOSE_DATE =
  /^(\d{4})[-/]?(\d{2})[-/]?(\d{2})(?:[T ]?(\d{2}):?(\d{2})(?::?(\d{2})(?:[.,]\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/i;

/** « 2025-01-15T09:30:00+01:00 » -> « 20250115T083000Z » ; null si la valeur n'est pas une date réelle. */
export function normalizeDate(value: string): string | null {
  const m = LOOSE_DATE.exec(value.trim());
  if (!m) return null;
  const [, y = '', mo = '', d = '', h, mi = '00', s = '00', zone] = m;
  const t = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (t.getUTCMonth() + 1 !== Number(mo) || t.getUTCDate() !== Number(d)) return null;
  if (h === undefined) return `${y}${mo}${d}`;
  if (Number(h) > 23 || Number(mi) > 59 || Number(s) > 60) return null;
  if (!zone || zone.toUpperCase() === 'Z') return `${y}${mo}${d}T${h}${mi}${s}${zone ? 'Z' : ''}`;
  const sign = zone.startsWith('-') ? -1 : 1;
  const minutes = sign * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(-2)));
  const utc = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi) - minutes,
    Number(s),
  );
  return `${new Date(utc).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
}

const DATE_PROPS = ['DTSTART', 'DTEND', 'DUE', 'RECURRENCE-ID', 'EXDATE', 'RDATE'];
const STAMPS = ['DTSTAMP', 'CREATED', 'LAST-MODIFIED', 'COMPLETED'];

const write = (p: IcsProp): string =>
  `${p.name}${p.params.map(([k, v]) => `;${k}=${/[;:,]/.test(v) && !v.includes('"') ? `"${v}"` : v}`).join('')}:${p.value}`;

const title = (c: IcsComponent): string =>
  unescapeText(propValue(c, 'SUMMARY')).trim().slice(0, 60);

/** Lignes d'un composant : les siennes (`own`) et celles de ses sous-composants (rappels), à laisser telles quelles. */
function split(component: IcsComponent): { own: string[]; nested: string[] } {
  const own: string[] = [];
  const nested: string[] = [];
  let depth = 0;
  for (const line of component.lines.slice(1, -1)) {
    if (/^BEGIN:/i.test(line)) depth += 1;
    (depth ? nested : own).push(line);
    if (/^END:/i.test(line)) depth -= 1;
  }
  return { own, nested };
}

export function repairCalendar(
  text: string,
  { wrongEncoding = false, now = new Date() }: { wrongEncoding?: boolean; now?: Date } = {},
): RepairResult {
  const report = new Report();
  if (wrongEncoding) report.add('encoding');
  if (/(?:^|[^\r])\n|\r(?!\n)/.test(text)) report.add('lineEndings');
  const long = text.split(/\r\n|\r|\n/).filter((l) => l.length > 25 && byteLength(l) > 75).length;
  if (long) report.add('longLines', '', long);

  const parsed = parseIcs(balance(text, report).join('\r\n'));
  if (parsed.calendars.length > 1) report.add('severalCalendars', '', parsed.calendars.length);
  const header = parsed.calendars[0] ?? null;
  // Un bloc ajouté par `balance` n'a pas d'en-tête : c'est déjà dit par « noCalendar »
  if (header && propValue(header, 'VERSION').trim() !== '2.0') report.add('version');
  if (header && !propValue(header, 'PRODID').trim()) report.add('prodid');
  if (header && propValue(header, 'METHOD'))
    report.add('method', propValue(header, 'METHOD').trim());

  const defined = new Set(parsed.timezones.map((z) => propValue(z, 'TZID')));
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const seen = new Map<string, string[]>();
  const newUid = (): string => `${crypto.randomUUID()}@grichard.eu`;

  const repair = (item: IcsComponent): IcsComponent | null => {
    const name = title(item);
    const { own, nested } = split(item);
    let list = own.flatMap((l) => parseContentLine(l) ?? []);
    const get = (key: string) => list.find((p) => p.name === key);
    const drop = (key: string) => {
      list = list.filter((p) => p.name !== key);
    };

    for (const p of list) {
      if (STAMPS.includes(p.name) && !/^\d{8}T\d{6}Z$/.test(p.value.trim())) {
        const fixed = normalizeDate(p.value);
        // Une date de création illisible ne sert à rien : mieux vaut l'enlever
        p.value = fixed
          ? fixed.includes('T')
            ? fixed.replace(/Z?$/, 'Z')
            : `${fixed}T000000Z`
          : '';
        report.add('dateFormat', name);
        continue;
      }
      if (!DATE_PROPS.includes(p.name)) continue;
      const isPeriod = param(p, 'VALUE')?.toUpperCase() === 'PERIOD';
      if (isPeriod) continue;
      const values = p.value.split(',').map((v) => v.trim());
      if (values.some((v) => !/^\d{8}(?:T\d{6}Z?)?$/.test(v) || !normalizeDate(v))) {
        const fixed = values.map(normalizeDate).filter((v) => v !== null);
        p.value = fixed.join(',');
        report.add('dateFormat', name);
      } else p.value = values.join(',');
      const day = /^\d{8}$/.test(p.value.split(',')[0] ?? '');
      const declared = param(p, 'VALUE')?.toUpperCase() === 'DATE';
      if (p.value && day !== declared) {
        p.params = p.params.filter(([k]) => k !== 'VALUE' && !(day && k === 'TZID'));
        if (day) p.params.push(['VALUE', 'DATE']);
        report.add('dateValue', name);
      }
      if (p.value.endsWith('Z')) p.params = p.params.filter(([k]) => k !== 'TZID');
      const tzid = param(p, 'TZID');
      if (tzid && !defined.has(tzid)) {
        const zone = resolveZone(tzid);
        if (!zone) report.add('zoneUnknown', tzid);
        else if (zone !== tzid) {
          p.params = p.params.map(([k, v]) => [k, k === 'TZID' ? zone : v]);
          report.add('zoneName', tzid);
        }
      }
    }
    list = list.filter((p) => p.value || ![...DATE_PROPS, ...STAMPS].includes(p.name));

    const start = get('DTSTART');
    if (item.type === 'VEVENT') {
      if (!start) {
        report.add('noStart', name);
        return null;
      }
      if (get('DTEND') && get('DURATION')) {
        drop('DURATION');
        report.add('endAndDuration', name);
      }
      const end = get('DTEND');
      const at = (p: IcsProp) => parseIcsDate(p.value, param(p, 'TZID'), parsed.timezones);
      if (end) {
        const [a, b] = [at(start), at(end)];
        const mixed = (a?.kind === 'date') !== (b?.kind === 'date');
        if (
          mixed ||
          (a?.ms != null && b?.ms != null && (b.ms < a.ms || (a.kind === 'date' && b.ms === a.ms)))
        ) {
          drop('DTEND');
          report.add('endBeforeStart', name);
        }
      }
      const duration = get('DURATION');
      if (duration && (parseDuration(duration.value) ?? -1) < 0) {
        drop('DURATION');
        report.add('endBeforeStart', name);
      }
    }
    const rule = get('RRULE');
    if (
      rule &&
      !/(?:^|;)FREQ=(?:SECONDLY|MINUTELY|HOURLY|DAILY|WEEKLY|MONTHLY|YEARLY)(?:;|$)/i.test(
        rule.value.trim(),
      )
    )
      report.add('rrule', name);

    if (!get('DTSTAMP')) {
      list.unshift({ name: 'DTSTAMP', params: [], value: stamp });
      report.add('dtstamp', name);
    }
    const uid = get('UID');
    if (!uid?.value.trim()) {
      drop('UID');
      list.unshift({ name: 'UID', params: [], value: newUid() });
      report.add('uid', name);
    } else {
      // Même identifiant : copie identique (retirée), ou un autre événement que l'agenda écraserait (nouvel identifiant)
      const key = `${item.type}|${eventKey(item)}`;
      const content = [...list.filter((p) => p.name !== 'DTSTAMP').map(write), ...nested].join(
        '\n',
      );
      const known = seen.get(key);
      if (known?.includes(content)) {
        report.add('duplicate', name);
        return null;
      }
      if (known) {
        known.push(content);
        uid.value = newUid();
        report.add('sameUid', name);
      } else seen.set(key, [content]);
    }
    const lines = [`BEGIN:${item.type}`, ...list.map(write), ...nested, `END:${item.type}`];
    return { ...item, props: list, lines };
  };

  const items = parsed.calendars
    .flatMap((c) => c.children.filter((x) => ITEMS.includes(x.type)))
    .flatMap((item) => repair(item) ?? []);
  const events = items.filter((i) => i.type === 'VEVENT').length;
  if (!items.length) report.add('noEvents');

  const calendar: IcsComponent | null = header && {
    ...header,
    props: header.props
      .filter((p) => p.name !== 'VERSION' && (p.name !== 'PRODID' || p.value.trim()))
      .map((p) => ({ ...p })),
  };
  const output = items.length
    ? buildCalendar({ calendar, events: items, timezones: parsed.timezones })
    : '';
  const bytes = byteLength(output);
  if (bytes > GOOGLE_LIMIT) report.add('tooBig');
  const findings = report.list();
  return {
    findings,
    text: output,
    bytes,
    events,
    others: items.length - events,
    valid: findings.every((f) => f.severity === 'info'),
  };
}
