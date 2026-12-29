// Pièces réelles de La Mine d'Or. Aucun prix : demande par pièce.
// Écartées de la maquette (voir rapport) : parure-epis, parure-gouttes (rose collée au bijou),
// bague-pierre-sombre, pendentif-orne, jonc-fin-serti (reflets roses du fond d'origine).
// Retirés définitivement (décision du 2026-12-26) : jonc doré et montre noire, ressemblance avec des modèles de marques.
// Pièce signature : photo n° 21 (parure-doree), confirmée parure beldi par le propriétaire.

export const CATEGORIES = Object.freeze([
  { id: 'tout', nom: 'Tout' },
  { id: 'boucles', nom: 'Boucles' },
  { id: 'bagues', nom: 'Bagues' },
  { id: 'bracelets', nom: 'Bracelets' },
  { id: 'colliers', nom: 'Colliers et parures' },
]);

const piece = (id, nom, categorie, alt) => Object.freeze({ id, nom, categorie, alt, image: `assets/photos/vitrine/${id}.webp` });

export const PIECES = Object.freeze([
  // 11 nouvelles créations
  piece('boucles-chandelier-diamants', 'Boucles chandelier diamants', 'boucles', "Boucles d'oreilles pendantes ajourées en or blanc pavées de pierres blanches"),
  piece('bague-trois-rangs-pierre-bleue', 'Bague trois rangs pierre bleue', 'bagues', "Bague large à trois anneaux pavés de pierres blanches avec pierre bleue ovale centrale"),
  piece('collier-pendentif-khamsa', 'Collier pendentif Khamsa pavé', 'colliers', "Pendentif Khamsa ajouré à arabesques pavé de pierres blanches sur chaîne fine"),
  piece('collection-bagues-or-jaune', 'Collection bagues or jaune', 'bagues', "Sélection de bagues larges en or jaune godronnées, cannelées et ajourées"),
  piece('jonc-ajoure-pierres-rouges', 'Jonc ajouré pierres rouges', 'bracelets', "Bracelet jonc rigide en or jaune filigrané serti de cabochons rouges"),
  piece('boucles-perles-pierres-vertes', 'Boucles perles et pierres vertes', 'boucles', "Boucles pendantes en or jaune avec puce pavée, perle blanche, cône ciselé et sphère verte"),
  piece('creoles-bombees-pavees', 'Créoles bombées pavées', 'boucles', "Créoles courtes bombées en or jaune poli serties de pierres blanches"),
  piece('jonc-cannele-signature', 'Bracelet jonc cannelé signature', 'bracelets', "Bracelet jonc rigide en or à finition cannelée et intérieur ajouré"),
  piece('sautoir-boules-filigranees', 'Sautoir boules filigranées', 'colliers', "Sautoir long en or jaune alternant sphères polies et boules en filigrane ajouré"),
  piece('manchette-filigrane-verte', 'Manchette filigrane pierre verte', 'bracelets', "Large manchette en or jaune ciselé et filigrané avec cabochon vert central"),
  piece('manchette-filigrane-rouge', 'Manchette filigrane pierre rouge', 'bracelets', "Large manchette en or jaune ajouré à volutes avec pierre rouge centrale"),

  // 15 pièces existantes
  piece('boucles-dorees-pendantes', 'Boucles dorées pendantes', 'boucles', "Paire de boucles d'oreilles dorées pendantes, motif rond ciselé"),
  piece('boucles-pierre-bleue', 'Boucles pierre bleue', 'boucles', "Boucles d'oreilles serties, pierre bleue en goutte"),
  piece('bracelet-riviere-fin', 'Bracelet rivière', 'bracelets', 'Bracelet rivière fin, pierres blanches serties'),
  piece('collier-perles', 'Collier de perles', 'colliers', 'Long collier de perles'),
  piece('boucles-franges', 'Boucles franges', 'boucles', "Boucles d'oreilles à franges serties de pierres blanches"),
  piece('bague-fleur', 'Bague fleur', 'bagues', 'Bague en forme de fleur, pétales sertis'),
  piece('bague-pierre-bleue', 'Bague pierre bleue', 'bagues', 'Bague entourage, pierre bleue centrale'),
  piece('manchette-doree', 'Manchette dorée', 'bracelets', 'Manchette dorée ciselée, pierres de couleur'),
  piece('bracelet-riviere-coussin', 'Bracelet rivière large', 'bracelets', 'Bracelet rivière présenté sur coussin noir'),
  piece('bracelet-trois-rangs', 'Bracelet trois rangs', 'bracelets', 'Bracelet à trois rangs de pierres serties'),
  piece('boucles-gouttes-dorees', 'Boucles gouttes dorées', 'boucles', "Boucles d'oreilles dorées en goutte, ajourées"),
  piece('boucles-dorees-pierre-verte', 'Boucles dorées ciselées', 'boucles', "Boucles d'oreilles dorées ciselées, deux médaillons"),
  piece('creoles-turquoise', 'Créoles turquoise', 'boucles', 'Créoles serties de pierres turquoise'),
  piece('boucles-bague-turquoise', 'Ensemble turquoise', 'colliers', "Boucles d'oreilles longues et bague, pierres turquoise"),
  piece('ensemble-solitaire', 'Ensemble solitaire', 'colliers', "Ensemble collier, puces d'oreilles et bague"),
]);

// Pièce signature (données du propriétaire) : mise en avant en tête de vitrine, hors grille (pas de doublon).
export const SIGNATURE = Object.freeze({
  ...piece('parure-doree', 'Parure beldi', 'colliers', "Parure beldi en or jaune : collier à rosaces serties d'émeraudes et bracelet"),
  details: Object.freeze(['Or jaune', "Serti d'émeraudes", 'Motif rosace']),
});

// Configurateur : trois choix, chacun illustré par une vraie pièce.
export const ETAPES = Object.freeze([
  { id: 'piece', titre: 'Pièce', question: 'Quelle pièce souhaitez-vous ?', options: [
    { valeur: 'Bague', image: 'bague-fleur' }, { valeur: "Boucles d'oreilles", image: 'boucles-dorees-pendantes' },
    { valeur: 'Bracelet', image: 'bracelet-trois-rangs' }, { valeur: 'Collier ou parure', image: 'parure-doree' },
  ] },
  { id: 'teinte', titre: 'Teinte', question: 'Quelle teinte de métal ?', options: [
    { valeur: 'Or jaune', image: 'manchette-doree' }, { valeur: 'Or blanc', image: 'boucles-franges' },
  ] },
  { id: 'pierre', titre: 'Pierre', question: 'Quelle pierre ?', options: [
    { valeur: 'Pierre bleue', image: 'bague-pierre-bleue' }, { valeur: 'Turquoise', image: 'creoles-turquoise' },
    { valeur: 'Pierres blanches serties', image: 'bracelet-riviere-fin' }, { valeur: 'Perles', image: 'collier-perles' },
  ] },
]);

export const imagePiece = (id) => `assets/photos/vitrine/${id}.webp`;