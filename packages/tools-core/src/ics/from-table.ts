// Tableau (CSV, ou cellules collées depuis Excel) -> calendrier .ics. Les colonnes sont reconnues à leur titre (français, anglais,
// exports Google et Outlook) ; une ligne illisible est signalée avec son numéro, jamais devinée.
import { detectDelimiter, parseCsv, type Delimiter } from '../csv.js';
import { buildCalendar, byteLength, escapeText } from './build.js';
import { zonedToUtc } from './dates.js';
import type { IcsComponent } from './parse.js';

export const TABLE_FIELDS = [
  'title',
  'startDate',
  'startTime',
  'endDate',
  'endTime',
  'allDay',
  'location',
  'description',
  'url',
  'private',
] as const;
export type TableField = (typeof TABLE_FIELDS)[number];
/** Rang de la colonne de chaque champ ; absent : pas de colonne. */
export type Mapping = Partial<Record<TableField, number>>;
export const DATE_ORDERS = ['dmy', 'mdy'] as const;
export type DateOrder = (typeof DATE_ORDERS)[number];

const NAMES: Record<TableField, string[]> = {
  title: [
    'subject',
    'title',
    'summary',
    'event',
    'event name',
    'event title',
    'name',
    'objet',
    'titre',
    'sujet',
    'evenement',
    'nom',
    'intitule',
  ],
  startDate: [
    'start date',
    'start',
    'begin',
    'begin date',
    'date',
    'day',
    'start datetime',
    'date de debut',
    'date debut',
    'debut',
    'commence le',
    'jour',
  ],
  startTime: [
    'start time',
    'begin time',
    'time',
    'heure de debut',
    'heure debut',
    'heure',
    'commence a',
    'debut heure',
  ],
  endDate: [
    'end date',
    'end',
    'finish',
    'end datetime',
    'date de fin',
    'date fin',
    'fin',
    'termine le',
  ],
  endTime: ['end time', 'finish time', 'heure de fin', 'heure fin', 'termine a', 'fin heure'],
  allDay: [
    'all day event',
    'all day',
    'allday',
    'journee entiere',
    'toute la journee',
    'jour entier',
  ],
  location: [
    'location',
    'place',
    'where',
    'venue',
    'address',
    'lieu',
    'emplacement',
    'adresse',
    'salle',
    'endroit',
  ],
  description: [
    'description',
    'notes',
    'note',
    'details',
    'comment',
    'comments',
    'body',
    'commentaire',
    'commentaires',
    'remarque',
    'remarques',
  ],
  url: ['url', 'link', 'web', 'website', 'lien', 'site'],
  private: ['private', 'prive'],
};
const plain = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function guessMapping(headers: string[]): Mapping {
  const titles = headers.map(plain);
  const mapping: Mapping = {};
  for (const field of TABLE_FIELDS) {
    // Les noms sont classés du plus précis au plus vague
    for (const name of NAMES[field]) {
      const at = titles.indexOf(name);
      if (at === -1) continue;
      mapping[field] = at;
      break;
    }
  }
  return mapping;
}

interface Day {
  y: number;
  mo: number;
  d: number;
}
const valid = ({ y, mo, d }: Day): boolean => {
  const t = new Date(Date.UTC(y, mo - 1, d));
  return y >= 1900 && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
};
const ISO = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s]+(.+))?$/;
const NUMERIC = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:,?\s+(.+))?$/;

/** Date, et l'heure qui la suit parfois dans la même cellule. */
export function parseDay(text: string, order: DateOrder): { day: Day; rest: string } | null {
  const t = text.trim();
  const iso = ISO.exec(t);
  if (iso) {
    const day = { y: Number(iso[1]), mo: Number(iso[2]), d: Number(iso[3]) };
    return valid(day) ? { day, rest: iso[4] ?? '' } : null;
  }
  const m = NUMERIC.exec(t);
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  const y = Number(m[3]) + (m[3]?.length === 2 ? 2000 : 0);
  const day = order === 'dmy' ? { y, mo: b, d: a } : { y, mo: a, d: b };
  return valid(day) ? { day, rest: m[4] ?? '' } : null;
}

/** « 9:30 », « 09:30:00 », « 9h30 », « 9h », « 9 AM », « 9:30 PM » -> minutes depuis minuit ; null si illisible. */
export function parseTime(text: string): number | null {
  const m =
    /^(\d{1,2})(?:\s*[:h.]\s*(\d{2})?(?::(\d{2})(?:\.\d+)?)?)?\s*([ap])?\.?\s*(m)?\.?$/i.exec(
      text.trim(),
    );
  if (!m) return null;
  let h = Number(m[1]);
  const mi = Number(m[2] ?? 0);
  if (Boolean(m[4]) !== Boolean(m[5])) return null;
  if (!m[4] && !/[:h.]/i.test(text)) return null; // « 9 » seul : trop ambigu
  if (m[4]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[4].toLowerCase() === 'p' ? 12 : 0);
  }
  if (h === 24 && mi === 0) return 1440;
  return h < 24 && mi < 60 ? h * 60 + mi : null;
}

