/* Les voitures du garage (jeu de course) et leurs couleurs. Elles sont construites en 3D dans course3d/voitures3d.ts. */

export type TypeVoiture = 'course' | 'formule' | 'jeep' | 'coccinelle' | 'camion' | 'bus'

export interface ModeleVoiture {
  id: TypeVoiture
  nom: string
  /** Ce que la voix dit quand on la choisit. */
  dit: string
}

export const MODELES: ModeleVoiture[] = [
  { id: 'course', nom: 'Voiture de course', dit: 'La voiture de course !' },
  { id: 'formule', nom: 'Formule 1', dit: 'La formule un !' },
  { id: 'jeep', nom: 'Le 4x4', dit: 'Le quatre-quatre !' },
  { id: 'coccinelle', nom: 'La petite ronde', dit: 'La petite voiture ronde !' },
  { id: 'camion', nom: 'Camion de pompiers', dit: 'Le camion de pompiers !' },
  { id: 'bus', nom: 'Le bus', dit: 'Le bus !' },
]

export const COULEURS_VOITURE = [
  '#e74c3c', // rouge
  '#f39c12', // orange
  '#f5c518', // jaune
  '#2fb380', // vert
  '#3a8ee6', // bleu
  '#8e6cef', // violet
  '#f06aa8', // rose
  '#2d2a3e', // noir
  '#f4f4f4', // blanc
  '#a7b1bd', // gris
]
