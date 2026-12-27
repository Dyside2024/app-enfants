import { ConeGeometry, DoubleSide, ExtrudeGeometry, MeshBasicMaterial, Shape, SphereGeometry, Vector2 } from 'three'
import { anneau, bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { en } from '../../appartement/personnages/soin'
import { piece } from '../../modules/jeux/course3d/outils'
import { feuillage, alea, pave, serie, touffe, type Arbre } from '../decor/nature'
import { MOULES, type Moule } from '../parc/jeux'

/* Les objets de la plage. Chacun est dessiné autour de son milieu, posé au sol. */

const PI = Math.PI

// ---------- Le bord de mer ----------
/** Le ponton : de `z0` à `z1`, le long de z. */
export function ponton(z0: number, z1: number, large: number, haut: number): Pieces {
  const n = Math.round((z1 - z0) / 0.3)
  return en('bois', [
    ...serie(n, (i) => boite(large, 0.07, 0.26, ['#c9a274', '#bd9464', '#d3ae82'][i % 3], 0, haut - 0.07 - Math.max(0, i - n + 6) * 0.075, z0 + ((i + 0.5) * (z1 - z0)) / n, {}, 0.02)),
    ...serie(6, (i) => [-1, 1].map((s) => tube(0.1, 0.11, haut + (i % 5 ? 0.12 : 0.5), '#8f6f4c', s * (large / 2 - 0.02), 0, z0 + 0.15 + i * 1.3, {}, 10))).flat(),
    ...[-1, 1].map((s) => boite(0.08, 0.14, z1 - z0 - 1.9, '#a57c50', s * (large / 2 - 0.12), haut - 0.24, (z0 + z1) / 2 - 0.9, {}, 0.02)),
  ])
}
/** L'échelle au bout du ponton. */
export const echelle = (): Pieces => en('metal', [...[-0.24, 0.24].map((z) => tube(0.03, 0.03, 0.95, '#e4e8ed', 0, 0, z, {}, 8)), ...[0.1, 0.32].map((y) => tube(0.025, 0.025, 0.48, '#e4e8ed', 0, y - 0.24 + 0.0, 0, { rx: PI / 2 }, 8))])

/** Un pointu, la barque de pêche de la Méditerranée. */
export function barque(coque = '#2f7fb8', bande = '#ffc531'): Pieces {
  const forme = (c: string, l: number, h: number, p: number, y: number) => bille(c, 0, y, 0, [l, h, p])
  return [
    ...en('boisPeint', [forme(coque, 0.62, 0.5, 1.6, 0.42), forme(bande, 0.645, 0.1, 1.64, 0.6), forme('#fdfaf0', 0.65, 0.07, 1.66, 0.72)]),
    ...en('bois', [forme('#b98d5b', 0.54, 0.05, 1.5, 0.765), ...[-0.7, 0, 0.7].map((z) => boite(0.92 - Math.abs(z) * 0.26, 0.05, 0.24, '#d9b483', 0, 0.79, z, {}, 0.02)), tube(0.06, 0.07, 0.5, '#8a5a36', 0, 0.62, 1.5, {}, 10), tube(0.05, 0.06, 0.36, '#8a5a36', 0, 0.62, -1.48, {}, 10)]),
    ...[-1, 1].flatMap((s) => [tube(0.025, 0.025, 1.9, '#d9b483', s * 0.2, -0.08, 0, { rx: PI / 2 - 0.02, y: 0.87 }, 8), bille('#fdfaf0', s * 0.36, 0.55, 1.18, [0.05, 0.05, 0.02])]),
    // Un filet et une bouée rouge, à l'avant
    ...serie(6, (i) => touffe(i % 2 ? '#4aa0a8' : '#3a8690', Math.sin(i) * 0.2, 0.84, 0.42 + Math.cos(i) * 0.12, [0.15, 0.09, 0.14])), bille('#e8483f', 0.14, 0.95, 0.42, 0.1),
  ]
}
export const rocher = (graine: number, t = 1): Pieces => en('pierre', serie(4, (i) => touffe(['#b7a68c', '#a3947c', '#c9b99c', '#928570'][(i + graine) % 4], Math.sin(i * 2.1 + graine) * 0.4 * t, 0.12 * t, Math.cos(i * 2.1 + graine) * 0.34 * t, [(0.42 + alea(graine + i) * 0.25) * t, (0.26 + alea(graine + i * 3) * 0.26) * t, (0.38 + alea(graine + i * 5) * 0.2) * t], { ry: graine + i })))

export function parasol(c: string): Pieces {
  return [
    tube(0.035, 0.035, 2.15, '#fdfaf4', 0, 0, 0, { rz: 0.05 }, 8),
    ...en('tissu', serie(12, (i) => piece(new ConeGeometry(1.25, 0.5, 2, 1, true, (i / 12) * PI * 2, PI / 6), i % 2 ? '#fffdf6' : c, { x: -0.05, y: 2.15 }))),
    ...en('tissu', serie(12, (i) => { const a = ((i + 0.5) / 12) * PI * 2; return pave(0.62, 0.13, 0.02, i % 2 ? '#fffdf6' : c, -0.05 + Math.sin(a) * 1.2, 1.79, Math.cos(a) * 1.2, { ry: a }) })), bille(c, -0.05, 2.43, 0, 0.06),
    // Le dessous, qui porte l'ombre
    ...en('tissu', [cone(1.22, 0.46, '#fff3dc', -0.05, 1.9, 0)]),
  ]
}
export const serviette = (c: string, d = '#fffdf6'): Pieces => en('tissu', [...serie(7, (i) => pave(0.95, 0.025, 0.27, i % 2 ? d : c, 0, 0.012, -0.81 + i * 0.27)), ...[-1, 1].map((s) => serie(8, (i) => pave(0.03, 0.018, 0.08, d, -0.42 + i * 0.12, 0.01, s * 0.98))).flat()])
export const glaciere = (): Pieces => [boite(0.55, 0.34, 0.36, '#3a8ee6', 0, 0, 0, {}, 0.05), boite(0.58, 0.1, 0.39, '#fffdf8', 0, 0.33, 0, {}, 0.04), anneau(0.2, 0.02, '#fffdf8', { y: 0.38, rx: 0 }, PI)]
export function cabine(c: string): Pieces {
  return [
    ...en('boisPeint', [boite(1.5, 2, 1.4, '#fffaf0', 0, 0.1, 0, {}, 0.03), ...serie(4, (i) => pave(0.2, 1.98, 0.03, c, -0.6 + i * 0.4, 0.11, 0.71)), ...serie(4, (i) => [-1, 1].map((s) => pave(0.03, 1.98, 0.18, c, s * 0.76, 0.11, -0.54 + i * 0.36))).flat()]),
    pave(0.72, 1.55, 0.05, c, 0, 0.12, 0.73), bille('#ffc531', 0.24, 0.9, 0.78, 0.04), tube(0.13, 0.13, 0.04, '#fffaf0', 0, 1.33, 0.76, { rx: PI / 2 }, 16),
    ...[-1, 1].map((s) => boite(1, 0.07, 1.65, s > 0 ? c : '#fffaf0', s * 0.42, 2.24, 0, { rz: -s * 0.55 }, 0.02)), pave(1.7, 0.1, 1.55, '#d9b483', 0, 0, 0), tube(0.5, 0.5, 0.02, '#fffaf0', 0, 2.05, 0.68, { rx: PI / 2 }, 3),
  ]
}
export const chaiseSauveteur = (): Pieces => [
  ...[[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].map(([x, z]) => boite(0.09, 1.65, 0.09, '#fffdf6', x, 0, z, { rx: z > 0 ? -0.08 : 0.08 }, 0.02)), boite(1, 0.09, 0.85, '#e8483f', 0, 1.55, 0, {}, 0.03), boite(1, 0.7, 0.08, '#e8483f', 0, 1.64, -0.36, { rx: -0.12 }, 0.03),
  ...serie(4, (i) => boite(0.8, 0.06, 0.09, '#fffdf6', 0, 0.3 + i * 0.32, 0.42 - i * 0.03, {}, 0.02)), anneau(0.24, 0.075, '#fffdf6', { x: 0.52, y: 1.05, ry: PI / 2 }), ...serie(4, (i) => anneau(0.24, 0.079, '#e8483f', { x: 0.52, y: 1.05, ry: PI / 2, rz: (i * PI) / 2 }, 0.6)),
  tube(0.03, 0.035, 3.3, '#e4e8ed', -0.62, 0, -0.4, {}, 8),
]
export const fanion = (): Pieces => en('tissu', serie(6, (i) => pave(0.13, 0.5 - i * 0.035, 0.02, '#2fb35c', 0.07 + i * 0.125, i * 0.017, Math.sin(i * 0.9) * 0.05)))

// ---------- Les arbres du Midi ----------
export function palmier(graine: number, t = 1): Arbre {
  const plie = (k: number): [number, number] => [Math.sin(graine) * 0.55 * k * k * t, k * 3.7 * t]
  const [hx, hy] = plie(1)
  return {
    tronc: en('ecorce', serie(11, (i) => { const [x, y] = plie(i / 11); return tube((0.15 - i * 0.004) * t, (0.12 - i * 0.004) * t, 0.36 * t, i % 2 ? '#a58058' : '#8f6c48', x, y, 0, {}, 12) })),
    feuilles: [
      ...serie(13, (i) => {
        const a = (i / 13) * PI * 2 + graine
        const chute = i % 3 === 0 ? 0.35 : 0
        // Une palme : des morceaux qui se suivent et retombent, avec leurs folioles.
        const point = (u: number) => [u * 2 * t, (Math.sin(u * 2.3) * 0.5 - u * u * (0.8 + chute)) * t]
        return serie(7, (k) => {
          const [[r0, y0], [r1, y1]] = [point(k / 7), point((k + 1) / 7)]
          const pente = -Math.atan2(y1 - y0, r1 - r0)
          const large = (0.3 - Math.abs(k - 2.2) * 0.045) * t
          const c = ['#4f9a4a', '#5fae52', '#438a44'][(i + k) % 3]
          return [touffe(c, 0, (y0 + y1) / 2, (r0 + r1) / 2, [large, 0.035 * t, 0.25 * t], { rx: pente }), ...[-1, 1].map((q) => touffe(c, q * large * 0.75, (y0 + y1) / 2 - 0.05 * t, (r0 + r1) / 2 + 0.06 * t, [0.16 * t, 0.025 * t, 0.075 * t], { rx: pente, rz: -q * 0.35 }))].map((g) => g.rotateY(a).translate(hx, hy + 0.1, 0))
        }).flat()
      }).flat(),
      ...serie(5, (i) => bille('#d98a35', hx + Math.sin(i * 1.26) * 0.18 * t, hy - 0.1 * t, Math.cos(i * 1.26) * 0.18 * t, 0.09 * t)),
    ],
    rayon: 1.7 * t,
  }
}
/** Un pin parasol. */
export const pin = (graine: number, t = 1): Arbre => ({
  tronc: en('ecorce', [tube(0.13 * t, 0.22 * t, 2.9 * t, '#8a6246', 0, 0, 0, { rz: 0.06 }, 10), ...[-1, 1].map((s) => tube(0.05 * t, 0.08 * t, 0.9 * t, '#8a6246', s * 0.3 * t, 2.5 * t, 0, { rz: -s * 0.8 }, 8))]),
  feuilles: feuillage(serie(11, (i) => { const a = i * 2.4 + graine; const r = i ? (0.55 + alea(i + graine) * 0.6) * t : 0; return { couleur: ['#4c8a48', '#5b9d52', '#3f7a40'][i % 3], x: Math.sin(a) * r * 1.25, y: (3.2 + alea(i * 3) * 0.28 + (i ? 0 : 0.25)) * t, z: Math.cos(a) * r, r: 0.78 * t, plat: 0.42 } }), 0.6 * t, graine, 8),
  rayon: 1.7 * t,
})

// ---------- Les bêtes ----------
/** Une mouette, tournée vers les z positifs. Les ailes ouvertes sont à part, accrochées à l'épaule. */
export const mouette = (): Pieces => [
  bille('#fdfdfb', 0, 0.27, 0, [0.13, 0.12, 0.25], { rx: -0.12 }), bille('#fdfdfb', 0, 0.42, 0.2, [0.085, 0.09, 0.095]), bille('#fdfdfb', 0, 0.35, 0.14, [0.075, 0.11, 0.09]), cone(0.028, 0.13, '#f2a52c', 0, 0.36, 0.33, { rx: PI / 2 }), ...[-1, 1].map((s) => bille('#1b1a22', s * 0.062, 0.445, 0.25, 0.016)),
  bille('#e4e8ec', 0, 0.28, -0.27, [0.07, 0.025, 0.12]), ...[-1, 1].flatMap((s) => [tube(0.012, 0.012, 0.18, '#f2a52c', s * 0.05, 0, 0, {}, 5), pave(0.06, 0.015, 0.09, '#f2a52c', s * 0.05, 0, 0.03)]),
]
export const aileMouette = (s: number): Pieces => [bille('#b9c2cc', s * 0.24, 0, 0, [0.25, 0.025, 0.12]), bille('#cfd6dd', s * 0.52, 0.01, -0.03, [0.2, 0.02, 0.08], { ry: s * 0.25 }), bille('#2b2c35', s * 0.7, 0.01, -0.08, [0.08, 0.016, 0.04], { ry: s * 0.4 })]
export const aileRepliee = (): Pieces => [-1, 1].flatMap((s) => [bille('#b9c2cc', s * 0.105, 0.3, -0.05, [0.045, 0.09, 0.22], { rx: -0.12 }), bille('#2b2c35', s * 0.07, 0.3, -0.28, [0.025, 0.03, 0.09])])

export const crabe = (c = '#e8593a'): Pieces => [
  bille(c, 0, 0.17, 0, [0.25, 0.14, 0.18]), ...[-1, 1].flatMap((s) => [
    tube(0.018, 0.018, 0.13, c, s * 0.08, 0.27, 0.09, {}, 6), bille('#ffffff', s * 0.08, 0.43, 0.09, 0.055), bille('#1b1a22', s * 0.08, 0.435, 0.135, 0.028),
    ...serie(3, (i) => bille(c, s * (0.29 + i * 0.012), 0.1, -0.1 + i * 0.09, [0.12, 0.028, 0.028], { rz: -s * 0.5 })),
  ]), anneau(0.055, 0.012, '#8a2f1c', { y: 0.2, z: 0.175, rz: PI }, PI),
]
/** Une pince, accrochée à l'épaule du crabe. */
export const pince = (s: number): Pieces => [bille('#e8593a', s * 0.09, 0.03, 0.02, [0.1, 0.045, 0.045], { rz: s * 0.4 }), bille('#f0714c', s * 0.2, 0.15, 0.03, [0.085, 0.11, 0.06]), cone(0.045, 0.14, '#f0714c', s * 0.155, 0.2, 0.03, { rz: s * 0.1 }), cone(0.04, 0.12, '#f0714c', s * 0.245, 0.2, 0.03, { rz: -s * 0.25 })]
export const dauphin = (): Pieces => [
  bille('#5f8fb8', 0, 0, 0, [0.27, 0.3, 0.85]), bille('#e6eef4', 0, -0.09, 0.08, [0.22, 0.23, 0.72]), bille('#5f8fb8', 0, 0.02, 0.62, [0.21, 0.22, 0.32]), bille('#6d9cc4', 0, -0.05, 0.95, [0.085, 0.07, 0.2]), cone(0.14, 0.38, '#4f7ea6', 0, 0.2, -0.08, { rx: -0.5, t: [0.35, 1, 1] }),
  ...[-1, 1].flatMap((s) => [bille('#4f7ea6', s * 0.3, -0.16, 0.22, [0.2, 0.03, 0.1], { rz: -s * 0.5, ry: s * 0.4 }), bille('#4f7ea6', s * 0.17, 0, -1.02, [0.22, 0.03, 0.12], { ry: s * 0.5 }), bille('#1b1a22', s * 0.19, 0.03, 0.7, 0.03)]), bille('#5f8fb8', 0, 0, -0.78, [0.11, 0.12, 0.3]),
]
export const poisson = (c: string, d: string): Pieces => [bille(c, 0, 0, 0, [0.09, 0.06, 0.17]), bille(d, 0, 0.012, 0.03, [0.092, 0.05, 0.035]), cone(0.09, 0.13, d, 0, -0.06, -0.2, { rx: PI / 2, t: [1, 1, 0.35] }), ...[-1, 1].map((s) => bille('#1b1a22', s * 0.06, 0.03, 0.11, 0.016))]

// ---------- Dans l'eau ----------
const tore = (c: string, d: string): Pieces => [anneau(0.4, 0.135, c, { rx: PI / 2 }), ...serie(4, (i) => anneau(0.4, 0.139, d, { rx: PI / 2, rz: (i * PI) / 2 + 0.3 }, 0.32))]
const tetes: Record<string, () => Pieces> = {
  canard: () => [bille('#ffd23c', 0, 0.12, 0.5, [0.09, 0.2, 0.09]), bille('#ffd23c', 0, 0.36, 0.53, 0.135), bille('#f0803c', 0, 0.34, 0.68, [0.08, 0.035, 0.09]), ...[-1, 1].map((s) => bille('#1b1a22', s * 0.085, 0.41, 0.63, 0.022))],
  flamant: () => [...serie(7, (i) => bille('#ff8fb8', 0, 0.1 + i * 0.075, 0.52 + Math.sin(i * 0.62) * 0.07, 0.07)), bille('#ff8fb8', 0, 0.62, 0.55, [0.09, 0.09, 0.115]), bille('#fff0f5', 0, 0.59, 0.66, [0.05, 0.04, 0.06]), cone(0.04, 0.12, '#1b1a22', 0, 0.5, 0.71, { rx: PI - 0.4 }), ...[-1, 1].flatMap((s) => [bille('#1b1a22', s * 0.07, 0.65, 0.6, 0.018), bille('#ffb0cf', s * 0.46, 0.13, -0.12, [0.09, 0.12, 0.22])])],
  licorne: () => [bille('#fffdf8', 0, 0.16, 0.5, [0.1, 0.22, 0.11]), bille('#fffdf8', 0, 0.38, 0.57, [0.115, 0.12, 0.17]), bille('#ffd7e6', 0, 0.35, 0.7, [0.08, 0.07, 0.07]), cone(0.04, 0.2, '#ffc531', 0, 0.48, 0.58, { rx: 0.3 }), ...['#ff8fb8', '#ffd23c', '#7cc7ee', '#b79bff'].map((c, i) => bille(c, 0, 0.5 - i * 0.12, 0.44 - i * 0.015, [0.05, 0.085, 0.075])), ...[-1, 1].flatMap((s) => [cone(0.035, 0.09, '#fffdf8', s * 0.07, 0.47, 0.52), bille('#1b1a22', s * 0.095, 0.41, 0.65, 0.02)])],
  requin: () => [bille('#7c93a8', 0, 0.12, 0.5, [0.16, 0.14, 0.24]), bille('#f3f7fa', 0, 0.06, 0.55, [0.14, 0.08, 0.2]), cone(0.14, 0.3, '#6a8297', 0, 0.13, -0.42, { rx: -0.35, t: [0.35, 1, 1] }), ...[-1, 1].flatMap((s) => [bille('#ffffff', s * 0.12, 0.2, 0.62, 0.04), bille('#1b1a22', s * 0.135, 0.205, 0.65, 0.02), bille('#7c93a8', s * 0.55, 0, 0.05, [0.16, 0.035, 0.1], { ry: s * 0.4 })]), ...serie(5, (i) => cone(0.02, 0.045, '#ffffff', -0.08 + i * 0.04, 0.045, 0.725 - Math.abs(i - 2) * 0.012, { rx: PI }))],
}
const TORES: Record<string, [string, string]> = { canard: ['#ffd23c', '#fff0b8'], flamant: ['#ff8fb8', '#ffd0e0'], licorne: ['#fffdf8', '#ffb3d1'], requin: ['#7c93a8', '#dfe8ef'] }
/** Un voilier au large, de profil : une grand-voile et un foc bien pointus. */
export function voilierDuLarge(coque: string, voile: string, bande: string): Pieces {
  const bord = (y: number) => 0.02 - 0.6 * ((1.62 - y) / 1.32)
  const triangle = (c: string, ...pts: [number, number][]) => piece(new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), { depth: 0.02, bevelEnabled: false }), c, { x: 0.01, ry: -PI / 2 })
  return [
    bille(coque, 0, 0.06, 0, [0.17, 0.14, 0.6]), bille(bande, 0, 0.13, 0, [0.165, 0.035, 0.585]), boite(0.2, 0.09, 0.32, '#fffdf8', 0, 0.16, -0.05, {}, 0.03), tube(0.012, 0.016, 1.55, '#e4e8ed', 0, 0.14, 0.06, {}, 6),
    ...en('tissu', [// La grand-voile est coupée en trois morceaux bout à bout : posée dessus, la bande clignoterait de loin.
      triangle(voile, [0.02, 0.3], [0.02, 0.62], [bord(0.62), 0.62], [bord(0.3), 0.3]), triangle(bande, [0.02, 0.62], [0.02, 0.84], [bord(0.84), 0.84], [bord(0.62), 0.62]), triangle(voile, [0.02, 0.84], [0.02, 1.62], [bord(0.84), 0.84]), triangle(voile, [0.1, 0.28], [0.1, 1.4], [0.55, 0.24])]),
  ]
}
/** Une bouée gonflable, avec sa tête d'animal devant. */
export const bouee = (id: string): Pieces => [...tore(...TORES[id]), ...tetes[id]()]
/** Une grande étoile dorée posée sur un petit anneau qui flotte : à aller chercher en nageant. */
export const etoileFlottante = (c: string): Pieces => [anneau(0.26, 0.075, c, { rx: PI / 2 }), ...serie(4, (i) => anneau(0.26, 0.078, '#ffffff', { rx: PI / 2, rz: (i * PI) / 2 }, 0.4)), ...serie(5, (i) => { const a = (i / 5) * PI * 2; return bille('#ffd13d', Math.sin(a) * 0.12, 0.44 + Math.cos(a) * 0.12, 0, [0.075, 0.125, 0.055], { rz: -a }) }), bille('#ffe27a', 0, 0.44, 0, [0.12, 0.12, 0.07])]

