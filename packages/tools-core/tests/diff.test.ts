import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  blocksOf,
  decodeText,
  diffTexts,
  diffWords,
  eolOf,
  hasInvisible,
  revealInvisible,
  splitLines,
  toPatch,
  type TextDiff,
} from '../src/diff.js';

/** Générateur pseudo-aléatoire à graine : les cas sont variés mais toujours les mêmes. */
function random(seed: number) {
  let s = seed;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * n);
  };
}
/** Longueur de la plus longue sous-suite commune, calcul de référence (tableau complet). */
function lcs(a: string[], b: string[]): number {
  const t = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );
  for (let i = 1; i <= a.length; i += 1)
    for (let j = 1; j <= b.length; j += 1)
      t[i]![j] =
        a[i - 1] === b[j - 1] ? t[i - 1]![j - 1]! + 1 : Math.max(t[i - 1]![j]!, t[i]![j - 1]!);
  return t[a.length]![b.length]!;
}
/** Le résultat couvre chaque ligne une fois, dans l'ordre, et « same » ne relie que des lignes égales. */
function checkCoverage(d: TextDiff) {
  const side = (k: 'a' | 'b') => d.rows.map((r) => r[k]).filter((x) => x !== null);
  expect(side('a')).toEqual(d.a.map((_, i) => i));
  expect(side('b')).toEqual(d.b.map((_, i) => i));
  for (const r of d.rows) if (r.kind === 'same') expect(d.a[r.a!]).toBe(d.b[r.b!]);
}
const kinds = (d: TextDiff) => d.rows.map((r) => `${r.kind} ${r.a ?? '-'} ${r.b ?? '-'}`);

describe('diffTexts', () => {
  it('textes identiques, vides, ou d’un seul côté', () => {
    expect(diffTexts('a\nb\n', 'a\nb\n')).toMatchObject({ changed: 0, added: 0, removed: 0 });
    expect(diffTexts('', '').rows).toEqual([]);
    expect(diffTexts('', 'a\nb')).toMatchObject({ added: 2, removed: 0 });
    expect(diffTexts('a\n\nb', '')).toMatchObject({ added: 0, removed: 3 });
  });
  it('relie une ligne modifiée à celle qui lui ressemble, pas à celle du même rang', () => {
    const d = diffTexts('début\nport: 80 tcp\nfin', 'début\nnouvelle option\nport: 443 tcp\nfin');
    expect(kinds(d)).toEqual(['same 0 0', 'other - 1', 'changed 1 2', 'same 2 3']);
    expect(d).toMatchObject({ changed: 1, added: 1, removed: 0 });
  });
  it('deux lignes sans rapport : une suppression et un ajout, côte à côte', () => {
    const d = diffTexts('bonjour', 'xyz 123');
    expect(kinds(d)).toEqual(['other 0 0']);
    expect(d).toMatchObject({ changed: 0, added: 1, removed: 1 });
  });
  it('ignore la casse et les espaces seulement si on le demande', () => {
    expect(diffTexts('Port  80 ', 'port 80').changed).toBe(1);
    const d = diffTexts('Port \t80 ', 'port 80', { ignoreCase: true, ignoreSpaces: true });
    expect(kinds(d)).toEqual(['same 0 0']);
    expect(diffTexts('a b', 'ab', { ignoreSpaces: true }).rows[0]?.kind).not.toBe('same');
  });
  it('compte les différences que l’œil ne voit pas', () => {
    const nbsp = diffTexts(
      'prix 10 €\nmot de passe\nété\nfin',
      'prix 10\u00a0€\nmot\u200b de passe\nété'.normalize('NFD') + '\nfin ',
    );
    expect(nbsp).toMatchObject({ changed: 4, invisible: 4 });
    expect(diffTexts('port 80', 'port 81')).toMatchObject({ changed: 1, invisible: 0 });
  });
  it('les fins de ligne Windows, Unix et Mac sont équivalentes', () => {
    expect(diffTexts('a\r\nb\rc\n', 'a\nb\nc\n').rows.every((r) => r.kind === 'same')).toBe(true);
    expect(diffTexts('a\n', 'a').finalNewline).toEqual([true, false]);
  });
  it('est minimal et complet sur des textes aléatoires', () => {
    const rnd = random(7);
    for (let n = 0; n < 400; n += 1) {
      const text = () =>
        Array.from({ length: rnd(14) }, () => 'abcde'[rnd(2 + (n % 4))]).join('\n');
      const d = diffTexts(text(), text());
      checkCoverage(d);
      expect(d.rows.filter((r) => r.kind === 'same')).toHaveLength(lcs(d.a, d.b));
      expect(d.approximate).toBe(false);
    }
  });
  it('gros textes très différents : rapide, complet, signalé comme approché', () => {
    const rnd = random(3);
    const text = () => Array.from({ length: 30_000 }, () => `ligne ${rnd(2000)}`).join('\n');
    const started = performance.now();
    const d = diffTexts(text(), text());
    expect(performance.now() - started).toBeLessThan(8000);
    expect(d.approximate).toBe(true);
    checkCoverage(d);
  }, 20_000);
  it('gros texte peu modifié : exact', () => {
    const lines = Array.from({ length: 50_000 }, (_, i) => `ligne numéro ${i}`);
    const edited = lines.map((l, i) => (i % 5000 === 7 ? `${l} modifiée` : l));
    edited.splice(20_000, 3);
    const d = diffTexts(lines.join('\n'), edited.join('\n'));
    expect(d).toMatchObject({ changed: 10, added: 0, removed: 3, approximate: false });
  });
});

