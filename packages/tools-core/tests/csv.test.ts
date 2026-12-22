import { describe, expect, it } from 'vitest';
import {
  csvToJson,
  detectDelimiter,
  guessDirection,
  jsonToCsv,
  parseCsv,
  type Conversion,
  type CsvToJsonOptions,
  type JsonToCsvOptions,
} from '../src/csv.js';

const done = (c: Conversion) => {
  if (!c.ok) throw new Error(JSON.stringify(c.error));
  return c;
};
const toJson = (csv: string, o: CsvToJsonOptions = {}) => {
  const c = done(csvToJson(csv, { indent: 0, ...o }));
  return { ...c, json: c.output, value: JSON.parse(c.output) as unknown };
};
const toCsv = (value: unknown, o: JsonToCsvOptions = {}) =>
  done(jsonToCsv(typeof value === 'string' ? value : JSON.stringify(value), o));
const cells = (csv: string, d = ',') => parseCsv(csv, d).rows.map((r) => r.cells);

describe('parseCsv', () => {
  it('guillemets, guillemets doublés, séparateurs et sauts de ligne dans une cellule', () => {
    expect(cells('a,"b,""c""","d\ne"\r\nf,,"" \n')).toEqual([
      ['a', 'b,"c"', 'd\ne'],
      ['f', '', ''],
    ]);
    expect(cells('5" x,b')).toEqual([['5" x', 'b']]); // guillemet au milieu : un caractère comme un autre
  });
  it('dernière cellule vide, lignes vides sautées, fins de ligne Mac', () => {
    expect(cells('a,b\n\n1,\n')).toEqual([
      ['a', 'b'],
      ['1', ''],
    ]);
    expect(cells('a\rb\r')).toEqual([['a'], ['b']]);
    expect(cells('a\n""\n')).toEqual([['a'], ['']]);
    expect(cells('')).toEqual([]);
  });
  it('donne la ligne d’un guillemet jamais fermé et de chaque enregistrement', () => {
    expect(parseCsv('a\nb,"c\nd', ',').unclosed).toBe(2);
    expect(parseCsv('"a\nb"\nc', ',').rows.map((r) => r.line)).toEqual([1, 3]);
    expect(parseCsv('"a"b,c', ',')).toMatchObject({
      rows: [{ cells: ['ab', 'c'] }],
      stray: { count: 1, line: 1 },
    });
  });
});

it('detectDelimiter', () => {
  expect(detectDelimiter('nom;prix\nA;1,5\nB;2,5')).toBe(';');
  expect(detectDelimiter('a,b\n"1;2;3",4')).toBe(',');
  expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
  expect(detectDelimiter('a|b\n1|2')).toBe('|');
  expect(detectDelimiter('seule\nvaleur')).toBe(',');
  expect(detectDelimiter('nom, prénom;age\nA;1\nB;2')).toBe(';');
});

describe('csvToJson', () => {
  it('objets, avec nombres, booléens et vides', () => {
    expect(toJson('nom,age,actif,note\nAnne,42,TRUE,\nBob,-1.50,false,x').json).toBe(
      '[{"nom":"Anne","age":42,"actif":true,"note":null},{"nom":"Bob","age":-1.50,"actif":false,"note":"x"}]',
    );
  });
  it('n’abîme pas les codes qui ressemblent à des nombres', () => {
    const ids = [
      '007',
      '+33612345678',
      '12E4',
      '12345678901234567890',
      '1.',
      '.5',
      '0x10',
      '- 5',
      '75001-2',
    ];
    const r = toJson(`id\n${ids.join('\n')}`);
    expect(r.value).toEqual(ids.map((id) => ({ id })));
    expect(r.warnings).toEqual([{ code: 'longNumbers', count: 1 }]);
    expect(toJson('a,b\n1,', { types: false }).value).toEqual([{ a: '1', b: '' }]);
  });
  it('virgule décimale : signalée, puis convertie sur demande', () => {
    const csv = 'prix;total\n12,5;1 234,56\n3;1\u202f000';
    expect(toJson(csv).warnings).toEqual([{ code: 'decimalComma', count: 3 }]);
    expect(toJson(csv).value).toEqual([
      { prix: '12,5', total: '1 234,56' },
      { prix: 3, total: '1\u202f000' },
    ]);
    expect(toJson(csv, { decimalComma: true }).value).toEqual([
      { prix: 12.5, total: 1234.56 },
      { prix: 3, total: 1000 },
    ]);
  });
  it('titres vides ou en double, lignes irrégulières', () => {
    const r = toJson('a,,a,a_2\n1,2,3,4,5\n6', { columnName: 'colonne' });
    expect(r.headers).toEqual(['a', 'colonne_2', 'a_3', 'a_2', 'colonne_5']);
    expect((r.value as object[])[1]).toEqual({
      a: 6,
      colonne_2: null,
      a_3: null,
      a_2: null,
      colonne_5: null,
    });
    expect(r.warnings).toEqual([
      { code: 'uneven', count: 2, line: 2 },
      { code: 'emptyHeaders', count: 2 },
      { code: 'duplicateHeaders', names: ['a'] },
    ]);
  });
  it('sans titres : tableau de tableaux', () => {
    expect(toJson('1,a\n2,b', { header: false }).value).toEqual([
      [1, 'a'],
      [2, 'b'],
    ]);
  });
  it('colonnes « a.b » en objets, sans collision ni piège de prototype', () => {
    expect(
      toJson('id,ad.ville,ad.cp,x.,__proto__.p\n1,Lyon,69001,z,9', { nested: true }).json,
    ).toBe('[{"id":1,"ad":{"ville":"Lyon","cp":69001},"x.":"z","__proto__":{"p":9}}]');
    expect(toJson('a,a.b\n1,2', { nested: true }).value).toEqual([{ a: 1, 'a.b': 2 }]);
    expect(toJson('a.b,a\n1,2', { nested: true }).value).toEqual([{ a: 2, 'a.b': 1 }]);
  });
  it('imbriquer ne perd jamais une valeur, quel que soit l’ordre des colonnes', () => {
    expect(toJson('a.b.c,a.b,a.d\n1,2,3', { nested: true }).value).toEqual([
      { 'a.b.c': 1, a: { b: 2, d: 3 } },
    ]);
  });
  it('BOM, ligne « sep= » d’Excel, vide et erreurs', () => {
    expect(toJson('\ufeffsep=;\r\na;b,c\r\n1;2').value).toEqual([{ a: 1, 'b,c': 2 }]);
    expect(toJson('a,b').json).toBe('[]');
    expect(csvToJson('sep=;\na;b\n1;"2')).toMatchObject({
      ok: false,
      error: { code: 'unclosedQuote', line: 3 },
    });
    expect(csvToJson('x'.repeat(5_000_001))).toMatchObject({
      ok: false,
      error: { code: 'tooLarge' },
    });
  });
});

