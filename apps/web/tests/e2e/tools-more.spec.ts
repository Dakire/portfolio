import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { zipStore } from '@grichard/tools-core/zip';
import { mailZone, stubDoh } from './helpers/doh';

// Un outil est « hydraté » quand Astro a retiré l'attribut ssr de son îlot.
async function ready(page: Page, path: string) {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(path);
  await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
}

test.describe('encodeur / décodeur', () => {
  test('encode en Base64 et lit un JWT', async ({ page }) => {
    await ready(page, '/outils/encodeur-decodeur/');
    await page.locator('#enc-base64-in').fill('hello');
    await expect(page.locator('#enc-base64-out')).toHaveValue('aGVsbG8=');

    await page.getByRole('tab', { name: 'JWT' }).click();
    const token = [
      Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),
      Buffer.from('{"sub":"123","exp":4102444800}').toString('base64url'),
      'signature',
    ].join('.');
    await page.locator('#enc-jwt-in').fill(token);
    await expect(page.locator('pre.code-block').first()).toContainText('HS256');
    await expect(page.locator('pre.code-block').nth(1)).toContainText('"sub": "123"');
  });

  test('calcule des empreintes', async ({ page }) => {
    await ready(page, '/outils/encodeur-decodeur/');
    await page.getByRole('tab', { name: 'Empreintes' }).click();
    await page.locator('#enc-hash-in').fill('abc');
    await expect(
      page.getByText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'),
    ).toBeVisible(); // SHA-256 de « abc »
    await expect(page.getByText('900150983cd24fb0d6963f7d28e17f72')).toBeVisible(); // MD5 de « abc »
  });
});

