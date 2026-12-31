import { BoxGeometry, Color, IcosahedronGeometry, type BufferGeometry } from 'three'
import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { gonfler, piece, type Place } from '../../modules/jeux/course3d/outils'
import { cartes, type Boule } from '../../rendu/feuillage'
import { habiller } from '../../rendu/matieres'

/* Ce que l'on trouve dehors : arbres, buissons, bancs, lampadaires, grilles, barrières. `y` est toujours le dessous. */

export const serie = <T,>(n: number, faire: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => faire(i))
/** Un hasard toujours pareil : le décor ne change pas d'une visite à l'autre. */
export const alea = (i: number) => {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}
export const place = (g: Pieces, x: number, y: number, z: number, ry = 0): Pieces => g.map((q) => q.rotateY(ry).translate(x, y, z))

const cube = new BoxGeometry(1, 1, 1)
/** Une boîte toute simple (12 triangles) : pour ce qui est petit, loin ou très répété. */
export const pave = (l: number, h: number, p: number, c: string, x = 0, y = 0, z = 0, plus: Place = {}): BufferGeometry => piece(cube, c, { x, y: y + h / 2, z, t: gonfler(c, l, h, p), ...plus })
const noyau = new IcosahedronGeometry(1, 1)
const caillou = new IcosahedronGeometry(1, 2)
/** Une boule à facettes douces : feuillages, buissons, pierres. */
export const touffe = (c: string, x: number, y: number, z: number, t: number | [number, number, number], plus: Place = {}): BufferGeometry => piece(caillou, c, { x, y, z, t, ...plus })

/** Un bonhomme de neige, haut comme un enfant : carotte, boutons, écharpe et bonnet. */
export const bonhommeDeNeige = (): Pieces => [
  bille('#f4f8fd', 0, 0.36, 0, [0.46, 0.4, 0.46]), bille('#f4f8fd', 0, 0.86, 0, [0.34, 0.31, 0.34]), bille('#f4f8fd', 0, 1.27, 0, 0.23),
  cone(0.045, 0.24, '#f0803c', 0, 1.27, 0.21, { rx: Math.PI / 2 }), ...[-1, 1].map((s) => bille('#23262b', s * 0.085, 1.34, 0.2, 0.026)), ...serie(5, (i) => bille('#23262b', (i - 2) * 0.05, 1.19 + Math.abs(i - 2) * 0.014, 0.205, 0.014)), ...serie(3, (i) => bille('#23262b', 0, 0.98 - i * 0.12, 0.31 + (i === 1 ? 0.025 : 0), 0.026)),
  tube(0.215, 0.235, 0.09, '#d8413c', 0, 1.05, 0, {}, 20), boite(0.1, 0.3, 0.05, '#d8413c', 0.13, 0.78, 0.28, { rx: -0.2, rz: 0.1 }, 0.02),
  tube(0.17, 0.24, 0.17, '#3a6fb0', 0, 1.38, 0, {}, 20), bille('#ffffff', 0, 1.6, 0, 0.075),
  ...[-1, 1].map((s) => tube(0.015, 0.022, 0.5, '#6b4a32', s * 0.47, 0.78, 0, { rz: -s * 1.05 }, 6)),
]

export const VERT_PARIS = '#2f6b4a'
const FONTE = '#33443d'

