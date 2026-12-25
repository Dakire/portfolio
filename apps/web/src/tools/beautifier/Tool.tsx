import {
  CODE_LANGUAGES,
  SQL_DIALECTS,
  type CodeLanguage,
  type SqlDialect,
} from '@grichard/tools-core/code-language';
import { CircleAlert, CircleCheck, Download, Eraser, FileCode } from 'lucide-preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { JSON_TOOL } from '../json/text';
import Button from '../ui/Button';
import { Check } from '../ui/Choice';
import CopyButton from '../ui/CopyButton';
import { downloadBlob } from '../ui/download';
import { SelectField } from '../ui/Field';
import ResultArea from '../ui/ResultArea';
import { showPosition } from '../ui/showPosition';
import TextSource, { EMPTY_SOURCE, shownText, type Source } from '../ui/TextSource';
import { useWorkerJob } from '../ui/useWorkerJob';
import type { BeautifyError, BeautifyRequest, BeautifyResult } from './format';
import { habits } from './habits';
import { BEAUTIFIER } from './text';

const INDENTS = { auto: null, '2': 2, '4': 4, tab: '\t' } as const;
type IndentKey = keyof typeof INDENTS;
const WIDTHS = [80, 100, 120] as const;
/** Le moteur ne télécharge qu'une fois ; sur une connexion lente, celui de Python (1 Mo) prend du temps. */
const TIMEOUT_MS = 60_000;
const EXTENSION: Record<CodeLanguage, string> = {
  html: 'html',
  css: 'css',
  scss: 'scss',
  less: 'less',
  js: 'js',
  ts: 'ts',
  php: 'php',
  python: 'py',
  powershell: 'ps1',
  json: 'json',
  yaml: 'yaml',
  markdown: 'md',
  sql: 'sql',
  xml: 'xml',
};
/** Langages dont les lignes sont coupées à la largeur demandée. */
const WRAPPED: readonly CodeLanguage[] = [
  'html',
  'css',
  'scss',
  'less',
  'js',
  'ts',
  'php',
  'python',
  'yaml',
  'xml',
];
const QUOTED: readonly CodeLanguage[] = ['js', 'ts', 'php', 'python'];

function errorText(error: BeautifyError, lang: Lang): string {
  const e = BEAUTIFIER[lang].ui.errors;
  if (error.kind === 'xml') return e.xml[error.code](error.names);
  if (error.kind === 'syntax') return e.syntax;
  if (error.kind === 'unsafe') return e.unsafe;
  if (error.kind === 'powershell') return e.powershell[error.code];
  const json = JSON_TOOL[lang].ui;
  const messages: Record<string, string | ((value: string) => string)> = json.errors;
  const hints: Record<string, string> = json.hints;
  const { code, extra, hint } = error.error;
  const entry = messages[code];
  return [typeof entry === 'function' ? entry(extra ?? '') : entry, hint && hints[hint]]
    .filter(Boolean)
    .join(' ');
}

/** Position dans le texte d'une ligne et d'une colonne (à partir de 1). */
function positionOf(text: string, line: number, column: number): number {
  let start = 0;
  for (let i = 1; i < line; i++) start = text.indexOf('\n', start) + 1;
  return start + column - 1;
}

