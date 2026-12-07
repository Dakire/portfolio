import { tokenize } from '@grichard/tools-core/regex/explain';
import {
  PRESETS,
  inferFromExamples,
  presetPattern,
  type PresetMode,
} from '@grichard/tools-core/regex/generate';
import {
  compile,
  normalizeFlags,
  toJsLiteral,
  toPhp,
  type RegexMatch,
} from '@grichard/tools-core/regex/match';
import { ArrowRight, CircleCheck, CircleX, Eraser, FlaskConical } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import Button from '../ui/Button';
import { Check, Radio } from '../ui/Choice';
import CopyButton from '../ui/CopyButton';
import { panelId, tabId } from '../ui/cx';
import Field, { SelectField } from '../ui/Field';
import ScrollRegion from '../ui/ScrollRegion';
import Tabs from '../ui/Tabs';
import { REGEX_TOOL, explainToken } from './text';
import type { RunRequest, RunResponse } from './worker';

type Ui = (typeof REGEX_TOOL)['fr']['ui'];

const PREFIX = 'rx';
const TAB_IDS = ['test', 'generate'] as const;
type TabId = (typeof TAB_IDS)[number];
const UI_FLAGS = ['g', 'i', 'm', 's', 'u', 'y'] as const;
const MAX_TEXT = 100_000;
const TIMEOUT_MS = 1500;
const MAX_ROWS = 200;
const FORMAT_ONLY = new Set(['iban-fr', 'siret', 'date-iso', 'date-fr']);

interface Draft {
  pattern: string;
  flags: string;
  text: string;
}

type RunState =
  | { status: 'idle' | 'running' }
  | { status: 'done'; matches: RegexMatch[]; truncated: boolean; replaced: string | null }
  | { status: 'error'; error: string }
  | { status: 'timeout' };

/** Exécute l'expression dans un worker (délai de garde, un seul calcul à la fois, le dernier demandé gagne). */
function useRegexRun(pattern: string, flags: string, text: string, replacement: string): RunState {
  const [state, setState] = useState<RunState>({ status: 'idle' });
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  useEffect(() => {
    if (!pattern) {
      setState({ status: 'idle' });
      return;
    }
    const id = ++seq.current;
    let guard: ReturnType<typeof setTimeout> | undefined;
    const delay = setTimeout(() => {
      worker.current ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      const w = worker.current;
      setState({ status: 'running' });
      guard = setTimeout(() => {
        if (seq.current !== id) return;
        w.terminate();
        worker.current = null;
        setState({ status: 'timeout' });
      }, TIMEOUT_MS);
      w.onmessage = ({ data }: MessageEvent<RunResponse>) => {
        if (data.id !== seq.current) return;
        clearTimeout(guard);
        setState(
          data.ok
            ? {
                status: 'done',
                matches: data.matches,
                truncated: data.truncated,
                replaced: data.replaced,
              }
            : { status: 'error', error: data.error },
        );
      };
      const request: RunRequest = {
        id,
        pattern,
        flags,
        text: text.slice(0, MAX_TEXT),
        replacement: replacement === '' ? null : replacement,
      };
      w.postMessage(request);
    }, 150);
    return () => {
      clearTimeout(delay);
      clearTimeout(guard);
    };
  }, [pattern, flags, text, replacement]);

  return state;
}

/** Texte avec les correspondances surlignées (alternance de deux styles pour distinguer deux correspondances voisines). */
function Preview({ text, matches }: { text: string; matches: RegexMatch[] }) {
  const parts: ComponentChildren[] = [];
  let at = 0;
  matches.forEach((m, i) => {
    if (m.end === m.index || m.index < at) return;
    if (m.index > at) parts.push(text.slice(at, m.index));
    parts.push(
      <mark key={i} class={i % 2 ? 'regex-hit regex-hit-alt' : 'regex-hit'}>
        {text.slice(m.index, m.end)}
      </mark>,
    );
    at = m.end;
  });
  parts.push(text.slice(at));
  return <pre class="regex-preview mono">{parts}</pre>;
}

function Explanation({ pattern, ui, lang }: { pattern: string; ui: Ui; lang: Lang }) {
  const tokens = useMemo(() => tokenize(pattern), [pattern]);
  return (
    <details class="disclosure">
      <summary>{ui.test.explain}</summary>
      <ol class="regex-explain" role="list">
        {tokens.map((token, i) => (
          <li key={i} class={`regex-depth-${Math.min(token.depth, 5)}`}>
            <code class="mono">{token.text}</code> <span>{explainToken(token, lang)}</span>
          </li>
        ))}
      </ol>
      <p class="tool-note">{ui.test.explainHint}</p>
    </details>
  );
}

