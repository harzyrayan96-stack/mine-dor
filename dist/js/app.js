import { CONTACT, ADRESSE_EN_VALIDATION, IMAGE_HERO, MAQUETTE } from './config.js';
import { CATEGORIES, SIGNATURE, ETAPES, imagePiece } from './catalog.js';
import { chargerCatalogue, CLE_STOCKAGE } from './store.js';
import { prixPublic, etiquetteCarats, etiquetteDispo, texteFiche, libelleDemande } from './affichage.js';
import { messageDemande, lienWhatsApp, lienTelephone } from './whatsapp.js';
import { chargerCours, formatMad, formatHeureCasablanca } from './gold.js';

const ICONES = {
  appeler: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  itineraire: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 9c0 3 2.5 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z',
  facebook: 'M14 8h2V4h-2.5A3.5 3.5 0 0 0 10 7.5V10H8v4h2v7h4v-7h2.2l.8-4h-3V8.5c0-.3.2-.5.5-.5z',
  copier: 'M8 8h11v12H8zM5 16V4h11',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01',
};
const RAFRAICHISSEMENT_COURS_MS = 5 * 60 * 1000;
const DUREE_ANNONCE_MS = 4500;
const DELAI_VUE_ANIMEE_MS = 1400;
const SUGGESTIONS_MAX = 6;
// Mots-clés d'inspiration rédigés pour la marque (aucun texte repris d'ailleurs).
const HASHTAGS = ['#LaMineDor', '#BijouxCasablanca', '#OrMarocain', '#JoaillerieMarocaine', '#ParureBeldi'];
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');
let catalogue = chargerCatalogue();
let categorieActive = 'tout';
let motRecherche = '';
let boutonsFiltres = [];
const apercusActifs = [];
const apercusSync = [];
const piecesVitrine = () => catalogue.filter((p) => p.visible && !p.signature);
const normaliser = (texte) => texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const nomCategorie = (id) => CATEGORIES.find((c) => c.id === id)?.nom ?? '';
const correspond = (p, mot) => normaliser(`${p.nom} ${p.alt} ${nomCategorie(p.categorie)}`).includes(mot);

// Étiquettes publiques : carats, disponibilité, prix seulement s'il est activé.
const etiquettes = (p, details = []) => [...details, etiquetteCarats(p), etiquetteDispo(p)]
  .filter(Boolean).map((texte) => el('li', { texte }));

function el(tag, attrs = {}, enfants = []) {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === 'texte') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
  });
  [].concat(enfants).forEach((e) => e && n.append(e));
  return n;
}

function icone(nom) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '20'); svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICONES[nom]); svg.append(p);
  return svg;
}

// Bouton = icône + texte (jamais d'icône seule).
const lienBouton = (href, nom, texte, classe = 'bouton bouton--contour', externe = true) =>
  el('a', { class: classe, href, ...(externe ? { target: '_blank', rel: 'noopener' } : {}) }, [icone(nom), el('span', { texte })]);

// L'annonce va dans la fiche si elle est ouverte (sinon cachée sous la couche modale).
function annoncer(texte) {
  const fiche = document.getElementById('fiche');
  if (fiche.open) { document.getElementById('fiche-annonce').textContent = texte; return; }
  const zone = document.getElementById('annonce');
  zone.textContent = texte; zone.classList.add('visible');
  clearTimeout(annoncer.minuteur);
  annoncer.minuteur = setTimeout(() => zone.classList.remove('visible'), DUREE_ANNONCE_MS);
}

/* ---------- Contacts : uniquement les coordonnées confirmées ---------- */
// Les réseaux sociaux ne figurent qu'en bas de page (et dans l'envoi de la demande).
function boutonsContact() {
  const tel = lienTelephone(CONTACT.telephone);
  const wa = lienWhatsApp(CONTACT.whatsapp, messageDemande());
  return [
    tel && lienBouton(tel, 'appeler', 'Appeler', undefined, false),
    CONTACT.itineraireUrl && lienBouton(CONTACT.itineraireUrl, 'itineraire', 'Itinéraire'),
    wa && lienBouton(wa, 'whatsapp', 'WhatsApp'),
  ].filter(Boolean);
}

