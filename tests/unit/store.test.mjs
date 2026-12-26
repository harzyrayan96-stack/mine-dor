import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLE_STOCKAGE, cataloguePrDefaut, chargerCatalogue, enregistrerCatalogue, validerSaisie, importerJson, exporterJson, nouvellePiece,
} from '../../js/store.js';
import { prixPublic, etiquetteDispo, etiquetteCarats, texteFiche } from '../../js/affichage.js';

function memoire(initial = {}) {
  const donnees = { ...initial };
  return { getItem: (k) => (k in donnees ? donnees[k] : null), setItem: (k, v) => { donnees[k] = String(v); }, removeItem: (k) => { delete donnees[k]; }, donnees };
}

test('catalogue par défaut : aucun prix, affichage sur demande, signature unique', () => {
  const c = cataloguePrDefaut();
  assert.ok(c.length >= 16);
  assert.ok(c.every((p) => p.prix === null && p.affichage === 'demande' && p.visible));
  assert.equal(c.filter((p) => p.signature).length, 1);
  assert.ok(Object.isFrozen(c[0]));
});

test('validerSaisie refuse prix négatif, carats inconnus, nom vide, image externe', () => {
  const base = cataloguePrDefaut()[0];
  const { erreurs } = validerSaisie({ ...base, prix: -5, carats: '14', nom: '  ', images: ['https://exemple.com/x.jpg'] });
  assert.equal(erreurs.length, 4);
});

test('validerSaisie : prix public impossible sans prix saisi', () => {
  const base = cataloguePrDefaut()[0];
  const { erreurs } = validerSaisie({ ...base, affichage: 'prix', prix: null });
  assert.match(erreurs.join(' '), /prix/i);
});

test('validerSaisie accepte une saisie complète et ne modifie pas la base', () => {
  const base = cataloguePrDefaut()[0];
  const { piece, erreurs } = validerSaisie({ ...base, prix: '12 500', carats: '18', disponibilite: 'disponible', affichage: 'prix' });
  assert.deepEqual(erreurs, []);
  assert.equal(piece.prix, 12500);
  assert.equal(base.prix, null);
});

test('chargerCatalogue : données stockées fusionnées, JSON corrompu ignoré', () => {
  const s = memoire();
  const c = cataloguePrDefaut().map((p, i) => (i === 0 ? { ...p, prix: 9000, affichage: 'prix' } : p));
  enregistrerCatalogue(s, c);
  assert.equal(chargerCatalogue(s)[0].prix, 9000);
  const casse = memoire({ [CLE_STOCKAGE]: '{pas du json' });
  assert.deepEqual(chargerCatalogue(casse).map((p) => p.id), cataloguePrDefaut().map((p) => p.id));
});

test('chargerCatalogue ignore une pièce stockée invalide (prix public sans prix)', () => {
  const s = memoire({ [CLE_STOCKAGE]: JSON.stringify({ version: 1, pieces: [{ ...cataloguePrDefaut()[0], affichage: 'prix', prix: null }] }) });
  assert.equal(chargerCatalogue(s)[0].affichage, 'demande');
});

test('import / export JSON aller-retour, ajout de pièce', () => {
  const c = [...cataloguePrDefaut(), nouvellePiece('Bague test')];
  const relu = importerJson(exporterJson(c));
  assert.equal(relu.length, c.length);
  assert.equal(relu.at(-1).nom, 'Bague test');
  assert.throws(() => importerJson('[]'));
});

test('affichage public : prix seulement si activé et saisi', () => {
  const base = cataloguePrDefaut()[0];
  assert.equal(prixPublic({ ...base, prix: 12500, affichage: 'demande' }), null);
  assert.match(prixPublic({ ...base, prix: 12500, affichage: 'prix' }), /12\s500 MAD/);
  assert.equal(etiquetteCarats({ ...base, carats: '21' }), '21 carats');
  assert.equal(etiquetteDispo({ ...base, disponibilite: 'vendu' }), 'Vendu');
  assert.equal(etiquetteDispo(base), null);
  assert.match(texteFiche(base), /en boutique/);
  assert.doesNotMatch(texteFiche(base), /livr|paiement en ligne|panier/i);
});

test('photos : jusqu’à 3 vraies photos, refus au-delà', () => {
  const base = cataloguePrDefaut()[1];
  const deux = [...base.images, 'assets/photos/vitrine/bague-fleur.webp'];
  assert.deepEqual(validerSaisie({ ...base, images: deux }).erreurs, []);
  assert.equal(validerSaisie({ ...base, images: [...deux, deux[0], deux[0]] }).erreurs.length, 1);
  assert.ok(validerSaisie({ ...base, images: [] }).erreurs.length);
});

test('prix : milliers à point ou virgule lus correctement, formats ambigus refusés', () => {
  const base = cataloguePrDefaut()[1];
  const prix = (v) => validerSaisie({ ...base, prix: v });
  assert.equal(prix('12.500').piece.prix, 12500);
  assert.equal(prix('12 500,50').piece.prix, 12500.5);
  assert.equal(prix('1.250.000').piece.prix, 1250000);
  assert.equal(prix('950,5').piece.prix, 950.5);
  for (const v of ['0x10', '0,004', '12,500', '1e5', 'abc']) assert.ok(prix(v).erreurs.length, v);
});

test('stockage bloqué (SecurityError) : catalogue d’origine, aucune exception', () => {
  const bloque = { getItem() { throw new Error('SecurityError'); } };
  assert.equal(chargerCatalogue(bloque).length, cataloguePrDefaut().length);
  assert.doesNotThrow(() => chargerCatalogue(undefined));
});

test('pièce ajoutée : impossible à afficher avec la photo provisoire', () => {
  const p = nouvellePiece('Bague test');
  assert.match(validerSaisie({ ...p, visible: true }).erreurs.join(' '), /vraie photo/);
});

test('alt suit le nom quand la pièce est renommée', () => {
  const base = cataloguePrDefaut()[1];
  assert.equal(validerSaisie({ ...base, nom: 'Boucles saphir' }, base).piece.alt, 'Boucles saphir');
  assert.equal(validerSaisie({ ...base, alt: 'Description libre' }, base).piece.alt, 'Description libre');
});

test('données importées piégées : disponibilité « toString » refusée, pièce malformée isolée', () => {
  const base = cataloguePrDefaut()[1];
  assert.ok(validerSaisie({ ...base, disponibilite: 'toString' }).erreurs.length);
  const c = importerJson(JSON.stringify({ pieces: [{ id: base.id, nom: { toString: 1 } }, { ...cataloguePrDefaut()[2], prix: 700, affichage: 'prix' }] }));
  assert.equal(c.find((p) => p.id === cataloguePrDefaut()[2].id).prix, 700);
});
