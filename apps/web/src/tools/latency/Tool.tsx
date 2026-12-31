import {
  distinctTargets,
  LATENCY_TARGETS,
  latencyLevel,
  runLatency,
  type LatencyGroup,
  type LatencyResult,
  type LatencyTarget,
} from '@grichard/tools-core/net/latency';
import { Play, Square } from 'lucide-preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import Button from '../ui/Button';
import { Check } from '../ui/Choice';
import ScrollRegion from '../ui/ScrollRegion';
import { LATENCY } from './text';

type Ui = (typeof LATENCY)['fr']['ui'];
type Status = 'idle' | 'running' | 'stopped' | 'done';
const GROUPS: LatencyGroup[] = ['sites', 'fortnite', 'lol', 'valorant', 'cs2', 'regions', 'games'];

const STORAGE_KEY = 'latency-groups';

/** Groupes retenus d'une visite à l'autre ; null sans choix valable (premier passage, stockage bloqué, valeur inconnue). */
function savedGroups(): LatencyGroup[] | null {
  try {
    const saved = (localStorage.getItem(STORAGE_KEY) ?? '').split(',');
    const known = GROUPS.filter((g) => saved.includes(g));
    return known.length > 0 ? known : null;
  } catch {
    return null;
  }
}

/** Tout coché (le réglage de départ) ou rien de coché : il n'y a rien à retenir. */
function saveGroups(groups: LatencyGroup[]): void {
  try {
    if (groups.length === 0 || groups.length === GROUPS.length)
      localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, groups.join(','));
  } catch {
    // stockage bloqué : le choix vaut pour cette visite
  }
}

const nameOf = (target: LatencyTarget, ui: Ui): string => {
  const places: Record<string, string> = ui.places;
  return places[target.id] ?? places[target.name] ?? target.name;
};