// ---------- Le sable ----------
export const SABLES = ['#e6c88e', '#f0d8a4', '#d9b87a']
export const tas = (t = 1, graine = 0): Pieces => en('sable', serie(5, (i) => touffe(SABLES[(i + graine) % 3], Math.sin(i * 1.7 + graine) * 0.16 * t, 0.03 * t, Math.cos(i * 1.7 + graine) * 0.14 * t, [0.3 * t, (0.17 + alea(i + graine) * 0.08) * t, 0.27 * t])))
const S = ['#e2bd78', '#efd096', '#d3aa62']
/** Ce que l'on pose sur la plage : les moules du parc, et de plus grands. */
export const MOULES_PLAGE: Moule[] = [
  { id: 'donjon', nom: 'Un donjon', image: 'donjon', pose: 0.98, forme: () => en('sable', [tube(0.36, 0.44, 0.82, S[0], 0, 0, 0, {}, 22), tube(0.42, 0.38, 0.1, S[1], 0, 0.8, 0, {}, 22), ...serie(8, (i) => boite(0.13, 0.15, 0.1, S[1], Math.sin(i * 0.785) * 0.36, 0.89, Math.cos(i * 0.785) * 0.36, { ry: i * 0.785 }, 0.02)), ...[-0.9, 0, 0.9].map((a) => boite(0.09, 0.19, 0.04, '#a97f42', Math.sin(a) * 0.38, 0.48, Math.cos(a) * 0.38, { ry: a }, 0.02)), boite(0.2, 0.3, 0.05, '#a97f42', 0, 0.02, 0.42, {}, 0.05)]) },
  ...MOULES.filter((m) => m.id === 'tour' || m.id === 'mur'),
  { id: 'porte', nom: 'Une porte', image: 'porte', pose: 0.66, forme: () => en('sable', [...[-0.3, 0.3].map((x) => tube(0.13, 0.16, 0.58, S[0], x, 0, 0, {}, 14)), boite(0.66, 0.2, 0.24, S[2], 0, 0.42, 0, {}, 0.05), anneau(0.17, 0.05, S[1], { y: 0.4, z: 0.02 }, PI), ...serie(4, (i) => boite(0.1, 0.09, 0.22, S[1], -0.225 + i * 0.15, 0.6, 0, {}, 0.02)), ...[-0.3, 0.3].map((x) => cone(0.17, 0.24, S[1], x, 0.57, 0))]) },
  ...MOULES.filter((m) => ['pointe', 'drapeau', 'coquillage'].includes(m.id)),
]
/** Un petit bourrelet de sable autour du coin à châteaux. */
export const bourrelet = (l: number, p: number): Pieces => en('sable', serie(54, (i) => {
  const a = (i / 54) * PI * 2
  // Un rectangle très arrondi
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const r = 1 / (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (1 / 6)
  return touffe(SABLES[i % 3], c * r * (l / 2 + 0.05), 0, s * r * (p / 2 + 0.05), [0.24 + alea(i) * 0.1, 0.09 + alea(i + 4) * 0.05, 0.22], { ry: i })
}))
export const seauEtPelle = (): Pieces => [
  tube(0.19, 0.14, 0.3, '#e8483f', 0, 0, 0, {}, 16), tube(0.2, 0.2, 0.035, '#ffc531', 0, 0.28, 0, {}, 16), anneau(0.19, 0.014, '#ffffff', { y: 0.3, rx: 0.9 }, PI), tube(0.17, 0.17, 0.03, '#e6c88e', 0, 0.265, 0, {}, 14),
  tube(0.02, 0.02, 0.4, '#3a8ee6', 0.42, 0.05, 0.05, { rz: PI / 2 - 0.12, y: 0.05 }, 8), bille('#3a8ee6', 0.68, 0.04, 0.05, [0.13, 0.025, 0.09]), bille('#ffc531', 0.2, 0.07, 0.05, [0.04, 0.03, 0.07]),
]

/** Ce que l'on trouve en creusant. */
export const TROUVAILLES: { id: string; forme: () => Pieces }[] = [
  { id: 'coquillage', forme: () => serie(7, (i) => bille(i % 2 ? '#ffd9e2' : '#f59ab4', (i - 3) * 0.055, 0.2 + Math.cos((i - 3) * 0.45) * 0.07, 0, [0.04, 0.16, 0.08], { rz: -(i - 3) * 0.26 })) },
  { id: 'etoile', forme: () => [...serie(5, (i) => { const a = (i / 5) * PI * 2; return bille('#f0803c', Math.sin(a) * 0.15, 0.24 + Math.cos(a) * 0.15, 0, [0.07, 0.15, 0.06], { rz: -a }) }), ...serie(10, (i) => { const a = (i / 5) * PI * 2; const r = i < 5 ? 0.1 : 0.2; return bille('#ffd0a0', Math.sin(a) * r, 0.24 + Math.cos(a) * r, 0.055, 0.018) }), bille('#f0803c', 0, 0.24, 0, [0.1, 0.1, 0.07])] },
  { id: 'crabe', forme: () => [...crabe(), ...pince(-1).map((g) => g.translate(-0.24, 0.2, 0.08)), ...pince(1).map((g) => g.translate(0.24, 0.2, 0.08))] },
  { id: 'piece', forme: () => en('or', [tube(0.19, 0.19, 0.045, '#e8b93f', 0, 0.2, 0, { rx: PI / 2 }, 26), anneau(0.17, 0.022, '#e8c766', { y: 0.22, z: 0.022 }), ...serie(5, (i) => { const a = (i / 5) * PI * 2; return bille('#e8c766', Math.sin(a) * 0.05, 0.22 + Math.cos(a) * 0.05, 0.03, [0.03, 0.055, 0.02], { rz: -a }) })]) },
  { id: 'bague', forme: () => [...en('or', [anneau(0.13, 0.028, '#e8b93f', { y: 0.16 })]), piece(new ConeGeometry(0.1, 0.13, 6), '#4fc3f0', { y: 0.33, rx: PI }), piece(new ConeGeometry(0.1, 0.05, 6), '#a5e6ff', { y: 0.42 })] },
  { id: 'bateau', forme: () => [bille('#e8483f', 0, 0.12, 0, [0.24, 0.1, 0.1]), tube(0.012, 0.012, 0.38, '#8a5a36', 0, 0.14, 0, {}, 6), ...serie(4, (i) => pave(0.17 - i * 0.04, 0.07, 0.015, i % 2 ? '#ffc531' : '#ffffff', 0.09 - i * 0.02, 0.22 + i * 0.07, 0))] },
  { id: 'escargot', forme: () => [...serie(12, (i) => { const a = i * 0.62; const r = 0.15 - i * 0.012; return bille(i % 2 ? '#f0d2a8' : '#c98a5a', Math.cos(a) * r, 0.2 + Math.sin(a) * r, i * 0.004, 0.075 - i * 0.004) }), cone(0.09, 0.14, '#fbe9d0', 0.16, 0.05, 0, { rz: -1.9 })] },
  { id: 'perle', forme: () => [bille('#cbb8d8', 0, 0.09, 0, [0.22, 0.08, 0.17]), bille('#cbb8d8', 0, 0.28, -0.12, [0.22, 0.17, 0.05], { rx: -0.35 }), bille('#fffdf8', 0, 0.2, 0.02, 0.085)] },
]
export const coffre = (): Pieces => [
  ...en('bois', [boite(0.95, 0.42, 0.62, '#a8764a', 0, 0, 0, {}, 0.04)]), ...en('or', [...[-0.34, 0.34].map((x) => boite(0.09, 0.44, 0.65, '#e8b93f', x, 0, 0, {}, 0.02)), boite(0.99, 0.07, 0.66, '#e8b93f', 0, 0.38, 0, {}, 0.02), boite(0.16, 0.18, 0.05, '#e8b93f', 0, 0.26, 0.33, {}, 0.02), ...serie(26, (i) => tube(0.075, 0.075, 0.02, i % 3 ? '#e8b93f' : '#e8c766', (alea(i) - 0.5) * 0.72, 0.42 + alea(i + 9) * 0.1, (alea(i + 5) - 0.5) * 0.42, { rx: alea(i) * 1.2, rz: alea(i + 2) }, 12))]),
  bille('#e8483f', 0.2, 0.52, 0.1, 0.07), bille('#4fc3f0', -0.15, 0.53, 0.05, 0.065), bille('#2fb35c', 0.02, 0.54, -0.1, 0.06), ...en('oeil', serie(9, (i) => bille('#fffdf8', -0.36 + i * 0.035, 0.5 - i * 0.045, 0.3 + (i > 2 ? 0.04 : 0), 0.03))),
]
export const couvercle = (): Pieces => [...en('bois', [tube(0.31, 0.31, 0.95, '#a8764a', 0, -0.475, 0, { rz: PI / 2, y: 0, t: [1, 1, 1] }, 20)]), ...en('or', [-0.34, 0.34].map((x) => tube(0.325, 0.325, 0.09, '#e8b93f', x, 0, 0, { rz: PI / 2, y: 0 }, 20)))]

/** Le grand ballon de plage. */
export const ballon = (): Pieces => [
  ...['#e8483f', '#fffdf8', '#ffc531', '#fffdf8', '#3a8ee6', '#fffdf8'].map((c, i) => piece(new SphereGeometry(0.3, 5, 16, 0, PI / 3), c, { ry: (i * PI) / 3 })), ...[-1, 1].map((s) => bille('#fffdf8', 0, s * 0.29, 0, [0.09, 0.02, 0.09])),
]
/** Pour les objets que l'on regarde des deux côtés, sans lumière : les traces de pas. */
export const matiereTrace = () => new MeshBasicMaterial({ color: '#8f6c3a', transparent: true, opacity: 0.3, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
