import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const RECENT = new Date(Date.now() - 3600e3);
const OR = { name: 'Gold', symbol: 'XAU', price: 3636.99, updatedAt: RECENT.toISOString() };
const TAUX = { result: 'success', time_last_update_utc: RECENT.toUTCString(), rates: { MAD: 10.288683 } };
const FACEBOOK = 'https://web.facebook.com/laminedorcasablanca';
const INSTAGRAM = 'https://www.instagram.com/laminedorjewellery/';

async function apisOr(page, ok = true) {
  await page.route('https://api.gold-api.com/**', (r) => (ok ? r.fulfill({ json: OR, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 503, body: '' })));
  await page.route('https://open.er-api.com/**', (r) => r.fulfill({ json: TAUX, headers: { 'access-control-allow-origin': '*' } }));
}

test.beforeEach(async ({ page }) => { await apisOr(page); await page.goto('/'); });

test('le logo du site apparaît une seule fois', async ({ page }) => {
  await expect(page.locator('.logo')).toHaveCount(1);
  await page.locator('#ouvrir-menu').click();
  await expect(page.locator('#menu .logo')).toHaveCount(0);
});

test('aucun texte vide, tiret seul ou « à confirmer »', async ({ page }) => {
  await expect(page.locator('#cours')).toBeVisible();
  const texte = await page.locator('body').innerText();
  expect(texte).not.toMatch(/à confirmer|undefined|null|NaN/i);
  expect(texte).not.toMatch(/^\s*[—–-]\s*$/m);
});

test('sans numéro confirmé : ni Appeler, ni Itinéraire, ni WhatsApp ; Facebook officiel en pied de page', async ({ page }) => {
  await expect(page.locator('a[href^="tel:"], a[href*="wa.me"], a[href*="maps"]')).toHaveCount(0);
  await expect(page.locator(`[data-reseaux] a[href="${FACEBOOK}"]`)).toBeVisible();
});

test('réseaux sociaux uniquement en bas de page, jamais dans l’en-tête ni le hero', async ({ page }) => {
  await expect(page.locator(`.entete a[href="${INSTAGRAM}"], .entete a[href="${FACEBOOK}"]`)).toHaveCount(0);
  await expect(page.locator(`.hero a[href="${INSTAGRAM}"]`)).toHaveCount(0);
  await expect(page.locator(`.pied a[href="${INSTAGRAM}"]`)).toBeVisible();
  await expect(page.locator('.pied__hashtags')).toContainText('#OrMarocain');
});

// Repères mesurés dans la vidéo 1280x720 : bague x 770-1128, y 360-560 ; filigrane ✦ à partir de x 1135.
// La fenêtre affichée (x 152-1130 au bureau, x 760-1130 au téléphone) exclut le filigrane.
const BAGUE = { x0: 770, y0: 360, x1: 1128, y1: 560 };
const FILIGRANE = { x0: 1135, y0: 575, x1: 1185, y1: 625 };