test.describe('calculatrice réseau', () => {
  test('décrit un réseau IPv4 et le découpe', async ({ page }) => {
    await ready(page, '/outils/calculateur-reseau/');
    await page.getByLabel('Adresse et masque ou préfixe').fill('192.168.1.10/24');
    await page.getByRole('button', { name: 'Calculer' }).click();
    await expect(page.getByText('192.168.1.255', { exact: true }).first()).toBeVisible(); // broadcast
    await expect(page.getByText('255.255.255.0', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('table').first()).toBeVisible(); // découpage en sous-réseaux
  });

  test('refuse une saisie invalide', async ({ page }) => {
    await ready(page, '/outils/calculateur-reseau/');
    await page.getByLabel('Adresse et masque ou préfixe').fill('999.1.1.1');
    await page.getByRole('button', { name: 'Calculer' }).click();
    await expect(page.locator('#cidr-input-error')).not.toBeEmpty();
  });
});

const event = (uid: string, summary: string, day: string) =>
  [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SUMMARY:${summary}`,
    `DTSTART:${day}T090000Z`,
    `DTEND:${day}T100000Z`,
    'END:VEVENT',
  ].join('\r\n');
const calendar = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//test//FR', ...events, 'END:VCALENDAR', ''].join(
    '\r\n',
  );
const upload = (page: Page, selector: string, name: string, body: string) =>
  page
    .locator(selector)
    .setInputFiles({ name, mimeType: 'text/calendar', buffer: Buffer.from(body) });

test.describe('outils ICS', () => {
  test('découpe un calendrier en fichiers', async ({ page }) => {
    await ready(page, '/outils/ics-decouper/');
    await upload(
      page,
      '#ics-file',
      'agenda.ics',
      calendar(
        event('A', 'Evt A', '20250101'),
        event('B', 'Evt B', '20250102'),
        event('C', 'Evt C', '20250103'),
      ),
    );
    await page.locator('#split-count').fill('1');
    await expect(
      page.getByRole('cell', { name: 'agenda-partie-3.ics', exact: true }),
    ).toBeVisible();
  });

  test('page en allemand : découpe, bandeau et recherche dans la bonne langue', async ({
    page,
  }) => {
    await page.goto('/de/tools/ics-datei-aufteilen/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.getByRole('button', { name: 'Ablehnen' }).click();
    await expect(page.locator('astro-island:not([ssr])').first()).toBeAttached();
    await upload(
      page,
      '#ics-file',
      'kalender.ics',
      calendar(event('A', 'Termin A', '20250101'), event('B', 'Termin B', '20250102')),
    );
    await page.locator('#split-count').fill('1');
    await expect(page.getByText('2 Termine auf 2 Dateien verteilt')).toBeVisible();

    // Menu en anglais : la recherche répond dans cette langue, et la page reste déclarée en allemand
    await page.locator('[data-search-open]').click();
    await page.locator('#search-input').fill('splitter');
    await expect(page.locator('#search-results a[href*="/en/tools/ics-splitter/"]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });

  test('fusionne plusieurs calendriers, signale un fichier illisible et retire les doublons', async ({
    page,
  }) => {
    await ready(page, '/outils/ics-fusionner/');
    const ics = (name: string, body: string) => ({
      name,
      mimeType: 'text/calendar',
      buffer: Buffer.from(body),
    });
    const input = page.locator('#ics-merge-files');
    await input.setInputFiles(
      ics('a.ics', calendar(event('A', 'Evt A', '20250101'), event('B', 'Evt B', '20250102'))),
    );
    await expect(page.getByText('Ajoutez au moins deux calendriers')).toBeVisible();
    await input.setInputFiles([
      ics('b.ics', calendar(event('B', 'Evt B', '20250102'), event('C', 'Evt C', '20250103'))),
      ics('note.ics', 'pas un calendrier'),
    ]);
    await expect(
      page.locator('.tool h2 + p', { hasText: '3 événements, à partir de 2 fichiers' }),
    ).toBeVisible();
    await expect(page.getByText('1 doublon identique retiré.')).toBeVisible();
    await expect(page.getByText('1 fichier illisible n’est pas dans le résultat.')).toBeVisible();

    await page.getByRole('button', { name: 'Retirer note.ics' }).click();
    await expect(input).toBeFocused();
    await expect(page.getByText('illisible')).toHaveCount(0);

    await page.getByLabel('Nom du calendrier').fill('Équipe, 2025');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /^Télécharger/ }).click(),
    ]);
    expect(file.suggestedFilename()).toMatch(/\.ics$/);
    const text = await readFile(await file.path(), 'utf-8');
    expect(text.match(/BEGIN:VCALENDAR/g)).toHaveLength(1);
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(3);

    await page.getByLabel('Retirer les doublons').uncheck();
    await expect(
      page.locator('.tool h2 + p', { hasText: '4 événements, à partir de 2 fichiers' }),
    ).toBeVisible();
  });

  test('répare un fichier refusé et donne un calendrier valide', async ({ page }) => {
    await ready(page, '/outils/ics-reparer/');
    await upload(
      page,
      '#ics-repair-file',
      'casse.ics',
      'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Sans date\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Point\nDTSTART:2025-01-10T09:00:00Z\n',
    );
    await expect(page.getByText('toutes sont corrigées dans le nouveau fichier')).toBeVisible();
    await expect(page.getByText('Événement sans date')).toBeVisible();
    await expect(page.getByText('Concerne : Sans date')).toBeVisible();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /^Télécharger/ }).click(),
    ]);
    expect(file.suggestedFilename()).toBe('casse-corrige.ics');
    const path = await file.path();
    const text = await readFile(path, 'utf-8');
    expect(text).toContain('DTSTART:20250110T090000Z');
    expect(text.trimEnd().endsWith('END:VEVENT\r\nEND:VCALENDAR')).toBe(true);
    // Le fichier corrigé, repassé dans l'outil, est sans erreur
    await upload(page, '#ics-repair-file', 'corrige.ics', text);
    await expect(page.getByText('Aucune erreur trouvée')).toBeVisible();
  });

  test('convertit un calendrier en Excel et en CSV', async ({ page }) => {
    await ready(page, '/outils/ics-vers-excel-csv/');
    await page.getByLabel('Afficher les heures dans ce fuseau').selectOption('Europe/Paris');
    await upload(
      page,
      '#ics-table-file',
      'agenda.ics',
      calendar(
        'BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Réunion; équipe\r\nDTSTART:20250715T070000Z\r\nDTEND:20250715T080000Z\r\nEND:VEVENT',
      ),
    );
    await expect(page.getByRole('cell', { name: '09:00' })).toBeVisible();
    const get = async (name: RegExp) => {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name }).click(),
      ]);
      return { name: file.suggestedFilename(), data: await readFile(await file.path()) };
    };
    const csv = await get(/en CSV/);
    expect(csv.name).toBe('agenda.csv');
    expect(csv.data.toString()).toMatch(/^\ufeffTitre;Date de début;/);
    expect(csv.data.toString()).toContain('"Réunion; équipe";2025-07-15;09:00;2025-07-15;10:00');
    const xlsx = await get(/pour Excel/);
    expect(xlsx.name).toBe('agenda.xlsx');
    expect(xlsx.data.subarray(0, 2).toString()).toBe('PK');
    expect(xlsx.data.toString()).toContain('Réunion; équipe');
  });

  test('convertit un tableau en calendrier, et fait choisir une colonne inconnue', async ({
    page,
  }) => {
    await ready(page, '/outils/csv-vers-ics/');
    await page.getByLabel('Fuseau horaire du tableau').selectOption('Europe/Paris');
    await page
      .locator('#csv-ics-input')
      .fill('Quoi\tQuand ça\tHeure\nRéunion\t15/01/2027\t9h30\nRaté\t31/02/2027\t9h\n');
    await expect(page.getByText('Aucune colonne de date reconnue')).toBeVisible();
    await page.locator('#csv-ics-col-startDate').selectOption({ label: 'Quand ça' });
    await page.locator('#csv-ics-col-title').selectOption({ label: 'Quoi' });
    await expect(page.getByRole('cell', { name: '2027-01-15 09:30' })).toBeVisible();
    await expect(page.getByText('Ligne 3 : date de début illisible')).toBeVisible();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /^Télécharger/ }).click(),
    ]);
    const text = await readFile(await file.path(), 'utf-8');
    expect(text).toContain('DTSTART:20270115T083000Z');
    expect(text).toContain('SUMMARY:Réunion');
  });

  test('compare deux calendriers (source moins destination)', async ({ page }) => {
    await ready(page, '/outils/ics-comparer/');
    await upload(
      page,
      '#ics-source',
      'source.ics',
      calendar(event('1', 'Réunion', '20250110'), event('2', 'Déjeuner', '20250111')),
    );
    await upload(
      page,
      '#ics-destination',
      'destination.ics',
      calendar(event('1', 'Réunion', '20250110')),
    );
    await expect(page.locator('.stat-card.is-accent .stat-number')).toHaveText('1'); // un événement à importer
    await expect(page.getByRole('cell', { name: 'Déjeuner' })).toBeVisible();
  });

  test('refuse un fichier qui n’est pas un calendrier', async ({ page }) => {
    await ready(page, '/outils/ics-decouper/');
    await upload(page, '#ics-file', 'note.ics', 'ceci n’est pas un calendrier');
    await expect(page.locator('#ics-file-error')).not.toBeEmpty();
  });
});

test.describe('analyseur d’en-têtes d’e-mail', () => {
  test('analyse l’exemple et affiche constats et tableaux', async ({ page }) => {
    await ready(page, '/outils/en-tetes-email/');
    await page.getByRole('button', { name: 'Charger un exemple' }).click();
    await expect(page.locator('.finding').first()).toBeVisible();
    await expect(page.getByRole('table').first()).toBeVisible();
  });

  test('refuse un texte qui n’est pas un en-tête', async ({ page }) => {
    await ready(page, '/outils/en-tetes-email/');
    await page.getByLabel('En-têtes complets du message').fill('bonjour tout le monde');
    await page.getByRole('button', { name: 'Analyser' }).click();
    await expect(page.locator('#mail-headers-error')).toContainText('ne ressemble pas');
  });
});

test.describe('DNS Lookup', () => {
  test('analyse un domaine messagerie en bon état (résolveurs simulés)', async ({ page }) => {
    await stubDoh(page, mailZone('exemple.test'));
    await ready(page, '/outils/dns/');
    await page.getByLabel('Domaine à analyser').fill('exemple.test');
    await page.getByRole('button', { name: 'Analyser' }).click();
    for (const id of ['addresses', 'mx', 'spf', 'dkim', 'dmarc', 'ns', 'dnssec'])
      await expect(page.locator(`#check-${id}`)).toBeAttached();
    await expect(page.getByRole('heading', { name: /exemple\.test/ }).first()).toBeFocused(); // le focus arrive sur le résultat
  });

  test('signale un domaine inexistant', async ({ page }) => {
    await stubDoh(page, {});
    await ready(page, '/outils/dns/');
    await page.getByLabel('Domaine à analyser').fill('inexistant.test');
    await page.getByRole('button', { name: 'Analyser' }).click();
    await expect(page.locator('.finding').first()).toBeVisible();
  });

  test('refuse une adresse IP comme domaine', async ({ page }) => {
    await ready(page, '/outils/dns/');
    await page.getByLabel('Domaine à analyser').fill('192.168.1.1');
    await page.getByRole('button', { name: 'Analyser' }).click();
    await expect(page.locator('#dns-domain-error')).not.toBeEmpty();
  });

  test('relance l’analyse d’un lien partagé', async ({ page }) => {
    await stubDoh(page, mailZone('exemple.test'));
    await ready(page, '/outils/dns/?d=exemple.test');
    await expect(page.locator('#check-spf')).toBeAttached();
    await expect(page.getByLabel('Domaine à analyser')).toHaveValue('exemple.test');
  });
});

