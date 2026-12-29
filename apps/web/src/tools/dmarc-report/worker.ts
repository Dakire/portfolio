// Décompression, lecture et analyse des rapports hors du fil principal.
import type { Delimiter } from '@grichard/tools-core/csv';
import {
  readReports,
  reportsToCsv,
  summarizeReports,
  type CsvColumn,
  type DomainSummary,
  type ReadResult,
} from '@grichard/tools-core/mail/dmarc-report';
import { serveWorker } from '../ui/serveWorker';

export interface ReportRequest {
  id: number;
  files: File[];
  /** Export à renvoyer. */
  csv?: { labels: Record<CsvColumn, string>; delimiter: Delimiter };
}
export interface ReportReply {
  domains: DomainSummary[];
  reports: number;
  problems: ReadResult['problems'];
  duplicates: number;
  file: Blob | null;
}

let last: { id: number; read: Promise<ReadResult> } | null = null;

serveWorker(async ({ id, files, csv }: ReportRequest): Promise<ReportReply> => {
  if (last?.id !== id)
    last = {
      id,
      read: readReports(
        files.map((f) => ({
          name: f.name,
          read: async () => new Uint8Array(await f.arrayBuffer()),
        })),
      ),
    };
  const { reports, problems, duplicates } = await last.read;
  return {
    domains: csv ? [] : summarizeReports(reports),
    reports: reports.length,
    problems,
    duplicates,
    file: csv ? new Blob(['\ufeff', reportsToCsv(reports, csv.labels, csv.delimiter)]) : null,
  };
});
