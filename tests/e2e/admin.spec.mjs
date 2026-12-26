import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { fileURLToPath } from 'node:url';

const PHOTO_REELLE = fileURLToPath(new URL('../../assets/photos/vitrine/boucles-pierre-bleue.webp', import.meta.url));
const tiroir = (page, nom) => page.locator('details.admin__tiroir', { has: page.locator('.admin__nom', { hasText: nom }) });

async function ouvrirAdmin(page) {
  await page.route(/gold-api|er-api/, (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto('/admin.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function editer(page, nom, actions) {
  const t = tiroir(page, nom).first();
  await t.locator('summary').click();
  await actions(t);
  await t.getByRole('button', { name: 'Enregistrer' }).click();
  return t;
}

test('admin : noindex, non relié depuis le site public, sans champ secret', async ({ page }) => {
  await ouvrirAdmin(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.goto('/');
  await expect(page.locator('a[href*="admin"]')).toHaveCount(0);
});

test('prix libre : visible seulement après activation « Prix public »', async ({ page }) => {
  await ouvrirAdmin(page);
  await editer(page, 'Bague fleur', async (t) => {
    await t.getByLabel('Prix en dirhams (libre)').fill('12345');
    await t.getByLabel('Carats').selectOption('18');
    await t.getByLabel('Disponibilité').selectOption('disponible');
  });
  await page.goto('/');
  const carte = page.locator('.carte', { hasText: 'Bague fleur' });
  await expect(carte).toContainText('18 carats');
  await expect(carte).toContainText('Disponible en boutique');
  await expect(carte.locator('.carte__prix')).toHaveCount(0);
  await page.goto('/admin.html');
  await editer(page, 'Bague fleur', (t) => t.getByLabel('Prix public').check());
  await page.goto('/');
  await expect(page.locator('.carte', { hasText: 'Bague fleur' }).locator('.carte__prix')).toHaveText(/12\s345 MAD/);
});

test('saisies refusées : prix invalide, prix public sans prix', async ({ page }) => {
  await ouvrirAdmin(page);
  const t = await editer(page, 'Bague fleur', async (x) => { await x.getByLabel('Prix en dirhams (libre)').fill('-3'); });
  await expect(t.locator('.admin__erreurs')).toContainText('Prix invalide');
  await t.getByLabel('Prix en dirhams (libre)').fill('');
  await t.getByLabel('Prix public').check();
  await t.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(t.locator('.admin__erreurs')).toContainText('Saisissez un prix');
});

test('masquer une pièce la retire de la vitrine publique', async ({ page }) => {
  await ouvrirAdmin(page);
  await editer(page, 'Collier de perles', (t) => t.getByLabel('Afficher dans la vitrine').uncheck());
  await page.goto('/');
  await expect(page.locator('.carte', { hasText: 'Collier de perles' })).toHaveCount(0);
});

test('2 vraies photos : vignettes et vue animée dans le tiroir public', async ({ page }) => {
  await ouvrirAdmin(page);
  const t = tiroir(page, 'Boucles pierre bleue').first();
  await t.locator('summary').click();
  await t.locator('input[type="file"]').setInputFiles(PHOTO_REELLE);
  await expect(t.locator('.admin__photo')).toHaveCount(2);
  await t.getByRole('button', { name: 'Enregistrer' }).click();
  await page.goto('/');
  await page.locator('.carte', { hasText: 'Boucles pierre bleue' }).click();
  await expect(page.locator('#fiche-vignettes button')).toHaveCount(2);
  const avant = await page.locator('#fiche-image').getAttribute('src');
  await page.locator('#fiche-anime').click();
  await expect(page.locator('#fiche-anime')).toHaveText('Arrêter la vue animée');
  await expect.poll(() => page.locator('#fiche-image').getAttribute('src'), { timeout: 4000 }).not.toBe(avant);
  expect((await page.locator('#fiche-image').boundingBox()).width).toBeLessThanOrEqual(206.5);
});

test('photo refusée si ce n’est pas une image', async ({ page }) => {
  await ouvrirAdmin(page);
  const t = tiroir(page, 'Bague fleur').first();
  await t.locator('summary').click();
  await t.locator('input[type="file"]').setInputFiles({ name: 'faux.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await expect(page.locator('#annonce')).toContainText('Format refusé');
  await expect(t.locator('.admin__photo')).toHaveCount(1);
});

test('admin : accessibilité axe et cibles ≥ 44 px', async ({ page }) => {
  await ouvrirAdmin(page);
  await tiroir(page, 'Parure beldi').locator('summary').click();
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  const petites = await page.locator('a:visible, button:visible, summary:visible, select:visible, input:visible:not([type=radio]):not([type=checkbox]):not(.visuellement-cache), label.bouton:visible').evaluateAll((l) => l
    .map((n) => ({ t: (n.textContent || n.name || '').trim().slice(0, 30), r: n.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44)).map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`));
  expect(petites).toEqual([]);
});

test('site public : aucune promesse de panier, paiement ou livraison', async ({ page }) => {
  await page.goto('/');
  const texte = await page.locator('body').innerText();
  expect(texte).toContain('Pas de vente, de paiement ni de livraison en ligne');
  expect(texte).not.toMatch(/panier|ajouter au panier|payer maintenant|livraison offerte|commander en ligne/i);
});

test('pièce ajoutée : vraie photo obligatoire avant affichage, remplace la photo provisoire', async ({ page }) => {
  await ouvrirAdmin(page);
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Ajouter une pièce' }).click();
  const t = page.locator('details.admin__tiroir[open]');
  await t.getByLabel('Afficher dans la vitrine').check();
  await t.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(t.locator('.admin__erreurs')).toContainText('vraie photo');
  await t.locator('input[type="file"]').setInputFiles(PHOTO_REELLE);
  await expect(t.locator('.admin__photo')).toHaveCount(1);
  await expect(t.locator('.admin__photo img')).toHaveAttribute('src', /^data:image\//);
  await t.getByLabel('Nom', { exact: true }).fill('Boucles saphir test');
  await t.getByRole('button', { name: 'Enregistrer' }).click();
  await page.goto('/');
  await expect(page.locator('.carte', { hasText: 'Boucles saphir test' }).locator('img')).toHaveAttribute('src', /^data:image\//);
});

test('bague fleur : ajouter une 2e photo garde sa vraie photo', async ({ page }) => {
  await ouvrirAdmin(page);
  const t = tiroir(page, 'Bague fleur').first();
  await t.locator('summary').click();
  await t.locator('input[type="file"]').setInputFiles(PHOTO_REELLE);
  await expect(t.locator('.admin__photo')).toHaveCount(2);
  await expect(t.locator('.admin__photo img').first()).toHaveAttribute('src', /bague-fleur\.webp$/);
});
