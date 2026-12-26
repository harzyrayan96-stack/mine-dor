// Cours de l'or indicatif : once XAU/USD (gold-api.com) × taux USD/MAD (open.er-api.com).
// Les deux API sont gratuites, sans clé, et autorisent l'appel depuis le navigateur (CORS « * »).
// Aucune ne fournit de variation : la variation reste null et n'est jamais affichée.

export const GRAMMES_PAR_ONCE = 31.1034768; // once troy, définition NIST
// Titres légaux en millièmes (ISO 9202) : 18 ct = 750, 21 ct = 875, 24 ct = 999.
export const PURETES = Object.freeze({ 18: 0.75, 21: 0.875, 24: 0.999 });

export const SOURCE_OR = Object.freeze({
  nom: 'gold-api.com', url: 'https://gold-api.com', api: 'https://api.gold-api.com/price/XAU',
});
export const SOURCE_TAUX = Object.freeze({
  nom: 'ExchangeRate-API (open.er-api.com)', url: 'https://www.exchangerate-api.com', api: 'https://open.er-api.com/v6/latest/USD',
});

const PLAGE_ONCE_USD = [500, 20000];
const PLAGE_USD_MAD = [5, 20];
const DELAI_MS = 8000;
const JOUR_MS = 86400000;
const AGE_MAX_OR_MS = 4 * JOUR_MS;    // marchés fermés le week-end
const AGE_MAX_TAUX_MS = 3 * JOUR_MS;  // taux publié une fois par jour

function nombreDansPlage(valeur, [min, max], nom) {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur) || valeur < min || valeur > max) {
    throw new RangeError(`${nom} invalide : ${valeur}`);
  }
  return valeur;
}

function dateValide(texte, nom, ageMaxMs, maintenant) {
  const d = new Date(texte);
  if (Number.isNaN(d.getTime())) throw new RangeError(`${nom} invalide : ${texte}`);
  if (maintenant - d > ageMaxMs) throw new RangeError(`${nom} trop ancienne : ${texte}`);
  return d;
}

export function prixParGramme(usdOnce, usdVersMad) {
  nombreDansPlage(usdOnce, [Number.MIN_VALUE, Infinity], 'Cours once');
  nombreDansPlage(usdVersMad, [Number.MIN_VALUE, Infinity], 'Taux USD/MAD');
  const gramme = (usdOnce * usdVersMad) / GRAMMES_PAR_ONCE;
  const arrondi = (n) => Math.round(n * 100) / 100;
  return Object.freeze(Object.fromEntries(
    Object.entries(PURETES).map(([carat, purete]) => [carat, arrondi(gramme * purete)]),
  ));
}

export function lireCoursOr(json, maintenant = new Date()) {
  if (!json || json.symbol !== 'XAU') throw new TypeError('Réponse or inattendue');
  return Object.freeze({
    usdOnce: nombreDansPlage(json.price, PLAGE_ONCE_USD, 'Cours once'),
    majLe: dateValide(json.updatedAt, 'Date du cours', AGE_MAX_OR_MS, maintenant),
  });
}

export function lireTaux(json, maintenant = new Date()) {
  if (!json || json.result !== 'success') throw new TypeError('Réponse taux inattendue');
  return Object.freeze({
    mad: nombreDansPlage(json.rates?.MAD, PLAGE_USD_MAD, 'Taux USD/MAD'),
    date: dateValide(json.time_last_update_utc, 'Date du taux', AGE_MAX_TAUX_MS, maintenant),
  });
}

async function lireJson(fetchImpl, url, signal) {
  const reponse = await fetchImpl(url, { signal, cache: 'no-store' });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status} sur ${url}`);
  return reponse.json();
}

/** Renvoie le cours complet, ou null si une source échoue : l'interface masque alors la section. */
export async function chargerCours(fetchImpl = globalThis.fetch, delaiMs = DELAI_MS) {
  const controleur = typeof AbortController === 'function' ? new AbortController() : null;
  const minuteur = controleur ? setTimeout(() => controleur.abort(), delaiMs) : null;
  try {
    const [orJson, tauxJson] = await Promise.all([
      lireJson(fetchImpl, SOURCE_OR.api, controleur?.signal),
      lireJson(fetchImpl, SOURCE_TAUX.api, controleur?.signal),
    ]);
    const or = lireCoursOr(orJson);
    const taux = lireTaux(tauxJson);
    return Object.freeze({
      parGramme: prixParGramme(or.usdOnce, taux.mad),
      usdOnce: or.usdOnce,
      usdVersMad: taux.mad,
      majLe: or.majLe,
      tauxDate: taux.date,
      variation: null,
      sources: Object.freeze([SOURCE_OR, SOURCE_TAUX]),
    });
  } catch (erreur) {
    chargerCours.derniereErreur = String(erreur?.message ?? erreur);
    return null;
  } finally {
    if (minuteur) clearTimeout(minuteur);
  }
}
chargerCours.derniereErreur = null;

const FORMAT_MAD = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatMad = (n) => `${FORMAT_MAD.format(n)} MAD`;

export function formatHeureCasablanca(date) {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Casablanca', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}
