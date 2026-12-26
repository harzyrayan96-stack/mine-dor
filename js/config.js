// Seules les informations CONFIRMÉES par le propriétaire sont renseignées.
// Une valeur null masque entièrement le bouton ou le bloc correspondant (jamais de « à confirmer »).

export const CONTACT = Object.freeze({
  telephone: null,      // ex. '+212 5 22 .. .. ..' après confirmation écrite
  whatsapp: null,       // ex. '+212 6 .. .. .. ..' après confirmation écrite
  itineraireUrl: null,  // lien Google Maps de la boutique, après confirmation
  adresse: null,
  horaires: null,
  facebook: 'https://web.facebook.com/laminedorcasablanca',  // confirmé par le propriétaire
  instagram: 'https://www.instagram.com/laminedorjewellery/', // compte officiel confirmé par le propriétaire
});

// Adresse publique relevée sur Facebook, en attente de validation par le gérant avant publication officielle.
// En maquette : affichée discrètement, sans lien Itinéraire. Hors maquette : masquée tant que CONTACT.adresse est null.
export const ADRESSE_EN_VALIDATION = 'Résidence Belle Vue, quartier Racine, Casablanca';

// Image hero validée par le propriétaire : chemin à renseigner à réception (sinon poster vidéo).
export const IMAGE_HERO = null;

// Maquette de vente : photos provisoires en 206 px, à remplacer par les originaux du client.
export const MAQUETTE = true;
