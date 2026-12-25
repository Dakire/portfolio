/**
 * Une zone de texte est mise en page d'un bloc, et son coût dépend surtout du nombre de lignes : dans Chromium 161, 3 000 lignes
 * demandent moins d'une demi-seconde, 10 000 lignes 8 s et 40 000 lignes 18 s, page figée. Un long texte n'est donc affiché qu'en partie.
 */
const MAX_LINES = 3000;

/** Début d'un texte, coupé en fin de ligne si possible ; le texte lui-même s'il est assez court. */
export function startOf(text: string, maxChars: number): string {
  let end = -1;
  for (let line = 0; line < MAX_LINES; line++) {
    const next = text.indexOf('\n', end + 1);
    if (next < 0 || next > maxChars) {
      if (text.length <= maxChars) return text;
      return text.slice(0, end > 0 ? end : maxChars);
    }
    end = next;
  }
  // Un retour à la ligne final n'est pas une ligne de plus
  return end + 1 >= text.length ? text : text.slice(0, end);
}
