import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const FR = '/outils/comparateur-textes/';
const EN = '/en/tools/text-compare/';

async function ready(page: Page, path = FR) {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}
const compare = async (page: Page, a: string, b: string) => {
  await page.locator('#td-a').fill(a);
  await page.locator('#td-b').fill(b);
};
const status = (page: Page) => page.locator('#outil [role="status"]');
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => v.id);
};

test('exemple : mots modifiés, ligne ajoutée, espace insécable montrée, rien n’est envoyé', async ({
  page,
}) => {
  await ready(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`));
  await page.getByRole('button', { name: 'Insérer un exemple' }).click();
  await expect(status(page)).toHaveText('3 lignes modifiées, 1 ajoutée');
  const table = page.getByRole('table', { name: 'Différences' });
  await expect(table.locator('del').first()).toHaveText('80');
  await expect(table.locator('ins').first()).toHaveText('443');
  await expect(table).toContainText('[U+00A0]');
  await expect(page.locator('.note-list')).toContainText('Une ligne semble identique à l’œil');
  for (const view of ['Côte à côte', 'L’un sous l’autre']) {
    await page.getByLabel(view).check({ force: true });
    for (const scheme of ['light', 'dark'] as const) {
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
      expect(await axe(page), `${view} ${scheme}`).toEqual([]);
    }
  }
  // Seuls le script du calcul et les polices du site sont chargés ; aucun texte ne part
  expect(
    requests.filter((r) => !/^GET [^?]*\/_astro\/(worker[^?/]*\.js|[^?/]*\.woff2)$/.test(r)),
  ).toEqual([]);
});

test('options, inversion et textes identiques', async ({ page }) => {
  await ready(page, EN);
  await compare(page, 'Port  80\nsame', 'port 80\nsame');
  await expect(status(page)).toHaveText('1 line changed');
  await page.getByLabel('Ignore upper and lower case').check();
  await expect(status(page)).toHaveText('1 line changed');
  await page.getByLabel('Ignore extra spaces').check();
  await expect(status(page)).toHaveText('No difference, with the chosen options.');

  await compare(page, 'a\nb', 'a');
  await expect(status(page)).toHaveText('1 removed');
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(status(page)).toHaveText('1 added');
  await expect(page.locator('#td-a')).toHaveValue('a');
  await compare(page, 'a', 'a');
  await expect(status(page)).toHaveText('Both texts are identical.');
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(page.locator('#td-a')).toBeFocused();
  await expect(status(page)).toContainText('as soon as both texts');
});

test('fichiers : encodage et fins de ligne, binaire refusé, correctif téléchargé', async ({
  page,
}) => {
  await ready(page);
  await page.locator('#td-file-a').setInputFiles({
    name: 'ancien.conf',
    mimeType: 'text/plain',
    buffer: Buffer.from('été\r\nport 80\r\n', 'latin1'),
  });
  await page.locator('#td-file-b').setInputFiles({
    name: 'nouveau.conf',
    mimeType: 'text/plain',
    buffer: Buffer.from('été\nport 80\n'),
  });
  await expect(status(page)).toContainText('mais un détail change');
  const notes = page.locator('.note-list');
  await expect(notes).toContainText('Fins de ligne différentes : Windows (CRLF), puis Unix (LF).');
  await expect(notes).toContainText('Encodages différents : Windows-1252, puis UTF-8.');

  await page.locator('#td-file-b').setInputFiles({
    name: 'nouveau.conf',
    mimeType: 'text/plain',
    buffer: Buffer.from('été\nport 81\n'),
  });
  await expect(status(page)).toHaveText('1 ligne modifiée');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Télécharger le correctif' }).click(),
  ]);
  expect(await readFile(await download.path(), 'utf8')).toBe(
    '--- a/ancien.conf\n+++ b/nouveau.conf\n@@ -1,2 +1,2 @@\n été\n-port 80\n+port 81\n',
  );

  await page.locator('#td-file-a').setInputFiles({
    name: 'image.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0, 1]),
  });
  await expect(page.locator('#td-a-error')).toContainText('n’est pas du texte');
  await expect(page.locator('#td-a')).toHaveValue(/port 80/); // le texte en place est gardé
});

test('long texte : parties identiques repliées, passage d’une différence à l’autre', async ({
  page,
}) => {
  await ready(page);
  const lines = Array.from({ length: 3000 }, (_, i) => `ligne numéro ${i + 1}`);
  const edited = lines.map((l, i) => (i === 9 || i === 2499 ? `${l} modifiée` : l));
  // Par fichiers : la saisie simulée de Playwright est très lente sur des milliers de lignes, pas l'outil
  for (const [id, list] of [
    ['a', lines],
    ['b', edited],
  ] as const)
    await page.locator(`#td-file-${id}`).setInputFiles({
      name: `${id}.txt`,
      mimeType: 'text/plain',
      buffer: Buffer.from(list.join('\n')),
    });
  await expect(status(page)).toHaveText('2 lignes modifiées');
  const tool = page.locator('#outil');
  const rows = page.locator('.td-table tbody tr');
  expect(await rows.count()).toBeLessThan(30);
  const next = page.getByRole('button', { name: 'Différence suivante' });
  await next.click();
  await expect(tool).toContainText('1 sur 2');
  await page.getByRole('button', { name: 'Afficher 2483 lignes identiques' }).click();
  expect(await rows.count()).toBeLessThan(700); // l'affichage reste borné
  await expect(tool.getByRole('button', { name: /Afficher la suite/ })).toBeVisible();
  await next.click();
  await expect(tool).toContainText('2 sur 2');
  await expect(page.locator('tbody:focus')).toContainText('ligne numéro 2500 modifiée');
  await expect(page.locator('tbody:focus')).toBeInViewport();
  await expect(next).toHaveAttribute('aria-disabled', 'true');
});

test('sur téléphone : une seule colonne ; texte collé avant le chargement repris', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_astro/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(FR, { waitUntil: 'commit' });
  await compare(page, 'port 80', 'port 443');
  release();
  await expect(status(page)).toHaveText('1 ligne modifiée');
  await expect(page.getByLabel('L’un sous l’autre')).toBeChecked();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});
