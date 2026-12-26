import type { Delimiter } from '@grichard/tools-core/csv';
import { baseName } from '@grichard/tools-core/ics/build';
import { Download, Info, LoaderCircle } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { NO_FILE, pickFile, slotProps } from '../ics-shared/pick';
import ZoneField, { useZone } from '../ics-shared/ZoneField';
import Button from '../ui/Button';
import { SelectField } from '../ui/Field';
import FileDrop from '../ui/FileDrop';
import ScrollRegion from '../ui/ScrollRegion';
import { downloadBlob } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { ICS_TABLE } from './text';
import type { TableReply, TableRequest } from './worker';

const SHOWN = ['title', 'startDate', 'startTime', 'endDate', 'endTime', 'location'] as const;
const TYPES = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
};

/** Calendrier .ics -> classeur Excel ou CSV : tout se passe dans le navigateur. */
export default function IcsTableTool({ lang }: { lang: Lang }) {
  const ui = ICS_TABLE[lang].ui;
  const [slot, setSlot] = useState(NO_FILE);
  const [zone, setZone] = useZone();
  // Un Excel en français attend « ; » entre les colonnes
  const [delimiter, setDelimiter] = useState<Delimiter>(lang === 'fr' ? ';' : ',');
  const [getFailed, setGetFailed] = useState(false);
  const { picked } = slot;
  const job = useMemo(
    (): TableRequest | null => (picked && zone ? { picked, zone, labels: ui.labels } : null),
    [picked, zone, ui],
  );
  const { done, running, failed, call } = useWorkerJob<TableRequest, TableReply>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    { timeoutMs: 60_000, keepAlive: true },
  );
  const current = done && done.job.picked.id === picked?.id ? done : null;
  const table = current?.result.table ?? null;
  const columns = SHOWN.filter((c) => table?.columns.includes(c));

  const download = async (format: 'xlsx' | 'csv') => {
    if (!current || !picked) return;
    setGetFailed(false);
    try {
      const get = format === 'xlsx' ? { format, sheet: ui.result.sheet } : { format, delimiter };
      const { file } = await call({ ...current.job, get });
      if (file) downloadBlob(`${baseName(picked.file.name)}.${format}`, file, TYPES[format]);
    } catch {
      setGetFailed(true);
    }
  };
  const notes = table
    ? [
        table.recurring > 0 && ui.notes.recurring(table.recurring),
        table.undated > 0 && ui.notes.undated(table.undated),
        table.unknownZones.length > 0 && ui.notes.zones(table.unknownZones.join(', ')),
        current?.result.encoding && ui.notes.encoding,
      ].filter((n) => typeof n === 'string')
    : [];

  return (
    <div class="stack">
      <div class="tool">
        <FileDrop
          id="ics-table-file"
          label={ui.form.label}
          hint={ui.form.hint}
          drop={ui.form.drop}
          choose={ui.form.choose}
          change={ui.form.change}
          accept=".ics,.ical,.ifb,text/calendar"
          {...slotProps(slot, current?.result.error, ui.errors)}
          onFile={(file) => setSlot(pickFile(file))}
        />
        <div class="form-row form-row-2">
          <ZoneField id="ics-table-zone" label={ui.form.zone} value={zone} onChange={setZone} />
          <SelectField
            id="ics-table-delimiter"
            label={ui.form.delimiter}
            value={delimiter}
            onChange={(v) => setDelimiter(v as Delimiter)}
          >
            {Object.entries(ui.form.delimiters).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>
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

      <div role="status" aria-live="polite" class="visually-hidden">
        {table ? ui.result.total(table.count) : ''}
      </div>

      {table && (
        <div class="tool">
          <h2>{ui.result.title}</h2>
          <p>{ui.result.total(table.count)}</p>
          {table.count > 0 && (
            <>
              <div class="row-actions">
                <Button variant="primary" onClick={() => void download('xlsx')}>
                  <Download size={18} aria-hidden="true" /> {ui.result.xlsx}
                </Button>
                <Button onClick={() => void download('csv')}>
                  <Download size={18} aria-hidden="true" /> {ui.result.csv}
                </Button>
              </div>
              {notes.length > 0 && (
                <ul class="note-list" role="list">
                  {notes.map((n) => (
                    <li key={n}>
                      <Info size={18} aria-hidden="true" /> <span>{frSpaces(n)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <h3>{ui.result.preview}</h3>
              <ScrollRegion label={ui.result.preview}>
                <table class="data-table">
                  <caption class="visually-hidden">{ui.result.preview}</caption>
                  <thead>
                    <tr>
                      {columns.map((c) => (
                        <th key={c} scope="col">
                          {ui.labels.columns[c]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.preview.map((row, i) => (
                      <tr key={i}>
                        {row.map((cell, k) => (
                          <td key={k} class={/^\d{4}-\d\d-\d\d$/.test(cell) ? 'nowrap' : undefined}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollRegion>
              {table.count > table.preview.length && (
                <p class="tool-note">{ui.result.more(table.preview.length, table.count)}</p>
              )}
            </>
          )}
          <p class="tool-note">{ui.privacy}</p>
        </div>
      )}
    </div>
  );
}
