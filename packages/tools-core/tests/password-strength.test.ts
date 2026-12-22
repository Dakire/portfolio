import { describe, expect, it } from 'vitest';
import { generatePassword, generatePronounceable, strengthOf } from '../src/password.js';
import { analysePassword, MAX_ANALYSED, type Segment } from '../src/password-strength.js';

const level = (p: string, related?: string) => strengthOf(analysePassword(p, related).bits);
const kinds = (p: string, related?: string) =>
  analysePassword(p, related).segments.map((s: Segment) => s.kind);

describe('analysePassword', () => {
  it('accepte une saisie vide', () => {
    expect(analysePassword('')).toEqual({ length: 0, bits: 0, segments: [], advice: ['empty'] });
  });

  it.each([
    ['password', ['common']],
    ['P@ssw0rd', ['common']],
    ['MotDePasse', ['common']],
    ['drowssap', ['common']],
    ['12345678', ['sequence']],
    ['azertyui', ['keyboard']],
    ['1qaz2wsx', ['keyboard']],
    ['aaaaaaaa', ['repeat']],
    ['14071989', ['date']],
    ['1989-07-14', ['date']],
  ])('reconnaît %s et le juge très faible', (password, expected) => {
    expect(kinds(password)).toEqual(expected);
    expect(level(password)).toBe('veryWeak');
  });

  it.each(['Printemps2026!', 'Camille1987!', 'Azerty123!', 'Bienvenue2026', 'Été2026!'])(
    '%s respecte les règles de complexité mais reste faible',
    (password) => {
      expect(['veryWeak', 'weak']).toContain(level(password));
      expect(analysePassword(password).advice).toContain('words');
    },
  );

  it('signale une année ou une date', () => {
    expect(analysePassword('Printemps2026!').advice).toContain('dates');
    expect(analysePassword('zk14/07/1989').advice).toContain('dates');
  });

  it('signale les substitutions et le mot écrit à l’envers', () => {
    expect(analysePassword('B1envenue').advice).toContain('substitutions');
    expect(analysePassword('ruojnob').segments[0]).toMatchObject({
      kind: 'common',
      disguised: true,
    });
  });

  it('tient compte des mots liés à la personne', () => {
    const without = analysePassword('Zorglub-Tech').bits;
    const report = analysePassword('Zorglub-Tech', 'Zorglub, zorglub.example');
    expect(report.bits).toBeLessThan(without);
    expect(report.advice).toContain('context');
  });

  it('compte une phrase de passe mot par mot', () => {
    const words = 'verglas-tambour-oseille-crayon-mustang-iglou';
    const { bits, segments } = analysePassword(words);
    expect(segments.filter((s) => s.kind === 'passphrase')).toHaveLength(6);
    expect(bits).toBeGreaterThan(77);
    expect(bits).toBeLessThan(110);
  });

  it('juge excellents les mots de passe du générateur, jamais au-dessus de la force brute', () => {
    for (let i = 0; i < 200; i += 1) {
      const p = generatePassword({ length: 20, symbols: true });
      const { bits } = analysePassword(p);
      expect(strengthOf(bits)).toBe('strong');
      expect(bits).toBeLessThanOrEqual(20 * Math.log2(95) + 1e-9);
      expect(level(generatePronounceable({ separator: '-' }))).not.toBe('veryWeak');
    }
  });

  it('les morceaux recouvrent le mot de passe sans trou, leur somme donne le total', () => {
    for (const p of ['Marseille13!aaa2024zq', 'été🙂été🙂soleil', 'xx abc azerty 01/02/2003']) {
      const { segments, bits } = analysePassword(p);
      expect(segments.map((s) => s.token).join('')).toBe(p);
      expect(segments.reduce((n, s) => n + s.bits, 0)).toBeCloseTo(bits, 6);
    }
  });

  it('allonger au hasard n’affaiblit pas, et une saisie énorme reste rapide', () => {
    expect(analysePassword('kV9#tq').bits).toBeLessThan(analysePassword('kV9#tqL2').bits);
    const start = performance.now();
    const report = analysePassword('ab'.repeat(5000));
    expect(performance.now() - start).toBeLessThan(500);
    expect(report.length).toBe(10_000);
    expect(report.segments.at(-1)?.end).toBe(MAX_ANALYSED);
  });
});
