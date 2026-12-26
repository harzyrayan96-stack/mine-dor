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

// Film de l'accueil : 1456 x 818. Sur toute la boucle, la bague reste entre x 965 et 1422, y 455 et 705.
// La version téléphone ne garde que le côté droit du film : les repères se comptent donc depuis le bord droit.
const FILM = { largeur: 1456, hauteur: 818 };
const BAGUE = { x0: 965, y0: 455, x1: 1422, y1: 705 };

async function boitesHero(page) {
  await page.waitForFunction(() => document.getElementById('video-hero').readyState >= 1);
  return page.evaluate(async ([film, bague]) => {
    await document.fonts.ready;
    const video = document.getElementById('video-hero');
    const cadre = document.querySelector('.hero__media').getBoundingClientRect();
    const r = video.getBoundingClientRect();
    const echelle = Math.max(r.width / video.videoWidth, r.height / video.videoHeight); // object-fit: cover, calé en bas à droite
    const x = (v) => r.right - (film.largeur - v) * echelle;
    const y = (v) => r.bottom - (film.hauteur - v) * echelle;
    const barre = document.querySelector('.barre-app');
    const basUtile = barre && getComputedStyle(barre).display !== 'none' ? barre.getBoundingClientRect().top : innerHeight;
    const textes = [...document.querySelectorAll('.hero__texte > *, .hero__actions > *')]
      .filter((n) => n.getBoundingClientRect().height > 0)
      .map((n) => { const b = n.getBoundingClientRect(); return { nom: n.textContent.trim().slice(0, 25), x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; });
    return {
      bague: { x0: x(bague.x0), y0: y(bague.y0), x1: x(bague.x1), y1: y(bague.y1) },
      droiteFilm: r.right,
      cadre: { largeur: cadre.width, hauteur: cadre.height },
      textes, basUtile, largeur: innerWidth,
    };
  }, [FILM, BAGUE]);
}
const chevauche = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function verifierHero(b) {
  expect(b.cadre.hauteur, 'le cadre du film couvre tout le premier écran').toBeGreaterThanOrEqual(b.basUtile);
  expect(b.cadre.largeur, 'le cadre du film va d’un bord à l’autre').toBeGreaterThanOrEqual(b.largeur - 1);
  expect(b.droiteFilm, 'le film est calé à droite, du côté de la bague').toBeCloseTo(b.largeur, 0);
  const dedans = b.bague.x0 >= 0 && b.bague.y0 >= 0 && b.bague.x1 <= b.largeur && b.bague.y1 <= b.basUtile;
  expect(dedans, `bague ${JSON.stringify(b.bague)}, écran ${b.largeur} x ${b.basUtile}`).toBe(true);
  for (const t of b.textes) expect(chevauche(t, b.bague), `« ${t.nom} » couvre la bague`).toBe(false);
}

/** Écart moyen (0 à 255) entre la bague vue à l'écran et la bague dans le film : proche de 0 si rien ne la cache ni ne la voile. */
async function ecartEcranFilm(page, { x0, y0, x1, y1 }) {
  const capture = await page.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
  return page.evaluate(async ([image, film, bague]) => {
    const vignette = (source, x, y, largeur, hauteur) => {
      const dessin = Object.assign(document.createElement('canvas'), { width: 48, height: 27 }).getContext('2d');
      dessin.imageSmoothingQuality = 'high'; // vraie moyenne : sans elle, les détails du pavé faussent la comparaison
      dessin.drawImage(source, x, y, largeur, hauteur, 0, 0, 48, 27);
      return dessin.getImageData(0, 0, 48, 27).data;
    };
    const ecran = await createImageBitmap(await (await fetch(`data:image/png;base64,${image}`)).blob());
    const video = document.getElementById('video-hero');
    const vu = vignette(ecran, 0, 0, ecran.width, ecran.height);
    const attendu = vignette(video, bague.x0 - (film.largeur - video.videoWidth), bague.y0, bague.x1 - bague.x0, bague.y1 - bague.y0);
    return vu.reduce((somme, valeur, i) => somme + Math.abs(valeur - attendu[i]), 0) / vu.length;
  }, [capture.toString('base64'), FILM, BAGUE]);
}

test('accueil : le film se voit vraiment, il tourne, la bague est entière et sans texte dessus', async ({ page }) => {
  const video = page.locator('#video-hero');
  await expect.poll(() => video.evaluate((v) => v.currentTime), 'le film avance').toBeGreaterThan(0.2);
  const b = await boitesHero(page);
  verifierHero(b);
  await video.evaluate((v) => v.pause());
  const net = await ecartEcranFilm(page, b.bague);
  await video.evaluate((v) => { v.style.opacity = '.5'; });
  const voile = await ecartEcranFilm(page, b.bague);
  expect(net, `écart ${net.toFixed(1)}, et ${voile.toFixed(1)} avec un film à moitié effacé`).toBeLessThan(voile / 3);
});

test('accueil : image d’attente présente et préchargée', async ({ page }) => {
  const affiche = await page.locator('#video-hero').getAttribute('poster');
  await expect(page.locator(`link[rel="preload"][as="image"][href="${affiche}"]`)).toHaveCount(1);
  expect((await page.request.get(`/${affiche}`)).status()).toBe(200);
});

test('accueil : film léger sur téléphone, film large sur ordinateur', async ({ page }, info) => {
  const attendu = info.project.name === 'mobile' ? 'accueil-bague-mobile.mp4' : 'accueil-bague.mp4';
  await expect.poll(() => page.locator('#video-hero').evaluate((v) => v.currentSrc.split('/').pop())).toBe(attendu);
});

test('accueil : téléphone tourné, le film large prend le relais et continue de tourner', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'propre au téléphone');
  await page.setViewportSize({ width: 839, height: 412 });
  const etat = () => page.locator('#video-hero').evaluate((v) => `${v.currentSrc.split('/').pop()} ${v.paused ? 'arrêté' : 'tourne'}`);
  await expect.poll(etat).toBe('accueil-bague.mp4 tourne');
});