test.describe('propagation DNS', () => {
  test('compare les réponses de plusieurs résolveurs (simulés)', async ({ page }) => {
    // Résolveurs JSON simulés ; les résolveurs binaires sont coupés (« en échec », sans fausser le verdict)
    for (const host of [
      'cloudflare-dns.com/dns-query',
      'dns.google/resolve',
      'doh.dns.sb/dns-query',
      'dns.alidns.com/resolve',
    ]) {
      await page.route(`https://${host}*`, (route) =>
        route.fulfill({
          contentType: 'application/dns-json',
          json: {
            Status: 0,
            Answer: [{ name: 'exemple.test.', type: 1, TTL: 300, data: '203.0.113.7' }],
          },
        }),
      );
    }
    for (const host of [
      'dns.quad9.net',
      'dnsforge.de',
      'odvr.nic.cz',
      'freedns.controld.com',
      'public.dns.iij.jp',
    ])
      await page.route(`https://${host}/**`, (route) => route.abort());
    await ready(page, '/outils/propagation-dns/');
    await page.getByLabel(/Nom à vérifier/).fill('exemple.test');
    await page.getByLabel(/Valeur attendue/).fill('203.0.113.7');
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await expect(page.locator('.resolver-row')).toHaveCount(9);
    await expect(page.locator('.verdict')).toContainText(/propag/i);
  });
});

