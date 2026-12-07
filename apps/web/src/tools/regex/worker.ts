// Exécution d'une expression régulière hors du fil principal : une regex qui s'emballe (retour arrière catastrophique)
// ne fige pas la page ; Tool.tsx arrête ce worker au-delà d'un délai et en recrée un.
import {
  compile,
  findMatches,
  replaceAll,
  type RegexMatch,
} from '@grichard/tools-core/regex/match';

export interface RunRequest {
  id: number;
  pattern: string;
  flags: string;
  text: string;
  replacement: string | null;
}

export type RunResponse =
  | { id: number; ok: true; matches: RegexMatch[]; truncated: boolean; replaced: string | null }
  | { id: number; ok: false; error: string };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<RunRequest>) => void) | null;
  postMessage: (message: RunResponse) => void;
};

scope.onmessage = ({ data }) => {
  const compiled = compile(data.pattern, data.flags);
  if (!compiled.ok) {
    scope.postMessage({ id: data.id, ok: false, error: compiled.error });
    return;
  }
  const { matches, truncated } = findMatches(compiled.regex, data.text);
  const replaced =
    data.replacement === null ? null : replaceAll(compiled.regex, data.text, data.replacement);
  scope.postMessage({ id: data.id, ok: true, matches, truncated, replaced });
};
