import { setTheme } from './helpers/theme';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Une page de chaque famille, dans les deux langues.
const PAGES = [
  '/',
  '/en/',
  '/a-propos/',
  '/en/about/',
  '/competences/',
  '/projets/',
  '/projets/homelab-proxmox/',
  '/projets/migrations-messagerie/',
  '/parcours/',
  '/ressources/',
  '/cheatsheets/',
  '/contact/',
  '/en/skills/',
  '/en/projects/',
  '/en/projects/homelab-proxmox/',
  '/en/career/',
  '/en/resources/',
  '/en/contact/',
  '/blog/',
  '/en/blog/',
  '/blog/spf-dkim-dmarc-expliques/',
  '/blog/java4shell-cve-2026-114938/',
  '/cheatsheets/bios-uefi/',
  '/en/cheatsheets/',
  '/en/cheatsheets/bios-uefi-keys/',
  '/en/blog/spf-dkim-dmarc-explained/',
  '/blog/categorie/dns/',
  '/outils/',
  '/en/tools/',
  '/outils/dns/',
  '/outils/propagation-dns/',
  '/outils/ics-decouper/',
  '/outils/ics-comparer/',
  '/outils/ics-fusionner/',
  '/outils/ics-reparer/',
  '/outils/analyseur-rapport-dmarc/',
  '/outils/ics-vers-excel-csv/',
  '/outils/csv-vers-ics/',
  '/outils/en-tetes-email/',
  '/outils/calculateur-reseau/',
  '/outils/encodeur-decodeur/',
  '/outils/generateur-mot-de-passe/',
  '/outils/force-mot-de-passe/',
  '/outils/generateur-spf-dmarc/',
  '/outils/verificateur-liste-noire/',
  '/outils/comparateur-textes/',
  '/outils/convertisseur-csv-json/',
  '/outils/beautifier-code/',
  '/outils/formateur-json/',
  '/en/tools/dns/',
  '/en/tools/dns-propagation/',
  '/en/tools/ics-splitter/',
  '/de/tools/ics-datei-aufteilen/',
  '/en/tools/ics-compare/',
  '/en/tools/ics-merge/',
  '/en/tools/ics-validator/',
  '/en/tools/dmarc-report-analyzer/',
  '/en/tools/ics-to-csv/',
  '/en/tools/csv-to-ics/',
  '/en/tools/email-headers/',
  '/en/tools/subnet-calculator/',
  '/en/tools/latency-test/',
  '/en/tools/speed-test/',
  '/en/tools/encoder-decoder/',
  '/en/tools/password-generator/',
  '/en/tools/password-strength/',
  '/en/tools/spf-dmarc-generator/',
  '/en/tools/blocklist-checker/',
  '/en/tools/text-compare/',
  '/en/tools/csv-json-converter/',
  '/en/tools/code-beautifier/',
  '/en/tools/json-formatter/',
  '/outils/convertisseur-unites/',
  '/outils/test-latence/',
  '/outils/test-debit/',
  '/en/tools/unit-converter/',
  '/outils/seo/',
  '/en/tools/seo/',
  '/outils/sitemap/',
  '/outils/verificateur-p256/',
  '/outils/testeur-regex/',
  '/en/tools/sitemap/',
  '/mentions-legales/',
  '/confidentialite/',
  '/en/privacy/',
  '/accessibilite/',
  '/en/accessibility/',
  '/404.html',
  '/design/',
];

for (const theme of ['dark', 'light'] as const) {
  for (const path of PAGES) {
    test(`WCAG 2.2 AA : ${path} (thème ${theme})`, async ({ page }) => {
      await setTheme(page, theme);
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
        ),
      ).toEqual([]);
    });
  }
}

test('le bandeau de consentement est accessible et atteint en premier au clavier', async ({
  page,
}) => {
  await page.goto('/');
  const banner = page.getByRole('region', { name: 'Gestion des cookies' });
  await expect(banner).toBeVisible();
  await page.keyboard.press('Tab'); // le bandeau précède tout le reste de la page : son lien d'information est atteint en premier
  await expect(banner.getByRole('link')).toBeFocused();
  const results = await new AxeBuilder({ page }).include('.consent').analyze();
  expect(results.violations).toEqual([]);
});