test.describe('analyseur de rapport DMARC', () => {
  const xml = (domain: string, id: string, rows: string) =>
    `<feedback><report_metadata><org_name>google.com</org_name><report_id>${id}</report_id><date_range><begin>1767225600</begin><end>1767311999</end></date_range></report_metadata><policy_published><domain>${domain}</domain><p>none</p></policy_published>${rows}</feedback>`;
  const row = (ip: string, count: number, ok: string, spf: string) =>
    `<record><row><source_ip>${ip}</source_ip><count>${count}</count><policy_evaluated><disposition>none</disposition><dkim>${ok}</dkim><spf>${ok}</spf></policy_evaluated></row><auth_results><spf><domain>${spf}</domain><result>pass</result></spf></auth_results></record>`;

  test('lit un ZIP : bilan, causes, domaine au choix, export CSV', async ({ page }) => {
    await ready(page, '/outils/analyseur-rapport-dmarc/');
    const zip = zipStore([
      {
        name: 'a.xml.gz',
        data: gzipSync(
          xml(
            'example.com',
            '1',
            row('192.0.2.1', 90, 'pass', 'example.com') +
              row('198.51.100.2', 10, 'fail', 'sendgrid.net'),
          ),
        ),
      },
      { name: 'b.xml', data: xml('example.org', '2', row('192.0.2.9', 3, 'pass', 'example.org')) },
      { name: 'lisez-moi.txt', data: 'rien' },
    ]);
    await page
      .locator('#dmarc-report-file')
      .setInputFiles({ name: 'r.zip', mimeType: 'application/zip', buffer: Buffer.from(zip) });
    await expect(page.getByRole('heading', { name: 'Bilan de example.com' })).toBeVisible();
    await expect(page.getByText('10 messages sur 100 échouent à DMARC.')).toBeVisible();
    const failing = page.getByRole('table', { name: 'Expéditeurs en échec' });
    await expect(failing.getByRole('row').nth(1)).toContainText('198.51.100.2');
    await expect(failing).toContainText('SendGrid');
    await expect(page.getByText('lisez-moi.txt')).toBeVisible();

    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /en CSV/ }).click(),
    ]);
    const csv = await readFile(await file.path(), 'utf-8');
    expect(csv.trimEnd().split('\r\n')).toHaveLength(4);

    await page.locator('#dmarc-report-domain').selectOption('example.org');
    await expect(page.getByText('Tous les messages passent DMARC.')).toBeVisible();
  });

  test('exemple, fichier refusé et accessibilité du résultat', async ({ page }) => {
    await ready(page, '/outils/analyseur-rapport-dmarc/');
    await upload(page, '#dmarc-report-file', 'x.xml', '<html></html>');
    await expect(page.locator('#dmarc-report-file-error')).toContainText('pas un rapport DMARC');
    await page.getByRole('button', { name: 'Voir un exemple' }).click();
    await expect(page.getByRole('heading', { name: 'Bilan de example.com' })).toBeVisible();
    await expect(page.locator('#dmarc-report-file-error')).toHaveCount(0);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      const { violations } = await new AxeBuilder({ page }).include('#outil').analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    }
  });
});
