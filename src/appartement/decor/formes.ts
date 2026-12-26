import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { piece, type Place } from '../../modules/jeux/course3d/outils'

/* Les formes simples dont sont faits les meubles. `y` est toujours le DESSOUS de la pièce. */

export type Pieces = BufferGeometry[]

/** Une boîte aux coins doux : largeur, hauteur, profondeur. */
export function boite(l: number, h: number, p: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}, rond = 0.04): BufferGeometry {
  const r = Math.min(rond, l / 2.1, h / 2.1, p / 2.1)
  return piece(new RoundedBoxGeometry(l, h, p, 2, r), couleur, { x, y: y + h / 2, z, ...plus })
}
export function tube(haut: number, bas: number, h: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}, cotes = 24): BufferGeometry {
  return piece(new CylinderGeometry(haut, bas, h, cotes), couleur, { x, y: y + h / 2, z, ...plus })
}
export const cone = (r: number, h: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}): BufferGeometry =>
  piece(new ConeGeometry(r, h, 20), couleur, { x, y: y + h / 2, z, ...plus })
const sphere = new SphereGeometry(1, 20, 14)
/** Une boule, étirée selon `t` ; ici `y` est son milieu. */
export const bille = (couleur: string, x: number, y: number, z: number, t: number | [number, number, number], plus: Place = {}): BufferGeometry =>
  piece(sphere, couleur, { x, y, z, t, ...plus })
export const anneau = (r: number, e: number, couleur: string, plus: Place = {}, arc = Math.PI * 2): BufferGeometry =>
  piece(new TorusGeometry(r, e, 10, 28, arc), couleur, plus)
