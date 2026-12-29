// Mise en forme d'un document XML, sans dépendance. Seuls les espaces entre balises changent : un élément qui contient du texte
// (ou xml:space="preserve") est recopié tel quel, car ses espaces peuvent compter. L'analyse signale les fautes de forme.
import { locate } from './json';

const MAX_DEPTH = 512; // au-delà, la récursion risquerait de saturer la pile
const NAME = /[\p{L}_:][\p{L}\p{N}_:.\-·]*/uy;
const ATTRIBUTE = /\s+([\p{L}_:][\p{L}\p{N}_:.\-·]*)\s*=\s*("[^"<]*"|'[^'<]*')/uy;
const TAG_END = /\s*(\/?)>/y;
const BAD_AMPERSAND = /&(?!(?:#\d+|#x[\da-fA-F]+|[\p{L}_:][\p{L}\p{N}_:.\-·]*);)/u;
/** Blocs recopiés sans y toucher : ouverture, fermeture. */
const BLOCKS = [
  ['<!--', '-->'],
  ['<![CDATA[', ']]>'],
  ['<?', '?>'],
] as const;

export type XmlErrorCode =
  | 'empty'
  | 'tooDeep'
  | 'unclosedBlock'
  | 'badTag'
  | 'badAttribute'
  | 'duplicateAttribute'
  | 'ampersand'
  | 'mismatch'
  | 'unopened'
  | 'unclosed'
  | 'outside'
  | 'secondRoot';

export type XmlResult =
  | { ok: true; output: string }
  | { ok: false; code: XmlErrorCode; names: string[]; line: number; column: number };

interface Element {
  type: 'element';
  name: string;
  attributes: string[];
  selfClosed: boolean;
  preserve: boolean;
  /** Du texte parmi les enfants : contenu recopié tel quel. */
  mixed: boolean;
  start: number;
  contentStart: number;
  contentEnd: number;
  children: Node[];
}
type Node = Element | { type: 'raw'; text: string } | { type: 'blank' };

class XmlError extends Error {
  readonly code: XmlErrorCode;
  readonly position: number;
  readonly names: string[];

  constructor(code: XmlErrorCode, position: number, names: string[] = []) {
    super(code);
    this.code = code;
    this.position = position;
    this.names = names;
  }
}

/** Fin d'une déclaration <!DOCTYPE …>, sous-ensemble interne [ … ] et chaînes compris. */
function doctypeEnd(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      i = text.indexOf(c, i + 1);
      if (i === -1) break;
    } else if (text.startsWith('<!--', i)) {
      i = text.indexOf('-->', i + 4);
      if (i === -1) break;
      i += 2;
    } else if (c === '[') depth++;
    else if (c === ']') depth--;
    else if (c === '>' && depth === 0) return i + 1;
  }
  throw new XmlError('unclosedBlock', start, ['<!DOCTYPE']);
}

function checkAmpersand(text: string, from: number): void {
  const bad = text.search(BAD_AMPERSAND);
  if (bad !== -1) throw new XmlError('ampersand', from + bad);
}

function parse(text: string): Node[] {
  const top: Node[] = [];
  const stack: Element[] = [];
  let rootSeen = false;
  let i = 0;
  const add = (node: Node) => (stack.at(-1)?.children ?? top).push(node);

  while (i < text.length) {
    if (text[i] !== '<') {
      const next = text.indexOf('<', i);
      const end = next === -1 ? text.length : next;
      const chunk = text.slice(i, end);
      const parent = stack.at(-1);
      if (chunk.trim()) {
        const at = i + chunk.search(/\S/);
        if (!parent) throw new XmlError('outside', at);
        checkAmpersand(chunk, i);
        parent.mixed = true;
      } else if (/\n[^\S\n]*\n/.test(chunk)) add({ type: 'blank' });
      i = end;
      continue;
    }

    const block = BLOCKS.find(([open]) => text.startsWith(open, i));
    if (block || text.startsWith('<!DOCTYPE', i)) {
      let end: number;
      if (block) {
        const close = text.indexOf(block[1], i + block[0].length);
        if (close === -1) throw new XmlError('unclosedBlock', i, [block[0]]);
        end = close + block[1].length;
      } else end = doctypeEnd(text, i);
      if (block?.[0] === '<![CDATA[') {
        const parent = stack.at(-1);
        if (!parent) throw new XmlError('outside', i);
        parent.mixed = true;
      }
      add({ type: 'raw', text: text.slice(i, end) });
      i = end;
      continue;
    }

    const start = i;
    const closing = text[i + 1] === '/';
    NAME.lastIndex = i + (closing ? 2 : 1);
    const name = NAME.exec(text)?.[0];
    if (!name) throw new XmlError('badTag', i);
    let at = NAME.lastIndex;

    if (closing) {
      TAG_END.lastIndex = at;
      const end = TAG_END.exec(text);
      if (!end || end[1]) throw new XmlError('badTag', i);
      const open = stack.pop();
      if (!open) throw new XmlError('unopened', i, [name]);
      if (open.name !== name) throw new XmlError('mismatch', i, [open.name, name]);
      open.contentEnd = i;
      i = TAG_END.lastIndex;
      continue;
    }

    const attributes: string[] = [];
    const seen = new Set<string>();
    let preserve = stack.at(-1)?.preserve ?? false;
    for (;;) {
      ATTRIBUTE.lastIndex = at;
      const found = ATTRIBUTE.exec(text);
      if (!found) break;
      const [whole, key = '', value = ''] = found;
      const keyAt = at + whole.search(/\S/);
      if (seen.has(key)) throw new XmlError('duplicateAttribute', keyAt, [key]);
      seen.add(key);
      checkAmpersand(value, at + whole.length - value.length);
      if (key === 'xml:space') preserve = value.slice(1, -1) === 'preserve';
      attributes.push(`${key}=${value}`);
      at = ATTRIBUTE.lastIndex;
    }
    TAG_END.lastIndex = at;
    const end = TAG_END.exec(text);
    if (!end) {
      const rest = text.slice(at).search(/\S/);
      throw rest === -1
        ? new XmlError('unclosedBlock', i, [`<${name}`])
        : new XmlError('badAttribute', at + rest, [name]);
    }
    i = TAG_END.lastIndex;
    if (!stack.length) {
      if (rootSeen) throw new XmlError('secondRoot', start, [name]);
      rootSeen = true;
    }
    const element: Element = {
      type: 'element',
      name,
      attributes,
      selfClosed: end[1] === '/',
      preserve,
      mixed: false,
      start,
      contentStart: i,
      contentEnd: i,
      children: [],
    };
    add(element);
    if (!element.selfClosed) {
      stack.push(element);
      if (stack.length > MAX_DEPTH) throw new XmlError('tooDeep', element.start);
    }
  }
  const open = stack.at(-1);
  if (open) throw new XmlError('unclosed', open.start, [open.name]);
  if (!rootSeen) throw new XmlError('empty', 0);
  return top;
}

