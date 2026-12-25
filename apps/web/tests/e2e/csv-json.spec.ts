import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const FR = '/outils/convertisseur-csv-json/';
const EN = '/en/tools/csv-json-converter/';

async function ready(page: Page, path = FR) {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}
const status = (page: Page) => page.locator('#outil [role="status"]');
const input = (page: Page) => page.locator('#cj-input');
const output = (page: Page) => page.locator('#cj-output');
const json = async (page: Page) => JSON.parse(await output(page).inputValue()) as unknown;
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => v.id);
};

test('exemple CSV : codes gardés, options, aperçu, rien n’est envoyé', async ({ page }) => {
  await ready(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`));
  await page.getByRole('button', { name: 'Insérer un exemple' }).click();
  await expect(status(page)).toHaveText('2 lignes, 5 colonnes. Séparateur : point-virgule.');
  expect(await json(page)).toEqual([
    {
      nom: 'Anne',
      code_postal: '01000',
      prix: '12,5',
      actif: true,
      'contact.ville': 'Bourg-en-Bresse',
    },
    { nom: 'Durand; fils', code_postal: 75011, prix: 8, actif: false, 'contact.ville': 'Paris' },
  ]);
  await expect(page.locator('.note-list')).toContainText('1 valeur à virgule');
  await expect(page.getByRole('table', { name: 'Aperçu' }).getByRole('columnheader')).toHaveCount(
    5,
  );
  for (const scheme of ['light', 'dark'] as const) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
    expect(await axe(page), scheme).toEqual([]);
  }

  await page.getByLabel('Lire « 12,5 » comme un nombre').check();
  await page.getByLabel('Imbriquer les colonnes').check();
  await expect(page.locator('.note-list')).toHaveCount(0);
  // Deux réglages changés de suite : attendre le second calcul
  await expect(output(page)).toHaveValue(/"contact": \{/);
  expect(((await json(page)) as unknown[])[0]).toEqual({
    nom: 'Anne',
    code_postal: '01000',
    prix: 12.5,
    actif: true,
    contact: { ville: 'Bourg-en-Bresse' },
  });
  expect(requests.every((r) => /^GET .*\/_astro\/worker[^?]*\.js$/.test(r))).toBe(true);
});

test('JSON vers CSV : sens deviné, réglages Excel français, erreurs situées', async ({ page }) => {
  await ready(page);
  await input(page).fill(
    '[{"nom":"Zoé","prix":12.5,"a":{"b":1}},{"nom":"=1+1","ref":12345678901234567}]',
  );
  await expect(page.getByLabel('JSON vers CSV')).toBeChecked();
  await expect(output(page)).toHaveValue(
    /^nom;prix;a\.b;ref\r?\nZoé;12,5;1;\r?\n=1\+1;;;12345678901234567\r?\n?$/,
  );
  await expect(page.locator('.note-list li')).toHaveCount(2);
  for (const scheme of ['light', 'dark'] as const) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
    expect(await axe(page), scheme).toEqual([]);
  }
  await page.getByLabel('Neutraliser les formules').check();
  await expect(output(page)).toHaveValue(/'=1\+1/);

  const save = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const file = await save;
  expect(file.suggestedFilename()).toBe('conversion.csv');
  const bytes = await readFile(await file.path());
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(bytes.toString('utf8')).toContain('Zoé;12,5');

  await input(page).fill('[{"a":1},\n{"a":}]');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#outil')).toContainText('JSON invalide, ligne 2, colonne 6.');
  await expect(output(page)).toHaveCount(0);
  await expect(status(page)).toContainText('Conversion impossible');
  expect(await axe(page)).toEqual([]);

  // Effacer remet la détection automatique du sens
  await page.getByRole('button', { name: 'Effacer' }).click();
  await expect(input(page)).toBeFocused();
  await input(page).fill('a;b\n1;"x');
  await expect(page.getByLabel('CSV vers JSON')).toBeChecked();
  await expect(page.locator('#outil')).toContainText('Un guillemet ouvert à la ligne 2');
});

test('fichier Windows-1252 en anglais, nom repris au téléchargement', async ({ page }) => {
  await ready(page, EN);
  await page.locator('#cj-file').setInputFiles({
    name: 'clients.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('nom,ville\r\nZoé,Orléans\r\n', 'latin1'),
  });
  await expect(status(page)).toHaveText('1 row, 2 columns. Delimiter: comma.');
  expect(await json(page)).toEqual([{ nom: 'Zoé', ville: 'Orléans' }]);
  const save = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect((await save).suggestedFilename()).toBe('clients.json');
  await page.getByLabel('Delimiter').selectOption('Semicolon');
  await expect(status(page)).toHaveText('1 row, 1 column. Delimiter: semicolon.');
});

test('gros fichier : 40 000 lignes sans figer la page', async ({ page }) => {
  await ready(page);
  const rows = Array.from(
    { length: 40_000 },
    (_, i) => `${i};Client ${i};0${i};${i},5;client${i}@example.com`,
  );
  await page.evaluate(() => {
    const w = window as unknown as { longest: number };
    w.longest = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.longest = Math.max(w.longest, e.duration);
    }).observe({ entryTypes: ['longtask'] });
  });
  await page.locator('#cj-file').setInputFiles({
    name: 'gros.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`id;nom;code;prix;mail\n${rows.join('\n')}\n`),
  });
  await expect(status(page)).toContainText('40000 lignes, 5 colonnes', { timeout: 15_000 });
  await expect(page.locator('#outil')).toContainText('Seul le début est affiché');
  expect((await output(page).inputValue()).length).toBeLessThanOrEqual(100_000);
  const save = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const all = JSON.parse(await readFile(await (await save).path(), 'utf8')) as unknown[];
  expect(all).toHaveLength(40_000);
  const longest = await page.evaluate(() => (window as unknown as { longest: number }).longest);
  test.info().annotations.push({ type: 'longtask', description: `${longest} ms` });
  expect(longest).toBeLessThan(2000);

  // Le fichier n'est affiché qu'en partie, en lecture seule ; effacer rend la zone modifiable
  const input = page.locator('#cj-input');
  await expect(input).toHaveAttribute('readonly');
  await expect(input).toHaveAccessibleDescription(/^Gros fichier.: seul le début est affiché/);
  expect((await input.inputValue()).split('\n')).toHaveLength(3000);
  // Depuis le haut : une case à moitié sous l'en-tête fixe serait comptée comme une cible trop petite
  await page.evaluate(() => scrollTo(0, 0));
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Effacer' }).click();
  await expect(input).toBeEditable();
  await expect(input).toHaveAccessibleDescription('');
  await input.fill('a;b\n1;2');
  await expect(status(page)).toContainText('1 ligne, 2 colonnes');
});
