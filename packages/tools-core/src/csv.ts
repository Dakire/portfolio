// Conversion CSV <-> JSON, sans dépendance. Règle de conduite : ne jamais abîmer une valeur en silence.
//  - « 007 », « +33 6… », « 12E4 » et les nombres de plus de 15 chiffres restent du texte (un nombre JSON les déformerait) ;
//  - côté JSON, les nombres sont recopiés tels qu'écrits (arbre de json.ts, jamais de flottant) ;
//  - ce qui a dû être interprété (colonnes en trop, titres en double, listes…) est signalé dans `warnings`.
import {
  MAX_JSON_CHARS,
  parseJson,
  serialize,
  type JsonNode,
  type JsonParseResult,
} from './json.js';

export const DELIMITERS = [',', ';', '\t', '|'] as const;
export type Delimiter = (typeof DELIMITERS)[number];
export type Direction = 'csv-json' | 'json-csv';

export type Warning =
  | { code: 'uneven'; count: number; line: number }
  | { code: 'strayQuote'; count: number; line: number }
  | { code: 'duplicateHeaders'; names: string[] }
  | { code: 'emptyHeaders'; count: number }
  | { code: 'decimalComma'; count: number }
  | { code: 'longNumbers'; count: number }
  | { code: 'unwrapped'; name: string }
  | { code: 'lists'; count: number }
  | { code: 'formulas'; count: number }
  | { code: 'duplicateKeys'; names: string[] };

export type ConvertError =
  | { code: 'tooLarge' }
  | { code: 'unclosedQuote'; line: number }
  | { code: 'json'; detail: Extract<JsonParseResult, { ok: false }> };

export type Conversion =
  | {
      ok: true;
      direction: Direction;
      output: string;
      delimiter: Delimiter;
      /** Titres des colonnes ; null si le CSV n'en a pas. */
      headers: string[] | null;
      rowCount: number;
      columnCount: number;
      /** Premières lignes du tableau, pour vérifier la lecture d'un coup d'œil. */
      preview: string[][];
      warnings: Warning[];
    }
  | { ok: false; direction: Direction; error: ConvertError };

const PREVIEW = 8;

// --- Lecture du CSV (RFC 4180, avec les libertés courantes) ---

export interface CsvRow {
  cells: string[];
  /** Ligne du texte où commence l'enregistrement (à partir de 1). */
  line: number;
}
interface CsvTable {
  rows: CsvRow[];
  stray: { count: number; line: number };
  unclosed: number | null;
}

/** Découpe un CSV. Un guillemet n'est spécial qu'en début de cellule ; une cellule entre guillemets peut contenir des sauts de ligne. */
export function parseCsv(text: string, delimiter: string): CsvTable {
  const rows: CsvRow[] = [];
  const stray = { count: 0, line: 0 };
  const n = text.length;
  let i = 0;
  let line = 1;
  while (i < n) {
    const start = line;
    const cells: string[] = [];
    let quotedRow = false;
    for (;;) {
      let cell = '';
      if (text[i] === '"') {
        quotedRow = true;
        const opened = line;
        i += 1;
        for (;;) {
          const end = text.indexOf('"', i);
          if (end === -1) return { rows, stray, unclosed: opened };
          cell += text.slice(i, end);
          i = end + 1;
          if (text[i] !== '"') break;
          cell += '"'; // guillemet doublé
          i += 1;
        }
        for (let k = cell.indexOf('\n'); k !== -1; k = cell.indexOf('\n', k + 1)) line += 1;
      }
      const from = i;
      while (i < n && text[i] !== delimiter && text[i] !== '\n' && text[i] !== '\r') i += 1;
      const rest = text.slice(from, i);
      if (cell === '' && text[from - 1] !== '"') cell = rest;
      else if (rest.trim()) {
        // Texte après le guillemet fermant (« "a"b ») : gardé, mais signalé
        cell += rest;
        stray.count += 1;
        stray.line ||= line;
      }
      cells.push(cell);
      if (text[i] !== delimiter) break;
      i += 1;
    }
    if (text[i] === '\r' && text[i + 1] === '\n') i += 1;
    i += 1;
    line += 1;
    if (cells.length > 1 || quotedRow || cells[0]?.trim()) rows.push({ cells, line: start }); // lignes vides sautées
  }
  return { rows, stray, unclosed: null };
}

