import type { BufferGeometry } from 'three'
import { souderMatieres } from '../../rendu/matieres'
import { boitesDe, type Boite } from '../../rendu/volume'
import { MEUBLES, PIECES, type Meuble } from '../plan'
import type { Pieces } from './formes'
import { FORMES } from './meubles'
import { TOUR } from './murs'

/* Pose chaque meuble à sa place. Tous ceux d'une pièce sont soudés en un seul objet : c'est bien plus rapide à afficher. */

export interface Objet {
  corps: BufferGeometry
  /** Ce qui s'allume le soir. */
  lumieres: BufferGeometry | null
  /** La boîte et la couleur de chaque pièce, pour la lumière qui rebondit. */
  boites: Boite[]
  meuble?: Meuble
}

/** Un meuble à sa place dans l'appartement. */
export function poserMeuble(m: Meuble): { pieces: Pieces; lumieres: Pieces } {
  const [x0, z0, x1, z1] = m.zone
  const debout = m.face === 'gauche' || m.face === 'droite'
  const forme = debout ? FORMES[m.forme](z1 - z0, x1 - x0) : FORMES[m.forme](x1 - x0, z1 - z0)
  const poser = (g: BufferGeometry) => g.rotateY(TOUR[m.face]).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
  return { pieces: forme.pieces.map(poser), lumieres: (forme.lumieres ?? []).map(poser) }
}

export function objetDe(liste: Meuble[], meuble?: Meuble): Objet {
  const poses = liste.map(poserMeuble)
  const lumieres = poses.flatMap((p) => p.lumieres)
  const pieces = poses.flatMap((p) => p.pieces)
  return { corps: souderMatieres(pieces), lumieres: lumieres.length ? souderMatieres(lumieres) : null, boites: boitesDe(pieces), meuble }
}

let gardes: { pieces: Objet[]; hauts: Objet[] } | null = null
/** `pieces` : un objet par pièce ; `hauts` : les grands meubles, à part, car ils deviennent transparents. */
export function mobilier() {
  gardes ??= {
    pieces: PIECES.map((p) => MEUBLES.filter((m) => m.piece === p.id && !m.cache)).filter((liste) => liste.length).map((liste) => objetDe(liste)),
    hauts: MEUBLES.filter((m) => m.cache).map((m) => objetDe([m], m)),
  }
  return gardes
}
