# Skill Refonte Luxe — La Mine d'Or (Inspiration Argjendari Jewelry MIT)

## Référence & Licence
- Inspiration structurelle et UX : dossier local `_ref-argjendari/` issu de https://github.com/gitarber/argjendari-jewelry (Licence MIT).
- Règle stricte : **aucune copie** de texte, de photo ou de logo du dépôt de référence. Adaptation 100 % originale pour **La Mine d'Or** (Casablanca).
- Citer la licence MIT d'inspiration dans le fichier `CREDITS.md` ou en commentaire discret.

## Ressources à utiliser
- Vidéo Hero : `assets/video/hero-ring.mp4` (et `dist/assets/video/hero-ring.mp4`).
- Photos du client : disponibles dans `assets/` et archivées dans `la-mine-dor-photos.zip`.

## Cahier des charges UI/UX
1. **Hero plein écran** : vidéo `hero-ring.mp4` en plein écran bord à bord (sans bandes noires), muette, en boucle, avec **transition vague** en bas du Hero.
2. **Arrière-plan fixe** : image d'arrière-plan fixe au défilement sous le Hero.
3. **Cartes produits & photos** : mise en valeur sur **fond blanc** propre (pour les photos produits), grille 3 colonnes sur bureau, responsive mobile.
4. **Navigation** : **méga-menu au survol** sur bureau (Collections, Services sur mesure, Cours de l'or, La Boutique) + menu mobile fluide.
5. **Fonctionnalités métier** :
   - **Tiroir de devis** (ajout de pièces, récapitulatif, envoi demande).
   - **Prise de rendez-vous** en boutique.
   - **Cours de l'or** en direct (via les API déjà autorisées dans `vercel.json`).
   - **Interface admin prix libres** (modification locale/sécurisée des prix).

## Validation obligatoire AVANT tout redéploiement
- Ne lancer **aucun** `vercel --prod` ni `git push` automatiquement.
- Générer des **captures d'écran mobile et bureau** en local et attendre l'**accord explicite du propriétaire** avant de déployer `dist/`.