describe('jsonToCsv', () => {
  it('réunit les colonnes, aplatit les objets, garde les listes en JSON', () => {
    const r = toCsv([
      { id: 1, ad: { ville: 'Lyon' } },
      { id: 2, tags: ['a', 'b'], n: null, o: {} },
    ]);
    expect(r.output).toBe('id,ad.ville,tags,n,o\r\n1,Lyon,,,\r\n2,,"[""a"",""b""]",,{}\r\n');
    expect(r.warnings).toEqual([{ code: 'lists', count: 1 }]);
  });
  it('nombres recopiés tels quels, virgule décimale sur demande', () => {
    expect(toCsv('[{"a":1.10,"b":12345678901234567890}]')).toMatchObject({
      output: 'a,b\r\n1.10,12345678901234567890\r\n',
      warnings: [{ code: 'longNumbers', count: 1 }],
    });
    expect(toCsv([{ a: 1.5, b: 'v1.5' }], { delimiter: ';', decimalComma: true }).output).toBe(
      'a;b\r\n1,5;v1.5\r\n',
    );
    expect(toCsv([{ a: 1.5 }], { decimalComma: true }).output).toBe('a\r\n"1,5"\r\n');
  });
  it('trouve la liste dans une réponse d’API', () => {
    const r = toCsv({ total: 2, data: [{ a: 1 }, { a: 2 }] });
    expect(r.output).toBe('a\r\n1\r\n2\r\n');
    expect(r.warnings).toEqual([{ code: 'unwrapped', name: 'data' }]);
    expect(toCsv({ a: 1, b: { c: 'x' } }).output).toBe('a,b.c\r\n1,x\r\n');
    expect(toCsv({ x: [{ a: 1 }], y: [{ b: 1 }] }).rowCount).toBe(1); // deux listes : pas de choix arbitraire
  });
  it('tableaux de tableaux, de valeurs, vide', () => {
    expect(toCsv([[1, 'a'], [2]]).output).toBe('1,a\r\n2,\r\n');
    expect(toCsv(['a', null], { valueName: 'valeur' }).output).toBe('valeur\r\na\r\n""\r\n');
    expect(toCsv([])).toMatchObject({ output: '', rowCount: 0 });
    expect(toCsv([{}, {}])).toMatchObject({ output: '', columnCount: 0 });
  });
  it('formules : signalées, neutralisées sur demande, nombres négatifs épargnés', () => {
    const data = [{ a: '=1+1', b: -5, c: '@x' }];
    expect(toCsv(data).warnings).toEqual([{ code: 'formulas', count: 2 }]);
    expect(toCsv(data, { guardFormulas: true })).toMatchObject({
      output: "a,b,c\r\n'=1+1,-5,'@x\r\n",
      warnings: [],
    });
  });
  it('clés en double et JSON invalide', () => {
    expect(toCsv('[{"a":1,"a":2}]')).toMatchObject({
      output: 'a\r\n2\r\n',
      warnings: [{ code: 'duplicateKeys', names: ['a'] }],
    });
    expect(jsonToCsv('[{a:1}]')).toMatchObject({
      ok: false,
      error: { code: 'json', detail: { line: 1 } },
    });
  });
});

it('aller-retour JSON -> CSV -> JSON sur des données variées', () => {
  const texts = ['', 'a', 'x,y', 'x;y', '"q"', ' bord ', 'l1\nl2', 'é', "l'eau", '\t'];
  let seed = 5;
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let n = 0; n < 200; n += 1) {
    const width = 1 + rnd(4);
    const data = Array.from({ length: 1 + rnd(5) }, () =>
      Object.fromEntries(
        Array.from({ length: width }, (_, i) => [`c${i}`, texts[rnd(texts.length)]!]),
      ),
    );
    for (const delimiter of [',', ';', '\t', '|'] as const) {
      const csv = toCsv(data, { delimiter }).output;
      expect(toJson(csv, { delimiter, types: false }).value).toEqual(data);
    }
  }
});

it('guessDirection', () => {
  for (const s of ['[{"a":1}]', ' {"a":1}', '[1,2]', '[]', '{}', '\ufeff["a"]'])
    expect(guessDirection(s)).toBe('json-csv');
  for (const s of ['a,b', '', '[note],b', '{x},1', '"a","b"'])
    expect(guessDirection(s)).toBe('csv-json');
});
