# App enfants (Chloé et Liam)

Web app installable (PWA) pour iPad, iPhone et navigateur. Le propriétaire du projet débute en développement : expliquer en français simple.

## Règles
- Les modules (`src/modules/*`) n'accèdent aux données qu'à travers `src/stockage/`.
- Rien n'est codé en dur pour un enfant : tout passe par le profil actif (`niveau` : `maternelle` ou `cp`).
- Liam ne lit pas encore : toute action doit être possible avec une icône et une consigne lue (`src/ui/parler.ts`).
- Le contenu (histoires, fiches, coloriages) vit dans `content/`, séparé du code.
- Interface pensée d'abord pour l'iPad, cibles tactiles larges (60 px minimum).

## Commandes
- `npm run dev` : lancer en local
- `npm run build` : construire (publié sur GitHub Pages sous `/app-enfants/`)

## Voix enregistrées
- Les textes connus d'avance (mots des histoires, devoirs, consignes) sont lus avec des MP3 de `content/voix/` (voix libre Kyutai Pocket TTS « french_24l »), via `src/ui/voixEnregistrees.ts`. Sans MP3, la voix de l'appareil prend le relais.
- Après tout ajout ou changement de texte (nouvelle histoire, nouvelle consigne), lancer `scripts/voix/generer.py` (mode d'emploi en tête du fichier) : il fabrique seulement les MP3 qui manquent. Phrases à ajouter à la main : `scripts/voix/liste-extras.txt`.
