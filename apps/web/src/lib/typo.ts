// Typographie des titres et chapeaux.
// - Un composé court à trait d'union suivi d'un chiffre (P-256, CVE-2026-1234) ne doit pas être coupé en fin de ligne
//   (« P- » puis « 256 »), ni « aide-mémoire », « en-tête » et « e-mail » : le titre est découpé en segments, ceux à garder entiers vont dans un <span class="nobreak">.
// - La ponctuation haute (: ; ! ?) et les guillemets restent collés au mot voisin par une espace insécable.

export interface Segment {
  text: string;
  keep: boolean;
}

const NBSP = '\u00a0';

/** Espace insécable avant « : ; ! ? » et à l'intérieur des guillemets : la ponctuation haute ne commence jamais une ligne. */
export function frSpaces(text: string | undefined): string {
  return (text ?? '').replace(/ ([:;!?\u00bb])/g, `${NBSP}$1`).replace(/\u00ab /g, `\u00ab${NBSP}`);
}

const COMPOUND =
  /([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*-\p{N}[\p{L}\p{N}.]*|aide-mémoire|en-têtes?|e-mails?)/iu;

export function titleSegments(title: string): Segment[] {
  return title
    .split(COMPOUND)
    .filter((part) => part !== '')
    .map((part) => ({ text: frSpaces(part), keep: COMPOUND.test(part) && part.length <= 24 }));
}
