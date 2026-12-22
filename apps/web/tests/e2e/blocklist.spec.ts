import AxeBuilder from '@axe-core/playwright';
import { BLOCKLISTS } from '@grichard/tools-core/dns/blocklists';
import { expect, test, type Page } from '@playwright/test';
import { stubDoh } from './helpers/doh';

// Aucune requête DNS réelle : les résolveurs publics et les listes sont simulés.
const FR = '/outils/verificateur-liste-noire/';
const TEST6 = '2.0.0.0.0.0.f.7.f.f.f.f.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0';

/** Toutes les listes en bon état : chacune connaît ses entrées de test. */
function healthyLists() {
  const zone: Record<string, Record<string, string[]>> = {};
  for (const l of BLOCKLISTS)
    for (const name of l.kind === 'ip' ? ['2.0.0.127', TEST6] : ['test'])
      zone[`${name}.${l.zone}`] = { A: ['127.0.0.2'], TXT: ['Test entry'] };
  return zone;
}
async function ready(page: Page, path = FR) {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}
const check = async (page: Page, value: string) => {
  await page.locator('#bl-query').fill(value);
  await page.getByRole('button', { name: 'Vérifier', exact: true }).click();
};
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => v.id);
};

test('adresse listée : motif, page de retrait, lien partageable', async ({ page }) => {
  const zone = healthyLists();
  zone['34.216.184.93.bl.spamcop.net'] = { A: ['127.0.0.2'], TXT: ['Blocked - see spamcop'] };
  const log = await stubDoh(page, zone);
  await ready(page);
  expect(log).toEqual([]); // rien n'est demandé avant le clic
  await check(page, '93.184.216.34');

  const tool = page.locator('#outil');
  await expect(
    page.getByRole('heading', { name: /Listes noires\s: 93\.184\.216\.34/ }),
  ).toBeFocused();
  await expect(tool).toContainText('Une inscription trouvée.');
  await expect(tool).toContainText('Inscription chez SpamCop');
  await expect(tool).toContainText('Motif : Blocked - see spamcop');
  await expect(tool).toContainText(/Aucune inscription sur : .*Mailspike/);
  await expect(page.getByRole('link', { name: /retrait chez SpamCop/ })).toHaveAttribute(
    'href',
    'https://www.spamcop.net/bl.shtml?93.184.216.34',
  );
  await expect(page.getByRole('link', { name: /^Spamhaus/ })).toBeVisible();
  for (const scheme of ['light', 'dark'] as const) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
    expect(await axe(page), scheme).toEqual([]);
  }

  await expect(page).toHaveURL(/\?q=93\.184\.216\.34$/);
  await page.reload();
  await expect(tool).toContainText('Inscription chez SpamCop');
});

test('domaine : lui-même, adresses du SPF et serveurs MX', async ({ page }) => {
  await stubDoh(page, {
    ...healthyLists(),
    'example.fr': {
      TXT: ['v=spf1 ip4:93.184.216.50 include:envoi.test -all'],
      MX: ['10 mx.example.fr.'],
    },
    'mx.example.fr': { A: ['93.184.216.40'], AAAA: ['2606:4700:4700::1112'] },
    '40.216.184.93.dnsbl.spfbl.net': { A: ['127.0.0.4'] },
    'example.fr.dbl.nordspam.com': { A: ['127.0.0.2'] },
  });
  await ready(page);
  await check(page, 'https://example.fr/contact');
  const targets = page.locator('.bl-target');
  await expect(targets).toHaveCount(4);
  await expect(targets.nth(0)).toContainText('Inscription chez NordSpam DBL');
  await expect(targets.nth(0)).toContainText('Aucun motif publié');
  await expect(targets.nth(1)).toContainText('Adresse d’envoi autorisée par SPF');
  await expect(targets.nth(2)).toContainText('Serveur de réception mx.example.fr');
  await expect(targets.nth(2)).toContainText('sur les 11 listes qui ont répondu');
  await expect(targets.nth(2)).toContainText('SPFBL ne connaît pas de serveur d’envoi');
  await expect(targets.nth(3)).toContainText('sur les 7 listes qui ont répondu');
  await expect(page.getByRole('link', { name: 'Analyser des en-têtes' })).toBeVisible();
});

test('une liste qui ne reconnaît pas son entrée de test est « sans réponse »', async ({ page }) => {
  const zone = healthyLists();
  delete zone['2.0.0.127.psbl.surriel.com'];
  await stubDoh(page, zone);
  await ready(page);
  await check(page, '93.184.216.34');
  const tool = page.locator('#outil');
  await expect(tool).toContainText('sur les 10 listes qui ont répondu');
  await expect(tool).toContainText('Sans réponse, donc sans conclusion : PSBL.');

  await page.unrouteAll();
  await stubDoh(page, {});
  await page.getByRole('button', { name: 'Revérifier' }).click();
  await expect(tool).toContainText('Aucune liste n’a répondu : impossible de conclure.');
  await expect(tool).not.toContainText('Aucune inscription');
});

test('erreurs de saisie, domaine inexistant et panne du DNS', async ({ page }) => {
  await stubDoh(page, healthyLists());
  await ready(page);
  const field = page.locator('#bl-query');
  const error = page.locator('#bl-query-error');
  await check(page, '192.168.1.10');
  await expect(error).toContainText('privée ou réservée');
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await field.pressSequentially('0');
  await expect(error).toHaveCount(0);
  await check(page, 'inexistant.fr');
  await expect(error).toContainText('n’existe pas');

  await page.unrouteAll();
  await page.route(/cloudflare-dns\.com|dns\.google/, (route) => route.abort());
  await check(page, 'example.fr');
  await expect(page.getByRole('alert')).toContainText('Aucun résolveur DNS public');
});

test('reprend le texte saisi avant le chargement du script', async ({ page }) => {
  await stubDoh(page, healthyLists());
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_astro/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/en/tools/blocklist-checker/', { waitUntil: 'commit' });
  await page.locator('#bl-query').fill('93.184.216.34');
  release();
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.locator('#outil')).toContainText('No listing found on the 11 lists');
});