/** Séparateur le plus plausible : celui qui coupe la première ligne et donne le même nombre de colonnes aux suivantes. */
export function detectDelimiter(text: string): Delimiter {
  const sample = text.slice(0, 50_000);
  let best: Delimiter = ',';
  let bestScore = 0;
  for (const delimiter of DELIMITERS) {
    const { rows } = parseCsv(sample, delimiter);
    if (rows.length > 1 && sample.length < text.length) rows.pop(); // dernière ligne coupée
    const width = rows[0]?.cells.length ?? 0;
    if (width < 2) continue;
    const seen = rows.slice(0, 100);
    const regular = seen.filter((r) => r.cells.length === width).length / seen.length;
    const score = regular * 100 + Math.min(width, 50) / 100;
    if (score > bestScore) {
      bestScore = score;
      best = delimiter;
    }
  }
  return best;
}

// --- CSV -> JSON ---

export interface CsvToJsonOptions {
  /** null : détecté. */
  delimiter?: Delimiter | null;
  header?: boolean;
  /** Reconnaître nombres, vrai/faux (true, false) et cellules vides (null). */
  types?: boolean;
  /** Lire « 12,5 » et « 1 234,5 » comme des nombres. */
  decimalComma?: boolean;
  /** « adresse.ville » devient un objet « adresse » qui contient « ville ». */
  nested?: boolean;
  indent?: number | '\t';
  /** Nom donné aux colonnes sans titre (suivi de leur rang). */
  columnName?: string;
}

