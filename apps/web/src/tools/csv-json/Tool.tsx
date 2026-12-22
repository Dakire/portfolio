import {
  DELIMITERS,
  guessDirection,
  type Conversion,
  type Delimiter,
  type Direction,
  type Warning,
} from '@grichard/tools-core/csv';
import { CircleCheck, Download, Eraser, FileText, Info } from 'lucide-preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { JSON_TOOL } from '../json/text';
import Button from '../ui/Button';
import { Check, Radio } from '../ui/Choice';
import CopyButton from '../ui/CopyButton';
import { downloadBlob } from '../ui/download';
import { SelectField } from '../ui/Field';
import ScrollRegion from '../ui/ScrollRegion';
import TextSource, { EMPTY_SOURCE, type Source } from '../ui/TextSource';
import { CSV_JSON } from './text';
import type { ConvertRequest, ConvertResponse } from './worker';

type Ui = (typeof CSV_JSON)['fr']['ui'];
type Job = Omit<ConvertRequest, 'id'>;
type State = { result: Conversion | null; running: boolean; timeout: boolean };

/** Au-delà, le navigateur met des secondes à mettre en page la zone de texte : seul le début est affiché. */
const SHOWN_CHARS = 100_000;
const TIMEOUT_MS = 15_000;
const IDLE: State = { result: null, running: false, timeout: false };

/** Convertit dans un worker, un peu après la frappe ; seul le dernier calcul demandé compte, avec un délai de garde. */
function useConversion(job: Job): State {
  const [state, setState] = useState<State>(IDLE);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    const id = ++seq.current;
    if (!job.text.trim()) {
      setState(IDLE);
      return;
    }
    let guard: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      worker.current?.terminate();
      worker.current = null;
    };
    setState((s) => ({ ...s, running: true, timeout: false }));
    const delay = setTimeout(() => {
      worker.current ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      guard = setTimeout(() => {
        stop();
        setState({ result: null, running: false, timeout: true });
      }, TIMEOUT_MS);
      worker.current.onmessage = ({ data }: MessageEvent<ConvertResponse>) => {
        if (data.id !== seq.current) return;
        clearTimeout(guard);
        guard = undefined;
        setState({ result: data.result, running: false, timeout: false });
      };
      worker.current.postMessage({ id, ...job } satisfies ConvertRequest);
    }, 200);
    return () => {
      clearTimeout(delay);
      if (guard === undefined) return;
      clearTimeout(guard);
      stop(); // un calcul est en cours pour un texte qui a changé
    };
  }, [job]);
  return state;
}

/** Début du résultat, coupé en fin de ligne si possible. */
function head(output: string): string {
  if (output.length <= SHOWN_CHARS) return output;
  const end = output.lastIndexOf('\n', SHOWN_CHARS);
  return output.slice(0, end > 0 ? end : SHOWN_CHARS);
}

function warningText(w: Warning, ui: Ui, direction: Direction): string {
  const t = ui.warnings;
  const list = (names: string[]) => names.slice(0, 5).join(', ') + (names.length > 5 ? '…' : '');
  switch (w.code) {
    case 'uneven':
    case 'strayQuote':
      return t[w.code](w.count, w.line);
    case 'duplicateHeaders':
    case 'duplicateKeys':
      return t[w.code](list(w.names));
    case 'unwrapped':
      return t.unwrapped(w.name);
    case 'longNumbers':
      return t.longNumbers[direction](w.count);
    default:
      return t[w.code](w.count);
  }
}

function errorText(result: Conversion | null, ui: Ui, lang: Lang): string | undefined {
  if (!result || result.ok) return undefined;
  const { error } = result;
  if (error.code === 'tooLarge') return ui.errors.tooLarge;
  if (error.code === 'unclosedQuote') return ui.errors.unclosedQuote(error.line);
  const json = JSON_TOOL[lang].ui;
  const messages: Record<string, string | ((value: string) => string)> = json.errors;
  const hints: Record<string, string> = json.hints;
  const { code, extra, hint, line, column } = error.detail;
  const entry = messages[code];
  const message = [typeof entry === 'function' ? entry(extra ?? '') : entry, hint && hints[hint]];
  return ui.errors.json(message.filter(Boolean).join(' '), line, column);
}

