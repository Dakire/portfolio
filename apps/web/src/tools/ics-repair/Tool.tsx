import { baseName } from '@grichard/tools-core/ics/build';
import { CircleCheck, Download, LoaderCircle } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { NO_FILE, pickFile, slotProps } from '../ics-shared/pick';
import Button from '../ui/Button';
import FileDrop from '../ui/FileDrop';
import { SEVERITY } from '../ui/Finding';
import { downloadBlob, formatBytes } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { ICS_REPAIR } from './text';
import type { RepairReply, RepairRequest } from './worker';

/** Contrôle et réparation d'un fichier .ics refusé à l'import, dans le navigateur. */
export default function IcsRepair({ lang, splitPath }: { lang: Lang; splitPath: string }) {
  const ui = ICS_REPAIR[lang].ui;
  const [slot, setSlot] = useState(NO_FILE);
  const [getFailed, setGetFailed] = useState(false);
  const { picked } = slot;
  const colon = lang === 'fr' ? ' : ' : ': ';
  const job = useMemo((): RepairRequest | null => picked && { picked }, [picked]);
  const { done, running, failed, call } = useWorkerJob<RepairRequest, RepairReply>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    { timeoutMs: 60_000, keepAlive: true },
  );
  const current = done && done.job.picked.id === picked?.id ? done : null;
  const result = current?.result.result ?? null;
  const total = result ? result.events + result.others : 0;

  const download = async () => {
    if (!current || !picked) return;
    setGetFailed(false);
    try {
      const { file } = await call({ ...current.job, get: true });
      if (file)
        downloadBlob(
          `${baseName(picked.file.name)}-${ui.result.suffix}.ics`,
          file,
          'text/calendar;charset=utf-8',
        );
    } catch {
      setGetFailed(true);
    }
  };
  const verdict = !result
    ? ''
    : result.valid
      ? ui.result.valid
      : total === 0
        ? ui.result.nothing
        : result.findings.some((f) => !f.fixed)
          ? ui.result.partly
          : ui.result.repaired;

  return (
    <div class="stack">
      <div class="tool">
        <FileDrop
          id="ics-repair-file"
          label={ui.form.label}
          hint={ui.form.hint}
          drop={ui.form.drop}
          choose={ui.form.choose}
          change={ui.form.change}
          accept=".ics,.ical,.ifb,text/calendar"
          {...slotProps(slot, current?.result.error, ui.errors)}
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
      </div>

      {result && (
        <div class="tool">
          <div class="row-actions row-between">
            <div>
              <h2>{ui.result.title}</h2>
              <p role="status" class="status-line">
                {result.valid && <CircleCheck size={20} class="tone-ok" aria-hidden="true" />}
                <span>{frSpaces(verdict)}</span>
              </p>
            </div>
            {total > 0 && result.findings.some((f) => f.fixed) && (
              <Button variant="primary" onClick={() => void download()}>
                <Download size={18} aria-hidden="true" /> {ui.result.download} (
                {formatBytes(result.bytes, ui.result.kb)})
              </Button>
            )}
          </div>
          <p>{ui.result.total(result.events)}</p>
          {result.findings.length > 0 && (
            <ul class="findings" role="list">
              {result.findings.map((f) => {
                const { icon: Icon, tone } = SEVERITY[f.severity];
                const [title, detail] = ui.findings[f.code];
                return (
                  <li key={f.code} class="finding">
                    <Icon size={20} class={`finding-icon ${tone}`} aria-hidden="true" />
                    <div>
                      <p class="finding-title">
                        <span class={`finding-status ${tone}`}>
                          {frSpaces(`${ui.severity[f.severity]}${colon}`)}
                        </span>
                        {frSpaces(title)}
                        {f.count > 1 && ` (${f.count})`}
                      </p>
                      <p>{frSpaces(detail)}</p>
                      {f.examples.length > 0 && (
                        <p class="tool-note breakall">
                          {frSpaces(`${ui.result.examples}${colon}${f.examples.join(', ')}`)}
                          {f.count > f.examples.length && f.examples.length === 5 && '…'}
                        </p>
                      )}
                      <p>
                        <strong>{f.fixed ? ui.result.fixed : ui.result.notFixed}</strong>
                        {f.code === 'tooBig' && (
                          <>
                            {' '}
                            <a href={splitPath}>{ui.result.split}</a>
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p class="tool-note">{ui.privacy}</p>
        </div>
      )}
    </div>
  );
}
