import AxeBuilder from '@axe-core/playwright';
import { LATENCY_TARGETS } from '@grichard/tools-core/net/latency';
import { expect, test, type Page } from '@playwright/test';

// Playwright bloque de lui-même les adresses en « /favicon.ico » dès qu'une route est posée : ces serveurs y sont « Sans réponse », seuls les
// autres (Google, régions, Discord…) sont vérifiés ici. Aucun serveur réel n'est joint : les origines mesurées sont simulées, le test ne dépend pas du réseau.
const ready = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.locator('#outil astro-island[ssr]')).toHaveCount(0);
};
const origins = new Set(LATENCY_TARGETS.map((t) => new URL(t.url).origin));

async function axe(page: Page) {
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    const { violations } = await new AxeBuilder({ page }).include('#outil').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }
}

test.describe('test de latence', () => {
  test('rien ne part avant le clic ; tous les serveurs sont mesurés, un serveur muet est signalé', async ({
    page,
  }) => {
    let calls = 0;
    await page.route(
      (url) => origins.has(url.origin),
      (route) => {
        calls += 1;
        return route.request().url().includes('github.com')
          ? route.abort()
          : route.fulfill({ status: 200, body: '' });
      },
    );
    await ready(page, '/outils/test-latence/');
    expect(calls).toBe(0);
    await page.getByRole('button', { name: 'Lancer le test' }).click();
    await expect(page.locator('.verdict')).toContainText('Le plus rapide', { timeout: 20_000 });
    await expect(page.locator('#outil table')).toHaveCount(7);
    await expect(page.locator('#outil tbody tr')).toHaveCount(LATENCY_TARGETS.length);
    await expect(page.getByRole('row', { name: /GitHub/ })).toContainText('Sans réponse');
    await expect(page.getByRole('row', { name: /Google/ })).toContainText('0/10');
    await expect(page.getByRole('row', { name: /Steam/ })).toContainText('0/10');
    for (const name of ['Régions Valorant', 'Régions Counter-Strike 2', 'Régions cloud (AWS)'])
      await expect(
        page.getByRole('region', { name }).getByRole('row', { name: /^Paris/ }),
      ).toContainText(/\d+ ms/);
    // Aucun code de fournisseur (« eu-west-3 », « ams-nl ») affiché à la place d'un nom de lieu
    const names = await page.locator('#outil tbody th').allInnerTexts();
    expect(names.filter((n) => /^[a-z]{2,3}-/.test(n))).toEqual([]);
    // Repères partagés : Francfort sert à Fortnite et à EUNE, mesuré une seule fois, affiché dans les deux tableaux
    await expect(page.getByRole('row', { name: /^EUW \(Amsterdam\)/ })).toContainText('0/10');
    const cells = async (name: RegExp) =>
      (await page.getByRole('row', { name }).locator('td').allInnerTexts()).join();
    expect(await cells(/^EUNE/)).toBe(await cells(/^Europe \(Francfort\)/));
    await expect(page.getByRole('heading', { name: 'Résultats' })).toBeFocused();
    await axe(page);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

  test('un seul groupe, puis arrêt en cours de route', async ({ page }) => {
    await page.route(
      (url) => origins.has(url.origin),
      (route) => {
        // Riot ne répond jamais : le test reste en cours, à 7 serveurs sur 8, jusqu'au clic sur « Stop »
        if (!route.request().url().includes('riotgames'))
          return route.fulfill({ status: 200, body: '' });
      },
    );
    await ready(page, '/en/tools/latency-test/');
    await page.getByRole('checkbox', { name: 'Common websites' }).uncheck();
    await page.getByRole('checkbox', { name: 'Fortnite regions' }).uncheck();
    await page.getByRole('checkbox', { name: 'League of Legends regions' }).uncheck();
    await page.getByRole('checkbox', { name: 'Valorant regions' }).uncheck();
    await page.getByRole('checkbox', { name: 'Counter-Strike 2 regions' }).uncheck();
    await page.getByRole('checkbox', { name: 'Cloud regions (AWS)' }).uncheck();
    await page.getByRole('button', { name: 'Start the test' }).click();
    await expect(page.locator('#outil table')).toHaveCount(1);
    await expect(page.locator('.verdict')).toContainText('Testing: 7 of 8', {
      timeout: 15_000,
    });
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.locator('.verdict')).toContainText('Test stopped: 7 of 8');
    await page.getByRole('checkbox', { name: 'Game services' }).uncheck();
    await expect(page.getByRole('alert')).toContainText('at least one group');
  });
});

test.describe('test de débit', () => {
  const stub = (page: Page, seen: string[]) =>
    page.route('https://speed.cloudflare.com/**', async (route) => {
      const url = new URL(route.request().url());
      seen.push(url.pathname);
      await new Promise((done) => setTimeout(done, 20));
      await route
        .fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'timing-allow-origin': '*',
            'content-type': 'application/octet-stream',
          },
          body: Buffer.alloc(Number(url.searchParams.get('bytes') ?? 0)),
        })
        .catch(() => {});
    });

  test('mode léger : débits, latence, et aucun bilan envoyé', async ({ page }) => {
    const seen: string[] = [];
    await stub(page, seen);
    await ready(page, '/outils/test-debit/');
    expect(seen).toEqual([]);
    await page.getByLabel(/^Léger/).check({ force: true });
    await page.getByRole('button', { name: 'Lancer le test' }).click();
    await expect(page.getByRole('button', { name: 'Relancer' })).toBeVisible({ timeout: 25_000 });
    await expect(page.locator('.verdict')).toContainText(/Téléchargement : .+ Mbit\/s/);
    // Latence en charge non mesurée sur des réponses aussi courtes : jamais affichée comme « 0 ms »
    await expect(page.locator('.stat-card').nth(3).locator('.stat-number')).toHaveText('–');
    expect(new Set(seen)).toEqual(new Set(['/__down', '/__up']));
    await axe(page);
  });

  test('serveur injoignable : message clair, relance possible', async ({ page }) => {
    await page.route('https://speed.cloudflare.com/**', (route) => route.abort());
    await ready(page, '/en/tools/speed-test/');
    await page.getByRole('button', { name: 'Start the test' }).click();
    await expect(page.locator('.verdict')).toContainText('did not answer', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible();
  });
});
