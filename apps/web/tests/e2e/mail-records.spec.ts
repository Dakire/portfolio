import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mailZone, stubDoh } from './helpers/doh';

// Aucune requête DNS réelle : les résolveurs publics sont simulés.
const FR = '/outils/generateur-spf-dmarc/';

async function ready(page: Page, path = FR) {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}
const value = (page: Page, id: 'spf' | 'dmarc') =>
  page.getByRole('region', { name: id.toUpperCase(), exact: true }).locator('.mr-value').first();
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => v.id);
};

test('écrit SPF et DMARC au fil des choix, sans interroger le DNS', async ({ page }) => {
  const log = await stubDoh(page, mailZone());
  await ready(page);
  await expect(page.getByText('Choisissez au moins un expéditeur')).toBeVisible();
  await page.getByLabel('Google Workspace').check();
  await page.getByLabel('OVHcloud').check();
  await page.getByLabel('Autres serveurs ou services').fill('203.0.113.5');
  await expect(value(page, 'spf')).toHaveText(
    'v=spf1 ip4:203.0.113.5 include:_spf.google.com include:mx.ovh.com ~all',
  );
  await page.getByLabel('Refuser (reject)').first().check();
  await page.getByLabel('Adresse qui reçoit les rapports').fill('dmarc@example.fr');
  await expect(value(page, 'dmarc')).toHaveText('v=DMARC1; p=reject; rua=mailto:dmarc@example.fr');

  await page.getByLabel('Ce domaine n’envoie jamais d’e-mail').check();
  await expect(value(page, 'spf')).toHaveText('v=spf1 -all');
  await page.getByLabel('Ce domaine n’envoie jamais d’e-mail').uncheck();
  await expect(value(page, 'spf')).toContainText('include:mx.ovh.com'); // les choix sont gardés
  expect(log).toEqual([]);
});

test('contrôle dans le DNS : requêtes comptées, oubli signalé puis repris', async ({ page }) => {
  const zone = mailZone();
  zone['example.fr']!.TXT = ['v=spf1 include:_spf.google.com include:envoi.test -all'];
  zone['envoi.test'] = { TXT: ['v=spf1 ip4:203.0.113.0/24 -all'] };
  await stubDoh(page, zone);
  await ready(page);
  await page.getByLabel('Domaine', { exact: false }).first().fill('example.fr');
  await page.getByLabel('Google Workspace').check();
  await page.getByRole('button', { name: 'Contrôler dans le DNS' }).click();

  const heading = page.getByRole('heading', { name: 'Contrôle pour example.fr' });
  await expect(heading).toBeFocused();
  const tool = page.locator('#outil');
  await expect(tool).toContainText('1 requête DNS sur 10 autorisées');
  await expect(tool).toContainText('Un SPF existe déjà');
  await expect(tool).toContainText('absents du nouveau : include:envoi.test');
  await expect(tool).toContainText('La nouvelle politique protège moins');
  for (const scheme of ['light', 'dark'] as const) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), scheme);
    expect(await axe(page), scheme).toEqual([]);
  }

  await page.getByRole('button', { name: 'Reprendre les expéditeurs manquants' }).click();
  await expect(value(page, 'spf')).toHaveText(
    'v=spf1 include:_spf.google.com include:envoi.test ~all',
  );
  await expect(heading).toHaveCount(0); // le contrôle ne valait que pour l'ancien enregistrement
  await page.getByRole('button', { name: 'Contrôler dans le DNS' }).click();
  await expect(tool).toContainText('2 requêtes DNS sur 10 autorisées');
  await expect(tool).not.toContainText('ne sont pas repris');
});

test('les erreurs attendent la fin de la saisie et bloquent l’enregistrement', async ({ page }) => {
  await stubDoh(page, mailZone('example.com'));
  await ready(page, '/en/tools/spf-dmarc-generator/');
  const others = page.getByLabel('Other servers or services');
  await others.pressSequentially('0.0.0.0/0');
  await expect(page.locator('#mr-others-error')).toHaveCount(0);
  await others.blur();
  await expect(page.locator('#mr-others-error')).toContainText('Not recognised: 0.0.0.0/0');
  await expect(others).toHaveAttribute('aria-invalid', 'true');
  await expect(value(page, 'spf')).toHaveCount(0);

  await others.fill('mx.ovh.com');
  await expect(page.locator('#mr-others-error')).toHaveCount(0);
  await page.getByRole('button', { name: 'Check in the DNS' }).click();
  await expect(page.locator('#mr-domain')).toBeFocused();
  await expect(page.locator('#mr-domain-error')).toContainText('Enter your domain');
});

test('une panne des résolveurs est annoncée, sans conclusion', async ({ page }) => {
  await page.route(/cloudflare-dns\.com|dns\.google/, (route) => route.abort());
  await ready(page);
  await page.locator('#mr-domain').fill('example.fr');
  await page.getByLabel('Google Workspace').check();
  await page.getByRole('button', { name: 'Contrôler dans le DNS' }).click();
  await expect(page.getByRole('alert')).toContainText('Aucun résolveur DNS public');
  await expect(page.getByText('Aucun SPF publié')).toHaveCount(0);
});

test('reprend ce qui est saisi avant le chargement du script', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_astro/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(FR, { waitUntil: 'commit' });
  await page.getByLabel('Proton Mail').check();
  await page.locator('#mr-reports').fill('dmarc@example.fr');
  await page.getByLabel('Mettre en spam (quarantine)').first().check();
  release();
  await expect(value(page, 'spf')).toHaveText('v=spf1 include:_spf.protonmail.ch ~all');
  await expect(value(page, 'dmarc')).toHaveText(
    'v=DMARC1; p=quarantine; rua=mailto:dmarc@example.fr',
  );
  await expect(page.getByLabel('Proton Mail')).toBeChecked();
});
