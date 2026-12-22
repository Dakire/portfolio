// Comparaison hors du fil principal : deux gros fichiers très différents ne figent pas la page.
import { diffTexts, type DiffOptions, type TextDiff } from '@grichard/tools-core/diff';

export interface DiffRequest {
  id: number;
  a: string;
  b: string;
  options: DiffOptions;
}
export interface DiffResponse {
  id: number;
  diff: TextDiff;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<DiffRequest>) => void) | null;
  postMessage: (message: DiffResponse) => void;
};

scope.onmessage = ({ data }) => {
  scope.postMessage({ id: data.id, diff: diffTexts(data.a, data.b, data.options) });
};