const reseaux = (classe) => [
  lienBouton(CONTACT.facebook, 'facebook', 'Facebook', classe),
  CONTACT.instagram && lienBouton(CONTACT.instagram, 'instagram', 'Instagram', classe),
].filter(Boolean);

function rendreContacts() {
  document.querySelectorAll('[data-contacts]').forEach((zone) => zone.replaceChildren(...boutonsContact()));
  document.querySelectorAll('[data-reseaux]').forEach((zone) => zone.replaceChildren(
    el('div', { class: 'pied__liens' }, reseaux('bouton bouton--discret')),
    el('p', { class: 'pied__hashtags', texte: HASHTAGS.join('  ') }),
  ));
  const infos = [CONTACT.adresse, CONTACT.horaires].filter(Boolean).map((t) => el('p', { texte: t }));
  // Maquette : adresse publique Facebook signalée discrètement, sans itinéraire, tant qu'elle n'est pas validée.
  if (!CONTACT.adresse && MAQUETTE && ADRESSE_EN_VALIDATION) {
    infos.push(el('p', { class: 'adresse-validation', texte: `Adresse publique (Facebook) : ${ADRESSE_EN_VALIDATION}. Validation par la boutique en cours.` }));
  }
  document.getElementById('infos-boutique').replaceChildren(...infos, ...boutonsContact());
}

/* ---------- Envoi d'une demande ---------- */
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return true; } catch { return false; }
}

const OBJETS_DEMANDE = [['devis', 'Demander un devis', 'bouton bouton--or'], ['rendez-vous', 'Demander un rendez-vous', 'bouton bouton--contour']];

// Boutique physique : devis ou rendez-vous, jamais de panier, de paiement ni de livraison.
function actionsDemande({ piece = null, choix = [] }) {
  const boutons = OBJETS_DEMANDE.map(([objet, texte, classe]) => {
    const message = messageDemande({ piece, choix, objet });
    const wa = lienWhatsApp(CONTACT.whatsapp, message);
    if (wa) return lienBouton(wa, 'whatsapp', texte, classe);
    const b = el('button', { class: classe, type: 'button', 'data-objet': objet }, [icone('copier'), el('span', { texte })]);
    b.addEventListener('click', async () => {
      if (await copier(message)) {
        annoncer(`${objet === 'devis' ? 'Demande de devis' : 'Demande de rendez-vous'} copiée. Envoyez-la à La Mine d'Or sur Facebook ou Instagram.`);
        return;
      }
      // Copie impossible : le texte s'affiche, prêt à sélectionner.
      document.getElementById('fiche-actions').querySelector('textarea')?.remove();
      const zone = el('textarea', { class: 'fiche__texte-demande', readonly: true, rows: 6, 'aria-label': 'Texte de votre demande' });
      zone.value = message;
      b.after(zone); zone.focus(); zone.select();
      annoncer('Sélectionnez ce texte et envoyez-le à La Mine d\'Or sur Facebook ou Instagram.');
    });
    return b;
  });
  if (lienWhatsApp(CONTACT.whatsapp, 'x')) return boutons;
  return [...boutons, el('div', { class: 'fiche__reseaux' }, [
    lienBouton(CONTACT.facebook, 'facebook', 'Envoyer sur Facebook', 'bouton bouton--discret'),
    CONTACT.instagram && lienBouton(CONTACT.instagram, 'instagram', 'Envoyer sur Instagram', 'bouton bouton--discret'),
  ])];
}

/* ---------- Tiroirs (dialog natif) ---------- */
function brancherDialogue(dialogue) {
  dialogue.addEventListener('click', (e) => {
    if (e.target.closest('[data-fermer]')) { dialogue.close(); return; }
    if (e.target !== dialogue) return;
    const r = dialogue.getBoundingClientRect(); // clic sur le fond, pas sur la marge du panneau
    const dehors = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (dehors) dialogue.close();
  });
}

