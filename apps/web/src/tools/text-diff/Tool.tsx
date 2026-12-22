import {
  blocksOf,
  decodeText,
  diffWords,
  eolOf,
  hasInvisible,
  revealInvisible,
  toPatch,
  type DiffBlock,
  type DiffOptions,
  type DiffRow,
  type Encoding,
  type Eol,
  type Segment,
  type TextDiff,
} from '@grichard/tools-core/diff';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  CircleCheck,
  Copy,
  Download,
  Eraser,
  FileText,
  FolderOpen,
  Info,
} from 'lucide-preact';
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import Button from '../ui/Button';
import { Check, Radio } from '../ui/Choice';
import { cx } from '../ui/cx';
import { downloadBlob } from '../ui/download';
import Field from '../ui/Field';
import { TEXT_DIFF } from './text';
import type { DiffRequest, DiffResponse } from './worker';

type Ui = (typeof TEXT_DIFF)['fr']['ui'];
type SideId = 'a' | 'b';
type View = 'split' | 'unified';
type FileError = 'size' | 'binary' | 'read';

const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const PAGE_ROWS = 600; // lignes affichées d'un coup : au-delà, un bouton affiche la suite

interface Side {
  /** Toujours en fins de ligne Unix, comme la zone de texte ; celles du fichier sont gardées dans `file`. */
  text: string;
  file: { name: string; eol: Eol; encoding: Encoding } | null;
  error: FileError | null;
}
const EMPTY: Side = { text: '', file: null, error: null };
const toLf = (text: string): string => text.replace(/\r\n?/g, '\n');

type Outcome =
  | { status: 'idle' }
  | { status: 'timeout' }
  | { status: 'done'; id: number; diff: TextDiff; options: DiffOptions };

/** Compare dans un worker, un peu après la frappe ; seul le dernier calcul demandé compte, avec un délai de garde. */
function useDiff(
  a: string,
  b: string,
  ignoreCase: boolean,
  ignoreSpaces: boolean,
): { outcome: Outcome; running: boolean } {
  const [outcome, setOutcome] = useState<Outcome>({ status: 'idle' });
  const [running, setRunning] = useState(false);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    const id = ++seq.current;
    if (!a || !b) {
      setOutcome({ status: 'idle' });
      setRunning(false);
      return;
    }
    let guard: ReturnType<typeof setTimeout> | undefined;
    setRunning(true);
    const stop = () => {
      worker.current?.terminate();
      worker.current = null;
    };
    const delay = setTimeout(() => {
      worker.current ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      guard = setTimeout(() => {
        stop();
        setRunning(false);
        setOutcome({ status: 'timeout' });
      }, TIMEOUT_MS);
      const options = { ignoreCase, ignoreSpaces };
      worker.current.onmessage = ({ data }: MessageEvent<DiffResponse>) => {
        if (data.id !== seq.current) return;
        clearTimeout(guard);
        guard = undefined;
        setRunning(false);
        setOutcome({ status: 'done', id, diff: data.diff, options });
      };
      worker.current.postMessage({ id, a, b, options } satisfies DiffRequest);
    }, 250);
    return () => {
      clearTimeout(delay);
      if (guard === undefined) return;
      clearTimeout(guard);
      stop(); // un calcul est en cours pour un texte qui a changé : inutile de l'attendre
    };
  }, [a, b, ignoreCase, ignoreSpaces]);
  return { outcome, running };
}

// --- Lignes du résultat ---

function Segments({ list, side }: { list: Segment[]; side: SideId }) {
  const Tag = side === 'a' ? 'del' : 'ins';
  return (
    <>
      {list.map(({ text, changed }, i) =>
        changed ? (
          <Tag key={i} class="td-word">
            {!text.trim() || hasInvisible(text) ? revealInvisible(text) : text}
          </Tag>
        ) : (
          text
        ),
      )}
    </>
  );
}

