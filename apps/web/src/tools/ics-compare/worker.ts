// Lecture, analyse et comparaison des calendriers hors du fil principal. Les événements complets restent ici : la page ne
// reçoit que ce qu'elle affiche (titre, date, différences).
import { buildCalendar } from '@grichard/tools-core/ics/build';
import {
  compareCalendars,
  type CompareOptions,
  type EventInfo,
  type Match,
} from '@grichard/tools-core/ics/compare';
import type { IcsDate } from '@grichard/tools-core/ics/dates';
import type { Picked } from '../ics-shared/pick';
import { createIcsReader, type IcsRead } from '../ics-shared/readIcs';
import { serveWorker } from '../ui/serveWorker';

export interface CompareRequest {
  source: Picked | null;
  destination: Picked | null;
  options: CompareOptions;
  /** Écrire aussi le calendrier des événements à importer. */
  build?: boolean;
}

export interface Row {
  summary: string;
  start: IcsDate | null;
  changes?: string[];
  by?: Match['by'];
  copies?: number;
}
export type FileReport = Pick<IcsRead, 'error' | 'encoding'>;
export interface ComparisonView {
  counts: ReturnType<typeof compareCalendars>['counts'];
  removedDuplicates: number;
  orphans: number;
  toImport: Row[];
  modified: Row[];
  onlyInDestination: Row[];
  matched: Row[];
  duplicatesSource: Row[];
  duplicatesDestination: Row[];
}
export interface CompareResult {
  source: FileReport | null;
  destination: FileReport | null;
  comparison: ComparisonView | null;
  file: Blob | null;
}

const read = createIcsReader();

const row = (d: EventInfo): Row => ({ summary: d.summary, start: d.start });
const matchRow = (m: Match): Row => ({ ...row(m.source), changes: m.changes, by: m.by });
const groupRow = (g: EventInfo[]): Row => ({ ...row(g[0] as EventInfo), copies: g.length });
const report = (r: IcsRead | null | undefined): FileReport | null =>
  r ? { error: r.error, encoding: r.encoding } : null;

serveWorker(async (request: CompareRequest): Promise<CompareResult> => {
  const [source, destination] = await read(request.source, request.destination);
  const result: CompareResult = {
    source: report(source),
    destination: report(destination),
    comparison: null,
    file: null,
  };
  if (!source?.parsed || !destination?.parsed) return result;

  const c = compareCalendars(source.parsed, destination.parsed, request.options);
  if (request.build) {
    const text = buildCalendar({
      calendar: source.parsed.calendars[0] ?? null,
      events: c.toImport.map((d) => d.event),
      timezones: source.parsed.timezones,
    });
    return { ...result, file: new Blob([text]) };
  }
  return {
    ...result,
    comparison: {
      counts: c.counts,
      removedDuplicates: c.removedDuplicates,
      orphans: c.orphanExceptions.length,
      toImport: c.toImport.map(row),
      modified: c.modified.map(matchRow),
      onlyInDestination: c.onlyInDestination.map(row),
      matched: c.matched.map(matchRow),
      duplicatesSource: c.duplicatesSource.map(groupRow),
      duplicatesDestination: c.duplicatesDestination.map(groupRow),
    },
  };
});
