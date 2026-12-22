import { crackSeconds, strengthOf } from '@grichard/tools-core/password';
import { analysePassword, ATTACKS, type AdviceCode } from '@grichard/tools-core/password-strength';
import { pwnedCount } from '@grichard/tools-core/pwned';
import { Eye, EyeOff } from 'lucide-preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { formatDuration } from '../password/duration';
import { PASSWORD } from '../password/text';
import Button from '../ui/Button';
import { Check } from '../ui/Choice';
import Field from '../ui/Field';
import Finding from '../ui/Finding';
import { useDebounced } from '../ui/hooks';
import Rows from '../ui/Rows';
import { PASSWORD_STRENGTH } from './text';

const EXAMPLES: Record<Lang, string[]> = {
  fr: ['Printemps2026!', 'P@ssw0rd', 'verglas-tambour-oseille-crayon-mustang-iglou'],
  en: ['Summer2026!', 'P@ssw0rd', 'walnut-tractor-velvet-pebble-harbor-cactus'],
};
const SEVERE: AdviceCode[] = ['common', 'tooShort'];
const ATTACK_KEYS = ['throttled', 'slowHash', 'fastHash'] as const;

type LeakState = 'idle' | 'checking' | 'error' | number;
const LEAK_TIMEOUT_MS = 10_000;

/** Recherche dans les fuites connues : rien ne part sans la case cochée, puis un clic, pour chaque mot de passe. */
function LeakCheck({ lang, password }: { lang: Lang; password: string }) {
  const { leak: l, status } = PASSWORD_STRENGTH[lang].ui;
  const [allowed, setAllowed] = useState(false);
  const [state, setState] = useState<LeakState>('idle');
  const pending = useRef<AbortController | null>(null);

  // Un résultat ne vaut que pour le mot de passe recherché : toute modification l'efface et coupe la recherche en cours
  useEffect(() => {
    setState('idle');
    return () => pending.current?.abort();
  }, [password, allowed]);

  const search = async () => {
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => {
      controller.abort();
      setState('error');
    }, LEAK_TIMEOUT_MS);
    setState('checking');
    try {
      const count = await pwnedCount(password, { signal: controller.signal });
      if (!controller.signal.aborted) setState(count);
    } catch {
      if (!controller.signal.aborted) setState('error');
    } finally {
      clearTimeout(timer);
    }
  };

  const result =
    state === 'error'
      ? { severity: 'warn' as const, ...l.error }
      : typeof state === 'number'
        ? state > 0
          ? { severity: 'error' as const, ...l.found(state) }
          : { severity: 'ok' as const, ...l.absent }
        : undefined;

  return (
    <>
      <h3>{l.title}</h3>
      <Check checked={allowed} onChange={setAllowed}>
        {l.option}
      </Check>
      <p class="tool-note">{l.explain}</p>
      {allowed && (
        <div class="row-actions">
          <Button onClick={search} loading={state === 'checking'}>
            {state === 'checking' ? l.checking : l.check}
          </Button>
        </div>
      )}
      <div role="status">
        {result && (
          <ul class="findings" role="list">
            <Finding
              finding={{ code: 'leak', severity: result.severity, params: {} }}
              describe={() => ({ title: result.title, detail: result.detail, fix: '' })}
              statusLabels={status}
              fixLabel=""
            />
          </ul>
        )}
      </div>
    </>
  );
}

