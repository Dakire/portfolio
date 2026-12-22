// Comparaison de deux textes : par lignes (Myers, O(ND)), puis par mots dans les lignes modifiées. Sans DOM ni réseau.
// Le résultat reconstruit toujours exactement les deux textes ; il est minimal sauf sur de très gros textes très différents,
// où l'on préfère une réponse rapide (`approximate`) à un calcul sans fin.

export interface DiffOptions {
  ignoreCase?: boolean;
  /** Espaces en début et en fin de ligne ignorés, suites d'espaces et de tabulations réduites à une seule. */
  ignoreSpaces?: boolean;
}

/** `a` et `b` : numéros de ligne (à partir de 0), null si la ligne n'existe pas de ce côté. */
export interface DiffRow {
  /** same : identiques. changed : même ligne modifiée. other : lignes sans rapport (supprimée, ajoutée, ou les deux côte à côte). */
  kind: 'same' | 'changed' | 'other';
  a: number | null;
  b: number | null;
}

export interface TextDiff {
  a: string[];
  b: string[];
  rows: DiffRow[];
  changed: number;
  added: number;
  removed: number;
  /** Lignes modifiées qui semblent identiques à l'œil (espace insécable, caractère de largeur nulle, accent composé…). */
  invisible: number;
  /** L'un des deux textes finit par un saut de ligne, pas l'autre. */
  finalNewline: [boolean, boolean];
  approximate: boolean;
}

export interface Lines {
  lines: string[];
  finalNewline: boolean;
}

export function splitLines(text: string): Lines {
  if (text === '') return { lines: [], finalNewline: true };
  const lines = text.split(/\r\n|\r|\n/);
  const finalNewline = lines.at(-1) === '';
  if (finalNewline) lines.pop();
  return { lines, finalNewline };
}

const normalizer =
  ({ ignoreCase, ignoreSpaces }: DiffOptions) =>
  (line: string): string => {
    let s = line;
    if (ignoreSpaces) s = s.trim().replace(/\s+/g, ' ');
    if (ignoreCase) s = s.toLowerCase();
    return s;
  };

/** Textes -> entiers : deux éléments égaux (après normalisation) ont le même numéro. */
function intern(a: string[], b: string[], key: (s: string) => string): [Int32Array, Int32Array] {
  const ids = new Map<string, number>();
  const map = (list: string[]) =>
    Int32Array.from(list, (item) => {
      const k = key(item);
      let id = ids.get(k);
      if (id === undefined) ids.set(k, (id = ids.size));
      return id;
    });
  return [map(a), map(b)];
}

type Pair = [number, number];

/** Plus longue sous-suite commune (Myers), ou null si plus de `max` suppressions et ajouts seraient nécessaires. */
function myers(a: Int32Array, b: Int32Array, max: number): Pair[] | null {
  const n = a.length;
  const m = b.length;
  const limit = Math.min(n + m, max);
  const off = limit + 1;
  const v = new Int32Array(2 * limit + 3);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= limit; d += 1) {
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (v[off + k - 1] ?? 0) < (v[off + k + 1] ?? 0));
      let x = d === 0 ? 0 : down ? (v[off + k + 1] ?? 0) : (v[off + k - 1] ?? 0) + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x += 1;
      v[off + k] = x;
      if (x >= n && x - k >= m) return backtrack(trace, d, n, m);
    }
    trace.push(v.slice(off - d, off + d + 1)); // k de -d à d
  }
  return null;
}

function backtrack(trace: Int32Array[], depth: number, n: number, m: number): Pair[] {
  const pairs: Pair[] = [];
  let x = n;
  let y = m;
  for (let d = depth; d > 0; d -= 1) {
    const prev = trace[d - 1] as Int32Array;
    const at = (k: number) => (Math.abs(k) < d ? (prev[k + d - 1] ?? 0) : -1);
    const k = x - y;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const prevK = down ? k + 1 : k - 1;
    const startX = down ? at(prevK) : at(prevK) + 1; // après le saut, avant les éléments communs
    while (x > startX) {
      x -= 1;
      y -= 1;
      pairs.push([x, y]);
    }
    x = at(prevK);
    y = x - prevK;
  }
  while (x > 0) {
    x -= 1;
    pairs.push([x, x]);
  }
  return pairs.reverse();
}

