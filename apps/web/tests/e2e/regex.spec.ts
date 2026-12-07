import { setTheme } from './helpers/theme';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function ready(page: Page, path = '/outils/testeur-regex/') {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}

test('teste une regex : correspondances, groupes, remplacement, explication, accessible', async ({
  page,
}) => {
  await ready(page);
  await page.getByRole('button', { name: 'Charger un exemple' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'correspondance' })).toHaveText(
    '2 correspondances.',
  );
  await expect(page.locator('mark.regex-hit')).toHaveText(['07/12/2026', '15/12/2026']);
  const table = page.getByRole('region', { name: 'Correspondances' });
  await expect(table.getByRole('row')).toHaveCount(3);
  await expect(table.getByRole('row').nth(1)).toContainText('1 (jour) = 07');
  await expect(page.getByLabel('Résultat du remplacement')).toHaveValue(/2026-12-07.*2026-12-15/s);

  await page.getByText('Explication pas à pas').click();
  await expect(page.locator('.regex-explain')).toContainText(
    'Groupe capturant n° 1, nommé « jour »',
  );
  await expect(page.locator('.regex-explain')).toContainText('Répété exactement 4 fois');

  for (const theme of ['dark', 'light'] as const) {
    await setTheme(page, theme);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id} (${theme})`)).toEqual([]);
  }
});

test('signale une expression invalide et arrête une regex qui s’emballe', async ({ page }) => {
  await ready(page);
  const pattern = page.getByLabel('Expression régulière');
  await pattern.fill('(abc');
  await expect(page.locator('#rx-pattern-error')).toContainText('Expression invalide');

  await page.getByLabel('Texte à tester').fill(`${'a'.repeat(40)}!`);
  await pattern.fill('^(a+)+$');
  await expect(page.getByText('Calcul interrompu', { exact: false })).toBeVisible({
    timeout: 5000,
  });
  // La page reste réactive et un nouveau calcul repart (nouveau worker).
  await pattern.fill('a+');
  await expect(page.getByRole('status').filter({ hasText: 'correspondance' })).toHaveText(
    '1 correspondance.',
  );
});

test('génère une regex depuis un modèle puis depuis des exemples, et l’ouvre dans le testeur', async ({
  page,
}) => {
  await ready(page);
  await page.getByRole('tab', { name: 'Générer' }).click();
  await page.getByLabel('Modèle', { exact: true }).selectOption('ipv4');
  await expect(page.locator('.regex-generated')).toContainText('^(?:(?:25[0-5]');
  await page.getByRole('button', { name: 'Ouvrir dans le testeur' }).click();
  await expect(page.getByRole('tab', { name: 'Tester' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Expression régulière')).toBeFocused();
  // 3 exemples valides sur 6 lignes : une correspondance par ligne valide (drapeaux g et m posés).
  await expect(page.locator('mark.regex-hit')).toHaveCount(3);

  await page.getByRole('tab', { name: 'Générer' }).click();
  await page.getByText('Mes exemples').click();
  await page.getByLabel('Exemples à accepter (un par ligne)').fill('AB-1234\nCD-5678');
  await page.getByLabel('Exemples à refuser (facultatif, un par ligne)').fill('AB-12');
  await expect(page.locator('.regex-generated')).toHaveText('/^[A-Z]{2}-\\d{4}$/');
  await expect(page.getByText('AB-12', { exact: true })).toBeVisible();
  await expect(page.locator('.findings .tone-danger')).toHaveCount(0);
});

test('en anglais', async ({ page }) => {
  await ready(page, '/en/tools/regex-tester/');
  await page.getByLabel('Regular expression').fill('\\d+');
  await page.getByLabel('Text to test').fill('a1 b22');
  await expect(page.getByRole('status').filter({ hasText: 'match' })).toHaveText('2 matches.');
});
