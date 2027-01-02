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
- Un profil se fusionne champ par champ : chacun vient de l'appareil qui l'a changé (`fusionner` compare à la dernière version partagée), sinon le plus récent l'emporte (`modifie`). Dans l'app, n'écrire que ce qui change (`enregistrerChangements`), jamais le profil entier : il effacerait ce qui vient d'arriver.
- Une tenue part 1,5 s après le dernier essayage ; les autres appareils regardent toutes les 30 s et à chaque retour dans l'app. Une donnée de `localStorage` partagée appelle `aPartager()`.

## Commandes
- `npm run dev` : lancer en local
- `npm run build` : construire (publié sur GitHub Pages sous `/app-enfants/`)
- `npm run build:essai` : construire la version d'essai (sous `/app-enfants/essai/`, dossier `dist-essai/`)

## Version d'essai et publication
- Un push sur `main` ne met à jour QUE la version d'essai (https://dyside2024.github.io/app-enfants/essai/). L'app des enfants reste sur le code du dernier commit qui a modifié `version-enfants.txt`.
- Livrer une nouveauté : ne pas toucher à `version-enfants.txt`. Publier, seulement quand le propriétaire le demande : ajouter une ligne datée en haut de ce fichier, puis commit et push. TOUT ce qui est sur `main` part alors chez les enfants.
- Corriger l'app des enfants pendant qu'un chantier est en essai : cacher le chantier derrière `ESSAI` (`src/stockage/essai.ts`), puis publier la correction.
- Les deux apps ont la même origine : tout nouveau nom de base, de cache ou de clé `localStorage` / `sessionStorage` passe par `nomLocal()`. La synchronisation est coupée en essai.
- `scripts/publier-site.sh` prépare le site. L'app des enfants construite est gardée dans la release GitHub `version-enfants` (ne pas la supprimer) : elle est remise à l'identique à chaque push.
- Page gardée hors connexion : `page-<version>.html`, un nom nouveau à chaque construction (`pageUnique` dans `vite.config.ts`). Ne jamais remettre `index.html` dans la liste gardée par l'app : GitHub peut distribuer l'ancien pendant 10 minutes après une publication, et l'app restait alors blanche. En secours, un petit script dans `index.html` repart de la dernière version si le code de la page n'existe plus.
- Icônes de l'essai : `public-essai/`, mêmes noms de fichiers que dans `public/`. Un nouveau logo se change dans les deux.

