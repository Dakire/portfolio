// Comparaison hors du fil principal : deux gros fichiers très différents ne figent pas la page.
import { diffTexts, type DiffOptions } from '@grichard/tools-core/diff';
import { serveWorker } from '../ui/serveWorker';

export interface DiffRequest {
  a: string;
  b: string;
  options: DiffOptions;
}

serveWorker(({ a, b, options }: DiffRequest) => diffTexts(a, b, options));