const terne = new Color()
/** Des boules sombres au cœur, et de vraies petites feuilles autour. */
export const feuillage = (boules: Boule[], taille = 0.7, graine = 0, dense = 7): Pieces => [
  ...boules.map((b) => piece(noyau, '#' + terne.set(b.couleur).multiplyScalar(0.42).getHexString(), { x: b.x, y: b.y, z: b.z, t: [b.r * 0.93, b.r * 0.93 * (b.plat ?? 1), b.r * 0.93] })),
  cartes(boules, taille, dense, graine),
]
export interface Arbre {
  tronc: Pieces
  feuilles: Pieces
  rayon: number
}
/** Un platane ou un marronnier : `t` = sa taille. */
export function arbre(graine: number, t = 1, verts = ['#5f9e4a', '#74b157', '#4f8c42', '#86bd63'], ecorce = '#9a8468'): Arbre {
  const h = 2.5 * t
  const boules: Boule[] = serie(11, (i) => {
    const a = i * 2.39996 + graine
    const r = i === 0 ? 0 : (0.55 + alea(graine + i) * 0.35) * t
    const y = i === 0 ? h + 1.15 * t : h + (0.12 + alea(graine * 3 + i) * 0.95) * t
    return { x: Math.sin(a) * r, y, z: Math.cos(a) * r, r: (0.62 + alea(graine + i * 7) * 0.24) * t, couleur: verts[i % verts.length] }
  })
  return {
    tronc: [
      tube(0.15 * t, 0.24 * t, h, ecorce, 0, 0, 0, {}, 12), ...serie(5, (i) => touffe(i % 2 ? '#c2b08f' : '#7f6c54', Math.sin(i * 2.3) * 0.17 * t, 0.35 * t + i * 0.42 * t, Math.cos(i * 2.3) * 0.17 * t, [0.075 * t, 0.13 * t, 0.075 * t])),
      ...[-1, 1].map((s) => tube(0.05 * t, 0.09 * t, 0.95 * t, ecorce, s * 0.28 * t, h - 0.45 * t, 0, { rz: -s * 0.7 }, 8)),
    ],
    feuilles: feuillage(boules, 0.72 * t, graine),
    rayon: 1.5 * t,
  }
}
/** Un sapin. */
export const sapin = (graine: number, t = 1): Arbre => ({
  tronc: [tube(0.13 * t, 0.18 * t, 0.7 * t, '#7a5a3e', 0, 0, 0, {}, 10)],
  feuilles: serie(4, (i) => cone((1 - i * 0.2) * t, 1.25 * t, ['#3f7d4c', '#4a8c56', '#3a7347', '#56995f'][(i + graine) % 4], 0, (0.5 + i * 0.68) * t, 0)),
  rayon: 1 * t,
})
export const buisson = (graine: number, t = 1, fleurs?: string): Pieces => [
  ...feuillage(serie(5, (i) => ({ couleur: ['#5a9a4c', '#6cab56', '#4d8a45'][(i + graine) % 3], x: Math.sin(i * 1.9 + graine) * 0.32 * t, y: (0.24 + alea(i + graine) * 0.14) * t, z: Math.cos(i * 1.9 + graine) * 0.22 * t, r: 0.34 * t })), 0.36 * t, graine, 16),
  ...(fleurs ? serie(9, (i) => habiller(bille(fleurs, Math.sin(i * 2.4 + graine) * 0.42 * t, (0.4 + alea(i + graine * 2) * 0.26) * t, Math.cos(i * 2.4 + graine) * 0.3 * t + 0.1 * t, 0.055 * t), 'petale')) : []),
]
/** Un massif de fleurs, rond ou allongé. */
export const massif = (l: number, p: number, couleurs: string[], graine = 0): Pieces => [
  touffe('#7a5d43', 0, 0, 0, [l / 2, 0.1, p / 2]),
  ...serie(Math.round(l * p * 13), (i) => {
    const [a, r] = [i * 2.39996, Math.sqrt((i + 0.5) / Math.round(l * p * 13)) * 0.46]
    const [x, z] = [Math.sin(a) * r * l, Math.cos(a) * r * p]
    const h = 0.17 + alea(i + graine) * 0.12
    return [touffe('#5f9e4a', x, 0.1, z, [0.09, h * 0.6, 0.09]), habiller(touffe(couleurs[i % couleurs.length], x, h + 0.06, z, 0.075), 'petale')]
  }).flat(),
]

