// Découpe d'une expression régulière en éléments, pour l'expliquer pas à pas (le site rédige chaque élément en FR/EN).
// Lecture tolérante : on suppose que l'expression compile ; un élément inattendu devient un littéral.

export type TokenKind =
  | 'start'
  | 'end'
  | 'boundary'
  | 'not-boundary'
  | 'any'
  | 'digit'
  | 'not-digit'
  | 'word'
  | 'not-word'
  | 'space'
  | 'not-space'
  | 'control'
  | 'unicode'
  | 'escaped'
  | 'backref'
  | 'set'
  | 'not-set'
  | 'group'
  | 'named-group'
  | 'non-capturing'
  | 'lookahead'
  | 'not-lookahead'
  | 'lookbehind'
  | 'not-lookbehind'
  | 'group-end'
  | 'or'
  | 'quantifier'
  | 'literal';

export interface Token {
  kind: TokenKind;
  /** Texte de l'expression couvert par l'élément. */
  text: string;
  /** Profondeur d'imbrication (groupes). */
  depth: number;
  /** Numéro du groupe capturant, nom du groupe ou de la propriété, caractère littéral… */
  value?: string;
  /** Numéro d'un groupe capturant (nommé ou non). */
  group?: number;
  /** \P{…} : propriété Unicode niée. */
  negated?: boolean;
  /** Quantificateur : bornes (max null = sans limite) et caractère paresseux. */
  min?: number;
  max?: number | null;
  lazy?: boolean;
}

const SIMPLE_ESCAPES: Record<string, TokenKind> = {
  d: 'digit',
  D: 'not-digit',
  w: 'word',
  W: 'not-word',
  s: 'space',
  S: 'not-space',
  b: 'boundary',
  B: 'not-boundary',
};
const CONTROLS = new Set(['n', 'r', 't', 'f', 'v', '0']);

export function tokenize(pattern: string): Token[] {
  const tokens: Token[] = [];
  let depth = 0;
  let group = 0;
  let i = 0;
  // Littéral suivi d'un quantificateur : il reste seul (le quantificateur ne porte que sur lui).
  const sealed = new WeakSet<Token>();
  const push = (token: Omit<Token, 'depth'>) => {
    const full = { ...token, depth };
    tokens.push(full);
    return full;
  };

  while (i < pattern.length) {
    const c = pattern[i]!;
    const rest = pattern.slice(i);

    if (c === '\\') {
      const next = pattern[i + 1] ?? '';
      const simple = SIMPLE_ESCAPES[next];
      if (simple) {
        push({ kind: simple, text: `\\${next}` });
        i += 2;
      } else if (next === 'p' || next === 'P') {
        const m = /^\\[pP]\{([^}]*)\}/.exec(rest);
        const text = m ? m[0] : `\\${next}`;
        push({ kind: 'unicode', text, value: m?.[1] ?? '', negated: next === 'P' });
        i += text.length;
      } else if (/[1-9]/.test(next)) {
        const m = /^\\(\d+)/.exec(rest)!;
        push({ kind: 'backref', text: m[0], value: m[1]! });
        i += m[0].length;
      } else if (next === 'k') {
        const m = /^\\k<([^>]+)>/.exec(rest);
        const text = m ? m[0] : '\\k';
        push({ kind: 'backref', text, value: m?.[1] ?? '' });
        i += text.length;
      } else if (CONTROLS.has(next)) {
        push({ kind: 'control', text: `\\${next}`, value: next });
        i += 2;
      } else if (next === 'u' || next === 'x') {
        const m = /^\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2})/.exec(rest);
        const text = m ? m[0] : `\\${next}`;
        push({ kind: 'escaped', text, value: m ? decodeEscape(m[1]!) : next });
        i += text.length;
      } else {
        push({ kind: 'escaped', text: `\\${next}`, value: next });
        i += 2;
      }
      continue;
    }

    if (c === '[') {
      const end = classEnd(pattern, i);
      const text = pattern.slice(i, end);
      const negated = text.startsWith('[^');
      push({ kind: negated ? 'not-set' : 'set', text, value: text.slice(negated ? 2 : 1, -1) });
      i = end;
      continue;
    }

    if (c === '(') {
      const kinds: [string, TokenKind][] = [
        ['(?:', 'non-capturing'],
        ['(?=', 'lookahead'],
        ['(?!', 'not-lookahead'],
        ['(?<=', 'lookbehind'],
        ['(?<!', 'not-lookbehind'],
      ];
      const found = kinds.find(([prefix]) => rest.startsWith(prefix));
      const named = /^\(\?<([A-Za-z_$][\w$]*)>/.exec(rest);
      if (found) {
        push({ kind: found[1], text: found[0] });
        i += found[0].length;
      } else if (named) {
        group++;
        push({ kind: 'named-group', text: named[0], value: named[1]!, group });
        i += named[0].length;
      } else {
        group++;
        push({ kind: 'group', text: '(', group });
        i++;
      }
      depth++;
      continue;
    }

    if (c === ')') {
      depth = Math.max(0, depth - 1);
      push({ kind: 'group-end', text: ')' });
      i++;
      continue;
    }

    const quantifier = /^(?:([*+?])|\{(\d+)(?:(,)(\d*))?\})(\??)/.exec(rest);
    if (quantifier && tokens.length > 0) {
      const [text, symbol, lo, comma, hi, lazy] = quantifier;
      let min = 0;
      let max: number | null = null;
      if (symbol === '+') min = 1;
      else if (symbol === '?') max = 1;
      else if (!symbol) {
        min = Number(lo);
        max = comma ? (hi ? Number(hi) : null) : min;
      }
      push({ kind: 'quantifier', text, min, max, lazy: lazy === '?' });
      i += text.length;
      continue;
    }

    if (c === '^') push({ kind: 'start', text: c });
    else if (c === '$') push({ kind: 'end', text: c });
    else if (c === '.') push({ kind: 'any', text: c });
    else if (c === '|') push({ kind: 'or', text: c });
    else {
      // Littéraux consécutifs regroupés, sauf le dernier s'il est suivi d'un quantificateur (il ne porte que sur lui).
      const prev = tokens[tokens.length - 1];
      const nextIsQuantifier = /^[*+?{]/.test(pattern[i + 1] ?? '');
      if (
        prev?.kind === 'literal' &&
        prev.depth === depth &&
        !nextIsQuantifier &&
        !sealed.has(prev)
      ) {
        prev.text += c;
        prev.value = prev.text;
      } else {
        const token = push({ kind: 'literal', text: c, value: c });
        if (nextIsQuantifier) sealed.add(token);
      }
    }
    i++;
  }
  return tokens;
}

/** Fin (exclue) d'une classe [...] : premier « ] » non échappé (les classes imbriquées du drapeau v ne sont pas détaillées). */
function classEnd(pattern: string, start: number): number {
  for (let i = start + 1; i < pattern.length; i++) {
    if (pattern[i] === '\\') i++;
    else if (pattern[i] === ']') return i + 1;
  }
  return pattern.length;
}

function decodeEscape(code: string): string {
  const hex = code.replace(/^u\{?|^x|\}$/g, '');
  const cp = Number.parseInt(hex, 16);
  return Number.isNaN(cp) ? code : String.fromCodePoint(cp);
}
