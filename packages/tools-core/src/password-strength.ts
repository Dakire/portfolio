// Estimation de la force d'un mot de passe choisi par une personne : on cherche la façon la moins coûteuse de le deviner.
// Le mot de passe est découpé en morceaux devinables (mots, suites, touches voisines, répétitions, dates) et en caractères
// à trouver par force brute ; le découpage retenu est celui dont le coût total, en bits, est le plus faible.
// Fonctions pures : rien n'est stocké ni envoyé.
import { COMMON, NAMES, WORDS } from './password-words.js';

export type MatchKind =
  | 'common'
  | 'word'
  | 'name'
  | 'context'
  | 'sequence'
  | 'keyboard'
  | 'repeat'
  | 'date'
  | 'year'
  | 'passphrase';
export type AdviceCode =
  | 'empty'
  | 'common'
  | 'tooShort'
  | 'short'
  | 'words'
  | 'context'
  | 'patterns'
  | 'dates'
  | 'shape'
  | 'substitutions'
  | 'good';

export interface Segment {
  kind: MatchKind | 'random';
  start: number;
  /** Fin exclue. */
  end: number;
  token: string;
  bits: number;
  /** Mot reconnu malgré des substitutions (« @ » pour « a ») ou écrit à l'envers. */
  disguised?: boolean;
}
export interface StrengthReport {
  length: number;
  bits: number;
  segments: Segment[];
  advice: AdviceCode[];
}

/** Au-delà, la fin n'est plus analysée : la force est déjà acquise et la page reste fluide. */
export const MAX_ANALYSED = 128;
/** Taille de liste usuelle des phrases de passe tirées aux dés (7 776 mots). */
const PASSPHRASE_BITS = Math.log2(7776);

interface Entry {
  kind: 'common' | 'word' | 'name' | 'context';
  bits: number;
}
const DICTIONARY = new Map<string, Entry>();
NAMES.forEach((w) => DICTIONARY.set(w, { kind: 'name', bits: 9 }));
WORDS.forEach((w) => DICTIONARY.set(w, { kind: 'word', bits: 11 }));
COMMON.forEach((w, i) => DICTIONARY.set(w, { kind: 'common', bits: Math.log2(i + 2) }));

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
  '€': 'e',
};
/** Une lettre de base par unité : les positions restent celles du mot de passe. */
const fold = (c: string): string =>
  c.normalize('NFD').charAt(0).toLowerCase().charAt(0) || c.charAt(0);
const reverse = (s: string): string => [...s].reverse().join('');

const ROWS = [
  'azertyuiop',
  'qsdfghjklm',
  'wxcvbn',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '&é"\'(-è_çà',
  '!@#$%^&*()',
  '1qaz2wsx3edc4rfv5tgb6yhn7ujm',
  '1aqw2zsx3edc4rfv5tgb6yhn',
];
const TRACKS = ROWS.flatMap((row) => [row, reverse(row)]);

