import { parseIcs, type ParsedIcs } from '@grichard/tools-core/ics/parse';

export const MAX_BYTES = 50 * 1024 * 1024;

/** Clé de `ui.errors`. */
export type IcsError = 'tooBig' | 'notIcs' | 'read';

export interface IcsRead {
  parsed: ParsedIcs | null;
  error: IcsError | null;
  /** Le texte contient des caractères de remplacement : le fichier n'est probablement pas en UTF-8. */
  encoding: boolean;
}

/** Lit et analyse un fichier .ics, sur la page ou dans un worker. */
export async function readIcs(file: File): Promise<IcsRead> {
  try {
    const text = await file.text();
    if (!/BEGIN:VCALENDAR/i.test(text) && !/BEGIN:VEVENT/i.test(text))
      return { parsed: null, error: 'notIcs', encoding: false };
    return { parsed: parseIcs(text), error: null, encoding: text.includes('\ufffd') };
  } catch {
    return { parsed: null, error: 'read', encoding: false };
  }
}
