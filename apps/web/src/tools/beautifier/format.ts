// Mise en forme selon le langage. Chaque moteur est chargé au premier usage de son langage, depuis le site lui-même :
// Prettier (web, PHP, YAML, Markdown), Ruff (Python), pwsh-formatter (PowerShell), sql-formatter (SQL), et ceux du dépôt pour le JSON et le XML.
import {
  detectLanguage,
  guessSqlDialect,
  SQL_DIALECTS,
  type CodeLanguage,
  type SqlDialect,
} from '@grichard/tools-core/code-language';
import { locate, parseJson, serialize, type JsonParseResult } from '@grichard/tools-core/json';
import { formatXml, type XmlErrorCode } from '@grichard/tools-core/xml';
import type { Plugin } from 'prettier';
import { habits } from './habits';

/** Les analyseurs traitent environ 200 000 caractères par seconde. */
export const MAX_CODE_CHARS = 1_000_000;

export interface BeautifyRequest {
  text: string;
  fileName: string;
  /** `null` : langage à reconnaître. */
  language: CodeLanguage | null;
  /** `null` pour ces trois réglages : l'usage du langage. */
  indent: 2 | 4 | '\t' | null;
  width: number | null;
  singleQuote: boolean | null;
  semi: boolean;
  dialect: SqlDialect | null;
  upperKeywords: boolean;
}

export type PowerShellErrorCode =
  'unbalanced-open-delimiter' | 'unbalanced-close-delimiter' | 'unterminated-string';

export type BeautifyError =
  /** Message en anglais donné par l'analyseur (Prettier, sql-formatter) ; ligne et colonne quand il les indique. */
  | { kind: 'syntax'; detail: string; line: number | null; column: number | null }
  | { kind: 'json'; error: Extract<JsonParseResult, { ok: false }>; line: number; column: number }
  /** Construction que le moteur abîmerait : refusée. */
  | { kind: 'unsafe'; line: number; column: number }
  | { kind: 'powershell'; code: PowerShellErrorCode; line: number; column: number }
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

/** Demande dont les réglages sont fixés. */
type Settled = Omit<BeautifyRequest, 'indent' | 'width' | 'singleQuote'> & {
  indent: 2 | 4 | '\t';
  width: number;
  singleQuote: boolean;
};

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
  php: () => import('@prettier/plugin-php/standalone'),
};
type WebLanguage = Exclude<CodeLanguage, 'json' | 'sql' | 'xml' | 'python' | 'powershell'>;
const PARSERS: Record<WebLanguage, { parser: string; plugins: (keyof typeof PLUGINS)[] }> = {
  // Le HTML contient aussi du CSS et du JavaScript
  html: { parser: 'html', plugins: ['html', 'postcss', 'babel', 'estree'] },
  css: { parser: 'css', plugins: ['postcss'] },
  scss: { parser: 'scss', plugins: ['postcss'] },
  less: { parser: 'less', plugins: ['postcss'] },
  js: { parser: 'babel', plugins: ['babel', 'estree'] },
  // « babel-ts » lit le TypeScript et pèse trois fois moins que l'analyseur de TypeScript
  ts: { parser: 'babel-ts', plugins: ['babel', 'estree'] },
  php: { parser: 'php', plugins: ['php'] },
  yaml: { parser: 'yaml', plugins: ['yaml'] },
  // Les blocs de code d'un document restent tels quels
  markdown: { parser: 'markdown', plugins: ['markdown'] },
};

