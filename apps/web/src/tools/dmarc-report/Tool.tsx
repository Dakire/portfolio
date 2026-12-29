import { percent, type DmarcSource } from '@grichard/tools-core/mail/dmarc-report';
import { CircleCheck, CircleX, Download, Info, LoaderCircle } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import Button from '../ui/Button';
import { SelectField } from '../ui/Field';
import FileDrop from '../ui/FileDrop';
import Finding from '../ui/Finding';
import Rows from '../ui/Rows';
import ScrollRegion from '../ui/ScrollRegion';
import { downloadBlob } from '../ui/download';
import { useWorkerJob } from '../ui/useWorkerJob';
import { sampleReport } from './sample';
import { describeReportFinding, DMARC_REPORT } from './text';
import type { ReportReply, ReportRequest } from './worker';

const MAX_BYTES = 50 * 1024 * 1024;
/** Lignes affichées par tableau : l'export contient tout. */
const SHOWN = 50;
let lastId = 0;

function Table({
  caption,
  columns,
  children,
}: {
  caption: string;
  columns: string[];
  children: ComponentChildren;
}) {
  return (
    <ScrollRegion label={caption}>
      <table class="data-table">
        <caption class="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </ScrollRegion>
  );
}

/** Rapports DMARC (.zip, .gz, .xml) -> bilan lisible : tout se passe dans le navigateur. */
export default function DmarcReportTool({ lang }: { lang: Lang }) {
  const ui = DMARC_REPORT[lang].ui;
  const r = ui.result;
  const [job, setJob] = useState<ReportRequest | null>(null);
  const [tooBig, setTooBig] = useState(false);
  const [chosen, setChosen] = useState('');
  const [getFailed, setGetFailed] = useState(false);
  const { done, running, failed, call } = useWorkerJob<ReportRequest, ReportReply>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    job,
    { delayMs: 0, timeoutMs: 60_000, keepAlive: true },
  );
  const reply = done && done.job.id === job?.id ? done.result : null;
  const domain = reply?.domains.find((d) => d.domain === chosen) ?? reply?.domains[0];

  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const number = (n: number) => n.toLocaleString(locale);
  const rate = (part: number, total: number) =>
    `${percent(part, total).toLocaleString(locale)}${lang === 'fr' ? '\u00a0' : ''}%`;
  // Les périodes des rapports sont en temps universel
  const day = (ms: number) =>
    ms ? new Date(ms).toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'UTC' }) : '';
  const policyName = (p: string) => (r.policies as Record<string, string>)[p] ?? p;

  const take = (files: File[]) => {
    const big = files.reduce((n, f) => n + f.size, 0) > MAX_BYTES;
    setTooBig(big);
    setChosen('');
    setGetFailed(false);
    setJob(big ? null : { id: ++lastId, files });
  };
  const files = job?.files ?? [];
  const problem = reply && !reply.reports ? (reply.problems[0]?.code ?? 'empty') : null;
  const error = tooBig ? ui.problems.tooBig : problem ? ui.problems[problem] : undefined;

  const download = async () => {
    if (!job) return;
    setGetFailed(false);
    try {
      const { file } = await call({
        ...job,
        csv: { labels: ui.csv, delimiter: lang === 'fr' ? ';' : ',' },
      });
      if (file) downloadBlob(`${r.csvName}.csv`, file, 'text/csv');
    } catch {
      setGetFailed(true);
    }
  };

  const failing = domain?.sources.filter((s) => s.pass < s.count) ?? [];
  const passing =
    domain?.sources.filter((s) => s.pass === s.count).sort((a, b) => b.count - a.count) ?? [];
  const handled = (s: DmarcSource) =>
    [
      s.reject > 0 && r.handled.reject(number(s.reject)),
      s.quarantine > 0 && r.handled.quarantine(number(s.quarantine)),
      s.count > s.reject + s.quarantine &&
        r.handled.none(number(s.count - s.reject - s.quarantine)),
    ]
      .filter(Boolean)
      .join(', ');
  const sender = (s: DmarcSource) => (
    <>
      {s.sender && <span class="strong">{s.sender} </span>}
      {s.domains.length ? <span class="mono">{s.domains.slice(0, 3).join(', ')}</span> : r.nobody}
    </>
  );
  const more = (n: number) => n > SHOWN && <p class="tool-note">{r.more(SHOWN, n)}</p>;

  return (
    <div class="stack">
      <div class="tool">
        <FileDrop
          id="dmarc-report-file"
          label={ui.form.label}
          hint={ui.form.hint}
          drop={ui.form.drop}
          choose={ui.form.choose}
          change={ui.form.change}
          accept=".zip,.gz,.xml,application/zip,application/gzip,text/xml,application/xml"
          multiple
          file={
            files.length && !error
              ? {
                  name: files.length > 1 ? ui.form.files(files.length) : files[0]!.name,
                  size: files.reduce((n, f) => n + f.size, 0),
                }
              : null
          }
          error={error}
          onFiles={take}
        />
        <div class="row-actions">
          <Button onClick={() => take([sampleReport()])}>{ui.form.example}</Button>
        </div>
        {(failed || getFailed) && (
          <p class="tone-danger" role="alert">
            {ui.problems.failed}
          </p>
        )}
        {running && !reply && (
          <p class="status-line" role="status">
            <LoaderCircle size={18} class="spin" aria-hidden="true" /> {r.running}
          </p>
        )}
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {domain
          ? r.announce(domain.domain, number(domain.total), rate(domain.pass, domain.total))
          : ''}
      </div>

      {reply && domain && (
        <>
          <div class="tool">
            <h2>{r.title(domain.domain)}</h2>
            {reply.domains.length > 1 && (
              <SelectField
                id="dmarc-report-domain"
                label={r.domain}
                value={domain.domain}
                onChange={setChosen}
              >
                {reply.domains.map((d) => (
                  <option key={d.domain} value={d.domain}>
                    {`${d.domain} (${r.messages(d.total, number(d.total))})`}
                  </option>
                ))}
              </SelectField>
            )}
            <p class="verdict">
              {domain.pass === domain.total ? (
                <CircleCheck size={22} class="tone-ok" aria-hidden="true" />
              ) : (
                <CircleX size={22} class="tone-danger" aria-hidden="true" />
              )}
              <span>
                {frSpaces(
                  domain.total === 0
                    ? r.verdict.none
                    : domain.pass === domain.total
                      ? r.verdict.ok
                      : r.verdict.fail(
                          number(domain.total - domain.pass),
                          number(domain.total),
                          domain.total - domain.pass,
                        ),
                )}
              </span>
            </p>
            <ul class="stat-grid" role="list">
              {[
                [number(domain.total), r.stats.total],
                [rate(domain.pass, domain.total), r.stats.pass],
                [number(domain.total - domain.pass), r.stats.fail],
                [number(domain.quarantine + domain.reject), r.stats.blocked],
              ].map(([value, label]) => (
                <li key={label} class="stat-card">
                  <p class="stat-number">{value}</p>
                  <p class="stat-label">{label}</p>
                </li>
              ))}
            </ul>
            <Rows
              rows={[
                [
                  r.period,
                  domain.begin && day(domain.begin) !== day(domain.end)
                    ? r.range(day(domain.begin), day(domain.end))
                    : day(domain.end),
                ],
                [r.policy, `p=${domain.policy.p} (${policyName(domain.policy.p)})`],
                [
                  r.subPolicy,
                  domain.policy.sp && `sp=${domain.policy.sp} (${policyName(domain.policy.sp)})`,
                ],
                [r.dkimRate, rate(domain.dkim, domain.total)],
                [r.spfRate, rate(domain.spf, domain.total)],
              ]}
            />
            {(reply.problems.length > 0 || reply.duplicates > 0) && (
              <ul class="note-list" role="list">
                {reply.duplicates > 0 && (
                  <li>
                    <Info size={18} aria-hidden="true" />
                    <span>{r.duplicates(reply.duplicates)}</span>
                  </li>
                )}
                {reply.problems.slice(0, 5).map((p, i) => (
                  <li key={`${p.name}-${i}`}>
                    <Info size={18} aria-hidden="true" />
                    <span>
                      <span class="mono">{p.name}</span> {frSpaces(`: ${ui.problems[p.code]}`)}
                    </span>
                  </li>
                ))}
                {reply.problems.length > 5 && (
                  <li>
                    <Info size={18} aria-hidden="true" />
                    <span>{r.otherProblems(reply.problems.length - 5)}</span>
                  </li>
                )}
              </ul>
            )}
          </div>

          {domain.findings.length > 0 && (
            <div class="tool">
              <h2>{r.sections.advice}</h2>
              <ul class="findings" role="list">
                {domain.findings.map((f) => (
                  <Finding
                    key={f.code}
                    finding={f}
                    describe={(x) => describeReportFinding(lang, x)}
                    statusLabels={r.status}
                    fixLabel={r.fix}
                  />
                ))}
              </ul>
            </div>
          )}

          {failing.length > 0 && (
            <div class="tool">
              <h2>{r.sections.failing}</h2>
              <Table
                caption={r.sections.failing}
                columns={[r.cols.ip, r.cols.failed, r.cols.cause, r.cols.auth, r.cols.handled]}
              >
                {failing.slice(0, SHOWN).map((s) => (
                  <tr key={s.ip}>
                    <td class="mono nowrap">{s.ip}</td>
                    <td class="nowrap">{r.outOf(number(s.count - s.pass), number(s.count))}</td>
                    <td>{s.cause ? r.causes[s.cause] : ''}</td>
                    <td>{sender(s)}</td>
                    <td>{handled(s)}</td>
                  </tr>
                ))}
              </Table>
              {more(failing.length)}
            </div>
          )}

          {passing.length > 0 && (
            <div class="tool">
              <h2>{r.sections.passing}</h2>
              <Table
                caption={r.sections.passing}
                columns={[r.cols.ip, r.cols.messages, 'DKIM', 'SPF', r.cols.auth]}
              >
                {passing.slice(0, SHOWN).map((s) => (
                  <tr key={s.ip}>
                    <td class="mono nowrap">{s.ip}</td>
                    <td>{number(s.count)}</td>
                    <td>{rate(s.dkim, s.count)}</td>
                    <td>{rate(s.spf, s.count)}</td>
                    <td>{sender(s)}</td>
                  </tr>
                ))}
              </Table>
              {more(passing.length)}
            </div>
          )}

          <div class="tool">
            <h2>{r.sections.reporters}</h2>
            <Table
              caption={r.sections.reporters}
              columns={[r.cols.org, r.cols.reports, r.cols.messages, r.cols.rate]}
            >
              {domain.reporters.slice(0, SHOWN).map((o) => (
                <tr key={o.org}>
                  <td>{o.org}</td>
                  <td>{number(o.reports)}</td>
                  <td>{number(o.count)}</td>
                  <td>{rate(o.pass, o.count)}</td>
                </tr>
              ))}
            </Table>
            {more(domain.reporters.length)}
            <div class="row-actions">
              <Button onClick={() => void download()}>
                <Download size={18} aria-hidden="true" /> {r.csv}
              </Button>
            </div>
            <p class="tool-note">{ui.privacy}</p>
          </div>
        </>
      )}
    </div>
  );
}
