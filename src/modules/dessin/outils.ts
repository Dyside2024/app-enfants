export type Outil = 'crayon' | 'pot' | 'gomme' | 'tampon'

export const OUTILS: { id: Outil; icone: string; nom: string }[] = [
  { id: 'crayon', icone: '🖍️', nom: 'Le crayon' },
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

export const TAMPONS: { emoji: string; nom: string }[] = [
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
]

/** La feuille de dessin est carrée : elle garde la même forme quand on tourne l'appareil. */
export const TAILLE_FEUILLE = 1280

/** Nombre de retours en arrière possibles (chaque étape garde une copie de la feuille). */
export const ANNULATIONS_MAX = 12