/** Repères sûrs : éléments présents une seule fois de chaque côté, dans le même ordre (« patience diff »). */
function anchors(a: Int32Array, b: Int32Array): Pair[] {
  const seen = new Map<number, { a: number; b: number }>(); // -1 : absent, -2 : répété
  a.forEach((id, i) => {
    const s = seen.get(id);
    if (s) s.a = -2;
    else seen.set(id, { a: i, b: -1 });
  });
  b.forEach((id, j) => {
    const s = seen.get(id);
    if (s) s.b = s.b === -1 ? j : -2;
  });
  const unique = [...seen.values()].filter((s) => s.a >= 0 && s.b >= 0).sort((p, q) => p.a - q.a);
  // Plus longue suite croissante des positions dans b
  const tails: number[] = [];
  const previous = new Int32Array(unique.length).fill(-1);
  unique.forEach((item, i) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((unique[tails[mid] as number]?.b ?? 0) < item.b) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) previous[i] = tails[lo - 1] as number;
    tails[lo] = i;
  });
  const chain: Pair[] = [];
  for (let i = tails.at(-1) ?? -1; i >= 0; i = previous[i] as number) {
    const item = unique[i];
    if (item) chain.push([item.a, item.b]);
  }
  return chain.reverse();
}

interface Budget {
  steps: number;
  approximate: boolean;
}

/** Éléments communs, dans l'ordre : début et fin identiques d'abord, puis Myers, puis découpage sur des repères si c'est trop long. */
function common(a: Int32Array, b: Int32Array, max: number, budget: Budget): Pair[] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const pairs: Pair[] = [];
  for (let i = 0; i < start; i += 1) pairs.push([i, i]);

  // Un élément absent de l'autre côté ne peut pas être commun : l'écarter réduit beaucoup le calcul
  const inA = new Set(a.subarray(start, endA));
  const inB = new Set(b.subarray(start, endB));
  const keep = (list: Int32Array, end: number, other: Set<number>) => {
    const kept: number[] = [];
    for (let i = start; i < end; i += 1) if (other.has(list[i] as number)) kept.push(i);
    return kept;
  };
  const keptA = keep(a, endA, inB);
  const keptB = keep(b, endB, inA);
  if (keptA.length && keptB.length) {
    const subA = Int32Array.from(keptA, (i) => a[i] as number);
    const subB = Int32Array.from(keptB, (i) => b[i] as number);
    for (const [i, j] of middle(subA, subB, max, budget))
      pairs.push([keptA[i] as number, keptB[j] as number]);
  }
  for (let i = endA, j = endB; i < a.length; i += 1, j += 1) pairs.push([i, j]);
  return pairs;
}

function middle(a: Int32Array, b: Int32Array, max: number, budget: Budget): Pair[] {
  if (budget.steps > 0) {
    const exact = myers(a, b, max);
    const cost = Math.min(max, a.length + b.length);
    budget.steps -= (cost * cost) / 2;
    if (exact) return exact;
  }
  budget.approximate = true;
  const fixed = anchors(a, b);
  const pairs: Pair[] = [];
  if (fixed.length === 0) return pairs;
  let i = 0;
  let j = 0;
  for (const [x, y] of [...fixed, [a.length, b.length] as Pair]) {
    if (x > i && y > j)
      for (const [p, q] of common(a.subarray(i, x), b.subarray(j, y), 400, budget))
        pairs.push([i + p, j + q]);
    if (x < a.length) pairs.push([x, y]);
    i = x + 1;
    j = y + 1;
  }
  return pairs;
}

const MAX_EDITS = 2500;
const newBudget = (): Budget => ({ steps: 60_000_000, approximate: false });

// --- Lignes modifiées : quelle ligne supprimée correspond à quelle ligne ajoutée ? ---

const WORDS = /[\p{L}\p{M}\p{N}_]+|\s+|[^\p{L}\p{M}\p{N}_\s]/gu; // \p{M} : accents composés
const words = (line: string): string[] => line.match(WORDS) ?? [];