test('refuser mémorise le choix sans charger Google Analytics', async ({ page }) => {
  const google: string[] = [];
  page.on(
    'request',
    (r) => /googletagmanager|google-analytics/.test(r.url()) && google.push(r.url()),
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Refuser' }).click();
  await expect(page.locator('.consent')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.consent')).toHaveCount(0);
  expect(google).toEqual([]);
});

test('le sélecteur de langue mène à la page équivalente', async ({ page }) => {
  await page.goto('/blog/spf-dkim-dmarc-expliques/');
  await page.getByRole('link', { name: 'English', exact: true }).first().click();
  await expect(page).toHaveURL(/\/en\/blog\/spf-dkim-dmarc-explained\/$/);
});

test('le thème est clair par défaut, même si le système est sombre, et sans bouton dans l’en-tête', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('banner').locator('[data-theme-switch]')).toHaveCount(0);
});

test('les réglages de lecture du pied de page changent et mémorisent le papier', async ({
  page,
}) => {
  await page.goto('/');
  const group = page.getByRole('contentinfo').getByRole('group', { name: 'Thème' });
  await group.getByRole('button', { name: 'sombre' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await group.getByRole('button', { name: 'clair' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await group.getByRole('button', { name: 'système' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); // « système » est un choix explicite
});

test('le curseur du site est actif par défaut et se coupe depuis le pied de page', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'off');
  const cursorOf = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).cursor);
  // Deux formes distinctes, intégrées en data: (aucune requête) : flèche sur le texte, réticule sur le cliquable
  const arrow = await cursorOf('main');
  const pointer = await cursorOf('main a[href]');
  expect(arrow).toContain('data:image/svg+xml');
  expect(pointer).toContain('data:image/svg+xml');
  expect(pointer).not.toEqual(arrow);
  const group = page.getByRole('contentinfo').getByRole('group', { name: 'Curseur' });
  await group.getByRole('button', { name: 'système' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'off');
  expect(await cursorOf('main a[href]')).not.toContain('data:image');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'off');
  await group.getByRole('button', { name: 'violet' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'off');
});

test('changer de page garde le même document : curseur, thème et scripts suivent', async ({
  page,
}) => {
  await setTheme(page, 'dark');
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/');
  // Marqueur posé dans le document : il ne survit que si la page n'est pas rechargée.
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  const html = page.locator('html');
  const banner = page.getByRole('banner');

  await banner.getByRole('button', { name: 'Sous-menu Profil' }).click();
  await banner.getByRole('link', { name: 'Compétences', exact: true }).click();
  await expect(page).toHaveURL(/\/competences\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
  // Attributs de <html> reposés après l'échange : thème choisi, classe « js », curseur du site
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveClass(/\bjs\b/);
  await expect(html).toHaveAttribute('lang', 'fr');
  expect(await page.locator('main').evaluate((el) => getComputedStyle(el).cursor)).toContain(
    'data:image/svg+xml',
  );

  // Les scripts de la nouvelle page tournent une seule fois : Ctrl+K ouvre la palette, Échap la ferme. On attend que
  // search.js, relancé après l'échange, ait branché ses raccourcis (sous charge, la touche partait parfois avant).
  await expect(page.locator('#search')).toHaveAttribute('data-ready', '');
  await page.keyboard.press('Control+k');
  await expect(page.locator('#search')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search')).not.toHaveAttribute('open', '');

  // Page à scripts propres (MiniSearch puis reference.js, dont l'ordre n'est plus garanti) : la recherche fonctionne.
  await banner.getByRole('link', { name: 'Cheatsheets', exact: true }).first().click();
  await expect(page).toHaveURL(/\/cheatsheets\/$/);
  await page.locator('main a[href$="/cheatsheets/powershell-m365/"]').first().click();
  await expect(page).toHaveURL(/\/cheatsheets\/powershell-m365\/$/);
  await page.locator('[data-reference]').getByRole('searchbox').fill('get-mailbox');
  await expect(page.locator('[data-ref-results] > li > article').first()).toBeVisible();
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);

  // Retour arrière : toujours le même document, thème conservé.
  await page.goBack();
  await expect(page).toHaveURL(/\/cheatsheets\/$/);
  await expect(html).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
  expect(errors).toEqual([]);
});

test('les touches BIOS/UEFI : la recherche trouve un constructeur sans entrée vide', async ({
  page,
}) => {
  await page.goto('/cheatsheets/bios-uefi/');
  await page.getByRole('searchbox').fill('thinkpad');
  const first = page.locator('[data-ref-results] > li > article').first();
  await expect(first).toContainText('Lenovo');
  await expect(first).toContainText('Menu de démarrage');
});

test('sans JavaScript, le contenu reste lisible', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'light' });
  const page = await context.newPage();
  await page.goto('http://localhost:4321/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-theme-switch]')).toBeHidden();
  await context.close();
});

