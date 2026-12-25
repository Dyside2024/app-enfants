# App enfants (Chloé et Liam)

Web app installable (PWA) pour iPad, iPhone et navigateur. Le propriétaire du projet débute en développement : expliquer en français simple.

## Règles
- Les modules (`src/modules/*`) n'accèdent aux données qu'à travers `src/stockage/`.
- Rien n'est codé en dur pour un enfant : tout passe par le profil actif (`niveau` : `maternelle` ou `cp`).
- Liam ne lit pas encore : toute action doit être possible avec une icône et une consigne lue (`src/ui/parler.ts`).
- Le contenu (histoires, fiches, coloriages) vit dans `content/`, séparé du code.
- Interface pensée d'abord pour l'iPad, cibles tactiles larges (60 px minimum).

## Synchronisation entre appareils
- `src/stockage/synchro.ts` : base Firebase Realtime Database du propriétaire (offre gratuite), appelée en REST, sans SDK. Tout est chiffré sur l'appareil (`coffre.ts`) ; règles de fusion dans `fusion.ts`. Règles de la base : `docs/firebase-regles.json`.
- Le dépôt est PUBLIC : ne jamais y écrire l'adresse de la base ni un code famille. Ils se saisissent dans l'espace parent.
- Une nouvelle table de données doit être ajoutée à `TABLES` (ou `LISTES` pour localStorage) dans `synchro.ts`, et à `Sorte` dans `fusion.ts`.

## Commandes
- `npm run dev` : lancer en local
- `npm run build` : construire (publié sur GitHub Pages sous `/app-enfants/`)

## Voix enregistrées
- Les textes connus d'avance (mots des histoires, devoirs, consignes) sont lus avec des MP3 de `content/voix/` (voix libre Kyutai Pocket TTS « french_24l »), via `src/ui/voixEnregistrees.ts`. La voix de synthèse de l'appareil n'est JAMAIS utilisée (demande ferme de l'utilisateur) : une phrase sans MP3 est dite par morceaux enregistrés (prénom, nombre, morceau fixe), et ce qui manque reste muet. Pour une phrase qui change (prénom, score), garder les morceaux fixes dans le code et ajouter au besoin un modèle dans `liste-extras.txt` ({prenom}, {n:2-20}).
- Après tout ajout ou changement de texte (nouvelle histoire, nouvelle consigne), lancer `scripts/voix/generer.py` (mode d'emploi en tête du fichier) : il fabrique seulement les MP3 qui manquent. Phrases à ajouter à la main : `scripts/voix/liste-extras.txt`.

## Musique d'ambiance
- Une boucle par espace (`content/musique/*.mp3`), choisie par `useMusique` (`src/ui/musique.ts`) : accueil, jeux, course, saut, devoirs, dessin. JAMAIS de musique dans les histoires. Elle baisse quand une voix parle et se coupe dans l'espace parent (Réglages).
- Tout est composé par `scripts/musique/generer.py` (aucun droit d'auteur). Si une durée change, la reporter dans `DUREES` de `src/ui/musique.ts`.

## Course de voitures en 3D
- `Course.tsx` contient les règles (vitesse, chocs, cœurs, mètres) ; tout le visuel est dans `src/modules/jeux/course3d/` (bibliothèque Three.js, chargée à part) : `scene.ts` (monde, caméra, effets), `decors.ts` (4 paysages, un tous les 50 m, obstacles, arches), `voitures3d.ts` (6 voitures), `vitrine.ts` (garage). Aucun fichier image : tout est construit par le code.
- Toute matière posée dans le monde passe par `courber()` (virages et relief au loin), sinon l'objet flotte à l'horizon.
- Sauts : `poserSuite` (Course.tsx) pose les tremplins (une file, un obstacle derrière) et les rivières (toute la route, tout le monde saute). Le saut est automatique ; la suite est toujours posée après l'atterrissage, avec le temps de réagir.

## Grand saut et fusée en 3D
- `Sauts.tsx` et `Fusee.tsx` contiennent les règles ; tout le visuel est dans `src/modules/jeux/scene3d/` (Three.js, chargé à part) : `base.ts` (surface 3D, particules, baisse de qualité), `animaux.ts` (les 18 animaux des profils), `saut.ts` (5 paysages, un tous les 50 m, obstacles), `espace.ts` (ciel, tirs, explosions), `monstres.ts` (monstres, boss, rochers, fusée, bonus), `textures.ts` (textures calculées à l'ouverture, sans fichier : pelage, pierre, bois, herbe, sable…).
- Grand saut : double saut, trampolines, fruits qui remplissent une jauge puis mode super (5 s). Fusée : bonus qui tombent (trois missiles, tir rapide, bulle) et enchaînements « x3 ». Les fruits et les bonus ne servent que pendant la partie : ni comptés, ni gardés, ni échangés.
- Un animal ajouté dans `profils/avatars.ts` doit être ajouté dans `animaux.ts`, sinon c'est un ours qui court à sa place.
- Le grand saut réutilise les objets de `course3d/decors.ts` : les modifier change les deux jeux.

## Jeux sans niveaux
- Course, fusée et grand saut n'ont pas de choix de difficulté (`sansNiveau` dans `jeux.ts`) : départ facile pour tout le monde, puis de plus en plus dur. Leur record est le meilleur de tous les anciens niveaux (`meilleurDe`), affiché sur la tuile du jeu.

## Accueil et menu
- `Paysage.tsx` (décor commun) et `accueil.css` : les couleurs suivent l'heure de l'appareil (`data-moment` : jour, soir, nuit).
- Dessins dans `content/accueil/` : `accueil-<id du profil>-<bonjour|histoires|jeux|devoirs|dessin>.svg` et `accueil-fond-<espace>.svg`. Un profil sans dessin est représenté par Alma (`dessinsAccueil.ts`). Garder le préfixe `accueil-` : c'est lui qui les fait installer avec l'app (`vite.config.ts`).