/* ---------- Catégories : aperçu à grande photo (méga-menu, section Collections) ---------- */
// Survol, focus ou toucher change la photo : c'est toujours une vraie photo de pièce du catalogue.
function brancherApercu(liste, figure, legende, auChoix) {
  const photo = figure.querySelector('img');
  let courante = CATEGORIES[0];
  const choisir = (categorie) => {
    courante = categorie;
    const p = piecesVitrine().find((x) => categorie.id === 'tout' || x.categorie === categorie.id);
    liste.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.categorie === categorie.id)));
    if (!p) { legende.textContent = categorie.nom; return; }
    photo.src = p.images[0]; photo.alt = p.alt;
    legende.textContent = `${categorie.nom} · ${p.nom}`;
  };
  liste.replaceChildren(...CATEGORIES.map((c) => {
    const b = el('button', { class: 'apercu__bouton', type: 'button', 'data-categorie': c.id, texte: c.nom });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') choisir(c); });
    b.addEventListener('focus', () => choisir(c));
    b.addEventListener('click', () => { choisir(c); auChoix?.(c); });
    return el('li', {}, b);
  }));
  apercusActifs.push(() => choisir(courante));
  apercusSync.push((id) => { const c = CATEGORIES.find((x) => x.id === id); if (c) choisir(c); });
  choisir(courante);
}

function brancherMega() {
  const zone = document.getElementById('mega-zone');
  const bouton = document.getElementById('ouvrir-mega');
  const mega = document.getElementById('mega');
  const ouvrir = (on) => { mega.hidden = !on; bouton.setAttribute('aria-expanded', String(on)); };
  brancherApercu(document.getElementById('mega-liste'), mega.querySelector('.mega__photo'), document.getElementById('mega-legende'), (c) => {
    ouvrir(false);
    choisirFiltre(c.id);
    document.getElementById('collections').scrollIntoView({ block: 'start' });
  });
  bouton.addEventListener('click', () => ouvrir(mega.hidden));
  zone.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ouvrir(true); });
  zone.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ouvrir(false); });
  zone.addEventListener('focusout', (e) => { if (!zone.contains(e.relatedTarget)) ouvrir(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mega.hidden) { ouvrir(false); bouton.focus(); } });
  document.addEventListener('click', (e) => { if (!mega.hidden && !zone.contains(e.target)) ouvrir(false); });
  window.addEventListener('scroll', () => { if (!mega.hidden) ouvrir(false); }, { passive: true });
}

/* ---------- Vitrine ---------- */
// Filtres créés une fois : seul aria-pressed change, le focus clavier est conservé.
function choisirFiltre(id) {
  boutonsFiltres.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.categorie === id)));
  apercusSync.forEach((synchroniser) => synchroniser(id));
  rendreVitrine(id);
}

function rendreFiltres() {
  boutonsFiltres = CATEGORIES.map((c) => {
    const b = el('button', { class: 'bouton', type: 'button', 'aria-pressed': String(c.id === 'tout'), 'data-categorie': c.id, texte: c.nom });
    b.addEventListener('click', () => choisirFiltre(c.id));
    return b;
  });
  document.getElementById('filtres').replaceChildren(...boutonsFiltres);
}

function piecesAffichees() {
  return piecesVitrine().filter((p) => (categorieActive === 'tout' || p.categorie === categorieActive)
    && (!motRecherche || correspond(p, motRecherche)));
}

