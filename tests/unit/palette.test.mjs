import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../css/styles.css', import.meta.url), 'utf8');

function hexVersRgb(hex) {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1, 7);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function teinte([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => v / 255);
  const max = Math.max(R, G, B); const min = Math.min(R, G, B); const d = max - min;
  const l = (max + min) / 2; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s };
}
function luminance([r, g, b]) {
  const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
const contraste = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const jeton = (nom) => hexVersRgb(new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{3,6})`).exec(css)[1]);

test('aucune couleur violette, rose ou verte dans la feuille de style', () => {
  const couleurs = [...css.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)].map((m) => m[0]);
  couleurs.push(...[...css.matchAll(/rgb\((\d+) (\d+) (\d+)/g)].map((m) => `rgb ${m[1]},${m[2]},${m[3]}`));
  const fautives = couleurs.filter((c) => {
    const rgb = c.startsWith('#') ? hexVersRgb(c) : c.slice(4).split(',').map(Number);
    const { h, s } = teinte(rgb);
    return s > 0.2 && ((h >= 75 && h <= 170) || (h >= 255 && h <= 350));
  });
  assert.deepEqual(fautives, []);
});

test('contrastes WCAG 2.2 AA (≥ 4,5:1) des paires texte / fond', () => {
  const paires = [['creme', 'noir'], ['creme-2', 'noir'], ['or', 'noir'], ['or-clair', 'noir'],
    ['creme', 'noir-2'], ['creme-2', 'noir-2'], ['or', 'noir-2'], ['creme', 'bois'], ['creme-2', 'bois'],
    ['or', 'bois'], ['or-clair', 'bois-2'], ['creme', 'surface']];
  paires.forEach(([t, f]) => assert.ok(contraste(jeton(t), jeton(f)) >= 4.5, `${t} sur ${f} : ${contraste(jeton(t), jeton(f)).toFixed(2)}`));
  // Texte sombre du bouton or sur le dégradé, extrémité la plus sombre.
  assert.ok(contraste([0x16, 0x11, 0x0a], jeton('or-fonce')) >= 4.5);
});
