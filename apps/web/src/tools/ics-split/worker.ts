// Lecture, découpage et écriture des fichiers hors du fil principal. Le contenu des fichiers produits reste ici : la page ne
// reçoit que leur liste, puis le fichier (ou l'archive) demandé.
import {
  splitCalendar,
  summarize,
  type SplitFile,
  type SplitMode,
  type SplitWarning,
} from '@grichard/tools-core/ics/split';
import { zipStore } from '@grichard/tools-core/zip';
import type { Picked } from '../ics-shared/pick';
import { createIcsReader, type IcsRead } from '../ics-shared/readIcs';
import { serveWorker } from '../ui/serveWorker';

/** Lignes affichées dans la liste des fichiers produits. */
const MAX_ROWS = 100;

export interface SplitRequest {
  picked: Picked;
  mode: SplitMode;
  count: number;
  maxBytes: number;
  /** Fichier voulu : son rang dans la liste, ou tous dans une archive. */
  get?: number | 'zip';
}
export interface SplitResult {
  error: IcsRead['error'];
  encoding: boolean;
  summary: (Omit<ReturnType<typeof summarize>, 'issues'> & { issues: number }) | null;
  split: {
    rows: Pick<SplitFile, 'name' | 'events' | 'bytes'>[];
    files: number;
    events: number;
    warnings: SplitWarning[];
  } | null;
  file: Blob | null;
}

const read = createIcsReader();
let last: { key: string; result: ReturnType<typeof splitCalendar> } | null = null;

serveWorker(async ({ picked, mode, count, maxBytes, get }: SplitRequest): Promise<SplitResult> => {
  const [ics] = await read(picked);
  const none = { summary: null, split: null, file: null };
  if (!ics?.parsed) return { error: ics?.error ?? 'read', encoding: false, ...none };

  // Télécharger ne refait pas le découpage
  const key = [picked.id, mode, count, maxBytes].join('|');
  if (last?.key !== key) {
    last = null; // libère le découpage précédent avant de faire le suivant
    const options = { mode, count, maxBytes, filename: picked.file.name };
    last = { key, result: splitCalendar(ics.parsed, options) };
  }
  const { files, warnings } = last.result;
  const status = { error: null, encoding: ics.encoding };
  if (get !== undefined) {
    const data =
      get === 'zip'
        ? zipStore(files.map((f) => ({ name: f.name, data: f.text })))
        : (files[get]?.text ?? '');
    return { ...status, ...none, file: new Blob([data]) };
  }
  const summary = summarize(ics.parsed);
  return {
    ...status,
    summary: { ...summary, issues: summary.issues.length },
    split: {
      rows: files.slice(0, MAX_ROWS).map(({ name, events, bytes }) => ({ name, events, bytes })),
      files: files.length,
      events: files.reduce((n, f) => n + f.events, 0),
      warnings,
    },
    file: null,
  };
});