/** Convertisseur CSV <-> JSON : le sens est deviné, la conversion suit la saisie. Rien ne quitte le navigateur. */
export default function CsvJsonTool({ lang }: { lang: Lang }) {
  const ui = CSV_JSON[lang].ui;
  const f = ui.form;
  const r = ui.results;
  const french = lang === 'fr';
  const [source, setSource] = useState<Source>(EMPTY_SOURCE);
  const [chosen, setChosen] = useState<Direction | null>(null); // null : deviné d'après le texte
  const [inDelimiter, setInDelimiter] = useState<Delimiter | 'auto'>('auto');
  const [header, setHeader] = useState(true);
  const [types, setTypes] = useState(true);
  const [readComma, setReadComma] = useState(false);
  const [nested, setNested] = useState(false);
  const [minify, setMinify] = useState(false);
  // Un Excel en français attend « ; » entre les colonnes et « , » pour les décimales
  const [outDelimiter, setOutDelimiter] = useState<Delimiter>(french ? ';' : ',');
  const [writeComma, setWriteComma] = useState(french);
  const [guard, setGuard] = useState(false);
  const [bom, setBom] = useState(true);
  const areaRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  const direction = chosen ?? guessDirection(source.text);
  const job = useMemo(
    (): Job => ({
      text: source.text,
      direction,
      csv: {
        delimiter: inDelimiter === 'auto' ? null : inDelimiter,
        header,
        types,
        decimalComma: readComma,
        nested,
        indent: minify ? 0 : 2,
        columnName: f.column,
      },
      json: {
        delimiter: outDelimiter,
        decimalComma: writeComma,
        guardFormulas: guard,
        valueName: f.value,
      },
    }),
    [
      source.text,
      direction,
      inDelimiter,
      header,
      types,
      readComma,
      nested,
      minify,
      outDelimiter,
      writeComma,
      guard,
      f,
    ],
  );
  const { result, running, timeout } = useConversion(job);
  const done = result?.ok ? result : null;
  const shown = useMemo(() => (done ? head(done.output) : ''), [done]);
  const cut = done !== null && shown.length < done.output.length;
  const names: Record<string, string> = f.delimiters;

  const download = () => {
    if (!done) return;
    const name = source.file?.name.replace(/\.[^.]*$/, '') || r.fileName;
    if (done.direction === 'csv-json')
      downloadBlob(`${name}.json`, done.output, 'application/json');
    else downloadBlob(`${name}.csv`, (bom ? '\ufeff' : '') + done.output, 'text/csv');
  };
  const status = done
    ? [
        r.summary(done.rowCount, done.columnCount),
        done.direction === 'csv-json' && r.separator(names[done.delimiter] ?? ''),
      ]
        .filter(Boolean)
        .join('. ')
    : result
      ? r.failed
      : running
        ? r.running
        : r.empty;
  const options = (list: readonly Delimiter[]) =>
    list.map((d) => (
      <option key={d} value={d}>
        {names[d]}
      </option>
    ));

  return (
    <div class="stack">
      <div class="tool">
        <TextSource
          id="cj-input"
          fileId="cj-file"
          label={f.input}
          placeholder={f.placeholder}
          openLabel={f.open}
          errors={ui.errors}
          error={frSpaces(timeout ? ui.errors.timeout : errorText(result, ui, lang)) || undefined}
          rows={10}
          accept=".csv,.tsv,.txt,.json,text/csv,application/json,text/plain"
          value={source}
          onChange={setSource}
          fieldRef={areaRef}
        />
        <div class="row-actions">
          <fieldset class="choice-group">
            <legend class="visually-hidden">{f.direction}</legend>
            {(['csv-json', 'json-csv'] as const).map((d) => (
              <Radio
                key={d}
                name="cj-direction"
                value={d}
                current={direction}
                onChange={(v) => setChosen(v as Direction)}
              >
                {f.directions[d]}
              </Radio>
            ))}
          </fieldset>
          <div class="row-actions row-end">
            {source.text ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSource(EMPTY_SOURCE);
                  setChosen(null);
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
                  setChosen(null);
                }}
              >
                <FileText size={18} aria-hidden="true" /> {f.sample}
              </Button>
            )}
          </div>
        </div>

        {direction === 'csv-json' ? (
          <div class="cj-options">
            <SelectField
              id="cj-in-delimiter"
              label={f.delimiter}
              value={inDelimiter}
              onChange={(v) => setInDelimiter(v as Delimiter | 'auto')}
            >
              <option value="auto">{f.auto}</option>
              {options(DELIMITERS)}
            </SelectField>
            <div class="cj-checks">
              <Check checked={header} onChange={setHeader}>
                {f.header}
              </Check>
              <Check checked={types} onChange={setTypes}>
                {f.types}
              </Check>
              {types && (
                <Check checked={readComma} onChange={setReadComma}>
                  {frSpaces(f.readComma)}
                </Check>
              )}
              {header && (
                <Check checked={nested} onChange={setNested}>
                  {frSpaces(f.nested)}
                </Check>
              )}
              <Check checked={minify} onChange={setMinify}>
                {f.minify}
              </Check>
            </div>
          </div>
        ) : (
          <div class="cj-options">
            <SelectField
              id="cj-out-delimiter"
              label={f.delimiter}
              value={outDelimiter}
              onChange={(v) => setOutDelimiter(v as Delimiter)}
            >
              {options(DELIMITERS)}
            </SelectField>
            <div class="cj-checks">
              <Check checked={writeComma} onChange={setWriteComma}>
                {f.writeComma}
              </Check>
              <Check checked={guard} onChange={setGuard}>
                {f.guard}
              </Check>
              <Check checked={bom} onChange={setBom}>
                {f.bom}
              </Check>
            </div>
          </div>
        )}
      </div>

      <div class="tool">
        <h2 class="result-heading">{r.title}</h2>
        <p role="status" class={done ? 'status-line' : 'tool-note'}>
          {done && <CircleCheck size={20} class="tone-ok" aria-hidden="true" />}
          <span>{frSpaces(status)}</span>
        </p>
        {done && done.warnings.length > 0 && (
          <ul class="note-list" role="list">
            {done.warnings.map((w) => (
              <li key={w.code}>
                <Info size={18} aria-hidden="true" />{' '}
                <span>{frSpaces(warningText(w, ui, done.direction))}</span>
              </li>
            ))}
          </ul>
        )}
        {done && (
          <>
            <div class="field">
              <div class="field-head">
                <label for="cj-output">{r.output[done.direction]}</label>
                <div class="row-actions">
                  <Button variant="ghost" onClick={download}>
                    <Download size={18} aria-hidden="true" /> {r.download}
                  </Button>
                  <CopyButton text={done.output} label={r.copy} copiedLabel={r.copied} />
                </div>
              </div>
              <textarea
                id="cj-output"
                readOnly
                rows={12}
                value={shown}
                class="mono"
                aria-describedby={cut ? 'cj-cut' : undefined}
              />
              {cut && (
                <p id="cj-cut" class="tool-note">
                  {frSpaces(r.cut)}
                </p>
              )}
            </div>
            {done.preview.length > 0 && (
              <div class="stack cj-result">
                <h3>{r.preview}</h3>
                <ScrollRegion label={r.preview}>
                  <table class="data-table cj-preview">
                    <caption class="visually-hidden">{r.preview}</caption>
                    {done.headers && (
                      <thead>
                        <tr>
                          {done.headers.map((h, i) => (
                            <th key={i} scope="col">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {done.preview.map((row, i) => (
                        <tr key={i}>
                          {Array.from({ length: done.columnCount }, (_, k) => (
                            <td key={k}>{row[k] ?? ''}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollRegion>
                {done.rowCount > done.preview.length && (
                  <p class="tool-note">{r.previewNote(done.preview.length, done.rowCount)}</p>
                )}
              </div>
            )}
          </>
        )}
        <p class="tool-note">{frSpaces(ui.privacy)}</p>
      </div>
    </div>
  );
}
