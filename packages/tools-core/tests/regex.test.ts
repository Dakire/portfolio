import { describe, expect, it } from 'vitest';
import { tokenize } from '../src/regex/explain';
import { PRESETS, inferFromExamples, presetPattern } from '../src/regex/generate';
import {
  compile,
  escapeRegex,
  findMatches,
  normalizeFlags,
  replaceAll,
  toJsLiteral,
  toPhp,
} from '../src/regex/match';

const re = (pattern: string, flags = '') => {
  const c = compile(pattern, flags);
  if (!c.ok) throw new Error(c.error);
  return c.regex;
};

describe('testeur', () => {
  it('normalise les drapeaux', () => {
    expect(normalizeFlags('gigx')).toBe('gi');
    expect(normalizeFlags('uv')).toBe('v');
    expect(normalizeFlags('mgs')).toBe('gms');
  });

  it('signale une expression invalide', () => {
    const c = compile('(abc', '');
    expect(c.ok).toBe(false);
    expect(c.ok ? '' : c.error).not.toBe('');
  });

  it('trouve toutes les correspondances avec leurs groupes', () => {
    const { matches, truncated } = findMatches(
      re('(?<user>\\w+)@(\\w+)\\.fr', 'g'),
      'a@b.fr, cc@dd.fr',
    );
    expect(truncated).toBe(false);
    expect(matches).toEqual([
      { index: 0, end: 6, value: 'a@b.fr', groups: ['a', 'b'], named: { user: 'a' } },
      { index: 8, end: 16, value: 'cc@dd.fr', groups: ['cc', 'dd'], named: { user: 'cc' } },
    ]);
  });

  it('ne garde que la première correspondance sans « g »', () => {
    expect(findMatches(re('\\d'), 'a1b2').matches.map((m) => m.value)).toEqual(['1']);
  });

  it('ne boucle pas sur une correspondance vide, y compris hors du plan de base', () => {
    expect(findMatches(re('x*', 'g'), 'ab').matches).toHaveLength(3);
    expect(findMatches(re('', 'gu'), '😀a').matches.map((m) => m.index)).toEqual([0, 2, 3]);
  });

  it('borne le nombre de correspondances', () => {
    const { matches, truncated } = findMatches(re('a', 'g'), 'aaaaa', 3);
    expect(matches).toHaveLength(3);
    expect(truncated).toBe(true);
  });

  it('remplace avec les références de groupes', () => {
    expect(replaceAll(re('(\\d{2})/(\\d{2})/(\\d{4})', 'g'), '07/12/2026', '$3-$2-$1')).toBe(
      '2026-12-07',
    );
  });

  it('échappe et exporte', () => {
    expect(escapeRegex('1+1=2 (vrai)?')).toBe('1\\+1=2 \\(vrai\\)\\?');
    expect(new RegExp(escapeRegex('a.b*c')).test('a.b*c')).toBe(true);
    expect(toJsLiteral('https?://x/[/]', 'gi')).toBe('/https?:\\/\\/x\\/[/]/gi');
    // Code PHP produit : '/\\d+\'x\\//im', soit le motif /\d+'x\//im.
    expect(toPhp("\\d+'x/", 'gimy')).toBe("'/\\\\d+\\'x\\\\//im'");
  });
});

