// Lecture et fusion des fichiers hors du fil principal ; la page ne reçoit que le bilan, puis le fichier quand elle le demande.
import { mergeCalendars, type MergeResult } from '@grichard/tools-core/ics/merge';
import type { Picked } from '../ics-shared/pick';
import { createIcsReader, type IcsRead } from '../ics-shared/readIcs';
import { serveWorker } from '../ui/serveWorker';

export interface MergeRequest {
  picked: Picked[];
  dedupe: boolean;
  name: string;
  /** Vrai : renvoyer le fichier produit. */
  get?: boolean;
}
export interface MergeReply {
  /** Un état par fichier demandé, dans le même ordre. */
  files: { id: number; error: IcsRead['error']; events: number; encoding: boolean }[];
  /** Absent tant qu'il n'y a pas deux calendriers lisibles. */
  merged: Omit<MergeResult, 'text'> | null;
  file: Blob | null;
}

const read = createIcsReader();
let last: { key: string; result: MergeResult } | null = null;

serveWorker(async ({ picked, dedupe, name, get }: MergeRequest): Promise<MergeReply> => {
  const reads = await read(...picked);
  const files = picked.map(({ id }, i) => ({
    id,
    error: reads[i]?.error ?? null,
    events: reads[i]?.parsed?.events.length ?? 0,
    encoding: reads[i]?.encoding ?? false,
  }));
  const parsed = reads.flatMap((r) => (r?.parsed ? [r.parsed] : []));
  if (parsed.length < 2) {
    last = null;
    return { files, merged: null, file: null };
  }
  // Télécharger ne refait pas la fusion
  const key = JSON.stringify([picked.map((p) => p.id), dedupe, name]);
  if (last?.key !== key) {
    last = null;
    last = { key, result: mergeCalendars(parsed, { dedupe, name }) };
  }
  const { text, ...merged } = last.result;
  return { files, merged, file: get ? new Blob([text]) : null };
});
