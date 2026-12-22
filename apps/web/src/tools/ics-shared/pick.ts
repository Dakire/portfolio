// Choix d'un fichier .ics sur la page ; la lecture se fait dans un worker (readIcs.ts).
const MAX_BYTES = 50 * 1024 * 1024;

/** `id` : numéro propre à chaque choix, pour ne pas analyser deux fois le même fichier. */
export interface Picked {
  id: number;
  file: File;
}
/** `tooBig` : refusé avant toute lecture. */
export interface Slot {
  picked: Picked | null;
  tooBig: boolean;
}
export const NO_FILE: Slot = { picked: null, tooBig: false };

let lastId = 0;
export const pickFile = (file: File): Slot =>
  file.size > MAX_BYTES
    ? { picked: null, tooBig: true }
    : { picked: { id: ++lastId, file }, tooBig: false };

/** Fichier et message d'erreur à montrer dans la zone de dépôt ; `error` : refus prononcé par le worker. */
export function slotProps(
  { picked, tooBig }: Slot,
  error: string | null | undefined,
  messages: Record<string, string>,
): { file: File | null; error: string | undefined } {
  const code = tooBig ? 'tooBig' : error;
  return code
    ? { file: null, error: messages[code] }
    : { file: picked?.file ?? null, error: undefined };
}
