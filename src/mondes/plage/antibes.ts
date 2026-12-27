import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { en } from '../../appartement/personnages/soin'
import { alea, pave, serie, touffe } from '../decor/nature'

/*
 * La vieille ville d'Antibes, vue depuis la plage : les remparts au pied dans l'eau, le château Grimaldi et sa tour,
 * le clocher de la cathédrale, les maisons ocre et roses, le Fort Carré et les mâts du port. Tout est loin : peu de détails,
 * mais les bonnes silhouettes.
 */

const PI = Math.PI
const PIERRES = ['#dcc398', '#d0b488', '#e6d0a6', '#c9ab7e', '#d8bd90', '#c0a274']
const TUILE = '#c9714f'
/** Le devant et le haut des remparts. */
const [MUR, HAUT] = [-9, 3.3]

/** Un mur de grosses pierres, de `x0` à `x1`, face à nous. */
function remparts(x0: number, x1: number, z: number, h: number): Pieces {
  const rangs = 6
  const g: Pieces = []
  for (let r = 0; r < rangs; r++) {
    // Chaque rang est un peu en retrait : le mur penche.
    for (let x = x0 - (r % 2) * 0.6, i = 0; x < x1; i++) {
      const l = 1 + alea(i + r * 50) * 0.7
      const [a, b] = [Math.max(x, x0), Math.min(x + l, x1)]
      if (b - a > 0.05) g.push(pave(b - a - 0.035, h / rangs - 0.03, 1.2, PIERRES[Math.floor(alea(i * 3 + r * 17) * 6)], (a + b) / 2, (r * h) / rangs, z - 0.6 - r * 0.07 + alea(i + r) * 0.05))
      x += l
    }
  }
  return [pave(x1 - x0, h - 0.05, 1.2, '#a98c60', (x0 + x1) / 2, 0, z - 1.05), ...g, boite(x1 - x0, 0.2, 0.7, '#ead7b0', (x0 + x1) / 2, h, z - 0.95, {}, 0.05)]
}

/** Une maison de Provence : façade colorée, volets, toit de tuiles. */
function maison(i: number, x: number, z: number, l: number, h: number, y = HAUT): Pieces {
  const mur = ['#efc98f', '#e9a98a', '#f3dcae', '#dd9a6c', '#f0b9a0', '#f7e7c6'][i % 6]
  const volet = ['#5f8fa8', '#6f9f86', '#7fa3b8', '#8f6f5a'][i % 4]
  const g: Pieces = [
    ...en('mur', [boite(l, h, 2.6, mur, x, y, z, {}, 0.03)]),
    ...en('brique', [pave(l + 0.24, 0.1, 2.9, '#b9654a', x, y + h, z), cone(1, 0.75, TUILE, x, y + h + 0.08, z, { ry: PI / 4, t: [(l + 0.3) * 0.74, 1, 2.1] })]),
  ]
  const n = Math.max(2, Math.round(l / 0.95))
  for (let e = 0; e < Math.floor(h / 1.05); e++)
    for (let k = 0; k < n; k++) {
      const a = x - l / 2 + ((k + 0.5) * l) / n
      const b = y + 0.35 + e * 1.05
      g.push(pave(0.26, 0.5, 0.05, '#4f5f70', a, b, z + 1.3), ...[-1, 1].map((s) => pave(0.13, 0.54, 0.05, volet, a + s * 0.21, b - 0.02, z + 1.34)))
    }
  return g
}

/** Une tour carrée en pierre. */
const tourCarree = (x: number, z: number, l: number, h: number, y = HAUT): Pieces => [
  ...en('pierre', [boite(l, h, l, '#d9bf92', x, y, z, {}, 0.04), ...serie(Math.floor(h / 0.55), (i) => [-1, 1].map((s) => pave(0.34, 0.24, 0.05, PIERRES[(i + (s > 0 ? 2 : 0)) % 6], x + s * (l / 2 - 0.18), y + 0.15 + i * 0.55, z + l / 2))).flat()]),
]

