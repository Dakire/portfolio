import { readFile, writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const FR = '/outils/beautifier-code/';
const EN = '/en/tools/code-beautifier/';

async function ready(page: Page, path = FR) {
  await page.addInitScript(() => {
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() }));
    const w = window as unknown as { longest: number };
    w.longest = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.longest = Math.max(w.longest, e.duration);
    }).observe({ entryTypes: ['longtask'] });
  });
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}
const status = (page: Page) => page.locator('#outil [role="status"]');
const input = (page: Page) => page.locator('#cb-input');
const output = (page: Page) => page.locator('#cb-output');
const axeBothThemes = async (page: Page) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      violations.map((v) => v.id),
      scheme,
    ).toEqual([]);
  }
};

test('exemple JavaScript : réglages du langage, moteurs chargés à l’usage, rien d’envoyé', async ({
  page,
}) => {
  await ready(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`));
  await expect(page.getByLabel('Guillemets simples')).toHaveCount(0);
  await page.getByRole('button', { name: 'Insérer un exemple' }).click();
  await expect(status(page)).toHaveText('Langage détecté : JavaScript (JSX). 7 lignes.');
  await expect(output(page)).toHaveValue(/^function total\(items, rate = 0\.2\) \{\n {2}const sum/);
  await axeBothThemes(page);

  await page.getByLabel('Points-virgules').uncheck();
  await page.getByLabel('Indentation').selectOption('4 espaces');
  await expect(output(page)).toHaveValue(/\n {4}const sum = [^;]*$/);

  // Seulement des fichiers du site, et aucun moteur d'un autre langage
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((r) => /^GET .*\/_astro\/[^?]*\.js$/.test(r))).toBe(true);
  expect(requests.filter((r) => /postcss|yaml|markdown|sql/.test(r))).toEqual([]);
});

test('chaque moteur se charge sous la CSP : CSS, YAML, Markdown, SQL, HTML, XML, TypeScript', async ({
  page,
}) => {
  await ready(page);
  for (const [text, name, expected] of [
    ['a{color:red}', 'CSS', /^a \{\n {2}color: red;\n\}/],
    ['a:   1\nb: 2', 'YAML', /^a: 1\nb: 2/],
    ['# T\n* a', 'Markdown', /^# T\n\n- a/],
    ['<ul><li>a</li><li>b</li></ul>', 'HTML', /^<ul>\n {2}<li>a<\/li>/],
    ['<rss><channel/></rss>', 'XML, SVG', /^<rss>\n {2}<channel\/>/],
    ['interface A{b:string}', 'TypeScript (TSX)', /^interface A \{\n {2}b: string;/],
    ['select [id] from t', 'SQL', /^SELECT\n {2}\[id\]\nFROM/],
  ] as const) {
    await input(page).fill(text);
    await expect(status(page)).toContainText(`Langage détecté : ${name}.`);
    await expect(output(page)).toHaveValue(expected);
  }
  await expect(status(page)).toContainText('Variante : SQL Server.');
  await expect(page.getByLabel('Longueur des lignes')).toHaveCount(0);
  await page.getByLabel('Mots-clés en majuscules').uncheck();
  await expect(output(page)).toHaveValue(/^select\n/);
  await axeBothThemes(page);
});

test('PHP, Python et PowerShell : moteurs servis par le site, sous la CSP', async ({ page }) => {
  await ready(page);
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(new URL(page.url()).origin) || r.method() !== 'GET')
      external.push(r.url());
  });
  for (const [text, name, expected] of [
    ['<?php\nif($a){f("x");}', 'PHP', /^<\?php\nif \(\$a\) \{\n {4}f\('x'\);\n\}/],
    ['def f(a):\n  return {"k":a}', 'Python', /^def f\(a\):\n {4}return \{"k": a\}/],
    ['if($a -EQ 1){\nGet-Date\n}', 'PowerShell', /^if \(\$a -eq 1\) \{\n {4}Get-Date\n\}/],
  ] as const) {
    await input(page).fill(text);
    await expect(status(page)).toContainText(`Langage détecté : ${name}.`, { timeout: 15_000 });
    await expect(output(page)).toHaveValue(expected);
  }
  await axeBothThemes(page);
  await page.getByLabel('Indentation').selectOption('2 espaces');
  await expect(output(page)).toHaveValue(/\n {2}Get-Date/);
  await input(page).fill('if ($a -eq 1) {');
  await expect(page.locator('#outil')).toContainText('n’est jamais fermé');
  expect(external).toEqual([]);
});

test('erreur située, langage inconnu puis choisi, effacer', async ({ page }) => {
  await ready(page);
  await input(page).fill('const a = 1;\nconst b = ;');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#outil')).toContainText('ligne 2, colonne 11.');
  await expect(page.locator('#outil')).toContainText('Unexpected token');
  await expect(output(page)).toHaveCount(0);
  await axeBothThemes(page);
  await page.getByRole('button', { name: 'Aller à l’erreur' }).click();
  await expect(input(page)).toBeFocused();
  expect(await input(page).evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(23);

  await input(page).fill('margin');
  await expect(status(page)).toContainText('Langage non reconnu');
  await page.getByLabel('Langage', { exact: true }).selectOption('Markdown');
  await expect(status(page)).toContainText('Le code était déjà bien présenté.');

  await page.getByRole('button', { name: 'Effacer' }).click();
  await expect(input(page)).toBeFocused();
  await expect(page.getByLabel('Langage', { exact: true })).toHaveValue('auto');
});

test('fichier XML de Windows, en anglais : nom, fins de ligne et encodage au téléchargement', async ({
  page,
}) => {
  await ready(page, EN);
  await page.locator('#cb-file').setInputFiles({
    name: 'app.config',
    mimeType: 'text/xml',
    buffer: Buffer.from(
      '<?xml version="1.0" encoding="windows-1252"?>\r\n<a><b>é</b></a>\r\n',
      'latin1',
    ),
  });
  await expect(status(page)).toContainText('Language detected: XML, SVG.');
  const save = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const file = await save;
  expect(file.suggestedFilename()).toBe('app.config');
  expect(await readFile(await file.path(), 'utf8')).toBe(
    '<?xml version="1.0" encoding="UTF-8"?>\r\n<a>\r\n  <b>é</b>\r\n</a>\r\n',
  );
});

test('gros script minifié : la page reste fluide, le résultat est complet', async ({ page }) => {
  await ready(page);
  const line = 'function f(a,b){if(a>b){return{x:a,y:[1,2,3].map(z=>z*2)}}else{g("x",a)}};';
  const path = test.info().outputPath('app.min.js');
  await writeFile(path, line.repeat(4000));
  await page.locator('#cb-file').setInputFiles(path);
  await expect(status(page)).toContainText('Langage détecté : JavaScript', { timeout: 30_000 });
  await expect(page.locator('#cb-output-cut')).toContainText('Seul le début est affiché');
  const longest = await page.evaluate(() => (window as unknown as { longest: number }).longest);
  test.info().annotations.push({ type: 'longtask', description: `${longest} ms` });
  expect(longest).toBeLessThan(1000);
  const save = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const all = await readFile(await (await save).path(), 'utf8');
  expect(all.match(/function f/g)).toHaveLength(4000);
});

test('gros fichier : « Aller à l’erreur » seulement si la ligne est affichée', async ({ page }) => {
  await ready(page);
  const open = async (bad: number) => {
    const rows = Array.from({ length: 5000 }, (_, i) => (i === bad ? '  oups,' : `  ${i},`));
    const path = test.info().outputPath(`erreur-${bad}.json`);
    await writeFile(path, `[\n${rows.join('\n')}\n  0\n]\n`);
    await page.locator('#cb-file').setInputFiles(path);
  };
  const go = page.getByRole('button', { name: /Aller à l.erreur/ });
  await open(10);
  await expect(page.locator('#cb-input-error')).toContainText('ligne 12');
  await go.click();
  await expect(input(page)).toBeFocused();
  await open(4500);
  await expect(page.locator('#cb-input-error')).toContainText('ligne 4502');
  await expect(go).toHaveCount(0);
});
