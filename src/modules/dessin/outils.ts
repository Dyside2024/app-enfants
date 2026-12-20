export type Outil = 'crayon' | 'magie' | 'pot' | 'gomme' | 'tampon'

export const OUTILS: { id: Outil; icone: string; nom: string }[] = [
  { id: 'crayon', icone: '🖍️', nom: 'Le crayon' },
  { id: 'magie', icone: '🪄', nom: 'Les pinceaux magiques' },
  { id: 'pot', icone: '🪣', nom: 'Le pot de peinture' },
  { id: 'gomme', icone: '🧽', nom: 'La gomme' },
  { id: 'tampon', icone: '⭐', nom: 'Les tampons' },
]

export const COULEURS_DESSIN: { valeur: string; nom: string }[] = [
  { valeur: '#e53935', nom: 'Rouge' },
  { valeur: '#fb8c00', nom: 'Orange' },
  { valeur: '#fdd835', nom: 'Jaune' },
  { valeur: '#7cb342', nom: 'Vert' },
  { valeur: '#1e88e5', nom: 'Bleu' },
  { valeur: '#8e24aa', nom: 'Violet' },
  { valeur: '#ec6ba7', nom: 'Rose' },
  { valeur: '#8d5a3b', nom: 'Marron' },
  { valeur: '#4dd0e1', nom: 'Bleu ciel' },
  { valeur: '#a5d6a7', nom: 'Vert clair' },
  { valeur: '#9e9e9e', nom: 'Gris' },
  { valeur: '#212121', nom: 'Noir' },
]

/** Épaisseurs en pixels de la feuille (qui fait TAILLE_FEUILLE de côté). */
export const EPAISSEURS: { valeur: number; nom: string }[] = [
  { valeur: 10, nom: 'Petit' },
  { valeur: 28, nom: 'Moyen' },
  { valeur: 60, nom: 'Gros' },
]

/**
 * Ce qui se débloque avec les étoiles gagnées aux devoirs.
 * La clé enregistrée pour l'enfant est « dessin:<id> ».
 */
export interface Achat {
  id: string
  nom: string
  icone: string
  /** Prix en étoiles, 0 = gratuit. */
  prix: number
}

export type Pinceau = 'arcenciel' | 'paillettes' | 'neon'

export const PINCEAUX: (Achat & { id: Pinceau })[] = [
  { id: 'arcenciel', nom: 'Le pinceau arc-en-ciel', icone: '🌈', prix: 10 },
  { id: 'paillettes', nom: 'Le pinceau à paillettes', icone: '✨', prix: 15 },
  { id: 'neon', nom: 'Le pinceau néon', icone: '💡', prix: 20 },
]

export interface Tampon {
  emoji: string
  nom: string
}

export const PACKS_TAMPONS: (Achat & { tampons: Tampon[] })[] = [
  {
    id: 'tampons-base', nom: 'Les tampons', icone: '🌸', prix: 0,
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
    id: 'tampons-animaux', nom: 'Les tampons animaux', icone: '🐼', prix: 8,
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
    id: 'tampons-espace', nom: "Les tampons de l'espace", icone: '🚀', prix: 8,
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
    id: 'tampons-fete', nom: 'Les tampons de fête', icone: '🎈', prix: 8,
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
]

/** La feuille de dessin est carrée : elle garde la même forme quand on tourne l'appareil. */
export const TAILLE_FEUILLE = 1280

/** Nombre de retours en arrière possibles (chaque étape garde une copie de la feuille). */
export const ANNULATIONS_MAX = 12