/** Ordre jour/mois déduit des dates ; `sure` est faux si aucune ne permet de trancher. */
export function guessOrder(
  dates: string[],
  fallback: DateOrder,
): { order: DateOrder; sure: boolean } {
  let seen = false;
  for (const text of dates) {
    const m = NUMERIC.exec(text.trim());
    if (!m) continue;
    seen = true;
    if (Number(m[1]) > 12) return { order: 'dmy', sure: true };
    if (Number(m[2]) > 12) return { order: 'mdy', sure: true };
  }
  return { order: fallback, sure: !seen };
}

export type RowErrorCode = 'startDate' | 'startTime' | 'endDate' | 'endTime' | 'endBeforeStart';
export interface RowError {
  line: number;
  code: RowErrorCode;
  value: string;
}
export interface FromTableOptions {
  /** Fuseau IANA dans lequel les heures du tableau sont écrites. */
  zone: string;
  delimiter?: Delimiter | null;
  mapping?: Mapping | null;
  order?: DateOrder | null;
  fallbackOrder?: DateOrder;
  /** Durée donnée à un événement qui a une heure de début mais pas de fin. */
  defaultMinutes?: number;
  name?: string;
  untitled?: string;
  now?: Date;
}
export type FromTable =
  | {
      ok: true;
      headers: string[];
      mapping: Mapping;
      order: DateOrder;
      orderSure: boolean;
      text: string;
      bytes: number;
      events: number;
      errors: RowError[];
      /** Événements dont la fin manquait. */
      withoutEnd: number;
      preview: { title: string; start: string; end: string; allDay: boolean }[];
    }
  | {
      ok: false;
      error: 'empty' | 'unclosedQuote' | 'noStart';
      line?: number;
      headers: string[];
      mapping: Mapping;
    };

