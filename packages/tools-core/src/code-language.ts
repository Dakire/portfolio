// Reconnaître le langage d'un code collé : extension du fichier d'abord, puis indices dans le texte. En cas de doute, `null` :
// mieux vaut laisser choisir que mettre en forme avec la mauvaise grammaire.

export const CODE_LANGUAGES = [
  'html',
  'css',
  'scss',
  'less',
  'js',
  'ts',
  'json',
  'yaml',
  'markdown',
  'sql',
  'xml',
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export const SQL_DIALECTS = [
  'sql',
  'transactsql',
  'mysql',
  'postgresql',
  'sqlite',
  'plsql',
] as const;
export type SqlDialect = (typeof SQL_DIALECTS)[number];

const EXTENSIONS: Record<string, CodeLanguage> = {
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'scss',
  less: 'less',
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  jsx: 'js',
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  tsx: 'ts',
  json: 'json',
  webmanifest: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  md: 'markdown',
  markdown: 'markdown',
  sql: 'sql',
  xml: 'xml',
  svg: 'xml',
  xsd: 'xml',
  xsl: 'xml',
  xslt: 'xml',
  rss: 'xml',
  config: 'xml',
  csproj: 'xml',
  xaml: 'xml',
};
/** Langages courants non pris en charge : ne pas les prendre pour un autre. */
const UNSUPPORTED =
  /\.(?:py|ps1|psm1|psd1|php|sh|bash|bat|cmd|java|c|h|cpp|hpp|cs|go|rs|rb|kt|swift|vue|svelte|astro|toml|ini|lua|pl|r)$/i;

const HTML_TAG =
  /^<(?:html|head|body|title|meta|link|script|style|div|span|p|a|ul|ol|li|h[1-6]|table|thead|tbody|tr|td|th|form|input|button|label|select|textarea|section|article|header|footer|nav|main|aside|img|br|hr|template|figure|video|audio|iframe|details|dialog|strong|em|b|i|pre|code|blockquote)(?=[\s/>])/i;
const SQL_START =
  /^(?:select\s|insert\s+into\s|update\s+\S+\s+set\s|delete\s+from\s|(?:create|alter|drop)\s+(?:or\s+(?:replace|alter)\s+)?(?:unique\s+|temporary\s+|temp\s+|materialized\s+)?(?:table|view|index|procedure|proc|function|trigger|database|schema|user|role|sequence|type)\s|truncate\s+table\s|with\s+(?:recursive\s+)?\w+\s*(?:\([^)]*\)\s*)?as\s*\(|merge\s+(?:into\s)?|declare\s+@|begin\s+(?:tran|transaction)\b|exec\s+\w|grant\s+\w+.*\son\s|use\s+\[?\w+\]?\s*;?\s*(?:go\b|select\b|$))/i;

const STATEMENT_START =
  /^(?:import|export|const|let|var|function|class|async|abstract|declare|interface|enum|namespace|type)(?=[\s{*'"])/;

/** Points donnés par chaque motif présent. */
const CLUES: [CodeLanguage, number, RegExp][] = [
  [
    'ts',
    4,
    /^\s*(?:export\s+)?(?:declare\s+)?(?:interface\s+\w+[^\n{;]*\{|type\s+\w+(?:<[^\n=]*>)?\s*=)/m,
  ],
  ['ts', 4, /^\s*(?:export\s+)?(?:const\s+)?enum\s+\w+\s*\{/m],
  [
    'ts',
    4,
    /[(,]\s*(?:(?:private|public|protected|readonly)\s+)*\w+\??\s*:\s*(?:string|number|boolean|unknown|any|void|never)(?:\[\]|<[^\n>]*>)?\s*[,)=|]/,
  ],
  [
    'ts',
    4,
    /\(\s*(?:(?:private|public|protected|readonly)\s+)*\w+\??\s*:\s*[A-Z]\w*(?:\[\]|<[^\n>]*>)?\s*[,)=|]/,
  ],
  ['ts', 4, /\)\s*:\s*(?:Promise<|string|number|boolean|void|never|unknown|any\b)[^\n]*(?:\{|=>)/],
  ['ts', 4, /\b(?:const|let|var)\s+\w+\s*:\s*[\w<>[\]{}|\s]+=/],
  ['ts', 3, /\bimport\s+type\s|\bas\s+(?:const|unknown|any)\b|\bsatisfies\s+\w/],
  ['js', 3, /(?:^|[;{}\s])(?:const|let|var)\s+(?:\w+|\{[^}\n]*\}|\[[^\]\n]*\])\s*(?:=|:|;|,|$)/m],
  ['js', 3, /(?:^|[^\w-])(?:async\s+)?function\s*\*?\s*\w*\s*\(/],
  ['js', 3, /=>\s*[\w({[`'"]/],
  [
    'js',
    3,
    /^\s*(?:import\s+(?:[\w*{][^\n;]*\sfrom\s+)?['"]|export\s+(?:default|const|function|class|async|\{)|import\s*\{)/m,
  ],
  ['js', 2, /\b(?:console|document|window|module|process|JSON|Math)\.\w+/],
  ['js', 2, /\brequire\(\s*['"]/],
  ['js', 2, /^\s*(?:if|for|while|switch)\s*\([^\n]*\)\s*\{?/m],
  ['js', 2, /^\s*class\s+\w+(?:\s+extends\s+[\w.]+)?\s*\{/m],
  [
    'css',
    5,
    /(?:^|[}\s;,/])(?:[.#]?-?[a-zA-Z_][\w-]*|\*|:root|::?[a-z-]+|\[[^\]\n]+\])[^{};=()]{0,200}\{\s*(?:\/\*[^]*?\*\/\s*)?(?:--)?[a-z-]+\s*:\s*[^;{}\n]+[;}]/,
  ],
  [
    'css',
    5,
    /^\s*@(?:media|import|font-face|keyframes|supports|charset|layer|container|property)\b/m,
  ],
  ['scss', 8, /^\s*(?:\$[\w-]+\s*:|@(?:mixin|include|use|forward|extend|function|each)\b)/m],
  [
    'less',
    8,
    /^\s*@(?!media|import|font-face|keyframes|supports|charset|layer|container|property|page|namespace)[\w-]+\s*:\s*[^\n{]+;/m,
  ],
  ['markdown', 4, /^#{1,6} \S/m],
  ['markdown', 3, /^```\w*\s*$/m],
  ['markdown', 3, /\[[^\]\n]+\]\((?:https?:|\/|#|\.)[^)\n]*\)/],
  ['markdown', 2, /^\s*[*+-] (?!\w+:\s)\S[^\n]*$/m],
  ['markdown', 2, /\*\*[^*\n]+\*\*/],
  ['markdown', 3, /^\|.*\|\s*\n\|[\s:|-]+\|\s*$/m],
];

/** Texte sans les commentaires de tête (barre-étoile, //, --), pour lire la première instruction. */
function withoutHeadComments(text: string): string {
  let rest = text.trimStart();
  for (;;) {
    const line = /^(?:\/\/|--(?!-))[^\n]*(?:\n|$)/.exec(rest)?.[0];
    if (line) rest = rest.slice(line.length).trimStart();
    else if (rest.startsWith('/*')) {
      const end = rest.indexOf('*/', 2);
      if (end === -1) return '';
      rest = rest.slice(end + 2).trimStart();
    } else return rest;
  }
}

/** Presque toutes les lignes sont des « clé: valeur » ou des éléments de liste. */
function looksLikeYaml(text: string): boolean {
  const lines = text.split('\n', 400).filter((l) => l.trim() && !/^\s*#|^---\s*$/.test(l));
  const isPair = (l: string) =>
    /^\s*(?:- +)*(?:"[^"]+"|'[^']+'|[\w./$-]+(?: [\w./-]+)*):(?:\s|$)/.test(l);
  const pairs = lines.filter((l) => isPair(l) && !/[;{]\s*$/.test(l)).length;
  const items = lines.filter((l) => /^\s*- +\S/.test(l) && !isPair(l)).length;
  const marker = /^---\s*$/m.test(text);
  if (/[;{]\s*$/m.test(lines[0] ?? '')) return false;
  return pairs >= (marker ? 1 : 2) && (pairs + items) / lines.length >= 0.6;
}

export function detectLanguage(source: string, fileName = ''): CodeLanguage | null {
  const extension = /\.([^.]+)$/.exec(fileName)?.[1]?.toLowerCase();
  if (extension && EXTENSIONS[extension]) return EXTENSIONS[extension];
  if (UNSUPPORTED.test(fileName)) return null;

  // Le début suffit : inutile de parcourir plusieurs mégaoctets
  const text = source
    .slice(0, 20_000)
    .replace(/^\ufeff/, '')
    .trim();
  if (!text) return null;

  const shebang = /^#![^\n]*/.exec(text)?.[0];
  if (shebang) return /\b(?:node|deno|bun)\b/.test(shebang) ? 'js' : null;
  if (/^<\?(?:php\b|=)/i.test(text)) return null;
  if (/^<\?xml[\s?]/.test(text)) return 'xml';

  const markup = text.replace(/^(?:<!--[^]*?-->\s*)+/, '');
  if (/^<!doctype\s+html/i.test(markup) || HTML_TAG.test(markup)) return 'html';
  if (/^<(?:!DOCTYPE\s|[a-zA-Z_][\w:.-]*(?=[\s/>]))/.test(markup)) return 'xml';

  if (/^[[{]\s*(?:$|["[{\]}]|-?\d|(?:true|false|null)\b)/.test(text) && !/^\{\s*\}\s*\S/.test(text))
    return 'json';

  const code = withoutHeadComments(text);
  if (SQL_START.test(code)) return 'sql';

  // En-tête YAML puis du texte : Markdown
  const front = /^---\s*\n[^]*?\n---\s*(?:\n|$)/.exec(text)?.[0];
  if (front) {
    const body = text.slice(front.length).trim();
    if (/^#{1,6} \S/m.test(body) || (body && !looksLikeYaml(body))) return 'markdown';
  }
  const statement = STATEMENT_START.test(code);
  if (!statement && looksLikeYaml(text)) return 'yaml';

  const bare = text.replace(/\/\*[^]*?\*\/|^\s*\/\/[^\n]*/gm, ' '); // un commentaire peut parler d'un autre langage
  const score = new Map<CodeLanguage, number>();
  for (const [language, points, clue] of CLUES)
    if (clue.test(language === 'markdown' ? text : bare))
      score.set(language, (score.get(language) ?? 0) + points);
  // Une instruction en tête l'emporte sur les accolades, qui ressemblent à celles d'une règle CSS
  if (statement) score.set('js', (score.get('js') ?? 0) + 6);
  const of = (language: CodeLanguage) => score.get(language) ?? 0;
  const script = of('js') + of('ts');
  const style = of('css') + of('scss') + of('less');
  // Un document Markdown peut citer du code : ses titres et ses blocs priment
  if (of('markdown') >= 4 && (of('markdown') >= 7 || (script < 6 && style < 6))) return 'markdown';
  if (style >= 5 && style > script) {
    if (of('scss')) return 'scss';
    return of('less') ? 'less' : 'css';
  }
  if (script >= 3) return of('ts') ? 'ts' : 'js';
  return of('markdown') >= 3 ? 'markdown' : null;
}

const DIALECT_CLUES: [SqlDialect, RegExp][] = [
  ['plsql', /\b(?:varchar2|number\(\d|dbms_\w+|nvl\(|sysdate|rownum)\b|\bfrom\s+dual\b/i],
  [
    'transactsql',
    /^\s*go\s*;?\s*$|\[\w[\w ]*\]|(?:^|[^@\w'])@@?\w+|\bnvarchar\b|\bselect\s+top\b|\bnolock\b|\bdbo\./im,
  ],
  ['mysql', /`|\bauto_increment\b|\bengine\s*=|\bon\s+duplicate\s+key\b/i],
  ['postgresql', /::\s*\w|\$\d|\$\$|\bilike\b|\breturning\b|\b(?:big)?serial\b|\bjsonb\b|->>/i],
  ['sqlite', /\bautoincrement\b|\bpragma\s|\bwithout\s+rowid\b/i],
];
/** Variante SQL probable, d'après sa ponctuation et ses mots propres (`sql` : rien de particulier). */
export const guessSqlDialect = (text: string): SqlDialect => {
  const bare = text.slice(0, 200_000).replace(/'(?:[^']|'')*'/g, "''");
  return DIALECT_CLUES.find(([, clue]) => clue.test(bare))?.[0] ?? 'sql';
};
