import { BufferGeometry, Float32BufferAttribute } from 'three'
import { piece, souder } from '../../modules/jeux/course3d/outils'
import { boite } from '../decor/formes'
import { anneau, boule, capsule, cone, deux, perle, rouleau, serie, type Pieces } from '../personnages/formes'

/* Les jouets, posés sur le sol (y = 0) et tournés vers les z positifs. Le ballon et les cubes sont centrés sur leur milieu. */

const COUCHE = Math.PI / 2
export const COULEURS_CUBES = ['#e8483f', '#f2c14e', '#2fb380', '#3a8ee6', '#e85d9e']
export const COULEURS_XYLO = ['#e8483f', '#f0803c', '#f2c14e', '#2fb380', '#3a8ee6', '#8e6cef']

const wagon = (c: string): Pieces => [
  boite(0.17, 0.11, 0.24, c, 0, 0.06, 0, {}, 0.025),
  ...deux((s) => [-0.07, 0.07].map((z) => rouleau('#2b2c35', 0.042, 0.042, 0.025, { x: s * 0.085, y: 0.045, z, rz: COUCHE }))),
]

const FORMES: Record<string, () => Pieces> = {
  ballon: () => [boule('#3a8ee6', 0, 0, 0, 0.2), anneau('#ffffff', 0.196, 0.02, {}), anneau('#ffd23f', 0.196, 0.02, { ry: COUCHE }), boule('#e8483f', 0, 0.185, 0, [0.06, 0.03, 0.06])],
  cube: () => [boite(0.24, 0.24, 0.24, '#ffffff', 0, -0.12, 0, {}, 0.03)],
  voitureRouge: () => voiture('#e8483f'),
  voitureVerte: () => voiture('#2fb380'),
  doudou: () => [
    boule('#d9c0e8', 0, 0.16, 0, [0.13, 0.15, 0.11]), boule('#e8d6f3', 0, 0.38, 0.02, [0.13, 0.12, 0.115]), boule('#fff6fb', 0, 0.15, 0.07, [0.08, 0.09, 0.05]),
    ...deux((s) => [
      boule('#d9c0e8', s * 0.065, 0.57, 0, [0.04, 0.14, 0.03], { rz: -s * 0.22 }), boule('#f7b6d2', s * 0.067, 0.57, 0.02, [0.02, 0.1, 0.02], { rz: -s * 0.22 }), boule('#d9c0e8', s * 0.14, 0.2, 0.05, [0.04, 0.09, 0.04], { rz: s * 0.6 }),
      boule('#d9c0e8', s * 0.075, 0.04, 0.09, [0.05, 0.045, 0.085]), perle('#2b2c35', s * 0.045, 0.4, 0.125, 0.016), perle('#f7b6d2', s * 0.085, 0.36, 0.11, [0.022, 0.014, 0.01]),
    ]),
    perle('#e8709a', 0, 0.37, 0.137, [0.018, 0.012, 0.01]),
  ],
  dino: () => [
    boule('#6fc04f', 0, 0.24, -0.02, [0.14, 0.15, 0.2]), boule('#d8efb0', 0, 0.21, 0.06, [0.1, 0.11, 0.14]), boule('#6fc04f', 0, 0.45, 0.12, [0.11, 0.1, 0.14]), boule('#82d060', 0, 0.42, 0.23, [0.085, 0.06, 0.08]),
    ...deux((s) => [boule('#5dac40', s * 0.09, 0.07, 0, [0.055, 0.09, 0.08]), capsule('#5dac40', 0.022, 0.06, { x: s * 0.13, y: 0.28, z: 0.13, rx: 1.1 }), perle('#ffffff', s * 0.07, 0.5, 0.18, 0.03), perle('#2b2c35', s * 0.074, 0.5, 0.205, 0.016), perle('#3f7f2a', s * 0.03, 0.45, 0.3, 0.008)]),
    cone('#6fc04f', 0.09, 0.32, { y: 0.17, z: -0.28, rx: -1.95 }), ...serie(6, (i) => cone('#f2a93c', 0.035, 0.08, { y: 0.57 - i * 0.055 - i * i * 0.006, z: 0.06 - i * 0.075, rx: -0.25 - i * 0.17 })),
    ...serie(5, (i) => perle('#ffffff', (i - 2) * 0.025, 0.385, 0.29 - Math.abs(i - 2) * 0.012, 0.01)),
  ],
  avionPapier: () => [
    // Deux ailes pliées et la quille dessous, comme une feuille A4.
    ...deux((s) => [papier('#ffffff', [0, 0.1, 0.27], [s * 0.21, 0.13, -0.2], [s * 0.015, 0.1, -0.2]), papier('#ff8f6b', [s * 0.1, 0.119, 0.03], [s * 0.19, 0.133, -0.17], [s * 0.13, 0.123, -0.17])]),
    papier('#cfdde8', [0, 0.1, 0.27], [0, 0.1, -0.2], [0, 0.01, -0.16]),
  ],
  bulles: () => [rouleau('#3a8ee6', 0.085, 0.09, 0.22, { y: 0.11 }), rouleau('#ffffff', 0.092, 0.092, 0.07, { y: 0.11 }), rouleau('#f2c14e', 0.06, 0.06, 0.05, { y: 0.24 }), rouleau('#e85d9e', 0.012, 0.012, 0.22, { x: 0.03, y: 0.33, rz: -0.2 }), anneau('#e85d9e', 0.055, 0.012, { x: 0.065, y: 0.48 })],
  loco: () => [
    boite(0.19, 0.07, 0.34, '#2b2c35', 0, 0.04, 0, {}, 0.02), rouleau('#e8483f', 0.075, 0.075, 0.22, { y: 0.17, z: 0.05, rx: COUCHE }), boite(0.17, 0.2, 0.12, '#e8483f', 0, 0.1, -0.1, {}, 0.02), boite(0.21, 0.03, 0.17, '#f2c14e', 0, 0.3, -0.1, {}, 0.01),
    rouleau('#f2c14e', 0.035, 0.025, 0.1, { y: 0.27, z: 0.11 }), rouleau('#f2c14e', 0.045, 0.045, 0.03, { y: 0.17, z: 0.17, rx: COUCHE }),
    ...deux((s) => [-0.11, 0, 0.11].map((z) => rouleau('#f2c14e', 0.05, 0.05, 0.025, { x: s * 0.1, y: 0.05, z, rz: COUCHE }))),
  ],
  wagonBleu: () => [...wagon('#3a8ee6'), ...serie(5, (i) => perle(COULEURS_CUBES[i], (i - 2) * 0.03, 0.18, ((i % 2) - 0.5) * 0.1, 0.045))],
  wagonVert: () => [...wagon('#2fb380'), boule('#b9793f', 0, 0.22, 0, 0.065), ...deux((s) => [boule('#b9793f', s * 0.045, 0.28, 0, 0.025)])],
  toupie: () => [cone('#3a8ee6', 0.14, 0.16, { y: 0.08, rx: Math.PI }), rouleau('#f2c14e', 0.142, 0.142, 0.035, { y: 0.17 }), cone('#e8483f', 0.14, 0.09, { y: 0.23 }), rouleau('#ffffff', 0.016, 0.016, 0.12, { y: 0.31 }), boule('#ffffff', 0, 0.37, 0, 0.026), ...serie(6, (i) => boule('#ffffff', Math.sin(i * 1.05) * 0.142, 0.17, Math.cos(i * 1.05) * 0.142, 0.022))],
  robot: () => [
    boite(0.24, 0.22, 0.18, '#8fb8d8', 0, 0.1, 0, {}, 0.035), boite(0.2, 0.16, 0.16, '#a9cde6', 0, 0.34, 0, {}, 0.04), rouleau('#5d7285', 0.04, 0.04, 0.04, { y: 0.33 }), boite(0.13, 0.09, 0.02, '#fff7dc', 0, 0.17, 0.09, {}, 0.01),
    rouleau('#5d7285', 0.008, 0.008, 0.08, { y: 0.53 }), boule('#e8483f', 0, 0.58, 0, 0.028), ...['#e8483f', '#ffd23f', '#2fb380'].map((c, i) => perle(c, (i - 1) * 0.036, 0.215, 0.103, 0.013)),
    ...deux((s) => [boite(0.08, 0.1, 0.11, '#5d7285', s * 0.065, 0, 0.01, {}, 0.02), rouleau('#ffffff', 0.04, 0.04, 0.02, { x: s * 0.05, y: 0.43, z: 0.082, rx: COUCHE }), perle('#23232b', s * 0.05, 0.43, 0.095, 0.02), capsule('#5d7285', 0.024, 0.11, { x: s * 0.15, y: 0.2, z: 0.03, rx: -0.5 })]), boite(0.09, 0.018, 0.02, '#e8483f', 0, 0.365, 0.08, {}, 0.006),
  ],
  xylo: () => [
    ...[-1, 1].map((s) => boite(0.78, 0.05, 0.05, '#c98d52', 0, 0, s * 0.11, { ry: s * 0.09 }, 0.015)),
    ...COULEURS_XYLO.map((c, i) => boite(0.1, 0.03, 0.42 - i * 0.035, c, -0.31 + i * 0.124, 0.06, 0, {}, 0.012)),
    capsule('#c98d52', 0.013, 0.3, { x: 0.1, y: 0.11, z: 0.05, rz: 1.35, ry: 0.5 }), boule('#e85d9e', -0.05, 0.13, 0.13, 0.036),
  ],
}