for (const path of [
  '/',
  '/cheatsheets/bios-uefi/',
  '/blog/spf-dkim-dmarc-expliques/',
  '/terminal/',
  '/projets/',
  '/search/',
])
  test(`aucun défilement horizontal de 320 à 1920 px : ${path}`, async ({ page }) => {
    for (const width of [320, 390, 768, 1220, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} à ${width}px`).toBeLessThanOrEqual(0);
    }
  });

test("le lien d'évitement est le premier élément atteint au clavier et mène au contenu", async ({
  page,
}) => {
  // Choix de cookies déjà fait : sinon le bandeau, inséré en tête de page, est atteint avant le lien d'évitement (voulu).
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto('/blog/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Aller au contenu' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#contenu')).toBeFocused();
});

test.describe('menu de navigation sur petit écran', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('le bouton Contact reste visible sans ouvrir le menu', async ({ page }) => {
    await page.goto('/projets/');
    const contact = page.getByRole('banner').getByRole('link', { name: 'Contact' });
    await expect(contact).toBeVisible();
    await contact.click();
    await expect(page).toHaveURL(/\/contact\/$/);
  });

  test('le bouton Menu déplie la navigation ; Échap la replie et rend le focus', async ({
    page,
  }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Menu', exact: true });
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toBeVisible();
    await nav.getByRole('link', { name: 'Réalisations' }).focus();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(nav).toBeHidden();
  });

  test('sans JavaScript, la navigation reste visible et le bouton est absent', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
    });
    const page = await context.newPage();
    await page.goto('http://localhost:4321/');
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
    await expect(page.locator('[data-nav-toggle]')).toBeHidden();
    await context.close();
  });
});

test('le bandeau de consentement ne décale pas la page (CLS) et ne masque pas la fin de page', async ({
  page,
}) => {
  // Le bandeau est dans le flux (collé en bas, sans rembourrage sur le corps) : la position du contenu avec,
  // puis sans (choix déjà fait), doit être identique.
  await page.goto('/');
  await expect(page.locator('.consent')).toBeVisible();
  const mainTop = () =>
    page.locator('#contenu').evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const withBanner = await mainTop();
  await expect(page.locator('.consent')).toHaveCSS('position', 'sticky');

  const footerLink = page.getByRole('button', { name: 'Gérer les cookies' });
  await footerLink.scrollIntoViewIfNeeded();
  const banner = await page.locator('.consent').boundingBox();
  const link = await footerLink.boundingBox();
  expect(link!.y + link!.height).toBeLessThanOrEqual(banner!.y);

  await page.getByRole('button', { name: 'Refuser' }).click();
  await page.reload();
  await expect(page.locator('.consent')).toHaveCount(0);
  expect(await mainTop()).toBe(withBanner);
});

test('la navigation principale : cinq entrées, Contact en bouton, page courante signalée', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/competences/');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(nav.getByRole('link')).toHaveText([
    'Profil',
    'Réalisations',
    'Blog',
    'Outils',
    'Cheatsheets',
  ]);
  const profile = nav.getByRole('link', { name: 'Profil', exact: true });
  await expect(profile).toHaveAttribute('aria-current', 'true');
  await profile.hover();
  await expect(nav.locator('#subnav-profile').getByRole('link')).toHaveText([
    'À propos',
    'Parcours',
    'Compétences',
  ]);
  await expect(nav.getByRole('link', { name: 'Compétences' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('banner').getByRole('link', { name: 'Contact' })).toBeVisible();
});

test('sur un article, « Blog » est allumé dans le menu, sans sous-navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/spf-dkim-dmarc-expliques/');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(nav.getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('navigation', { name: 'Ressources', exact: true })).toHaveCount(0);
});

test("chaque page a un fil d'Ariane et le détail d'une réalisation renvoie vers sa liste", async ({
  page,
}) => {
  await page.goto('/projets/homelab-proxmox/');
  const crumbs = page.getByRole('navigation', { name: "Fil d'Ariane" });
  await expect(crumbs.getByRole('link')).toHaveText(['Accueil', 'Réalisations']);
  await expect(crumbs.locator('[aria-current="page"]')).toContainText('Homelab');
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(ld).toContain('BreadcrumbList');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
});

test('le pied de page est structuré et donne accès aux deux CV', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  for (const name of ['Profil', 'Ressources', 'Contact'])
    await expect(footer.getByRole('heading', { name })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'CV en français (PDF)' })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Resume in English (PDF)' })).toBeVisible();
});

test('au survol de « Outils », un sous-menu court : catégories, accès direct, liste entière ; Échap le ferme', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  const dns = nav.getByRole('link', { name: 'DNS Lookup' });
  await expect(dns).toBeHidden();
  await nav.getByRole('link', { name: 'Outils', exact: true }).hover();
  await expect(dns).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Tous les outils' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Terminal' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dns).toBeHidden();
  // Une catégorie mène à sa partie de la page Outils
  await page.mouse.move(0, 600);
  await nav.getByRole('link', { name: 'Outils', exact: true }).hover();
  await nav.getByRole('link', { name: 'Données et code' }).click();
  await expect(page).toHaveURL(/\/outils\/#data$/);
  await expect(page.locator('#data-title')).toBeInViewport();
});

test('au clavier, un sous-menu s’ouvre par son bouton, pas au simple passage du focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  const career = nav.getByRole('link', { name: 'Parcours' });
  const toggle = nav.getByRole('button', { name: 'Sous-menu Profil' });
  await nav.getByRole('link', { name: 'Profil', exact: true }).focus();
  await expect(career).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Réalisations' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(career).toBeVisible();
  // Échap ferme et rend le focus au bouton
  await career.focus();
  await page.keyboard.press('Escape');
  await expect(career).toBeHidden();
  await expect(toggle).toBeFocused();
  // Sortir du sous-menu avec Tab le ferme
  await page.keyboard.press('Enter');
  await nav.getByRole('link', { name: 'Compétences' }).focus();
  await page.keyboard.press('Tab');
  await expect(career).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // Un clic ailleurs aussi
  await toggle.click();
  await page.mouse.move(700, 700);
  await expect(career).toBeVisible();
  await page.mouse.click(5, 700);
  await expect(career).toBeHidden();
});

for (const theme of ['light', 'dark'] as const)
  test(`axe : les deux sous-menus ouverts, thème ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/competences/');
    for (const name of ['Profil', 'Outils']) {
      const toggle = page.getByRole('button', { name: `Sous-menu ${name}` });
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('.has-sub[data-sub-open] .subnav')).toHaveCSS('opacity', '1');
      const { violations } = await new AxeBuilder({ page }).include('.site-header').analyze();
      expect(violations).toEqual([]);
    }
  });

