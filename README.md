# La Mine d'Or · maquette de site (10JITAL)

Maquette de vente, **non déployée, non envoyée au client, sans dépôt git**. Elle ne sera ni publiée, ni envoyée, ni commitée sans l'accord écrit de Youness Harzy.

## Lancer

```
npm install            # une fois (Playwright, axe-core)
npm run serve          # http://localhost:4173
npm test               # tests unitaires (or, WhatsApp, palette, contrastes)
npm run test:e2e       # Playwright : mobile Pixel 7 et bureau 1440x900
npm run captures       # captures/ (le serveur doit tourner)
```

## Renseigner une information confirmée

Tout se fait dans `js/config.js`. Une valeur `null` masque le bouton correspondant.

- `telephone` : fait apparaître le bouton « Appeler ».
- `whatsapp` : fait apparaître « WhatsApp » ; les demandes s'envoient alors directement sur WhatsApp au lieu d'être copiées.
- `itineraireUrl` : fait apparaître « Itinéraire ».
- `adresse` et `horaires` : s'affichent dans la section Boutique.
- `IMAGE_HERO` : chemin de l'image hero validée. Sans elle, c'est l'image d'attente de la vidéo qui s'affiche.
- `CONTACT.instagram` : compte officiel laminedorjewellery, relié dans l'en-tête, le pied de page, les contacts et les fiches.
- `ADRESSE_EN_VALIDATION` : adresse publique relevée sur Facebook (Résidence Belle Vue, quartier Racine). En maquette, elle s'affiche discrètement dans la section Boutique, sans lien Itinéraire. Une fois validée par la boutique, il suffit de la recopier dans `CONTACT.adresse`.
- `MAQUETTE = false` : retire les mentions « maquette » et la ligne d'adresse en validation.
- Pièce signature : `SIGNATURE` dans `js/catalog.js` (photo parure-doree, données fournies par le propriétaire).

## Administration de maquette (`admin.html`)

Adresse locale : http://127.0.0.1:4173/admin.html. La page n'est reliée nulle part depuis le site public et porte la balise `noindex`.

- Pour chaque pièce, un tiroir permet de régler :
  - de 1 à 3 vraies photos (JPEG, PNG ou WebP, réduites à 412 px au maximum, jamais agrandies) ;
  - le nom et la catégorie ;
  - les carats (18, 21 ou 24) ;
  - la disponibilité ;
  - un prix libre en dirhams ;
  - le mode d'affichage : sur demande (devis ou rendez-vous) ou prix public ;
  - l'affichage ou non dans la vitrine.
- Le prix n'apparaît sur le site que s'il est saisi et que « Prix public » est coché.
- **Il n'y a ni compte, ni mot de passe, ni serveur** : les données restent dans le navigateur (localStorage), avec export et import en JSON. La version en ligne demandera une vraie connexion sécurisée côté serveur.
- La vue animée enchaîne les vraies photos d'une pièce dès qu'il y en a 2. Aucune image n'est générée, et aucune vidéo de rotation n'est fabriquée à partir d'une seule photo.
- La boutique est physique : demande de devis ou de rendez-vous, sans panier, paiement ni livraison en ligne.

## Paquet de déploiement (préparé, non publié)

Commande : `node scripts/preparer-deploiement.mjs`. Elle produit `dist/` et le manifeste `dist-manifeste.json` (taille et empreinte sha256 de chaque fichier).

- **Contenu de `dist/`** : `index.html`, `admin.html`, `css`, `js` et les médias réellement utilisés.
- **Fichiers exclus** :
  - `assets/photos/originales`, `.claude`, `captures`, `tests`, `scripts` ;
  - les photos écartées de la vitrine.
- **Le script s'arrête en erreur** dans ces cas :
  - un secret, un numéro de téléphone, un lien d'appel ou un lien WhatsApp avec numéro ;
  - une adresse e-mail ou le nom d'une personne ;
  - un domaine externe inconnu ;
  - une coordonnée renseignée dans `config.js` sans confirmation ;
  - un média manquant ;
  - des métadonnées EXIF ou vidéo.
- **Pour tester le paquet** : `SITE_RACINE=dist npx playwright test`.
- **Captures** : `DOSSIER=captures/finales node scripts/captures.mjs`, avec le serveur lancé par `SITE_RACINE=dist node scripts/serve.mjs`.

## Sources

- Cours de l'or : `https://api.gold-api.com/price/XAU` (gold-api.com, gratuit, sans clé, CORS « * »).
- Taux dollar-dirham : `https://open.er-api.com/v6/latest/USD` (ExchangeRate-API, gratuit, sans clé, mis à jour une fois par jour).
- Conversion : 1 once troy = 31,1034768 g (définition NIST). Titres ISO 9202 : 18 ct = 750 ‰, 21 ct = 875 ‰, 24 ct = 999 ‰.
- Variation : aucune source gratuite sans clé ne la fournit, elle n'est donc pas affichée. La route d'historique de gold-api.com exige une clé.
- Vidéos : Google Flow (Veo), propriété de 10JITAL. Accueil, demande du 26/12/2026 : film `hero-bague.mp4` du dossier (1456 x 818, sans bande noire), plein cadre, sans bouton Pause. Il est allégé en deux versions sans métadonnées : `assets/video/accueil-bague.mp4` (ordinateur, `ffmpeg -crf 24`) et `accueil-bague-mobile.mp4` (téléphone tenu droit, `crop=600:818:856:0`, `-crf 25`) ; `accueil-bague.jpg` est sa première image. L'ancien `hero-ring.mp4` (bandes noires, filigrane ✦) n'est plus affiché, mais `deploy.ps1` vérifie encore sa présence dans `dist/`. Le filigrane invisible SynthID reste dans le fichier. Les pages Google lues le 26/12/2026 (aide Flow sur les filigranes, règlement d'utilisation de l'IA générative et ses conditions) n'interdisent pas ce recadrage. Pour les prochaines vidéos, l'aide Flow indique un réglage « Visible watermarking » dans le menu du profil.
- Photos : publications Facebook de la boutique en 206 px, détourées avec rembg (modèle isnet-general-use). Les originales sont dans `assets/photos/originales/`.
- Polices : Cormorant Garamond et Manrope (Google Fonts, licence OFL), hébergées localement.
