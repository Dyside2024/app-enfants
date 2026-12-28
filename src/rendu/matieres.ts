import { BufferAttribute, Color, type BufferGeometry } from 'three'
import { souder } from '../modules/jeux/course3d/outils'
import { PAGES } from './grain'

/*
 * De quoi sont faits les objets. Le dessin d'un meuble ne donne que des formes et des couleurs : ici, chaque pièce
 * reçoit sa matière (bois, tissu, métal…) d'après sa couleur, juste avant d'être soudée aux autres.
 * Tout reste donc un seul objet à afficher. Une couleur inconnue devient un plastique doux, toujours correct.
 */


interface Matiere {
  /** 0 = miroir, 1 = tout à fait mat. */
  mat: number
  metal?: number
  grain?: keyof typeof PAGES
  /** Contraste du grain, de 0 à 0,9. */
  force?: number
  /** Répétitions du grain par unité. */
  echelle?: number
  /** La lumière passe au travers : toile, rideau, abat-jour, pétale. */
  voile?: boolean
  /** La peau : la lumière y entre un peu et ressort plus chaude. */
  peau?: boolean
}
/** La page du grain et ce que la lumière fait dans la matière, rangés dans un seul nombre (relu dans eclairage.ts). */
export const codePage = (m: Matiere) => (m.peau ? 6 : PAGES[m.grain ?? 'bois']) * 16 + (m.voile ? 128 : 0)

export const MATIERES = {
  bois: { mat: 0.5, grain: 'bois', force: 0.42, echelle: 0.55 },
  boisPeint: { mat: 0.52, grain: 'bois', force: 0.12, echelle: 0.6 },
  ecorce: { mat: 0.9, grain: 'bois', force: 0.8, echelle: 0.9 },
  tissu: { mat: 0.92, grain: 'tissu', force: 0.4, echelle: 0.75 },
  tapis: { mat: 1, grain: 'tissu', force: 0.6, echelle: 0.5 },
  paille: { mat: 0.95, grain: 'bois', force: 0.8, echelle: 1.1 },
  mur: { mat: 0.9, grain: 'platre', force: 0.05, echelle: 0.5 },
  pierre: { mat: 0.82, grain: 'pierre', force: 0.17, echelle: 0.5 },
  brique: { mat: 0.88, grain: 'pierre', force: 0.28, echelle: 0.6 },
  sable: { mat: 1, grain: 'platre', force: 0.2, echelle: 0.7 },
  feuille: { mat: 0.62, grain: 'feuille', force: 0.62, echelle: 0.42 },
  metal: { mat: 0.27, metal: 0.85 },
  fonte: { mat: 0.42, metal: 0.25, grain: 'platre', force: 0.12, echelle: 0.8 },
  or: { mat: 0.26, metal: 0.8 },
  miroir: { mat: 0.06, metal: 0.95 },
  laque: { mat: 0.28 },
  plastique: { mat: 0.44 },
  ecran: { mat: 0.14 },
  peau: { mat: 0.54, peau: true },
  oeil: { mat: 0.1 },
  cheveux: { mat: 0.5, grain: 'poil', force: 0.26, echelle: 2.2 },
  pelage: { mat: 0.7, grain: 'poil', force: 0.14, echelle: 2.4 },
  /** Une toile tendue ou un rideau : elle s'allume quand le soleil est derrière. */
  toile: { mat: 0.9, grain: 'tissu', force: 0.3, echelle: 0.9, voile: true },
  petale: { mat: 0.6, voile: true },
  habit: { mat: 0.88, grain: 'tissu', force: 0.16, echelle: 1.5 },
  cuir: { mat: 0.4, grain: 'platre', force: 0.12, echelle: 1.4 },
} satisfies Record<string, Matiere>
export type NomMatiere = keyof typeof MATIERES

