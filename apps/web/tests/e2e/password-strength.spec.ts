import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { setTheme } from './helpers/theme';

async function ready(page: Page, path = '/outils/force-mot-de-passe/') {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}

test('juge un mot de passe prévisible, explique pourquoi, et reste accessible', async ({
  page,
}) => {
  await ready(page);
  await page.getByLabel('Mot de passe à tester').fill('Printemps2026!');
  await expect(page.getByRole('status').filter({ hasText: 'Robustesse' })).toContainText(
    'Très faible',
  );
  const tool = page.locator('#outil');
  await expect(tool).toContainText('Il contient une année ou une date');
  // Masqué par défaut : le découpage ne montre que des positions
  await expect(tool.locator('.ps-parts')).toContainText('Caractères 1 à 9');
  await expect(tool.locator('.ps-parts')).not.toContainText('Printemps');
  await page.getByRole('button', { name: 'Afficher' }).click();
  await expect(tool.locator('.ps-parts')).toContainText('Printemps');
  await expect(tool.getByRole('link', { name: 'Créer un mot de passe solide' })).toHaveAttribute(
    'href',
    '/outils/generateur-mot-de-passe/',
  );
  for (const theme of ['dark', 'light'] as const) {
    await setTheme(page, theme);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id} (${theme})`)).toEqual([]);
  }
});

test('les mots liés à la personne font baisser la note', async ({ page }) => {
  await ready(page, '/en/tools/password-strength/');
  await page.getByLabel('Password to test').fill('Zorglub-kfqx');
  await expect(page.locator('#outil')).not.toContainText('word linked to you');
  await page.getByLabel('Words linked to you').fill('zorglub');
  await expect(page.locator('#outil')).toContainText('word linked to you');
});

test('la saisie n’est ni envoyée ni enregistrée', async ({ page }) => {
  await ready(page);
  const typed = 'zebulon et le tournesol';
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.url()} ${r.postData() ?? ''}`));
  await page.getByLabel('Mot de passe à tester').fill(typed);
  await expect(page.locator('.ps-parts')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(requests).toEqual([]);
  const stored = await page.evaluate(() =>
    JSON.stringify([
      { ...localStorage },
      { ...sessionStorage },
      document.cookie,
      location.href,
      history.state,
    ]),
  );
  expect(stored).not.toContain('zebulon');
});