test('SEO : les cheatsheets ont leur liste en HTML, des liens associés et des données structurées', async ({
  page,
}) => {
  await page.goto('/cheatsheets/reseau/');
  const list = page.locator('details.ref-all');
  await expect(list.locator('summary')).toContainText('entrées');
  await expect(list.locator('li').first()).toContainText('nslookup');
  await expect(page.getByRole('heading', { name: 'Pour aller plus loin' })).toBeVisible();
  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}',
  );
  const types = ld['@graph'].map((n: { '@type': string }) => n['@type']);
  expect(types).toEqual(expect.arrayContaining(['TechArticle', 'BreadcrumbList']));
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/og\/cheatsheet-reseau\.png$/,
  );
});

test('SEO : les pages du portfolio déclarent leur type et une image de partage propre', async ({
  page,
}) => {
  const expected: Record<string, string> = {
    '/a-propos/': 'AboutPage',
    '/parcours/': 'ProfilePage',
    '/competences/': 'CollectionPage',
    '/projets/': 'CollectionPage',
    '/projets/migrations-messagerie/': 'CreativeWork',
    '/ressources/': 'CollectionPage',
  };
  for (const [path, type] of Object.entries(expected)) {
    await page.goto(path);
    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}',
    );
    expect(
      ld['@graph'].map((n: { '@type': string | string[] }) => [n['@type']].flat()).flat(),
      path,
    ).toContain(type);
    await expect(page.locator('meta[property="og:image"]'), path).not.toHaveAttribute(
      'content',
      /\/og-image\.png$/,
    );
  }
});

test('easter egg : le code Konami affiche puis retire les lignes de construction', async ({
  page,
}) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/egg-guides/);
  for (const key of [
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'b',
    'a',
  ])
    await page.keyboard.press(key);
  await expect(html).toHaveClass(/egg-guides/);
  await expect(
    page.getByRole('status').filter({ hasText: 'Lignes de construction' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(html).not.toHaveClass(/egg-guides/);
});