// Caractères sans largeur visible (marques de sens d'écriture comprises) et espaces qui ne sont pas l'espace ordinaire
const ZERO_WIDTH = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
const looksLike = (line: string): string =>
  line.normalize('NFC').replace(ZERO_WIDTH, '').replace(/\s+/g, ' ').trimEnd();

/** Part du texte en commun (0 à 1), sans tenir compte de l'ordre des mots : rapide, suffisant pour apparier des lignes. */
function similarity(a: Map<string, number>, b: Map<string, number>, total: number): number {
  let shared = 0;
  for (const [word, count] of a) shared += Math.min(count, b.get(word) ?? 0) * word.length;
  return total === 0 ? 0 : (2 * shared) / total;
}

function bag(line: string): { words: Map<string, number>; size: number } {
  const map = new Map<string, number>();
  let size = 0;
  // Casse et caractères invisibles ne doivent pas éloigner deux versions d'une même ligne
  for (const word of words(looksLike(line).toLowerCase())) {
    if (!word.trim()) continue; // les espaces rapprocheraient des lignes sans rapport
    map.set(word, (map.get(word) ?? 0) + 1);
    size += word.length;
  }
  return { words: map, size };
}

const SIMILAR = 0.45;
const MAX_ALIGN = 4000; // produit des tailles du bloc

/** Apparie les lignes d'un bloc modifié en gardant leur ordre, au mieux de la ressemblance. */
function alignBlock(a: string[], b: string[]): Pair[] {
  const n = a.length;
  const m = b.length;
  if (n === 0 || m === 0 || n * m > MAX_ALIGN) return [];
  const bagsA = a.map(bag);
  const bagsB = b.map(bag);
  const score = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const like = Array.from({ length: n }, () => new Float64Array(m));
  for (let i = n - 1; i >= 0; i -= 1)
    for (let j = m - 1; j >= 0; j -= 1) {
      const p = bagsA[i]!;
      const q = bagsB[j]!;
      // Deux lignes sans mot (vides ou espaces) se correspondent
      const s = p.size + q.size === 0 ? 0.5 : similarity(p.words, q.words, p.size + q.size);
      like[i]![j] = s;
      score[i]![j] = Math.max(
        score[i + 1]![j]!,
        score[i]![j + 1]!,
        s >= SIMILAR ? s + score[i + 1]![j + 1]! : 0,
      );
    }
  const pairs: Pair[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const s = like[i]![j]!;
    if (s >= SIMILAR && score[i]![j] === s + score[i + 1]![j + 1]!) pairs.push([i++, j++]);
    else if (score[i]![j] === score[i + 1]![j]) i += 1;
    else j += 1;
  }
  return pairs;
}

export function diffTexts(textA: string, textB: string, options: DiffOptions = {}): TextDiff {
  const left = splitLines(textA);
  const right = splitLines(textB);
  const a = left.lines;
  const b = right.lines;
  const [idsA, idsB] = intern(a, b, normalizer(options));
  const budget = newBudget();
  const pairs = common(idsA, idsB, MAX_EDITS, budget);

  const rows: DiffRow[] = [];
  let changed = 0;
  let added = 0;
  let removed = 0;
  let invisible = 0;
  /** Lignes sans correspondance : côte à côte tant qu'il y en a des deux côtés. */
  const others = (i: number, endA: number, j: number, endB: number) => {
    removed += endA - i;
    added += endB - j;
    for (let k = 0; k < Math.max(endA - i, endB - j); k += 1)
      rows.push({ kind: 'other', a: i + k < endA ? i + k : null, b: j + k < endB ? j + k : null });
  };
  let i = 0;
  let j = 0;
  for (const [x, y] of [...pairs, [a.length, b.length] as Pair]) {
    if (x > i || y > j) {
      let p = i;
      let q = j;
      for (const [u, w] of alignBlock(a.slice(i, x), b.slice(j, y))) {
        others(p, i + u, q, j + w);
        rows.push({ kind: 'changed', a: i + u, b: j + w });
        changed += 1;
        if (looksLike(a[i + u] ?? '') === looksLike(b[j + w] ?? '')) invisible += 1;
        p = i + u + 1;
        q = j + w + 1;
      }
      others(p, x, q, y);
    }
    if (x < a.length || y < b.length) rows.push({ kind: 'same', a: x, b: y });
    i = x + 1;
    j = y + 1;
  }
  return {
    a,
    b,
    rows,
    changed,
    added,
    removed,
    invisible,
    finalNewline: [left.finalNewline, right.finalNewline],
    approximate: budget.approximate,
  };
}