function rendreVitrine(categorie = categorieActive) {
  categorieActive = categorie;
  const pieces = piecesAffichees();
  document.getElementById('vitrine').replaceChildren(...pieces.map((p, i) => {
    const prix = prixPublic(p);
    // Survol : deuxième vraie photo si la pièce en a une ; sinon zoom doux et reflet doré (voir CSS).
    const media = el('span', { class: 'carte__media' }, [
      el('img', { class: 'carte__image', src: p.images[0], alt: p.alt, width: 206, height: 206, loading: i < 4 ? 'eager' : 'lazy', decoding: 'async' }),
      p.images[1] && el('img', { class: 'carte__image carte__image--2', src: p.images[1], alt: '', width: 206, height: 206, loading: 'lazy', decoding: 'async' }),
    ]);
    const carte = el('button', { class: 'carte', type: 'button', 'aria-label': `${p.nom}${prix ? `, ${prix}` : ''}, demander cette pièce` }, [
      media,
      el('span', { class: 'carte__nom', texte: p.nom }),
      el('ul', { class: 'carte__infos' }, etiquettes(p)),
      prix && el('span', { class: 'carte__prix', texte: prix }),
      el('span', { class: 'carte__action', texte: 'Demander cette pièce' }),
    ]);
    carte.addEventListener('click', () => ouvrirFiche(p));
    return el('li', {}, carte);
  }));
  document.getElementById('recherche-vide').hidden = pieces.length > 0;
  document.getElementById('signature').hidden = !signatureCorrespond();
}

/* ---------- Recherche : autocomplétion sur les pièces réelles seulement ---------- */
function brancherRecherche() {
  const champ = document.getElementById('recherche');
  const liste = document.getElementById('suggestions');
  const fermer = () => { liste.hidden = true; liste.replaceChildren(); };
  const proposer = () => {
    const mot = normaliser(champ.value.trim());
    motRecherche = mot;
    rendreVitrine();
    const trouvees = mot ? piecesVitrine().filter((p) => correspond(p, mot)).slice(0, SUGGESTIONS_MAX) : [];
    if (!trouvees.length) { fermer(); return; }
    liste.replaceChildren(...trouvees.map((p) => el('li', {}, el('button', { type: 'button' }, [
      el('span', { texte: p.nom }), el('small', { texte: nomCategorie(p.categorie) }),
    ]))));
    liste.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { fermer(); ouvrirFiche(trouvees[i]); }));
    liste.hidden = false;
  };
  champ.addEventListener('input', proposer);
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { champ.value = ''; proposer(); }
  });
  champ.addEventListener('focusout', (e) => { if (!liste.contains(e.relatedTarget)) fermer(); });
  document.getElementById('recherche-form').addEventListener('submit', (e) => {
    e.preventDefault();
    liste.querySelector('button')?.click();
  });
}

// La pièce signature suit le filtre et la recherche : masquée si elle n'appartient pas à la catégorie ou ne correspond pas.
function signatureCorrespond() {
  const s = catalogue.find((p) => p.signature && p.visible);
  return !!s && (categorieActive === 'tout' || s.categorie === categorieActive) && (!motRecherche || correspond(s, motRecherche));
}

function rendreSignature() {
  const zone = document.getElementById('signature');
  const s = catalogue.find((p) => p.signature && p.visible);
  zone.hidden = !signatureCorrespond();
  if (!s) return;
  const prix = prixPublic(s);
  const bouton = el('button', { class: 'bouton bouton--or', type: 'button', 'aria-label': `${s.nom}, demander cette pièce` }, el('span', { texte: 'Demander cette pièce' }));
  bouton.addEventListener('click', () => ouvrirFiche(s, SIGNATURE.details));
  zone.replaceChildren(
    el('img', { class: 'signature__image', src: s.images[0], alt: s.alt, width: 206, height: 206, decoding: 'async' }),
    el('div', { class: 'signature__texte' }, [
      el('p', { class: 'surtitre', texte: 'Pièce signature' }),
      el('h3', { texte: s.nom }),
      el('ul', { class: 'signature__details' }, etiquettes(s, SIGNATURE.details)),
      prix && el('p', { class: 'carte__prix signature__prix', texte: prix }),
      el('p', { class: 'signature__note', texte: texteFiche(s) }),
      bouton,
    ]),
  );
}