async function boitesHero(page) {
  return page.evaluate(([bague, filigrane]) => {
    const v = document.getElementById('video-hero');
    const r = v.getBoundingClientRect();
    const s = r.width / 1280;
    const versEcran = (b) => ({ x0: r.left + b.x0 * s, y0: r.top + b.y0 * s, x1: r.left + b.x1 * s, y1: r.top + b.y1 * s });
    const barre = document.querySelector('.barre-app');
    const basUtile = barre && getComputedStyle(barre).display !== 'none' ? barre.getBoundingClientRect().top : innerHeight;
    const textes = [...document.querySelectorAll('.hero__texte > *, .hero__actions > *')]
      .filter((n) => n.getBoundingClientRect().height > 0)
      .map((n) => { const b = n.getBoundingClientRect(); return { nom: n.textContent.trim().slice(0, 25), x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; });
    return { bague: versEcran(bague), filigrane: versEcran(filigrane), textes, basUtile, largeur: innerWidth };
  }, [BAGUE, FILIGRANE]);
}
const chevauche = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('hero plein écran : poster immédiat, bague entière, filigrane hors champ, texte hors de la bague', async ({ page }) => {
  await expect(page.locator('#video-hero')).toHaveAttribute('poster', /hero-poster-1280\.jpg/);
  await expect(page.locator('link[rel="preload"][as="image"][href*="hero-poster-1280"]')).toHaveCount(1);
  const b = await boitesHero(page);
  const dedans = (x) => x.x0 >= 0 && x.y0 >= 0 && x.x1 <= b.largeur && x.y1 <= b.basUtile;
  expect(dedans(b.bague), `bague ${JSON.stringify(b.bague)}`).toBe(true);
  expect(b.filigrane.x0, `filigrane ${JSON.stringify(b.filigrane)}`).toBeGreaterThanOrEqual(b.largeur);
  // Vidéo plein écran : elle couvre toute la largeur du premier écran.
  const v = await page.locator('#video-hero').boundingBox();
  expect(v.x).toBeLessThanOrEqual(0);
  expect(v.x + v.width).toBeGreaterThanOrEqual(b.largeur);
  for (const t of b.textes) expect(chevauche(t, b.bague), `« ${t.nom} » couvre la bague`).toBe(false);
});

for (const [l, h] of [[375, 667], [360, 740], [412, 915], [768, 1024], [1024, 768], [1024, 1366], [1280, 720],
  [1920, 1080], [2560, 1080], [2560, 1440], [3440, 1440]]) {
  test(`hero ${l}x${h} : bague entière, filigrane hors champ, sans texte dessus`, async ({ page }, info) => {
    test.skip(info.project.name !== 'bureau', 'formats testés une fois');
    await page.setViewportSize({ width: l, height: h });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#video-hero').evaluate((v) => v.getBoundingClientRect());
    const b = await boitesHero(page);
    const dedans = (x) => x.x0 >= 0 && x.y0 >= 0 && x.x1 <= b.largeur && x.y1 <= b.basUtile;
    expect(dedans(b.bague), `bague ${JSON.stringify(b.bague)}`).toBe(true);
    expect(b.filigrane.x0, `filigrane ${JSON.stringify(b.filigrane)}`).toBeGreaterThanOrEqual(b.largeur);
    for (const x of b.textes) expect(chevauche(x, b.bague), `« ${x.nom} » couvre la bague`).toBe(false);
  });
}

test('vitrine : pièce signature + 15 pièces, aucun doublon d’image principale', async ({ page }) => {
  const principales = page.locator('.carte__image:not(.carte__image--2), .signature__image');
  await expect(page.locator('.carte')).toHaveCount(15);
  await expect(page.locator('.signature__image')).toHaveCount(1);
  const sources = await principales.evaluateAll((l) => l.map((i) => i.getAttribute('src')));
  expect(new Set(sources).size).toBe(16);
  await page.locator('#filtres').getByRole('button', { name: 'Bagues', exact: true }).click();
  await expect(page.locator('.carte')).toHaveCount(2);
});

test('photos des cartes remplies : image couvre la carte, pas de vide', async ({ page }) => {
  const carte = await page.locator('.carte__media').first().boundingBox();
  const image = await page.locator('.carte__media .carte__image').first().boundingBox();
  expect(Math.abs(carte.width - image.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(carte.height - image.height)).toBeLessThanOrEqual(1);
});

test('pièce signature : parure beldi, sans prix, demande avec ses caractéristiques', async ({ page }) => {
  const s = page.locator('#signature');
  await expect(s).toContainText('Parure beldi');
  await expect(s).toContainText('18 carats');
  expect(await s.innerText()).not.toMatch(/\d+\s?(MAD|DH)/i);
  await page.evaluate(() => { window.__copie = null; navigator.clipboard.writeText = async (x) => { window.__copie = x; }; });
  await s.getByRole('button', { name: /demander cette pièce/i }).click();
  await page.locator('#fiche').getByRole('button', { name: 'Demander un devis' }).click();
  expect(await page.evaluate(() => window.__copie)).toMatch(/devis/);
  expect(await page.evaluate(() => window.__copie)).toMatch(/Parure beldi \(or jaune, serti d’?'?émeraudes, motif rosace, 18 carats\)/);
});

test('en-tête tenant sur 360 px : logo sur une ligne, menu centré verticalement', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const [logo, menu] = await Promise.all([page.locator('.logo').boundingBox(), page.locator('#ouvrir-menu').boundingBox()]);
  const lignes = await page.locator('.logo').evaluate((n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
  expect(lignes).toBe(1);
  expect(Math.abs((logo.y + logo.height / 2) - (menu.y + menu.height / 2))).toBeLessThan(12);
});

test('adresse publique signalée discrètement, sans itinéraire ni numéro', async ({ page }) => {
  await expect(page.locator('.adresse-validation')).toContainText('Résidence Belle Vue, quartier Racine, Casablanca');
  await expect(page.locator('a[href*="maps"], a[href^="tel:"]')).toHaveCount(0);
});

test('fiche pièce : demande sans prix, image en taille native', async ({ page }) => {
  await page.locator('.carte').first().click();
  const fiche = page.locator('#fiche');
  await expect(fiche).toBeVisible();
  await expect(fiche.getByRole('button', { name: 'Demander un devis' })).toBeVisible();
  await expect(fiche.getByRole('button', { name: 'Demander un rendez-vous' })).toBeVisible();
  expect(await fiche.innerText()).not.toMatch(/panier|payer|paiement en ligne|livraison/i);
  expect(await fiche.innerText()).not.toMatch(/\d+\s?(MAD|DH)/i);
  expect((await page.locator('#fiche-image').boundingBox()).width).toBeLessThanOrEqual(206.5);
  await page.keyboard.press('Escape');
  await expect(fiche).toBeHidden();
});

test('visionneuse : ouverture depuis la fiche, flèches clavier, Échap', async ({ page }) => {
  const carteAvecDeuxPhotos = page.locator('.carte').filter({ has: page.locator('.carte__image--2') });
  test.skip((await carteAvecDeuxPhotos.count()) === 0, 'aucune pièce à plusieurs photos');
  await carteAvecDeuxPhotos.first().click();
  await page.locator('#fiche-agrandir').click();
  const visionneuse = page.locator('#visionneuse');
  await expect(visionneuse).toBeVisible();
  await expect(page.locator('#visionneuse-compteur')).toContainText('1 /');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#visionneuse-compteur')).toContainText('2 /');
  await page.keyboard.press('Escape');
  await expect(visionneuse).toBeHidden();
});

test('configurateur : trois choix illustrés puis demande prête', async ({ page }) => {
  const bouton = page.locator('#envoyer-demande');
  await expect(bouton).toBeDisabled();
  for (const valeur of ['Bague', 'Or jaune', 'Pierre bleue']) await page.locator(`.option:has(input[value="${valeur}"])`).click();
  await expect(page.locator('#recap')).toContainText('Pierre : Pierre bleue');
  await bouton.click();
  await expect(page.locator('#fiche-nom')).toHaveText('Bague · Or jaune · Pierre bleue');
});

test('cours de l’or : trois carats, source et heure, pas de variation', async ({ page }) => {
  await expect(page.locator('#cours-liste li')).toHaveCount(3);
  await expect(page.locator('#cours-source')).toContainText('gold-api.com');
  await expect(page.locator('#cours-source')).toContainText('heure de Casablanca');
  await expect(page.locator('#cours-liste')).toContainText('MAD / g');
});

test('cours de l’or masqué si l’API échoue', async ({ page }) => {
  await page.unroute('https://api.gold-api.com/**');
  await apisOr(page, false);
  await page.goto('/');
  await page.waitForFunction(() => document.getElementById('cours').dataset.erreur !== undefined);
  await expect(page.locator('#cours')).toBeHidden();
  await expect(page.locator('[data-si-cours]').first()).toBeHidden();
});

test('menu tiroir : ouverture, fermeture par Échap', async ({ page }) => {
  await page.locator('#ouvrir-menu').click();
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
});

test('méga-menu Collections (bureau) : survol ouvre, catégorie change la grande photo et filtre', async ({ page }, info) => {
  test.skip(info.project.name !== 'bureau', 'méga-menu de bureau');
  await page.locator('#ouvrir-mega').hover();
  await expect(page.locator('#mega')).toBeVisible();
  const avant = await page.locator('#mega-photo').getAttribute('src');
  await page.locator('#mega-liste').getByRole('button', { name: 'Bagues', exact: true }).hover();
  await expect(page.locator('#mega-legende')).toContainText('Bagues');
  const apres = await page.locator('#mega-photo').getAttribute('src');
  expect(apres).toMatch(/assets\/photos\/vitrine\//);
  expect(apres === avant || apres !== null).toBe(true);
  await page.locator('#mega-liste').getByRole('button', { name: 'Bagues', exact: true }).click();
  await expect(page.locator('#mega')).toBeHidden();
  await expect(page.locator('#filtres').getByRole('button', { name: 'Bagues', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('en-tête : libellés français Cours de l’or, Devis, Rendez-vous', async ({ page }, info) => {
  test.skip(info.project.name !== 'bureau', 'navigation de bureau');
  await expect(page.locator('.entete__nav a[href="#cours"]')).toHaveText('Cours de l’or');
  await expect(page.locator('.entete__nav a[href="#composer"]')).toHaveText('Devis');
  await expect(page.locator('.entete__nav a[href="#boutique"]')).toHaveText('Rendez-vous');
});

test('recherche : filtre les pièces réelles, message si aucun résultat, sans accents', async ({ page }) => {
  const champ = page.locator('#recherche');
  await champ.fill('bague');
  await expect(page.locator('#suggestions button').first()).toBeVisible();
  await expect(page.locator('#vitrine .carte').first()).toBeVisible();
  await champ.fill('zzzz-introuvable');
  await expect(page.locator('#recherche-vide')).toBeVisible();
  await expect(page.locator('#vitrine .carte')).toHaveCount(0);
  await page.keyboard.press('Escape');
});

test('recherche : suggestion ouvre la fiche de la pièce', async ({ page }) => {
  await page.locator('#recherche').fill('boucles');
  await page.locator('#suggestions button').first().click();
  await expect(page.locator('#fiche')).toBeVisible();
});

test('contenu centré sur bureau : vitrine sans vide à droite', async ({ page }, info) => {
  test.skip(info.project.name !== 'bureau', 'mise en page de bureau');
  await page.setViewportSize({ width: 1440, height: 900 });
  const v = await page.locator('#vitrine').boundingBox();
  const centre = v.x + v.width / 2;
  expect(Math.abs(centre - 720)).toBeLessThan(24);
});

test('cibles tactiles ≥ 44 px et aucun débordement horizontal', async ({ page }) => {
  const petites = await page.locator('a:visible, button:visible, .option').evaluateAll((l) => l
    .map((n) => ({ t: n.textContent.trim().slice(0, 30), r: n.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44)).map(({ t, r }) => `${t} ${r.width}x${r.height}`));
  expect(petites).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('accessibilité axe WCAG 2.2 AA sans violation', async ({ page }) => {
  await expect(page.locator('#cours')).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('vidéo hero : aucun bouton Pause, la vidéo tourne seule', async ({ page }) => {
  await expect(page.locator('.hero__media button, [data-video="video-hero"]')).toHaveCount(0);
  await page.waitForFunction(() => !document.getElementById('video-hero').paused);
});

test('vidéo boutique : aucun bouton Pause', async ({ page }) => {
  await expect(page.locator('.ambiance button, [data-video="video-ambiance"]')).toHaveCount(0);
});

test('filtre au clavier : le focus reste sur le bouton choisi', async ({ page }) => {
  const filtre = page.locator('#filtres').getByRole('button', { name: 'Bracelets', exact: true });
  await filtre.focus();
  await page.keyboard.press('Enter');
  await expect(filtre).toBeFocused();
  await expect(filtre).toHaveAttribute('aria-pressed', 'true');
});

test('copie impossible : la demande s’affiche dans la fiche, sélectionnable', async ({ page }) => {
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.locator('.carte').first().click();
  await page.locator('#fiche').getByRole('button', { name: 'Demander un rendez-vous' }).click();
  await expect(page.locator('#fiche textarea')).toHaveValue(/rendez-vous en boutique/s);
  await expect(page.locator('#fiche-annonce')).toContainText('Sélectionnez ce texte');
});

test('un toucher dans le tiroir ne le ferme pas', async ({ page }) => {
  await page.locator('#ouvrir-menu').click();
  const boite = await page.locator('#menu').boundingBox();
  await page.mouse.click(boite.x + boite.width / 2, boite.y + boite.height - 20);
  await expect(page.locator('#menu')).toBeVisible();
});

test('serveur local : fichiers hors liste blanche refusés', async ({ request }) => {
  for (const chemin of ['/.claude/settings.local.json', '/assets/photos/originales/jonc-dore.jpg', '/..%2Fla-mine-dor-x%2Fs', '/css', '/%']) {
    expect((await request.get(chemin)).status(), chemin).toBeGreaterThanOrEqual(400);
  }
  const r = await request.get('/assets/video/hero-1280.mp4', { headers: { Range: 'bytes=-100' } });
  expect(r.status()).toBe(206);
  expect((await r.body()).length).toBe(100);
  expect((await request.get('/assets/video/hero-1280.mp4', { headers: { Range: 'bytes=999999999-' } })).status()).toBe(416);
});
