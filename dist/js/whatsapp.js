// Construction des demandes (aucun prix) et des liens de contact.
// Un lien n'est produit que si le numéro a été confirmé dans config.js.

const CHIFFRES_MIN = 9;
const CHIFFRES_MAX = 15; // E.164

export function numeroValide(numero) {
  if (typeof numero !== 'string') return null;
  const chiffres = numero.replace(/[\s.\-()+]/g, '');
  if (!/^\d+$/.test(chiffres) || chiffres.length < CHIFFRES_MIN || chiffres.length > CHIFFRES_MAX) return null;
  return chiffres;
}

const OBJETS = Object.freeze({
  devis: (piece) => `Je souhaite un devis pour cette pièce : ${piece}.`,
  'rendez-vous': (piece) => `Je souhaite prendre rendez-vous en boutique pour voir cette pièce : ${piece}.`,
  info: (piece) => `Je souhaite des informations sur cette pièce : ${piece}.`,
});

export function messageDemande({ piece = null, choix = [], objet = 'info' } = {}) {
  const lignes = ["Bonjour La Mine d'Or,"];
  if (piece) lignes.push((OBJETS[objet] ?? OBJETS.info)(piece));
  if (choix.length) {
    lignes.push(objet === 'devis' ? 'Je souhaite un devis pour :' : objet === 'rendez-vous' ? 'Je souhaite prendre rendez-vous en boutique pour :' : 'Voici ma demande :');
    choix.forEach(([etape, valeur]) => lignes.push(`• ${etape} : ${valeur}`));
  }
  lignes.push('Merci de me recontacter.');
  return lignes.join('\n');
}

export function lienWhatsApp(numero, message) {
  const chiffres = numeroValide(numero);
  return chiffres ? `https://wa.me/${chiffres}?text=${encodeURIComponent(message)}` : null;
}

export function lienTelephone(numero) {
  const chiffres = numeroValide(numero);
  return chiffres ? `tel:+${chiffres}` : null;
}