interface RowProps {
  diff: TextDiff;
  options: DiffOptions;
  ui: Ui;
}

function Sign({ side, ui }: { side: SideId | null; ui: Ui }) {
  return (
    <td class="td-sign">
      {side && (
        <>
          <span aria-hidden="true">{side === 'a' ? '−' : '+'}</span>
          <span class="visually-hidden">{side === 'a' ? ui.results.minus : ui.results.plus}</span>
        </>
      )}
    </td>
  );
}

const useWords = (row: DiffRow | undefined, diff: TextDiff, options: DiffOptions) =>
  useMemo(
    () =>
      row?.kind === 'changed'
        ? diffWords(diff.a[row.a ?? 0] ?? '', diff.b[row.b ?? 0] ?? '', options)
        : null,
    [row, diff, options],
  );

function SplitRow({ row, diff, options, ui }: RowProps & { row: DiffRow }) {
  const parts = useWords(row, diff, options);
  const side = (id: SideId) => {
    const line = row[id];
    const marked = row.kind !== 'same' && line !== null;
    return (
      <>
        <td class="td-num">{line === null ? '' : line + 1}</td>
        <Sign side={marked ? id : null} ui={ui} />
        <td class={cx('td-text', marked && `td-${id}`, line === null && 'td-void')}>
          {parts ? <Segments list={parts[id]} side={id} /> : line === null ? '' : diff[id][line]}
        </td>
      </>
    );
  };
  return (
    <tr>
      {side('a')}
      {side('b')}
    </tr>
  );
}

function UnifiedRow({
  row,
  side,
  diff,
  options,
  ui,
}: RowProps & { row: DiffRow; side: SideId | null }) {
  const parts = useWords(side ? row : undefined, diff, options);
  const shown = side ?? 'b'; // lignes identiques aux options près : la version modifiée
  return (
    <tr>
      <td class="td-num">{side === 'b' || row.a === null ? '' : row.a + 1}</td>
      <td class="td-num">{side === 'a' || row.b === null ? '' : row.b + 1}</td>
      <Sign side={side} ui={ui} />
      <td class={cx('td-text', side && `td-${side}`)}>
        {parts ? <Segments list={parts[shown]} side={shown} /> : diff[shown][row[shown] ?? 0]}
      </td>
    </tr>
  );
}

function BlockRows({ rows, view, ...props }: RowProps & { rows: DiffRow[]; view: View }) {
  if (view === 'split')
    return (
      <>
        {rows.map((row) => (
          <SplitRow key={`${row.a}-${row.b}`} row={row} {...props} />
        ))}
      </>
    );
  if (rows[0]?.kind === 'same')
    return (
      <>
        {rows.map((row) => (
          <UnifiedRow key={row.b} row={row} side={null} {...props} />
        ))}
      </>
    );
  // Dans un bloc modifié : d'abord ce qui part, puis ce qui arrive
  return (
    <>
      {(['a', 'b'] as const).map((side) =>
        rows
          .filter((row) => row[side] !== null)
          .map((row) => (
            <UnifiedRow key={`${side}${row[side]}`} row={row} side={side} {...props} />
          )),
      )}
    </>
  );
}

