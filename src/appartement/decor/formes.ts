import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { gonfler, piece, type Place } from '../../modules/jeux/course3d/outils'

/* Les formes simples dont sont faits les meubles. `y` est toujours le DESSOUS de la pièce. */

export type Pieces = BufferGeometry[]

/** Une boîte aux coins doux : largeur, hauteur, profondeur. */
export function boite(l: number, h: number, p: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}, rond = 0.04): BufferGeometry {
  const [L, H, P] = gonfler(couleur, l, h, p)
  const r = Math.min(rond, L / 2.1, H / 2.1, P / 2.1)
  // Un coin minuscule se contente d'un simple biseau.
  return piece(new RoundedBoxGeometry(L, H, P, r < 0.022 ? 1 : 2, r), couleur, { x, y: y + h / 2, z, ...plus })
}
export function tube(haut: number, bas: number, h: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}, cotes = 24): BufferGeometry {
  return piece(new CylinderGeometry(haut, bas, h, cotes), couleur, { x, y: y + h / 2, z, ...plus })
}
export const cone = (r: number, h: number, couleur: string, x = 0, y = 0, z = 0, plus: Place = {}): BufferGeometry =>
  piece(new ConeGeometry(r, h, 20), couleur, { x, y: y + h / 2, z, ...plus })
/** Trois boules plus ou moins fines : une petite bille n'a pas besoin de cinq cents facettes. */
const SPHERES = [new SphereGeometry(1, 10, 7), new SphereGeometry(1, 14, 10), new SphereGeometry(1, 22, 15)]
export const finesse = (t: number | readonly number[], petit: number, moyen: number) => {
  const r = typeof t === 'number' ? t : Math.max(...t)
  return r < petit ? 0 : r < moyen ? 1 : 2
}
/** Une boule, étirée selon `t` ; ici `y` est son milieu. */
export const bille = (couleur: string, x: number, y: number, z: number, t: number | [number, number, number], plus: Place = {}): BufferGeometry =>
  piece(SPHERES[finesse(t, 0.09, 0.2)], couleur, { x, y, z, t, ...plus })
export const anneau = (r: number, e: number, couleur: string, plus: Place = {}, arc = Math.PI * 2): BufferGeometry =>
  piece(new TorusGeometry(r, e, 10, 28, arc), couleur, plus)
