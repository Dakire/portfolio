import { describe, expect, it } from 'vitest';
import {
  detectLanguage,
  guessSqlDialect,
  type CodeLanguage,
  type SqlDialect,
} from '../src/code-language.js';

describe('langage reconnu dans le texte', () => {
  it.each<[CodeLanguage | null, string]>([
    ['html', '<!-- page -->\n<!doctype html><html></html>'],
    ['html', '<div class="a"><p>x</p></div>'],
    ['html', '<ul>\n<li>x</li></ul>'],
    ['xml', '<?xml version="1.0"?><a/>'],
    ['xml', '<svg viewBox="0 0 1 1"><path/></svg>'],
    ['xml', '<configuration><appSettings/></configuration>'],
    ['json', '{"a":1}'],
    ['json', '[1, 2]'],
    ['json', '[]'],
    ['json', '{\n  "a": 1,\n  // note\n}'],
    ['css', 'a{color:red}'],
    ['css', '.a > .b, #c:hover {\n  margin: 0 auto;\n}'],
    ['css', '@media (min-width:1px){a{color:red}}'],
    ['css', ':root{--accent:#fff}'],
    ['scss', '$c: red;\n.a{ .b { color: $c; } }'],
    ['scss', '.a{\n  @include mobile;\n  color:red;}'],
    ['less', '@c: red;\n.a{color:@c}'],
    ['js', 'const a = 1'],
    ['js', 'function f(a,b){return a+b}'],
    ['js', '// note\nimport x from "y";\nx()'],
    ['js', 'export default { a: 1, b: 2 };'],
    ['js', 'items.map(x=>({id:x.id}))'],
    ['js', 'const A = () => <div className="a">x</div>;'],
    ['js', 'const s = { color: "red" };\nif(a){b()}'],
    ['js', '#!/usr/bin/env node\nfoo()'],
    ['ts', 'interface A { b: string }'],
    ['ts', 'export type A = { b: string };'],
    ['ts', 'const f = (a: number, b?: string): void => {};'],
    ['ts', 'class A { constructor(private readonly x: Service) {} }'],
    ['ts', 'enum Color { Red, Green }'],
    ['yaml', 'a: 1\nb:\n  - c\n  - d\n'],
    ['yaml', '---\nname: CI\n'],
    ['yaml', '# note\nservices:\n  web:\n    image: "nginx:1"\n    ports:\n      - "80:80"\n'],
    ['markdown', '# Titre\n\nDu texte.'],
    ['markdown', '---\ntitle: x\ndate: 2026-01-01\n---\n\n# Titre\n\nTexte'],
    ['markdown', '## Installer\n\n```js\nconst a = 1;\n```\n\n- un\n- deux'],
    ['sql', 'select a from b'],
    ['sql', '-- note\nWITH x AS (select 1) select * from x'],
    ['sql', 'CREATE OR REPLACE VIEW v AS SELECT 1'],
    ['sql', 'insert into t(a) values (1)'],
    ['sql', 'UPDATE t SET a = 1'],
    [null, ''],
    [null, 'Bonjour, voici un simple texte.'],
    ['sql', 'SELECT 1'],
    ['css', 'type, input { color: red }'],
    [null, '#!/bin/bash\necho a'],
    ['php', '<?php echo 1;'],
    ['php', '<h1><?= $title ?></h1>'],
    ['php', 'namespace App\\Service;\nfinal class A { private int $b = 1; }'],
    ['php', '$a = $this->get("x");\nforeach ($a as $b) { echo $b; }'],
    ['python', 'def f(a):\n    return a + 1\n'],
    ['python', '# Titre\nimport os\nfor a in os.listdir("."):\n    print(a)'],
    ['python', '#!/usr/bin/env python3\nx = 1'],
    ['python', 'class A(B):\n    name: str\n    age: int\n'],
    ['powershell', 'Get-ADUser -Filter * | Select-Object Name'],
    ['powershell', '# Comptes\n$a = Get-Content x.txt\nif ($a -eq 1) { "ok" }'],
    ['powershell', 'param([string]$Name)\nfunction Get-Thing { $env:PATH }'],
    ['markdown', '# Aide\n\n```powershell\nGet-ADUser -Filter *\n```\n'],
    ['js', 'const $a = $b.get("x");\nif ($a) { $c() }'],
    ['js', 'import React from "react";\nfunction A($x) { return $x; }'],
    ['yaml', '- name: a\n  run: |\n    echo 1\n- name: b\n  run: echo 2\n'],
  ])('%s : %j', (language, text) => {
    expect(detectLanguage(text)).toBe(language);
  });

  it('l’extension du fichier prime ; un langage non pris en charge n’est pas confondu', () => {
    expect(detectLanguage('a: b', 'x.scss')).toBe('scss');
    expect(detectLanguage('const a = 1', 'App.TSX')).toBe('ts');
    expect(detectLanguage('{"a":1}', 'script.sh')).toBeNull();
    expect(detectLanguage('{"a":1}', 'export.txt')).toBe('json');
  });

  it('reste rapide sur un texte long sans indice', () => {
    const start = performance.now();
    detectLanguage('mot '.repeat(500_000));
    detectLanguage('a'.repeat(500_000));
    detectLanguage('/* a '.repeat(100_000));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

it.each<[SqlDialect, string]>([
  ['sql', "select a from b where c = '[x] `y`'"],
  ['transactsql', 'select [a b] from t'],
  ['transactsql', 'select 1\nGO\n'],
  ['transactsql', 'select * from t where id = @id'],
  ['mysql', 'select `a` from t'],
  ['postgresql', 'select a::int from t'],
  ['postgresql', 'insert into t values ($1) returning id'],
  ['sqlite', 'create table t(id integer primary key autoincrement)'],
  ['plsql', 'select sysdate from dual'],
])('variante SQL %s : %j', (dialect, text) => {
  expect(guessSqlDialect(text)).toBe(dialect);
});