/** Mise en forme de code : le langage est reconnu, les réglages s'y adaptent. Rien ne quitte le navigateur. */
export default function Beautifier({ lang }: { lang: Lang }) {
  const ui = BEAUTIFIER[lang].ui;
  const f = ui.form;
  const r = ui.results;
  const [source, setSource] = useState<Source>(EMPTY_SOURCE);
  const [chosen, setChosen] = useState<CodeLanguage | 'auto'>('auto');
  const [indent, setIndent] = useState<IndentKey>('auto');
  const [width, setWidth] = useState<number | null>(null);
  const [singleQuote, setSingleQuote] = useState<boolean | null>(null);
  const [semi, setSemi] = useState(true);
  const [dialect, setDialect] = useState<SqlDialect | 'auto'>('auto');
  const [upperKeywords, setUpperKeywords] = useState(true);
  const areaRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  const job = useMemo(
    (): BeautifyRequest | null =>
      source.text.trim()
        ? {
            text: source.text,
            fileName: source.file?.name ?? '',
            language: chosen === 'auto' ? null : chosen,
            indent: INDENTS[indent],
            width,
            singleQuote,
            semi,
            dialect: dialect === 'auto' ? null : dialect,
            upperKeywords,
          }
        : null,
    [source, chosen, indent, width, singleQuote, semi, dialect, upperKeywords],
  );
  const { done, running, failed } = useWorkerJob<BeautifyRequest, BeautifyResult>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    { sameText: (a, b) => a.text === b.text, timeoutMs: TIMEOUT_MS },
  );
  const result = done?.result ?? null;
  const ok = result?.ok ? result : null;
  const problem = result && !result.ok && result.reason === 'error' ? result : null;
  // Les réglages affichés suivent le langage choisi, sinon celui qui a été reconnu
  const language = chosen === 'auto' ? (ok ?? problem)?.language : chosen;

  const error = problem?.error;
  const position =
    error && error.line !== null && error.column !== null
      ? { line: error.line, column: error.column }
      : null;
  // Dans un gros fichier affiché en partie, l'erreur peut se trouver après la fin de l'extrait : rien à y montrer
  const at = position && positionOf(source.text, position.line, position.column);
  const reachable = at !== null && at < shownText(source).length;
  const message = failed
    ? ui.errors.timeout
    : problem && error
      ? `${ui.errors.where(f.languages[problem.language], position)} ${errorText(error, lang)}`
      : result && !result.ok && (result.reason === 'tooLarge' || result.reason === 'load')
        ? ui.errors[result.reason]
        : undefined;
  const status = ok
    ? [
        chosen === 'auto'
          ? r.detected(f.languages[ok.language])
          : r.language(f.languages[ok.language]),
        ok.dialect && dialect === 'auto' && r.dialect(f.dialects[ok.dialect]),
        r.lines(ok.lines),
        ok.unchanged && r.unchanged,
      ]
        .filter(Boolean)
        .join(' ')
    : result && !result.ok && result.reason === 'unknown'
      ? r.unknown
      : result || failed
        ? r.failed
        : running
          ? r.running
          : r.empty;

  const download = () => {
    if (!ok) return;
    const name = source.file?.name ?? `code.${EXTENSION[ok.language]}`;
    // Le fichier est écrit en UTF-8 : une déclaration XML qui annonce un autre encodage le rendrait illisible
    const text =
      ok.language === 'xml'
        ? ok.output.replace(/^(<\?xml[^>]*?encoding\s*=\s*)(["'])[^"']*\2/, '$1$2UTF-8$2')
        : ok.output;
    downloadBlob(
      name,
      source.file?.eol === 'crlf' ? text.replace(/\n/g, '\r\n') : text,
      'text/plain',
    );
  };

  return (
    <div class="stack">
      <div class="tool">
        <TextSource
          lang={lang}
          id="cb-input"
          fileId="cb-file"
          label={f.input}
          placeholder={f.placeholder}
          openLabel={f.open}
          errors={ui.errors}
          error={frSpaces(message) || undefined}
          rows={12}
          value={source}
          onChange={setSource}
          fieldRef={areaRef}
        />
        {error?.kind === 'syntax' && error.detail && (
          <p class="tool-note">
            {frSpaces(r.detail)}{' '}
            <span lang="en" class="mono">
              {error.detail}
            </span>
          </p>
        )}
        <div class="row-actions">
          {position && reachable && (
            <Button
              onClick={() => {
                if (areaRef.current) showPosition(areaRef.current, at, position.line);
              }}
            >
              {f.goto}
            </Button>
          )}
          <div class="row-actions row-end">
            {source.text ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSource(EMPTY_SOURCE);
                  setChosen('auto');
                  areaRef.current?.focus();
                }}
              >
                <Eraser size={18} aria-hidden="true" /> {f.clear}
              </Button>
            ) : (
              <Button
                variant="ghost"
                onClick={() => {
                  setSource({ ...EMPTY_SOURCE, text: f.sampleText });
                  setChosen('auto');
                }}
              >
                <FileCode size={18} aria-hidden="true" /> {f.sample}
              </Button>
            )}
          </div>
        </div>

        <div class="cb-options">
          <SelectField
            id="cb-language"
            label={f.language}
            value={chosen}
            onChange={(v) => setChosen(v as CodeLanguage | 'auto')}
          >
            <option value="auto">{f.auto}</option>
            {CODE_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {f.languages[l]}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="cb-indent"
            label={f.indent}
            value={indent}
            onChange={(v) => setIndent(v as IndentKey)}
          >
            {(['auto', '2', '4', 'tab'] as const).map((k) => (
              <option key={k} value={k}>
                {f.indents[k]}
              </option>
            ))}
          </SelectField>
          {language && WRAPPED.includes(language) && (
            <SelectField
              id="cb-width"
              label={f.width}
              value={String(width ?? 'auto')}
              onChange={(v) => setWidth(v === 'auto' ? null : Number(v))}
            >
              <option value="auto">{f.usualWidth(habits(language).width)}</option>
              {WIDTHS.map((w) => (
                <option key={w} value={w}>
                  {f.widths(w)}
                </option>
              ))}
            </SelectField>
          )}
          {language === 'sql' && (
            <SelectField
              id="cb-dialect"
              label={f.dialect}
              value={dialect}
              onChange={(v) => setDialect(v as SqlDialect | 'auto')}
            >
              <option value="auto">{f.auto}</option>
              {SQL_DIALECTS.map((d) => (
                <option key={d} value={d}>
                  {f.dialects[d]}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        {language && QUOTED.includes(language) && (
          <div class="cj-checks">
            <Check checked={singleQuote ?? habits(language).singleQuote} onChange={setSingleQuote}>
              {f.singleQuote}
            </Check>
            {(language === 'js' || language === 'ts') && (
              <Check checked={semi} onChange={setSemi}>
                {f.semi}
              </Check>
            )}
          </div>
        )}
        {language === 'sql' && (
          <div class="cj-checks">
            <Check checked={upperKeywords} onChange={setUpperKeywords}>
              {f.upperKeywords}
            </Check>
          </div>
        )}
      </div>

      <div class="tool">
        <h2 class="result-heading">{r.title}</h2>
        <p role="status" class={result ? 'status-line' : 'tool-note'}>
          {ok && <CircleCheck size={20} class="tone-ok" aria-hidden="true" />}
          {result && !ok && <CircleAlert size={20} class="tone-danger" aria-hidden="true" />}{' '}
          <span>{frSpaces(status)}</span>
        </p>
        {ok && (
          <div class="field">
            <div class="field-head">
              <label for="cb-output">{r.output}</label>
              <div class="row-actions">
                <Button variant="ghost" onClick={download}>
                  <Download size={18} aria-hidden="true" /> {r.download}
                </Button>
                <CopyButton text={ok.output} label={r.copy} copiedLabel={r.copied} />
              </div>
            </div>
            <ResultArea id="cb-output" value={ok.output} cutNote={frSpaces(r.cut)} />
          </div>
        )}
        <p class="tool-note">{frSpaces(ui.privacy)}</p>
      </div>
    </div>
  );
}