function DiffTable({
  diff,
  options,
  ui,
  view,
  toolbar,
}: RowProps & { view: View; toolbar: ComponentChildren }) {
  const r = ui.results;
  const blocks = useMemo(() => blocksOf(diff.rows), [diff]);
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const [limit, setLimit] = useState(PAGE_ROWS);
  const [target, setTarget] = useState({ index: -1 });
  const bodies = useRef(new Map<number, HTMLTableSectionElement>());

  const sizeOf = (b: DiffBlock) => (b.type === 'gap' && !opened.has(b.from) ? 1 : b.to - b.from);
  const starts = blocks.flatMap((b) => (b.type === 'rows' && b.diff ? [b.from] : []));

  const go = (step: number) => {
    const index = Math.min(starts.length - 1, Math.max(0, target.index + step));
    let needed = 0;
    for (const b of blocks) {
      if (b.from >= (starts[index] ?? 0)) break;
      needed += sizeOf(b);
    }
    setLimit((l) => Math.max(l, needed + PAGE_ROWS));
    setTarget({ index });
  };
  // La différence visée peut n'être affichée qu'après le rendu (suite d'un long résultat)
  useEffect(() => {
    const body = bodies.current.get(starts[target.index] ?? -1);
    body?.scrollIntoView({ block: 'center' });
    body?.focus({ preventScroll: true });
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const columns = view === 'split' ? 6 : 4;
  let used = 0;
  let hidden = 0;
  const content = blocks.map((block) => {
    const size = sizeOf(block);
    const room = limit - used;
    used += size;
    if (room <= 0) {
      hidden += size;
      return null;
    }
    if (block.type === 'gap' && !opened.has(block.from))
      return (
        <tbody key={`g${block.from}`}>
          <tr>
            <td colSpan={columns} class="td-gap">
              <button
                type="button"
                class="link-button"
                onClick={() => setOpened(new Set([...opened, block.from]))}
              >
                {r.gap(block.to - block.from)}
              </button>
            </td>
          </tr>
        </tbody>
      );
    const end = Math.min(block.to, block.from + room);
    hidden += block.to - end;
    const isDiff = block.type === 'rows' && block.diff;
    return (
      <tbody
        key={block.from}
        tabIndex={isDiff ? -1 : undefined}
        ref={(node) => {
          if (node && isDiff) bodies.current.set(block.from, node);
          else bodies.current.delete(block.from);
        }}
      >
        <BlockRows
          rows={diff.rows.slice(block.from, end)}
          view={view}
          diff={diff}
          options={options}
          ui={ui}
        />
      </tbody>
    );
  });

  const headers =
    view === 'split'
      ? [r.lineA, r.sign, ui.form.a, r.lineB, r.sign, ui.form.b]
      : [r.lineA, r.lineB, r.sign, r.content];
  return (
    <>
      <div class="row-actions">
        {toolbar}
        <div class="row-actions row-end">
          <span class="tool-note">
            {target.index >= 0 && r.position(target.index + 1, starts.length)}
          </span>
          <Button icon onClick={() => go(-1)} disabled={target.index <= 0} aria-label={r.previous}>
            <ArrowUp size={18} aria-hidden="true" />
          </Button>
          <Button
            icon
            onClick={() => go(1)}
            disabled={target.index >= starts.length - 1}
            aria-label={r.next}
          >
            <ArrowDown size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>
      <table class={cx('td-table', `td-${view}`)}>
        <caption class="visually-hidden">{r.title}</caption>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} scope="col" class={h === r.sign ? 'td-col-sign' : 'td-col'}>
                <span class="visually-hidden">{h}</span>
              </th>
            ))}
          </tr>
        </thead>
        {content}
      </table>
      {hidden > 0 && (
        <Button onClick={() => setLimit(limit + PAGE_ROWS * 2)}>{r.more(hidden)}</Button>
      )}
    </>
  );
}

// --- Saisie ---