// --- Différences dans une ligne ---

export interface Segment {
  text: string;
  changed: boolean;
}

/** Deux versions d'une ligne -> leurs morceaux, différents ou non, pour chaque côté. */
export function diffWords(
  a: string,
  b: string,
  options: DiffOptions = {},
): { a: Segment[]; b: Segment[] } {
  const wordsA = words(a);
  const wordsB = words(b);
  if (wordsA.length + wordsB.length > 6000)
    return { a: [{ text: a, changed: true }], b: [{ text: b, changed: true }] };
  const key = (w: string) => {
    if (options.ignoreSpaces && !w.trim()) return ' ';
    return options.ignoreCase ? w.toLowerCase() : w;
  };
  const [idsA, idsB] = intern(wordsA, wordsB, key);
  const pairs = common(idsA, idsB, 1500, newBudget());
  const build = (list: string[], same: Set<number>): Segment[] => {
    const segments: Segment[] = [];
    list.forEach((text, i) => {
      const changed = !same.has(i);
      const last = segments.at(-1);
      if (last?.changed === changed) last.text += text;
      else segments.push({ text, changed });
    });
    return segments;
  };
  return {
    a: build(wordsA, new Set(pairs.map(([x]) => x))),
    b: build(wordsB, new Set(pairs.map(([, y]) => y))),
  };
}

const NOT_PLAIN = /[^\S ]|[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/;
/** Contient autre chose que des caractères visibles et des espaces ordinaires, ou un accent composé (« e » suivi de son accent). */
export const hasInvisible = (text: string): boolean =>
  NOT_PLAIN.test(text) || text !== text.normalize('NFC');

/** Rend visibles les caractères invisibles d'un morceau modifié (« · » espace, « → » tabulation, [U+00A0]…). */
export const revealInvisible = (text: string): string =>
  (text === text.normalize('NFC') ? text : text.replace(/\p{M}/gu, (c) => codePoint(c)))
    .replace(ZERO_WIDTH, (c) => codePoint(c))
    .replace(/[^\S \t]/g, (c) => codePoint(c))
    .replace(/ /g, '·')
    .replace(/\t/g, '→\t');
const codePoint = (c: string): string =>
  `[U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}]`;

// --- Affichage par blocs ---

export type DiffBlock =
  | { type: 'rows'; from: number; to: number; diff: boolean }
  /** Lignes identiques repliées. */
  | { type: 'gap'; from: number; to: number };

/** Découpe les lignes en différences, contexte et parties identiques repliées (`to` exclu). */
export function blocksOf(rows: DiffRow[], context = 3): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  let i = 0;
  while (i < rows.length) {
    const same = rows[i]?.kind === 'same';
    let end = i;
    while (end < rows.length && (rows[end]?.kind === 'same') === same) end += 1;
    if (!same) blocks.push({ type: 'rows', from: i, to: end, diff: true });
    else {
      const head = i === 0 ? 0 : context;
      const tail = end === rows.length ? 0 : context;
      if (end - i <= head + tail + 1) blocks.push({ type: 'rows', from: i, to: end, diff: false });
      else {
        if (head) blocks.push({ type: 'rows', from: i, to: i + head, diff: false });
        blocks.push({ type: 'gap', from: i + head, to: end - tail });
        if (tail) blocks.push({ type: 'rows', from: end - tail, to: end, diff: false });
      }
    }
    i = end;
  }
  return blocks;
}

// --- Correctif au format « diff unifié » (git apply, patch) ---