export function vieilleVille(): Pieces {
  return [
    ...en('pierre', [
      ...remparts(-30, 11.4, MUR, HAUT),
      // Le bastion arrondi, au bout
      tube(2.35, 2.65, HAUT + 0.25, '#d3b888', 11.6, 0, MUR - 2.2, {}, 28), ...serie(6, (r) => serie(13, (i) => pave(0.92, 0.42, 0.1, PIERRES[(i * 5 + r * 2) % 6], 11.6 + Math.sin(-1.35 + i * 0.225 + (r % 2) * 0.11) * (2.66 - r * 0.045), 0.1 + r * 0.56, MUR - 2.2 + Math.cos(-1.35 + i * 0.225 + (r % 2) * 0.11) * (2.66 - r * 0.045), { ry: -1.35 + i * 0.225 + (r % 2) * 0.11, t: [0.56, 0.5, 0.12] }))).flat(),
      tube(2.5, 2.5, 0.2, '#ead7b0', 11.6, HAUT + 0.2, MUR - 2.2, {}, 28),
      pave(46, HAUT - 0.1, 14, '#c9b087', -11, 0, MUR - 9),
      // Les rochers au pied du mur
      ...serie(46, (i) => touffe(['#b3a48c', '#9f917b', '#c6b79c'][i % 3], -30 + i * 0.95 + alea(i) * 0.5, 0.02, MUR + 0.35 + alea(i + 7) * 0.5, [0.45 + alea(i + 2) * 0.35, 0.22 + alea(i + 4) * 0.28, 0.4], { ry: i })),
    ]),
    // Les maisons, sur deux rangs
    ...serie(11, (i) => maison(i, -27.4 + i * 2.55 + (i > 6 ? 5.6 : 0), -13 - (i % 3) * 0.4, 2.3 + alea(i) * 0.35, 2.3 + alea(i + 3) * 1.4)).flat(),
    ...serie(12, (i) => maison(i + 3, -28 + i * 3.1, -17 - (i % 2), 2.7, 3.7 + alea(i + 9) * 1.3)).flat(),
    // Le château Grimaldi : un gros bâtiment de pierre et sa haute tour
    ...en('pierre', [boite(4.6, 3.5, 3, '#d6bb8c', -6.6, HAUT, -12.8, {}, 0.05), boite(4.8, 0.18, 3.2, '#ead7b0', -6.6, HAUT + 3.5, -12.8, {}, 0.04)]),
    ...serie(4, (i) => [pave(0.42, 0.85, 0.06, '#4b4a52', -8.1 + i * 1, HAUT + 1.9, -11.28), pave(0.56, 0.12, 0.1, '#f0e0bf', -8.1 + i * 1, HAUT + 2.75, -11.28), pave(0.36, 0.55, 0.06, '#4b4a52', -8.1 + i * 1, HAUT + 0.6, -11.28)]).flat(),
    ...tourCarree(-4.9, -14.6, 1.9, 7.1), ...en('pierre', [boite(2.15, 0.24, 2.15, '#ead7b0', -4.9, HAUT + 7.1, -14.6, {}, 0.04)]), ...serie(3, (i) => pave(0.26, 0.5, 0.05, '#4b4a52', -4.9, HAUT + 2.2 + i * 1.7, -13.64)),
    tube(0.035, 0.035, 1.5, '#e4e8ed', -4.9, HAUT + 7.3, -14.6, {}, 6), pave(0.8, 0.24, 0.03, '#3a6fc4', -4.5, HAUT + 8.5, -14.6), pave(0.8, 0.24, 0.03, '#ffffff', -4.5, HAUT + 8.26, -14.6),
    // La cathédrale : une façade ocre et rouge, et son clocher
    ...en('mur', [boite(3.4, 4.3, 2.6, '#e9b27c', -1.6, HAUT, -13.4, {}, 0.05), ...[-1.45, -0.6, 0.6, 1.45].map((d) => pave(0.22, 4, 0.1, '#fbf0d8', -1.6 + d, HAUT, -12.06)), pave(3.7, 0.2, 2.8, '#fbf0d8', -1.6, HAUT + 4.2, -13.4)]),
    ...en('brique', [cone(1, 1.15, TUILE, -1.6, HAUT + 4.35, -13.4, { ry: PI / 4, t: [2.55, 1, 2] })]),
    boite(0.85, 1.5, 0.08, '#8a5a36', -1.6, HAUT, -12.04, {}, 0.03), bille('#5f7f9a', -1.6, HAUT + 3.1, -12.08, [0.42, 0.42, 0.05]), bille('#fbf0d8', -1.6, HAUT + 3.1, -12.11, [0.52, 0.52, 0.04]),
    ...tourCarree(1.2, -14.9, 1.75, 6.1), ...serie(3, (i) => pave(0.3, 0.95, 0.06, '#4b4a52', 0.8 + i * 0.4, HAUT + 4.8, -14)), pave(0.7, 0.7, 0.05, '#fdf8ec', 1.2, HAUT + 3.4, -14),
    ...en('pierre', [boite(2, 0.2, 2, '#ead7b0', 1.2, HAUT + 6.1, -14.9, {}, 0.04)]), ...en('brique', [cone(1, 0.95, TUILE, 1.2, HAUT + 6.3, -14.9, { ry: PI / 4, t: [1.35, 1, 1.35] })]), tube(0.03, 0.03, 0.8, '#4b4f58', 1.2, HAUT + 7.1, -14.9, {}, 6),
    // Des cyprès et des pins entre les toits
    ...serie(9, (i) => cone(0.42, 2.6 + alea(i) * 1.1, ['#3f6f45', '#4a7d4e'][i % 2], [-24, -18.8, -14.2, -9.8, 3.4, 4.1, 7.6, 9, -12][i], HAUT, -11.2 - (i % 2) * 0.7)),
    ...[4.9, 10.6].flatMap((x, i) => [tube(0.1, 0.15, 2, '#8a6a4c', x, HAUT, -11.6 - i, {}, 8), touffe('#4f8a4a', x, HAUT + 2.4, -11.6 - i, [1.25, 0.5, 1]), touffe('#5f9a55', x + 0.4, HAUT + 2.7, -11.6 - i, [0.8, 0.36, 0.7])]),
    // La jetée et son feu vert
    ...en('pierre', serie(16, (i) => touffe(['#b3a48c', '#9f917b', '#c6b79c'][i % 3], 14 + i * 0.42, 0.1, -11.6 + alea(i) * 0.5, [0.55, 0.42 + alea(i + 5) * 0.2, 0.7], { ry: i }))),
    tube(0.34, 0.44, 2.1, '#fbf6ea', 20.2, 0.3, -11.4, {}, 16), tube(0.36, 0.38, 0.5, '#2f9f68', 20.2, 1.3, -11.4, {}, 16), tube(0.5, 0.5, 0.08, '#2f9f68', 20.2, 2.4, -11.4, {}, 16), tube(0.2, 0.2, 0.4, '#bff0d0', 20.2, 2.48, -11.4, {}, 12), cone(0.3, 0.28, '#2f9f68', 20.2, 2.88, -11.4),
    ...port(), ...fortCarre(),
  ]
}

