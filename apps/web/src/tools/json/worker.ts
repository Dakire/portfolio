// Analyse et mise en forme hors du fil principal : un document de plusieurs mégaoctets ne fige pas la page.
import {
  byteLength,
  parseJson,
  serialize,
  type JsonParseResult,
  type JsonStats,
} from '@grichard/tools-core/json';
import { serveWorker } from '../ui/serveWorker';

export interface FormatRequest {
  text: string;
  indent: number | '\t';
  sortKeys: boolean;
}
export type FormatResult =
  | { ok: true; output: string; stats: JsonStats; bytes: { before: number; after: number } }
  | Extract<JsonParseResult, { ok: false }>;

// Changer la mise en forme ne refait pas l'analyse
let last: { text: string; parsed: JsonParseResult } | null = null;

serveWorker(({ text, indent, sortKeys }: FormatRequest): FormatResult => {
  if (last?.text !== text) last = { text, parsed: parseJson(text) };
  const { parsed } = last;
  if (!parsed.ok) return parsed;
  const output = serialize(parsed.node, { indent, sortKeys });
  return {
    ok: true,
    output,
    stats: parsed.stats,
    bytes: { before: byteLength(text), after: byteLength(output) },
  };
});
