import { describe, expect, it } from 'vitest';
import { frSpaces, titleSegments } from '../../src/lib/typo';

describe('titleSegments', () => {
  it('garde entier un composé à trait d’union suivi d’un chiffre', () => {
    expect(titleSegments('Fin de P-256 : Chrome')).toEqual([
      { text: 'Fin de ', keep: false },
      { text: 'P-256', keep: true },
      { text: '\u00a0: Chrome', keep: false },
    ]);
    expect(titleSegments('Java (CVE-2026-114938)').map((s) => s.keep)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('laisse un titre sans composé intact', () => {
    expect(titleSegments('Plug-in et mise à jour')).toEqual([
      { text: 'Plug-in et mise à jour', keep: false },
    ]);
  });
});

describe('frSpaces', () => {
  it('colle la ponctuation haute et les guillemets au mot voisin', () => {
    expect(frSpaces('Google Workspace) : je les \u00ab installe \u00bb !')).toBe(
      'Google Workspace)\u00a0: je les \u00ab\u00a0installe\u00a0\u00bb\u00a0!',
    );
  });
});
