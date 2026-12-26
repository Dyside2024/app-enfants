import { Color, MathUtils, SphereGeometry, type BufferGeometry } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'
import { fonce, luminosite, melange } from '../../personnage/dessin'
import { habiller, type NomMatiere } from '../../rendu/matieres'
import type { Pieces } from './formes'

/*
 * Les finitions des personnages : la matière de chaque pièce (peau, cheveux, tissu…) et des couleurs nuancées,
 * peintes directement sur les formes. Rien de plus à afficher, donc rien à ralentir.
 */

/** Donne la même matière à des pièces, sauf à celles qui en ont déjà une. */
export const en = (nom: NomMatiere, pieces: Pieces): Pieces => pieces.map((g) => (g.getAttribute('matiere') ? g : habiller(g, nom)))

const doux = MathUtils.smoothstep
const teinte = new Color()
/** Repeint chaque point d'une forme ; `faire` change la couleur qu'on lui donne. */
function nuancer(g: BufferGeometry, faire: (c: Color, p: [number, number, number], n: [number, number, number]) => void): BufferGeometry {
  const [pos, nor, col] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')]
  for (let i = 0; i < pos.count; i++) {
    teinte.setRGB(col.getX(i), col.getY(i), col.getZ(i))
    faire(teinte, [pos.getX(i), pos.getY(i), pos.getZ(i)], [nor.getX(i), nor.getY(i), nor.getZ(i)])
    col.setXYZ(i, teinte.r, teinte.g, teinte.b)
  }
  return g
}

/** Des cheveux : plus foncés au creux des mèches et vers la nuque, avec un reflet doux sur le dessus. */
export const coiffer = (pieces: Pieces): Pieces =>
  pieces.map((g) =>
    g.getAttribute('matiere')
      ? g
      : habiller(
          nuancer(g, (c, [x, y, z], [a, b, d]) => {
            const r = Math.hypot(x, y, z) || 1
            const dehors = (x * a + y * b + z * d) / r
            c.multiplyScalar(0.5 + 0.55 * doux(dehors, 0, 0.95))
            const reflet = doux(b, 0.35, 0.95) * doux(y, -0.1, 0.5)
            c.r += reflet * 0.05 * (1 + c.r * 2)
            c.g += reflet * 0.036 * (1 + c.g * 2)
            c.b += reflet * 0.028 * (1 + c.b * 2)
          }),
          'cheveux',
        ),
  )

/** Les vêtements : un peu plus foncés sous le menton et tout en bas, là où la lumière entre mal. */
export const vetir = (pieces: Pieces): Pieces =>
  pieces.map((g) => (g.getAttribute('matiere') ? g : habiller(nuancer(g, (c, [, y], [, b]) => void c.multiplyScalar((0.8 + 0.2 * doux(y, -0.5, 0)) * (0.88 + 0.12 * doux(b, -0.9, 0.1)))), 'habit')))

const CRANE = new SphereGeometry(1, 48, 36)
/** La tête : des joues roses fondues dans la peau, un nez un peu plus chaud, le menton et les tempes adoucis. */
export function tete(peau: string, t: [number, number, number]): BufferGeometry {
  const joue = new Color(melange(peau, luminosite(peau) < 0.42 ? '#c4432c' : '#ee6a55', 0.5))
  const nez = new Color(melange(peau, '#d8583a', 0.22))
  const ombre = new Color(melange(fonce(peau, 0.12), '#8a3a1c', 0.16))
  return habiller(
    nuancer(piece(CRANE, peau, { t }), (c, [x, y, z]) => {
      if (z > 0) {
        const j = Math.exp(-(((Math.abs(x) - 0.315) / 0.115) ** 2) - ((y + 0.185) / 0.085) ** 2)
        c.lerp(joue, j * 0.85)
        c.lerp(nez, Math.exp(-((x / 0.09) ** 2) - ((y + 0.12) / 0.09) ** 2) * 0.8)
      }
      c.lerp(ombre, 0.55 * doux(-y, 0.33, 0.56) + 0.35 * doux(Math.abs(x), 0.4, 0.54))
    }),
    'peau',
  )
}

