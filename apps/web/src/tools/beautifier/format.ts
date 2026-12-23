// Mise en forme selon le langage. Chaque moteur est chargé au premier usage de son langage, depuis le site lui-même :
// Prettier (web, YAML, Markdown), sql-formatter (SQL), et ceux du dépôt pour le JSON et le XML.
import {
  detectLanguage,
  guessSqlDialect,
  SQL_DIALECTS,
  type CodeLanguage,
  type SqlDialect,
} from '@grichard/tools-core/code-language';
import { parseJson, serialize, type JsonParseResult } from '@grichard/tools-core/json';
import { formatXml, type XmlErrorCode } from '@grichard/tools-core/xml';
import type { Plugin } from 'prettier';

/** Les analyseurs traitent environ 200 000 caractères par seconde. */
export const MAX_CODE_CHARS = 1_000_000;

export interface BeautifyRequest {
  text: string;
  fileName: string;
  /** `null` : langage à reconnaître. */
  language: CodeLanguage | null;
  indent: 2 | 4 | '\t';
  width: number;
  singleQuote: boolean;
  semi: boolean;
  dialect: SqlDialect | null;
  upperKeywords: boolean;
}

export type BeautifyError =
  /** Message en anglais donné par l'analyseur (Prettier, sql-formatter) ; ligne et colonne quand il les indique. */
  | { kind: 'syntax'; detail: string; line: number | null; column: number | null }
  | { kind: 'json'; error: Extract<JsonParseResult, { ok: false }>; line: number; column: number }
  | { kind: 'xml'; code: XmlErrorCode; names: string[]; line: number; column: number };

export type BeautifyResult =
  | {
      ok: true;
      language: CodeLanguage;
      dialect: SqlDialect | null;
      output: string;
      lines: number;
      unchanged: boolean;
    }
  | { ok: false; reason: 'tooLarge' | 'unknown' | 'load' }
  | { ok: false; reason: 'error'; language: CodeLanguage; error: BeautifyError };

class SyntaxFailure extends Error {
  readonly error: BeautifyError;
  constructor(error: BeautifyError) {
    super(error.kind);
    this.error = error;
  }
}
class LoadFailure extends Error {}

async function load<T>(modules: Promise<T>): Promise<T> {
  try {
    return await modules;
  } catch {
    throw new LoadFailure();
  }
}

const PLUGINS = {
  babel: () => import('prettier/plugins/babel'),
  estree: () => import('prettier/plugins/estree'),
  postcss: () => import('prettier/plugins/postcss'),
  html: () => import('prettier/plugins/html'),
  markdown: () => import('prettier/plugins/markdown'),
  yaml: () => import('prettier/plugins/yaml'),
};
type WebLanguage = Exclude<CodeLanguage, 'json' | 'sql' | 'xml'>;
const PARSERS: Record<WebLanguage, { parser: string; plugins: (keyof typeof PLUGINS)[] }> = {
  // Le HTML contient aussi du CSS et du JavaScript
  html: { parser: 'html', plugins: ['html', 'postcss', 'babel', 'estree'] },
  css: { parser: 'css', plugins: ['postcss'] },
  scss: { parser: 'scss', plugins: ['postcss'] },
  less: { parser: 'less', plugins: ['postcss'] },
  js: { parser: 'babel', plugins: ['babel', 'estree'] },
  // « babel-ts » lit le TypeScript et pèse trois fois moins que l'analyseur de TypeScript
  ts: { parser: 'babel-ts', plugins: ['babel', 'estree'] },
  yaml: { parser: 'yaml', plugins: ['yaml'] },
  // Les blocs de code d'un document restent tels quels
  markdown: { parser: 'markdown', plugins: ['markdown'] },
};