export function toPatch(diff: TextDiff, nameA: string, nameB: string, context = 3): string {
  const { a, b, rows, finalNewline } = diff;
  type Op = { sign: ' ' | '-' | '+'; line: string; last: boolean };
  const ops: Op[] = [];
  const del = (i: number) =>
    ops.push({ sign: '-', line: a[i] ?? '', last: i === a.length - 1 && !finalNewline[0] });
  const ins = (i: number) =>
    ops.push({ sign: '+', line: b[i] ?? '', last: i === b.length - 1 && !finalNewline[1] });
  for (let i = 0; i < rows.length;) {
    const row = rows[i] as DiffRow;
    if (row.kind === 'same') {
      const lastA = row.a === a.length - 1 && !finalNewline[0];
      const lastB = row.b === b.length - 1 && !finalNewline[1];
      if (lastA === lastB) ops.push({ sign: ' ', line: a[row.a ?? 0] ?? '', last: lastA });
      else {
        del(row.a ?? 0);
        ins(row.b ?? 0);
      }
      i += 1;
      continue;
    }
    let end = i;
    while (end < rows.length && rows[end]?.kind !== 'same') end += 1;
    const block = rows.slice(i, end);
    for (const r of block) if (r.a !== null) del(r.a);
    for (const r of block) if (r.b !== null) ins(r.b);
    i = end;
  }

  const out: string[] = [];
  let lineA = 0;
  let lineB = 0;
  const label = (prefix: string, name: string) => `${prefix}${name}${/\s/.test(name) ? '\t' : ''}`;
  const range = (start: number, count: number) =>
    count === 1 ? `${start + 1}` : `${count === 0 ? start : start + 1},${count}`;
  for (let i = 0; i < ops.length;) {
    if (ops[i]?.sign === ' ') {
      lineA += 1;
      lineB += 1;
      i += 1;
      continue;
    }
    // Étend le bloc tant que la différence suivante est à moins de deux contextes
    const start = Math.max(0, i - context);
    let last = i;
    for (let k = i; k < ops.length && k - last <= 2 * context; k += 1)
      if (ops[k]?.sign !== ' ') last = k;
    const end = Math.min(ops.length, last + 1 + context);
    const hunk = ops.slice(start, end);
    const fromA = lineA - (i - start);
    const fromB = lineB - (i - start);
    const countA = hunk.filter((o) => o.sign !== '+').length;
    const countB = hunk.filter((o) => o.sign !== '-').length;
    if (out.length === 0) out.push(label('--- a/', nameA), label('+++ b/', nameB));
    out.push(`@@ -${range(fromA, countA)} +${range(fromB, countB)} @@`);
    for (const o of hunk) {
      out.push(o.sign + o.line);
      if (o.last) out.push('\\ No newline at end of file');
    }
    lineA = fromA + countA;
    lineB = fromB + countB;
    i = end;
  }
  return out.length ? `${out.join('\n')}\n` : '';
}

// --- Lecture d'un fichier ---

export type Eol = 'lf' | 'crlf' | 'cr' | 'mixed' | 'none';
export type Encoding = 'utf-8' | 'utf-8-bom' | 'utf-16le' | 'utf-16be' | 'windows-1252';

export function eolOf(text: string): Eol {
  const found = new Set(text.match(/\r\n|\r|\n/g));
  if (found.size === 0) return 'none';
  if (found.size > 1) return 'mixed';
  return found.has('\r\n') ? 'crlf' : found.has('\n') ? 'lf' : 'cr';
}

/** Octets -> texte, avec l'encodage reconnu ; null si le fichier n'est pas du texte. */
export function decodeText(bytes: Uint8Array): { text: string; encoding: Encoding } | null {
  const [x, y, z] = bytes;
  const decode = (label: string) => new TextDecoder(label).decode(bytes);
  if (x === 0xff && y === 0xfe) return { text: decode('utf-16le'), encoding: 'utf-16le' };
  if (x === 0xfe && y === 0xff) return { text: decode('utf-16be'), encoding: 'utf-16be' };
  if (bytes.includes(0)) return null; // un texte (hors UTF-16) ne contient pas d'octet nul : image, PDF, Office…
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const bom = x === 0xef && y === 0xbb && z === 0xbf;
    return { text, encoding: bom ? 'utf-8-bom' : 'utf-8' };
  } catch {
    return { text: decode('windows-1252'), encoding: 'windows-1252' };
  }
}
