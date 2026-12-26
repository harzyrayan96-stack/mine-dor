// Catalogue modifiable par l'admin de MAQUETTE : stockage local au navigateur (localStorage),
// sans compte, sans mot de passe, sans serveur. Toute donnée relue est revalidée.
import { PIECES, SIGNATURE } from './catalog.js';

export const CLE_STOCKAGE = 'lmd-maquette-catalogue-v1';
const VERSION = 1;
export const CARATS = Object.freeze(['18', '21', '24']);
export const DISPONIBILITES = Object.freeze({
  disponible: 'Disponible en boutique', 'sur-demande': 'Sur demande', reserve: 'Réservé', vendu: 'Vendu',
});
export const CATEGORIES_PIECE = Object.freeze(['boucles', 'bagues', 'bracelets', 'colliers']);
const PRIX_MAX = 10_000_000;
const NOM_MAX = 80;
const ALT_MAX = 160;
const IMAGE_DATA_MAX = 600_000; // caractères base64 (~450 Ko)
export const PHOTOS_MAX = 3;
export const PHOTO_PROVISOIRE = 'assets/photos/vitrine/bague-fleur.webp';
const IMAGE_LOCALE = /^assets\/photos\/vitrine\/[\w-]+\.webp$/;
const IMAGE_DATA = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

const parDefaut = (p, extra = {}) => Object.freeze({
  id: p.id, nom: p.nom, categorie: p.categorie, alt: p.alt, images: Object.freeze([p.image]),
  carats: null, disponibilite: null, prix: null, affichage: 'demande', visible: true, signature: false, ajoutee: false, ...extra,
});

export function cataloguePrDefaut() {
  return Object.freeze([
    parDefaut(SIGNATURE, { signature: true, carats: '18' }), // 18 carats : donnée fournie par le propriétaire
    ...PIECES.map((p) => parDefaut(p)),
  ]);
}

const MILLIERS = /^\d{1,3}([.\s]\d{3})+(,\d{1,2})?$/; // 12.500 · 1.250.000 · 12 500,50
const SIMPLE = /^\d+([.,]\d{1,2})?$/;                 // 12500 · 950,5 · 950.50

function lirePrix(valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return { prix: null };
  const texte = typeof valeur === 'number' ? String(valeur) : String(valeur).trim().replace(/[\u202f\u00a0]/g, ' ');
  let n = NaN;
  if (MILLIERS.test(texte)) n = Number(texte.replace(/[.\s]/g, '').replace(',', '.'));
  else if (SIMPLE.test(texte.replace(/\s/g, ''))) n = Number(texte.replace(/\s/g, '').replace(',', '.'));
  const arrondi = Math.round(n * 100) / 100;
  if (!Number.isFinite(arrondi) || arrondi <= 0 || arrondi > PRIX_MAX) return { erreur: 'Prix invalide : écrivez par exemple 12500, 12 500 ou 12.500 (dirhams).' };
  return { prix: arrondi };
}