let vueAnimee = null;
let photoCourante = 0;

function arreterVueAnimee() {
  clearInterval(vueAnimee); vueAnimee = null;
  const b = document.getElementById('fiche-anime');
  b.querySelector('span').textContent = 'Vue animée'; b.setAttribute('aria-pressed', 'false');
}

function montrerPhoto(p, index) {
  photoCourante = index;
  const image = document.getElementById('fiche-image');
  image.src = p.images[index]; image.alt = `${p.alt}${p.images.length > 1 ? `, photo ${index + 1} sur ${p.images.length}` : ''}`;
  document.querySelectorAll('#fiche-vignettes button').forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
}

// 2 à 3 vraies photos : vignettes et vue animée (enchaînement des photos réelles, aucune image générée).
function rendreGalerie(p) {
  arreterVueAnimee();
  const plusieurs = p.images.length > 1;
  document.getElementById('fiche-vignettes').replaceChildren(...(plusieurs ? p.images.map((src, i) => {
    const b = el('button', { class: 'vignette', type: 'button', 'aria-label': `Photo ${i + 1}` }, el('img', { src, alt: '', width: 48, height: 48 }));
    b.addEventListener('click', () => { arreterVueAnimee(); montrerPhoto(p, i); });
    return b;
  }) : []));
  const anime = document.getElementById('fiche-anime');
  anime.hidden = !plusieurs;
  anime.onclick = () => {
    if (vueAnimee) { arreterVueAnimee(); return; }
    let i = 0;
    anime.querySelector('span').textContent = 'Arrêter la vue animée'; anime.setAttribute('aria-pressed', 'true');
    vueAnimee = setInterval(() => { i = (i + 1) % p.images.length; montrerPhoto(p, i); }, DELAI_VUE_ANIMEE_MS);
  };
  const agrandir = document.getElementById('fiche-agrandir');
  agrandir.hidden = false;
  agrandir.onclick = () => ouvrirVisionneuse(p, photoCourante);
  document.getElementById('fiche-image').onclick = () => ouvrirVisionneuse(p, photoCourante);
  montrerPhoto(p, 0);
}

function ouvrirFiche(p, details = []) {
  const fiche = document.getElementById('fiche');
  rendreGalerie(p);
  document.getElementById('fiche-nom').textContent = p.nom;
  document.getElementById('fiche-categorie').textContent = nomCategorie(p.categorie);
  document.getElementById('fiche-infos').replaceChildren(...etiquettes(p, details));
  document.getElementById('fiche-texte').textContent = texteFiche(p);
  document.getElementById('fiche-actions').replaceChildren(...actionsDemande({ piece: libelleDemande(p, details) }));
  ouvrir(fiche);
}

function ouvrir(fiche) {
  document.getElementById('fiche-annonce').textContent = '';
  fiche.showModal();
}

/* ---------- Visionneuse plein écran : flèches, clavier, Échap ---------- */
let visionneusePiece = null;
let visionneuseIndex = 0;

function montrerVisionneuse(index) {
  const photos = visionneusePiece.images;
  visionneuseIndex = (index + photos.length) % photos.length;
  const image = document.getElementById('visionneuse-image');
  image.src = photos[visionneuseIndex];
  image.alt = `${visionneusePiece.alt}, photo ${visionneuseIndex + 1} sur ${photos.length}`;
  document.getElementById('visionneuse-compteur').textContent = `${visionneusePiece.nom} · ${visionneuseIndex + 1} / ${photos.length}`;
  const plusieurs = photos.length > 1;
  document.getElementById('visionneuse-precedent').hidden = !plusieurs;
  document.getElementById('visionneuse-suivant').hidden = !plusieurs;
}

function ouvrirVisionneuse(p, index) {
  visionneusePiece = p;
  montrerVisionneuse(index);
  document.getElementById('visionneuse').showModal();
}

