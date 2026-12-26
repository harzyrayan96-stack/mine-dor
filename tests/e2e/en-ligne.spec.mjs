// Vérification du lien public (lancée seulement avec EN_LIGNE=<url>) : vraies API, aucun bouchon.
import { test, expect } from '@playwright/test';

const URL_PUBLIQUE = process.env.EN_LIGNE;
test.skip(!URL_PUBLIQUE, 'EN_LIGNE non défini');

function surveiller(page) {
  const erreurs = [];
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(e.message));
  return erreurs;
}

test('accueil, tiroir devis et rendez-vous, réseaux, sans erreur ni violation CSP', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: URL_PUBLIQUE });
  const erreurs = surveiller(page);
  await page.goto(URL_PUBLIQUE, { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveText("L'or, la lumière et le geste juste.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('.hero a[href="https://web.facebook.com/laminedorcasablanca"]')).toBeVisible();
  await expect(page.locator('#entete-instagram')).toHaveAttribute('href', 'https://www.instagram.com/laminedorjewellery/');
  await expect(page.locator('a[href^="tel:"], a[href*="wa.me/"]')).toHaveCount(0);
  await expect(page.locator('.carte')).toHaveCount(15);
  await page.locator('.carte').first().click();
  const fiche = page.locator('#fiche');
  await expect(fiche.getByRole('button', { name: 'Demander un devis' })).toBeVisible();
  await fiche.getByRole('button', { name: 'Demander un devis' }).click();
  await expect(page.locator('#fiche-annonce')).toContainText('Demande de devis copiée');
  await fiche.getByRole('button', { name: 'Demander un rendez-vous' }).click();
  await expect(page.locator('#fiche-annonce')).toContainText('Demande de rendez-vous copiée');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/rendez-vous en boutique/);
  await expect(fiche.getByRole('link', { name: 'Envoyer sur Instagram' })).toHaveAttribute('href', /laminedorjewellery/);
  expect(erreurs).toEqual([]);
});

test('cours de l’or réel : 18, 21, 24 carats avec source et heure (ou section masquée si API indisponible)', async ({ page }) => {
  const erreurs = surveiller(page);
  await page.goto(URL_PUBLIQUE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  const cours = page.locator('#cours');
  if (await cours.isVisible()) {
    await expect(page.locator('#cours-liste li')).toHaveCount(3);
    await expect(cours).toContainText(/MAD/);
    await expect(cours).toContainText(/gold-api/i);
    test.info().annotations.push({ type: 'cours', description: (await page.locator('#cours-liste').innerText()).replace(/\s+/g, ' ') });
  } else {
    test.info().annotations.push({ type: 'cours', description: 'API indisponible : section masquée' });
  }
  expect(erreurs).toEqual([]);
});

test('admin de démonstration : noindex, liste des pièces, aucun champ secret', async ({ page }) => {
  const erreurs = surveiller(page);
  await page.goto(`${URL_PUBLIQUE}/admin.html`, { waitUntil: 'networkidle' });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('details.admin__tiroir')).toHaveCount(16);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