/** Valide une saisie de l'admin. Renvoie une nouvelle pièce (la base n'est jamais modifiée) et la liste des erreurs. */
export function validerSaisie(saisie, base = saisie) {
  const erreurs = [];
  const nom = (typeof saisie.nom === 'string' ? saisie.nom : '').trim().slice(0, NOM_MAX);
  if (!nom) erreurs.push('Le nom est obligatoire.');
  const categorie = CATEGORIES_PIECE.includes(saisie.categorie) ? saisie.categorie : (erreurs.push('Catégorie inconnue.'), base.categorie);
  const carats = saisie.carats === null || saisie.carats === '' || saisie.carats === undefined ? null
    : CARATS.includes(String(saisie.carats)) ? String(saisie.carats) : (erreurs.push('Carats : 18, 21 ou 24.'), null);
  const disponibilite = !saisie.disponibilite ? null
    : Object.hasOwn(DISPONIBILITES, saisie.disponibilite) ? saisie.disponibilite : (erreurs.push('Disponibilité inconnue.'), null);
  const lu = lirePrix(saisie.prix);
  if (lu.erreur) erreurs.push(lu.erreur);
  const affichage = saisie.affichage === 'prix' ? 'prix' : 'demande';
  if (affichage === 'prix' && !lu.prix) erreurs.push('Saisissez un prix pour l’afficher publiquement.');
  // 1 à 3 vraies photos de la pièce : fichiers de la vitrine ou images importées (JPEG, PNG, WebP).
  const brutes = (Array.isArray(saisie.images) ? saisie.images : [saisie.image]).map((x) => String(x ?? ''));
  const imageOk = (x) => IMAGE_LOCALE.test(x) || (IMAGE_DATA.test(x) && x.length <= IMAGE_DATA_MAX);
  const images = brutes.filter(imageOk).slice(0, PHOTOS_MAX);
  if (brutes.length > PHOTOS_MAX) erreurs.push(`${PHOTOS_MAX} photos au maximum.`);
  if (images.length !== Math.min(brutes.length, PHOTOS_MAX) || !images.length) erreurs.push('Photo invalide : choisissez une image JPEG, PNG ou WebP.');
  if (base.ajoutee && saisie.visible !== false && images[0] === PHOTO_PROVISOIRE) erreurs.push('Ajoutez une vraie photo de la pièce avant de l’afficher.');
  const piece = Object.freeze({
    id: String(base.id), nom, categorie, carats, disponibilite, affichage, prix: lu.prix ?? null,
    alt: (nom !== base.nom && saisie.alt === base.alt ? nom : String(saisie.alt ?? '').trim().slice(0, ALT_MAX)) || nom,
    images: Object.freeze(images.length ? images : [...(base.images ?? [])]),
    visible: saisie.visible !== false, signature: Boolean(base.signature), ajoutee: Boolean(base.ajoutee),
  });
  return { piece, erreurs };
}

let compteur = 0;
export function nouvellePiece(nom = 'Nouvelle pièce') {
  compteur += 1;
  return parDefaut({ id: `ajout-${Date.now().toString(36)}-${compteur}`, nom, categorie: 'bagues', alt: nom, image: PHOTO_PROVISOIRE }, { ajoutee: true, visible: false });
}

function fusionner(stockees) {
  const defaut = cataloguePrDefaut();
  const parId = new Map(stockees.map((p) => [String(p?.id), p]));
  // Une pièce malformée est isolée : elle reprend ses valeurs d'origine, les autres restent intactes.
  const valide = (brut, base) => { try { const r = validerSaisie(brut, base); return r.erreurs.length ? base : r.piece; } catch { return base; } };
  const connues = defaut.map((base) => (parId.has(base.id) ? valide(parId.get(base.id), base) : base));
  const ajoutees = stockees.filter((p) => p?.ajoutee && !defaut.some((d) => d.id === p.id))
    .map((p) => { try { return validerSaisie(p, parDefaut({ ...p, image: PHOTO_PROVISOIRE }, { ajoutee: true })); } catch { return null; } })
    .filter((r) => r && !r.erreurs.length).map((r) => r.piece);
  return Object.freeze([...connues, ...ajoutees]);
}

export function chargerCatalogue(stockage) {
  try {
    const s = stockage ?? globalThis.localStorage; // l'accès lui-même peut lever (stockage bloqué)
    const brut = s?.getItem(CLE_STOCKAGE);
    if (!brut) return cataloguePrDefaut();
    const donnees = JSON.parse(brut);
    return Array.isArray(donnees?.pieces) ? fusionner(donnees.pieces) : cataloguePrDefaut();
  } catch {
    return cataloguePrDefaut(); // données illisibles : retour au catalogue d'origine
  }
}

export function enregistrerCatalogue(stockage, pieces) {
  stockage.setItem(CLE_STOCKAGE, JSON.stringify({ version: VERSION, enregistreLe: new Date().toISOString(), pieces }));
}

export const exporterJson = (pieces) => JSON.stringify({ version: VERSION, pieces }, null, 2);

export function importerJson(texte) {
  const donnees = JSON.parse(texte);
  if (!Array.isArray(donnees?.pieces)) throw new TypeError('Fichier non reconnu : liste « pieces » attendue.');
  return fusionner(donnees.pieces);
}

export function reinitialiser(stockage = globalThis.localStorage) {
  stockage.removeItem(CLE_STOCKAGE);
  return cataloguePrDefaut();
}
