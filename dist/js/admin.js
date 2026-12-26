// Admin de MAQUETTE : édition locale (localStorage) des pièces. Aucun compte, aucun secret, aucun serveur.
import {
  chargerCatalogue, enregistrerCatalogue, validerSaisie, nouvellePiece, exporterJson, importerJson, reinitialiser,
  CARATS, DISPONIBILITES, CATEGORIES_PIECE, PHOTOS_MAX, PHOTO_PROVISOIRE, CLE_STOCKAGE,
} from './store.js';
import { CATEGORIES } from './catalog.js';
import { prixPublic } from './affichage.js';

const TYPES_PHOTO = ['image/jpeg', 'image/png', 'image/webp'];
const POIDS_MAX_OCTETS = 8 * 1024 * 1024;
const COTE_MAX_PX = 412; // 2 × 206 : net sur écran haute densité, jamais agrandi
const DUREE_ANNONCE_MS = 3500;

let catalogue = chargerCatalogue();
const brouillons = new Map(); // id -> photos en cours d'édition

function el(tag, attrs = {}, enfants = []) {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === 'texte') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
  });
  [].concat(enfants).forEach((e) => e && n.append(e));
  return n;
}

function annoncer(texte) {
  const zone = document.getElementById('annonce');
  zone.textContent = texte; zone.classList.add('visible');
  clearTimeout(annoncer.minuteur);
  annoncer.minuteur = setTimeout(() => zone.classList.remove('visible'), DUREE_ANNONCE_MS);
}

function sauver(nouveau) {
  try {
    enregistrerCatalogue(localStorage, nouveau);
    catalogue = nouveau;
    return true;
  } catch {
    annoncer('Espace du navigateur plein : retirez des photos importées puis réessayez.');
    return false;
  }
}

/* ---------- Photos : vraies photos uniquement, réduites sans agrandissement ---------- */
async function lirePhoto(fichier) {
  if (!TYPES_PHOTO.includes(fichier.type)) throw new Error('Format refusé : JPEG, PNG ou WebP.');
  if (fichier.size > POIDS_MAX_OCTETS) throw new Error('Photo trop lourde (8 Mo maximum).');
  const bitmap = await createImageBitmap(fichier);
  const echelle = Math.min(1, COTE_MAX_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * echelle), height: Math.round(bitmap.height * echelle) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL('image/webp', 0.86);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.86); // Safari sans encodeur WebP
}

const option = (valeur, texte, choisie) => el('option', { value: valeur, selected: choisie, texte });
const champ = (libelle, controle, aide) => el('label', { class: 'admin__champ' }, [el('span', { texte: libelle }), controle, aide && el('small', { texte: aide })]);

// Photo provisoire : seulement pour une pièce ajoutée (c'est aussi la vraie photo de la bague fleur).
const provisoire = (piece, src) => piece.ajoutee && src === PHOTO_PROVISOIRE;

function rendrePhotos(piece, zone) {
  const photos = brouillons.get(piece.id) ?? piece.images;
  const vignettes = photos.map((src, i) => {
    const retirer = el('button', { class: 'bouton bouton--discret', type: 'button', disabled: photos.length === 1, texte: 'Retirer' });
    retirer.addEventListener('click', () => { brouillons.set(piece.id, photos.filter((_, j) => j !== i)); rendrePhotos(piece, zone); });
    return el('li', { class: 'admin__photo' }, [el('img', { src, alt: `Photo ${i + 1} de ${piece.nom}`, width: 103, height: 103 }), retirer]);
  });
  const ajout = el('input', { type: 'file', accept: TYPES_PHOTO.join(','), class: 'visuellement-cache', id: `photo-${piece.id}` });
  ajout.addEventListener('change', async () => {
    const fichier = ajout.files?.[0];
    if (!fichier) return;
    try {
      const nouvelle = await lirePhoto(fichier);
      const actuelles = (brouillons.get(piece.id) ?? piece.images).filter((x) => !provisoire(piece, x)); // relu après le décodage
      brouillons.set(piece.id, [...actuelles, nouvelle].slice(0, PHOTOS_MAX));
      rendrePhotos(piece, zone);
      zone.querySelector('label.bouton, .admin__photo:last-child button')?.focus();
    } catch (erreur) { annoncer(erreur.message); }
  });
  const peutAjouter = photos.filter((x) => !provisoire(piece, x)).length < PHOTOS_MAX;
  zone.replaceChildren(
    el('ul', { class: 'admin__photos' }, vignettes),
    peutAjouter && el('label', { class: 'bouton bouton--contour', for: ajout.id, texte: photos.some((x) => provisoire(piece, x)) ? 'Remplacer la photo provisoire' : 'Ajouter une vraie photo' }),
    peutAjouter && ajout,
    el('small', { texte: `${photos.length} / ${PHOTOS_MAX} photos. La vue animée apparaît dès 2 photos réelles.` }),
  );
}

