# La Mine d'Or — plan de restructuration

Rédigé le 26/12/2026. **Statut : plan seul, en attente de l'accord de Youness Harzy.**
Depuis le cahier des charges : aucun fichier du site modifié, aucun commit, push, déploiement ni envoi.
Ce fichier n'est ni commité ni déployé (`.vercelignore` exclut les `.md`).

---

## 1. État exact aujourd'hui

| Élément | État |
|---|---|
| Site en ligne `https://la-mine-dor.vercel.app` (compte jital2) | Dernière version valide : 07:34 UTC. Vidéo boutique puis bague, bandeau beige, menu translucide |
| Retour à la vidéo de la bague | **Pas en ligne.** Deux déploiements (07:43 et 07:50 UTC) sont « Blocked » par Vercel : « l'auteur du commit n'a pas la permission de créer des déploiements pour ce projet » |
| GitHub `amerouf-pixel/la-mine-dor` (privé, branche `main`) | 4 commits. Le dernier (`ace12b8`) remet la vidéo de la bague seule |
| Dossier local | `hero.mp4` = bague seule (5 069 703 octets), identique à `hero-bague.mp4` |
| Vidéo boutique puis bague | Intacte dans le commit `49d1c41` (4 842 810 octets). Clip boutique d'origine sur le Bureau |

Commits (auteur `Amerouf <harzyyouness75@gmail.com>`, tous avec la ligne `Co-Authored-By: Claude`) :
`49d1c41` maquette · `788ab05` config Vercel · `8a49bd8` ignorer .env · `ace12b8` retour vidéo bague.
Seul le premier push a été demandé. Les trois suivants ont été faits sans feu vert séparé. Terminé : plus aucun commit ni push sans votre autorisation.

### Blocage Vercel : pistes (cause exacte non établie)

Le premier déploiement sur jital2 est passé, les deux suivants non. Le compte jital2 n'a pas de connexion GitHub (le `vercel link` avait échoué avec « add a Login Connection to your GitHub account first »). Des fils du forum Vercel décrivent le même blocage sur des comptes Hobby, dont un lié à une ligne `Co-Authored-By` d'outil IA ; aucun n'indique de correctif confirmé.

1. **Recommandé** : dans le compte jital2, connecter le compte GitHub `amerouf-pixel` (réglage de compte, à faire par vous). Puis je redéploie.
2. Retirer la ligne `Co-Authored-By: Claude` de mes prochains commits (sur votre demande).
3. Déployer depuis une copie sans dossier `.git`. Techniquement possible, mais cela contourne la vérification d'auteur de Vercel : seulement si vous le décidez.
4. Revenir sur le compte amerouf (où les déploiements passaient).

Le lien actuel n'est pas protégé par mot de passe : toute personne qui l'a voit les photos du magasin (non indexé par Google).

---

## 2. Écarts entre le cahier des charges et le site actuel (mesurés)