describe('explication', () => {
  it('découpe les éléments courants', () => {
    const tokens = tokenize('^(?<an>\\d{4})-[^a-z]+?(?:x|y)\\.$');
    expect(tokens.map((t) => [t.kind, t.text, t.depth])).toEqual([
      ['start', '^', 0],
      ['named-group', '(?<an>', 0],
      ['digit', '\\d', 1],
      ['quantifier', '{4}', 1],
      ['group-end', ')', 0],
      ['literal', '-', 0],
      ['not-set', '[^a-z]', 0],
      ['quantifier', '+?', 0],
      ['non-capturing', '(?:', 0],
      ['literal', 'x', 1],
      ['or', '|', 1],
      ['literal', 'y', 1],
      ['group-end', ')', 0],
      ['escaped', '\\.', 0],
      ['end', '$', 0],
    ]);
    expect(tokens[1]).toMatchObject({ value: 'an', group: 1 });
    expect(tokens[7]).toMatchObject({ min: 1, max: null, lazy: true });
  });

  it('regroupe les littéraux, sauf celui qui porte un quantificateur', () => {
    expect(tokenize('abc+').map((t) => t.text)).toEqual(['ab', 'c', '+']);
    expect(tokenize('a{2,5}')[1]).toMatchObject({ min: 2, max: 5 });
    expect(tokenize('a{3,}')[1]).toMatchObject({ min: 3, max: null });
  });

  it('reconnaît références, propriétés Unicode et assertions', () => {
    const kinds = tokenize('(a)\\1\\k<n>\\p{L}\\P{Lu}(?=a)(?!b)(?<=c)(?<!d)\\b\\n\\u00e9').map(
      (t) => t.kind,
    );
    expect(kinds).toEqual([
      'group',
      'literal',
      'group-end',
      'backref',
      'backref',
      'unicode',
      'unicode',
      'lookahead',
      'literal',
      'group-end',
      'not-lookahead',
      'literal',
      'group-end',
      'lookbehind',
      'literal',
      'group-end',
      'not-lookbehind',
      'literal',
      'group-end',
      'boundary',
      'control',
      'escaped',
    ]);
    expect(tokenize('\\P{Lu}')[0]).toMatchObject({ negated: true, value: 'Lu' });
    expect(tokenize('\\u00e9')[0]).toMatchObject({ value: 'é' });
  });

  it('lit une classe qui contient un crochet échappé', () => {
    expect(tokenize('[\\]a]b').map((t) => t.text)).toEqual(['[\\]a]', 'b']);
  });
});

describe('modèles', () => {
  it('ont des identifiants uniques', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  for (const preset of PRESETS) {
    it(`${preset.id} : accepte ses exemples valides et refuse les autres`, () => {
      const { pattern, flags } = presetPattern(preset, 'validate');
      const regex = re(pattern, flags);
      for (const ok of preset.valid) expect(regex.test(ok), ok).toBe(true);
      for (const ko of preset.invalid) expect(regex.test(ko), ko).toBe(false);
    });
  }

  it('cherche dans un texte sans ancres', () => {
    const ipv4 = PRESETS.find((p) => p.id === 'ipv4')!;
    const { pattern, flags } = presetPattern(ipv4, 'search');
    expect(flags).toBe('g');
    const found = findMatches(re(pattern, flags), 'de 10.0.0.1 vers 8.8.4.4').matches;
    expect(found.map((m) => m.value)).toEqual(['10.0.0.1', '8.8.4.4']);
  });

  it('garde les ancres des modèles de validation seule', () => {
    const password = PRESETS.find((p) => p.id === 'password')!;
    expect(presetPattern(password, 'search').pattern.startsWith('^')).toBe(true);
  });
});

describe('construction à partir d’exemples', () => {
  const check = (examples: string[], opts?: { exact?: boolean; anchors?: boolean }) => {
    const inferred = inferFromExamples(examples, opts)!;
    const regex = re(inferred.pattern, inferred.flags);
    for (const e of examples) expect(regex.test(e), `${inferred.pattern} ${e}`).toBe(true);
    return inferred;
  };

  it('aligne des exemples de même structure', () => {
    expect(check(['AB-1234', 'CD-5678'])).toEqual({
      pattern: '^[A-Z]{2}-\\d{4}$',
      flags: '',
      strategy: 'aligned',
    });
    expect(check(['ticket 12', 'ticket 3456']).pattern).toBe('^[a-z]{6} \\d{2,4}$');
    expect(check(['ticket 12', 'ticket 3456'], { exact: false }).pattern).toBe('^[a-z]+ \\d+$');
  });

  it('distingue un séparateur variable', () => {
    expect(check(['01.02', '03/04']).pattern).toBe('^\\d{2}[./]\\d{2}$');
  });

  it('confond lettres et chiffres si la structure l’exige', () => {
    const inferred = check(['a1b2', 'zz9']);
    expect(inferred.strategy).toBe('alnum');
    expect(inferred.pattern).toBe('^[a-z0-9]{3,4}$');
  });

  it('se replie sur une seule classe', () => {
    const inferred = check(['a-b', 'abc-d-e', 'x']);
    expect(inferred.strategy).toBe('charset');
    expect(inferred.pattern).toBe('^[a-z\\-]{1,7}$');
  });

  it('gère les lettres accentuées avec le drapeau u', () => {
    const inferred = check(['Évry', 'Paris']);
    expect(inferred.flags).toBe('u');
    expect(inferred.pattern).toBe('^[\\p{L}]{4,5}$');
  });

  it('sans ancres', () => {
    expect(check(['42'], { anchors: false }).pattern).toBe('\\d{2}');
  });

  it('rien à construire sans exemple', () => {
    expect(inferFromExamples(['', ''])).toBeNull();
  });
});
