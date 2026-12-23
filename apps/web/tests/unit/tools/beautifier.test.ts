import { describe, expect, it } from 'vitest';
import {
  beautify,
  MAX_CODE_CHARS,
  type BeautifyRequest,
} from '../../../src/tools/beautifier/format';

const run = (text: string, options: Partial<BeautifyRequest> = {}) =>
  beautify({
    text,
    fileName: '',
    language: null,
    indent: 2,
    width: 80,
    singleQuote: false,
    semi: true,
    dialect: null,
    upperKeywords: true,
    ...options,
  });

describe('beautifier : chaque langage, reconnu puis mis en forme', () => {
  it.each([
    ['html', '<ul><li>a</li><li>b</li></ul>', '<ul>\n  <li>a</li>\n  <li>b</li>\n</ul>\n'],
    [
      'html',
      '<div><style>a{color:red}</style><script>f(1,2)</script></div>',
      '<div>\n  <style>\n    a {\n      color: red;\n    }\n  </style>\n  <script>\n    f(1, 2);\n  </script>\n</div>\n',
    ],
    ['css', 'a{color:red;margin:0}', 'a {\n  color: red;\n  margin: 0;\n}\n'],
    ['scss', '$c:red;.a{.b{color:$c}}', '$c: red;\n.a {\n  .b {\n    color: $c;\n  }\n}\n'],
    ['less', '@c: red;.a{color:@c}', '@c: red;\n.a {\n  color: @c;\n}\n'],
    ['js', "const a='x',b=<p>{a}</p>", 'const a = "x",\n  b = <p>{a}</p>;\n'],
    [
      'ts',
      'enum A{B=1}\nconst f=(a:number):void=>{}',
      'enum A {\n  B = 1,\n}\nconst f = (a: number): void => {};\n',
    ],
    ['json', '{"n":12345678901234567890}', '{\n  "n": 12345678901234567890\n}\n'],
    ['yaml', 'a:   1\nb:\n    - c\n', 'a: 1\nb:\n  - c\n'],
    [
      'markdown',
      '# T\n* a\n* b\n\n```js\nlet a=1\n```\n',
      '# T\n\n- a\n- b\n\n```js\nlet a=1\n```\n',
    ],
    ['sql', 'select a from t', 'SELECT\n  a\nFROM\n  t\n'],
    ['xml', '<note><to/></note>', '<note>\n  <to/>\n</note>\n'],
  ])('%s : %j', async (language, text, output) => {
    const result = await run(text);
    expect(result).toMatchObject({ ok: true, language, output, unchanged: false });
    // Un second passage ne change plus rien
    expect(await run(output)).toMatchObject({ ok: true, output, unchanged: true });
  });

  it('réglages : indentation, guillemets, points-virgules, largeur, mots-clés', async () => {
    const js = 'function f(){return "a"}';
    expect(await run(js, { indent: '\t', singleQuote: true, semi: false })).toMatchObject({
      output: "function f() {\n\treturn 'a'\n}\n",
    });
    expect(await run('f(aaaaaaaaaaaa,bbbbbbbbbbbb)', { language: 'js', width: 20 })).toMatchObject({
      output: 'f(\n  aaaaaaaaaaaa,\n  bbbbbbbbbbbb,\n);\n',
    });
    // Pas de tabulation en YAML, même demandée
    expect(await run('a:\n    b: 1\n', { indent: '\t' })).toMatchObject({ output: 'a:\n  b: 1\n' });
    expect(await run('select a from t', { upperKeywords: false })).toMatchObject({
      output: 'select\n  a\nfrom\n  t\n',
    });
  });

  it('SQL : variante devinée, puis une autre si elle échoue, ou celle qui est imposée', async () => {
    expect(await run('select [a b] from t\nGO')).toMatchObject({ dialect: 'transactsql' });
    // « :: » annonce PostgreSQL, qui ne connaît pas les accents graves
    const mixed = await run('select a::int, `b` from t', { language: 'sql' });
    expect(mixed.ok || mixed.reason).toBe('error');
    expect(
      await run('select `a` from t', { language: 'sql', dialect: 'postgresql' }),
    ).toMatchObject({ ok: false, error: { line: 1, column: 8 } });
  });

  it('JavaScript qui contient des types : lu comme du TypeScript', async () => {
    expect(await run('const a = 1;\nfoo(b!);')).toMatchObject({ ok: true, language: 'ts' });
    expect(await run('const a = 1;\nfoo(b!);', { language: 'js' })).toMatchObject({ ok: false });
  });
});

describe('beautifier : erreurs', () => {
  it.each([
    ['js', 'const a = ;', 'Unexpected token', 1, 11],
    ['css', 'a{color:red;\nb{', 'Unclosed block', 2, 1],
    ['yaml', 'a: 1\n b: 2', 'Nested mappings are not allowed in compact mappings', 1, 4],
    ['sql', 'select (a from t', 'Unexpected end of the query', 1, 17],
    ['sql', "select 'a", "Unexpected “'a”", 1, 8],
  ] as const)('%s : %j', async (language, text, detail, line, column) => {
    expect(await run(text, { language })).toEqual({
      ok: false,
      reason: 'error',
      language,
      error: { kind: 'syntax', detail, line, column },
    });
  });

  it('JSON et XML : codes traduits par l’interface', async () => {
    expect(await run('{"a":}')).toMatchObject({
      reason: 'error',
      error: { kind: 'json', line: 1, column: 6 },
    });
    expect(await run('<a><b></a>', { language: 'xml' })).toMatchObject({
      reason: 'error',
      error: { kind: 'xml', code: 'mismatch', names: ['b', 'a'] },
    });
  });

  it('langage inconnu, code trop long', async () => {
    expect(await run('Bonjour à tous.')).toEqual({ ok: false, reason: 'unknown' });
    expect(await run('a', { fileName: 'a.py' })).toEqual({ ok: false, reason: 'unknown' });
    expect(await run(' '.repeat(MAX_CODE_CHARS + 1))).toEqual({ ok: false, reason: 'tooLarge' });
  });
});
