import { boite, tube } from '../decor/formes'
import { guitare } from '../decor/meubles'
import { ACCESSOIRES, type Accessoire } from '../famille/accessoires'
import { GESTES, type Geste } from '../famille/gestes'

/* Les gestes et les objets du concert, ajoutés à ceux de la famille (mêmes règles : voir famille/gestes.ts et accessoires.ts). */

const { sin } = Math

const nouveaux: Record<string, Geste> = {
  // Les deux baguettes, l'une après l'autre.
  tambour: (t, p) => void Object.assign(p, { dx: -1.15 + sin(t * 9) * 0.3, gx: -1.15 - sin(t * 9) * 0.3, dz: 0.18, gz: 0.18, tx: 0.05 + sin(t * 9) * 0.05, tz: sin(t * 4.5) * 0.08 }),
}

const baguette = () => [tube(0.016, 0.022, 0.46, '#e0b878', 0, -0.02, -0.02, { rx: -Math.PI / 2 - 0.5 }, 10)]
const objets: Record<string, Accessoire> = {
  // Pendant que l'enfant joue sur la noire, Papa prend l'autre guitare.
  guitareRouge: { ou: 'torse', forme: () => guitare('#c22f2a').map((g) => g.rotateZ(-Math.PI / 2 + 0.22).translate(-0.08, -0.07, 0.37)) },
  baguetteD: { ou: 'droite', forme: baguette },
  baguetteG: { ou: 'gauche', forme: baguette },
}

Object.assign(GESTES, nouveaux)
Object.assign(ACCESSOIRES, objets)

/** Le banc derrière la batterie : l'enfant qui tape est plus haut que ses tambours. */
export const marche = (x: number, y: number, z: number) => boite(1.2, 0.34, 0.7, '#3b2d52', x, y, z, {}, 0.04)
