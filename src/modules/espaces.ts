export type EspaceId = 'histoires' | 'jeux' | 'devoirs' | 'dessin'

export interface Espace {
  id: EspaceId
  nom: string
  icone: string
  couleur: string
}

/** Les 4 grandes tuiles du menu de chaque enfant. */
export const ESPACES: Espace[] = [
  { id: 'histoires', nom: 'Histoires', icone: '📖', couleur: '#8e6cef' },
  { id: 'jeux', nom: 'Jeux', icone: '🎮', couleur: '#2fb380' },
  { id: 'devoirs', nom: 'Devoirs', icone: '✏️', couleur: '#3a8ee6' },
  { id: 'dessin', nom: 'Dessin', icone: '🎨', couleur: '#f0803c' },
]
