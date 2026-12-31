/* Le nom et les couleurs des colliers, sans la 3D : l'accueil et les petites cartes s'en servent aussi. La forme est dans colliers.ts. */
export interface Couleurs {
  nom: string
  couleurs: string[]
  /** Des perles au lieu d'une bande de cuir. */
  perles?: number
}
const uni = (nom: string, c: string): Couleurs => ({ nom, couleurs: [c] })
export const COLLIERS: Record<string, Couleurs> = {
  rouge: uni('Le collier rouge', '#e0342f'),
  bleu: uni('Le collier bleu', '#2f7fe0'),
  vert: uni('Le collier vert', '#27a567'),
  jaune: uni('Le collier jaune', '#f5b81f'),
  rose: uni('Le collier rose', '#e85d9e'),
  violet: uni('Le collier violet', '#7d58d8'),
  grelot: uni('Le grelot', '#d8304a'),
  foulard: uni('Le foulard', '#e0342f'),
  coeur: uni('Le cœur', '#ffffff'),
  perles: { nom: 'Les perles arc-en-ciel', couleurs: ['#e8483f', '#f5953a', '#ffd23f', '#3fb96a', '#3a8ee6', '#8e6cef'], perles: 24 },
  fleurs: uni('Le collier de fleurs', '#5fb35a'),
  noeud: uni('Le nœud papillon', '#24365a'),
  etoiles: uni('Les étoiles', '#1f2f6e'),
  royal: { nom: 'Le collier royal', couleurs: ['#ffc531', '#fff0b8'], perles: 26 },
}
