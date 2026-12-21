export type Outil = 'crayon' | 'magie' | 'pot' | 'gomme' | 'tampon'

export const OUTILS: { id: Outil; icone: string; nom: string }[] = [
  { id: 'crayon', icone: '🖍️', nom: 'Le crayon' },
  { id: 'magie', icone: '🪄', nom: 'Les pinceaux magiques' },
  { id: 'pot', icone: '🪣', nom: 'Le pot de peinture' },
  { id: 'gomme', icone: '🧽', nom: 'La gomme' },
  { id: 'tampon', icone: '⭐', nom: 'Les tampons' },
]

/**
 * Les couleurs du bas, rangées par paires (une au-dessus de l'autre dans la bande qui défile) :
 * la couleur vive puis sa variante claire ou foncée.
 */
export const COULEURS_DESSIN: { valeur: string; nom: string }[] = [
  { valeur: '#e53935', nom: 'Rouge' },
  { valeur: '#b71c1c', nom: 'Rouge foncé' },
  { valeur: '#ff7043', nom: 'Corail' },
  { valeur: '#ffab91', nom: 'Pêche' },
  { valeur: '#fb8c00', nom: 'Orange' },
  { valeur: '#ffcc80', nom: 'Orange clair' },
  { valeur: '#fdd835', nom: 'Jaune' },
  { valeur: '#fff59d', nom: 'Jaune pâle' },
  { valeur: '#ffc107', nom: 'Doré' },
  { valeur: '#c6a700', nom: 'Moutarde' },
  { valeur: '#c0ca33', nom: 'Vert citron' },
  { valeur: '#e6ee9c', nom: 'Vert anis' },
  { valeur: '#7cb342', nom: 'Vert' },
  { valeur: '#a5d6a7', nom: 'Vert clair' },
  { valeur: '#2e7d32', nom: 'Vert sapin' },
  { valeur: '#1b5e20', nom: 'Vert foncé' },
  { valeur: '#26a69a', nom: 'Turquoise' },
  { valeur: '#80cbc4', nom: 'Vert d’eau' },
  { valeur: '#4dd0e1', nom: 'Bleu ciel' },
  { valeur: '#b3e5fc', nom: 'Bleu pâle' },
  { valeur: '#1e88e5', nom: 'Bleu' },
  { valeur: '#90caf9', nom: 'Bleu clair' },
  { valeur: '#283593', nom: 'Bleu marine' },
  { valeur: '#0d1b4c', nom: 'Bleu nuit' },
  { valeur: '#8e24aa', nom: 'Violet' },
  { valeur: '#ce93d8', nom: 'Mauve' },
  { valeur: '#5e35b1', nom: 'Indigo' },
  { valeur: '#b39ddb', nom: 'Lavande' },
  { valeur: '#ec6ba7', nom: 'Rose' },
  { valeur: '#f8bbd0', nom: 'Rose pâle' },
  { valeur: '#d81b60', nom: 'Framboise' },
  { valeur: '#ff4081', nom: 'Rose bonbon' },
  { valeur: '#8d5a3b', nom: 'Marron' },
  { valeur: '#d7a77b', nom: 'Beige' },
  { valeur: '#5d3a1a', nom: 'Chocolat' },
  { valeur: '#f3d2b3', nom: 'Couleur peau claire' },
  { valeur: '#c68642', nom: 'Couleur peau' },
  { valeur: '#8d5524', nom: 'Couleur peau foncée' },
  { valeur: '#ffffff', nom: 'Blanc' },
  { valeur: '#e0e0e0', nom: 'Gris clair' },
  { valeur: '#9e9e9e', nom: 'Gris' },
  { valeur: '#616161', nom: 'Gris foncé' },
  { valeur: '#212121', nom: 'Noir' },
]

/** Épaisseurs en pixels de la feuille (qui fait TAILLE_FEUILLE de côté). */
export const EPAISSEURS: { valeur: number; nom: string }[] = [
  { valeur: 10, nom: 'Petit' },
  { valeur: 28, nom: 'Moyen' },
  { valeur: 60, nom: 'Gros' },
]

/** Un pinceau magique ou une boîte de tampons, choisi dans la petite rangée au-dessus des couleurs. */
export interface Choix {
  id: string
  nom: string
  icone: string
}