describe('diffWords', () => {
  const show = (s: { text: string; changed: boolean }[]) =>
    s.map((x) => (x.changed ? `[${x.text}]` : x.text)).join('');
  it('isole les mots modifiés', () => {
    const d = diffWords('port: 80 (tcp)', 'port: 443 (tcp)');
    expect(show(d.a)).toBe('port: [80] (tcp)');
    expect(show(d.b)).toBe('port: [443] (tcp)');
  });
  it('suit les options, et reconstruit toujours la ligne', () => {
    expect(show(diffWords('Le  Port', 'le port', { ignoreCase: true, ignoreSpaces: true }).a)).toBe(
      'Le  Port',
    );
    const d = diffWords('é😀 a\tb', 'e😀 a b');
    expect(d.a.map((s) => s.text).join('')).toBe('é😀 a\tb');
    expect(show(d.b)).toBe('[e]😀 a[ ]b');
  });
  it('une ligne énorme n’est pas découpée', () => {
    const d = diffWords('a '.repeat(9000), 'b '.repeat(10));
    expect(d.a).toHaveLength(1);
  });
  it('montre les caractères invisibles', () => {
    expect(revealInvisible('a \u00a0\u200b\t')).toBe('a·[U+00A0][U+200B]→\t');
    expect(revealInvisible('e\u0301')).toBe('e[U+0301]');
    expect(['a b', 'é', 'a\u00a0b', 'e\u0301', '\t'].map(hasInvisible)).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
  });
});

describe('blocksOf', () => {
  it('replie les longues parties identiques et garde trois lignes de contexte', () => {
    const lines = Array.from({ length: 30 }, (_, i) => `l${i}`);
    const edited = [...lines];
    edited[15] = 'xx';
    const { rows } = diffTexts(lines.join('\n'), edited.join('\n'));
    expect(blocksOf(rows)).toEqual([
      { type: 'gap', from: 0, to: 12 },
      { type: 'rows', from: 12, to: 15, diff: false },
      { type: 'rows', from: 15, to: 16, diff: true },
      { type: 'rows', from: 16, to: 19, diff: false },
      { type: 'gap', from: 19, to: 30 },
    ]);
  });
  it('ne replie pas une seule ligne', () => {
    const { rows } = diffTexts('a\n1\n2\n3\n4\n5\n6\n7\nb', 'c\n1\n2\n3\n4\n5\n6\n7\nd');
    expect(blocksOf(rows).some((b) => b.type === 'gap')).toBe(false);
  });
});

describe('toPatch', () => {
  it('écrit un correctif lisible', () => {
    expect(toPatch(diffTexts('a\nb\nc\n', 'a\nB x\nc\n'), 'f', 'f')).toBe(
      '--- a/f\n+++ b/f\n@@ -1,3 +1,3 @@\n a\n-b\n+B x\n c\n',
    );
    expect(toPatch(diffTexts('a\n', 'a\n'), 'f', 'f')).toBe('');
  });
  it('est accepté par « git apply » et redonne le second texte', () => {
    const dir = mkdtempSync(join(tmpdir(), 'diff-'));
    const rnd = random(11);
    try {
      for (let n = 0; n < 12; n += 1) {
        const text = () =>
          Array.from({ length: 5 + rnd(40) }, () => `mot${rnd(12)}`).join('\n') +
          (rnd(2) ? '\n' : '');
        const [a, b] = n === 0 ? ['x\ny', 'x\ny\n'] : [text(), text()];
        writeFileSync(join(dir, 'f'), a!);
        writeFileSync(join(dir, 'p'), toPatch(diffTexts(a!, b!), 'f', 'f'));
        execFileSync('git', ['-c', 'core.autocrlf=false', 'apply', '--whitespace=nowarn', 'p'], {
          cwd: dir,
          stdio: 'pipe',
        });
        expect(readFileSync(join(dir, 'f'), 'utf8')).toBe(b);
      }
    } finally {
      rmSync(dir, { recursive: true });
    }
  }, 30_000);
});

describe('lecture de fichiers', () => {
  it('reconnaît les encodages et refuse le binaire', () => {
    const utf8 = new TextEncoder().encode('été');
    expect(decodeText(utf8)).toEqual({ text: 'été', encoding: 'utf-8' });
    expect(decodeText(Uint8Array.of(0xef, 0xbb, 0xbf, ...utf8))).toEqual({
      text: 'été',
      encoding: 'utf-8-bom',
    });
    expect(decodeText(Uint8Array.of(0xe9, 0x74, 0xe9))).toEqual({
      text: 'été',
      encoding: 'windows-1252',
    });
    expect(decodeText(Uint8Array.of(0xff, 0xfe, 0xe9, 0))).toEqual({
      text: 'é',
      encoding: 'utf-16le',
    });
    expect(decodeText(Uint8Array.of(0xfe, 0xff, 0, 0xe9))).toEqual({
      text: 'é',
      encoding: 'utf-16be',
    });
    expect(decodeText(Uint8Array.of(0x89, 0x50, 0, 1))).toBeNull();
  });
  it('reconnaît les fins de ligne', () => {
    expect(['a', 'a\nb', 'a\r\nb', 'a\rb', 'a\r\nb\n'].map(eolOf)).toEqual([
      'none',
      'lf',
      'crlf',
      'cr',
      'mixed',
    ]);
    expect(splitLines('a\n\n')).toEqual({ lines: ['a', ''], finalNewline: true });
  });
});
