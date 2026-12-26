// Serveur statique local (aperçu et tests), limité à cette machine (127.0.0.1).
// Liste blanche : index.html, css/, js/, assets/ (hors photos originales). Gère les requêtes Range.
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// SITE_RACINE=dist sert le paquet de déploiement au lieu du dossier de travail.
const RACINE = resolve(fileURLToPath(new URL('..', import.meta.url)), process.env.SITE_RACINE ?? '.');
const PORT = Number(process.env.PORT ?? 4173);
const HOTE = '127.0.0.1';
const AUTORISES = [/^(index|admin)\.html$/, /^css\/[\w.-]+\.css$/, /^js\/[\w.-]+\.js$/, /^assets\/(fonts|video|fonds|photos\/vitrine)\/[\w.-]+$/];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2',
};

class ErreurHttp extends Error { constructor(statut) { super(String(statut)); this.statut = statut; } }

function chemin(url) {
  let brut;
  try { brut = decodeURIComponent(new URL(url, 'http://local').pathname).replace(/^\/+/, ''); } catch { throw new ErreurHttp(400); }
  const relatif = brut === '' ? 'index.html' : brut;
  if (!AUTORISES.some((motif) => motif.test(relatif))) throw new ErreurHttp(404);
  const cible = normalize(join(RACINE, relatif));
  if (!cible.startsWith(RACINE + sep)) throw new ErreurHttp(403);
  return cible;
}

function lirePlage(entete, taille) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(entete ?? '');
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let debut; let fin;
  if (m[1] === '') { debut = Math.max(0, taille - Number(m[2])); fin = taille - 1; } // suffixe : derniers octets
  else { debut = Number(m[1]); fin = m[2] === '' ? taille - 1 : Math.min(Number(m[2]), taille - 1); }
  if (debut > fin || debut >= taille) throw new ErreurHttp(416);
  return { debut, fin };
}

async function repondre(req, res) {
  const fichier = chemin(req.url);
  const infos = await stat(fichier).catch(() => { throw new ErreurHttp(404); });
  if (!infos.isFile()) throw new ErreurHttp(404);
  const type = TYPES[extname(fichier)] ?? 'application/octet-stream';
  const plage = lirePlage(req.headers.range, infos.size);
  if (plage) {
    res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': plage.fin - plage.debut + 1, 'Content-Range': `bytes ${plage.debut}-${plage.fin}/${infos.size}` });
    await pipeline(createReadStream(fichier, { start: plage.debut, end: plage.fin }), res);
    return;
  }
  const contenu = await readFile(fichier);
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': contenu.length, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
  res.end(contenu);
}

createServer((req, res) => {
  repondre(req, res).catch((erreur) => {
    if (res.headersSent) { res.destroy(); return; }
    const statut = erreur instanceof ErreurHttp ? erreur.statut : 500;
    if (statut === 500) process.stderr.write(`Erreur serveur ${req.url} : ${erreur.message}\n`);
    res.writeHead(statut, { 'Content-Type': 'text/plain; charset=utf-8' }).end(`Erreur ${statut}`);
  });
}).listen(PORT, HOTE, () => process.stdout.write(`Aperçu : http://${HOTE}:${PORT}\n`));