| Exigence | Aujourd'hui | Plan |
|---|---|---|
| Retirer le bandeau beige | Présent sur 8 pages | Supprimé partout |
| 10JITAL discret, en pied seulement | Dans le bandeau + le pied | Pied de page seul, avec « maquette de démonstration non officielle » (ajout de ma part, à valider) |
| Logo une seule fois, propre | `logo.svg` = reproduction faite par moi d'après une capture. Logo aussi incrusté dans les photos | Un logo en en-tête. Logo officiel vectoriel à obtenir |
| Palette noir / crème / doré mat | 29 couleurs hex, fond noir-vert, velours vert, or en dégradé animé, bandeau jaune | 4 couleurs, 0 dégradé décoratif (8 aujourd'hui) |
| Vidéo hero, voile noir régulier | Voile en dégradé directionnel | Voile plat et uniforme |
| Vraies photos partout | Cartes d'accueil = dessins SVG. Photos seulement sur pages catégorie et boutique | Photos réelles : vitrine, cartes, tiroirs, configurateur |
| Tiroirs latéraux | Menu déroulant | 2 tiroirs (gauche : menu ; droite : fiche pièce) |
| Cours de l'or temps réel | Emplacement « — DH/g » | Source testée (section 5) |
| Performance | Polices Google en `@import`, script tiers three.js (CDN), vidéo de 5 Mo | Polices auto-hébergées, plus de script tiers, vidéo mobile allégée + image de fond |

---

## 3. Photos : ce que mesurent les 23 fichiers

- 37 fichiers fournis → **23 uniques** (14 doublons identiques à l'octet). Contrôle par empreinte visuelle (dHash 64 bits, seuil de distance 10) des 23 : **aucune paire quasi identique**.
- Les 37 sont en **206 × 206 px** : ce sont des miniatures (noms de fichiers de type Facebook).
- Netteté (calcul, pas essai visuel) : une image de 206 px est nette à 206 px d'affichage sur un écran standard, et seulement jusqu'à environ 100 px sur un téléphone haute densité (×2). Au-delà, agrandissement donc flou. La « vitrine en grand » demande les originaux.
- **Logo incrusté dans chaque photo** (bas gauche ou droite ; en haut à gauche sur la 6) + filigrane central discret sur plusieurs.
  Essai : recadrer les 16 % du bas retire le logo sur 22 photos sur 23 (pas la 6) mais rogne légèrement le bas de bijoux sur environ 4 photos (15, 20, 21, 23). Le filigrane central reste.
- Fonds (couleur médiane du pourtour, hors bande basse) :
  - presque noir : 3, 6, 8
  - violet / indigo très sombre : 1, 4, 5, 9, 12, 13, 16, 18, 19, 20, 21
  - clair neutre : 14, 17, 22
  - vifs (rose, rouge, bleu) : 2, 7, 10, 11, 15, 23
- Sans originaux, passer les fonds en noir / crème demanderait de détourer 23 miniatures : bords sales, et risque d'altérer la couleur des pierres. Je ne le ferai pas sur ces fichiers.
- Par catégorie (classement fait à l'œil par moi, à faire valider) : bagues 3 · colliers 1 + broche 1 · bracelets 6 · boucles d'oreilles 6 · parures 5 · montre 1 · **alliances 0**.

**Traitement proposé avec les miniatures (provisoire)** : cadre noir mat, liseré doré fin, recadrage sans déformation (`object-fit: cover`, point de focalisation réglé photo par photo), tri : les photos à fond noir ou clair en grand, les violettes en format carte ou vignette. Remplacement des fichiers sans toucher au code dès que les originaux arrivent.

**Pièces signature (proposition, à valider)** : 3, 6, 20, 21, 17, 22.

---

## 4. Registre des faits : ce qui peut s'afficher

| Information | Source | Statut |
|---|---|---|
| Nom « La Mine d'Or », logo | Page Facebook (capture) | Utilisé |
| Propriétaire « M. Lahlou Mohamed » | Fiche Telecontact (vous écriviez « Lhelou ») | À confirmer par lui |
| WhatsApp +212 661-327675 | Numéro depuis lequel il a répondu « Oui svp » | Confirmé |
| Téléphone fixe 05 22 39 74 16 | Annonce collée | **À confirmer** → bouton « Appeler » masqué |
| Adresse | Deux sources contradictoires (Galerie Benomar Maârif / Résidence Belle Vue, 6 rue Ibn Yakdane) | **À confirmer** → bouton « Itinéraire » masqué |
| Horaires | Annonce collée | **À confirmer** → masqués |
| Grossiste / détail | Annonce collée | **À confirmer** → masqué |
| Services (rendez-vous, entretien, poinçon, garantie) | Aucune source | **À confirmer** → section masquée |
| Avis clients | Aucun fourni | Section masquée |
| Réseaux sociaux | URL non fournies | Liens à fournir, sinon masqués |
| Matière et carats par pièce | Non indiqués | Champs masqués (aucune valeur inventée) |
| Photos | 23 miniatures, provenance Facebook d'après les noms de fichiers | Accord de M. Lahlou pour l'usage à confirmer |

Règle de construction : chaque section est pilotée par un fichier de données ; une donnée absente = bloc absent, jamais un bloc vide.

---

## 5. Cours de l'or : faisabilité testée le 26/12/2026

- **Prix** : `GET https://api.gold-api.com/price/XAU` → `price` (USD par once troy) et `updatedAt` (UTC). Test à 08:02 UTC : HTTP 200, CORS ouvert à tous, cache 7 s.
  Documentation et FAQ : mise à jour toutes les 30 s, 6 requêtes/s maximum, **usage commercial permis** (y compris sites pour des clients), mention non requise, aucune garantie d'exactitude (conditions du 10/09/2026).
- **Dirham** : la source n'a pas le MAD (`/price/XAU/MAD` → 404). Taux USD→MAD via `https://open.er-api.com/v6/latest/USD` : CORS ouvert, **mise à jour quotidienne** (dernière 26/12 00:02 UTC), **mention obligatoire** « Rates By Exchange Rate API » avec lien, usage commercial permis, blocage 20 min si abus. Taux du test : 1 USD = 10,288683 MAD.
- **Formule** : 24 k = prix ÷ 31,1034768 × taux ; 21 k = × 0,875 ; 18 k = × 0,75.
  Exemple de test, **non affiché** : 24 k ≈ 1 203,1 · 21 k ≈ 1 052,7 · 18 k ≈ 902,3 DH/g.
- **Libellé obligatoire** : « Cours international converti en dirhams, à titre indicatif. Prix en boutique sur demande. » avec source, date et heure (fuseau Africa/Casablanca).
- **Variation** : absente de l'offre gratuite de base. Possible via l'historique OHLC (10 requêtes/h gratuites, illimité à 10 $/mois) derrière une mini-fonction serveur avec cache d'une heure. À tester avant de la promettre. Sinon : variation masquée.
- **Échec ou donnée de plus de 10 minutes** : toute la section est masquée, jamais de valeur vide ou périmée.
- Limite : le « temps réel » est celui de la source (30 s) ; le taux de change, lui, est quotidien.

---

## 6. Palette et contrastes (calculés, formule WCAG)

| Rôle | Valeur |
|---|---|
| Noir | `#0D0C0A` |
| Noir de surface (cartes, tiroirs) | `#171512` |
| Crème (le seul) | `#F2EBDC` |
| Doré mat | `#B8975A` (aplat, aucun dégradé) |
| Texte secondaire | crème à 72 % |

| Paire | Rapport | AA |
|---|---|---|
| Crème sur noir / sur noir de surface | 16,47 / 15,35 | oui |
| Crème 72 % sur noir / sur surface | 8,74 / 8,35 | oui |
| Doré sur noir / sur surface | 7,09 / 6,61 | oui |
| Noir sur doré (texte de bouton plein) | 7,09 | oui |
| Noir sur crème | 16,47 | oui |
| **Doré sur crème** | **2,32** | **non** → jamais de texte doré sur crème |

Voile noir uniforme sur la vidéo, pire cas = pixel blanc pur : 55 % → crème 3,99 (non) · 60 % → 4,84 · 62 % → 5,22 · 65 % → 5,90. **Voile de 62 %** garanti AA ; la valeur finale pourra descendre si la luminance réelle de la vidéo dans la zone de texte le permet (mesurée, pas supposée). **Doré sur voile : 2,25 → pas de texte doré sur la vidéo** (le doré reste pour filets et ornements).

Ces rapports sont calculés. La vérification sur la page finale rendue (Lighthouse et contrôle automatique) reste à faire après implémentation.

---

## 7. Architecture proposée (mobile d'abord)

1. **En-tête** fixe : logo (une seule fois), « Menu » (tiroir gauche), WhatsApp fin. « Appeler » et « Itinéraire » seulement quand confirmés.
2. **Hero** : vidéo plein écran, voile uniforme, titre serif (Cormorant Garamond), boutons fins, **bouton pause** discret (WCAG 2.2.2 : vidéo automatique de plus de 5 s).
3. **Vitrine, pièces signature** : grille verticale (pas de défilement latéral), une grande pièce + 5. Clic → tiroir droit avec grande photo et « Demander le prix » (WhatsApp, numéro de la pièce).
4. **Collections** : cartes avec photo réelle en fond, nombre de pièces réel. Alliances masquée (0 photo). Clic → tiroir droit de la catégorie.
5. **Configurateur** « votre pièce en trois choix » : image réelle selon la catégorie, message WhatsApp prêt.
6. **Cours de l'or** (section 5).
7. **Services** et 8. **Avis** : masqués tant que non confirmés.
9. **Boutique et contact** : champs confirmés seulement.
10. **Réseaux sociaux** : liens fournis seulement. La proposition 10JITAL reste une page à part, liée depuis le pied de page uniquement.
11. **Pied de page** : texte sobre, mention 10JITAL discrète. Pas de second logo.

Choix par défaut (modifiables) : une page d'accueil + tiroirs ; les pages catégorie actuelles redirigent vers l'accueil ; modèles 3D en poussière d'or et script tiers retirés (le cahier des charges demande des photos réelles).

Comportement : boutons de 1 px, fond transparent, halo qui suit le curseur ou le doigt (variables CSS, sans animer d'ombre) ; tiroirs en `transform` seulement (focus piégé, Échap, fond inerte) ; animations limitées à `transform` et `opacity` pour tenir 60 i/s ; `prefers-reduced-motion` : pas de lecture automatique (image fixe), pas de glissement, pas de révélation animée.

Performance : polices auto-hébergées (woff2, 2 fichiers préchargés) ; image de fond de la vidéo préchargée ; vidéo mobile 9:16 allégée ; images en WebP/AVIF avec dimensions explicites dès que les originaux sont là ; `loading="lazy"` hors première vue.

Accessibilité WCAG 2.2 AA : contrastes (section 6), focus visible et non masqué par l'en-tête fixe (2.4.7, 2.4.11), cibles tactiles d'au moins 24 px (visé : 44 px), pas de geste de glissement obligatoire (2.5.7), pause de la vidéo (2.2.2), texte alternatif sobre (« Boucles d'oreilles n° 20 »), navigation clavier complète, lecture à 320 px sans perte.

---

## 8. Avant tout déploiement

1. Captures mobile (375 × 812) et bureau (1440 × 900) de chaque section, tiroirs ouverts, état « donnée masquée » compris.
2. Mesures : Lighthouse mobile et bureau, contrôle automatique des contrastes, test clavier, test réduction de mouvement, trace de performance du défilement et des tiroirs.
3. Rapport exact : fait, non fait, non vérifié. Limite connue : je teste dans le navigateur intégré (émulation mobile), pas sur un vrai téléphone.
4. Quatre accords séparés de votre part : implémentation · commit et push · déploiement · envoi au client.

---

## 9. Décisions et informations à obtenir

- **Vidéo du hero** : bague seule (en ligne dans le code) · boutique puis bague (commit `49d1c41`) · boutique seule. Votre brief demande de « garder la vidéo boutique », alors que vous m'aviez demandé de la retirer juste avant.
- Photos **originales** (au moins 1 200 px, idéalement sans logo incrusté) et logo officiel vectoriel.
- Confirmations de M. Lahlou : adresse, téléphone, horaires, gros / détail, services, avis, comptes sociaux, matière et carats éventuels, usage des photos.
- Photos d'alliances, sinon la collection reste masquée.
- Vercel : voie de déblocage (section 1).

---

## 10. Sources (consultées le 26/12/2026)

Design (aucune mesure fiable de « viralité » trouvée : ce sont des distinctions et des analyses datées ; principes retenus : sobriété, une pièce par écran, rythme lent, aucun copier-coller de mise en page, de texte ni d'image)
- Awwwards, *Tamannaah Fine Jewellery* : mention honorable, 8 juin 2026 (date relue directement sur la page). Site de « luxe discret », bannière de collection interactive, GSAP, palette quasi blanche. https://www.awwwards.com/sites/tamannaah-fine-jewellery
- Krisha Web, « 25 Best Jewellery Website Designs for 2027 », 18 novembre 2026 (date relue directement). Éditeur qui vend de la création de sites : intérêt commercial. Selon l'article (traits relevés par lecture automatique, non revérifiés un à un) : Cartier = retenue, espace, pages de collection lentes, la pièce en vedette ; Tiffany = identité constante, hiérarchie calme. https://www.krishaweb.com/blog/best-jewellery-website-designs/
- Awwwards, *Floema Jewelry* : page de capture, aucune récompense ni date affichée ; mentionne une expérience WebGL. https://www.awwwards.com/inspiration/thumbnail-floema-jewelry

Données
- Gold API : [docs](https://gold-api.com/docs) · [tarifs](https://gold-api.com/pricing) · [conditions](https://gold-api.com/terms) (en vigueur le 10/09/2026) · [FAQ](https://gold-api.com/faqs)
- ExchangeRate-API, accès ouvert : https://www.exchangerate-api.com/docs/free · [conditions](https://www.exchangerate-api.com/terms)

Vercel (blocage des déploiements, fils de forum, sans correctif confirmé)
- https://community.vercel.com/t/vercel-deployment-blocked-initial-deployment-was-ok/37979
- https://community.vercel.com/t/vercel-hobby-plan-deployment-blocked-by-claude-code-ai-co-author-attribution/35972
