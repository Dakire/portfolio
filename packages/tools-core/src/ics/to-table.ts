// Calendrier -> tableau (CSV ou Excel) : une ligne par événement, dates dans le fuseau demandé. Une série récurrente tient sur
// une ligne, avec sa règle : la dérouler produirait un nombre d'occurrences parfois infini.
import type { Delimiter } from '../csv.js';
import { excelDay, writeXlsx, type XlsxCell } from '../xlsx.js';
import { eventDate, eventEndMs, offsetMinutes, type IcsDate } from './dates.js';
import {
  eventUid,
  param,
  propValue,
  props,
  unescapeText,
  type IcsComponent,
  type ParsedIcs,
} from './parse.js';

export const TABLE_COLUMNS = [
  'title',
  'startDate',
  'startTime',
  'endDate',
  'endTime',
  'allDay',
  'location',
  'description',
  'organizer',
  'attendees',
  'categories',
  'status',
  'url',
  'recurrence',
  'uid',
] as const;
export type TableColumn = (typeof TABLE_COLUMNS)[number];

interface Moment {
  y: number;
  mo: number;
  d: number;
  /** Minutes depuis minuit ; null pour un jour entier. */
  minutes: number | null;
}
export interface TableRow {
  start: Moment | null;
  end: Moment | null;
  allDay: boolean;
  text: Record<
    Exclude<TableColumn, 'startDate' | 'startTime' | 'endDate' | 'endTime' | 'allDay'>,
    string
  >;
}
export interface IcsTable {
  rows: TableRow[];
  /** Colonnes qui contiennent au moins une valeur, dans l'ordre de TABLE_COLUMNS. */
  columns: TableColumn[];
  /** Événements récurrents (une seule ligne chacun). */
  recurring: number;
  /** Événements sans date de début lisible. */
  undated: number;
  /** Fuseaux inconnus : leurs heures sont laissées telles qu'écrites. */
  unknownZones: string[];
}

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

const utcMoment = (ms: number, allDay = false): Moment => {
  const t = new Date(ms);
  return {
    y: t.getUTCFullYear(),
    mo: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    minutes: allDay ? null : t.getUTCHours() * 60 + t.getUTCMinutes(),
  };
};
const wall = (date: IcsDate): Moment => ({
  y: date.y,
  mo: date.mo,
  d: date.d,
  minutes: date.kind === 'date' ? null : date.h * 60 + date.mi,
});

/** Nom et adresse d'un participant : « Anne Martin <anne@example.com> ». */
function person(p: ReturnType<typeof props>[number]): string {
  const mail = p.value.trim().replace(/^mailto:/i, '');
  const name = param(p, 'CN')?.trim() ?? '';
  return name && name !== mail ? `${name} <${mail}>` : mail;
}

/** `zone` : fuseau IANA dans lequel écrire les heures. */
export function calendarTable(parsed: ParsedIcs, { zone }: { zone: string }): IcsTable {
  const unknown = new Set<string>();
  let recurring = 0;
  let undated = 0;
  /** Heure d'un instant dans le fuseau demandé ; un horaire flottant ou de fuseau inconnu reste tel qu'écrit. */
  const shown = (date: IcsDate): Moment => {
    if (date.kind === 'zoned' && date.ms === null && date.tzid) unknown.add(date.tzid);
    return date.kind === 'date' ||
      date.kind === 'floating' ||
      date.ms === null ||
      date.tzid === zone
      ? wall(date)
      : utcMoment(date.ms + offsetMinutes(date.ms, zone) * 60_000);
  };

  const rowOf = (event: IcsComponent): { row: TableRow; order: number } => {
    const start = eventDate(event, 'DTSTART', parsed.timezones);
    const text = (name: string) => unescapeText(propValue(event, name)).trim();
    let end: Moment | null = null;
    if (start) {
      const written = eventDate(event, 'DTEND', parsed.timezones);
      const endMs = eventEndMs(event, parsed.timezones);
      // La fin d'un jour entier est exclue dans le format ; dans un tableau, on attend le dernier jour
      if (start.kind === 'date')
        end = utcMoment(Math.max(start.ms ?? 0, (endMs ?? 0) - 86_400_000), true);
      else if (written) end = shown(written);
      else if (endMs !== null)
        end =
          start.kind === 'floating'
            ? utcMoment(endMs)
            : utcMoment(endMs + offsetMinutes(endMs, zone) * 60_000);
    } else undated += 1;
    const recurrence = propValue(event, 'RRULE').trim();
    if (recurrence || propValue(event, 'RDATE')) recurring += 1;
    return {
      order: start
        ? (start.ms ?? Date.UTC(start.y, start.mo - 1, start.d, start.h, start.mi))
        : Infinity,
      row: {
        start: start && shown(start),
        end,
        allDay: start?.kind === 'date',
        text: {
          title: text('SUMMARY'),
          location: text('LOCATION'),
          description: text('DESCRIPTION'),
          organizer: props(event, 'ORGANIZER').map(person).join('; '),
          attendees: props(event, 'ATTENDEE').map(person).join('; '),
          categories: props(event, 'CATEGORIES')
            .map((p) => unescapeText(p.value))
            .join(', '),
          status: text('STATUS'),
          url: propValue(event, 'URL').trim(),
          recurrence,
          uid: eventUid(event),
        },
      },
    };
  };

  const sorted = parsed.events
    .map(rowOf)
    .sort((a, b) => (a.order === b.order ? 0 : a.order < b.order ? -1 : 1));
  const rows = sorted.map((r) => r.row);
  const used = (column: TableColumn): boolean => {
    if (column === 'title' || column === 'startDate' || column === 'endDate') return true;
    if (column === 'allDay') return rows.some((r) => r.allDay);
    if (column === 'startTime' || column === 'endTime') return rows.some((r) => !r.allDay);
    return rows.some((r) => r.text[column]);
  };
  return {
    rows,
    columns: TABLE_COLUMNS.filter(used),
    recurring,
    undated,
    unknownZones: [...unknown],
  };
}

