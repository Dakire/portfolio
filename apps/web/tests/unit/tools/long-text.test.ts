import { describe, expect, it } from 'vitest';
import { startOf } from '../../../src/tools/ui/longText';

const lines = (n: number, text = 'ab') => Array.from({ length: n }, () => text).join('\n');

describe('début affiché d’un long texte', () => {
  it('garde entier un texte assez court, retour final compris', () => {
    for (const text of ['', 'a', lines(3000), `${lines(3000)}\n`])
      expect(startOf(text, 100_000)).toBe(text);
  });
  it('coupe après 3 000 lignes, même très courtes', () => {
    expect(startOf(lines(3001), 100_000)).toBe(lines(3000));
    expect(startOf('\n'.repeat(50_000), 100_000)).toHaveLength(2999);
  });
  it('coupe à la taille demandée, en fin de ligne si possible', () => {
    expect(startOf(lines(10, 'x'.repeat(9)), 35)).toBe(lines(3, 'x'.repeat(9)));
    expect(startOf('y'.repeat(50), 35)).toBe('y'.repeat(35));
  });
});
