import { parseIcs, type ParsedIcs } from '@grichard/tools-core/ics/parse';
import type { Picked } from './pick';

export interface IcsRead {
  parsed: ParsedIcs | null;
  /** Clé de `ui.errors`. */
  error: 'notIcs' | 'read' | null;
  /** Le texte contient des caractères de remplacement : le fichier n'est probablement pas en UTF-8. */
  encoding: boolean;
}

async function readIcs(file: File): Promise<IcsRead> {
  try {
    const text = await file.text();
    if (!/BEGIN:VCALENDAR/i.test(text) && !/BEGIN:VEVENT/i.test(text))
      return { parsed: null, error: 'notIcs', encoding: false };
    return { parsed: parseIcs(text), error: null, encoding: text.includes('\ufffd') };
  } catch {
    return { parsed: null, error: 'read', encoding: false };
  }
}

/** Lecture des fichiers choisis, dans un worker : un même fichier n'est analysé qu'une fois, seuls ceux de la demande sont gardés. */
export function createIcsReader() {
  const cache = new Map<number, Promise<IcsRead>>();
  return (...picked: (Picked | null)[]): Promise<(IcsRead | null)[]> => {
    const keep = new Set(picked.map((p) => p?.id));
    for (const id of cache.keys()) if (!keep.has(id)) cache.delete(id);
    return Promise.all(
      picked.map((p) => {
        if (!p) return null;
        let found = cache.get(p.id);
        if (!found) cache.set(p.id, (found = readIcs(p.file)));
        return found;
      }),
    );
  };
}