/**
 * Met en forme un document XML. `indent` : nombre d'espaces ou tabulation ; `width` : au-delà, les attributs passent à la ligne.
 * Commentaires, CDATA, déclarations et contenus avec du texte sont recopiés sans changement.
 */
export function formatXml(
  source: string,
  { indent = 2, width = 100 }: { indent?: number | '\t'; width?: number } = {},
): XmlResult {
  const text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  const unit = indent === '\t' ? '\t' : ' '.repeat(indent);
  const lines: string[] = [];

  const openTag = (e: Element, pad: string, inner: string): string => {
    const end = e.selfClosed ? '/>' : '>';
    const flat = `<${[e.name, ...e.attributes].join(' ')}${end}`;
    return e.attributes.length > 1 && pad.length + flat.length > width
      ? `<${e.name}${e.attributes.map((a) => `\n${inner}${a}`).join('')}${end}`
      : flat;
  };
  const write = (nodes: Node[], depth: number): void => {
    const pad = unit.repeat(depth);
    const inner = unit.repeat(depth + 1);
    nodes.forEach((node, i) => {
      if (node.type === 'blank') {
        // Une ligne vide sépare des blocs : gardée, sauf en début et en fin d'élément
        if (i > 0 && i < nodes.length - 1 && lines.at(-1) !== '') lines.push('');
        return;
      }
      if (node.type === 'raw') {
        lines.push(pad + node.text);
        return;
      }
      const open = pad + openTag(node, pad, inner);
      if (node.selfClosed) lines.push(open);
      else if (node.mixed || node.preserve || node.children.every((c) => c.type === 'blank'))
        lines.push(`${open}${text.slice(node.contentStart, node.contentEnd)}</${node.name}>`);
      else {
        lines.push(open);
        write(node.children, depth + 1);
        lines.push(`${pad}</${node.name}>`);
      }
    });
  };

  try {
    write(parse(text), 0);
    return { ok: true, output: `${lines.join('\n')}\n` };
  } catch (e) {
    if (!(e instanceof XmlError)) throw e;
    return { ok: false, code: e.code, names: e.names, ...locate(text, e.position) };
  }
}

export interface XmlElement {
  /** Nom sans préfixe d'espace de noms. */
  name: string;
  /** Texte d'un élément sans enfant ; vide sinon. */
  text: string;
  children: XmlElement[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** Texte d'un élément : commentaires retirés, CDATA et entités décodés. Une entité déclarée par le document n'est jamais remplacée. */
const decodeXml = (raw: string): string =>
  raw
    .replace(
      /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|&(#x[\da-f]+|#\d+|\w+);/gi,
      (whole: string, cdata: string | undefined, entity: string | undefined) => {
        if (cdata !== undefined) return cdata;
        if (!entity) return '';
        if (!entity.startsWith('#')) return ENTITIES[entity] ?? whole;
        const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      },
    )
    .trim();

/** Document XML -> arbre de données (attributs ignorés) ; null s'il est mal formé. */
export function readXml(source: string): XmlElement | null {
  const text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  const convert = (e: Element): XmlElement => {
    const children = e.children.flatMap((c) => (c.type === 'element' ? convert(c) : []));
    return {
      name: e.name.slice(e.name.indexOf(':') + 1),
      text: children.length ? '' : decodeXml(text.slice(e.contentStart, e.contentEnd)),
      children,
    };
  };
  try {
    const root = parse(text).find((n) => n.type === 'element');
    return root ? convert(root) : null;
  } catch (e) {
    if (e instanceof XmlError) return null;
    throw e;
  }
}
