// Lecture, contrôle et réparation d'un fichier .ics hors du fil principal.
import { repairCalendar, type RepairResult } from '@grichard/tools-core/ics/repair';
import { decodeText } from '@grichard/tools-core/text-file';
import type { Picked } from '../ics-shared/pick';
import { serveWorker } from '../ui/serveWorker';

export interface RepairRequest {
  picked: Picked;
  get?: boolean;
}
export interface RepairReply {
  /** Clé de `ui.errors`. */
  error: 'notIcs' | 'read' | null;
  result: Omit<RepairResult, 'text'> | null;
  file: Blob | null;
}

let last: { id: number; result: RepairResult } | null = null;

serveWorker(async ({ picked: { id, file }, get }: RepairRequest): Promise<RepairReply> => {
  if (last?.id !== id) {
    last = null;
    let decoded: ReturnType<typeof decodeText>;
    try {
      decoded = decodeText(new Uint8Array(await file.arrayBuffer()));
    } catch {
      return { error: 'read', result: null, file: null };
    }
    if (!decoded || !/BEGIN:V(?:CALENDAR|EVENT|TODO|JOURNAL)/i.test(decoded.text))
      return { error: 'notIcs', result: null, file: null };
    const wrongEncoding = !decoded.encoding.startsWith('utf-8');
    last = { id, result: repairCalendar(decoded.text, { wrongEncoding }) };
  }
  const { text, ...result } = last.result;
  return { error: null, result, file: get && text ? new Blob([text]) : null };
});