const PREVIEW = 8;
const pad = (n: number, width = 2): string => String(n).padStart(width, '0');
const dayMs = ({ y, mo, d }: Day): number => Date.UTC(y, mo - 1, d);
const basicDay = (ms: number): string => {
  const t = new Date(ms);
  return `${pad(t.getUTCFullYear(), 4)}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`;
};
const basicUtc = (ms: number): string =>
  `${new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;

/** Empreinte stable (deux FNV-1a de 32 bits) : réimporter le même tableau met à jour les événements au lieu de les doubler. */
function hash(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1000193];
  for (let i = 0; i < text.length; i += 1) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ text.charCodeAt(i), 0x85ebca6b);
  }
  return [a, b].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

const truthy = (s: string): boolean => /^(?:true|vrai|yes|oui|y|o|1|x)$/i.test(s.trim());

export function calendarFromTable(source: string, options: FromTableOptions): FromTable {
  const {
    zone,
    fallbackOrder = 'dmy',
    defaultMinutes = 60,
    name = '',
    untitled = 'Event',
  } = options;
  const text = source.replace(/^\ufeff/, '');
  const sep = /^sep=(.)(?:\r\n|\r|\n|$)/i.exec(text);
  const body = sep ? text.slice(sep[0].length) : text;
  const offset = sep ? 1 : 0;
  const delimiter = options.delimiter ?? detectDelimiter(body);
  const { rows, unclosed } = parseCsv(body, delimiter);
  const headers = rows.shift()?.cells.map((c) => c.trim()) ?? [];
  const mapping = options.mapping ?? guessMapping(headers);
  if (unclosed !== null)
    return { ok: false, error: 'unclosedQuote', line: unclosed + offset, headers, mapping };
  if (!rows.length) return { ok: false, error: 'empty', headers, mapping };
  if (mapping.startDate === undefined) return { ok: false, error: 'noStart', headers, mapping };

  const cell = (cells: string[], field: TableField): string => {
    const at = mapping[field];
    return at === undefined ? '' : (cells[at] ?? '').trim();
  };
  const guessed = guessOrder(
    rows.flatMap((r) => [cell(r.cells, 'startDate'), cell(r.cells, 'endDate')]),
    fallbackOrder,
  );
  const order = options.order ?? guessed.order;
  const stamp = basicUtc((options.now ?? new Date()).getTime());
  const errors: RowError[] = [];
  const events: IcsComponent[] = [];
  const preview: { title: string; start: string; end: string; allDay: boolean }[] = [];
  const uids = new Map<string, number>();
  let withoutEnd = 0;

  for (const { cells, line } of rows) {
    if (cells.every((c) => !c.trim())) continue; // ligne vide d'un tableur (« ;;; »)
    const fail = (code: RowErrorCode, value: string): void => {
      errors.push({ line: line + offset, code, value });
    };
    const startText = cell(cells, 'startDate');
    const start = parseDay(startText, order);
    if (!start) {
      fail('startDate', startText);
      continue;
    }
    const endText = cell(cells, 'endDate');
    const end = endText ? parseDay(endText, order) : null;
    if (endText && !end) {
      fail('endDate', endText);
      continue;
    }
    const startTimeText = cell(cells, 'startTime') || start.rest;
    const allDay = truthy(cell(cells, 'allDay')) || !startTimeText;
    const title = cell(cells, 'title') || untitled;
    let when: string[];
    let shown: { start: string; end: string };

    if (allDay) {
      const from = dayMs(start.day);
      const to = end ? dayMs(end.day) : from;
      if (to < from) {
        fail('endBeforeStart', endText);
        continue;
      }
      // La fin d'un jour entier est exclue : le lendemain du dernier jour
      when = [
        `DTSTART;VALUE=DATE:${basicDay(from)}`,
        `DTEND;VALUE=DATE:${basicDay(to + 86_400_000)}`,
      ];
      const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
      shown = { start: iso(from), end: iso(to) };
    } else {
      const startTime = parseTime(startTimeText);
      if (startTime === null) {
        fail('startTime', startTimeText);
        continue;
      }
      const endTimeText = cell(cells, 'endTime') || (end?.rest ?? '');
      const endTime = endTimeText ? parseTime(endTimeText) : null;
      if (endTimeText && endTime === null) {
        fail('endTime', endTimeText);
        continue;
      }
      // Heures « murales » en millisecondes, converties ensuite dans le fuseau
      const from = dayMs(start.day) + startTime * 60_000;
      let to = from + defaultMinutes * 60_000;
      if (endTime === null) withoutEnd += 1;
      else {
        to = dayMs(end?.day ?? start.day) + endTime * 60_000;
        if (to < from && !end) to += 86_400_000; // « 22:00 » à « 02:00 » : le lendemain
      }
      if (to < from) {
        fail('endBeforeStart', `${endText} ${endTimeText}`.trim());
        continue;
      }
      const utc = (ms: number): string => {
        const t = new Date(ms);
        return basicUtc(
          zonedToUtc(
            t.getUTCFullYear(),
            t.getUTCMonth() + 1,
            t.getUTCDate(),
            t.getUTCHours(),
            t.getUTCMinutes(),
            0,
            zone,
          ),
        );
      };
      when = [`DTSTART:${utc(from)}`, `DTEND:${utc(to)}`];
      const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
      shown = { start: iso(from), end: iso(to) };
    }

    const base = hash(`${title}|${when[0]}`);
    const copy = (uids.get(base) ?? 0) + 1;
    uids.set(base, copy);
    const url = cell(cells, 'url');
    const [location, description] = [cell(cells, 'location'), cell(cells, 'description')];
    events.push({
      type: 'VEVENT',
      props: [],
      children: [],
      lines: [
        'BEGIN:VEVENT',
        `UID:${base}${copy > 1 ? `-${copy}` : ''}@grichard.eu`,
        `DTSTAMP:${stamp}`,
        ...when,
        `SUMMARY:${escapeText(title)}`,
        ...(location ? [`LOCATION:${escapeText(location)}`] : []),
        ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
        ...(/^https?:\/\/\S+$/i.test(url) ? [`URL:${url}`] : []),
        ...(truthy(cell(cells, 'private')) ? ['CLASS:PRIVATE'] : []),
        'END:VEVENT',
      ],
    });
    if (preview.length < PREVIEW) preview.push({ title, ...shown, allDay });
  }

  const calendar: IcsComponent = {
    type: 'VCALENDAR',
    children: [],
    lines: [],
    props: [
      { name: 'CALSCALE', params: [], value: 'GREGORIAN' },
      ...(name.trim()
        ? [{ name: 'X-WR-CALNAME', params: [], value: escapeText(name.trim()) }]
        : []),
    ],
  };
  const out = events.length ? buildCalendar({ calendar, events }) : '';
  return {
    ok: true,
    headers,
    mapping,
    order,
    orderSure: guessed.sure,
    text: out,
    bytes: byteLength(out),
    events: events.length,
    errors,
    withoutEnd,
    preview,
  };
}