## Voix enregistrées
- Les textes connus d'avance (mots des histoires, devoirs, consignes) sont lus avec des MP3 de `content/voix/` (voix libre Kyutai Pocket TTS « french_24l »), via `src/ui/voixEnregistrees.ts`. La voix de synthèse de l'appareil n'est JAMAIS utilisée (demande ferme de l'utilisateur) : une phrase sans MP3 est dite par morceaux enregistrés (prénom, nombre, morceau fixe), et ce qui manque reste muet. Pour une phrase qui change (prénom, score), garder les morceaux fixes dans le code et ajouter au besoin un modèle dans `liste-extras.txt` ({prenom}, {n:2-20}).
- Le 🔊 des histoires (Liam) et un mot touché parlent même si « Lire les boutons à voix haute » est coupé (`demande` dans `parler.ts`). Pendant la lecture de la page, toucher un mot ne la coupe pas.
- iOS met parfois le lecteur audio en pause (appel, écran éteint) : `jouerEnregistree` attend sa reprise, puis en ouvre un neuf. Ne jamais garder `contexteAudio()` dans une constante : le redemander à chaque son.
- Après un retour dans l'app ou une interruption, le premier toucher ouvre toujours un lecteur neuf (le seul moment où iOS l'accepte), et un lecteur figé est remplacé. Ce qui joue longtemps s'abonne à `suivreLecteur`. Décoder avec `decoder` (limité dans le temps) ; jamais de `new Audio()`, qui peut couper le lecteur commun.
- Une barre en `position: absolute` doit compter l'encoche (`env(safe-area-inset-right)`), sinon son bouton de droite passe sous « changer d'enfant ».
- Après tout ajout ou changement de texte (nouvelle histoire, nouvelle consigne), lancer `scripts/voix/generer.py` (mode d'emploi en tête du fichier) : il fabrique seulement les MP3 qui manquent. Phrases à ajouter à la main : `scripts/voix/liste-extras.txt`.

## Musique d'ambiance
- Une boucle par espace (`content/musique/*.mp3`), choisie par `useMusique` (`src/ui/musique.ts`) : accueil (« Qui joue ? »), jeux, course, saut, devoirs, dessin. Chaque monde en 3D a la sienne, qui porte son `MondeId`, plus `appartement` et `velo` (vélo et train) : un nouveau monde a besoin de sa musique. L'exercice d'une quête (`Epreuve`) met celle des devoirs. JAMAIS de musique dans les histoires. Elle baisse quand une voix parle et se coupe dans l'espace parent (Réglages).
- Tout est composé par `scripts/musique/generer.py` et, pour les mondes, `scripts/musique/mondes.py` (airs inventés, sons FluidR3 GM, licence MIT). Si une durée change, la reporter dans `DUREES` de `src/ui/musique.ts`.

## Course de voitures en 3D
- `Course.tsx` contient les règles (vitesse, chocs, cœurs, mètres) ; tout le visuel est dans `src/modules/jeux/course3d/` (bibliothèque Three.js, chargée à part) : `scene.ts` (monde, caméra, effets), `decors.ts` (9 paysages dans la liste `DECORS`, tirés au hasard à chaque partie, un tous les 50 m, sans répétition ; obstacles, arches), `paysages.ts` (objets des paysages : volcan, château, Père Noël…), `voitures3d.ts` (6 voitures), `vitrine.ts` (garage). Aucun fichier image : tout est construit par le code.
- Toute matière posée dans le monde passe par `courber()` (virages et relief au loin), sinon l'objet flotte à l'horizon.
- Sauts : `poserSuite` (Course.tsx) pose les tremplins (une file, un obstacle derrière) et les rivières (toute la route, tout le monde saute). Le saut est automatique ; la suite est toujours posée après l'atterrissage, avec le temps de réagir.

## Grand saut et fusée en 3D
- `Sauts.tsx` et `Fusee.tsx` contiennent les règles ; tout le visuel est dans `src/modules/jeux/scene3d/` (Three.js, chargé à part) : `base.ts` (surface 3D, particules, baisse de qualité), `animaux.ts` (les 18 animaux des profils), `saut.ts` (12 paysages dans un ordre tiré au hasard, un tous les 50 m, obstacles), `lieux.ts` (dinosaures, désert, lune), `espace.ts` (ciel, tirs, explosions), `monstres.ts` (monstres, boss, rochers, fusée, bonus), `textures.ts` (textures calculées à l'ouverture, sans fichier : pelage, pierre, bois, herbe, sable…).
- Grand saut : double saut, trampolines, fruits qui remplissent une jauge puis mode super (5 s). Fusée : bonus qui tombent (trois missiles, tir rapide, bulle) et enchaînements « x3 ». Les fruits et les bonus ne servent que pendant la partie : ni comptés, ni gardés, ni échangés.
- Le parcours du grand saut se fabrique dans `parcoursSaut.ts` : il doit toujours rester un chemin faisable au sol, les plateformes sont un deuxième chemin facultatif. Leur allure, les toboggans, les trésors et les rivières sont dans `scene3d/plateformes.ts`.
- Fusée : toute la difficulté est dans `vagues.ts` (elle doit monter à chaque vague, mais doucement).
- Un animal ajouté dans `profils/avatars.ts` doit être ajouté dans `animaux.ts`, sinon c'est un ours qui court à sa place.
- Le grand saut réutilise les objets de `course3d/decors.ts` : les modifier change les deux jeux.

## Ballons à compter en 3D
- `Ballons.tsx` contient les règles, `questionsBallons.ts` les questions (niveau 2 : jamais plus de 6 fruits), `scene3d/ballons.ts` tout le visuel (montgolfière avec l'animal du profil, décor qui change avec l'altitude : prairie, îles, nuages, coucher de soleil, lune).
- 3 niveaux et 10 questions, record = bonnes réponses du premier coup. Un mauvais ballon se dégonfle et s'en va. Questions 4 et 8 : une suite à éclater dans l'ordre. Après les questions 5 et 10 : une pluie de ballons, pour le plaisir, jamais comptée.

## Salade de fruits (fruits à trancher)
- `Salade.tsx` contient les règles, `lancers.ts` la difficulté ; le visuel est dans `scene3d/verger.ts` (décor, jus, lame, animal sur sa souche) et `scene3d/fruits.ts` (12 fruits, 3 fruits magiques, bombe). `trancher()` coupe vraiment la forme 3D le long du doigt et ferme la coupe avec l'image de la chair.
- Pour ajouter un fruit : une entrée dans `CATALOGUE` (forme, détails, chair, jus) et son nom dans `FRUITS`. Le nom « Fruit Ninja » est une marque : ne pas l'utiliser dans l'app.
- Tout est préparé à l'ouverture (`preparer`), pour ne jamais saccader au premier fruit tranché : y ajouter toute nouvelle matière.

## Jeux sans niveaux
- Course, fusée, grand saut et salade de fruits n'ont pas de choix de difficulté (`sansNiveau` dans `jeux.ts`) : départ facile pour tout le monde, puis de plus en plus dur. Leur record est le meilleur de tous les anciens niveaux (`meilleurDe`), affiché sur la tuile du jeu.
- La flèche pendant une partie passe par `useQuitter` (`quitter.ts`) : le score déjà fait est gardé, un record n'est jamais perdu. Un choc n'enlève qu'un cœur à la fois. Tourner l'écran ne coûte jamais de cœur.

## Accueil et menu
- `Paysage.tsx` (décor commun) et `accueil.css` : les couleurs suivent l'heure de l'appareil (`data-moment` : jour, soir, nuit).
- `content/accueil/` : les décors (`accueil-fond-<espace>.svg`) et Alma (`accueil-alma-bonjour.svg`). Les enfants sont dessinés par le code, voir plus bas ; les fichiers `accueil-chloe-*`, `accueil-liam-*` et les autres `accueil-alma-*` ne servent plus. Garder le préfixe `accueil-` : c'est lui qui les fait installer avec l'app (`vite.config.ts`).

## Boutons et touchers
- Un enfant appuie longtemps, son doigt glisse, sa paume reste sur l'écran : iOS n'envoie alors pas de « clic ». `ui/toucherSur.ts` le rattrape pour tous les `<button>` ; ailleurs, mettre `data-touche`. Sur une page qui se tourne du doigt, mettre `data-glisse`.
- Dans une liste qui défile, iOS annule l'appui au moindre glissement : `toucherSur.ts` le rend si le doigt se lève à moins de 22 px. Les boutons retour (`boutonRetour.ts`) comptent deux appuis en moins de 350 ms pour un seul ; après un retour, un nouvel appui compte tout de suite.
- Une bulle de la 3D ne se pose jamais sous un bouton ou sous la carte de la quête : `ui/dessus.ts` la fait descendre (ou la cache dans l'appartement). Un nouveau bouton posé sur la 3D s'ajoute à son `SELECTEUR`.
- Un appui gardé dans une `ref` (doigt posé, répétition) s'oublie quand la partie finit : l'écran de fin enlève l'élément sous le doigt, qui ne prévient plus.
- Atelier de dessin : outils, tailles et pinceaux répondent dès que le doigt se pose (`desAppui`). Dans la bande des couleurs, qui défile, le choix est rendu si le doigt fait défiler (`essayer`). L'enregistrement fige l'écran : il attend 2,5 s sans toucher.
- Dans l'appartement et les mondes, la cible se choisit quand le doigt se pose (ensuite l'image avance), et le dernier doigt posé commande.
- Un bouton visible répond toujours. S'il est touché trop tôt, l'action attend son tour (piscine à balles, ascenseur) ; une bulle touchée de loin y envoie l'enfant. Rien d'invisible ne doit couvrir l'écran, et une carte qui arrive laisse passer le doigt (`data-pose`).
- Dans une scène 3D, un toucher qui a servi appelle `toucherServi()` : l'appareil prête parfois un clic à la bulle voisine, et il ne doit pas compter.
- Mondes, pendant une activité : le premier doigt commande, sauf s'il est immobile depuis 0,5 s (`POUCE` dans `Monde.tsx`) : c'est le pouce qui tient l'iPhone, et le doigt suivant prend la main.
- La flèche doit toujours faire sortir : d'une pièce, passer par `sortirVers()` (`mondes/base/monde.ts`), qui pose l'enfant dehors s'il n'y a pas de chemin ou au deuxième appui.
- `Terrain.chemin()` va au plus près quand le but est coupé du reste, et fait sortir des recoins (`RECOIN`).
- Bande vide en haut de l'iPhone couché (défaut d'iOS 27, WebKit 336512) : `ui/bandePaysage.ts` donne à `<html>` la couleur du haut de l'écran. Aucun dessin ne peut y aller.

## Quand iOS reprend la surface 3D (`src/rendu/reprise.ts`)
- L'appartement, les mondes et la balade se refont en entier (`surveiller`), une fois l'app visible ; plus de 3 pertes en une minute : écran de secours, pour cette visite seulement si la 3D a déjà marché (`dejaMarche`).
- Un jeu garde sa partie : `Monde3D` arrête le temps (`enPlace` faux), puis reprend quand iOS rend la surface ; sinon, après 2,5 s, `JEU_PERDU` rouvre le jeu (`Jeux.tsx`). Une panne au démarrage ramène à la liste (`Filet`).
- Une nouvelle version de l'app attend la fin de la partie, du dessin, de l'exercice ou de l'histoire avant de recharger (`OCCUPE` dans `ui/miseAJour.ts`) : y ajouter tout nouvel écran qu'il ne faut pas couper.

## Appartement en 3D (écran d'accueil d'un enfant)
- Il remplace le menu à portes. `src/app/Maison.tsx` le charge à part et retombe sur `Menu.tsx` si la 3D est impossible ou plante : garder `Menu` en état de marche.
- Code dans `src/appartement/` : `plan.ts` (pièces, murs, meubles, objets à ouvrir : le seul fichier à changer pour déplacer quelque chose), `deplacement.ts` (collisions et chemin), `monde.ts` (scène, caméra, lumière selon l'heure), `Appartement.tsx` (gestes, bulles, boutons), `memoire.ts` (dernière place de chaque enfant), `decor/` (dessin des meubles, murs, sols ; `dehors.ts` et `volants.ts` : la vue animée des fenêtres, avec l'avion, la montgolfière et les pigeons), `personnages/` (l'enfant en 3D).
- Le dépôt est PUBLIC : proportions arrangées, vue inventée par les fenêtres (la tour Eiffel au loin est voulue). Ne jamais y mettre le plan, de vraies mesures, l'adresse ou l'étage.
- Nouveau meuble : le dessiner dans `decor/meubles.ts`, le placer dans `MEUBLES`. Un meuble haut qui peut cacher l'enfant prend `cache` (il devient transparent). Nouvel objet à ouvrir : `ACCES`, avec sa place `devant` libre.
- Bulles : visibles seulement quand l'objet est à l'écran. Pas de pastille gardée au bord de l'écran (demande des parents), y compris dans les mondes.
- Un coin où l'enfant fait quelque chose sur place (sauter sur le lit des parents, dents, bain, piscine à balles, son lit, la fenêtre) : une ligne dans `COINS` (`plan.ts`), son jeu dans `coins.ts`, un geste, une icône. Sa bulle ne se montre que dans la même pièce. Toucher l'écran l'arrête.
- Se mettre à table (`table`) : la bulle ne se montre que pendant un repas, quand quelqu'un mange. Tant que l'enfant est assis, la famille reste ; toucher quelqu'un, c'est lui parler sans se lever. `TABLE` (`plan.ts`) règle la table et les quatre places : rien ne doit entrer dans le plateau (bras, fourchette, pieds), et les enfants ont un tabouret sans dossier pour les sacs, les ailes et les fusées.
- Alma vit sa vie : elle ne suit l'enfant que rarement et peu de temps (`alma.ts`).
- Une forme ajoutée à la garde-robe (`tenue.ts`) doit aussi être dessinée dans `personnages/` (`cheveux.ts`, `chapeaux.ts`, `habits.ts`).
- La famille est dans `src/appartement/famille/`, un fichier par personnage (`papa.ts`, `maman.ts`, `alma.ts`, `fratrie.ts` pour les autres enfants), avec son apparence et la liste de ses activités. `famille.ts` choisit qui fait quoi (selon `periode(heure)`, jamais deux au même endroit), lance les scènes à deux et les rencontres avec l'enfant ; `habitant.ts` fait bouger un personnage ; `pantin.ts` (corps articulé) et `chat.ts` (Alma) jouent les gestes.
- Ajouter une activité : une ligne dans la liste du personnage, avec un `geste` (`gestes.ts`), ses `objets` (`accessoires.ts`), un ou plusieurs `lieux` (`lieux.ts`, où `ou` doit être un point libre) et une `image` (`images.ts`). Ajouter un jeu avec quelqu'un : une ligne dans `jeux.ts`.
- Voix de Papa et Maman : phrases dans `content/voix-famille/phrases.json`, par personnage puis par moment (`bonjour`, `calin`, `avion`, `bravo`, `merci`, ou l'id de l'activité). `famille/paroles.ts` joue `papa-<cle>.mp3` ; sans fichier, un petit son. Voix choisies par les parents (Papa 1, Maman 2), de vrais lecteurs français libres de droits (CML-TTS et Kyutai TTS, CC BY 4.0) : ne pas en changer sans leur accord. Pour ajouter une phrase : l'écrire dans le JSON, puis lancer `scripts/voix/famille.py`. Jamais de consigne, jamais les vraies voix des parents ; un visiteur n'a pas la voix de Papa ou de Maman.
- Jouets : `jouets/jouets.ts` (`DEPARTS`) et leur forme dans `jouets/formes.ts`. Objets de la maison (lampes, télé, frigo, robinets, clochette, miroirs) : `maison.ts`. Tout ce qu'on touche est une `Chose` : l'enfant y marche, puis `agir()`. Pas de bulle, juste une petite étoile de temps en temps.
- Piscine à balles : un coin (`coins.ts`), avec les balles qui sautent dans `jouets/balles.ts`. `famille.prise` réserve la place de l'enfant.
- Petits jeux : un fichier par jeu dans `minijeux/` (interface `Partie`), écran `MiniJeu.tsx`, ouverts par un `Jeu` avec `mini` (`famille/jeux.ts`). Impossible de perdre : l'air se rejoue, la bonne image bouge, des étoiles montrent le chemin.
- Pas de voix pour Chloé et Liam (demande des parents) : seulement de petits sons (`famille/sons.ts`, `ui/bruitages.ts`). `baisserMusique` baisse la musique pendant la guitare et quand on parle.
- Alma montre parfois une envie : jamais de tristesse ni de punition si l'enfant n'y répond pas. On ne réveille pas quelqu'un qui dort.
- Les meubles sont soudés par pièce et la 3D est libérée avant d'ouvrir un espace (limite d'iOS).
- Écran d'attente : `AvecChargement` (`src/ui/Chargement.tsx`) entoure l'appartement et chaque jeu en 3D. Il s'affiche avant le calcul ; n'y animer que `transform` et `opacity`.
- **Quêtes et cadeaux** (demandes des parents des 26 et 27/12/2026) : `src/appartement/quetes/`. Une seule quête à la fois, en une ou deux actions, montrée uniquement par des images : Liam ne lit pas. `catalogue.ts` contient les 61 quêtes et leurs six sortes (rapporter un objet, porter de l'un à l'autre, jouer avec quelqu'un, ramasser, se servir de la maison, faire soi-même dans un coin). `carnet.ts` choisit la suivante (jamais deux de la même sorte de suite, d'abord les moins faites) et règle le repos et le rythme des cadeaux. `quetes.ts` les fait vivre ; une quête devenue impossible (tout le monde dort) est remplacée sans rien dire.
- **Ce qui est verrouillé** : 61 cadeaux dans `src/personnage/verrous.ts`, identiques pour tous les enfants. Chacun a son moyen (`moyenDe`) : une quête, une histoire lue jusqu'au bout, ou un devoir fini. Demande de Quentin du 02/01/2027, qui remplace celle du 31/12/2026 : les devoirs et la lecture ouvrent les trois quarts des cadeaux, les quêtes un quart (`AVEC_QUETE`, `AVEC_HISTOIRE`, tout le reste avec les devoirs). Garder cette proportion pour toute nouveauté. Il reste visible : gris avec un cadenas dans l'appartement (`verrouilles.ts`), dans les images d'une rencontre et dans la garde-robe. Touché, `Verrou` (`personnage/Cadeau.tsx`) montre quoi faire et y emmène. Seuls les deux colliers d'Alma n'apparaissent pas : ce sont des surprises.
- Le dernier cadeau verrouillé touché devient le souhait de l'enfant (`souhait.ts`) : il s'ouvre à coup sûr au prochain effort de sa sorte. Sans souhait : les deux premières quêtes du jour donnent un cadeau, puis une sur trois ; les quatre premières histoires et les quatre premiers devoirs du jour aussi. Une quête sans cadeau donne une pluie de balles. Un devoir raté compte comme les autres.
- **Un cadeau se comprend et se retrouve** (demande des parents du 28/12/2026) : la carte (`Cadeau.tsx`) montre l'image, une flèche et l'endroit (`FICHES` de `personnage/neufs.ts`, à remplir pour chaque nouveau cadeau). Le bouton vert y emmène l'enfant et lance le jeu (`monde.montrerCadeau`), même si le cadeau vient d'une histoire, d'un devoir ou de la rue (`aMontrer`). Tant qu'il n'a pas servi, il est « neuf » : bulle dorée sur place (`appartement/neufs.ts`), doigt sur le jeu dans les choix, étoile dans la garde-robe.
- Se servir d'une chose dans une quête : elle doit bien se voir (`LAMPES_VISIBLES`), une bulle la montre, et la bulle, le rond doré ou y marcher suffisent. La lampe est choisie une fois pour toute la quête et il fait noir autour ; il faut l'allumer.
- Ne jamais verrouiller un espace (histoires, devoirs, jeux, dessin), ni reprendre un vêtement déjà porté. Les cadeaux sont dans `profil.cadeaux`, synchronisés ; à la fusion, on garde ceux des deux appareils. Sans la 3D, tout est ouvert.
- Une nouvelle cachette doit être libre au sol et ne pas être sous un jouet. Ce que cherche la quête passe avant les autres objets quand on touche l'écran.
- Pour tester : Espace parent > un enfant > « Tout débloquer » ou « Recommencer ».
- Test par un robot : construire avec `VITE_ROBOT=1`, la scène est alors dans `window.appartement`. Jamais dans l'app livrée.

## Jeu de guitare (`src/appartement/concert/`)

- Demande de Quentin du 31/12/2026, planches et musiques validées le même jour. La guitare noire du mur (coin `guitare` de `plan.ts`, ouvert à tous) ou « Jouer de la musique avec Papa » ouvre `Concert.tsx` : `Maison.tsx` le met à la place de l'appartement, une seule surface 3D à la fois. Ne pas écrire dans l'app le nom du jeu vidéo célèbre du même genre.
- `partie.ts` : les règles, sans image ni son (temps de descente, tolérance, étoiles). On ne perd jamais, au moins une étoile. Liam a trois cordes, Chloé quatre ; une couleur ET une forme par corde. Pas de choix de difficulté : de une à quatre flammes sur les pochettes, tout est ouvert.
- `son.ts` : deux pistes lancées ensemble, l'accompagnement et la guitare de l'enfant, qui se tait un instant après une note ratée. C'est l'horloge du jeu : les notes suivent ce qu'on entend, même avec un casque sans fil ; sans son, le jeu continue. En arrière-plan, pause, puis reprise deux secondes avant.
- `scene.ts` : le salon sans ses meubles, la famille sur l'estrade. Tout ce qui apparaît en jouant existe dès le début (notes en réserve par corde). Sous les pochettes, rien n'est dessiné. Le doigt ne montre que les premières notes de la première partie, puis après quatre notes ratées de suite.
- Musiques : `scripts/musique/guitare/` (airs du domaine public ou inventés, sons FluidR3 GM, licence MIT). `morceaux.py` fabrique les MP3 de `content/guitare/`, puis `partitions.py` écrit `partitions.json`, les notes de chaque enfant. Les pochettes sont les SVG du même dossier.
- Un morceau joué en entier valide la quête « musique » de Papa au retour (`vientDeJouer`). Le meilleur résultat est gardé dans `jeux` (`guitare:<morceau>`), sans être affiché.

## Mondes en 3D (école, parc, poney-club, rue de Paris, plage d'Antibes, Dieppe, vacances au ski)

- On y va par la porte d'entrée de l'appartement (accès `sortir` de `plan.ts`), qui lance la balade à vélo (section suivante) ; `src/mondes/Destinations.tsx` ne sert plus que de secours. `App.tsx` garde le lieu ; `Monde.tsx` dessine bulles, boutons et compteur au-dessus de la 3D.
- `base/monde.ts` (`MondeLibre`) : marche, caméra, décor soudé, lumières du moment, coins, rencontres. Chaque monde a son `plan.ts` (mesures, obstacles), son `decor.ts` et ses jeux, qui suivent l'interface `Partie` de `base/types.ts`.
- Un jeu ne se perd jamais, n'a ni niveau ni récompense à garder (sauf les quêtes), et se montre par la main animée (`indice`), sans consigne parlée. Le compteur recommence à zéro.
- **Quêtes de l'école, du parc, des poneys et de la plage** (demande des parents du 31/12/2026) : `mondes/quetes.ts`. Une ligne par quête, `porter` (un objet posé par terre, à donner à quelqu'un) ou `faire` (un jeu du monde) ; `MondeAQuetes` les branche, `base/quetes.ts` les fait vivre. Chaque jeu annonce `m.reussir(coin)` dès un petit succès, facile pour Liam. L'objet se pose sur un point libre, à plus de 3 m des postes des copains et à plus de 1 m du rond d'un jeu. Une quête pour un proche absent ce jour-là est sautée. Celles de la rue restent dans `rue/quetes.ts`.
- **Quêtes à exercice** (demande de Quentin du 31/12/2026) : `aider(monde, pour, exercice CP, exercice GS)` dans `mondes/quetes.ts`. On touche la personne, puis l'image ; `devoirs/Epreuve.tsx` montre l'exercice par-dessus le monde arrêté. Quatre réponses justes du premier coup ; une question ratée revient, on ne perd jamais. Elles donnent toujours un cadeau de quête, jamais un cadeau de devoir. Seulement des exercices visibles dans le menu des devoirs.
- Pas de voix : petits sons de `ui/bruitages.ts` seulement.
- Les proches des histoires sont dans `personnages/proches.ts` ; `base/proches.ts` en invite deux ou trois groupes au hasard au parc et au poney-club, jamais à l'école.
- Pendant un jeu qui a un `cadre`, les arbres et les gens placés devant la caméra disparaissent ; `degage` enlève tous les arbres.
- Devoirs depuis la classe : l'espace Devoirs s'ouvre, et « Retour » ramène à l'école, à la même place.
- Un seul monde 3D à la fois : `liberer()` en sortant.
- Visites surprises à la maison : `appartement/famille/visites.ts`. Rare exprès (réglages en haut du fichier) : la première fois à coup sûr, puis environ un retour à la maison sur six, avec trois heures de repos et seulement en journée. Si personne n'ouvre, rien n'est perdu. Les invités entrent l'un après l'autre, chacun a sa place (`accueil1`, `accueil2`), puis ils s'occupent : ils ne suivent jamais l'enfant. Deux adultes debout s'écartent toujours (`sEcarter`).
- **Rien ne traverse la tête.** `Pantin` écarte tout seul les bras levés selon le volume de la coiffure et du chapeau, sauf pour les gestes de `AU_VISAGE` (boire, dents…). Un objet lancé part de la main, devant l'enfant (z devant, y 0,75), jamais du centre du corps. À poney, la bombe remplace le chapeau (`sousCasque`). `glisser` place l'enfant d'un coup à la première image d'une activité. Distances des échanges : au moins 1 m entre deux têtes, 1,75 m avec un poney.
- `suivi = true` sur une `Partie` : le doigt tenu sans bouger est renvoyé à chaque image. À mettre dès que la caméra bouge et que l'enfant va vers le doigt (sinon il dérive).
- Les objets faits avec `objet()` rendent leur mémoire tout seuls une fois retirés de la scène (`balayer`) : un `removeFromParent()` suffit.

