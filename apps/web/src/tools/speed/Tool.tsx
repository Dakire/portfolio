import type SpeedTestEngine from '@cloudflare/speedtest';
import {
  loadedIncrease,
  loadLevel,
  SPEED_PLANS,
  type SpeedMode,
} from '@grichard/tools-core/net/speed';
import { Play, Square } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import Button from '../ui/Button';
import { Radio } from '../ui/Choice';
import { SPEED } from './text';

type Status = 'idle' | 'running' | 'stopped' | 'incomplete' | 'done' | 'failed';
type Phase = 'latency' | 'download' | 'upload';

interface Measures {
  download?: number;
  upload?: number;
  latency?: number;
  jitter?: number;
  loadedDown?: number;
  loadedUp?: number;
}

// Sans mesure exploitable, le module renvoie 0 : une valeur n'est lue que si elle repose sur au moins un point.
const read = ({ results }: SpeedTestEngine): Measures => {
  const known = (points: readonly unknown[] | undefined, value: () => number | null | undefined) =>
    points?.length ? (value() ?? undefined) : undefined;
  return {
    download: known(results.getDownloadBandwidthPoints(), results.getDownloadBandwidth),
    upload: known(results.getUploadBandwidthPoints(), results.getUploadBandwidth),
    latency: known(results.getUnloadedLatencyPoints(), results.getUnloadedLatency),
    jitter: known(results.getUnloadedLatencyPoints(), results.getUnloadedJitter),
    loadedDown: known(results.getDownLoadedLatencyPoints(), results.getDownLoadedLatency),
    loadedUp: known(results.getUpLoadedLatencyPoints(), results.getUpLoadedLatency),
  };
};

/** Test de débit vers Cloudflare : le module officiel mesure, cette page règle la séquence et affiche. */
export default function SpeedTool({ lang }: { lang: Lang }) {
  const ui = SPEED[lang].ui;
  const r = ui.results;
  const [mode, setMode] = useState<SpeedMode>('full');
  const [status, setStatus] = useState<Status>('idle');
  const [phase, setPhase] = useState<Phase>('latency');
  const [measures, setMeasures] = useState<Measures>({});
  const engineRef = useRef<SpeedTestEngine | null>(null);
  const runRef = useRef(0); // un test arrêté ou remplacé ne doit plus rien afficher
  const headingRef = useRef<HTMLHeadingElement>(null);
  const running = status === 'running';

  const halt = () => {
    runRef.current += 1;
    engineRef.current?.pause();
    engineRef.current = null;
  };
  useEffect(() => halt, []);
  useEffect(() => {
    if (status !== 'idle' && status !== 'running') headingRef.current?.focus();
  }, [status]);

  const start = async () => {
    halt();
    const run = runRef.current;
    const current = () => run === runRef.current;
    setMeasures({});
    setPhase('latency');
    setStatus('running');
    try {
      const { default: SpeedTest } = await import('@cloudflare/speedtest');
      if (!current()) return;
      const engine = new SpeedTest({
        autoStart: false,
        measurements: SPEED_PLANS[mode],
        logAimApiUrl: null, // aucun bilan envoyé à Cloudflare (voir la mention de confidentialité)
        abortRequestDuration: 20_000,
        abortTestDuration: 90_000,
      });
      engineRef.current = engine;
      engine.onResultsChange = ({ type }) => {
        if (!current()) return;
        if (type === 'latency' || type === 'download' || type === 'upload') setPhase(type);
        setMeasures(read(engine));
      };
      engine.onError = () => {
        // Rien n'a encore abouti : serveur injoignable ou bloqué, inutile de dérouler toute la séquence
        if (!current() || read(engine).latency !== undefined) return;
        halt();
        setStatus('failed');
      };
      engine.onFinish = () => {
        if (!current()) return;
        const final = read(engine);
        setMeasures(final);
        setStatus(final.download && final.upload ? 'done' : 'incomplete');
      };
      engine.play();
    } catch {
      if (current()) setStatus('failed');
    }
  };

  const number = (value: number) =>
    value.toLocaleString(lang, { maximumFractionDigits: value < 10 ? 1 : 0 });
  const mbit = (bps: number | undefined) =>
    bps === undefined ? '–' : `${number(bps / 1e6)} Mbit/s`;
  const ms = (value: number | undefined) =>
    value === undefined ? '–' : `${Math.round(value).toLocaleString(lang)} ms`;
  const bytes = (bps: number | undefined) =>
    bps === undefined ? '' : `${number(bps / 8e6)} ${r.perSecond}`;

  const loaded = [measures.loadedDown, measures.loadedUp].filter((v) => v !== undefined);
  const increase = loadedIncrease(measures.latency, ...loaded);
  const summary =
    status === 'running'
      ? r.phases[phase]
      : status === 'done'
        ? r.both(mbit(measures.download), mbit(measures.upload))
        : status === 'idle'
          ? ''
          : r[status];

  const cards = [
    { label: r.download, value: mbit(measures.download), detail: bytes(measures.download) },
    { label: r.upload, value: mbit(measures.upload), detail: bytes(measures.upload) },
    {
      label: r.latency,
      value: ms(measures.latency),
      detail: measures.jitter === undefined ? '' : r.jitter(ms(measures.jitter)),
    },
    {
      label: r.loaded,
      value: ms(loaded.length ? Math.max(...loaded) : undefined),
      detail: loaded.length ? r.loadedDetail(ms(measures.loadedDown), ms(measures.loadedUp)) : '',
    },
  ];

  return (
    <div class="stack">
      <div class="tool">
        <form
          class="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!running) void start();
          }}
        >
          <fieldset class="choice-group">
            <legend>{ui.form.mode}</legend>
            <div class="row-actions">
              {(['full', 'light'] as const).map((value) => (
                <Radio
                  key={value}
                  name="speed-mode"
                  value={value}
                  current={mode}
                  onChange={(v) => setMode(v as SpeedMode)}
                >
                  {ui.form[value]}
                </Radio>
              ))}
            </div>
          </fieldset>
          <p class="tool-note">{ui.form.hint}</p>
          <div class="row-actions">
            {/* Un seul bouton, pour que le focus clavier reste en place entre « Lancer » et « Arrêter » */}
            <Button
              type={running ? 'button' : 'submit'}
              variant={running ? 'secondary' : 'primary'}
              class="btn-lg"
              onClick={(e) => {
                if (!running) return;
                e.preventDefault();
                halt();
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
        {summary}
      </div>

      {status !== 'idle' && (
        <div class="tool">
          <div class="stack">
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <h2 ref={headingRef} tabIndex={-1} class="result-heading">
              {r.title}
            </h2>
            <p class="verdict">{summary}</p>
            {status !== 'failed' && (
              <ul class="stat-grid speed-stats" role="list">
                {cards.map((card) => (
                  <li key={card.label} class="stat-card">
                    <p class="stat-label">{card.label}</p>
                    <p class="stat-number">{card.value}</p>
                    {card.detail && <p class="tool-note">{card.detail}</p>}
                  </li>
                ))}
              </ul>
            )}
            {status === 'done' && increase !== null && (
              <p>{r.load[loadLevel(increase)](ms(increase))}</p>
            )}
            <p class="tool-note">{r.note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