function SideInput({
  id,
  ui,
  side,
  rows,
  ready,
  onChange,
  fieldRef,
}: {
  id: SideId;
  ui: Ui;
  side: Side;
  rows: number;
  /** Faux au premier rendu : la zone n'est pas encore pilotée, sinon l'hydratation effacerait ce qui y est déjà collé. */
  ready: boolean;
  onChange: (side: Side) => void;
  fieldRef: { current: (HTMLInputElement & HTMLTextAreaElement) | null };
}) {
  const f = ui.form;
  const [over, setOver] = useState(false);
  const open = async (file: File | undefined) => {
    if (!file) return;
    const refuse = (error: FileError) => onChange({ ...side, error });
    if (file.size > MAX_BYTES) return refuse('size');
    try {
      const decoded = decodeText(new Uint8Array(await file.arrayBuffer()));
      if (!decoded) return refuse('binary');
      onChange({
        text: toLf(decoded.text),
        file: { name: file.name, eol: eolOf(decoded.text), encoding: decoded.encoding },
        error: null,
      });
    } catch {
      refuse('read');
    }
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      class={cx('td-side', over && 'is-over')}
      onDragOver={(e) => {
        if (!e.dataTransfer?.types.includes('Files')) return; // un glisser de texte reste géré par la zone
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        if (!e.dataTransfer?.files.length) return;
        e.preventDefault();
        void open(e.dataTransfer.files[0]);
      }}
    >
      <Field
        as="textarea"
        id={`td-${id}`}
        fieldRef={fieldRef}
        label={f[id]}
        rows={rows}
        class="mono"
        {...(ready && { value: side.text })}
        onInput={(e) => onChange({ ...EMPTY, text: e.currentTarget.value })}
        placeholder={id === 'a' ? f.placeholderA : f.placeholderB}
        autoComplete="off"
        autoCapitalize="none"
        spellcheck={false}
        error={side.error ? ui.errors[side.error] : undefined}
      />
      <div class="row-actions">
        <input
          id={`td-file-${id}`}
          type="file"
          class="visually-hidden file-input"
          onChange={(e) => {
            void open(e.currentTarget.files?.[0]);
            e.currentTarget.value = '';
          }}
        />
        <label for={`td-file-${id}`} class="btn">
          <FolderOpen size={18} aria-hidden="true" /> {f.open}
          <span class="visually-hidden"> {f.openFor[id]}</span>
        </label>
        {side.file && <span class="tool-note breakall">{side.file.name}</span>}
      </div>
    </div>
  );
}

