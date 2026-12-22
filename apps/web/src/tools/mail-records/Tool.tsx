import { normalizeDomain } from '@grichard/tools-core/dns/domain';
import type { Finding as FindingData, Severity } from '@grichard/tools-core/dns/findings';
import {
  buildDmarc,
  buildSpf,
  hostLabels,
  NO_MAIL_SPF,
  parseReportAddresses,
  parseSenders,
  reviewMailRecords,
  SENDERS,
  toMechanism,
  txtChunks,
  type MailReview,
  type Policy,
} from '@grichard/tools-core/dns/mail-records';
import { createResolver, DnsUnavailableError } from '@grichard/tools-core/dns/resolver';
import { Search } from 'lucide-preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { describeFinding, DNS_TOOL, fill } from '../dns/text';
import Button from '../ui/Button';
import { Check, Radio } from '../ui/Choice';
import Collapsible from '../ui/Collapsible';
import CopyButton from '../ui/CopyButton';
import Field from '../ui/Field';
import Finding from '../ui/Finding';
import Rows from '../ui/Rows';
import { MAIL_RECORDS } from './text';

const POLICIES: Policy[] = ['none', 'quarantine', 'reject'];
const ORDER: Severity[] = ['error', 'warn', 'info', 'ok'];

interface Form {
  domain: string;
  noMail: boolean;
  senders: string[];
  web: boolean;
  others: string;
  all: string;
  policy: string;
  reports: string;
  subdomains: string;
  test: boolean;
  strict: boolean;
}
const INITIAL: Form = {
  domain: '',
  noMail: false,
  senders: [],
  web: false,
  others: '',
  all: '~all',
  policy: 'none',
  reports: '',
  subdomains: 'same',
  test: false,
  strict: false,
};

/** Lit le formulaire tel qu'il est affiché : reprend ce qui a été saisi avant le chargement du script. */
function readForm(form: HTMLFormElement): Form {
  const data = new FormData(form);
  const text = (name: string, fallback = '') => String(data.get(name) ?? fallback);
  return {
    domain: text('mr-domain'),
    noMail: data.has('mr-nomail'),
    senders: data.getAll('mr-sender').map(String),
    web: data.has('mr-web'),
    others: text('mr-others'),
    all: text('mr-all', INITIAL.all),
    policy: text('mr-policy', INITIAL.policy),
    reports: text('mr-reports'),
    subdomains: text('mr-subdomains', INITIAL.subdomains),
    test: data.has('mr-test'),
    strict: data.has('mr-strict'),
  };
}

type FieldName = 'domain' | 'others' | 'reports';
type Status = 'idle' | 'running' | 'done' | 'unavailable' | 'failed';

