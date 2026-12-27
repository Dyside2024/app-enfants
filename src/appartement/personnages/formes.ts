import { CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { finesse } from '../decor/formes'
import { piece, type Place } from '../../modules/jeux/course3d/outils'

/* Les petites formes rondes dont sont faits les personnages, leurs cheveux et leurs habits. */

export type Pieces = BufferGeometry[]
type Trois = [number, number, number]

/** Des boules plus ou moins fines, selon leur taille : la tête est très lisse, une boucle de cheveux en demande moins. */
const BOULES = [new SphereGeometry(1, 10, 7), new SphereGeometry(1, 16, 11), new SphereGeometry(1, 36, 26)]
/** Une boule étirée selon `t`. */
export const boule = (c: string, x: number, y: number, z: number, t: number | Trois, plus: Place = {}): BufferGeometry => piece(BOULES[finesse(t, 0.07, 0.28)], c, { x, y, z, t, ...plus })
/** Une petite boule (boucle, perle, pois) : moins de détails, car il y en a beaucoup. */
export const perle = (c: string, x: number, y: number, z: number, t: number | Trois, plus: Place = {}): BufferGeometry => piece(BOULES[finesse(t, 0.12, 9)], c, { x, y, z, t, ...plus })
export const capsule = (c: string, r: number, h: number, p: Place): BufferGeometry => piece(new CapsuleGeometry(r, h, 6, 16), c, p)
export const cone = (c: string, r: number, h: number, p: Place): BufferGeometry => piece(new ConeGeometry(r, h, 22), c, p)
export const rouleau = (c: string, haut: number, bas: number, h: number, p: Place, ouvert = false): BufferGeometry => piece(new CylinderGeometry(haut, bas, h, 32, 1, ouvert), c, p)
export const anneau = (c: string, r: number, e: number, p: Place, arc = Math.PI * 2, cotes = 36): BufferGeometry => piece(new TorusGeometry(r, e, 10, cotes, arc), c, p)

/** Un tissu qui tombe, ouvert en bas et assez découpé pour se plier (voir famille/etoffes.ts). */
export const pan = (c: string, haut: number, bas: number, h: number, p: Place): BufferGeometry => piece(new CylinderGeometry(haut, bas, h, 32, 8, true), c, p)

/** Une calotte qui coiffe la tête : `ouverture` = jusqu'où elle descend (en radians depuis le sommet), `recul` = penchée vers l'arrière. */
export const calotte = (c: string, t: Trois, ouverture: number, recul: number, y = 0, z = 0): BufferGeometry =>
  piece(new SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, ouverture), c, { y, z, rx: -recul, t })

const plats = new Map<string, BufferGeometry>()
/** Une forme découpée, un peu bombée, tournée vers l'avant ; environ 1 de rayon. */
function plat(cle: string, tracer: (s: Shape) => void): BufferGeometry {
  let g = plats.get(cle)
  if (!g) {
    const s = new Shape()
    tracer(s)
    g = new ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 10 })
    plats.set(cle, g)
  }
  return g
}
export const etoile = (c: string, r: number, p: Place): BufferGeometry =>
  piece(plat('etoile', (s) => {
    for (let i = 0; i < 10; i++) {
      const q = i % 2 ? 0.52 : 1
      const a = (Math.PI * i) / 5
      if (i) s.lineTo(q * Math.sin(a), q * Math.cos(a))
      else s.moveTo(0, q)
    }
    s.closePath()
  }), c, { ...p, t: r })
export const coeur = (c: string, r: number, p: Place): BufferGeometry =>
  piece(plat('coeur', (s) => {
    s.moveTo(0, -0.95)
    s.bezierCurveTo(-1.5, 0, -1, 1.1, -0.45, 0.95)
    s.bezierCurveTo(-0.15, 0.88, 0, 0.6, 0, 0.45)
    s.bezierCurveTo(0, 0.6, 0.15, 0.88, 0.45, 0.95)
    s.bezierCurveTo(1, 1.1, 1.5, 0, 0, -0.95)
  }), c, { ...p, t: r })

/** Des pièces faites à gauche (-1) et à droite (+1). */
export const deux = (faire: (cote: 1 | -1) => Pieces): Pieces => [...faire(1), ...faire(-1)]
export const serie = <T,>(n: number, faire: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => faire(i))

/** La surface d'un œuf (rayons `t`) : où poser un bouton, un pois, un œil pour qu'il touche la peau. */
export const surface = ([a, b, c]: Trois, x: number, y: number): number => c * Math.sqrt(Math.max(0.02, 1 - (x / a) ** 2 - (y / b) ** 2))