/** Le banc vert des jardins de Paris, tourné vers les z positifs. */
export const banc = (l = 1.7, c = VERT_PARIS): Pieces => [
  ...serie(3, (i) => boite(l, 0.05, 0.12, c, 0, 0.42, -0.13 + i * 0.14, {}, 0.015)), ...serie(3, (i) => boite(l, 0.12, 0.045, c, 0, 0.56 + i * 0.15, -0.23 - i * 0.03, { rx: -0.16 }, 0.015)),
  ...[-1, 1].flatMap((s) => [pave(0.07, 0.42, 0.42, FONTE, s * (l / 2 - 0.16), 0, 0), pave(0.06, 0.6, 0.05, FONTE, s * (l / 2 - 0.16), 0.42, -0.27, { rx: -0.16 })]),
]
export const lampadaire = (): { corps: Pieces; lumiere: Pieces } => ({
  corps: [tube(0.16, 0.22, 0.3, FONTE, 0, 0, 0, {}, 12), tube(0.045, 0.07, 2.4, FONTE, 0, 0.3, 0, {}, 10), tube(0.1, 0.1, 0.06, FONTE, 0, 2.68, 0, {}, 12), cone(0.24, 0.22, FONTE, 0, 3.14, 0), bille(FONTE, 0, 3.38, 0, 0.045), ...serie(2, (i) => bille('#c9a24a', 0, 0.9 + i * 0.9, 0, [0.085, 0.045, 0.085]))],
  lumiere: [tube(0.19, 0.12, 0.42, '#ffe9b8', 0, 2.73, 0, {}, 12)],
})
/** Une grille en fer, le long de l'axe x, de `x0` à `x1`. */
export function grille(x0: number, x1: number, z: number, h = 1.1, c = VERT_PARIS): Pieces {
  const n = Math.round((x1 - x0) / 0.2)
  return [
    pave(x1 - x0, 0.05, 0.05, c, (x0 + x1) / 2, h * 0.86, z), pave(x1 - x0, 0.05, 0.05, c, (x0 + x1) / 2, 0.16, z),
    ...serie(n + 1, (i) => pave(0.032, h, 0.032, c, x0 + ((x1 - x0) * i) / n, 0, z)), ...serie(Math.floor((x1 - x0) / 2.4) + 1, (i) => [pave(0.1, h + 0.12, 0.1, c, x0 + i * 2.4, 0, z), touffe('#c9a24a', x0 + i * 2.4, h + 0.17, z, 0.075)]).flat(),
  ]
}
export const debout = (g: Pieces, x: number): Pieces => g.map((q) => q.rotateY(Math.PI / 2).translate(x, 0, 0))
/** Une barrière en bois à deux lisses, d'un point à un autre. */
export function barriere([x0, z0]: [number, number], [x1, z1]: [number, number], c = '#f4efe4', h = 1): Pieces {
  const d = Math.hypot(x1 - x0, z1 - z0)
  const ry = -Math.atan2(z1 - z0, x1 - x0)
  const n = Math.max(1, Math.round(d / 1.9))
  return [
    ...[0.42, 0.82].map((k) => boite(d, 0.11, 0.06, c, (x0 + x1) / 2, h * k, (z0 + z1) / 2, { ry }, 0.02)),
    ...serie(n + 1, (i) => boite(0.13, h, 0.13, c, x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, { ry }, 0.03)),
  ]
}
/** Une botte de paille. */
export const paille = (l = 0.95, h = 0.5, p = 0.55): Pieces => [
  boite(l, h, p, '#e6c25f', 0, 0, 0, {}, 0.06), ...[-0.25, 0.25].map((x) => boite(0.035, h + 0.02, p + 0.02, '#b5823c', x * l, -0.01, 0, {}, 0.01)), ...serie(16, (i) => pave(0.16, 0.018, 0.018, i % 2 ? '#f4dc8c' : '#cda344', (alea(i) - 0.5) * l * 0.85, h * (0.1 + alea(i + 20) * 0.88), (i % 3 ? 0.5 : -0.5) * p, { rz: (alea(i + 4) - 0.5) * 1.4 })),
]