export type Pinceau =
  | 'arcenciel'
  | 'paillettes'
  | 'neon'
  | 'bombe'
  | 'bulles'
  | 'coeurs'
  | 'pois'
  | 'confettis'
  | 'miroir'

export const PINCEAUX: (Choix & { id: Pinceau })[] = [
  { id: 'arcenciel', nom: 'Le pinceau arc-en-ciel', icone: '🌈' },
  { id: 'paillettes', nom: 'Le pinceau à paillettes', icone: '✨' },
  { id: 'neon', nom: 'Le pinceau néon', icone: '💡' },
  { id: 'bombe', nom: 'La bombe de peinture', icone: '💨' },
  { id: 'bulles', nom: 'Le pinceau à bulles', icone: '🫧' },
  { id: 'coeurs', nom: 'Le pinceau à cœurs', icone: '💖' },
  { id: 'pois', nom: 'Le pinceau à pois', icone: '🔴' },
  { id: 'confettis', nom: 'Le pinceau à confettis', icone: '🎊' },
  { id: 'miroir', nom: 'Le pinceau miroir', icone: '🦋' },
]

export interface Tampon {
  emoji: string
  nom: string
}

export const PACKS_TAMPONS: (Choix & { tampons: Tampon[] })[] = [
  {
    id: 'tampons-base', nom: 'Les tampons', icone: '🌸',
    tampons: [
      { emoji: '⭐', nom: 'Étoile' },
      { emoji: '❤️', nom: 'Cœur' },
      { emoji: '🌸', nom: 'Fleur' },
      { emoji: '🦋', nom: 'Papillon' },
      { emoji: '🐞', nom: 'Coccinelle' },
      { emoji: '🌈', nom: 'Arc-en-ciel' },
      { emoji: '☁️', nom: 'Nuage' },
      { emoji: '🐱', nom: 'Chat' },
      { emoji: '🐶', nom: 'Chien' },
      { emoji: '🍓', nom: 'Fraise' },
      { emoji: '🚗', nom: 'Voiture' },
      { emoji: '✨', nom: 'Paillettes' },
    ],
  },
  {
    id: 'tampons-animaux', nom: 'Les tampons animaux', icone: '🐼',
    tampons: [
      { emoji: '🐼', nom: 'Panda' },
      { emoji: '🦊', nom: 'Renard' },
      { emoji: '🐸', nom: 'Grenouille' },
      { emoji: '🐧', nom: 'Pingouin' },
      { emoji: '🦄', nom: 'Licorne' },
      { emoji: '🐢', nom: 'Tortue' },
      { emoji: '🐙', nom: 'Pieuvre' },
      { emoji: '🦒', nom: 'Girafe' },
      { emoji: '🐘', nom: 'Éléphant' },
      { emoji: '🦁', nom: 'Lion' },
      { emoji: '🐰', nom: 'Lapin' },
      { emoji: '🦉', nom: 'Hibou' },
    ],
  },
  {
    id: 'tampons-espace', nom: "Les tampons de l'espace", icone: '🚀',
    tampons: [
      { emoji: '🚀', nom: 'Fusée' },
      { emoji: '🪐', nom: 'Planète' },
      { emoji: '🌙', nom: 'Lune' },
      { emoji: '☄️', nom: 'Comète' },
      { emoji: '👽', nom: 'Extraterrestre' },
      { emoji: '🛸', nom: 'Soucoupe volante' },
      { emoji: '🌟', nom: 'Étoile brillante' },
      { emoji: '🌍', nom: 'La Terre' },
      { emoji: '☀️', nom: 'Soleil' },
      { emoji: '👩‍🚀', nom: 'Astronaute' },
      { emoji: '🔭', nom: 'Télescope' },
      { emoji: '🌠', nom: 'Étoile filante' },
    ],
  },
  {
    id: 'tampons-fete', nom: 'Les tampons de fête', icone: '🎈',
    tampons: [
      { emoji: '🎈', nom: 'Ballon' },
      { emoji: '🎁', nom: 'Cadeau' },
      { emoji: '🎂', nom: 'Gâteau' },
      { emoji: '🎉', nom: 'Fête' },
      { emoji: '🍭', nom: 'Sucette' },
      { emoji: '🧁', nom: 'Petit gâteau' },
      { emoji: '👑', nom: 'Couronne' },
      { emoji: '💎', nom: 'Diamant' },
      { emoji: '🍦', nom: 'Glace' },
      { emoji: '🎀', nom: 'Nœud' },
      { emoji: '🪅', nom: 'Piñata' },
      { emoji: '🍬', nom: 'Bonbon' },
    ],
  },
  {
    id: 'tampons-mer', nom: 'Les tampons de la mer', icone: '🐠',
    tampons: [
      { emoji: '🐠', nom: 'Poisson' },
      { emoji: '🐳', nom: 'Baleine' },
      { emoji: '🐬', nom: 'Dauphin' },
      { emoji: '🦀', nom: 'Crabe' },
      { emoji: '🐚', nom: 'Coquillage' },
      { emoji: '🦈', nom: 'Requin' },
      { emoji: '🐡', nom: 'Poisson-globe' },
      { emoji: '🦭', nom: 'Phoque' },
      { emoji: '🪼', nom: 'Méduse' },
      { emoji: '🐙', nom: 'Pieuvre' },
      { emoji: '⛵', nom: 'Bateau' },
      { emoji: '🏝️', nom: 'Île' },
    ],
  },
  {
    id: 'tampons-nature', nom: 'Les tampons de la nature', icone: '🌳',
    tampons: [
      { emoji: '🌳', nom: 'Arbre' },
      { emoji: '🌲', nom: 'Sapin' },
      { emoji: '🌷', nom: 'Tulipe' },
      { emoji: '🌻', nom: 'Tournesol' },
      { emoji: '🍄', nom: 'Champignon' },
      { emoji: '🍁', nom: 'Feuille' },
      { emoji: '🌵', nom: 'Cactus' },
      { emoji: '🐌', nom: 'Escargot' },
      { emoji: '🐝', nom: 'Abeille' },
      { emoji: '🐿️', nom: 'Écureuil' },
      { emoji: '❄️', nom: 'Flocon' },
      { emoji: '⛄', nom: 'Bonhomme de neige' },
    ],
  },
  {
    id: 'tampons-miam', nom: 'Les tampons miam', icone: '🍕',
    tampons: [
      { emoji: '🍕', nom: 'Pizza' },
      { emoji: '🍔', nom: 'Hamburger' },
      { emoji: '🍟', nom: 'Frites' },
      { emoji: '🍩', nom: 'Beignet' },
      { emoji: '🍪', nom: 'Cookie' },
      { emoji: '🍉', nom: 'Pastèque' },
      { emoji: '🍌', nom: 'Banane' },
      { emoji: '🍒', nom: 'Cerises' },
      { emoji: '🥕', nom: 'Carotte' },
      { emoji: '🧀', nom: 'Fromage' },
      { emoji: '🥐', nom: 'Croissant' },
      { emoji: '🍫', nom: 'Chocolat' },
    ],
  },
  {
    id: 'tampons-vehicules', nom: 'Les tampons véhicules', icone: '🚒',
    tampons: [
      { emoji: '🚒', nom: 'Camion de pompiers' },
      { emoji: '🚓', nom: 'Voiture de police' },
      { emoji: '🚑', nom: 'Ambulance' },
      { emoji: '🚜', nom: 'Tracteur' },
      { emoji: '🚂', nom: 'Train' },
      { emoji: '✈️', nom: 'Avion' },
      { emoji: '🚁', nom: 'Hélicoptère' },
      { emoji: '🚲', nom: 'Vélo' },
      { emoji: '🛴', nom: 'Trottinette' },
      { emoji: '🚌', nom: 'Bus' },
      { emoji: '🏎️', nom: 'Voiture de course' },
      { emoji: '🚧', nom: 'Travaux' },
    ],
  },
]

/** La feuille de dessin est carrée : elle garde la même forme quand on tourne l'appareil. */
export const TAILLE_FEUILLE = 1280

/** Nombre de retours en arrière possibles (chaque étape garde une copie de la feuille). */
export const ANNULATIONS_MAX = 12