## Le temps qu'il fait (soleil, pluie, neige)
- `src/app/meteo.ts` choisit le temps de chaque lieu d'après la date, sans rien garder : le même sur tous les appareils, différent d'un lieu à l'autre, nouveau chaque jour. La neige ne vient qu'en décembre, janvier et février. `NEIGE` : les jours où TOUT est enneigé (demande de Quentin du 31/12/2026) ; pour prolonger, changer la date de fin. La plage a toujours du soleil. Les fenêtres de l'appartement et la balade à vélo ont le même temps (`paris`).
- Un monde reçoit son temps en dernier paramètre de `MondeLibre` et le garde jusqu'à la sortie. Un monde toujours enneigé passe `'neige'`.
- `rendu/temps.ts` : lumière et couleurs. `rendu/averse.ts` : ce qui tombe (un seul objet, à la place du pollen). `rendu/eclairage.ts` (`NEIGE`, `PLUIE`) : la neige sur ce qui est posé pour de bon et regarde le ciel, le sol mouillé et les flaques. Par beau temps, aucun calcul en plus.
- Dans le plan d'un monde : `abris` (sous un toit, ou balayé pour jouer : 8 au plus) et `bonshommes` (solides). Un objet blanc à trouver au sol (un œuf) doit être dans un endroit balayé.
- La ville (`velo/matieres.ts`) a sa propre neige : appeler `villeSous()` AVANT de fabriquer quoi que ce soit.
- Sous la neige, l'herbe en relief n'est pas semée : cela paie le reste. Comparer le temps d'une image avant et après tout changement.
- Pour tester (construction `VITE_ROBOT=1`) : `window.meteo = 'pluie'` avant d'entrer.

