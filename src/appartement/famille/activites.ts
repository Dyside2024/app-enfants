import type { LieuId } from './lieux'
import type { ImageId } from './images'

/*
 * Ce que chacun fait de ses journées : le modèle d'une activité. Les listes sont dans le fichier de chaque
 * personnage (papa.ts, maman.ts, alma.ts, fratrie.ts) : pour en ajouter une, il suffit d'y ajouter une ligne.
 */

export interface Activite {
  id: string
  /** Les endroits possibles. Aucun : il se promène. */
  lieux: readonly LieuId[]
  /** Le nom d'un geste (gestes.ts, ou chat.ts pour Alma). */
  geste: string
  objets?: readonly string[]
  /** L'image qui la raconte, dans les bulles. */
  image: ImageId
  /** Envie de la faire à cette heure (0 = jamais). 1 par défaut. */
  envie?: (heure: number) => number
  /** Durée en secondes ; sinon entre une et trois minutes. */
  duree?: [number, number]
  /** Il dort : on ne le dérange pas. */
  dort?: boolean
  /** Il se déplace : au hasard, derrière l'enfant, ou après une balle. */
  bouge?: 'promenade' | 'suivre' | 'balle'
  /** Ce qui s'échappe de lui de temps en temps. */
  signe?: 'note' | 'zzz' | 'coeur'
  /** Le geste de l'enfant quand il aide, debout à côté. Sans cela, on ne propose pas d'aider. */
  aide?: { geste: string; objets?: readonly string[] }
}

export const entre = (de: number, a: number, force = 1) => (h: number) => (h >= de && h < a ? force : 0)
export const sauf = (de: number, a: number, force = 1) => (h: number) => (h >= de && h < a ? 0 : force)

/** Les grands moments de la journée : quand on en change, tout le monde change d'activité. */
export function periode(h: number): 'nuit' | 'matin' | 'midi' | 'jour' | 'diner' | 'histoire' | 'veillee' {
  if (h < 6.75 || h >= 22.75) return 'nuit'
  if (h < 8.75) return 'matin'
  if (h >= 12.25 && h < 13.25) return 'midi'
  if (h >= 18.75 && h < 19.75) return 'diner'
  if (h >= 20.25 && h < 21) return 'histoire'
  if (h >= 21) return 'veillee'
  return 'jour'
}
/** Très envie pendant un moment de la journée, jamais en dehors. */
export const pendant = (...p: ReturnType<typeof periode>[]) => (h: number) => (p.includes(periode(h)) ? 60 : 0)
/** Une activité de la journée : pas la nuit, pas pendant les repas ni l'histoire du soir. */
export const enJournee = (force = 1) => (h: number) => (periode(h) === 'jour' ? force : 0)
