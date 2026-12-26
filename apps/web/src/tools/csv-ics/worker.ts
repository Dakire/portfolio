// Conversion du tableau hors du fil principal ; le fichier n'est renvoyé que sur demande.
import {
  calendarFromTable,
  type FromTable,
  type FromTableOptions,
} from '@grichard/tools-core/ics/from-table';
import { serveWorker } from '../ui/serveWorker';

export interface CsvIcsRequest {
  text: string;
  options: FromTableOptions;
  get?: boolean;
}
type Ok = Extract<FromTable, { ok: true }>;
export interface CsvIcsReply {
  result:
    | (Omit<Ok, 'text' | 'errors'> & { errors: Ok['errors']; errorCount: number })
    | Extract<FromTable, { ok: false }>;
  file: Blob | null;
}

const MAX_ERRORS = 20;

serveWorker(({ text, options, get }: CsvIcsRequest): CsvIcsReply => {
  const result = calendarFromTable(text, options);
  if (!result.ok) return { result, file: null };
  const { text: ics, errors, ...rest } = result;
  return {
    result: { ...rest, errors: errors.slice(0, MAX_ERRORS), errorCount: errors.length },
    file: get && ics ? new Blob([ics]) : null,
  };
});