async function formatWeb(language: WebLanguage, r: BeautifyRequest): Promise<string> {
  const { parser, plugins } = PARSERS[language];
  const [prettier, ...loaded] = await load(
    Promise.all([import('prettier/standalone'), ...plugins.map((name) => PLUGINS[name]())]),
  );
  try {
    return await prettier.format(r.text, {
      parser,
      plugins: loaded as Plugin[],
      useTabs: r.indent === '\t' && language !== 'yaml', // les tabulations sont interdites en YAML
      tabWidth: r.indent === '\t' ? 2 : r.indent,
      printWidth: r.width,
      singleQuote: r.singleQuote && (language === 'js' || language === 'ts'),
      semi: r.semi,
      endOfLine: 'lf',
    });
  } catch (e) {
    const { message = '', loc } = e as {
      message?: string;
      loc?: { start?: { line: number; column: number } };
    };
    throw new SyntaxFailure({
      kind: 'syntax',
      // Première ligne seulement : la suite recopie le code
      detail: (message.split('\n')[0] ?? '')
        .replace(/^\w*Error: /, '')
        .replace(/\s*\(\d+:\d+\)$/, ''),
      line: loc?.start?.line ?? null,
      column: loc?.start?.column ?? null,
    });
  }
}

async function formatSql(r: BeautifyRequest): Promise<{ output: string; dialect: SqlDialect }> {
  const { formatDialect, ...dialects } = await load(import('./sql'));
  const guess = r.dialect ?? guessSqlDialect(r.text);
  // Variante devinée : si elle échoue, une autre lit peut-être la requête
  const candidates = r.dialect ? [guess] : [guess, ...SQL_DIALECTS.filter((d) => d !== guess)];
  let first: SyntaxFailure | null = null;
  for (const dialect of candidates) {
    try {
      const output = formatDialect(r.text, {
        dialect: dialects[dialect],
        useTabs: r.indent === '\t',
        tabWidth: r.indent === '\t' ? 2 : r.indent,
        keywordCase: r.upperKeywords ? 'upper' : 'preserve',
        functionCase: 'preserve',
        dataTypeCase: r.upperKeywords ? 'upper' : 'preserve',
      });
      return { output: `${output}\n`, dialect };
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      const at = /at line (\d+) column (\d+)/.exec(message);
      const token = /Unexpected "([^]*?)" at line/.exec(message)?.[1];
      first ??= new SyntaxFailure({
        kind: 'syntax',
        detail: /«EOF»/.test(message)
          ? 'Unexpected end of the query'
          : token
            ? `Unexpected “${token.split('\n')[0]?.slice(0, 60)}”`
            : (message.split('\n')[0] ?? '').replace(/ at line \d+ column \d+\.?$/, ''),
        line: at ? Number(at[1]) : null,
        column: at ? Number(at[2]) : null,
      });
    }
  }
  throw first ?? new LoadFailure();
}

function formatJson(r: BeautifyRequest): string {
  const parsed = parseJson(r.text);
  if (!parsed.ok)
    throw new SyntaxFailure({
      kind: 'json',
      error: parsed,
      line: parsed.line,
      column: parsed.column,
    });
  return `${serialize(parsed.node, { indent: r.indent })}\n`;
}

function formatMarkup(r: BeautifyRequest): string {
  const result = formatXml(r.text, { indent: r.indent, width: r.width });
  if (result.ok) return result.output;
  const { code, names, line, column } = result;
  throw new SyntaxFailure({ kind: 'xml', code, names, line, column });
}

export async function beautify(r: BeautifyRequest): Promise<BeautifyResult> {
  if (r.text.length > MAX_CODE_CHARS) return { ok: false, reason: 'tooLarge' };
  let language = r.language ?? detectLanguage(r.text, r.fileName);
  if (!language) return { ok: false, reason: 'unknown' };
  let dialect: SqlDialect | null = null;
  let output: string;
  try {
    if (language === 'json') output = formatJson(r);
    else if (language === 'xml') output = formatMarkup(r);
    else if (language === 'sql') ({ output, dialect } = await formatSql(r));
    else {
      try {
        output = await formatWeb(language, r);
      } catch (e) {
        // Reconnu comme JavaScript, mais des types peuvent se cacher plus loin
        if (r.language || language !== 'js' || !(e instanceof SyntaxFailure)) throw e;
        try {
          output = await formatWeb('ts', r);
        } catch {
          throw e;
        }
        language = 'ts';
      }
    }
  } catch (e) {
    if (e instanceof SyntaxFailure) return { ok: false, reason: 'error', language, error: e.error };
    if (e instanceof LoadFailure) return { ok: false, reason: 'load' };
    throw e;
  }
  return {
    ok: true,
    language,
    dialect,
    output,
    lines: output.trimEnd().split('\n').length,
    unchanged: output.trimEnd() === r.text.trimEnd(),
  };
}
