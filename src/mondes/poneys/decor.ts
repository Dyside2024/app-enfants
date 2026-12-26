import { anneau, bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { alea, pave, serie, touffe } from '../decor/nature'
import { BOX, ECURIE, PORTES } from './plan'

/* Les objets du poney-club : l'écurie rouge des histoires, le box, les barres, le poulailler… */

const PI = Math.PI
const [ROUGE, BLANC, BOIS] = ['#b8433a', '#fbf4e6', '#a9744a']

/** L'écurie rouge : trois portes coupées, d'où sortent les têtes. Posée à sa vraie place. */
export function ecurie(): Pieces {
  const { x0, x1, z } = ECURIE
  const l = x1 - x0
  const m = (x0 + x1) / 2
  // Les morceaux de mur entre les portes, larges de 1,7
  const bords = [x0, ...PORTES.flatMap((x) => [x - 0.85, x + 0.85]), x1]
  return [
    pave(l, 2.9, 0.1, '#4a2a24', m, 0, z - 2.6), pave(l, 0.05, 2.6, '#3a2420', m, 0, z - 1.3), ...serie(4, (i) => boite(bords[i * 2 + 1] - bords[i * 2], 2.75, 0.2, ROUGE, (bords[i * 2] + bords[i * 2 + 1]) / 2, 0, z, {}, 0.02)),
    boite(l, 0.6, 0.2, ROUGE, m, 2.2, z, {}, 0.02), ...serie(Math.floor(l / 0.42), (i) => pave(0.025, 0.55, 0.02, '#9d3730', x0 + 0.2 + i * 0.42, 2.22, z + 0.105)), boite(l + 0.3, 0.13, 0.28, BLANC, m, 2.72, z + 0.02, {}, 0.03),
    ...[x0, x1].map((x) => boite(0.18, 2.75, 0.26, BLANC, x, 0, z, {}, 0.03)), ...[x0 + 0.05, x1 - 0.05].map((x) => pave(0.12, 2.75, 2.6, ROUGE, x, 0, z - 1.3)),
    ...PORTES.flatMap((x) => [
      boite(1.7, 0.98, 0.1, '#8f322c', x, 0, z + 0.05, {}, 0.02), ...[-1, 1].map((s) => boite(0.13, 0.98, 0.14, BLANC, x + s * 0.78, 0, z + 0.05, {}, 0.02)), ...[0.02, 0.85].map((y) => boite(1.7, 0.13, 0.14, BLANC, x, y, z + 0.05, {}, 0.02)), ...[-1, 1].map((s) => boite(1.72, 0.1, 0.13, BLANC, x, 0.44, z + 0.05, { rz: s * 0.48 }, 0.02)),
      ...[-1, 1].map((s) => boite(0.13, 1.25, 0.24, BLANC, x + s * 0.86, 0.98, z, {}, 0.02)), boite(1.85, 0.13, 0.24, BLANC, x, 2.2, z, {}, 0.02), 
      // Le fer porte-bonheur
      anneau(0.13, 0.03, '#d9c48a', { x, y: 2.5, z: z + 0.13, rz: 0.5 }, PI * 1.7),
    ]),
    // Le toit, avec sa petite tour
    pave(l + 0.8, 0.12, 2.1, '#6d5a55', m, 3.25, z - 0.55, { rx: 0.52 }), ...serie(4, (i) => pave(l + 0.82, 0.05, 0.05, '#5a4945', m, 2.86 + i * 0.27, z + 0.18 - i * 0.47)), pave(l + 0.8, 0.12, 2.1, '#5f4e4a', m, 3.25, z - 2.35, { rx: -0.52 }),
    boite(0.9, 0.85, 0.9, ROUGE, m, 3.65, z - 1.45), boite(0.55, 0.45, 0.04, BLANC, m, 3.85, z - 0.99), pave(0.44, 0.34, 0.05, '#7cc7ee', m, 3.9, z - 0.98), cone(0.85, 0.55, '#6d5a55', m, 4.48, z - 1.45), tube(0.02, 0.02, 0.6, '#d9c48a', m, 4.95, z - 1.45, {}, 6), bille('#d9c48a', m + 0.12, 5.42, z - 1.45, [0.2, 0.08, 0.03]), bille('#d9c48a', m + 0.3, 5.52, z - 1.45, [0.05, 0.09, 0.03]),
  ]
}
/** Le box ouvert : des murets de bois, une mangeoire et un seau. */
export function box(): Pieces {
  const { x0, x1, z0, z1 } = BOX
  const [l, p] = [x1 - x0, z1 - z0]
  return [
    ...serie(4, (i) => boite(l, 0.34, 0.12, i % 2 ? '#b9824f' : '#c48d58', (x0 + x1) / 2, i * 0.35, z0, {}, 0.02)), ...[x0, x1].flatMap((x) => serie(3, (i) => boite(0.12, 0.34, p, i % 2 ? '#b9824f' : '#c48d58', x, i * 0.35, (z0 + z1) / 2, {}, 0.02))),
    ...[[x0, z0, 1.7], [x1, z0, 1.7], [x0, z1, 1.3], [x1, z1, 1.3]].map(([x, z, h]) => boite(0.2, h, 0.2, BOIS, x, 0, z, {}, 0.03)),
    boite(1.3, 0.12, 0.5, BOIS, x0 + 1, 0.7, z0 + 0.35, {}, 0.03), ...serie(12, (i) => touffe(i % 2 ? '#cfc06a' : '#b9b25a', x0 + 0.5 + alea(i) * 1, 0.86, z0 + 0.25 + alea(i + 5) * 0.2, [0.16, 0.09, 0.11])), tube(0.24, 0.19, 0.4, '#3a8ee6', x1 - 0.55, 0, z0 + 0.5, {}, 16), tube(0.21, 0.21, 0.02, '#a8ddf2', x1 - 0.55, 0.36, z0 + 0.5, {}, 16),
  ]
}
export const brouette = (): Pieces => [boite(0.85, 0.36, 0.62, '#3f8f6a', 0, 0.3, 0, {}, 0.08), boite(0.72, 0.03, 0.5, '#2f6f52', 0, 0.64, 0, {}, 0.02), anneau(0.19, 0.05, '#2b2c35', { x: 0.6, y: 0.22 }), tube(0.05, 0.05, 0.1, '#8d95a8', 0.6, 0.17, 0, { rx: PI / 2 }, 10), ...[-1, 1].flatMap((s) => [boite(0.75, 0.05, 0.05, BOIS, -0.68, 0.42, s * 0.26, { rz: -0.12 }, 0.02), boite(0.05, 0.32, 0.05, BOIS, -0.3, 0, s * 0.25, {}, 0.02)])]
export const crottin = (): Pieces => serie(6, (i) => bille(i % 2 ? '#8a6a3c' : '#765a32', Math.sin(i * 1.3) * (i ? 0.13 : 0), 0.07 + (i > 3 ? 0.1 : 0), Math.cos(i * 1.3) * (i ? 0.12 : 0), 0.095))
export const litiere = (n: number): Pieces => serie(26, (i) => pave(0.36, 0.03, 0.035, ['#ecd07a', '#f6e29c', '#d9b85a'][(i + n) % 3], (alea(i + n * 9) - 0.5) * 1.1, 0.02 + alea(i + 40 + n) * 0.1, (alea(i + 80 + n) - 0.5) * 0.8, { ry: alea(i + 7 + n) * 3 }))

/** Une barre à sauter, large de 1,9 le long de l'axe z. */
export const barre = (c: string): Pieces => [
  ...[-1, 1].flatMap((s) => [boite(0.12, 0.85, 0.12, BLANC, 0, 0, s * 0.95, {}, 0.03), boite(0.5, 0.07, 0.1, BLANC, 0, 0, s * 0.95, {}, 0.02), bille(c, 0, 0.9, s * 0.95, 0.09), touffe('#5f9e4a', 0.05, 0.12, s * 1.2, [0.2, 0.16, 0.2]), ...serie(4, (i) => bille(['#ff8fb3', '#ffd84d'][i % 2], 0.05 + Math.sin(i * 1.6) * 0.13, 0.26, s * 1.2 + Math.cos(i * 1.6) * 0.13, 0.05))]),
  ...[0.24, 0.52].flatMap((y) => serie(5, (i) => tube(0.045, 0.045, 0.36, i % 2 ? BLANC : c, 0, y - 0.18, (i - 2) * 0.36, { rx: PI / 2 }, 10))),
]
export const plot = (): Pieces => [boite(0.36, 0.04, 0.36, '#f0803c', 0, 0, 0, {}, 0.02), cone(0.15, 0.48, '#f0803c', 0, 0.03, 0), tube(0.085, 0.11, 0.1, BLANC, 0, 0.2, 0, {}, 14)]
/** La porte magique du cours : un arc de fleurs que l'on traverse. Face aux z. */
export const arche = (): Pieces => [
  anneau(1.05, 0.05, BLANC, { y: 1.05 }, PI), ...[-1.05, 1.05].map((x) => tube(0.05, 0.05, 1.05, BLANC, x, 0, 0, {}, 10)), ...serie(15, (i) => { const a = (i / 14) * PI; return bille(['#ff7fa8', '#ffc531', '#7cc7ee', '#b69cf5'][i % 4], Math.cos(a) * 1.05, 1.05 + Math.sin(a) * 1.05, 0, 0.12) }), ...[-1.05, 1.05].flatMap((x) => serie(4, (i) => bille(['#ffc531', '#ff7fa8', '#7cc7ee', '#b69cf5'][i], x, 0.15 + i * 0.25, 0, 0.1))),
]
export function poulailler(): Pieces {
  return [
    ...[[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]].map(([x, z]) => boite(0.12, 0.55, 0.12, BOIS, x, 0, z, {}, 0.02)), boite(1.9, 1.1, 1.3, '#e9b44c', 0, 0.5, 0, {}, 0.04), boite(0.55, 0.62, 0.06, '#4a2f22', -0.35, 0.6, 0.65, {}, 0.2), boite(0.5, 0.4, 0.05, BLANC, 0.5, 0.85, 0.65, {}, 0.02), pave(0.4, 0.3, 0.06, '#7cc7ee', 0.5, 0.9, 0.65),
    ...[-1, 1].map((s) => pave(1.35, 0.1, 1.6, '#b8433a', s * 0.52, 1.75, 0, { rz: -s * 0.62 })), boite(0.45, 0.05, 1.3, BOIS, -0.35, 0.28, 1.15, { rx: 0.45 }, 0.02), ...serie(4, (i) => boite(0.45, 0.04, 0.05, '#8a5a36', -0.35, 0.5 - i * 0.13, 0.85 + i * 0.27, { rx: 0.45 }, 0.01)),
  ]
}
export function poule(c: string): { corps: Pieces; tete: Pieces } {
  return {
    corps: [bille(c, 0, 0.27, 0, [0.16, 0.17, 0.22]), bille(c, 0, 0.4, -0.19, [0.09, 0.14, 0.09], { rx: -0.5 }), ...[-1, 1].flatMap((s) => [bille(c, s * 0.14, 0.27, -0.02, [0.05, 0.1, 0.15]), tube(0.014, 0.014, 0.13, '#f0a030', s * 0.06, 0, 0.01, {}, 6), boite(0.07, 0.015, 0.1, '#f0a030', s * 0.06, 0, 0.04, {}, 0.005)])],
    tete: [bille(c, 0, 0.08, 0.03, [0.085, 0.13, 0.085]), cone(0.03, 0.08, '#f0a030', 0, 0.08, 0.13, { rx: PI / 2 }), ...serie(3, (i) => bille('#e8483f', 0, 0.21 - i * 0.012, 0.07 - i * 0.045, [0.018, 0.04, 0.03])), bille('#e8483f', 0, 0.045, 0.11, [0.025, 0.04, 0.02]), ...[-1, 1].map((s) => bille('#1b1410', s * 0.065, 0.12, 0.08, 0.015))],
  }
}
export const oeuf = (): Pieces => [bille('#fbeedd', 0, 0.1, 0, [0.09, 0.12, 0.09]), ...serie(3, (i) => bille('#ffffff', Math.sin(i * 2) * 0.05, 0.15, 0.05, 0.015))]
export const nid = (): Pieces => [anneau(0.24, 0.07, '#dcb95e', { y: 0.05, rx: PI / 2 }), tube(0.24, 0.24, 0.03, '#ecd07a', 0, 0.01, 0, {}, 14)]
export const panierOeufs = (): Pieces => [tube(0.32, 0.25, 0.26, '#c98d52', 0, 0, 0, {}, 18), anneau(0.32, 0.035, '#a86e3a', { y: 0.26, rx: PI / 2 }), anneau(0.3, 0.025, '#a86e3a', { y: 0.26 }, PI), tube(0.29, 0.29, 0.02, '#ecd07a', 0, 0.2, 0, {}, 14)]
export const abreuvoir = (): Pieces => [boite(1.6, 0.5, 0.65, '#9aa5b1', 0, 0, 0, {}, 0.08), boite(1.4, 0.03, 0.46, '#8fd6ee', 0, 0.48, 0, {}, 0.02)]
export const saleteForme = (): Pieces => serie(5, (i) => bille(i % 2 ? '#7a5a34' : '#8f6c40', Math.sin(i * 1.4) * 0.07, Math.cos(i * 1.4) * 0.06, 0, [0.075, 0.06, 0.03]))
