import { baseName } from '@grichard/tools-core/ics/build';
import {
  TABLE_FIELDS,
  type DateOrder,
  type Mapping,
  type TableField,
} from '@grichard/tools-core/ics/from-table';
import { Download, Eraser, FileText, Info } from 'lucide-preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import ZoneField, { useZone } from '../ics-shared/ZoneField';
import Button from '../ui/Button';
import Field, { SelectField } from '../ui/Field';
import ScrollRegion from '../ui/ScrollRegion';
import TextSource, { EMPTY_SOURCE, type Source } from '../ui/TextSource';
import { downloadBlob, formatBytes } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { CSV_ICS } from './text';
import type { CsvIcsReply, CsvIcsRequest } from './worker';

/** Tableau (CSV ou cellules collées depuis Excel) -> calendrier .ics, dans le navigateur. */
export default function CsvIcsTool({ lang }: { lang: Lang }) {
  const ui = CSV_ICS[lang].ui;
  const f = ui.form;
  const r = ui.result;
  const [source, setSourceOnly] = useState<Source>(EMPTY_SOURCE);
  const [mapping, setMapping] = useState<Mapping | null>(null); // null : colonnes reconnues à leur titre
  const [order, setOrder] = useState<DateOrder | 'auto'>('auto');
  const [zone, setZone] = useZone();
  const [name, setName] = useState('');
  const [getFailed, setGetFailed] = useState(false);
  const areaRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const setSource = (next: Source) => {
    setSourceOnly(next);
    setMapping(null);
  };

  const job = useMemo(
    (): CsvIcsRequest | null =>
      source.text.trim() && zone
        ? {
            text: source.text,
            options: {
              zone,
              mapping,
              name,
              order: order === 'auto' ? null : order,
              fallbackOrder: lang === 'fr' ? 'dmy' : 'mdy',
              untitled: f.untitled,
            },
          }
        : null,
    [source.text, zone, mapping, name, order, lang, f],
  );
  const { done, failed, call } = useWorkerJob<CsvIcsRequest, CsvIcsReply>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    {
      sameText: (a, b) => a.text === b.text && a.options.name === b.options.name,
      keepAlive: true,
    },
  );
  const result = job ? (done?.result.result ?? null) : null;
  const ok = result?.ok ? result : null;
  // Le choix du visiteur passe avant le dernier résultat, qui peut dater d'avant ce choix
  const columns = mapping ?? result?.mapping ?? {};
  const problem =
    result && !result.ok && result.error !== 'noStart'
      ? result.error === 'unclosedQuote'
        ? ui.errors.unclosedQuote(result.line ?? 0)
        : ui.errors.empty
      : undefined;

  const download = async () => {
    if (!done) return;
    setGetFailed(false);
    try {
      const { file } = await call({ ...done.job, get: true });
      const title = name.trim() || source.file?.name.replace(/\.[^.]*$/, '') || r.fileName;
      if (file) downloadBlob(`${baseName(`${title}.x`)}.ics`, file, 'text/calendar;charset=utf-8');
    } catch {
      setGetFailed(true);
    }
  };
  const notes = ok
    ? [
        !ok.orderSure && order === 'auto' && ui.notes.order[ok.order],
        ok.withoutEnd > 0 && ui.notes.withoutEnd(ok.withoutEnd),
      ].filter((n) => typeof n === 'string')
    : [];

  return (
    <div class="stack">
      <div class="tool">
        <TextSource
          lang={lang}
          id="csv-ics-input"
          fileId="csv-ics-file"
          label={f.input}
          placeholder={f.placeholder}
          openLabel={f.open}
          errors={ui.errors}
          error={frSpaces(failed || getFailed ? ui.errors.failed : problem) || undefined}
          rows={8}
          accept=".csv,.tsv,.txt,text/csv,text/plain"
          value={source}
          onChange={setSource}
          fieldRef={areaRef}
        />
        <div class="row-actions">
          {source.text ? (
            <Button
              variant="ghost"
              onClick={() => {
                setSource(EMPTY_SOURCE);
                areaRef.current?.focus();
              }}
            >
              <Eraser size={18} aria-hidden="true" /> {f.clear}
            </Button>
          ) : (
            <Button
              variant="ghost"
              onClick={() => setSource({ ...EMPTY_SOURCE, text: f.sampleText })}
            >
              <FileText size={18} aria-hidden="true" /> {f.sample}
            </Button>
          )}
        </div>
        <div class="form-row form-row-3">
          <ZoneField id="csv-ics-zone" label={f.zone} value={zone} onChange={setZone} />
          <SelectField
            id="csv-ics-order"
            label={f.order}
            value={order}
            onChange={(v) => setOrder(v as DateOrder | 'auto')}
          >
            {(['auto', 'dmy', 'mdy'] as const).map((o) => (
              <option key={o} value={o}>
                {f.orders[o]}
              </option>
            ))}
          </SelectField>
          <Field
            id="csv-ics-name"
            label={f.name}
            value={name}
            maxLength={100}
            autocomplete="off"
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </div>

        {result && result.headers.length > 0 && !problem && (
          <fieldset class="stack">
            <legend>{f.columns}</legend>
            {!result.ok && (
              <p class="tone-danger" role="alert">
                {ui.errors.noStart}
              </p>
            )}
            <div class="form-row form-row-3">
              {TABLE_FIELDS.map((field: TableField) => (
                <SelectField
                  key={field}
                  id={`csv-ics-col-${field}`}
                  label={f.fields[field]}
                  value={String(columns[field] ?? '')}
                  onChange={(v) => {
                    const { [field]: _, ...others } = columns;
                    setMapping(v === '' ? others : { ...others, [field]: Number(v) });
                  }}
                >
                  <option value="">{f.none}</option>
                  {result.headers.map((h, i) => (
                    <option key={i} value={String(i)}>
                      {h || `${f.column} ${i + 1}`}
                    </option>
                  ))}
                </SelectField>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {ok ? r.total(ok.events) : ''}
      </div>

      {ok && (
        <div class="tool">
          <div class="row-actions row-between">
            <div>
              <h2>{r.title}</h2>
              <p>{r.total(ok.events)}</p>
            </div>
            {ok.events > 0 && (
              <Button variant="primary" onClick={() => void download()}>
                <Download size={18} aria-hidden="true" /> {r.download} (
                {formatBytes(ok.bytes, r.kb)})
              </Button>
            )}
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
          {ok.errorCount > 0 && (
            <div class="stack">
              <h3>{r.skipped(ok.errorCount)}</h3>
              <ul>
                {ok.errors.map((e) => (
                  <li key={e.line}>
                    {frSpaces(
                      `${r.line(e.line)}${lang === 'fr' ? ' : ' : ': '}${ui.rowErrors[e.code]}`,
                    )}
                    {e.value && (
                      <>
                        {' '}
                        <code>{e.value.slice(0, 60)}</code>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {ok.errorCount > ok.errors.length && (
                <p class="tool-note">{r.moreErrors(ok.errorCount - ok.errors.length)}</p>
              )}
            </div>
          )}
          {ok.preview.length > 0 && (
            <>
              <h3>{r.preview}</h3>
              <ScrollRegion label={r.preview}>
                <table class="data-table">
                  <caption class="visually-hidden">{r.preview}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{f.fields.title}</th>
                      <th scope="col">{r.start}</th>
                      <th scope="col">{r.end}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ok.preview.map((e, i) => (
                      <tr key={i}>
                        <td>{e.title}</td>
                        <td class="nowrap">{e.start}</td>
                        <td class="nowrap">{e.end}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollRegion>
            </>
          )}
          <p class="tool-note">{ui.privacy}</p>
        </div>
      )}
    </div>
  );
}
