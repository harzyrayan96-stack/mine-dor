import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageDemande, lienWhatsApp, lienTelephone, numeroValide } from '../../js/whatsapp.js';

test('numeroValide accepte un numéro international marocain et refuse le reste', () => {
  assert.equal(numeroValide('+212 6 12 34 56 78'), '212612345678');
  assert.equal(numeroValide(null), null);
  assert.equal(numeroValide('06 12'), null);
  assert.equal(numeroValide('abc'), null);
});

test('messageDemande décrit une pièce sans inventer de prix', () => {
  const m = messageDemande({ piece: 'Bague fleur' });
  assert.match(m, /Bague fleur/);
  assert.doesNotMatch(m, /MAD|DH|€|\d+ ?dh/i);
});

test('messageDemande liste les trois choix du configurateur dans l’ordre', () => {
  const m = messageDemande({ choix: [['Pièce', 'Bague'], ['Teinte', 'Or jaune'], ['Pierre', 'Pierre bleue']] });
  assert.ok(m.indexOf('Pièce : Bague') < m.indexOf('Teinte : Or jaune'));
  assert.ok(m.indexOf('Teinte : Or jaune') < m.indexOf('Pierre : Pierre bleue'));
});

test('lienWhatsApp renvoie null sans numéro confirmé', () => {
  assert.equal(lienWhatsApp(null, 'Bonjour'), null);
});

test('lienWhatsApp encode le message', () => {
  assert.equal(lienWhatsApp('+212612345678', 'Bonjour & merci'),
    'https://wa.me/212612345678?text=Bonjour%20%26%20merci');
});

test('lienTelephone renvoie null sans numéro et tel:+ sinon', () => {
  assert.equal(lienTelephone(undefined), null);
  assert.equal(lienTelephone('+212 5 22 00 00 00'), 'tel:+212522000000');
});

test('messageDemande : devis et rendez-vous en boutique, sans paiement ni livraison', () => {
  const devis = messageDemande({ piece: 'Parure beldi', objet: 'devis' });
  const rdv = messageDemande({ piece: 'Parure beldi', objet: 'rendez-vous' });
  assert.match(devis, /devis.*Parure beldi/);
  assert.match(rdv, /rendez-vous en boutique.*Parure beldi/);
  [devis, rdv].forEach((m) => assert.doesNotMatch(m, /livr|paiement|panier|commande en ligne/i));
});