async function formatWeb(language: WebLanguage, r: Settled): Promise<string> {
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
      singleQuote: r.singleQuote && ['js', 'ts', 'php'].includes(language),
      semi: r.semi,
      endOfLine: 'lf',
      // Sans version, le greffon PHP cherche un composer.json sur le disque : impossible dans un navigateur.
      // 8.0 : pas d'écriture que PHP 8.0 à 8.3 refuseraient (« new A()->b() »)
      ...(language === 'php' && { phpVersion: '8.0' }),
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

/** Le greffon PHP attend « <?php » : ajouté le temps du calcul à un extrait qui ne l'a pas. */
async function formatPhp(r: Settled): Promise<string> {
  const bare = !/<\?(?:php\b|=)/i.test(r.text);
  // Le greffon perd le « & » d'une fonction fléchée qui renvoie une référence (vérifié en version 0.26)
  const reference = /\bfn\s*&\s*\(/i.exec(r.text);
  if (reference) throw new SyntaxFailure({ kind: 'unsafe', ...locate(r.text, reference.index) });
  try {
    const output = await formatWeb('php', bare ? { ...r, text: `<?php\n${r.text}` } : r);
    return bare ? output.replace(/^<\?php\n+/, '') : output;
  } catch (e) {
    if (!(e instanceof SyntaxFailure) || e.error.kind !== 'syntax') throw e;
    const { detail, line, column } = e.error;
    throw new SyntaxFailure({
      kind: 'syntax',
      detail: detail.replace(/^Parse Error : (?:syntax error, )?/, '').replace(/ on line \d+$/, ''),
      line: line && bare ? Math.max(1, line - 1) : line,
      column: column === null ? null : column + 1, // colonnes comptées à partir de 0
    });
  }
}

async function formatPython(r: Settled): Promise<string> {
  const { start, format } = await load(import('./python'));
  await load(start());
  try {
    return format(r.text, 'main.py', {
      indent_style: r.indent === '\t' ? 'tab' : 'space',
      indent_width: r.indent === '\t' ? 4 : r.indent,
      line_width: r.width,
      line_ending: 'lf',
      quote_style: r.singleQuote ? 'single' : 'double',
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const [, detail = message, byte] = /^([^]*?) at byte range (\d+)\.\.\d+/.exec(message) ?? [];
    // Position en octets UTF-8, à convertir en caractères
    const before =
      byte === undefined
        ? null
        : new TextDecoder().decode(new TextEncoder().encode(r.text).subarray(0, Number(byte)));
    const at = before === null ? null : locate(r.text, before.length);
    throw new SyntaxFailure({
      kind: 'syntax',
      detail,
      line: at?.line ?? null,
      column: at?.column ?? null,
    });
  }
}

async function formatPowerShell(r: Settled): Promise<string> {
  const { initialize, format } = await load(import('pwsh-formatter'));
  await load(initialize());
  const { text, formatted, diagnostics } = await format(r.text, {
    indentWidth: r.indent === '\t' ? 4 : r.indent,
    useTabs: r.indent === '\t',
    branchKeywordPlacement: 'cuddled',
    endOfLine: 'lf',
    finalNewline: true,
  });
  if (formatted) return text;
  const error = diagnostics.find((d) => d.severity === 'error') ?? diagnostics[0];
  const { code = '', message = '', line = 1, column = 1 } = error ?? {};
  throw new SyntaxFailure(
    isPowerShellCode(code)
      ? { kind: 'powershell', code, line, column }
      : { kind: 'syntax', detail: message, line, column },
  );
}
const isPowerShellCode = (code: string): code is PowerShellErrorCode =>
  ['unbalanced-open-delimiter', 'unbalanced-close-delimiter', 'unterminated-string'].includes(code);

async function formatSql(r: Settled): Promise<{ output: string; dialect: SqlDialect }> {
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

function formatJson(r: Settled): string {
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

function formatMarkup(r: Settled): string {
  const result = formatXml(r.text, { indent: r.indent, width: r.width });
  if (result.ok) return result.output;
  const { code, names, line, column } = result;
  throw new SyntaxFailure({ kind: 'xml', code, names, line, column });
}

export async function beautify(request: BeautifyRequest): Promise<BeautifyResult> {
  if (request.text.length > MAX_CODE_CHARS) return { ok: false, reason: 'tooLarge' };
  let language = request.language ?? detectLanguage(request.text, request.fileName);
  if (!language) return { ok: false, reason: 'unknown' };
  const usual = habits(language);
  const r: Settled = {
    ...request,
    indent: request.indent ?? usual.indent,
    width: request.width ?? usual.width,
    singleQuote: request.singleQuote ?? usual.singleQuote,
  };
  let dialect: SqlDialect | null = null;
  let output: string;
  try {
    if (language === 'json') output = formatJson(r);
    else if (language === 'xml') output = formatMarkup(r);
    else if (language === 'php') output = await formatPhp(r);
    else if (language === 'python') output = await formatPython(r);
    else if (language === 'powershell') output = await formatPowerShell(r);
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
