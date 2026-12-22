import { baseName } from '@grichard/tools-core/ics/build';
import { MATCH_MODES, type CompareOptions } from '@grichard/tools-core/ics/compare';
import { formatEventDate } from '@grichard/tools-core/ics/dates';
import {
  ArrowLeftRight,
  ChevronRight,
  CircleAlert,
  Copy,
  Download,
  LoaderCircle,
} from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { MAX_BYTES } from '../ics-shared/readIcs';
import Button from '../ui/Button';
import { Check } from '../ui/Choice';
import FileDrop from '../ui/FileDrop';
import ScrollRegion from '../ui/ScrollRegion';
import { downloadBlob } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { ICS_COMPARE } from './text';
import type { CompareRequest, CompareResult, Picked, Row } from './worker';

type Ui = (typeof ICS_COMPARE)['fr']['ui'];

const ROWS_STEP = 100;

/** Fichier choisi d'un côté ; `tooBig` : refusé avant toute lecture. */
type Slot = { picked: Picked | null; tooBig: boolean };
const NO_FILE: Slot = { picked: null, tooBig: false };

interface Column {
  key: string;
  label: string;
  render: (item: Row) => ComponentChildren;
}

/** Liste repliable d'événements : tableau limité à 100 lignes, « afficher la suite » par paquets. */
function EventList({
  title,
  items,
  columns,
  ui,
  open = false,
}: {
  title: string;
  items: Row[];
  columns: Column[];
  ui: Ui;
  open?: boolean;
}) {
  const [shown, setShown] = useState(ROWS_STEP);
  const r = ui.result;
  return (
    <section class="disclosure">
      <details open={open}>
        <summary>
          <ChevronRight size={20} class="chevron" aria-hidden="true" />
          <span class="disclosure-title">{title}</span>
          <span class="tag">{items.length}</span>
        </summary>
        <div class="disclosure-body stack">
          {items.length === 0 ? (
            <p class="tool-note">{r.empty}</p>
          ) : (
            <ScrollRegion label={title}>
              <table class="data-table">
                <caption class="visually-hidden">{title}</caption>
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c.key} scope="col">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.slice(0, shown).map((item, i) => (
                    <tr key={i}>
                      {columns.map((c) => (
                        <td key={c.key}>{c.render(item) || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollRegion>
          )}
          {items.length > shown && (
            <Button onClick={() => setShown((n) => n + ROWS_STEP)}>
              {r.more(Math.min(ROWS_STEP, items.length - shown))}
            </Button>
          )}
        </div>
      </details>
    </section>
  );
}

/** Comparateur de fichiers ICS : « source moins destination ». Tout se passe dans le navigateur. */
export default function IcsCompare({ lang }: { lang: Lang }) {
  const ui = ICS_COMPARE[lang].ui;
  const f = ui.form;
  const r = ui.result;
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const errors: Record<string, string> = ui.errors;
  const fields: Record<string, string> = r.fields;
  const [source, setSource] = useState(NO_FILE);
  const [destination, setDestination] = useState(NO_FILE);
  const nextId = useRef(0);
  const [options, setOptions] = useState<CompareOptions>({
    match: 'both',
    ignoreCase: true,
    ignoreEnd: false,
    ignoreDescription: true,
    dedupe: true,
    includeModified: false,
  });
  const [copied, setCopied] = useState(false);
  const set =
    <K extends keyof CompareOptions>(key: K) =>
    (value: CompareOptions[K]) =>
      setOptions((o) => ({ ...o, [key]: value }));

  const pick = (set: (slot: Slot) => void) => (file: File) =>
    set(
      file.size > MAX_BYTES
        ? { picked: null, tooBig: true }
        : { picked: { id: ++nextId.current, file }, tooBig: false },
    );

  const job = useMemo(
    (): CompareRequest | null =>
      source.picked || destination.picked
        ? { source: source.picked, destination: destination.picked, options }
        : null,
    [source.picked, destination.picked, options],
  );
  const { done, running, failed, call } = useWorkerJob<CompareRequest, CompareResult>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    { delayMs: 0, timeoutMs: 60_000, keepAlive: true },
  );
  const [buildFailed, setBuildFailed] = useState(false);

  // Pendant un nouveau calcul, un résultat reste affiché si seules les options ont changé, jamais s'il vient d'autres fichiers
  const reportOf = (side: 'source' | 'destination', slot: Slot) =>
    done && slot.picked && done.job[side]?.id === slot.picked.id ? done.result[side] : null;
  const sourceReport = reportOf('source', source);
  const destinationReport = reportOf('destination', destination);
  const comparison = sourceReport && destinationReport ? done?.result.comparison : null;
  const fileProps = (slot: Slot, report: typeof sourceReport) => {
    const code = slot.tooBig ? 'tooBig' : report?.error;
    return {
      file: code ? null : (slot.picked?.file ?? null),
      error: code ? errors[code] : undefined,
    };
  };
  const sourceProps = fileProps(source, sourceReport);
  const destinationProps = fileProps(destination, destinationReport);

  const title = (d: Row) => d.summary || r.untitled;
  const when = (d: Row) => formatEventDate(d.start, locale);
  const baseCols: Column[] = [
    { key: 'title', label: r.cols.title, render: title },
    { key: 'start', label: r.cols.start, render: when },
  ];
  const groupCols: Column[] = [
    ...baseCols,
    { key: 'copies', label: r.cols.copies, render: (d) => String(d.copies) },
  ];

  const swap = () => {
    setSource(destination);
    setDestination(source);
  };

  const downloadMissing = async () => {
    if (!job?.source || !job.destination) return;
    const name = `${baseName(job.source.file.name)}-moins-${baseName(job.destination.file.name)}.ics`;
    setBuildFailed(false);
    try {
      const { file } = await call({ ...job, build: true });
      if (file) downloadBlob(name, file, 'text/calendar;charset=utf-8');
    } catch {
      setBuildFailed(true);
    }
  };
  const copyList = async () => {
    if (!comparison) return;
    const text = comparison.toImport.map((d) => `${when(d)}\t${title(d)}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // presse-papiers indisponible
    }
  };

  const c = comparison?.counts;
  const stat = (value: number, label: string, help?: string, accent?: boolean) => (
    <li key={label} class={accent ? 'stat-card is-accent' : 'stat-card'}>
      <p class="stat-number">{value}</p>
      <p class="stat-label">{label}</p>
      {help && <p class="tool-note">{help}</p>}
    </li>
  );

  return (
    <div class="stack">
      <div class="tool">
        <div class="compare-files">
          <FileDrop
            id="ics-source"
            label={f.source}
            hint={f.sourceHint}
            drop={f.drop}
            choose={f.choose}
            change={f.change}
            accept=".ics,.ical,text/calendar"
            {...sourceProps}
            onFile={pick(setSource)}
          />
          <Button
            variant="ghost"
            icon
            onClick={swap}
            aria-label={f.swap}
            title={f.swap}
            class="compare-swap"
            disabled={!sourceProps.file || !destinationProps.file}
          >
            <ArrowLeftRight size={20} aria-hidden="true" />
          </Button>
          <FileDrop
            id="ics-destination"
            label={f.destination}
            hint={f.destinationHint}
            drop={f.drop}
            choose={f.choose}
            change={f.change}
            accept=".ics,.ical,text/calendar"
            {...destinationProps}
            onFile={pick(setDestination)}
          />
        </div>
        {(failed || buildFailed) && (
          <p class="tone-danger" role="alert">
            {ui.errors.failed}
          </p>
        )}
        {running && !comparison && (
          <p class="status-line" role="status">
            <LoaderCircle size={18} class="spin" aria-hidden="true" /> {r.running}
          </p>
        )}

        <fieldset class="stack">
          <legend>{f.options}</legend>
          <div class="form-row form-row-3">
            {MATCH_MODES.map((m) => (
              <label key={m} class="pill-choice pill-choice-block">
                <input
                  type="radio"
                  name="match-mode"
                  value={m}
                  checked={options.match === m}
                  onChange={() => set('match')(m)}
                />
                <span>
                  <span class="choice-title">{f.match[m][0]}</span>
                  <span class="tool-note">{f.match[m][1]}</span>
                </span>
              </label>
            ))}
          </div>
          <div class="form-row form-row-2">
            <Check checked={options.ignoreCase} onChange={set('ignoreCase')}>
              {f.ignoreCase}
            </Check>
            <Check checked={options.ignoreEnd} onChange={set('ignoreEnd')}>
              {f.ignoreEnd}
            </Check>
            <Check checked={options.ignoreDescription} onChange={set('ignoreDescription')}>
              {f.ignoreDescription}
            </Check>
            <Check checked={options.dedupe} onChange={set('dedupe')}>
              {f.dedupe}
            </Check>
            <Check checked={options.includeModified} onChange={set('includeModified')}>
              {f.includeModified}
            </Check>
          </div>
        </fieldset>
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {comparison && c ? r.announce(c) : ''}
      </div>

      {comparison && c && (
        <>
          <div class="tool">
            <h2>{r.title}</h2>
            <ul class="stat-grid" role="list">
              {stat(c.toImport, r.toImport, r.toImportHelp, true)}
              {stat(c.matched, r.matched)}
              {stat(c.modified, r.modified)}
              {stat(c.onlyInDestination, r.onlyDestination)}
            </ul>
            <p class="tool-note">
              {f.source} : {c.source} {ui.loaded.events} · {f.destination} : {c.destination}{' '}
              {ui.loaded.events}
            </p>

            {c.toImport === 0 ? (
              <p class="tone-ok">{r.nothing}</p>
            ) : (
              <div class="row-actions">
                <Button variant="primary" class="btn-lg" onClick={downloadMissing}>
                  <Download size={20} aria-hidden="true" /> {r.download}
                </Button>
                <Button class="btn-lg" onClick={copyList}>
                  <Copy size={20} aria-hidden="true" /> {copied ? r.copied : r.copy}
                </Button>
              </div>
            )}
            {comparison.removedDuplicates > 0 && (
              <p class="icon-line">
                <CircleAlert size={18} class="tone-info" aria-hidden="true" />{' '}
                {r.removedDuplicates(comparison.removedDuplicates)}
              </p>
            )}
            {comparison.orphans > 0 && (
              <p class="icon-line tone-warn">
                <CircleAlert size={18} aria-hidden="true" /> {r.orphans(comparison.orphans)}
              </p>
            )}
            {(sourceReport?.encoding || destinationReport?.encoding) && (
              <p class="tone-warn">{ui.errors.read}</p>
            )}
          </div>

          <div class="stack">
            <EventList
              title={r.lists.toImport}
              items={comparison.toImport}
              columns={baseCols}
              ui={ui}
              open
            />
            <EventList
              title={r.lists.modified}
              items={comparison.modified}
              columns={[
                ...baseCols,
                {
                  key: 'changes',
                  label: r.cols.changes,
                  render: (m) => m.changes?.map((k) => fields[k] ?? k).join(', '),
                },
              ]}
              ui={ui}
              open={comparison.modified.length > 0}
            />
            <EventList
              title={r.lists.onlyDestination}
              items={comparison.onlyInDestination}
              columns={baseCols}
              ui={ui}
            />
            <EventList
              title={r.lists.matched}
              items={comparison.matched}
              columns={[
                ...baseCols,
                { key: 'how', label: r.cols.how, render: (m) => m.by && r.by[m.by] },
              ]}
              ui={ui}
            />
            <EventList
              title={r.lists.duplicatesSource}
              items={comparison.duplicatesSource}
              columns={groupCols}
              ui={ui}
              open={comparison.duplicatesSource.length > 0}
            />
            <EventList
              title={r.lists.duplicatesDestination}
              items={comparison.duplicatesDestination}
              columns={groupCols}
              ui={ui}
            />
          </div>
          <p class="tool-note">{ui.privacy}</p>
        </>
      )}
    </div>
  );
}