/** Générateur SPF et DMARC : les enregistrements s'écrivent en direct ; le DNS n'est interrogé que sur demande. */
export default function MailRecords({ lang, dnsPath }: { lang: Lang; dnsPath: string }) {
  const ui = MAIL_RECORDS[lang].ui;
  const f = ui.form;
  const r = ui.result;
  const [form, setForm] = useState<Form>(INITIAL);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [review, setReview] = useState<MailReview | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (formRef.current) setForm(readForm(formRef.current));
    return () => abortRef.current?.abort();
  }, []);

  const { noMail } = form;
  const parsedDomain = useMemo(() => normalizeDomain(form.domain), [form.domain]);
  const domain = 'domain' in parsedDomain ? parsedDomain.domain : '';
  const others = useMemo(() => parseSenders(form.others), [form.others]);
  const reports = useMemo(() => parseReportAddresses(form.reports), [form.reports]);

  const spf = noMail
    ? NO_MAIL_SPF
    : buildSpf(
        [
          ...SENDERS.filter((s) => form.senders.includes(s.id)).map((s) => `include:${s.include}`),
          ...(form.web ? ['a'] : []),
          ...others.terms,
        ],
        form.all === '-all' ? '-all' : '~all',
      );
  const policy = noMail ? 'reject' : (form.policy as Policy);
  const dmarc = buildDmarc({
    policy,
    subdomains: form.subdomains === 'same' ? undefined : (form.subdomains as Policy),
    reports: reports.addresses,
    test: form.test && !noMail,
    strict: form.strict,
  });
  const hosts = hostLabels(domain);

  // Une saisie refusée n'est jamais retirée en silence de l'enregistrement : il ne s'affiche qu'une fois corrigée
  const spfReady = spf !== null && (noMail || others.invalid.length === 0);
  const dmarcReady = reports.invalid.length === 0;

  const errors: Record<FieldName, string | undefined> = {
    domain: 'error' in parsedDomain ? f.errors[parsedDomain.error] : undefined,
    others:
      !noMail && others.invalid.length ? f.errors.others(others.invalid.join(', ')) : undefined,
    reports: reports.invalid.length ? f.errors.reports(reports.invalid.join(', ')) : undefined,
  };
  const shown = (name: FieldName) => (touched[name] ? errors[name] : undefined);

  // Un contrôle ne vaut que pour les enregistrements contrôlés : toute modification l'efface
  useEffect(() => {
    abortRef.current?.abort();
    setReview(null);
    setStatus('idle');
  }, [domain, spf, dmarc]);

  useEffect(() => {
    if (status === 'done') headingRef.current?.focus();
  }, [status]);

  const set = (patch: Partial<Form>) => setForm((current) => ({ ...current, ...patch }));
  /** L'erreur apparaît en quittant le champ (s'il est rempli) et s'efface dès la reprise de la saisie. */
  const text = (name: FieldName) => ({
    value: form[name],
    error: shown(name),
    onInput: (e: { currentTarget: { value: string } }) => {
      set({ [name]: e.currentTarget.value });
      setTouched((t) => ({ ...t, [name]: false }));
    },
    onBlur: () => {
      if (form[name].trim()) setTouched((t) => ({ ...t, [name]: true }));
    },
    autoComplete: 'off',
    autoCapitalize: 'none' as const,
    spellcheck: false,
  });

  const check = async () => {
    setTouched({ domain: true, others: true, reports: true });
    const wrong = (['domain', 'others', 'reports'] as const).find((name) => errors[name]);
    if (wrong || !spf) {
      const id = wrong ? `mr-${wrong}` : 'mr-others';
      document.getElementById(id)?.focus();
      return;
    }
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    setReview(null);
    setStatus('running');
    try {
      const result = await reviewMailRecords({
        domain,
        spf,
        dmarc,
        resolver: createResolver({ signal: controller.signal }),
      });
      if (controller.signal.aborted) return;
      setReview(result);
      setStatus('done');
    } catch (error) {
      if (controller.signal.aborted) return;
      setStatus(error instanceof DnsUnavailableError ? 'unavailable' : 'failed');
    }
  };

  const describe = (finding: Pick<FindingData, 'code' | 'params'>) => {
    const own = (ui.findings as Record<string, { title: string; detail: string; fix: string }>)[
      finding.code
    ];
    return own
      ? {
          title: fill(own.title, finding.params),
          detail: fill(own.detail, finding.params),
          fix: fill(own.fix, finding.params),
        }
      : describeFinding(lang, finding);
  };
  const findings = (list: FindingData[]) => (
    <ul class="findings" role="list">
      {[...list]
        .sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity))
        .map((item, i) => (
          <Finding
            key={`${item.code}-${i}`}
            finding={item}
            describe={describe}
            statusLabels={DNS_TOOL[lang].ui.results.status}
            fixLabel={r.fix}
            terse
          />
        ))}
    </ul>
  );
  const recoverable = review?.lost.filter((term) => toMechanism(term) !== null) ?? [];
  const running = status === 'running';

  const record = (id: 'spf' | 'dmarc', host: string, value: string | null, pending: string) => (
    <section class="mr-record" aria-labelledby={`mr-${id}-title`}>
      <h3 id={`mr-${id}-title`}>{r.records[id]}</h3>
      {value === null ? (
        <p class="tool-note">{pending}</p>
      ) : (
        <>
          <dl class="kv">
            <div class="kv-row">
              <dt>{r.type}</dt>
              <dd class="mono">TXT</dd>
            </div>
            <div class="kv-row">
              <dt>{r.host}</dt>
              <dd class="mono">{host}</dd>
              <dd class="kv-copy">
                <CopyButton
                  text={host}
                  label={`${r.copyHost} ${r.records[id]}`}
                  copiedLabel={r.copied}
                />
              </dd>
            </div>
            <div class="kv-row">
              <dt>{r.value}</dt>
              <dd class="mono mr-value">{value}</dd>
              <dd class="kv-copy">
                <CopyButton
                  text={value}
                  label={`${r.copyValue} ${r.records[id]}`}
                  copiedLabel={r.copied}
                />
              </dd>
            </div>
          </dl>
          {value.length > 255 && (
            <Collapsible title={r.split}>
              <p class="tool-note">{r.splitNote}</p>
              <p class="mono code-line mr-value">{txtChunks(value)}</p>
            </Collapsible>
          )}
        </>
      )}
    </section>
  );

  return (
    <form
      ref={formRef}
      class="stack"
      noValidate
      aria-label={ui.name}
      onSubmit={(e) => {
        e.preventDefault();
        void check();
      }}
    >
      <div class="tool">
        <h2>{f.senderTitle}</h2>
        <Field
          id="mr-domain"
          label={f.domain}
          hint={f.domainHint}
          placeholder={f.domainPlaceholder}
          inputMode="url"
          required
          {...text('domain')}
        />
        <Check name="mr-nomail" checked={noMail} onChange={(v) => set({ noMail: v })}>
          {f.noMail}
        </Check>
        {/* Masqué plutôt que retiré : les choix déjà faits reviennent si la case est décochée */}
        <div class="stack" hidden={noMail}>
          <fieldset>
            <legend>{f.senders}</legend>
            <div class="mr-senders">
              {SENDERS.map((s) => (
                <Check
                  key={s.id}
                  name="mr-sender"
                  value={s.id}
                  checked={form.senders.includes(s.id)}
                  onChange={(on) =>
                    setForm((c) => ({
                      ...c,
                      senders: on ? [...c.senders, s.id] : c.senders.filter((x) => x !== s.id),
                    }))
                  }
                >
                  {s.name}
                </Check>
              ))}
              <Check name="mr-web" checked={form.web} onChange={(v) => set({ web: v })}>
                {f.web}
              </Check>
            </div>
          </fieldset>
          <p class="tool-note">{f.sendersNote}</p>
          <Field
            as="textarea"
            rows={2}
            id="mr-others"
            label={f.others}
            hint={f.othersHint}
            class="mono"
            {...text('others')}
          />
          <fieldset>
            <legend>{f.all}</legend>
            <div class="choice-group">
              <Radio
                name="mr-all"
                value="~all"
                current={form.all}
                onChange={(v) => set({ all: v })}
              >
                {f.soft}
              </Radio>
              <Radio
                name="mr-all"
                value="-all"
                current={form.all}
                onChange={(v) => set({ all: v })}
              >
                {f.hard}
              </Radio>
            </div>
          </fieldset>
          <p class="tool-note">{f.allNote}</p>
        </div>
      </div>

      <div class="tool">
        <h2>{f.dmarcTitle}</h2>
        {noMail ? (
          <p>{f.noMailPolicy}</p>
        ) : (
          <>
            <fieldset>
              <legend>{f.policy}</legend>
              <div class="choice-group">
                {POLICIES.map((p) => (
                  <Radio
                    key={p}
                    name="mr-policy"
                    value={p}
                    current={form.policy}
                    onChange={(v) => set({ policy: v })}
                  >
                    {f.policies[p]}
                  </Radio>
                ))}
              </div>
            </fieldset>
            <p class="tool-note">{f.policyNotes[policy]}</p>
          </>
        )}
        <Field
          id="mr-reports"
          label={f.reports}
          hint={f.reportsHint}
          placeholder={domain ? `dmarc@${domain}` : f.reportsPlaceholder}
          inputMode="email"
          {...text('reports')}
        />
        <Collapsible title={f.advanced}>
          <div class="stack">
            <fieldset>
              <legend>{f.subdomains}</legend>
              <div class="choice-group">
                {(['same', ...POLICIES] as const).map((p) => (
                  <Radio
                    key={p}
                    name="mr-subdomains"
                    value={p}
                    current={form.subdomains}
                    onChange={(v) => set({ subdomains: v })}
                  >
                    {p === 'same' ? f.same : f.policies[p]}
                  </Radio>
                ))}
              </div>
            </fieldset>
            {!noMail && (
              <Check name="mr-test" checked={form.test} onChange={(v) => set({ test: v })}>
                {f.test}
              </Check>
            )}
            <Check name="mr-strict" checked={form.strict} onChange={(v) => set({ strict: v })}>
              {f.strict}
            </Check>
          </div>
        </Collapsible>
      </div>

      <div class="tool">
        <h2>{r.title}</h2>
        {record(
          'spf',
          hosts.spf,
          spfReady ? spf : null,
          spf === null && !others.invalid.length ? r.noSender : r.fixFirst,
        )}
        {record('dmarc', hosts.dmarc, dmarcReady ? dmarc : null, r.fixFirst)}
        <p>{r.checkIntro}</p>
        <div class="row-actions">
          <Button type="submit" variant="primary" class="btn-lg" loading={running}>
            {running ? (
              r.checking
            ) : (
              <>
                <Search size={20} aria-hidden="true" /> {r.check}
              </>
            )}
          </Button>
        </div>
        {(status === 'unavailable' || status === 'failed') && (
          <p role="alert" class="alert-box">
            {r.errors[status]}
          </p>
        )}
      </div>

      <div role="status" class="visually-hidden">
        {running ? r.checking : ''}
      </div>

      {review && (
        <div class="tool">
          <h2 ref={headingRef} tabIndex={-1}>
            {r.reviewTitle(domain)}
          </h2>
          <h3>SPF</h3>
          <p>
            <strong>{r.lookups(review.lookups)}</strong>
          </p>
          {review.costs.length > 0 && (
            <div class="mr-costs">
              <Rows rows={review.costs.map((c) => [c.term, r.cost(c.lookups)])} />
            </div>
          )}
          {findings(review.spf)}
          {recoverable.length > 0 && (
            <div class="row-actions">
              <Button
                onClick={() => {
                  set({
                    noMail: false,
                    others: `${form.others.trim()}\n${recoverable.join('\n')}`.trim(),
                  });
                  document.getElementById('mr-others')?.focus();
                }}
              >
                {r.recover}
              </Button>
            </div>
          )}
          {review.published.spf.map((text) => (
            <div key={text}>
              <p class="tool-note">{r.published}</p>
              <p class="mono code-line mr-value">{text}</p>
            </div>
          ))}
          <h3>DMARC</h3>
          {findings(review.dmarc)}
          {review.published.dmarc.map((text) => (
            <div key={text}>
              <p class="tool-note">{r.published}</p>
              <p class="mono code-line mr-value">{text}</p>
            </div>
          ))}
          <h3>{r.nextTitle}</h3>
          <p>{r.next}</p>
          <p>
            <a href={`${dnsPath}?d=${encodeURIComponent(domain)}`}>{r.verify}</a>
          </p>
        </div>
      )}
    </form>
  );
}