/** Coût d'un caractère deviné au hasard, d'après les familles de caractères présentes. */
export function charBits(password: string): number {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[ -/:-@[-`{-~]/.test(password)) pool += 33;
  if (/[^ -~]/.test(password)) pool += 60;
  return pool ? Math.log2(pool) : 0;
}

const caseBits = (token: string): number => {
  const letters = token.replace(/[^\p{L}]/gu, '');
  if (!letters || letters === letters.toLowerCase()) return 0;
  const usual =
    letters === letters.toUpperCase() || letters.slice(1) === letters.slice(1).toLowerCase();
  return usual ? 1 : 3;
};

function dictionaryMatches(password: string, context: Map<string, Entry>): Segment[] {
  const plain = [...Array(password.length).keys()].map((i) => fold(password.charAt(i))).join('');
  const leet = plain.replace(/[0134578@$!€]/g, (c) => LEET[c] ?? c);
  const forms: { text: string; extra: number }[] = [{ text: plain, extra: 0 }];
  if (leet !== plain) {
    forms.push({ text: leet, extra: 1 });
    // « 1 » et « ! » remplacent aussi un « l »
    forms.push({
      text: plain.replace(/[1!]/g, 'l').replace(/[034578@$€]/g, (c) => LEET[c] ?? c),
      extra: 1,
    });
  }
  const out: Segment[] = [];
  for (let start = 0; start < password.length; start += 1)
    for (let end = start + 3; end <= Math.min(password.length, start + 24); end += 1) {
      const token = password.slice(start, end);
      for (const { text, extra } of forms) {
        const word = text.slice(start, end);
        const direct = context.get(word) ?? DICTIONARY.get(word);
        const hit = direct ?? context.get(reverse(word)) ?? DICTIONARY.get(reverse(word));
        if (!hit) continue;
        const disguised = extra > 0 || !direct;
        out.push({
          kind: hit.kind,
          start,
          end,
          token,
          bits: hit.bits + caseBits(token) + extra + (direct ? 0 : 1),
          ...(disguised ? { disguised } : {}),
        });
        break;
      }
    }
  return out;
}

function trackMatches(password: string): Segment[] {
  const text = password.toLowerCase();
  const out: Segment[] = [];
  // Suites de l'alphabet ou de chiffres, dans les deux sens
  for (let start = 0; start < text.length - 2; start += 1) {
    const step = text.charCodeAt(start + 1) - text.charCodeAt(start);
    if (Math.abs(step) !== 1) continue;
    const family = /[a-z]/.test(text.charAt(start)) ? /[a-z]/ : /[0-9]/;
    let end = start;
    while (
      end < text.length &&
      family.test(text.charAt(end)) &&
      (end === start || text.charCodeAt(end) - text.charCodeAt(end - 1) === step)
    )
      end += 1;
    if (end - start >= 3)
      out.push({
        kind: 'sequence',
        start,
        end,
        token: password.slice(start, end),
        bits: 3 + Math.log2(end - start) + caseBits(password.slice(start, end)),
      });
  }
  // Touches voisines (AZERTY et QWERTY)
  for (let start = 0; start < text.length - 3; start += 1) {
    let end = 0;
    for (let e = start + 4; e <= text.length; e += 1) {
      if (!TRACKS.some((track) => track.includes(text.slice(start, e)))) break;
      end = e;
    }
    if (end)
      out.push({
        kind: 'keyboard',
        start,
        end,
        token: password.slice(start, end),
        bits: 5 + Math.log2(end - start) + caseBits(password.slice(start, end)),
      });
  }
  return out;
}

const validDate = (d: string, m: string): boolean =>
  Number(d) >= 1 && Number(d) <= 31 && Number(m) >= 1 && Number(m) <= 12;

function dateMatches(password: string): Segment[] {
  const out: Segment[] = [];
  const push = (kind: 'date' | 'year', start: number, token: string, bits: number) =>
    out.push({ kind, start, end: start + token.length, token, bits });
  for (let i = 0; i < password.length; i += 1) {
    const rest = password.slice(i);
    const year = /^(?:19[4-9]\d|20[0-3]\d)/.exec(rest);
    if (year) push('year', i, year[0], Math.log2(100));
    // JJMMAAAA, JJ/MM/AA… (jour et mois dans un ordre ou dans l'autre), puis AAAA-MM-JJ
    const day = /^(\d{1,2})([-/. ]?)(\d{1,2})\2((?:19|20)\d{2}|\d{2})/.exec(rest);
    if (day && day[0].length >= 6 && (validDate(day[1]!, day[3]!) || validDate(day[3]!, day[1]!)))
      push('date', i, day[0], Math.log2(365 * 100));
    const iso = /^(?:19|20)\d{2}([-/. ]?)(\d{2})\1(\d{2})/.exec(rest);
    if (iso && validDate(iso[3]!, iso[2]!)) push('date', i, iso[0], Math.log2(365 * 100));
  }
  return out;
}

/** Trois mots ou plus séparés : une phrase de passe se devine mot par mot, pas lettre par lettre. */
function passphraseMatches(password: string): Segment[] {
  const runs = [...password.matchAll(/\p{L}+/gu)];
  const words = runs.filter(
    ({ 0: w }) => w.length >= 3 && w.length <= 14 && w.slice(1) === w.slice(1).toLowerCase(),
  );
  if (words.length < 3 || words.length !== runs.length) return [];
  return words.map((m) => ({
    kind: 'passphrase' as const,
    start: m.index,
    end: m.index + m[0].length,
    token: m[0],
    bits: PASSPHRASE_BITS,
  }));
}

function repeatMatches(password: string, context: Map<string, Entry>): Segment[] {
  const out: Segment[] = [];
  for (let start = 0; start < password.length - 2; start += 1)
    for (let size = 1; start + size * 2 <= password.length && size <= 32; size += 1) {
      const unit = password.slice(start, start + size);
      let end = start + size;
      while (password.startsWith(unit, end)) end += size;
      const count = (end - start) / size;
      if (count < 2 || end - start < (size === 1 ? 3 : 4)) continue;
      const bits = split(unit, charBits(password), context).bits + Math.log2(count);
      out.push({ kind: 'repeat', start, end, token: password.slice(start, end), bits });
      break; // la plus petite unité suffit
    }
  return out;
}

/** Découpage de coût minimal (programmation dynamique sur la position de fin). */
function split(
  password: string,
  perChar: number,
  context: Map<string, Entry>,
): { bits: number; segments: Segment[] } {
  const matches = [
    ...dictionaryMatches(password, context),
    ...trackMatches(password),
    ...dateMatches(password),
    ...passphraseMatches(password),
    ...repeatMatches(password, context),
  ];
  const byEnd = new Map<number, Segment[]>();
  for (const m of matches) byEnd.set(m.end, [...(byEnd.get(m.end) ?? []), m]);
  const cost = [0];
  const from: (Segment | undefined)[] = [undefined];
  for (let end = 1; end <= password.length; end += 1) {
    let best = (cost[end - 1] ?? 0) + perChar;
    let chosen: Segment | undefined;
    for (const m of byEnd.get(end) ?? []) {
      const total = (cost[m.start] ?? 0) + m.bits;
      if (total < best) {
        best = total;
        chosen = m;
      }
    }
    cost[end] = best;
    from[end] = chosen;
  }
  const segments: Segment[] = [];
  for (let end = password.length; end > 0;) {
    const m = from[end];
    const next = segments[0];
    if (m) segments.unshift(m);
    else if (next?.kind === 'random') {
      next.start -= 1;
      next.token = password.slice(next.start, next.end);
      next.bits += perChar;
    } else
      segments.unshift({
        kind: 'random',
        start: end - 1,
        end,
        token: password.slice(end - 1, end),
        bits: perChar,
      });
    end = m ? m.start : end - 1;
  }
  return { bits: cost[password.length] ?? 0, segments };
}

/** Forme la plus courante des mots de passe imposés : majuscule, minuscules, chiffres, symbole final. */
const SHAPE = /^\p{Lu}\p{Ll}+\d{1,4}[^\p{L}\d]{0,2}$/u;
const shapeBits = (password: string): number =>
  [...password].reduce(
    (sum, c) => sum + Math.log2(/\p{L}/u.test(c) ? 26 : /\d/.test(c) ? 10 : 33),
    1,
  );

/**
 * Analyse un mot de passe. `related` : mots liés à la personne ou au service (nom, société, site), que l'attaquant essaiera.
 */
export function analysePassword(password: string, related = ''): StrengthReport {
  const length = [...password].length;
  if (!password) return { length: 0, bits: 0, segments: [], advice: ['empty'] };
  const context = new Map<string, Entry>();
  for (const word of related.split(/[^\p{L}\d]+/u)) {
    const key = [...word].map(fold).join('');
    if (key.length >= 3) context.set(key, { kind: 'context', bits: 4 });
  }
  const text = password.slice(0, MAX_ANALYSED);
  const { bits: found, segments } = split(text, charBits(text), context);
  const shaped = SHAPE.test(password);
  const bits = shaped ? Math.min(found, shapeBits(password)) : found;

  const has = (...kinds: Segment['kind'][]) => segments.some((s) => kinds.includes(s.kind));
  const advice: AdviceCode[] = [];
  if (segments.length === 1 && has('common')) advice.push('common');
  if (length < 8) advice.push('tooShort');
  else if (length < 15) advice.push('short');
  if (has('context')) advice.push('context');
  if (!advice.includes('common') && has('common', 'word', 'name')) advice.push('words');
  if (has('sequence', 'keyboard', 'repeat')) advice.push('patterns');
  if (has('date', 'year')) advice.push('dates');
  if (shaped) advice.push('shape');
  if (segments.some((s) => s.disguised)) advice.push('substitutions');
  if (bits >= 80) advice.unshift('good');
  return { length, bits, segments, advice };
}

/** Essais par seconde selon la situation : des ordres de grandeur, pas des mesures. */
export const ATTACKS = {
  /** Page de connexion qui limite les essais (100 par heure). */
  throttled: 100 / 3600,
  /** Base volée, mots de passe protégés par un hachage lent (bcrypt, Argon2). */
  slowHash: 1e4,
  /** Base volée, hachage rapide (MD5, NTLM) sur une carte graphique. */
  fastHash: 1e10,
} as const;
