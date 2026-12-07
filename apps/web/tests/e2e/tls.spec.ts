import { setTheme } from './helpers/theme';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Turnstile et tools.php sont simulés : aucun test ne dépend du réseau.
const TURNSTILE_STUB = `window.turnstile = { render(el, o) { setTimeout(() => o.callback('jeton-test'), 0); return 'w1'; }, reset() {}, remove() {} };`;

const REPORT = {
  url: 'https://www.exemple.fr/',
  host: 'www.exemple.fr',
  ip: '203.0.113.7',
  protocol: 'TLSv1.3',
  verdict: 'affected',
  deadline: '2027-03-15T00:00:00Z',
  root: { name: 'Exemple Root R4', served: false, p256: false, known: false },
  score: 62,
  summary: { critical: 1, important: 1, info: 0, passed: 4 },
  chain: [
    {
      position: 0,
      role: 'leaf',
      subject: 'www.exemple.fr',
      issuer: 'Exemple CA E1',
      selfSigned: false,
      key: { type: 'EC', bits: 256, curve: 'P-256' },
      signature: 'ecdsa-with-SHA256',
      notBefore: '2026-12-01T00:00:00Z',
      notAfter: '2027-03-01T00:00:00Z',
    },
    {
      position: 1,
      role: 'intermediate',
      subject: 'Exemple CA E1',
      issuer: 'Exemple Root R4',
      selfSigned: false,
      key: { type: 'EC', bits: 256, curve: 'P-256' },
      signature: 'ecdsa-with-SHA384',
      notBefore: '2024-01-01T00:00:00Z',
      notAfter: '2029-01-01T00:00:00Z',
    },
  ],
  checks: [
    {
      id: 'ca_p256',
      category: 'chrome',
      severity: 'critical',
      status: 'fail',
      data: {
        cas: ['Exemple CA E1'],
        root: 'Exemple Root R4',
        viaRoot: false,
        deadline: '2027-03-15T00:00:00Z',
        leafNotAfter: '2027-03-01T00:00:00Z',
        leafExpiresBefore: true,
      },
    },
    {
      id: 'leaf_key',
      category: 'chrome',
      severity: 'important',
      status: 'warn',
      data: { type: 'EC', bits: 256, curve: 'P-256' },
    },
    {
      id: 'chain_complete',
      category: 'chain',
      severity: 'important',
      status: 'pass',
      data: { count: 2 },
    },
    {
      id: 'hostname',
      category: 'chain',
      severity: 'critical',
      status: 'pass',
      data: { host: 'www.exemple.fr', names: ['www.exemple.fr'] },
    },
    {
      id: 'validity',
      category: 'chain',
      severity: 'critical',
      status: 'pass',
      data: { notBefore: '2026-12-01T00:00:00Z', notAfter: '2027-03-01T00:00:00Z', days: 84 },
    },
    {
      id: 'protocol',
      category: 'chain',
      severity: 'info',
      status: 'pass',
      data: { protocol: 'TLSv1.3' },
    },
  ],
};

test('vérificateur P-256 : verdict, chaîne et points à corriger, accessible', async ({ page }) => {
  let sent: Record<string, unknown> = {};
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: TURNSTILE_STUB }),
  );
  await page.route('**/tools.php*', (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { success: true, data: { csrf: 'jeton-csrf' } } });
    sent = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ json: { success: true, message: 'OK', data: REPORT } });
  });
  await page.goto('/outils/verificateur-p256/');
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
  await page.getByLabel('Nom de domaine ou adresse du site').fill('www.exemple.fr');
  await page.getByRole('button', { name: 'Vérifier la chaîne' }).click();

  await expect(page.getByRole('heading', { name: 'Rapport', exact: true })).toBeFocused();
  expect(sent).toEqual({ tool: 'tls', url: 'www.exemple.fr', turnstileToken: 'jeton-test' });
  const report = page.getByRole('region', { name: 'Rapport', exact: true });
  const items = report.locator('h3 + ul > li');
  await expect(items.first()).toContainText('Une autorité à clé P-256 signe cette chaîne');
  await expect(items.first()).toContainText('expire le 1 mars 2027, avant l’échéance');
  await expect(items.nth(1)).toContainText('Clé du certificat du site en ECDSA P-256');
  await expect(report.getByText('Concerné', { exact: true })).toBeVisible();
  await expect(report).toContainText('15 mars 2027');
  const chain = page.getByRole('region', { name: 'Chaîne envoyée par le serveur' });
  await expect(chain.getByRole('row')).toHaveCount(3);
  // Rang 2 (après l'en-tête et le certificat du site) : l'intermédiaire P-256.
  await expect(chain.getByRole('row').nth(2)).toContainText('ECDSA P-256 (visée par Chrome)');
  await expect(chain.getByRole('row').nth(1)).not.toContainText('visée par Chrome');

  for (const theme of ['dark', 'light'] as const) {
    await setTheme(page, theme);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id} (${theme})`)).toEqual([]);
  }
});

test('vérificateur P-256 en anglais : erreur traduite', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: TURNSTILE_STUB }),
  );
  await page.route('**/tools.php*', (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { success: true, data: { csrf: 'jeton-csrf' } } });
    return route.fulfill({ status: 502, json: { success: false, code: 'tls_error' } });
  });
  await page.goto('/en/tools/p256-checker/');
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
  await page.getByLabel('Domain name or site address').fill('example.com');
  await page.getByRole('button', { name: 'Check the chain' }).click();
  await expect(page.getByRole('alert')).toContainText('does not answer HTTPS on port 443');
});