export interface TableLabels {
  columns: Record<TableColumn, string>;
  yes: string;
  no: string;
}

const isoDate = (m: Moment | null): string => (m ? `${pad(m.y, 4)}-${pad(m.mo)}-${pad(m.d)}` : '');
const isoTime = (m: Moment | null): string =>
  m && m.minutes !== null ? `${pad(Math.floor(m.minutes / 60))}:${pad(m.minutes % 60)}` : '';

/** Texte d'une cellule : dates AAAA-MM-JJ et heures HH:MM, sans ambiguïté et reconnues par les tableurs. */
export function cellText(row: TableRow, column: TableColumn, labels: TableLabels): string {
  switch (column) {
    case 'startDate':
      return isoDate(row.start);
    case 'startTime':
      return isoTime(row.start);
    case 'endDate':
      return isoDate(row.end);
    case 'endTime':
      return isoTime(row.end);
    case 'allDay':
      return row.allDay ? labels.yes : labels.no;
    default:
      return row.text[column];
  }
}

/**
 * Un titre d'invitation vient parfois d'un inconnu : « =HYPERLINK(…) » serait exécuté par le tableur. Une apostrophe le rend
 * inerte ; les nombres et numéros de téléphone (« +33 1… », « -5 ») ne sont pas touchés.
 */
const guard = (text: string): string =>
  /^[=+\-@\t\r]/.test(text) && !/^[+-]?[\d\s().,/-]+$/.test(text) ? `'${text}` : text;

export function tableToCsv(table: IcsTable, labels: TableLabels, delimiter: Delimiter): string {
  const quote = (text: string): string =>
    text.includes(delimiter) || /["\r\n]|^\s|\s$/.test(text)
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  const lines = [
    table.columns.map((c) => quote(labels.columns[c])),
    ...table.rows.map((r) => table.columns.map((c) => quote(guard(cellText(r, c, labels))))),
  ];
  return `${lines.map((l) => l.join(delimiter)).join('\r\n')}\r\n`;
}

const WIDTHS: Partial<Record<TableColumn, number>> = {
  title: 36,
  startDate: 12,
  startTime: 9,
  endDate: 12,
  endTime: 9,
  allDay: 10,
  location: 28,
  description: 50,
  organizer: 30,
  attendees: 40,
};

export function tableToXlsx(
  table: IcsTable,
  labels: TableLabels,
  sheet: string,
): Uint8Array<ArrayBuffer> {
  const cell = (row: TableRow, column: TableColumn): XlsxCell => {
    const moment = column.startsWith('start') ? row.start : row.end;
    if (moment && (column === 'startDate' || column === 'endDate')) {
      const serial = excelDay(moment.y, moment.mo, moment.d);
      if (serial !== null) return { kind: 'date', serial };
    }
    if (moment && moment.minutes !== null && (column === 'startTime' || column === 'endTime'))
      return { kind: 'time', serial: moment.minutes / 1440 };
    return cellText(row, column, labels);
  };
  return writeXlsx({
    sheet,
    headers: table.columns.map((c) => labels.columns[c]),
    rows: table.rows.map((r) => table.columns.map((c) => cell(r, c))),
    widths: table.columns.map((c) => WIDTHS[c] ?? 16),
  });
}