## Balade à vélo (`src/velo/`)
- À CHAQUE sortie de l'appartement (choix de Quentin), Papa emmène les enfants sur son longtail noir. `App.tsx` (lieu `velo`) → `app/Sortie.tsx` → `velo/Balade.tsx`. On choisit l'école, le parc, les poneys, la rue, la plage ou la tour Eiffel, on traverse Paris (une minute), puis le monde s'ouvre ; la tour finit par une photo et le retour à la maison. Pas de trajet au retour. Toucher la barre du trajet = arriver tout de suite. Le bouton éclair, tapé plusieurs fois, accélère Papa (jusqu'à trois fois plus vite) ; l'élan retombe tout seul. Rien à réussir, aucune consigne parlée, une main animée jusqu'au premier essai.
- `trajet.ts` : la scène, le jeu, la caméra. La ville ne bouge pas, c'est le vélo qui avance vers les x positifs. `sections.ts` : les morceaux de Paris (rue, quai, butte, place, champ), fabriqués un par un pendant que l'enfant choisit, visibles seulement près du vélo. `haussmann.ts`, `decor.ts` : immeubles, mobilier, monuments. `matieres.ts` : images calculées, à rendre avec `oublierMatieres()` en sortant. `atelier.ts` soude les pièces par matière.
- `longtail.ts` (le vélo), `equipage.ts` (Papa et les passagers), `membres.ts` : bras et jambes sont REFAITS à chaque image entre l'épaule et l'endroit tenu, le coude se plie tout seul. Les mains se ferment sur le guidon et la rambarde : rien ne doit traverser le vélo ni les têtes (retour de Quentin). Le plus petit (`maternelle`) est devant, le `cp` derrière ; une place reste vide s'il n'y a qu'un enfant.
- L'ombre de la ville n'est redessinée que tous les 5 mètres ; celles des gens passent par `rendu/ombres.ts`. Garder moins de 600 000 triangles par image, comme le parc.
- Le visage de Papa (`appartement/famille/visagePapa.ts`, d'après son portrait) sert ici et dans l'appartement.
- Dans `trajet.ts`, `this.dans(f, ms)` et jamais `setTimeout` : ce qui est prévu s'oublie quand l'enfant s'en va.

## Plage d'Antibes (`src/mondes/plage/`)
- Départ : Papa emmène les enfants à vélo jusqu'à la gare de Lyon (`place('plage')` de `velo/sections.ts`), Maman y attend, puis `app/Train.tsx` montre dix secondes de TGV (dessin SVG de `dessinsTrain.ts`). Toucher le train = klaxon ; toucher la barre = arriver tout de suite. `app/Sortie.tsx` enchaîne les deux.
- `plan.ts` : mesures, obstacles, forme du rivage. `antibes.ts` : remparts, vieille ville, port, Fort Carré. `mer.ts` : eau, vagues, écume, ronds, poissons. `decor.ts` : parasols, cabines, ponton, rochers. `plage.ts` : le monde (vie, mouettes, dauphin, traces de pas).
- Jeux : `eau.ts` (baignade avec quatre bouées, plongeon avec quatre figures), `sable.ts` (châteaux, dessin dans le sable mouillé, trésor, Papa sous le sable), `jeux.ts` (ballon avec Maman, crabes). Le glacier et les moules du château viennent de `parc/jeux.ts`.
- La mer est transparente : tout ce qui vole au-dessus (gouttes, étoiles) a un `renderOrder` plus grand que celui de l'eau, sinon il disparaît.
- Tenue d'été pour les adultes et les proches (paramètre `ete`), pieds nus pour l'enfant. Il y fait toujours beau, même la semaine de neige.

## Dieppe (`src/mondes/dieppe/`)
- La maison de Papi Guitare et Fanny (inventée, aucune photo), le port de pêche, le phare au bout de la jetée, la plage de galets. On y va à vélo puis en train, comme à Antibes (dessins de `app/dessinsTrainDieppe.ts`). Il y fait toujours beau, même la semaine de neige.
- `plan.ts` : mesures, obstacles, places. `decor.ts` : bateaux, phare, étal, falaises, mer. `maison.ts` : la façade, qui se soulève quand on entre, et la grande pièce. `gens.ts` : le pêcheur, la poissonnière, la gardienne. `objets.ts` : ce que l'on porte et les gestes. `dieppe.ts` : le monde. Papi et Fanny attendent devant la porte, et passent dedans avec l'enfant (`recevoir`).
- Neuf jeux dans `jeux.ts` : concert (Frère Jacques), crêpes, pêche, chalutier, tri de la pêche, phare, ricochets, tour de galets, cerf-volant. Personne ne perd.
- Outils communs aux mondes, nés ici : `base/quetes.ts` (les quêtes en images ; vingt dans `dieppe/quetes.ts`), `base/etapes.ts` (les jeux pas à pas), et dans le plan `terre` et `fond` (sol en morceaux quand il y a de l'eau) et l'horizon `large` (rien que le ciel).
- `nappe` : une surface est vue du côté où u puis v tournent dans le sens inverse des aiguilles d'une montre. À l'envers, elle est invisible, sans aucune erreur.

## Vacances au ski (`src/mondes/ski/`)
- On y va à vélo puis en train, comme à Antibes (dessins de `app/dessinsTrainSki.ts`). Il y neige toujours : le dernier paramètre de `MondeLibre` impose `neige`. Tout le monde a moufles et bonnet (`couvrirDeLaine`), et l'enfant une tenue chaude dans ses couleurs (`enTenueDeNeige`).
- `plan.ts` : mesures, et la forme de la montagne (`hauteur`, `pente`, `pisteSki`, `pisteLuge`). `montagne.ts` : terrain, sapins rangés par tranches, sommets au loin. `decor.ts` : chalets, télésiège, tremplins, engins de glisse. `gestes.ts` : gestes et vêtements chauds. `gens.ts` : le moniteur et la dame du chalet. `ski.ts` : le monde (`Station`).
- Jeux : `descente.ts` (ski ou surf, luge avec Papa, bouée ou bob), `jeux.ts` (bonhomme de neige, bataille de boules, patinoire, chocolat chaud, ange). On ne tombe pas et on ne perd rien. Seize quêtes dans `quetes.ts`, avec `base/quetes.ts`.
- Le terrain monte : `solSous` donne la hauteur du sol pour l'ombre, `sauterCamera` et `regarder` déplacent la caméra d'un coup entre le village et le sommet.
- `images.ts` est commun à tous les mondes : `bonnetSki` et `boueeSki` ne sont pas le bonnet marin ni la bouée de Dieppe.

## Rue de Paris (`src/mondes/rue/`)
- Huit lieux côte à côte, tous ouverts : la maison (hall de l'immeuble, son ascenseur s'ouvre et ramène à l'appartement : `MonterChezNous`), le magasin, la boulangerie, l'immeuble haussmannien, le bricolage, la pharmacie, la caserne, l'animalerie (section suivante). Quand l'enfant passe la porte, la façade se soulève comme celle d'une maison de poupée ; `lieu` dit où il est, `force` l'impose pendant une activité.
- `plan.ts` : mesures et places de tout. `facades.ts` : les façades (outils de `velo/haussmann.ts`). `decor.ts` : les intérieurs. `gens.ts` : ceux qui y travaillent. `objets.ts` : pains, produits, outils, objets portés et gestes. `vignettes.ts` : plaques et bulles d'images.
- `activites.ts` : la liste des dix-sept activités. Trois sortes : pas à pas (`etapes.ts`), trouver la même image (`associer.ts`), à part (`jeuxMaisons.ts`, `jeuxCaserne.ts`). Ce qui est toujours à l'étal vient de `garnir`.
- `quetes.ts` : une quête à la fois, en images seulement (carte `.mo-quete` ; la toucher montre le chemin) : porter un objet à quelqu'un, ou faire une activité pour quelqu'un. Même carnet et même rythme de cadeaux que l'appartement, par `effortFini({ moyen: 'quete' })`. L'enfant y retrouve sa quête en revenant, jusqu'à la fermeture de l'app. Ce qu'il porte ne disparaît jamais : il le garde dans l'ascenseur (`tenir`), le pose dans l'entrée de l'appartement (`porte.ts`), et celui qui le reçoit le garde tant que l'enfant est là. Après le jeu des courses, il repart avec le panier.
- Aucune adresse, aucun nom de rue ni numéro nulle part. Enseignes inventées, aucune marque. À la pharmacie, on ne joue jamais à prendre un médicament.
- Les voitures sont solides : `rouler` met leur place dans `terrain.mobiles`, et tout le monde les contourne. Un meuble ajouté doit avoir son obstacle dans `plan.ts`.
- Un coin peut avoir `cache` : sa bulle et son rond disparaissent. `reculer()` : ce que fait la flèche avant de quitter le monde (ici, ressortir dans la rue).
- `Monde.tsx` ne refait la 3D que si l'apparence de l'enfant change : un cadeau gagné ne recommence pas le monde.

## Animal de compagnie (`src/animaux/`)
- Demandes des parents du 31/12/2026 : l'enfant choisit son animal (dix animaux, trois couleurs, un collier, un nom) ; ensuite, seul le collier change. Il se gagne plus difficilement que le reste : l'animalerie de la rue donne un carnet de douze empreintes (5 quêtes, 4 devoirs, 3 histoires), dans l'ordre voulu et SANS aucune limite de temps.
- Demandes du 01/01/2027 : il peut adopter LES DIX, l'un après l'autre ; un carnet neuf commence après chaque adoption. Un SEUL animal est à la maison et le suit, celui qu'il a choisi. Il n'y a qu'un emplacement dans l'appartement (`ANIMAL`, plan.ts) : dès que l'enfant a plusieurs animaux, une bulle patte y ouvre `Amis.tsx`, où il choisit lequel prendre. Ne pas remettre les dix animaux dans l'appartement.
- `etat.ts` : tout ce qui se garde (`animaux`, `suiveur`, `empreintes`, `quetesAnimal` du profil ; `animal` est l'animal unique des premières versions, encore lu, jamais écrit). C'est lui qui a la bonne copie : les écrans passent par `etatDe`, `choisiDe`, `compagnonDe`, `prendre`, `laisser`, `changerCollier`, `compterEffort`, jamais par une copie du profil. `reunir` réunit deux appareils sans rien perdre ; le numéro du carnet est dans chaque jeton (`quete-2:…`), pour qu'un carnet déjà échangé ne revienne pas ; un animal adopté n'est jamais repris, même par « Recommencer ». Les colliers à gagner, avec quoi et après combien : `A_GAGNER` (trois avec des devoirs, trois avec des histoires, deux avec des quêtes) ; ceux gagnés sous l'ancienne règle restent à l'enfant (`AVANT`).
- `forme.ts` et `animaux.ts` : le dessin, des formes fondues en une seule peau (longues à calculer). `bete.ts` : les os, les allures et les gestes. Toujours préparer un animal avant de le créer : `presser` (celui de l'enfant, 7 ms par image) ou `prevoirBete` (ceux de la boutique, sans se presser). `GRAIN` : plus grand = plus léger. Après un changement de dessin, refaire les images de `vignettes/`.
- `compagnon.ts` : il suit l'enfant dans tous les mondes ; les passants le caressent, ou ont peur du serpent et du crocodile. Un monde où le sol n'est pas plat remplit `solAnimal`. `velo/trajet.ts` : il est dans le panier du vélo.
- `appartement/famille/compagnie.ts` : à la maison, un habitant de genre `animal`, et une petite scène avec Alma différente pour chacun. `coinsAnimaux.ts` : le dessin de l'emplacement, qui change avec l'animal (panier, perchoir, terrarium, piscine…) ; il ne bloque pas le passage. Papa a peur du serpent, Maman du crocodile, Alma des deux : ils sursautent et se sauvent, pour rire, jamais quand ils dorment, mangent, attendent une quête ou sont avec l'enfant.
- `mondes/rue/animalerie.ts` (les pensionnaires, le comptoir, le grand carnet au mur) et `adoption.ts` (l'animal choisi, montré dans la moitié libre de l'écran). Les écrans s'ouvrent par `ouvrirEcran` (`ecrans.ts`) et vivent dans `Annonces.tsx`, au-dessus de tout le reste.
- Le voyage en train (plage, Dieppe, ski) ne montre pas l'animal : il est là à l'arrivée.

## Lumière, matières et finitions (appartement et mondes)
- Tout est dans `src/rendu/`, calculé par le code, sans aucun fichier image. `eclairage.ts` (`Eclairage`) est commun à l'appartement et aux mondes ; les jeux en 3D ont leurs matières (`scene3d/textures.ts`), mais la même image finale.
- Une matière du décor se crée avec `eclairage.matiere('objet' | 'mur' | 'sol' | 'terrain' | 'eau', {…})`, jamais avec `clone()` (la copie perdrait la lumière). Une matière posée à part est branchée par `adopter`, celle d'un personnage au premier affichage.
- `matieres.ts` : bois, tissu, métal, pierre… devinés d'après la couleur (`noter`). Une nouvelle couleur de meuble mal devinée s'ajoute là. Souder avec `souderMatieres`, pas `souder`.
- `volume.ts` : la lumière qui rebondit et l'ombre dans les coins, calculées une fois par moment. Une lampe allumée ou éteinte : changer `eclairage.lampes[i].force`, puis `rallumer()`.
- `ombres.ts` : les ombres de ceux qui bougent (`userData.sansOmbre` pour en exclure un).
- Personnages : `appartement/personnages/soin.ts` (peau, cheveux, tissu, joues fondues). `en('or', […])` impose une matière. Toute forme d'un personnage passe par `souderMatieres`.
- Réglages de lumière par moment : `LUMIERES` dans `appartement/monde.ts` et `mondes/base/monde.ts`.
- Deux surfaces ne se posent jamais exactement au même endroit : elles clignotent quand la vue bouge (façades, voiles). `boite`, `pave` et `Atelier.boite` s'en chargent (`gonfler` : chaque couleur grossit d'un petit rien). Pour un plan, une forme découpée ou une image collée sur une boîte : au moins 4 mm d'écart, ou des morceaux bout à bout. La caméra règle son plan proche avec `viserA`.
- `feuillage.ts` : de vraies feuilles autour d'un cœur sombre. Sortes `feuilles` et `herbe` de `eclairage.matiere` : elles bougent au vent. Ne pas dépasser 600 000 triangles par lieu.
- Appartement : la lumière des fenêtres au sol, la poussière et les rideaux qui bougent sont dans `decor/souffle.ts` ; `alleger()` en enlève une partie si l'appareil ralentit.
- Les jeux en 3D (grand saut, fusée, ballons, salade) : `matiereGrain` (`scene3d/textures.ts`) donne le grain, le bord de lumière et le vent (`souple`) ; `scene3d/base.ts` a les nuages (`ouater`), les étoiles (`scintiller`, `imageEclat`), les flammes et une boule légère (`bille`, pour tout ce qui est petit) ; `scene3d/vie.ts` a les papillons.
- La classe : ce qui bouge (aquarium, globe, fanions, poussière) est dans `mondes/ecole/vie.ts`.
- Écrans dessinés : volumes, matières et petits mouvements dans `ui/vivant.css`. Seuls `transform` et `opacity` bougent.
- Vêtements qui pendent (`appartement/famille/etoffes.ts`) : une jupe, une cape ou une queue marquée `souple(…)` suit les jambes. Les cheveux longs passent derrière les épaules, et s'aplatissent sous un chapeau (`Contraintes` dans `cheveux.ts`). Les bras contournent la tête et le buste (`pantin.ts`).
- `finition.ts` (`Finition`), pour l'appartement, les mondes, le vélo et tous les jeux 3D : contours lissés, ombre dans les creux, rayons du soleil (`soleil` ou `astre`), halo, flou de mouvement, couleurs (`style`, un réglage par moment). `net` et `netForme` : ce qui ne devient jamais flou (l'enfant, le chemin, la route et ses obstacles). `glisse` : quand c'est le décor qui avance et pas la caméra.
- `miroir.ts` : vrai reflet du décor dans l'eau et les sols lisses. Dans un monde, `reflet()` dit où ; dans un jeu, `Reflet.miroiter(matière)`. Ce qui n'a pas à s'y voir (sol, herbe, bulles) : `Eclairage.cacherDuReflet` ou `layers.set(SANS_REFLET)`.
- `grain.ts` : six pages (bois, tissu, plâtre, feuille, pierre, poil), chacune avec hauteur, pentes et usure : le relief et la rugosité en viennent. Matières `toile` et `petale` : le soleil passe au travers. `ambiance.ts` : le ciel calculé, qui se reflète et éclaire. `douceur.ts` : les ombres des jeux, nettes au pied et floues plus loin.
- `mondes/decor/airs.ts` : pollen, feuilles qui tombent, lucioles la nuit ; rien dans une pièce.
- Une image transparente posée au sol a toujours `depthWrite: false`, sinon son contour carré se dessine dans l'ombre des creux.
- Rien ne se fige : `rendu/preparation.ts` demande tous les programmes et envoie toutes les textures à l'ouverture, avant la première image (`toutPreparer`, puis `enPlace`). Un objet qui n'apparaît qu'en cours de jeu (monstre, explosion, panneau, paysage suivant) doit être montré dans `echantillons()` ; sa matière d'exemple n'est jamais libérée avant la fin, sinon le programme se recalcule en pleine partie. Une matière qui devient transparente garde `transparent` dès le départ (`S_EFFACE`).
- L'écran d'attente (`ui/Chargement.tsx`) reste jusqu'à ce que le décor soit dessiné : chaque `Monde3D` s'inscrit dans `ui/ouverture.ts` et en sort à `enPlace`. On ne montre jamais un lieu à moitié prêt.
- Jamais plus de quelques millisecondes de calcul d'un coup pendant la visite : `appartement/famille/reserve.ts` fabrique les personnages à l'avance, par petits morceaux (`prevoirAdulte`, `prevoirEnfant`, `prevoirCopains`, `prevoirObjets`…). Un coin dont l'activité fait apparaître quelqu'un le dit dans `Coin.prevoir`, appelé quand l'enfant approche.
- **Chaleur et batterie** (demande des parents du 29/12/2026) : `rendu/rythme.ts`. Presque toute l'énergie part dans le dessin de la 3D, donc dans (points de l'image) × (images par seconde). 60 images par seconde quand la vue bouge, que l'enfant marche ou touche l'écran ; 30 quand il est immobile ; 20 après deux minutes sans toucher ; jamais plus de 60, même sur un écran à 120. Un nouveau monde en 3D passe par `rythme.passe(t, m.rythme())` et dit quand il est vivant (`enMarche`, `enJeu`). Une image espacée exprès n'est pas comptée par `Cadence`. Les jeux d'action restent à 60. Taille de l'image : au plus 2,6 millions de points (`POINTS_MAX`).
- Fluidité : finesse 1,6 au départ. `rendu/cadence.ts` (`Cadence`) : quand l'image ralentit, essai d'une seconde sans les effets, puis une seule fois avec une finesse plus basse ; si rien ne change (mode économie d'énergie, 30 images par seconde), tout est remis ; sinon les reflets, les creux, les rayons et le flou s'arrêtent d'abord (`simplifier`), puis les ombres mobiles, puis la finesse baisse. Réglages gardés d'un lieu à l'autre, à part pour les lieux (`reglage`) et les jeux (`reglageJeux`). Toujours comparer le temps d'une image avant et après un changement.
- Course : `SceneCourse` est un `Monde3D` ; `goudronner` (relief, flaques, reflets de la route), `vernir` (peinture, chrome, vitres) et `nourrir` (matières du décor, fenêtres allumées) dans `course3d/`. Fusée : `laquer`, soleil et moteur qui éclairent, dans `scene3d/espace.ts`. Le garage prépare ses matières avant de s'afficher et dessine une vignette par image.
- Nom au-dessus d'un personnage pendant une rencontre : `src/ui/Etiquette.tsx`. Seulement un plus pour l'œil : rien ne doit en dépendre, Liam ne lit pas.

## Intérieur des onglets
- Chaque espace est un lieu, le même que sur sa porte du menu : la nuit (Histoires), le circuit (Jeux), la classe (Devoirs), l'atelier (Dessin). Décors dans `src/ui/lieux.css` et `src/ui/decors/` ; ils servent aussi aux exercices et aux parties. Le titre d'un écran est une `.pancarte`.
- Tuiles des jeux (`VignetteJeu.tsx`) : photo prise dans la partie pour les jeux en 3D (`content/vignettes/` : `course.jpg`, et `sauts-<animal>.jpg` / `fusee-<animal>.jpg` / `ballons-<animal>.jpg` / `fruits-<animal>.jpg`), dessin pour les autres. Un animal ajouté dans `avatars.ts` doit avoir ses 4 photos et son nom dans `ANIMAUX`, sinon c'est l'ours.
- Fiches des devoirs (`VignetteExercice.tsx`) : un petit exemple par exercice ; sans exemple, l'icône est affichée.

## Personnages et garde-robe
- L'enfant est toujours représenté par son personnage habillé, jamais par une émoticône : `<Tete profil>` (visage rond), `personnage(profil, scene)` (`dessinsAccueil.ts`), `imagePilote` (course). L'animal du profil (`avatar`) ne sert plus que de héros 3D dans Le grand saut, la fusée et les ballons.
- `src/personnage/tenue.ts` : la garde-robe (rayons, formes, couleurs, tenues de départ). `dessin.ts` : le dessin SVG de chaque forme et déguisement. `scenes.ts` : les scènes du menu et les cadrages. Une forme ajoutée dans `tenue.ts` doit être dessinée dans `dessin.ts` ; un chapeau ne dépasse pas y = 46.
- `RETIRES` (`tenue.ts`) : ce que les parents ont retiré pour un enfant (Chloé : coupes et chapeaux de garçon, robot, fusées ; Liam : jupe, robes, ballerines, princesse, fée, ailes, collier de perles, coupes et couvre-chefs de fille). Toujours lire les rayons avec `rayonsDe(profil)`. Une forme retirée déjà portée revient à celle de départ.
- Le fond de la garde-robe est la chambre des enfants (`profils/Chambre.tsx`), pas le paysage.
- La tenue est dans le profil (`profil.tenue`, synchronisée avec lui) ; toujours la lire avec `tenueDe(profil)`, qui complète ce qui manque.
- Écran de personnalisation : `src/profils/ChoixAvatar.tsx`. Pas de prix ni d'étoiles à dépenser. Certaines formes se gagnent (voir « Ce qui est verrouillé ») : elles s'affichent en gris, avec un cadenas et l'image de ce qu'il faut faire. Aucune consigne parlée.
