// Lecture d'un calendrier et écriture du tableau hors du fil principal ; la page ne reçoit que le bilan et les premières lignes.
import type { Delimiter } from '@grichard/tools-core/csv';
import {
  calendarTable,
  cellText,
  tableToCsv,
  tableToXlsx,
  type IcsTable,
  type TableColumn,
  type TableLabels,
} from '@grichard/tools-core/ics/to-table';
import type { Picked } from '../ics-shared/pick';
import { createIcsReader, type IcsRead } from '../ics-shared/readIcs';
import { serveWorker } from '../ui/serveWorker';

const PREVIEW = 8;

export interface TableRequest {
  picked: Picked;
  zone: string;
  labels: TableLabels;
  /** Fichier à renvoyer. */
  get?: { format: 'xlsx'; sheet: string } | { format: 'csv'; delimiter: Delimiter };
}
export interface TableReply {
  error: IcsRead['error'];
  encoding: boolean;
  table: (Omit<IcsTable, 'rows'> & { count: number; preview: string[][] }) | null;
  file: Blob | null;
}

/** Colonnes montrées dans l'aperçu : les autres sont dans le fichier. */
const PREVIEW_COLUMNS: TableColumn[] = [
  'title',
  'startDate',
  'startTime',
  'endDate',
  'endTime',
  'location',
];

const read = createIcsReader();
let last: { key: string; table: IcsTable } | null = null;

serveWorker(async ({ picked, zone, labels, get }: TableRequest): Promise<TableReply> => {
  const [found] = await read(picked);
  const encoding = found?.encoding ?? false;
  if (!found?.parsed) return { error: found?.error ?? 'read', encoding, table: null, file: null };
  const key = `${picked.id}|${zone}`;
  if (last?.key !== key) last = { key, table: calendarTable(found.parsed, { zone }) };
  const { rows, ...summary } = last.table;
  const shown = PREVIEW_COLUMNS.filter((c) => summary.columns.includes(c));
  const file = !get
    ? null
    : get.format === 'xlsx'
      ? new Blob([tableToXlsx(last.table, labels, get.sheet)])
      : new Blob(['\ufeff', tableToCsv(last.table, labels, get.delimiter)]);
  return {
    error: null,
    encoding,
    table: {
      ...summary,
      count: rows.length,
      preview: rows.slice(0, PREVIEW).map((r) => shown.map((c) => cellText(r, c, labels))),
    },
    file,
  };
});