/** Un triangle de papier, visible des deux côtés. */
function papier(c: string, a: number[], b: number[], d: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...d, ...a, ...d, ...b], 3))
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(12), 2))
  g.computeVertexNormals()
  return piece(g, c)
}

function voiture(c: string): Pieces {
  return [
    boite(0.2, 0.09, 0.38, c, 0, 0.05, 0, {}, 0.035), boite(0.16, 0.09, 0.19, c, 0, 0.13, -0.03, {}, 0.035), boite(0.166, 0.055, 0.15, '#bfe6f8', 0, 0.145, -0.03, {}, 0.015), boite(0.06, 0.004, 0.36, '#ffffff', 0, 0.222, -0.0, { rx: 0, t: [1, 1, 0.45] }, 0.001),
    ...deux((s) => [...[-0.115, 0.115].map((z) => rouleau('#2b2c35', 0.052, 0.052, 0.04, { x: s * 0.1, y: 0.052, z, rz: COUCHE })), perle('#fff3b0', s * 0.065, 0.1, 0.187, [0.026, 0.022, 0.012])]),
  ]
}

const faites = new Map<string, ReturnType<typeof souder>>()
export function formeJouet(id: string) {
  let g = faites.get(id)
  if (!g) faites.set(id, (g = souder(FORMES[id]())))
  return g
}

/** L'ovale du circuit : `u` de 0 à 1 fait le tour. */
export const RAILS = { x: 5.75, z: 9.25, l: 0.82, p: 0.5 }
export const surRails = (u: number) => {
  const a = u * Math.PI * 2
  return { x: RAILS.x + Math.sin(a) * RAILS.l, z: RAILS.z + Math.cos(a) * RAILS.p, angle: Math.atan2(Math.cos(a) * RAILS.l, -Math.sin(a) * RAILS.p) }
}
export const formeRails = () =>
  souder([
    ...[-0.06, 0.06].map((d) => anneau('#8d929b', 1, 0.012, { x: RAILS.x, y: 0.045, z: RAILS.z, rx: COUCHE, t: [RAILS.l + d, RAILS.p + d, 1] }, Math.PI * 2, 60)),
    ...serie(30, (i) => {
      const { x, z, angle } = surRails(i / 30)
      return boite(0.22, 0.02, 0.05, '#c98d52', x, 0.018, z, { ry: angle }, 0.006)
    }),
  ])
