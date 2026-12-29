// Gros fichiers : le calcul se fait dans un worker, la page reste utilisable et le résultat est complet.
import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, path: string) {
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
const reset = (page: Page) =>
  page.evaluate(() => ((window as unknown as { longest: number }).longest = 0));
const longest = (page: Page) =>
  page.evaluate(() => (window as unknown as { longest: number }).longest);
const downloaded = async (page: Page, name: string) => {
  const save = page.waitForEvent('download');
  await page.getByRole('button', { name }).click();
  return readFile(await (await save).path(), 'utf8');
};

const event = (i: number) =>
  `BEGIN:VEVENT\r\nUID:e${i}@example.com\r\nDTSTART:20260${1 + (i % 9)}10T090000Z\r\nDTEND:20260${1 + (i % 9)}10T100000Z\r\nSUMMARY:Réunion ${i}\r\nDESCRIPTION:Ordre du jour ${i}\r\nEND:VEVENT`;
const calendar = (from: number, to: number) =>
  Buffer.from(
    `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${Array.from({ length: to - from }, (_, i) => event(from + i)).join('\r\n')}\r\nEND:VCALENDAR\r\n`,
  );
const pick = (page: Page, id: string, name: string, buffer: Buffer) =>
  page.locator(id).setInputFiles({ name, mimeType: 'text/calendar', buffer });

test('formateur JSON : 26 000 objets, mise en forme sans figer la page', async ({ page }) => {
  await open(page, '/outils/formateur-json/');
  await page.evaluate(() => {
    const el = document.querySelector<HTMLTextAreaElement>('#json-input');
    if (!el) return;
    const rows = Array.from({ length: 26_000 }, (_, id) => ({
      id,
      nom: `Client ${id}`,
      b: 1,
      a: { v: [1, 2] },
    }));
    el.value = JSON.stringify(rows);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.getByRole('status').filter({ hasText: 'JSON valide' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('#json-output-cut')).toContainText('Seul le début est affiché');

  // Seuls les réglages changent : c'est ici que la page se figeait plusieurs secondes
  await reset(page);
  await page.getByLabel('4 espaces').check({ force: true });
  await page.getByLabel('Trier les clés').check();
  await expect(page.locator('#json-output')).toHaveValue(/^\[\n {4}\{\n {8}"a"/, {
    timeout: 15_000,
  });
  expect(await longest(page)).toBeLessThan(1000);
  const all = JSON.parse(await downloaded(page, 'Télécharger')) as { nom: string }[];
  expect(all).toHaveLength(26_000);
  expect(all.at(-1)?.nom).toBe('Client 25999');
});

test('formateur JSON : aller à l’erreur, effacer', async ({ page }) => {
  await open(page, '/outils/formateur-json/');
  const input = page.locator('#json-input');
  await input.fill('{"a":1,\n"b":}');
  await page.getByRole('button', { name: "Aller à l'erreur" }).click();
  await expect(input).toBeFocused();
  expect(await input.evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(12);
  await page.getByRole('button', { name: 'Effacer' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Collez du JSON' })).toBeVisible();
  await expect(page.locator('#json-output')).toHaveValue('');
});

test('comparateur ICS : 20 000 événements, inversion, options et export', async ({ page }) => {
  await open(page, '/outils/ics-comparer/');
  // De vrais fichiers : un contenu fourni en mémoire serait décodé dans la page par Playwright, ce qui fausserait la mesure
  const [a, b] = [test.info().outputPath('a.ics'), test.info().outputPath('b.ics')];
  await writeFile(a, calendar(0, 20_000));
  await writeFile(b, calendar(1000, 20_005));
  await reset(page);
  await page.locator('#ics-source').setInputFiles(a);
  await page.locator('#ics-destination').setInputFiles(b);
  const missing = page.locator('.stat-card.is-accent .stat-number');
  await expect(missing).toHaveText('1000', { timeout: 20_000 });
  const file = await downloaded(page, 'Télécharger');
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1000);
  expect(file).toContain('SUMMARY:Réunion 999\r\n');

  await page.getByRole('button', { name: 'Inverser' }).click();
  await expect(missing).toHaveText('5', { timeout: 20_000 });
  await page.getByLabel(/description/i).uncheck();
  await expect(missing).toHaveText('5');
  expect(await longest(page)).toBeLessThan(1000);
});

test('comparateur ICS : fichier refusé signalé seul, puis remplacé', async ({ page }) => {
  await open(page, '/outils/ics-comparer/');
  await pick(page, '#ics-source', 'note.ics', Buffer.from('pas un calendrier'));
  await expect(page.locator('#ics-source-error')).toContainText('ne ressemble pas');
  await pick(page, '#ics-destination', 'b.ics', calendar(0, 2));
  await expect(page.locator('.stat-card')).toHaveCount(0);
  await pick(page, '#ics-source', 'a.ics', calendar(0, 3));
  await expect(page.locator('.stat-card.is-accent .stat-number')).toHaveText('1');
  await expect(page.locator('#ics-source-error')).toHaveCount(0);
});

test('fusion ICS : 20 000 événements dont 5 000 doublons', async ({ page }) => {
  await open(page, '/outils/ics-fusionner/');
  const [a, b] = [test.info().outputPath('a.ics'), test.info().outputPath('b.ics')];
  await writeFile(a, calendar(0, 10_000));
  await writeFile(b, calendar(5000, 15_000));
  await reset(page);
  await page.locator('#ics-merge-files').setInputFiles([a, b]);
  await expect(page.locator('.tool h2 + p')).toHaveText(
    '15000 événements, à partir de 2 fichiers',
    {
      timeout: 20_000,
    },
  );
  const file = await downloaded(page, 'Télécharger');
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(15_000);
  expect(await longest(page)).toBeLessThan(1000);
});

test('ICS vers Excel et réparation : 20 000 événements', async ({ page }) => {
  await open(page, '/outils/ics-vers-excel-csv/');
  const path = test.info().outputPath('gros.ics');
  await writeFile(path, calendar(0, 20_000));
  await reset(page);
  await page.locator('#ics-table-file').setInputFiles(path);
  await expect(page.locator('.tool h2 + p')).toContainText('20000 événements', { timeout: 30_000 });
  const csv = await downloaded(page, 'Télécharger en CSV');
  expect(csv.trimEnd().split('\r\n')).toHaveLength(20_001);
  expect(await longest(page)).toBeLessThan(1000);

  await open(page, '/outils/ics-reparer/');
  await reset(page);
  await page.locator('#ics-repair-file').setInputFiles(path);
  await expect(page.getByText('20000 événements importables')).toBeVisible({ timeout: 30_000 });
  expect(await longest(page)).toBeLessThan(1000);
});

test('découpeur ICS : 20 000 événements, modes, fichier seul et archive', async ({ page }) => {
  await open(page, '/outils/ics-decouper/');
  const path = test.info().outputPath('gros.ics');
  await writeFile(path, calendar(0, 20_000));
  await reset(page);
  await page.locator('#ics-file').setInputFiles(path);
  const total = page.getByText(/événements répartis en/);
  await expect(total).toHaveText('20000 événements répartis en 200 fichiers', { timeout: 20_000 });
  await page.locator('#split-count').fill('5000');
  await expect(total).toHaveText('20000 événements répartis en 4 fichiers', { timeout: 20_000 });
  const part = await downloaded(page, 'Télécharger : gros-partie-4.ics');
  expect(part.match(/BEGIN:VEVENT/g)).toHaveLength(5000);
  expect(part).toContain('SUMMARY:Réunion 19999\r\n');

  await page.locator('input[name=split-mode][value=month]').check({ force: true });
  await expect(total).toHaveText('20000 événements répartis en 9 fichiers', { timeout: 20_000 });
  const zip = await downloaded(page, 'Tout télécharger');
  expect(zip.startsWith('PK')).toBe(true);
  expect(zip.match(/BEGIN:VEVENT/g)).toHaveLength(20_000);
  expect(await longest(page)).toBeLessThan(1000);

  // Un fichier refusé remplace l'ancien résultat
  await pick(page, '#ics-file', 'note.ics', Buffer.from('pas un calendrier'));
  await expect(page.locator('#ics-file-error')).toContainText('ne ressemble pas');
  await expect(total).toHaveCount(0);
});

test('rapport DMARC : 40 000 lignes', async ({ page }) => {
  await open(page, '/outils/analyseur-rapport-dmarc/');
  const row = (i: number) =>
    `<record><row><source_ip>10.${i % 200}.${i % 250}.1</source_ip><count>2</count><policy_evaluated><disposition>none</disposition><dkim>fail</dkim><spf>${i % 2 ? 'pass' : 'fail'}</spf></policy_evaluated></row><auth_results><spf><domain>example.com</domain><result>pass</result></spf></auth_results></record>`;
  const path = test.info().outputPath('gros.xml');
  await writeFile(
    path,
    `<feedback><policy_published><domain>example.com</domain><p>none</p></policy_published>${Array.from({ length: 40_000 }, (_, i) => row(i)).join('')}</feedback>`,
  );
  await reset(page);
  await page.locator('#dmarc-report-file').setInputFiles(path);
  await expect(page.locator('.verdict')).toContainText(/40\s000 messages sur 80\s000/, {
    timeout: 30_000,
  });
  expect(await longest(page)).toBeLessThan(1000);
});
