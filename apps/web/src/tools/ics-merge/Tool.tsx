import { baseName } from '@grichard/tools-core/ics/build';
import { Download, LoaderCircle, X } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { pickFile, type Picked } from '../ics-shared/pick';
import Button from '../ui/Button';
import { Check } from '../ui/Choice';
import Field from '../ui/Field';
import FileDrop from '../ui/FileDrop';
import ScrollRegion from '../ui/ScrollRegion';
import { downloadBlob, formatBytes } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { ICS_MERGE } from './text';
import type { MergeReply, MergeRequest } from './worker';

const MAX_FILES = 50;
const MAX_TOTAL = 50 * 1024 * 1024;

/** Fusion de fichiers ICS : tout se passe dans le navigateur ; aucun octet n'est envoyé. */
export default function IcsMerge({ lang, splitPath }: { lang: Lang; splitPath: string }) {
  const ui = ICS_MERGE[lang].ui;
  const errors: Record<string, string> = ui.errors;
  const [picked, setPicked] = useState<Picked[]>([]);
  const [refused, setRefused] = useState<'tooBig' | 'tooMany' | null>(null);
  const [dedupe, setDedupe] = useState(true);
  const [name, setName] = useState('');
  const [getFailed, setGetFailed] = useState(false);

  const job = useMemo(
    (): MergeRequest | null => (picked.length ? { picked, dedupe, name } : null),
    [picked, dedupe, name],
  );
  // Seule la frappe du nom est temporisée
  const { done, running, failed, call } = useWorkerJob<MergeRequest, MergeReply>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    {
      delayMs: 300,
      sameText: (a, b) => a.name === b.name,
      timeoutMs: 60_000,
      keepAlive: true,
    },
  );
  // Un bilan calculé pour une autre liste de fichiers n'est pas montré
  const current = done && done.job.picked === picked ? done : null;
  const merged = current?.result.merged ?? null;
  const states = new Map(done?.result.files.map((f) => [f.id, f]));
  const rejected = current?.result.files.filter((f) => f.error).length ?? 0;

  const add = (files: File[]) => {
    const next = [...picked, ...files.flatMap((file) => pickFile(file).picked ?? [])];
    const size = next.reduce((sum, p) => sum + p.file.size, 0);
    const tooBig = size > MAX_TOTAL || next.length < picked.length + files.length;
    setRefused(tooBig ? 'tooBig' : next.length > MAX_FILES ? 'tooMany' : null);
    if (!tooBig && next.length <= MAX_FILES) setPicked(next);
  };
  const remove = (id: number) => {
    setRefused(null);
    setPicked(picked.filter((p) => p.id !== id));
    // Le bouton activé disparaît : le focus revient au choix de fichiers
    document.getElementById('ics-merge-files')?.focus();
  };
  const download = async () => {
    if (!current) return;
    setGetFailed(false);
    try {
      const { file } = await call({ ...current.job, get: true });
      const fallback = ui.result.fileName;
      const title = current.job.name.trim();
      if (file)
        downloadBlob(
          `${title ? baseName(`${title}.ics`) : fallback}.ics`,
          file,
          'text/calendar;charset=utf-8',
        );
    } catch {
      setGetFailed(true);
    }
  };

  return (
    <div class="stack">
      <div class="tool">
        <FileDrop
          id="ics-merge-files"
          label={ui.form.label}
          hint={ui.form.hint}
          drop={ui.form.drop}
          choose={picked.length ? ui.form.add : ui.form.choose}
          change={ui.form.add}
          accept=".ics,.ical,.ifb,text/calendar"
          file={null}
          error={refused ? errors[refused] : undefined}
          multiple
          onFiles={add}
        />

        {picked.length > 0 && (
          <ScrollRegion label={ui.list.title}>
            <table class="data-table">
              <caption class="visually-hidden">{ui.list.title}</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span class="visually-hidden">{ui.list.remove}</span>
                  </th>
                  <th scope="col">{ui.list.file}</th>
                  <th scope="col">{ui.list.events}</th>
                  <th scope="col">{ui.list.size}</th>
                </tr>
              </thead>
              <tbody>
                {picked.map(({ id, file }) => {
                  const state = states.get(id);
                  return (
                    <tr key={id}>
                      <td class="shrink">
                        <Button
                          variant="ghost"
                          icon
                          onClick={() => remove(id)}
                          aria-label={`${ui.list.remove} ${file.name}`}
                        >
                          <X size={18} aria-hidden="true" />
                        </Button>
                      </td>
                      <td>
                        {file.name}
                        {state?.error && <p class="tone-danger">{errors[state.error]}</p>}
                        {state?.encoding && <p class="tone-warn">{ui.warnings.encoding}</p>}
                      </td>
                      <td>{state && !state.error ? state.events : '–'}</td>
                      <td class="nowrap">{formatBytes(file.size, ui.list.kb)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollRegion>
        )}

        {picked.length > 0 && (
          <>
            <div class="field-medium">
              <Field
                id="ics-merge-name"
                label={ui.form.name}
                hint={ui.form.nameHint}
                value={name}
                maxLength={100}
                autocomplete="off"
                onInput={(e) => setName(e.currentTarget.value)}
              />
            </div>
            <Check checked={dedupe} onChange={setDedupe}>
              {ui.form.dedupe}
            </Check>
          </>
        )}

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
        {current && !merged && <p role="status">{ui.result.needTwo}</p>}
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {merged ? ui.result.total(merged.events, picked.length - rejected) : ''}
      </div>

      {merged && (
        <div class="tool">
          <div class="row-actions row-between">
            <div>
              <h2>{ui.result.title}</h2>
              <p>{ui.result.total(merged.events, picked.length - rejected)}</p>
            </div>
            <Button variant="primary" onClick={() => void download()}>
              <Download size={18} aria-hidden="true" /> {ui.result.download} (
              {formatBytes(merged.bytes, ui.list.kb)})
            </Button>
          </div>
          {rejected > 0 && <p class="tone-warn">{ui.warnings.rejected(rejected)}</p>}
          {merged.others > 0 && <p>{ui.result.others(merged.others)}</p>}
          {merged.duplicates > 0 && <p>{ui.result.duplicates(merged.duplicates)}</p>}
          {merged.outdated > 0 && <p>{ui.result.outdated(merged.outdated)}</p>}
          {merged.renamedZones.length > 0 && (
            <p>{ui.result.zones(merged.renamedZones.join(', '))}</p>
          )}
          {merged.bytes > 1_000_000 && (
            <p>
              {ui.result.large} <a href={splitPath}>{ui.result.split}</a>
            </p>
          )}
          <p class="tool-note">{ui.privacy}</p>
        </div>
      )}
    </div>
  );
}