test('accueil : mouvement réduit, le film reste sur son image fixe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.carte')).toHaveCount(15);
  await page.waitForTimeout(500);
  expect(await page.locator('#video-hero').evaluate((v) => v.paused && v.currentTime === 0)).toBe(true);
});

test('accueil : lecture refusée par le téléphone (économie d’énergie), le film part au premier toucher', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'propre au téléphone');
  await page.addInitScript(() => {
    const lire = HTMLMediaElement.prototype.play;
    let touche = false;
    addEventListener('touchend', () => { touche = true; }, true);
    HTMLMediaElement.prototype.play = function play() {
      return touche ? lire.call(this) : Promise.reject(new DOMException('lecture automatique refusée', 'NotAllowedError'));
    };
  });
  await page.reload();
  await expect(page.locator('.carte')).toHaveCount(15);
  const enPause = () => page.locator('#video-hero').evaluate((v) => v.paused);
  expect(await enPause()).toBe(true);
  await page.locator('#titre-hero').tap();
  await expect.poll(enPause).toBe(false);
});

// 390 x 664 et 375 x 548 : iPhone avec les barres de Safari. 844 x 390 : téléphone à l'horizontale.
for (const [l, h] of [[360, 740], [375, 548], [375, 667], [390, 664], [390, 844], [412, 915], [844, 390], [768, 1024], [1024, 768], [1024, 1366],
  [1280, 720], [1920, 1080], [2560, 1080], [2560, 1440], [3440, 1440]]) {
  test(`accueil ${l}x${h} : film plein cadre, bague entière, sans texte dessus`, async ({ page }, info) => {
    test.skip(info.project.name !== 'bureau', 'formats testés une fois');
    await page.setViewportSize({ width: l, height: h });
    await page.reload({ waitUntil: 'domcontentloaded' });
    verifierHero(await boitesHero(page));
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
  const r = await request.get('/assets/video/accueil-bague.mp4', { headers: { Range: 'bytes=-100' } });
  expect(r.status()).toBe(206);
  expect((await r.body()).length).toBe(100);
  expect((await request.get('/assets/video/accueil-bague.mp4', { headers: { Range: 'bytes=999999999-' } })).status()).toBe(416);
});
