import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PURETES, GRAMMES_PAR_ONCE, prixParGramme, lireCoursOr, lireTaux, chargerCours,
} from '../../js/gold.js';

const IL_Y_A_UNE_HEURE = new Date(Date.now() - 3600e3);
const OR_OK = { name: 'Gold', symbol: 'XAU', price: 3636.99, updatedAt: IL_Y_A_UNE_HEURE.toISOString() };
const TAUX_OK = { result: 'success', time_last_update_utc: IL_Y_A_UNE_HEURE.toUTCString(), rates: { MAD: 10.288683 } };

function fauxFetch(reponses) {
  return async (url) => {
    const r = reponses.find(([motif]) => url.includes(motif));
    if (!r) throw new Error(`URL inattendue ${url}`);
    const [, statut, corps] = r;
    return { ok: statut === 200, status: statut, json: async () => corps };
  };
}

test('les puretés suivent ISO 9202 : 18 = 750, 21 = 875, 24 = 999 millièmes', () => {
  assert.equal(PURETES[18], 0.75);
  assert.equal(PURETES[21], 0.875);
  assert.equal(PURETES[24], 0.999);
  assert.ok(Object.isFrozen(PURETES));
});

test('prixParGramme convertit once USD en MAD par gramme selon le carat', () => {
  const p = prixParGramme(3636.99, 10.288683);
  const gramme24 = (3636.99 * 10.288683 / GRAMMES_PAR_ONCE) * 0.999;
  assert.equal(p[24], Math.round(gramme24 * 100) / 100);
  assert.ok(p[18] < p[21] && p[21] < p[24]);
  assert.ok(Object.isFrozen(p));
});

test('prixParGramme refuse les valeurs non finies ou négatives', () => {
  assert.throws(() => prixParGramme(NaN, 10));
  assert.throws(() => prixParGramme(3600, -1));
  assert.throws(() => prixParGramme('3600', 10));
});

test('lireCoursOr rejette un prix hors plage plausible', () => {
  assert.throws(() => lireCoursOr({ ...OR_OK, price: 5 }));
  assert.throws(() => lireCoursOr({ ...OR_OK, symbol: 'XAG' }));
  assert.throws(() => lireCoursOr({ ...OR_OK, updatedAt: 'pas une date' }));
  const ok = lireCoursOr(OR_OK);
  assert.equal(ok.usdOnce, 3636.99);
  assert.equal(ok.majLe.getTime(), new Date(OR_OK.updatedAt).getTime());
});

test('lireTaux exige un succès et un taux MAD plausible', () => {
  assert.throws(() => lireTaux({ ...TAUX_OK, result: 'error' }));
  assert.throws(() => lireTaux({ ...TAUX_OK, rates: { MAD: 0 } }));
  assert.equal(lireTaux(TAUX_OK).mad, 10.288683);
});

test('chargerCours renvoie les trois carats, la source et l’heure', async () => {
  const c = await chargerCours(fauxFetch([['gold-api', 200, OR_OK], ['er-api', 200, TAUX_OK]]));
  assert.ok(c);
  assert.deepEqual(Object.keys(c.parGramme).sort(), ['18', '21', '24']);
  assert.equal(c.sources.length, 2);
  assert.equal(c.variation, null, 'aucune source gratuite sans clé ne fournit la variation');
});

test('cours ou taux trop anciens : rejetés (pas de prix figé présenté comme actuel)', () => {
  const maintenant = new Date('2026-12-26T09:00:00Z');
  assert.throws(() => lireCoursOr({ ...OR_OK, updatedAt: '2026-12-20T08:00:00Z' }, maintenant));
  assert.throws(() => lireTaux({ ...TAUX_OK, time_last_update_utc: 'Sun, 20 Dec 2026 00:00:00 +0000' }, maintenant));
  assert.ok(lireCoursOr({ ...OR_OK, updatedAt: '2026-12-23T08:00:00Z' }, maintenant), 'week-end toléré');
});

test('chargerCours renvoie null si une API échoue (section masquée)', async () => {
  assert.equal(await chargerCours(fauxFetch([['gold-api', 500, {}], ['er-api', 200, TAUX_OK]])), null);
  assert.equal(await chargerCours(async () => { throw new Error('réseau'); }), null);
});