/** Testeur de mot de passe : l'analyse est locale, la saisie n'est ni envoyée ni enregistrée. */
export default function PasswordStrength({
  lang,
  generatorPath,
}: {
  lang: Lang;
  generatorPath: string;
}) {
  const ui = PASSWORD_STRENGTH[lang].ui;
  const f = ui.form;
  const r = ui.result;
  const durations = PASSWORD[lang].ui.result.durations;
  const [password, setPassword] = useState('');
  const [related, setRelated] = useState('');
  const [visible, setVisible] = useState(false);

  // Reprend ce qui a été tapé avant le chargement du script (connexion lente)
  useEffect(() => {
    const typed = (id: string) =>
      (document.getElementById(id) as HTMLInputElement | null)?.value ?? '';
    setPassword((current) => current || typed('ps-password'));
    setRelated((current) => current || typed('ps-related'));
  }, []);

  const report = useMemo(() => analysePassword(password, related), [password, related]);
  const level = strengthOf(report.bits);
  const verdict = password
    ? `${r.strength} : ${r.strengths[level]}. ${r.summary(report.length, Math.round(report.bits))}`
    : '';
  // Annonce aux lecteurs d'écran : après une pause dans la frappe, pas à chaque caractère
  const announced = useDebounced(verdict, 800);
  const strongEnough = level === 'good' || level === 'strong';

  return (
    <div class="stack">
      <div class="tool">
        <div class="form-row form-row-2">
          <Field
            id="ps-password"
            label={f.password}
            hint={f.hint}
            type={visible ? 'text' : 'password'}
            value={password}
            onInput={(e) => setPassword(e.currentTarget.value)}
            autocomplete="off"
            autocapitalize="none"
            spellcheck={false}
            class="mono"
          />
          <Field
            id="ps-related"
            label={f.related}
            hint={f.relatedHint}
            placeholder={f.relatedPlaceholder}
            value={related}
            onInput={(e) => setRelated(e.currentTarget.value)}
            autocomplete="off"
            autocapitalize="none"
            spellcheck={false}
          />
        </div>
        <div class="row-actions">
          <Button onClick={() => setVisible((v) => !v)}>
            {visible ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}{' '}
            {visible ? f.hide : f.show}
          </Button>
          <span class="tool-note">{f.examples}</span>
          {EXAMPLES[lang].map((example) => (
            <button
              key={example}
              type="button"
              class="link-button mono ps-example"
              onClick={() => {
                setPassword(example);
                setVisible(true);
              }}
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <div role="status" aria-live="polite" class="visually-hidden">
        {announced}
      </div>

      {password && (
        <div class="tool">
          <h2>{r.title}</h2>
          <div class="stack strength">
            <p>
              <strong>
                {r.strength} : {r.strengths[level]}
              </strong>{' '}
              · {r.summary(report.length, Math.round(report.bits))}
            </p>
            <div class="meter" aria-hidden="true">
              <div class={`meter-bar meter-${level}`} />
            </div>
          </div>

          <h3>{r.timesTitle}</h3>
          <Rows
            rows={ATTACK_KEYS.map((key) => [
              r.times[key],
              formatDuration(crackSeconds(report.bits, ATTACKS[key]), durations),
            ])}
          />
          <p class="tool-note">{r.timesNote}</p>

          {report.advice.length > 0 && (
            <>
              <h3>{r.adviceTitle}</h3>
              <ul class="findings" role="list">
                {report.advice.map((code) => (
                  <Finding
                    key={code}
                    finding={{
                      code,
                      severity:
                        code === 'good'
                          ? 'ok'
                          : SEVERE.includes(code)
                            ? 'error'
                            : strongEnough
                              ? 'info'
                              : 'warn',
                      params: {},
                    }}
                    describe={() => ({ ...ui.advice[code], fix: '' })}
                    statusLabels={ui.status}
                    fixLabel=""
                  />
                ))}
              </ul>
            </>
          )}

          <h3>{r.partsTitle}</h3>
          <ol class="ps-parts" role="list">
            {report.segments.map((s) => (
              <li key={s.start}>
                {visible ? (
                  <code class="mono">{s.token}</code>
                ) : (
                  <span>{r.position(s.start, s.end)}</span>
                )}
                <span>
                  {r.kinds[s.kind]}
                  {s.disguised && ` (${r.disguised})`}
                </span>
                <span class="tool-note">
                  {Math.round(s.bits)} {r.bits(Math.round(s.bits))}
                </span>
              </li>
            ))}
          </ol>
          <p class="tool-note">{r.limit}</p>

          <LeakCheck lang={lang} password={password} />
          {!strongEnough && (
            <p>
              <a href={generatorPath}>{r.generator}</a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