function formulaire(piece) {
  const f = el('form', { class: 'admin__form', novalidate: true });
  const photos = el('div', { class: 'admin__photos-zone' });
  rendrePhotos(piece, photos);
  const radio = (valeur, texte) => el('label', { class: 'admin__radio' }, [
    el('input', { type: 'radio', name: 'affichage', value: valeur, checked: piece.affichage === valeur }), el('span', { texte }),
  ]);
  const erreurs = el('div', { class: 'admin__erreurs', role: 'alert' });
  f.append(
    el('fieldset', {}, [el('legend', { texte: 'Photos' }), photos]),
    champ('Nom', el('input', { name: 'nom', value: piece.nom, maxlength: 80, required: true })),
    champ('Description de la photo', el('input', { name: 'alt', value: piece.alt, maxlength: 160 }), 'Lue par les lecteurs d’écran. Reprend le nom si vous renommez la pièce.'),
    champ('Catégorie', el('select', { name: 'categorie' }, CATEGORIES_PIECE.map((c) => option(c, CATEGORIES.find((x) => x.id === c)?.nom ?? c, piece.categorie === c)))),
    champ('Carats', el('select', { name: 'carats' }, [option('', 'Non précisé', !piece.carats), ...CARATS.map((c) => option(c, `${c} carats`, piece.carats === c))])),
    champ('Disponibilité', el('select', { name: 'disponibilite' }, [option('', 'Non affichée', !piece.disponibilite), ...Object.entries(DISPONIBILITES).map(([k, v]) => option(k, v, piece.disponibilite === k))])),
    champ('Prix en dirhams (libre)', el('input', { name: 'prix', inputmode: 'decimal', value: piece.prix ?? '', autocomplete: 'off' }), 'Laissez vide pour ne saisir aucun prix.'),
    el('fieldset', {}, [el('legend', { texte: 'Affichage public du prix' }), radio('demande', 'Sur demande : devis ou rendez-vous'), radio('prix', 'Prix public')]),
    el('label', { class: 'admin__radio' }, [el('input', { type: 'checkbox', name: 'visible', checked: piece.visible }), el('span', { texte: 'Afficher dans la vitrine' })]),
    erreurs,
    el('div', { class: 'admin__actions' }, [
      el('button', { class: 'bouton bouton--or', type: 'submit', texte: 'Enregistrer' }),
      piece.ajoutee && el('button', { class: 'bouton bouton--discret', type: 'button', 'data-supprimer': true, texte: 'Supprimer la pièce' }),
    ]),
  );
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(f);
    const saisie = {
      ...piece, nom: d.get('nom'), alt: d.get('alt'), categorie: d.get('categorie'), carats: d.get('carats') || null, disponibilite: d.get('disponibilite') || null,
      prix: d.get('prix'), affichage: d.get('affichage'), visible: d.get('visible') === 'on', images: brouillons.get(piece.id) ?? piece.images,
    };
    const r = validerSaisie(saisie, piece);
    erreurs.replaceChildren(...r.erreurs.map((x) => el('p', { texte: x })));
    if (r.erreurs.length) return;
    if (sauver(catalogue.map((p) => (p.id === piece.id ? r.piece : p)))) { brouillons.delete(piece.id); rendreListe(piece.id); annoncer('Pièce enregistrée.'); }
  });
  f.querySelector('[data-supprimer]')?.addEventListener('click', () => {
    if (!window.confirm(`Supprimer « ${piece.nom} » de la maquette ?`)) return;
    if (sauver(catalogue.filter((p) => p.id !== piece.id))) { rendreListe(); annoncer('Pièce supprimée.'); }
  });
  return f;
}

