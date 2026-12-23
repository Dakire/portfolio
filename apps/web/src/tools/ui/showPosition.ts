/** Place le curseur sur une position d'une zone de texte (le caractère est sélectionné) et fait défiler jusqu'à sa ligne. */
export function showPosition(el: HTMLTextAreaElement, position: number, line: number): void {
  const at = Math.min(position, el.value.length);
  el.focus();
  el.setSelectionRange(at, Math.min(at + 1, el.value.length));
  const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
  el.scrollTop = Math.max(0, (line - 1) * lineHeight - el.clientHeight / 2);
}
