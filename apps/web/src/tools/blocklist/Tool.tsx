import {
  checkBlocklists,
  domainTargets,
  listPage,
  listsFor,
  MANUAL_LISTS,
  parseTarget,
  TEST_ADDRESS,
  type ListResult,
  type Target,
} from '@grichard/tools-core/dns/blocklists';
import { createResolver } from '@grichard/tools-core/dns/resolver';
import {
  CircleCheck,
  CircleHelp,
  Copy,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import Button from '../ui/Button';
import { cx } from '../ui/cx';
import Field from '../ui/Field';
import { BLOCKLIST } from './text';

type Ui = (typeof BLOCKLIST)['fr']['ui'];
type ErrorCode = keyof Ui['errors'];
type Verdict = 'pending' | 'listed' | 'clean' | 'unknown';

interface Report {
  query: string;
  targets: Target[];
  skipped: number;
  indirect: boolean;
}

const EXAMPLE_DOMAIN = 'gmail.com';

// La couleur ne porte jamais seule l'information : la phrase est toujours affichée
const STYLE: Record<Verdict, { icon: typeof CircleCheck; tone: string }> = {
  pending: { icon: LoaderCircle, tone: 'tool-note' },
  listed: { icon: TriangleAlert, tone: 'tone-warn' },
  clean: { icon: CircleCheck, tone: 'tone-ok' },
  unknown: { icon: CircleHelp, tone: 'tone-warn' },
};

function verdictOf(results: ListResult[], total: number): Verdict {
  if (results.length < total) return 'pending';
  if (results.some((r) => r.state === 'listed')) return 'listed';
  return results.some((r) => r.state === 'clean' || r.state === 'neutral') ? 'clean' : 'unknown';
}

const names = (results: ListResult[], state: ListResult['state']): string =>
  results
    .filter((r) => r.state === state)
    .map((r) => r.list.name)
    .sort((a, b) => a.localeCompare(b))
    .join(', ');

function NewTabLink({ href, hint, children }: { href: string; hint: string; children: string }) {
  return (
    <a class="bl-link" href={href} target="_blank" rel="noopener noreferrer">
      {children} <ExternalLink size={16} aria-hidden="true" />
      <span class="visually-hidden"> {hint}</span>
    </a>
  );
}

/** Une cible et ses listes. `solo` : seule cible de l'analyse, le titre et le verdict du haut suffisent. */
function TargetReport({
  target,
  results,
  ui,
  solo,
}: {
  target: Target;
  results: ListResult[];
  ui: Ui;
  solo: boolean;
}) {
  const r = ui.results;
  const total = listsFor(target.kind).length;
  const verdict = verdictOf(results, total);
  // Ordre du registre, pas celui d'arrivée des réponses
  const listed = listsFor(target.kind).flatMap((list) =>
    results.filter((x) => x.list.id === list.id && x.state === 'listed'),
  );
  const answered = results.filter((x) => x.state !== 'unknown').length;
  const { icon: Icon, tone } = STYLE[verdict];
  const source =
    target.source === 'mx'
      ? r.source.mx(target.host ?? '')
      : target.source === 'spf'
        ? r.source.spf
        : target.kind === 'domain'
          ? r.source.domain
          : r.source.input;
  const absent = names(results, 'clean');
  const neutral = names(results, 'neutral');
  const silent = names(results, 'unknown');
  return (
    <li class="bl-target">
      {!solo && <h3 class="bl-name mono">{target.value}</h3>}
      {!solo && source && <p class="tool-note">{source}</p>}
      {!solo && (
        <p class="status-line">
          <Icon size={18} class={cx(tone, verdict === 'pending' && 'spin')} aria-hidden="true" />
          <span>
            {verdict === 'pending'
              ? r.pending(results.length, total)
              : verdict === 'listed'
                ? r.verdict.listed(listed.length)
                : verdict === 'clean'
                  ? r.verdict.clean(answered)
                  : r.verdict.unknown}
          </span>
        </p>
      )}
      {listed.length > 0 && (
        <ul class="resolver-list" role="list">
          {listed.map(({ list, reason }) => (
            <li key={list.id} class="bl-listing">
              <p class="resolver-name">{r.listed(list.name)}</p>
              <p class="tool-note">{reason ? `${r.reason} ${reason}` : r.noReason}</p>
              <NewTabLink href={listPage(list, target.value)} hint={r.newTab}>
                {r.page(list.name)}
              </NewTabLink>
            </li>
          ))}
        </ul>
      )}
      {verdict !== 'pending' && absent && (
        <p class="tool-note">
          {r.absent} {absent}.
        </p>
      )}
      {verdict !== 'pending' && neutral && <p class="tool-note">{r.neutral(neutral)}</p>}
      {verdict !== 'pending' && silent && (
        <p class="tool-note">
          {r.silent} {silent}.
        </p>
      )}
    </li>
  );
}

/** Listes noires : une adresse ou un domaine, cherché dans les DNSBL qui acceptent les résolveurs publics. ?q= rend la vérification partageable. */
export default function BlocklistChecker({
  lang,
  headersPath,
}: {
  lang: Lang;
  headersPath: string;
}) {
  const ui = BLOCKLIST[lang].ui;
  const r = ui.results;
  const [input, setInput] = useState('');
  const [error, setError] = useState<ErrorCode | null>(null);
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [results, setResults] = useState<ListResult[]>([]);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const run = useCallback(async (raw: string) => {
    abortRef.current?.abort();
    setFailed(false);
    setReport(null);
    setResults([]);
    setRunning(false);
    const refuse = (code: ErrorCode) => {
      setError(code);
      setRunning(false);
      inputRef.current?.focus();
    };
    const parsed = parseTarget(raw);
    if ('error' in parsed) {
      refuse(parsed.error);
      return;
    }
    setError(null);
    setInput(parsed.value);
    setRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    // Adresse partageable : la vérification se relance à l'ouverture du lien
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('q', parsed.value);
    window.history.replaceState(window.history.state, '', url);

    try {
      let next: Report = { query: parsed.value, targets: [parsed], skipped: 0, indirect: false };
      if (parsed.kind === 'domain') {
        const { exists, ...found } = await domainTargets(parsed.value, createResolver({ signal }));
        if (signal.aborted) return;
        if (!exists) {
          refuse('missing');
          return;
        }
        next = { query: parsed.value, ...found };
      }
      setReport(next);
      await checkBlocklists({
        targets: next.targets,
        signal,
        onResult: (result) => {
          if (!signal.aborted) setResults((previous) => [...previous, result]);
        },
      });
      if (signal.aborted) return;
      setRunning(false);
      headingRef.current?.focus();
    } catch {
      if (signal.aborted) return; // remplacée par une autre vérification, ou page quittée
      setRunning(false);
      setFailed(true);
    }
  }, []);

  // Lien partagé, ou texte saisi avant le chargement du script : l'adresse et le champ ne se lisent qu'après l'hydratation
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    const typed = inputRef.current?.value;
    if (typed) setInput(typed);
    else if (q) {
      setInput(q);
      void run(q);
    }
    return () => abortRef.current?.abort();
  }, [run]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // presse-papiers indisponible : l'adresse reste visible dans la barre du navigateur
    }
  };

  const total = report?.targets.reduce((n, t) => n + listsFor(t.kind).length, 0) ?? 0;
  const verdict = verdictOf(results, total);
  const listedCount = results.filter((x) => x.state === 'listed').length;
  const answeredLists = new Set(results.filter((x) => x.state !== 'unknown').map((x) => x.list.id))
    .size;
  const sentence = !report
    ? ''
    : verdict === 'pending'
      ? r.verdict.pending(results.length, total)
      : verdict === 'listed'
        ? r.verdict.listed(listedCount)
        : verdict === 'clean'
          ? r.verdict.clean(answeredLists)
          : r.verdict.unknown;
  const { icon: VerdictIcon, tone } = STYLE[verdict];

  return (
    <div class="stack">
      <div class="tool">
        <form
          class="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void run(input);
          }}
        >
          <Field
            id="bl-query"
            label={ui.form.query}
            required
            fieldRef={inputRef}
            value={input}
            onInput={(e) => {
              setInput(e.currentTarget.value);
              setError(null);
            }}
            placeholder={ui.form.placeholder}
            autoComplete="off"
            autoCapitalize="none"
            spellcheck={false}
            hint={ui.form.hint}
            error={error ? ui.errors[error] : undefined}
          />
          <div class="row-actions">
            <Button type="submit" variant="primary" class="btn-lg" loading={running}>
              <Search size={20} aria-hidden="true" /> {ui.form.submit}
            </Button>
            <p class="row-actions tool-note">
              {ui.form.example}
              <button
                type="button"
                class="link-button mono"
                onClick={() => void run(EXAMPLE_DOMAIN)}
              >
                {EXAMPLE_DOMAIN}
              </button>
              <span>
                <button
                  type="button"
                  class="link-button mono"
                  onClick={() => void run(TEST_ADDRESS)}
                >
                  {TEST_ADDRESS}
                </button>{' '}
                ({ui.form.exampleTest})
              </span>
            </p>
          </div>
        </form>
      </div>

      {/* Annonces pour les lecteurs d'écran : début, fin et copie du lien, pas chaque réponse */}
      <div role="status" aria-live="polite" class="visually-hidden">
        {copied ? r.copied : running ? ui.form.running : sentence}
      </div>
      {failed && (
        <p role="alert" class="alert-box">
          {ui.errors.network}
        </p>
      )}

      {report && !failed && (
        <div class="tool">
          <div class="stack">
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <h2 ref={headingRef} tabIndex={-1} class="result-heading">
              {r.title} <span class="mono">{report.query}</span>
            </h2>
            <p class="verdict">
              <VerdictIcon
                size={22}
                class={cx(tone, verdict === 'pending' && 'spin')}
                aria-hidden="true"
              />
              <span>{sentence}</span>
            </p>
            {verdict === 'listed' && (
              <p>{report.query === TEST_ADDRESS ? r.advice.test : r.advice.listed}</p>
            )}
            {verdict === 'clean' && <p>{r.advice.clean}</p>}
          </div>

          <ul class="bl-targets" role="list">
            {report.targets.map((target) => (
              <TargetReport
                key={target.value}
                target={target}
                results={results.filter((x) => x.target.value === target.value)}
                ui={ui}
                solo={report.targets.length === 1}
              />
            ))}
          </ul>
          {report.skipped > 0 && <p class="tool-note">{r.skipped(report.skipped)}</p>}
          {report.indirect && (
            <p class="tool-note">
              {r.indirect} <a href={headersPath}>{r.headers}</a>
            </p>
          )}

          <section class="bl-manual" aria-labelledby="bl-manual-title">
            <h3 id="bl-manual-title">{r.manualTitle}</h3>
            <p>{r.manual}</p>
            <ul role="list">
              {MANUAL_LISTS.map((l) => (
                <li key={l.name}>
                  <NewTabLink href={l.page} hint={r.newTab}>
                    {l.name}
                  </NewTabLink>
                </li>
              ))}
            </ul>
          </section>

          <div class="row-actions">
            <Button onClick={() => void run(report.query)} loading={running}>
              <RefreshCw size={18} aria-hidden="true" /> {r.recheck}
            </Button>
            <Button onClick={copyLink}>
              <Copy size={18} aria-hidden="true" /> {copied ? r.copied : r.copyLink}
            </Button>
          </div>
        </div>
      )}
      <p class="tool-note">{ui.privacy}</p>
    </div>
  );
}
