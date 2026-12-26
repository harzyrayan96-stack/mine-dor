// Captures mobile et bureau avant toute présentation (le serveur doit tourner : npm run serve).
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const DOSSIER = process.env.DOSSIER ?? 'captures';
const FORMATS = [
  { nom: 'mobile', options: (({ defaultBrowserType, ...reste }) => reste)(devices['iPhone 13']) },
  { nom: 'bureau', options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
];

async function capturer(navigateur, { nom, options }) {
  const contexte = await navigateur.newContext(options);
  const page = await contexte.newPage();
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(2500); // la vidéo garde une connexion ouverte : pas de networkidle en ligne
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DOSSIER}/${nom}-1-premier-ecran.png` });
  await page.screenshot({ path: `${DOSSIER}/${nom}-2-page-entiere.png`, fullPage: true });
  await page.locator('#signature').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${DOSSIER}/${nom}-7-piece-signature.png` });
  await page.locator('#boutique').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${DOSSIER}/${nom}-8-boutique-reseaux.png` });
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.locator('#ouvrir-menu').click(); await page.waitForTimeout(600);
  await page.screenshot({ path: `${DOSSIER}/${nom}-3-menu.png` });
  await page.keyboard.press('Escape');
  await page.locator('.carte').nth(1).click(); await page.waitForTimeout(600);
  await page.screenshot({ path: `${DOSSIER}/${nom}-4-fiche-piece.png` });
  await page.keyboard.press('Escape');
  for (const v of ['Bague', 'Or jaune', 'Pierre bleue']) await page.locator(`.option:has(input[value="${v}"])`).click();
  await page.locator('#composer').scrollIntoViewIfNeeded();
  await page.locator('.recap').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${DOSSIER}/${nom}-5-configurateur.png` });
  const coursVisible = await page.locator('#cours').isVisible();
  if (coursVisible) { await page.locator('#cours').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({ path: `${DOSSIER}/${nom}-6-cours-or.png` }); }
  // Admin de maquette : liste puis tiroir d'une pièce (catalogue d'origine, aucun prix saisi).
  await page.goto(`${BASE}/admin.html`); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${DOSSIER}/${nom}-9-admin-liste.png` });
  await page.locator('details.admin__tiroir summary').first().click(); await page.waitForTimeout(300);
  await page.locator('details[open] .admin__form label').nth(1).scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${DOSSIER}/${nom}-10-admin-piece.png` });
  await contexte.close();
  return { nom, coursVisible };
}

await mkdir(DOSSIER, { recursive: true });
const navigateur = await chromium.launch();
try {
  for (const f of FORMATS) process.stdout.write(`${JSON.stringify(await capturer(navigateur, f))}\n`);
} finally {
  await navigateur.close();
}