function resume(piece) {
  const prix = prixPublic(piece);
  return el('summary', { class: 'admin__resume' }, [
    el('img', { src: piece.images[0], alt: '', width: 56, height: 56 }),
    el('span', { class: 'admin__nom', texte: piece.nom }),
    el('span', { class: 'admin__etats' }, [
      piece.signature && el('span', { texte: 'Signature' }),
      el('span', { texte: prix ? `Prix public : ${prix}` : 'Sur demande' }),
      !piece.visible && el('span', { texte: 'Masquée' }),
    ]),
  ]);
}

// Re-rendu : les tiroirs ouverts le restent et le focus revient sur la pièce concernée.
function rendreListe(ouverte = null) {
  const ouverts = new Set([...document.querySelectorAll('details.admin__tiroir[open]')].map((d) => d.dataset.id));
  if (ouverte) ouverts.add(ouverte);
  document.getElementById('liste').replaceChildren(...catalogue.map((p) =>
    el('li', {}, el('details', { class: 'admin__tiroir', open: ouverts.has(p.id), 'data-id': p.id }, [resume(p), formulaire(p)]))));
  if (ouverte) document.querySelector(`details[data-id="${CSS.escape(ouverte)}"] summary`)?.focus();
}

function brancherOutils() {
  document.getElementById('ajouter').addEventListener('click', () => {
    const p = nouvellePiece();
    if (sauver([...catalogue, p])) { rendreListe(p.id); annoncer('Pièce ajoutée (masquée tant qu’elle n’est pas complétée).'); }
  });
  document.getElementById('exporter').addEventListener('click', () => {
    const lien = el('a', { href: URL.createObjectURL(new Blob([exporterJson(catalogue)], { type: 'application/json' })), download: 'la-mine-dor-pieces.json' });
    lien.click(); setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  });
  document.getElementById('importer').addEventListener('change', async (e) => {
    try {
      const fichier = e.target.files?.[0];
      if (!fichier) return;
      const texte = await fichier.text();
      const recues = JSON.parse(texte)?.pieces?.length ?? 0;
      const importees = importerJson(texte);
      if (!window.confirm(`Remplacer les données de la maquette par ce fichier (${recues} pièce(s)) ? Les pièces absentes du fichier reviendront à leur état d’origine.`)) return;
      if (sauver(importees)) { brouillons.clear(); rendreListe(); annoncer(`Données importées : ${recues} pièce(s) lues, les entrées invalides ont été ignorées.`); }
    } catch (erreur) { annoncer(`Import refusé : ${erreur.message}`); }
    e.target.value = '';
  });
  document.getElementById('reinitialiser').addEventListener('click', () => {
    if (!window.confirm('Revenir au catalogue d’origine ? Les prix et photos ajoutés seront effacés de ce navigateur.')) return;
    catalogue = reinitialiser(localStorage); brouillons.clear(); rendreListe(); annoncer('Maquette réinitialisée.');
  });
}

brancherOutils();
rendreListe();
// Autre onglet d'admin : on recharge pour ne pas écraser ses changements.
window.addEventListener('storage', (e) => {
  if (e.key !== CLE_STOCKAGE) return;
  catalogue = chargerCatalogue(); brouillons.clear(); rendreListe(); annoncer('Données mises à jour depuis un autre onglet.');
});