/** Les couleurs dont on connaît la matière. Les autres sont devinées, voir `deviner`. */
const CONNUES: Record<string, NomMatiere> = {}
const noter = (nom: NomMatiere, couleurs: string) => couleurs.split(' ').forEach((c) => (CONNUES[c] = nom))
noter('bois', 'd9b483 a8764a cfa877 e3c293 c08d5b b98f63 b98352 cb9866 c9a877 e7d3b3 c98d52 d59c62 8a5a36 a9744a b9824f c48d58 c99a63 e0b878 5a3a26 d9bb94 b98f66')
noter('mur', 'f7f3ec d8cab5 cbb9a2')
noter('boisPeint', 'f7f4ee dcd6cb ffffff f7f5f1 eeebe6 efe3cd ead9bd b8433a 8f322c 9d3730 7f9f94 8fb0a4 2f6b4a 3f8a5f 2f6b5a')
noter('metal', 'c3c8d0 e4e8ed 7e858f e2e6ec 9aa0a9 dfe6ef 8d95a8 9aa1b0 c3c8d4 b5bcc8')
noter('or', 'e8c766 e8b93f c9a24a d9c48a f0b429')
noter('miroir', 'c4dbe6')
noter('laque', 'e3f1f6')
noter('ecran', '23232b 1d1b22 2c2e37 3a3c45 15161b 51555f 5d626d')
noter('fonte', '33443d 4b4f58')
noter('tissu', '4b4f59 434752 5a5f6b f2b85c 7fb7a4 b3b6bd ef8fb4 4aa0b5 f4c56a fff2c9 c96f55 fdf3e4 fffaf0 c9b8f2 efe3cd e6d7bd e9b44c b79bdc')
noter('tapis', 'e9ddc8 f5ecdc c9b08a fbf3e2 a8835a c49a6b')
noter('paille', 'd9bd8f b8945c e6c25f b5823c f4dc8c cda344 ecd07a dcb95e f6e29c d9b85a b98a56 cfa06a c4945e d8ab76 dcb283')
noter('pierre', 'a9abad 96989b e6dcc4 f2ead6 d9cdb4 cbbd9f e9dcc2 d8cbb2 e2d6be efe3cb 9aa5b1')
noter('brique', 'c9714f b9654a d98d64')
noter('ecorce', '9a8468 c2b08f 7f6c54 7a5a3e')
noter('sable', 'f2d79a ecd08e 7a5d43')
noter('plastique', '5fae6f 6fc07f fffdf8 e9d7bb c39a6b efe2cd 3a8ee6 e8483f ffc531 ffd23f d8402f')
noter('boisPeint', '3f9a5a 3f9a4a 7fb56a 4f8a44 4f9d4a 2f6b3a 1f4a3c 2a5c4b 4b7a6a 33584c 2fb35f bfe3cb 4fae74 9ad4c4 d9efd6 8fc49a 4f9d6a 7fbf8a')
noter('plastique', '8fd06a 8fd6a8 2fb37c 5fae4e')
noter('mur', 'e7d3b0 f4e6cf fbf3dc fbe6cb f3faf4 efe3d0')
noter('laque', 'e0503f f07a62 7c8a99 8794a3 6f7c8b')

const h = { h: 0, s: 0, l: 0 }
/** Un vert de plante devient du feuillage, un brun clair du bois ; le reste est un plastique doux. */
function deviner(c: Color): NomMatiere {
  c.getHSL(h)
  if (h.h > 0.22 && h.h < 0.42 && h.s > 0.18 && h.l < 0.62) return 'feuille'
  if (h.h > 0.055 && h.h < 0.115 && h.s > 0.2 && h.s < 0.62 && h.l > 0.2 && h.l < 0.72) return 'bois'
  return 'plastique'
}

const couleur = new Color()
let rang = 0

/** Donne sa matière à une pièce : `nom`, ou d'après sa couleur. Chaque triangle reçoit aussi le sens de son grain. */
export function habiller(g: BufferGeometry, nom?: NomMatiere): BufferGeometry {
  const pos = g.getAttribute('position')
  const n = pos.count
  const nor = g.getAttribute('normal')
  const teintes = g.getAttribute('color')
  g.computeBoundingBox()
  const b = g.boundingBox!
  const taille = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]
  const matiere = new Uint8Array(n * 4)
  const fil = new Float32Array(n * 2)
  const [du, dv] = [((rang * 0.618) % 1) * 3, ((rang * 0.414) % 1) * 3] // deux planches voisines n'ont pas les mêmes veines
  rang++
  let derniere = -1
  let m: Matiere = MATIERES.plastique
  const p = [0, 0, 0]
  for (let i = 0; i < n; i += 3) {
    if (teintes && !nom) {
      const cle = teintes.getX(i) * 7 + teintes.getY(i) * 131 + teintes.getZ(i) * 1777
      if (cle !== derniere) {
        derniere = cle
        couleur.setRGB(teintes.getX(i), teintes.getY(i), teintes.getZ(i))
        m = MATIERES[CONNUES[couleur.getHexString()] ?? deviner(couleur)]
      }
    } else if (nom) m = MATIERES[nom]
    // Le grain est posé à plat, vu du côté où regarde le triangle, dans le sens de la longueur.
    const x = Math.abs(nor.getX(i) + nor.getX(i + 1) + nor.getX(i + 2))
    const y = Math.abs(nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2))
    const z = Math.abs(nor.getZ(i) + nor.getZ(i + 1) + nor.getZ(i + 2))
    let [a, c] = x > y && x > z ? [2, 1] : y > z ? [0, 2] : [0, 1]
    if (taille[c] > taille[a]) [a, c] = [c, a]
    const e = m.echelle ?? 1
    for (let k = i; k < i + 3; k++) {
      p[0] = pos.getX(k)
      p[1] = pos.getY(k)
      p[2] = pos.getZ(k)
      fil[k * 2] = p[a] * e + du
      fil[k * 2 + 1] = p[c] * e + dv
      matiere[k * 4] = m.mat * 255
      matiere[k * 4 + 1] = (m.metal ?? 0) * 255
      matiere[k * 4 + 2] = codePage(m)
      matiere[k * 4 + 3] = m.grain ? (m.force ?? 0.3) * 255 : 0
    }
  }
  g.setAttribute('matiere', new BufferAttribute(matiere, 4, true))
  g.setAttribute('fil', new BufferAttribute(fil, 2))
  return g
}

/** Soude des pièces en leur donnant leur matière. */
export const souderMatieres = (pieces: BufferGeometry[], nom?: NomMatiere): BufferGeometry => souder(pieces.map((g) => (g.getAttribute('matiere') ? g : habiller(g, nom))))