function brancherVisionneuse() {
  const visionneuse = document.getElementById('visionneuse');
  document.getElementById('visionneuse-precedent').addEventListener('click', () => montrerVisionneuse(visionneuseIndex - 1));
  document.getElementById('visionneuse-suivant').addEventListener('click', () => montrerVisionneuse(visionneuseIndex + 1));
  visionneuse.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); montrerVisionneuse(visionneuseIndex - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); montrerVisionneuse(visionneuseIndex + 1); }
  });
}

/* ---------- Configurateur : trois choix illustrés ---------- */
function rendreConfigurateur() {
  const form = document.getElementById('configurateur');
  document.getElementById('etapes').replaceChildren(...ETAPES.map((etape) => el('li', { class: 'etape' }, el('fieldset', {}, [
    el('legend', { texte: etape.question }),
    el('div', { class: 'options' }, etape.options.map((o) => el('label', { class: 'option' }, [
      el('input', { type: 'radio', name: etape.id, value: o.valeur, required: true }),
      el('img', { src: imagePiece(o.image), alt: '', width: 206, height: 206, loading: 'lazy', decoding: 'async' }),
      el('span', { texte: o.valeur }),
    ]))),
  ]))));

  const choix = () => ETAPES.map((e) => [e.titre, new FormData(form).get(e.id)]).filter(([, v]) => v);
  const bouton = document.getElementById('envoyer-demande');
  form.addEventListener('change', () => {
    const c = choix();
    document.getElementById('recap').textContent = c.length ? c.map(([t, v]) => `${t} : ${v}`).join('\n') : 'Choisissez une option à chaque étape.';
    bouton.disabled = c.length < ETAPES.length;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (choix().length < ETAPES.length) return;
    const fiche = document.getElementById('fiche');
    const pieceChoisie = ETAPES[0].options.find((o) => o.valeur === new FormData(form).get('piece'));
    rendreGalerie({ images: [imagePiece(pieceChoisie.image)], alt: '', nom: 'Votre demande' });
    document.getElementById('fiche-categorie').textContent = 'Votre demande';
    document.getElementById('fiche-infos').replaceChildren();
    document.getElementById('fiche-texte').textContent = 'Votre demande est prête. Nous vous accueillons en boutique pour vous présenter les pièces.';
    document.getElementById('fiche-nom').textContent = choix().map(([, v]) => v).join(' · ');
    document.getElementById('fiche-actions').replaceChildren(...actionsDemande({ choix: choix() }));
    ouvrir(fiche);
  });
}

/* ---------- Cours de l'or : affiché seulement s'il est complet ---------- */
async function rendreCours() {
  const cours = await chargerCours();
  const section = document.getElementById('cours');
  const liens = document.querySelectorAll('[data-si-cours]');
  if (!cours) {
    section.hidden = true; liens.forEach((l) => { l.hidden = true; });
    section.dataset.erreur = chargerCours.derniereErreur ?? '';
    return;
  }
  document.getElementById('cours-liste').replaceChildren(...['24', '21', '18'].map((k) => el('li', {}, [
    el('span', { class: 'cours__carat', texte: `${k} carats` }),
    el('span', { class: 'cours__prix', texte: `${formatMad(cours.parGramme[k])} / g` }),
  ])));
  const zoneSource = document.getElementById('cours-source');
  if (!zoneSource.childElementCount) {
    const [srcOr, srcTaux] = cours.sources;
    const source = (s, role) => el('a', { class: 'bouton bouton--discret', href: s.url, target: '_blank', rel: 'noopener' },
      el('span', { texte: `${role} : ${s.nom}` }));
    zoneSource.append(el('span', { id: 'cours-heure' }), el('span', { class: 'cours__liens' }, [source(srcOr, "Once d'or"), source(srcTaux, 'Taux USD/MAD')]));
  }
  document.getElementById('cours-heure').textContent = `Cours de l'once mis à jour le ${formatHeureCasablanca(cours.majLe)}, taux dollar-dirham du ${formatHeureCasablanca(cours.tauxDate)} (heure de Casablanca). Titres : 750, 875 et 999 millièmes.`;
  section.hidden = false; liens.forEach((l) => { l.hidden = false; });
}

