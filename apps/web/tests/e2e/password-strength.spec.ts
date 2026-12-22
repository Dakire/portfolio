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

// Le service externe est toujours remplacé par un double : aucun test n'interroge Have I Been Pwned.
async function mockPwned(page: Page, body: string, status = 200) {
  const urls: string[] = [];
  await page.route('https://api.pwnedpasswords.com/**', async (route) => {
    urls.push(route.request().url());
    await route.fulfill({
      status,
      body,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'Add-Padding',
      },
    });
  });
  return urls;
}
// SHA-1 de « password » : 5BAA6 puis cette fin
const SHA1_END = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';

test('la recherche de fuites est désactivée par défaut et n’envoie que 5 caractères', async ({
  page,
}) => {
  const urls = await mockPwned(page, `${'0'.repeat(35)}:2\r\n${SHA1_END}:52256179`);
  await ready(page);
  const field = page.getByLabel('Mot de passe à tester');
  await field.fill('password');
  const option = page.getByRole('checkbox', { name: /Have I Been Pwned/ });
  const search = page.getByRole('button', { name: 'Chercher dans les fuites' });
  await expect(option).not.toBeChecked();
  await expect(search).toHaveCount(0);
  await option.check();
  await expect(search).toBeVisible();
  expect(urls).toEqual([]);

  await search.click();
  const tool = page.locator('#outil');
  await expect(tool).toContainText('Présent dans les fuites connues');
  expect(urls).toEqual(['https://api.pwnedpasswords.com/range/5BAA6']);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  // Autre mot de passe : le résultat disparaît et rien ne repart sans un nouveau clic
  await field.fill('password et la suite');
  await expect(tool).not.toContainText('Présent dans les fuites connues');
  expect(urls).toHaveLength(1);
  await search.click();
  await expect(tool).toContainText('Absent des fuites connues');

  // L'autorisation n'est pas mémorisée
  await page.reload();
  await field.fill('password');
  await expect(option).not.toBeChecked();
});

test('une panne du service n’est jamais présentée comme une absence de fuite', async ({ page }) => {
  await mockPwned(page, 'indisponible', 503);
  await ready(page, '/en/tools/password-strength/');
  await page.getByLabel('Password to test').fill('password');
  await page.getByRole('checkbox', { name: /Have I Been Pwned/ }).check();
  await page.getByRole('button', { name: 'Search known leaks' }).click();
  await expect(page.locator('#outil')).toContainText('The search did not complete');
  await expect(page.locator('#outil')).not.toContainText('Not found in the leaks');
});

test('tient compte de ce qui est tapé avant le chargement du script', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_astro/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/outils/force-mot-de-passe/', { waitUntil: 'commit' });
  await page.getByLabel('Mot de passe à tester').fill('password');
  await expect(page.locator('astro-island[ssr]').first()).toBeAttached();
  await expect(page.locator('.ps-parts')).toHaveCount(0);
  release();
  await expect(page.locator('.ps-parts')).toBeVisible();
  await expect(page.getByLabel('Mot de passe à tester')).toHaveValue('password');
});
