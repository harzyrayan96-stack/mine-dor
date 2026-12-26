// Prépare le paquet de déploiement de la MAQUETTE dans dist/ (aucun envoi, aucun déploiement).
// Copie uniquement index.html, admin.html, css, js et les médias réellement utilisés.
// Exclus : assets/photos/originales, .claude, captures, tests, scripts, node_modules.
// Puis vérifie : références présentes, aucun secret, aucun numéro, aucune adresse e-mail, domaines externes connus.
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = join(RACINE, 'dist');
const TEXTE = /\.(html|css|js|json)$/;
const INTERDITS = [/(^|\/)\.env/, /(^|\/)\.gitignore$/, /^assets\/photos\/originales\//, /^\.claude\//, /^captures\//, /^tests?\//, /^scripts\//, /^node_modules\//, /^package/];
export const DOMAINES_AUTORISES = new Set([
  'web.facebook.com', 'www.instagram.com', 'api.gold-api.com', 'gold-api.com', 'open.er-api.com', 'www.exchangerate-api.com', 'www.w3.org', 'wa.me',
]);

// En-têtes Vercel : maquette non indexée, sources limitées au site et aux deux API du cours de l'or.
export const VERCEL_JSON = Object.freeze({
  cleanUrls: false,
  headers: [{
    source: '/(.*)',
    headers: [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self'; font-src 'self'; connect-src 'self' https://api.gold-api.com https://open.er-api.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
    ],
  }],
});

const MOTIFS = [
  ['clé ou jeton', /(?:api[_-]?key|secret|token|password|passwd|bearer)\s*[:=]\s*['"`][^'"`\s]{6,}/i],
  ['clé de fournisseur', /\b(?:sk-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abps]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})/],
  ['clé privée', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['numéro de téléphone', /(?:\+|00)\d[\d\s.()-]{7,}\d|\b0[5-7](?:[\s.-]?\d{2}){4}\b/],
  ['lien d’appel ou WhatsApp', /\btel:\+?\d|wa\.me\/\d|api\.whatsapp\.com\/send\?phone=\d/i],
  ['adresse e-mail', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ['nom de personne', /youness|harzy|lahlou/i],
];

/** Analyse un texte publié : renvoie la liste des problèmes trouvés (vide si tout va bien). */
export function analyserTexte(texte, fichier = '') {
  const problemes = MOTIFS.filter(([, motif]) => motif.test(texte)).map(([nom]) => `${fichier} : ${nom}`);
  for (const [, hote] of texte.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    if (!DOMAINES_AUTORISES.has(hote.toLowerCase())) problemes.push(`${fichier} : domaine externe inconnu ${hote}`);
  }
  return problemes;
}

async function lister(dossier) {
  const entrees = await readdir(dossier, { withFileTypes: true });
  const fichiers = await Promise.all(entrees.map((e) => (e.isDirectory() ? lister(join(dossier, e.name)) : [join(dossier, e.name)])));
  return fichiers.flat();
}

const versDist = (rel) => join(DIST, ...rel.split('/'));
async function copier(rel) { await mkdir(dirname(versDist(rel)), { recursive: true }); await cp(join(RACINE, rel), versDist(rel)); }

async function photosUtilisees() {
  const { PIECES, SIGNATURE, ETAPES, imagePiece } = await import(pathToFileURL(join(RACINE, 'js', 'catalog.js')).href);
  const chemins = [...PIECES, SIGNATURE].map((p) => p.image);
  ETAPES.forEach((e) => e.options.forEach((o) => chemins.push(imagePiece(o.image))));
  return [...new Set(chemins)];
}

function metadonneesVideo(fichier) {
  try {
    const sortie = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags:stream_tags', '-of', 'json', fichier], { encoding: 'utf8' });
    const tags = JSON.parse(sortie);
    const toutes = [tags.format?.tags, ...(tags.streams ?? []).map((s) => s.tags)].filter(Boolean).flatMap(Object.keys);
    return toutes.filter((k) => !['major_brand', 'minor_version', 'compatible_brands', 'encoder', 'handler_name', 'vendor_id', 'language'].includes(k));
  } catch { return ['ffprobe indisponible : métadonnées non vérifiées']; }
}

async function principal() {
  // On garde seulement le lien Vercel (.vercel/project.json) ; tout le reste est recréé, .env* compris supprimés.
  await mkdir(DIST, { recursive: true });
  await Promise.all((await readdir(DIST)).filter((n) => n !== '.vercel').map((n) => rm(join(DIST, n), { recursive: true, force: true })));
  const source = (d, motif) => readdir(join(RACINE, d)).then((l) => l.filter((n) => motif.test(n)).map((n) => `${d}/${n}`));
  const fichiers = [
    'index.html', 'admin.html',
    ...await source('css', /\.css$/), ...await source('js', /\.js$/),
    ...await source('assets/photos/claires-muse', /\.webp$/),
    ...await source('assets/fonts', /\.woff2$/), ...await source('assets/video', /\.(mp4|jpg)$/),
    ...await source('assets/fonds', /\.webp$/),
    ...await photosUtilisees(),
  ];
  await Promise.all(fichiers.map(copier));
  await writeFile(join(DIST, '.vercelignore'), '.env*\n.gitignore\n.vercel\n');
  await writeFile(join(DIST, 'vercel.json'), `${JSON.stringify(VERCEL_JSON, null, 2)}\n`);

  const problemes = [];
  const publies = (await lister(DIST)).map((f) => relative(DIST, f).split(sep).join('/')).filter((f) => !f.startsWith('.vercel/') && f !== '.vercelignore');
  publies.filter((f) => INTERDITS.some((m) => m.test(f))).forEach((f) => problemes.push(`${f} : fichier interdit dans le paquet`));

  for (const f of publies.filter((x) => TEXTE.test(x))) {
    const texte = await readFile(versDist(f), 'utf8');
    problemes.push(...analyserTexte(texte, f));
    // Chaque média cité doit être présent dans le paquet.
    for (const [ref] of texte.matchAll(/assets\/[\w./-]+\.(?:webp|jpg|mp4|woff2)/g)) {
      if (!publies.includes(ref)) problemes.push(`${f} : média cité absent du paquet ${ref}`);
    }
  }
  // Coordonnées : seules les valeurs confirmées sont autorisées (aucune pour l'instant).
  const { CONTACT } = await import(pathToFileURL(versDist('js/config.js')).href);
  ['telephone', 'whatsapp', 'itineraireUrl', 'adresse', 'horaires'].forEach((k) => {
    if (CONTACT[k] !== null) problemes.push(`js/config.js : ${k} renseigné, à confirmer par le propriétaire avant publication`);
  });
  for (const f of publies.filter((x) => /\.(jpg|webp)$/.test(x))) {
    if ((await readFile(versDist(f))).includes('Exif')) problemes.push(`${f} : métadonnées EXIF présentes`);
  }
  for (const f of publies.filter((x) => x.endsWith('.mp4'))) {
    metadonneesVideo(versDist(f)).forEach((t) => problemes.push(`${f} : métadonnée ${t}`));
  }

  const manifeste = await Promise.all(publies.sort().map(async (f) => {
    const contenu = await readFile(versDist(f));
    return { fichier: f, octets: (await stat(versDist(f))).size, sha256: createHash('sha256').update(contenu).digest('hex') };
  }));
  const total = manifeste.reduce((s, m) => s + m.octets, 0);
  await writeFile(join(RACINE, 'dist-manifeste.json'), `${JSON.stringify({ fichiers: manifeste, total }, null, 2)}\n`);

  process.stdout.write(`${manifeste.length} fichiers, ${(total / 1024).toFixed(0)} Ko dans dist/\n`);
  if (problemes.length) { process.stderr.write(`ÉCHEC :\n${problemes.join('\n')}\n`); process.exitCode = 1; return; }
  process.stdout.write('Vérifications : aucun secret, aucun numéro, aucune adresse e-mail, aucun fichier exclu, médias complets.\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