/* ---------- Vidéos : poster immédiat, lecture seulement visible ---------- */
function brancherVideo(video) {
  const bouton = document.querySelector(`[data-video="${video.id}"]`); // l'accueil n'en a pas : sa vidéo tourne seule
  let pauseVoulue = mouvementReduit.matches; // mouvement réduit : poster seul (lecture à la demande là où il y a un bouton)
  let visible = false;
  const majBouton = () => {
    if (!bouton) return;
    const enLecture = !video.paused;
    bouton.querySelector('span').textContent = enLecture ? 'Pause' : 'Lecture';
    bouton.setAttribute('aria-label', `${enLecture ? 'Mettre en pause' : 'Lire'} la vidéo`);
  };
  const lire = () => video.play().catch(() => {}).finally(majBouton);
  bouton?.addEventListener('click', () => {
    pauseVoulue = !video.paused;
    if (pauseVoulue) video.pause(); else lire();
  });
  video.addEventListener('play', majBouton);
  video.addEventListener('pause', majBouton);
  new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    if (visible && !pauseVoulue) lire(); else if (!visible) video.pause();
  }, { threshold: 0.25 }).observe(video);
  majBouton();
}

function demarrer() {
  if (!MAQUETTE) document.querySelectorAll('[data-maquette]').forEach((n) => n.remove());
  const hero = document.getElementById('video-hero');
  if (IMAGE_HERO) hero.poster = IMAGE_HERO; // à précharger aussi dans index.html une fois fournie
  brancherVideo(hero);
  brancherVideo(document.getElementById('video-ambiance'));

  ['menu', 'fiche', 'visionneuse'].forEach((id) => brancherDialogue(document.getElementById(id)));
  document.getElementById('fiche').addEventListener('close', arreterVueAnimee);
  document.getElementById('ouvrir-menu').addEventListener('click', () => document.getElementById('menu').showModal());
  brancherVisionneuse();

  rendreContacts();
  rendreFiltres();
  rendreSignature();
  rendreVitrine('tout');
  brancherApercu(document.getElementById('apercu-liste'), document.querySelector('.apercu__photo'),
    document.getElementById('apercu-legende'), (c) => choisirFiltre(c.id));
  brancherMega();
  brancherRecherche();
  // Admin de maquette ouvert dans un autre onglet : la vitrine se met à jour.
  window.addEventListener('storage', (e) => {
    if (e.key !== CLE_STOCKAGE) return;
    catalogue = chargerCatalogue(); rendreSignature(); rendreVitrine(); apercusActifs.forEach((rafraichir) => rafraichir());
  });
  rendreConfigurateur();
  rendreCours();
  setInterval(() => { if (!document.hidden) rendreCours(); }, RAFRAICHISSEMENT_COURS_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rendreCours(); });
}

demarrer();

// HERO VIDEO TRANSITION FIX
(function () {
  function setupHeroVideo() {
    document.querySelectorAll('video').forEach(function (v) {
      var src = (v.currentSrc || v.src || '') + ' ' + (v.getAttribute('poster') || '');
      if (!/hero/i.test(src)) return;
      v.muted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.loop = true;
      v.classList.add('hero-video-fix');
      var parent = v.parentElement;
      if (parent && parent !== document.body) {
        var ps = window.getComputedStyle(parent);
        if (ps.position === 'static') parent.style.position = 'relative';
        if (ps.overflow !== 'hidden') parent.style.overflow = 'hidden';
      }
      function show() { v.classList.add('is-ready'); }
      if (v.readyState >= 2) show();
      ['loadeddata', 'canplay', 'playing'].forEach(function (ev) {
        v.addEventListener(ev, show);
      });
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupHeroVideo);
  } else {
    setupHeroVideo();
  }
})();