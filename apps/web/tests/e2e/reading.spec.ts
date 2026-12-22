import { expect, test } from '@playwright/test';

// Confort de lecture et navigation dans les pages longues.
const ARTICLE = '/blog/spf-dkim-dmarc-expliques/';

test('le retour en haut flotte sur une page longue, puis reprend sa place dans le pied de page', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })),
  );
  await page.goto(ARTICLE);
  const link = page.getByRole('link', { name: 'Haut de page' });
  await expect(link).not.toHaveAttribute('data-float');
  await page.evaluate(() => scrollTo(0, innerHeight * 3));
  await expect(link).toHaveAttribute('data-float');
  await expect(link).toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(link).not.toHaveAttribute('data-float');

  await page.evaluate(() => scrollTo(0, innerHeight * 3));
  await expect(link).toHaveAttribute('data-float');
  await link.click();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.locator('#contenu')).toBeFocused();
});

test('le sommaire d’un article reste sous l’en-tête fixe et marque la partie lue', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ARTICLE);
  const toc = page.getByRole('navigation', { name: 'Sommaire' });
  const link = toc.getByRole('link').nth(2);
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'true');
  await expect(toc.locator('[aria-current]')).toHaveCount(1);
  const header = await page.locator('.site-header').boundingBox();
  const box = await toc.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
});

for (const path of [
  ARTICLE,
  '/blog/',
  '/cheatsheets/powershell-m365/',
  '/projets/homelab-proxmox/',
])
  test(`${path} tient dans 320 px de large, fil d’Ariane sur une ligne`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const crumbs = page.getByRole('navigation', { name: "Fil d'Ariane" });
    expect((await crumbs.boundingBox())!.height).toBeLessThanOrEqual(48);
  });
