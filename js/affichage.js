// Règles d'affichage public d'une pièce. Boutique physique : ni vente, ni paiement, ni livraison en ligne.
import { DISPONIBILITES } from './store.js';

const FORMAT_PRIX = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Prix visible uniquement si le propriétaire l'a saisi ET a activé « prix public ». */
export function prixPublic(p) {
  return p.affichage === 'prix' && Number.isFinite(p.prix) && p.prix > 0 ? `${FORMAT_PRIX.format(p.prix)} MAD` : null;
}

export const etiquetteCarats = (p) => (p.carats ? `${p.carats} carats` : null);
export const etiquetteDispo = (p) => (p.disponibilite ? DISPONIBILITES[p.disponibilite] : null);

export function texteFiche(p) {
  const prix = prixPublic(p);
  return prix ? `Prix affiché : ${prix}. Pièce à découvrir en boutique.` : 'Prix et disponibilité sur demande. Pièce à découvrir en boutique.';
}

export function libelleDemande(p, details = []) {
  const precisions = [...details, etiquetteCarats(p)].filter(Boolean);
  return precisions.length ? `${p.nom} (${precisions.join(', ').toLowerCase()})` : p.nom;
}