function Exports({ pattern, flags, ui }: { pattern: string; flags: string; ui: Ui }) {
  const rows: [string, string][] = [
    [ui.test.jsLabel, toJsLiteral(pattern, flags)],
    [ui.test.phpLabel, toPhp(pattern, flags)],
  ];
  return (
    <div class="stack">
      <h3>{ui.test.export}</h3>
      <dl class="regex-exports">
        {rows.map(([label, value]) => (
          <div key={label} class="row-between">
            <dt>{label}</dt>
            <dd class="row-actions">
              <code class="mono">{value}</code>
              <CopyButton text={value} label={`${ui.copy} ${label}`} copiedLabel={ui.copied} />
            </dd>
          </div>
        ))}
      </dl>
      <p class="tool-note">{ui.test.engine}</p>
    </div>
  );
}

function TestPanel({ ui, lang, draft }: { ui: Ui; lang: Lang; draft: Draft | null }) {
  const t = ui.test;
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('');
  const [replacement, setReplacement] = useState('');

  useEffect(() => {
    if (!draft) return;
    setPattern(draft.pattern);
    setFlags(draft.flags);
    setText(draft.text);
    setReplacement('');
  }, [draft]);

  const compiled = useMemo(() => (pattern ? compile(pattern, flags) : null), [pattern, flags]);
  // Nom de chaque groupe capturant (par numéro), lu dans l'expression.
  const groupNames = useMemo(() => {
    const names = new Map<number, string>();
    for (const token of compiled?.ok ? tokenize(pattern) : []) {
      if (token.kind === 'named-group' && token.group) names.set(token.group, token.value ?? '');
    }
    return names;
  }, [compiled, pattern]);
  const run = useRegexRun(compiled?.ok ? pattern : '', normalizeFlags(flags), text, replacement);
  const toggle = (flag: string, on: boolean) =>
    setFlags((current) => normalizeFlags(on ? current + flag : current.replace(flag, '')));
  const loadSample = () => {
    setPattern(t.sample.pattern);
    setFlags(t.sample.flags);
    setText(t.sample.text);
    setReplacement(t.sample.replacement);
  };

  const status =
    run.status === 'done'
      ? t.count(run.matches.length, run.truncated)
      : run.status === 'running'
        ? t.running
        : run.status === 'timeout'
          ? t.timeout
          : '';

  return (
    <div class="stack">
      <Field
        id="rx-pattern"
        label={t.pattern}
        class="mono"
        value={pattern}
        onInput={(e) => setPattern(e.currentTarget.value)}
        spellcheck={false}
        autoComplete="off"
        autoCapitalize="none"
        hint={t.patternHint}
        error={compiled && !compiled.ok ? `${t.invalid} : ${compiled.error}` : undefined}
      />
      <fieldset class="choice-group">
        <legend>{t.flags}</legend>
        {UI_FLAGS.map((flag) => (
          <Check key={flag} checked={flags.includes(flag)} onChange={(on) => toggle(flag, on)}>
            {t.flagNames[flag]}
          </Check>
        ))}
      </fieldset>
      <Field
        as="textarea"
        id="rx-text"
        label={t.text}
        rows={6}
        value={text}
        onInput={(e) => setText(e.currentTarget.value)}
        spellcheck={false}
        hint={text.length > MAX_TEXT ? t.tooLong : undefined}
      />
      <Field
        id="rx-replace"
        label={t.replace}
        class="mono"
        value={replacement}
        onInput={(e) => setReplacement(e.currentTarget.value)}
        spellcheck={false}
        autoComplete="off"
        hint={t.replaceHint}
      />
      <div class="row-actions">
        <Button variant="ghost" onClick={loadSample}>
          <FlaskConical size={18} aria-hidden="true" /> {t.sampleButton}
        </Button>
        {(pattern || text) && (
          <Button
            variant="ghost"
            onClick={() => {
              setPattern('');
              setText('');
              setReplacement('');
            }}
          >
            <Eraser size={18} aria-hidden="true" /> {t.clear}
          </Button>
        )}
      </div>

      <div
        role="status"
        aria-live="polite"
        class={run.status === 'timeout' ? 'alert alert-warn' : 'tool-note'}
      >
        {status}
      </div>

      {run.status === 'done' && text && (
        <div class="stack">
          <h3>{t.preview}</h3>
          <Preview text={text.slice(0, MAX_TEXT)} matches={run.matches} />
        </div>
      )}

      {run.status === 'done' && run.matches.length > 0 && (
        <div class="stack">
          <h3 id="rx-results">{t.results}</h3>
          <ScrollRegion label={t.results}>
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.number}</th>
                  <th scope="col">{t.position}</th>
                  <th scope="col">{t.value}</th>
                  <th scope="col">{t.groups}</th>
                </tr>
              </thead>
              <tbody>
                {run.matches.slice(0, MAX_ROWS).map((m, i) => {
                  return (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      <td>
                        {m.index}–{m.end}
                      </td>
                      <td class="mono">{m.value === '' ? t.empty : m.value}</td>
                      <td class="mono">
                        {m.groups.length === 0
                          ? '—'
                          : m.groups.map((g, k) => {
                              const name = groupNames.get(k + 1);
                              return (
                                <span key={k} class="regex-group">
                                  {name ? `${k + 1} (${name})` : k + 1} ={' '}
                                  {g === undefined ? t.unset : g === '' ? t.empty : g}
                                </span>
                              );
                            })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollRegion>
        </div>
      )}

      {run.status === 'done' && run.replaced !== null && (
        <div class="field">
          <div class="field-head">
            <label for="rx-replaced">{t.replaced}</label>
            <CopyButton text={run.replaced} label={ui.copy} copiedLabel={ui.copied} />
          </div>
          <textarea id="rx-replaced" readOnly rows={5} value={run.replaced} class="mono" />
        </div>
      )}

      {compiled?.ok && (
        <>
          <Explanation pattern={pattern} ui={ui} lang={lang} />
          <Exports pattern={pattern} flags={flags} ui={ui} />
        </>
      )}
    </div>
  );
}

const lines = (value: string) => value.split(/\r?\n/).filter((l) => l !== '');

function Verdicts({
  regex,
  accept,
  reject,
  ui,
}: {
  regex: RegExp;
  accept: string[];
  reject: string[];
  ui: Ui;
}) {
  const g = ui.generate;
  const rows = [
    ...accept.map((value) => ({ value, expected: true })),
    ...reject.map((value) => ({ value, expected: false })),
  ].map((row) => {
    regex.lastIndex = 0;
    return { ...row, got: regex.test(row.value) };
  });
  const wrongRejects = rows.filter((r) => !r.expected && r.got).length;
  return (
    <div class="stack">
      <h4>{g.check}</h4>
      <ul class="findings" role="list">
        {rows.map((row, i) => {
          const good = row.got === row.expected;
          const Icon = good ? CircleCheck : CircleX;
          return (
            <li key={i} class="finding">
              <Icon
                size={20}
                class={`finding-icon ${good ? 'tone-ok' : 'tone-danger'}`}
                aria-hidden="true"
              />
              <p>
                <code class="mono">{row.value}</code> : {row.got ? g.ok : g.ko} (
                {row.expected ? g.expectedOk : g.expectedKo})
              </p>
            </li>
          );
        })}
      </ul>
      {wrongRejects > 0 && <p class="alert alert-warn">{g.mismatch(wrongRejects)}</p>}
    </div>
  );
}

function Result({
  pattern,
  flags,
  ui,
  onSend,
}: {
  pattern: string;
  flags: string;
  ui: Ui;
  onSend: () => void;
}) {
  const literal = toJsLiteral(pattern, flags);
  return (
    <div class="stack">
      <div class="field-head">
        <h3 id="rx-generated">{ui.generate.result}</h3>
        <CopyButton text={pattern} label={ui.copy} copiedLabel={ui.copied} />
      </div>
      <p class="regex-generated mono">{literal}</p>
      <div class="row-actions">
        <Button onClick={onSend}>
          <ArrowRight size={18} aria-hidden="true" /> {ui.generate.send}
        </Button>
      </div>
    </div>
  );
}

function GeneratePanel({ ui, onSend }: { ui: Ui; onSend: (draft: Draft) => void }) {
  const g = ui.generate;
  const [source, setSource] = useState<'preset' | 'examples'>('preset');
  const [presetId, setPresetId] = useState(PRESETS[0]!.id);
  const [mode, setMode] = useState<PresetMode>('validate');
  const [accept, setAccept] = useState('');
  const [reject, setReject] = useState('');
  const [exact, setExact] = useState(true);
  const [anchors, setAnchors] = useState(true);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]!;
  const fromPreset = presetPattern(preset, mode);
  const acceptList = lines(accept);
  const rejectList = lines(reject);
  const inferred = inferFromExamples(acceptList, { exact, anchors });
  const inferredRegex = inferred ? compile(inferred.pattern, inferred.flags) : null;

  // Vers le testeur : chaque exemple sur sa ligne ; une expression ancrée a besoin de « m » (et « g » pour tout voir).
  const send = (pattern: string, flags: string, samples: string[], anchored: boolean) =>
    onSend({
      pattern,
      flags: normalizeFlags(anchored ? `${flags}gm` : flags),
      text: samples.join('\n'),
    });

  return (
    <div class="stack">
      <fieldset class="choice-group">
        <legend>{g.sourceLabel}</legend>
        {(['preset', 'examples'] as const).map((s) => (
          <Radio key={s} name="rx-source" value={s} current={source} onChange={() => setSource(s)}>
            {g.sources[s]}
          </Radio>
        ))}
      </fieldset>

      {source === 'preset' ? (
        <div class="stack">
          <SelectField id="rx-preset" label={g.preset} value={presetId} onChange={setPresetId}>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {g.presets[p.id] ?? p.id}
              </option>
            ))}
          </SelectField>
          <fieldset class="choice-group">
            <legend>{g.modeLabel}</legend>
            {(['validate', 'search'] as const).map((m) => (
              <Radio key={m} name="rx-mode" value={m} current={mode} onChange={() => setMode(m)}>
                {g.modes[m]}
              </Radio>
            ))}
          </fieldset>
          {preset.validateOnly && mode === 'search' && <p class="tool-note">{g.validateOnly}</p>}
          {FORMAT_ONLY.has(preset.id) && <p class="tool-note">{g.formatOnly}</p>}
          <Result
            pattern={fromPreset.pattern}
            flags={fromPreset.flags}
            ui={ui}
            onSend={() =>
              send(
                fromPreset.pattern,
                fromPreset.flags,
                [...preset.valid, ...preset.invalid],
                fromPreset.pattern.startsWith('^'),
              )
            }
          />
          <dl class="regex-samples">
            <dt>{g.accepts}</dt>
            <dd class="mono">{preset.valid.join(' · ')}</dd>
            <dt>{g.rejects}</dt>
            <dd class="mono">{preset.invalid.join(' · ')}</dd>
          </dl>
        </div>
      ) : (
        <div class="stack">
          <Field
            as="textarea"
            id="rx-accept"
            label={g.examples}
            rows={5}
            value={accept}
            onInput={(e) => setAccept(e.currentTarget.value)}
            spellcheck={false}
            hint={g.examplesHint}
            class="mono"
          />
          <Field
            as="textarea"
            id="rx-reject"
            label={g.counterExamples}
            rows={3}
            value={reject}
            onInput={(e) => setReject(e.currentTarget.value)}
            spellcheck={false}
            class="mono"
          />
          <div class="row-actions">
            <Check checked={exact} onChange={setExact}>
              {g.exact}
            </Check>
            <Check checked={anchors} onChange={setAnchors}>
              {g.anchors}
            </Check>
          </div>
          {inferred && inferredRegex?.ok ? (
            <>
              <Result
                pattern={inferred.pattern}
                flags={inferred.flags}
                ui={ui}
                onSend={() =>
                  send(inferred.pattern, inferred.flags, [...acceptList, ...rejectList], anchors)
                }
              />
              <p class="tool-note">{g.strategies[inferred.strategy]}</p>
              <Verdicts
                regex={inferredRegex.regex}
                accept={acceptList}
                reject={rejectList}
                ui={ui}
              />
            </>
          ) : (
            <p class="tool-note">{g.none}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Testeur et générateur d'expressions régulières : tout dans le navigateur, exécution isolée dans un worker. */
export default function RegexTool({ lang }: { lang: Lang }) {
  const ui = REGEX_TOOL[lang].ui;
  const [tab, setTab] = useState<TabId>('test');
  const [draft, setDraft] = useState<Draft | null>(null);
  const tabs = TAB_IDS.map((id) => ({ id, label: ui.tabs[id] }));

  return (
    <div class="stack">
      <div class="tool">
        <Tabs
          prefix={PREFIX}
          label={ui.tabsLabel}
          tabs={tabs}
          value={tab}
          onChange={(id) => setTab(id as TabId)}
        />
        {TAB_IDS.map((id) => (
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          <div
            key={id}
            role="tabpanel"
            id={panelId(PREFIX, id)}
            aria-labelledby={tabId(PREFIX, id)}
            hidden={tab !== id}
            tabIndex={0}
            class="tabpanel"
          >
            {/* Le testeur reste monté (caché) pour garder sa saisie quand on passe par l'onglet Générer. */}
            {id === 'test' ? (
              <TestPanel ui={ui} lang={lang} draft={draft} />
            ) : (
              tab === id && (
                <GeneratePanel
                  ui={ui}
                  onSend={(next) => {
                    setDraft(next);
                    setTab('test');
                    requestAnimationFrame(() => document.getElementById('rx-pattern')?.focus());
                  }}
                />
              )
            )}
          </div>
        ))}
      </div>
      <p class="tool-note">{ui.privacy}</p>
    </div>
  );
}