function GroupTable({
  group,
  targets,
  results,
  running,
  ui,
  ms,
}: {
  group: LatencyGroup;
  targets: LatencyTarget[];
  results: Map<string, LatencyResult>;
  running: boolean;
  ui: Ui;
  ms: (value: number) => string;
}) {
  const r = ui.results;
  // Une fois le test fini, du plus rapide au plus lent ; pendant le test, l'ordre ne bouge pas sous les yeux
  const rank = (t: LatencyTarget) => results.get(t.url)?.stats?.median ?? Infinity;
  const rows = running
    ? targets
    : targets.filter((t) => results.has(t.url)).toSorted((a, b) => (rank(a) < rank(b) ? -1 : 1));
  if (rows.length === 0) return null;
  return (
    <div class="stack">
      <h3>{ui.groups[group]}</h3>
      <p class="tool-note">{ui.groupNotes[group]}</p>
      <ScrollRegion label={ui.groups[group]}>
        <table class="data-table latency-table">
          <caption class="visually-hidden">{ui.groups[group]}</caption>
          <thead>
            <tr>
              {[r.server, r.average, r.median, r.level, r.jitter, r.min, r.max, r.failed].map(
                (label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((target) => {
              const result = results.get(target.url);
              const stats = result?.stats;
              return (
                <tr key={target.id}>
                  <th scope="row">{nameOf(target, ui)}</th>
                  {result && stats ? (
                    <>
                      <td>{ms(stats.average)}</td>
                      <td>{ms(stats.median)}</td>
                      <td>{r.levels[latencyLevel(stats.median)]}</td>
                      <td>{ms(stats.jitter)}</td>
                      <td>{ms(stats.min)}</td>
                      <td>{ms(stats.max)}</td>
                      <td>
                        {result.failed}/{result.sent}
                      </td>
                    </>
                  ) : (
                    <td colSpan={7}>{result ? r.unreachable : r.pending}</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollRegion>
    </div>
  );
}

/** Latence HTTPS vers une liste fermée de serveurs, mesurée depuis le navigateur du visiteur. */
export default function LatencyTool({ lang }: { lang: Lang }) {
  const ui = LATENCY[lang].ui;
  const r = ui.results;
  const [chosen, setChosen] = useState<LatencyGroup[]>(GROUPS);
  const [tested, setTested] = useState<LatencyTarget[]>([]);
  const [results, setResults] = useState<Map<string, LatencyResult>>(new Map());
  const [status, setStatus] = useState<Status>('idle');
  const abortRef = useRef<AbortController | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const running = status === 'running';
  const total = distinctTargets(tested).length;

  // Après l'hydratation (le HTML pré-rendu est le même pour tous), avant l'affichage : les cases ne clignotent pas
  useLayoutEffect(() => {
    const saved = savedGroups();
    if (saved) setChosen(saved);
  }, []);
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (status === 'done' || status === 'stopped') headingRef.current?.focus();
  }, [status]);

  const start = async () => {
    const targets = LATENCY_TARGETS.filter((t) => chosen.includes(t.group));
    const controller = new AbortController();
    abortRef.current = controller;
    setTested(targets);
    setResults(new Map());
    setStatus('running');
    try {
      await runLatency(
        distinctTargets(targets),
        (result) => {
          if (!controller.signal.aborted)
            setResults((previous) => new Map(previous).set(result.url, result));
        },
        { signal: controller.signal },
      );
      setStatus('done');
    } catch {
      // test arrêté : l'état est posé par le bouton, ou la page est fermée
    }
  };

  const ms = (value: number) => `${Math.round(value).toLocaleString(lang)} ms`;
  const best = tested
    .flatMap((t) => {
      const stats = results.get(t.url)?.stats;
      return stats ? [{ name: nameOf(t, ui), median: stats.median }] : [];
    })
    .sort((a, b) => a.median - b.median)[0];
  const summary =
    status === 'stopped'
      ? r.stopped(results.size, total)
      : best
        ? r.best(best.name, ms(best.median))
        : r.nothing;

  return (
    <div class="stack">
      <div class="tool">
        <form
          class="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!running && chosen.length > 0) void start();
          }}
        >
          <fieldset class="choice-group">
            <legend>{ui.form.groups}</legend>
            <div class="row-actions">
              {GROUPS.map((group) => (
                <Check
                  key={group}
                  checked={chosen.includes(group)}
                  onChange={(on) => {
                    const next = GROUPS.filter((g) => (g === group ? on : chosen.includes(g)));
                    setChosen(next);
                    saveGroups(next);
                  }}
                >
                  {ui.groups[group]}
                </Check>
              ))}
            </div>
          </fieldset>
          <p class="tool-note">{ui.form.remembered}</p>
          {chosen.length === 0 && (
            <p class="tool-note" role="alert">
              {ui.form.none}
            </p>
          )}
          <div class="row-actions">
            {/* Un seul bouton, pour que le focus clavier reste en place entre « Lancer » et « Arrêter » */}
            <Button
              type={running ? 'button' : 'submit'}
              variant={running ? 'secondary' : 'primary'}
              class="btn-lg"
              disabled={!running && chosen.length === 0}
              onClick={(e) => {
                if (!running) return;
                e.preventDefault();
                abortRef.current?.abort();
                setStatus('stopped');
              }}
            >
              {running ? (
                <Square size={20} aria-hidden="true" />
              ) : (
                <Play size={20} aria-hidden="true" />
              )}{' '}
              {running ? ui.form.stop : status === 'idle' ? ui.form.start : ui.form.again}
            </Button>
          </div>
        </form>
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {running ? r.progress(0, total) : status === 'idle' ? '' : summary}
      </div>

      {status !== 'idle' && (
        <div class="tool">
          <div class="stack">
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <h2 ref={headingRef} tabIndex={-1} class="result-heading">
              {r.title}
            </h2>
            <p class="verdict">{running ? r.progress(results.size, total) : summary}</p>
            {GROUPS.map((group) => {
              const targets = tested.filter((t) => t.group === group);
              return (
                targets.length > 0 && (
                  <GroupTable
                    key={group}
                    group={group}
                    targets={targets}
                    results={results}
                    running={running}
                    ui={ui}
                    ms={ms}
                  />
                )
              );
            })}
            <p class="tool-note">{r.note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