/** Comparateur de textes : deux zones (ou fichiers), les différences suivent la saisie. Rien ne quitte le navigateur. */
export default function TextDiffTool({ lang }: { lang: Lang }) {
  const ui = TEXT_DIFF[lang].ui;
  const f = ui.form;
  const r = ui.results;
  const [a, setA] = useState<Side>(EMPTY);
  const [b, setB] = useState<Side>(EMPTY);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreSpaces, setIgnoreSpaces] = useState(false);
  const [view, setView] = useState<View>('split');
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const refA = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const refB = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const { outcome, running } = useDiff(a.text, b.text, ignoreCase, ignoreSpaces);

  // Ce qui a été collé avant le chargement du script est repris ; sur un petit écran, une seule colonne
  useEffect(() => {
    if (refA.current?.value) setA({ ...EMPTY, text: refA.current.value });
    if (refB.current?.value) setB({ ...EMPTY, text: refB.current.value });
    if (!window.matchMedia('(min-width: 64rem)').matches) setView('unified');
    setReady(true);
  }, []);

  const done = outcome.status === 'done' ? outcome : null;
  const diff = done?.diff ?? null;
  const count = diff ? diff.changed + diff.added + diff.removed : 0;
  const notes: string[] = [];
  if (diff) {
    if (diff.invisible > 0) notes.push(r.invisible(diff.invisible));
    if (diff.approximate) notes.push(r.approximate);
    if (diff.finalNewline[0] !== diff.finalNewline[1])
      notes.push(diff.finalNewline[0] ? r.finalNewline.a : r.finalNewline.b);
    if (a.file && b.file) {
      if (a.file.eol !== b.file.eol && a.file.eol !== 'none' && b.file.eol !== 'none')
        notes.push(r.eol(r.eols[a.file.eol], r.eols[b.file.eol]));
      if (a.file.encoding !== b.file.encoding)
        notes.push(r.encoding(r.encodings[a.file.encoding], r.encodings[b.file.encoding]));
    }
  }
  const summary = !diff
    ? ''
    : count > 0
      ? [
          diff.changed && r.changed(diff.changed),
          diff.added && r.added(diff.added),
          diff.removed && r.removed(diff.removed),
        ]
          .filter(Boolean)
          .join(', ')
      : a.text !== b.text && notes.length === 0
        ? r.equivalent
        : notes.length > 0
          ? r.onlyDetails
          : r.identical;

  const patch = () => (diff ? toPatch(diff, a.file?.name ?? r.fileA, b.file?.name ?? r.fileB) : '');
  const copyPatch = async () => {
    try {
      await navigator.clipboard.writeText(patch());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // presse-papiers indisponible : le téléchargement reste possible
    }
  };
  const rows = diff ? 8 : 12;

  return (
    <div class="stack">
      <div class="tool">
        <div class="split-2">
          <SideInput
            id="a"
            ui={ui}
            side={a}
            rows={rows}
            ready={ready}
            onChange={setA}
            fieldRef={refA}
          />
          <SideInput
            id="b"
            ui={ui}
            side={b}
            rows={rows}
            ready={ready}
            onChange={setB}
            fieldRef={refB}
          />
        </div>
        <div class="row-actions">
          <Check checked={ignoreCase} onChange={setIgnoreCase}>
            {f.ignoreCase}
          </Check>
          <Check checked={ignoreSpaces} onChange={setIgnoreSpaces}>
            {f.ignoreSpaces}
          </Check>
          <div class="row-actions row-end">
            {a.text || b.text ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setA(b);
                    setB(a);
                  }}
                >
                  <ArrowLeftRight size={18} aria-hidden="true" /> {f.swap}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setA(EMPTY);
                    setB(EMPTY);
                    refA.current?.focus();
                  }}
                >
                  <Eraser size={18} aria-hidden="true" /> {f.clear}
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                onClick={() => {
                  setA({ ...EMPTY, text: f.sampleA });
                  setB({ ...EMPTY, text: f.sampleB });
                }}
              >
                <FileText size={18} aria-hidden="true" /> {f.sample}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div class="tool">
        <h2 class="result-heading">{r.title}</h2>
        <p role="status" class={diff ? 'verdict' : 'tool-note'}>
          {diff && count === 0 && notes.length === 0 && (
            <CircleCheck size={22} class="tone-ok" aria-hidden="true" />
          )}
          <span>{copied ? r.copied : diff ? summary : running ? r.running : r.empty}</span>
        </p>
        {outcome.status === 'timeout' && (
          <p role="alert" class="alert-box">
            {ui.errors.timeout}
          </p>
        )}
        {notes.length > 0 && (
          <ul class="td-notes" role="list">
            {notes.map((note) => (
              <li key={note}>
                <Info size={18} aria-hidden="true" /> <span>{note}</span>
              </li>
            ))}
          </ul>
        )}
        {done && count > 0 && (
          <Fragment key={done.id}>
            <DiffTable
              diff={done.diff}
              options={done.options}
              ui={ui}
              view={view}
              toolbar={
                <fieldset class="choice-group">
                  <legend class="visually-hidden">{r.view}</legend>
                  {(['split', 'unified'] as const).map((v) => (
                    <Radio
                      key={v}
                      name="td-view"
                      value={v}
                      current={view}
                      onChange={(value) => setView(value as View)}
                    >
                      {r[v]}
                    </Radio>
                  ))}
                </fieldset>
              }
            />
            <div class="row-actions">
              <Button onClick={copyPatch}>
                <Copy size={18} aria-hidden="true" /> {copied ? r.copied : r.copy}
              </Button>
              <Button onClick={() => downloadBlob('comparaison.diff', patch(), 'text/x-diff')}>
                <Download size={18} aria-hidden="true" /> {r.download}
              </Button>
            </div>
            <p class="tool-note">{r.patchNote}</p>
          </Fragment>
        )}
        <p class="tool-note">{ui.privacy}</p>
      </div>
    </div>
  );
}
