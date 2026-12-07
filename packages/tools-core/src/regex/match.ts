// Testeur d'expressions régulières (moteur JavaScript du navigateur) : compilation, correspondances, remplacement.
// Aucune dépendance au DOM : le site l'exécute dans un Web Worker, pour pouvoir couper une expression qui s'emballe.

export const FLAGS = ['g', 'i', 'm', 's', 'u', 'y', 'd', 'v'] as const;
export type Flag = (typeof FLAGS)[number];

export interface RegexMatch {
  index: number;
  end: number;
  value: string;
  /** Groupes numérotés (1, 2…) ; undefined si le groupe n'a pas participé. */
  groups: (string | undefined)[];
  /** Groupes nommés. */
  named: Record<string, string | undefined>;
}

export type Compiled = { ok: true; regex: RegExp } | { ok: false; error: string };

/** Drapeaux valides, sans doublon, dans l'ordre canonique ; « u » et « v » s'excluent (on garde « v »). */
export function normalizeFlags(flags: string): string {
  const set = new Set(
    [...flags].filter((f): f is Flag => (FLAGS as readonly string[]).includes(f)),
  );
  if (set.has('v')) set.delete('u');
  return FLAGS.filter((f) => set.has(f)).join('');
}

export function compile(pattern: string, flags: string): Compiled {
  try {
    return { ok: true, regex: new RegExp(pattern, normalizeFlags(flags)) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Toutes les correspondances (ou la première sans « g » ni « y »), bornées à `limit`.
 * Une correspondance vide fait avancer d'un caractère (d'un point de code avec « u » ou « v ») pour ne pas boucler.
 */
export function findMatches(
  regex: RegExp,
  text: string,
  limit = 1000,
): { matches: RegexMatch[]; truncated: boolean } {
  const global = regex.global || regex.sticky;
  const re = new RegExp(regex.source, global ? regex.flags : `${regex.flags}g`);
  const matches: RegexMatch[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    matches.push({
      index: m.index,
      end: m.index + m[0].length,
      value: m[0],
      groups: m.slice(1),
      named: { ...m.groups },
    });
    if (!global || matches.length >= limit) break;
    if (m[0] === '') {
      const unicode = re.unicode || re.flags.includes('v');
      const cp = unicode ? text.codePointAt(re.lastIndex) : undefined;
      re.lastIndex += cp !== undefined && cp > 0xffff ? 2 : 1;
    }
  }
  return { matches, truncated: global && matches.length >= limit && re.exec(text) !== null };
}

/** Remplacement, avec la syntaxe de String.prototype.replace ($1, $<nom>, $&, $$). Sans « g », seule la première. */
export function replaceAll(regex: RegExp, text: string, replacement: string): string {
  return text.replace(regex, replacement);
}

/** Échappe un texte pour qu'il soit lu littéralement dans une expression. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}

/** Écriture d'un littéral JavaScript : /motif/drapeaux (les « / » non échappés le sont). */
export function toJsLiteral(pattern: string, flags: string): string {
  return `/${escapeSlashes(pattern)}/${normalizeFlags(flags)}`;
}

/** Chaîne pour preg_match en PHP (PCRE) : délimiteur « / », entre apostrophes. Les drapeaux propres à JS sont retirés. */
export function toPhp(pattern: string, flags: string): string {
  const php = [...normalizeFlags(flags)].filter((f) => 'imsu'.includes(f)).join('');
  const body = escapeSlashes(pattern).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `'/${body}/${php}'`;
}

function escapeSlashes(pattern: string): string {
  let out = '';
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (c === '\\') {
      out += c + (pattern[i + 1] ?? '');
      i++;
      continue;
    }
    if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    out += c === '/' && !inClass ? '\\/' : c;
  }
  return out;
}
