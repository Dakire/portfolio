import { baseName } from '@grichard/tools-core/ics/build';
import { formatEventDate, type IcsDate } from '@grichard/tools-core/ics/dates';
import { SPLIT_MODES, type SplitMode } from '@grichard/tools-core/ics/split';
import { Download, FileArchive, LoaderCircle } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { NO_FILE, pickFile, slotProps } from '../ics-shared/pick';
import Button from '../ui/Button';
import Field from '../ui/Field';
import FileDrop from '../ui/FileDrop';
import ScrollRegion from '../ui/ScrollRegion';
import { downloadBlob, formatBytes } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { ICS_SPLIT } from './text';
import type { SplitRequest, SplitResult } from './worker';

/** Jour entier à afficher : seule `ms` compte pour le format « date ». */
const dayOf = (ms: number): IcsDate => ({
  kind: 'date',
  y: 0,
  mo: 0,
  d: 0,
  h: 0,
  mi: 0,
  s: 0,
  tzid: null,
  ms,
});

/** Découpeur de fichier ICS : tout se passe dans le navigateur ; aucun octet n'est envoyé. */
export default function IcsSplit({ lang }: { lang: Lang | 'de' }) {
  const ui = ICS_SPLIT[lang].ui;
  const locale = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE' }[lang];
  const errors: Record<string, string> = ui.errors;
  const [slot, setSlot] = useState(NO_FILE);
  const [mode, setMode] = useState<SplitMode>('count');
  const [count, setCount] = useState('100');
  const [sizeKb, setSizeKb] = useState('1000');
  const { picked } = slot;
  const job = useMemo(
    (): SplitRequest | null =>
      picked && {
        picked,
        mode,
        count: Number(count) || 1,
        maxBytes: Math.max(10, Number(sizeKb) || 1000) * 1024,
      },
    [picked, mode, count, sizeKb],
  );
  // La saisie d'un nombre est temporisée ; un fichier ou un mode choisi est traité aussitôt
  const { done, running, failed, call } = useWorkerJob<SplitRequest, SplitResult>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    {
      delayMs: 300,
      sameText: (a, b) => a.count === b.count && a.maxBytes === b.maxBytes,
      timeoutMs: 60_000,
      keepAlive: true,
    },
  );
  const [getFailed, setGetFailed] = useState(false);

  // Pendant un nouveau calcul, le résultat précédent reste affiché, sauf s'il vient d'un autre fichier
  const current = done && done.job.picked.id === picked?.id ? done : null;
  const { summary = null, split = null, encoding = false } = current?.result ?? {};
  const warnings = ui.warnings as Record<
    string,
    string | ((value: string | number | undefined) => string)
  >;

  // Le fichier demandé est celui de la liste affichée, même si un réglage vient de changer
  const download = async (get: number | 'zip', name: string, type: string) => {
    if (!current) return;
    setGetFailed(false);
    try {
      const { file } = await call({ ...current.job, get });
      if (file) downloadBlob(name, file, type);
    } catch {
      setGetFailed(true);
    }
  };

  return (
    <div class="stack">
      <div class="tool">
        <FileDrop
          id="ics-file"
          label={ui.h1}
          hint={ui.form.hint}
          drop={ui.form.drop}
          choose={ui.form.choose}
          change={ui.form.change}
          accept=".ics,.ical,.ifb,text/calendar"
          {...slotProps(slot, current?.result.error, errors)}
          onFile={(file) => setSlot(pickFile(file))}
        />

        {(failed || getFailed) && (
          <p class="tone-danger" role="alert">
            {ui.errors.failed}
          </p>
        )}
        {running && !current && (
          <p class="status-line" role="status">
            <LoaderCircle size={18} class="spin" aria-hidden="true" /> {ui.result.running}
          </p>
        )}

        {summary && (
          <ul class="stat-list" role="list">
            <li>
              <strong>{summary.events}</strong> {ui.loaded.events}
            </li>
            <li>
              <strong>{summary.series}</strong> {ui.loaded.series}
            </li>
            <li>
              <strong>{summary.timezones}</strong> {ui.loaded.timezones}
            </li>
            <li>
              <strong>{summary.calendars}</strong> {ui.loaded.calendars}
            </li>
            {summary.first != null && summary.last != null && (
              <li>
                {ui.loaded.period} :{' '}
                <strong>
                  {formatEventDate(dayOf(summary.first), locale)} →{' '}
                  {formatEventDate(dayOf(summary.last), locale)}
                </strong>
              </li>
            )}
          </ul>
        )}

        {summary && (
          <fieldset class="stack">
            <legend>{ui.form.mode}</legend>
            <div class="form-row form-row-2">
              {SPLIT_MODES.map((m) => (
                <label key={m} class="pill-choice pill-choice-block">
                  <input
                    type="radio"
                    name="split-mode"
                    value={m}
                    checked={mode === m}
                    onChange={() => setMode(m)}
                  />
                  <span>
                    <span class="choice-title">{ui.form.modes[m][0]}</span>
                    <span class="tool-note">{ui.form.modes[m][1]}</span>
                  </span>
                </label>
              ))}
            </div>
            {mode === 'count' && (
              <div class="field-medium">
                <Field
                  id="split-count"
                  label={ui.form.count}
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={count}
                  onInput={(e) => setCount(e.currentTarget.value)}
                />
              </div>
            )}
            {mode === 'size' && (
              <div class="field-medium">
                <Field
                  id="split-size"
                  label={ui.form.size}
                  type="number"
                  min="10"
                  inputMode="numeric"
                  value={sizeKb}
                  onInput={(e) => setSizeKb(e.currentTarget.value)}
                />
              </div>
            )}
          </fieldset>
        )}
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {split ? ui.result.announce(split.files) : ''}
      </div>

      {split && (
        <div class="tool">
          <div class="row-actions row-between">
            <div>
              <h2>{ui.result.title}</h2>
              <p>{ui.result.total(split.events, split.files)}</p>
              {split.events === summary?.events && (
                <p class="tool-note tone-ok">{ui.result.check}</p>
              )}
            </div>
            {split.files > 1 && (
              <Button
                onClick={() =>
                  void download(
                    'zip',
                    `${baseName(current?.job.picked.file.name ?? '')}-decoupe.zip`,
                    'application/zip',
                  )
                }
              >
                <FileArchive size={18} aria-hidden="true" /> {ui.result.downloadAll}
              </Button>
            )}
          </div>

          {encoding && <p class="tone-warn">{ui.warnings.encoding}</p>}
          {summary && summary.issues > 0 && <p>{ui.warnings.issues(summary.issues)}</p>}
          {split.warnings.map((w) => {
            const entry = warnings[w.code];
            return (
              <p key={`${w.code}${w.value}`} class="tone-warn">
                {typeof entry === 'function' ? entry(w.value) : entry}
              </p>
            );
          })}

          {split.rows.length > 0 && (
            <ScrollRegion label={ui.result.title}>
              <table class="data-table">
                <caption class="visually-hidden">{ui.result.title}</caption>
                <thead>
                  <tr>
                    <th scope="col">{ui.result.file}</th>
                    <th scope="col">{ui.result.eventsCol}</th>
                    <th scope="col">{ui.result.size}</th>
                    <th scope="col">
                      <span class="visually-hidden">{ui.result.download}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {split.rows.map((f, i) => (
                    <tr key={f.name}>
                      <td class="mono">{f.name}</td>
                      <td>{f.events}</td>
                      <td class="nowrap">{formatBytes(f.bytes, ui.result.kb)}</td>
                      <td class="shrink">
                        <Button
                          variant="ghost"
                          icon
                          onClick={() => void download(i, f.name, 'text/calendar;charset=utf-8')}
                          aria-label={`${ui.result.download} : ${f.name}`}
                        >
                          <Download size={18} aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollRegion>
          )}
          {split.files > split.rows.length && (
            <p class="tool-note">
              … {split.files - split.rows.length} / {split.files}
            </p>
          )}
          <p class="tool-note">{ui.privacy}</p>
        </div>
      )}
    </div>
  );
}
