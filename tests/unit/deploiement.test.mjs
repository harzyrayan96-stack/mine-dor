import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyserTexte } from '../../scripts/preparer-deploiement.mjs';

test('analyserTexte repère numéros, liens d’appel, e-mails, clés et domaines inconnus', () => {
  const cas = ['+212 6 12 34 56 78', '06 12 34 56 78', 'href="tel:+212522"', 'https://wa.me/2126', 'contact@exemple.ma',
    "const apiKey = 'abcdef123456'", 'sk-abcdefghijklmnopqrstu', 'https://pisteur.example.com/x', '// validé par M. Lahlou'];
  for (const c of cas) assert.ok(analyserTexte(c).length, c);
});

test('analyserTexte accepte le texte de la maquette', () => {
  const ok = 'Aucun compte, aucun secret. <a href="https://web.facebook.com/laminedorcasablanca">Facebook</a> 18 carats, 12 500 MAD, 2026-12-26';
  assert.deepEqual(analyserTexte(ok), []);
});