/** Les bateaux du port Vauban, derrière la jetée : des coques blanches et beaucoup de mâts. */
function port(): Pieces {
  return serie(13, (i) => {
    const [x, z, t] = [15 + i * 2.1 + alea(i) * 0.8, -24 - alea(i + 3) * 6, 1 + alea(i + 8) * 0.7]
    return [
      bille(i % 4 ? '#fdfaf4' : '#2f5f9f', x, 0.25, z, [1.5 * t, 0.5 * t, 0.45 * t]), pave(1.1 * t, 0.32 * t, 0.5 * t, '#fffdf8', x - 0.2, 0.6 * t, z), pave(0.9 * t, 0.12 * t, 0.52 * t, '#5b7f9a', x - 0.2, 0.7 * t, z + 0.02),
      tube(0.03, 0.045, 5.2 * t, '#e4e8ed', x, 0.4, z, {}, 5), pave(1.4 * t, 0.05, 0.05, '#e4e8ed', x - 0.7 * t, 1.5 * t, z),
    ]
  }).flat()
}

/** Le Fort Carré, sur sa colline : quatre pointes et un donjon rond. */
function fortCarre(): Pieces {
  const [x, z, y] = [45, -46, 3.4]
  return [
    touffe('#6f9f58', x, -1.5, z, [15, 5.4, 9]), touffe('#5f8f4c', x - 9, -1.8, z + 2, [9, 4, 7]), touffe('#7dab62', x + 9, -1.6, z + 2, [10, 4.4, 7]),
    ...serie(18, (i) => touffe(['#4f7f45', '#5c8f4e'][i % 2], x - 14 + i * 1.7, 1.2 + alea(i) * 1.2, z + 6.4 - alea(i + 2) * 1.5, [1.2, 0.9, 1])),
    ...en('pierre', [
      boite(7, 2.6, 7, '#dcc398', x, y, z, { ry: 0.4 }, 0.08), ...serie(4, (i) => { const a = 0.4 + PI / 4 + (i * PI) / 2; return tube(1.7, 2.2, 2.7, i % 2 ? '#d0b488' : '#e6d0a6', x + Math.sin(a) * 5, y, z + Math.cos(a) * 5, { ry: a }, 4) }),
      tube(2.1, 2.2, 4.4, '#e0c89c', x, y, z, {}, 24), tube(2.3, 2.3, 0.3, '#ead7b0', x, y + 4.4, z, {}, 24),
    ]),
  ]
}