const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/; // ni zéro de tête, ni « + », ni exposant : sinon c'est un code, pas un nombre
const COMMA_NUMBER = /^-?(?:0|[1-9]\d*|[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+)(?:,\d+)?$/;
const MAX_DIGITS = 15; // au-delà, un nombre à virgule flottante ne garde pas tous les chiffres
const digits = (s: string): number => s.replace(/\D/g, '').replace(/^0+/, '').length;
const str = (s: string): JsonNode => ({ type: 'string', raw: JSON.stringify(s) });

/**
 * Chemin de chaque colonne dans l'objet : « a.b » donne [a, b]. Reste d'un seul tenant un nom qui n'est pas un chemin (« a. »)
 * ou dont le début est déjà une colonne (« a » et « a.b ») : les deux valeurs doivent survivre.
 */
function pathsOf(names: string[]): string[][] {
  const all = new Set(names);
  return names.map((name) => {
    const path = name.split('.');
    const clash = path.slice(1).some((_, i) => all.has(path.slice(0, i + 1).join('.')));
    return path.every(Boolean) && !clash ? path : [name];
  });
}

function nest(paths: string[][], values: JsonNode[]): JsonNode {
  type Tree = Map<string, Tree | JsonNode>;
  const root: Tree = new Map();
  paths.forEach((path, i) => {
    let at = root;
    for (const part of path.slice(0, -1)) {
      let next = at.get(part);
      if (!(next instanceof Map)) at.set(part, (next = new Map()));
      at = next;
    }
    at.set(path.at(-1) ?? '', values[i] as JsonNode);
  });
  const build = (tree: Tree): JsonNode => ({
    type: 'object',
    members: [...tree].map(([k, v]) => [JSON.stringify(k), v instanceof Map ? build(v) : v]),
  });
  return build(root);
}

export function csvToJson(source: string, options: CsvToJsonOptions = {}): Conversion {
  const { header = true, types = true, decimalComma = false, nested = false } = options;
  const { indent = 2, columnName = 'column' } = options;
  const direction = 'csv-json';
  if (source.length > MAX_JSON_CHARS) return { ok: false, direction, error: { code: 'tooLarge' } };
  let text = source.replace(/^\ufeff/, '');
  // « sep=; » : première ligne propre à Excel, qui donne le séparateur
  const sep = /^sep=(.)(?:\r\n|\r|\n|$)/i.exec(text);
  let offset = 0;
  if (sep) {
    text = text.slice(sep[0].length);
    offset = 1;
  }
  const announced = DELIMITERS.find((d) => d === sep?.[1]);
  const delimiter = options.delimiter ?? announced ?? detectDelimiter(text);
  const { rows, stray, unclosed } = parseCsv(text, delimiter);
  if (unclosed !== null)
    return { ok: false, direction, error: { code: 'unclosedQuote', line: unclosed + offset } };

  const warnings: Warning[] = [];
  if (stray.count) warnings.push({ code: 'strayQuote', ...stray, line: stray.line + offset });
  const expected = rows[0]?.cells.length ?? 0;
  const uneven = rows.filter((r) => r.cells.length !== expected);
  if (uneven[0])
    warnings.push({ code: 'uneven', count: uneven.length, line: uneven[0].line + offset });
  const columnCount = rows.reduce((max, r) => Math.max(max, r.cells.length), 0);

  let headers: string[] | null = null;
  if (header && rows.length) {
    const titles = rows.shift()?.cells ?? [];
    const used = new Set(titles.map((t) => t.trim()));
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    let empty = 0;
    headers = Array.from({ length: columnCount }, (_, i) => {
      let name = titles[i]?.trim() ?? '';
      if (!name) {
        empty += 1;
        name = `${columnName}_${i + 1}`;
      }
      if (seen.has(name)) {
        duplicates.add(name);
        let k = 2;
        while (used.has(`${name}_${k}`)) k += 1;
        name = `${name}_${k}`;
        used.add(name);
      }
      seen.add(name);
      return name;
    });
    if (empty) warnings.push({ code: 'emptyHeaders', count: empty });
    if (duplicates.size) warnings.push({ code: 'duplicateHeaders', names: [...duplicates] });
  }

  let commas = 0;
  let long = 0;
  const convert = (cell: string): JsonNode => {
    if (!types) return str(cell);
    const t = cell.trim();
    if (t === '') return { type: 'literal', raw: 'null' };
    if (/^(?:true|false)$/i.test(t)) return { type: 'literal', raw: t.toLowerCase() };
    const comma = !NUMBER.test(t) && COMMA_NUMBER.test(t);
    if (comma && !decimalComma) {
      commas += 1;
      return str(cell);
    }
    if (!comma && !NUMBER.test(t)) return str(cell);
    if (digits(t) > MAX_DIGITS) {
      long += 1;
      return str(cell);
    }
    return { type: 'number', raw: comma ? t.replace(/[ \u00a0\u202f]/g, '').replace(',', '.') : t };
  };
  const names = headers;
  const keys = names?.map((h) => JSON.stringify(h));
  const paths = nested && names ? pathsOf(names) : null;
  const items = rows.map(({ cells }): JsonNode => {
    if (!names || !keys) return { type: 'array', items: cells.map(convert) };
    const values = names.map((_, i) => convert(cells[i] ?? ''));
    return paths
      ? nest(paths, values)
      : { type: 'object', members: keys.map((k, i) => [k, values[i] as JsonNode]) };
  });
  if (commas) warnings.push({ code: 'decimalComma', count: commas });
  if (long) warnings.push({ code: 'longNumbers', count: long });
  return {
    ok: true,
    direction,
    output: rows.length ? serialize({ type: 'array', items }, { indent }) : '[]',
    delimiter,
    headers,
    rowCount: rows.length,
    columnCount,
    preview: rows.slice(0, PREVIEW).map((r) => r.cells),
    warnings,
  };
}

// --- JSON -> CSV ---

export interface JsonToCsvOptions {
  delimiter?: Delimiter;
  /** Écrire 12.5 sous la forme « 12,5 » (tableur français). */
  decimalComma?: boolean;
  /** Une cellule qui commence par =, +, - ou @ serait exécutée comme une formule : une apostrophe la rend inerte. */
  guardFormulas?: boolean;
  /** Titre de la colonne quand les éléments ne sont pas des objets. */
  valueName?: string;
}

interface Cell {
  text: string;
  number: boolean;
}

export function jsonToCsv(source: string, options: JsonToCsvOptions = {}): Conversion {
  const { delimiter = ',', decimalComma = false, guardFormulas = false } = options;
  const { valueName = 'value' } = options;
  const direction = 'json-csv';
  if (source.length > MAX_JSON_CHARS) return { ok: false, direction, error: { code: 'tooLarge' } };
  const parsed = parseJson(source);
  if (!parsed.ok) return { ok: false, direction, error: { code: 'json', detail: parsed } };

  const warnings: Warning[] = [];
  let root = parsed.node;
  // Réponse d'API : { "total": 2, "resultats": [ … ] } : le tableau utile est l'unique liste d'objets
  if (root.type === 'object') {
    const lists = root.members.filter(
      ([, v]) =>
        v.type === 'array' && v.items.length > 0 && v.items.every((x) => x.type === 'object'),
    );
    const only = lists.length === 1 ? lists[0] : undefined;
    if (only) {
      warnings.push({ code: 'unwrapped', name: JSON.parse(only[0]) as string });
      root = only[1];
    }
  }
  const elements = root.type === 'array' ? root.items : [root];
  // Tableau de tableaux : déjà des lignes, sans titres
  const grid = elements.length > 0 && elements.every((e) => e.type === 'array');

  let lists = 0;
  let long = 0;
  const cellOf = (node: JsonNode): Cell => {
    if (node.type === 'string') return { text: JSON.parse(node.raw) as string, number: false };
    if (node.type === 'number') {
      if (digits(node.raw.replace(/[eE].*$/, '')) > MAX_DIGITS) long += 1;
      return { text: decimalComma ? node.raw.replace('.', ',') : node.raw, number: true };
    }
    if (node.type === 'literal')
      return { text: node.raw === 'null' ? '' : node.raw, number: false };
    if (node.type === 'array') lists += 1;
    return { text: serialize(node, { indent: 0 }), number: false };
  };

  const columns = new Map<string, number>();
  const table = elements.map((element): Cell[] => {
    if (grid && element.type === 'array') return element.items.map(cellOf);
    const row: Cell[] = [];
    const put = (name: string, node: JsonNode) => {
      if (node.type === 'object' && node.members.length) {
        for (const [raw, child] of node.members)
          put(name ? `${name}.${JSON.parse(raw) as string}` : (JSON.parse(raw) as string), child);
        return;
      }
      let at = columns.get(name);
      if (at === undefined) columns.set(name, (at = columns.size));
      row[at] = cellOf(node);
    };
    if (element.type === 'object')
      for (const [raw, child] of element.members) put(JSON.parse(raw) as string, child);
    else put(valueName, element);
    return row;
  });

  const headers = grid ? null : [...columns.keys()];
  const columnCount = headers?.length ?? table.reduce((max, r) => Math.max(max, r.length), 0);
  let formulas = 0;
  const quote = ({ text, number }: Cell): string => {
    let out = text;
    if (!number && /^[=+\-@\t\r]/.test(text)) {
      formulas += 1;
      if (guardFormulas) out = `'${text}`;
    }
    return out.includes(delimiter) || /["\r\n]|^\s|\s$/.test(out)
      ? `"${out.replace(/"/g, '""')}"`
      : out;
  };
  const write = (row: Cell[]) =>
    Array.from({ length: columnCount }, (_, i) => (row[i] ? quote(row[i]) : '')).join(delimiter);
  const lines = table.map(write);
  // Une seule colonne vide donnerait une ligne vide, que les lecteurs sautent
  const body = columnCount === 1 ? lines.map((l) => l || '""') : lines;
  if (headers) body.unshift(write(headers.map((text) => ({ text, number: false }))));

  if (lists) warnings.push({ code: 'lists', count: lists });
  if (long) warnings.push({ code: 'longNumbers', count: long });
  if (formulas && !guardFormulas) warnings.push({ code: 'formulas', count: formulas });
  if (parsed.stats.duplicates.length)
    warnings.push({ code: 'duplicateKeys', names: parsed.stats.duplicates });
  return {
    ok: true,
    direction,
    output: columnCount ? `${body.join('\r\n')}\r\n` : '',
    delimiter,
    headers,
    rowCount: table.length,
    columnCount,
    preview: table
      .slice(0, PREVIEW)
      .map((r) => Array.from({ length: columnCount }, (_, i) => r[i]?.text ?? '')),
    warnings,
  };
}

/** Sens le plus plausible : un JSON utile commence par « [ » ou « { ». */
export const guessDirection = (text: string): Direction =>
  /^\ufeff?\s*(?:\[\s*(?:[[{"\]\d-]|true|false|null)|\{\s*["}])/.test(text)
    ? 'json-csv'
    : 'csv-json';
