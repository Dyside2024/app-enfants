import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, ExtrudeGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, Shape, type MeshStandardMaterial, type Object3D } from 'three'
import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { anneau } from '../../appartement/personnages/formes'
import { en } from '../../appartement/personnages/soin'
import { imagePeinte, piece } from '../../modules/jeux/course3d/outils'
import type { Eclairage } from '../../rendu/eclairage'
import { imageEcume } from '../plage/mer'
import { alea, pave, serie, touffe } from '../decor/nature'
import { EAU, galets, hauteur, JETEE, LARGE, MUR, PENTE, PHARE, PLAGE, PROFOND } from './plan'

/* Le décor de Dieppe : la mer, les bateaux, le phare, les falaises, la vieille ville. La maison est dans maison.ts. */

const PI = Math.PI
const DEBOUT = PI / 2

/** Une nappe de `nx` sur `nz` cases, posée par `ou` et colorée point par point. */
export function nappe(nx: number, nz: number, ou: (u: number, v: number) => [number, number, number], couleur: (x: number, y: number, z: number, v: number) => string, garderUv = false): BufferGeometry {
  const g = new BufferGeometry()
  const p = new Float32Array((nx + 1) * (nz + 1) * 3)
  const uv = new Float32Array((nx + 1) * (nz + 1) * 2)
  const index: number[] = []
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    p.set(ou(i / nx, j / nz), (j * (nx + 1) + i) * 3)
    uv.set([i / nx, j / nz], (j * (nx + 1) + i) * 2)
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1) }
  }
  g.setAttribute('position', new BufferAttribute(p, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  const q = piece(g, '#ffffff')
  const [o, c, w] = [q.getAttribute('position'), q.getAttribute('color'), new BufferAttribute(new Float32Array(index.flatMap((k) => [uv[k * 2], uv[k * 2 + 1]])), 2)]
  if (garderUv) q.setAttribute('uv', w)
  const t = new Color()
  // Une couleur par facette : les bandes d'une coque restent nettes.
  for (let i = 0; i < o.count; i += 3) {
    const m = (lire: (k: number) => number) => (lire(i) + lire(i + 1) + lire(i + 2)) / 3
    t.set(couleur(m((k) => o.getX(k)), m((k) => o.getY(k)), m((k) => o.getZ(k)), m((k) => w.getY(k))))
    for (let k = 0; k < 3; k++) c.setXYZ(i + k, t.r, t.g, t.b)
  }
  return q
}

// ---------- Les bateaux ----------
export interface Peinture { coque: string; bande: string; cabine: string; toit: string }
export const ROUGE_BLEU: Peinture = { coque: '#2458a6', bande: '#e0342c', cabine: '#fbf6ea', toit: '#e0342c' }
/** La coque d'un bateau de pêche, l'avant vers les z positifs : ronde, relevée devant, rouge sombre sous l'eau. */
function coque(L: number, l: number, h: number, p: Peinture): Pieces {
  const large = (u: number) => (l / 2) * (u < 0.5 ? 0.82 + 0.18 * Math.sin(u * PI) : Math.max(0.02, (1 - ((u - 0.5) / 0.5) ** 2.3) ** 0.62))
  const bord = (u: number) => h * (1 + Math.max(0, u - 0.4) ** 1.6 * 1.5 + Math.max(0, 0.18 - u) * 0.5)
  const fond = -0.55
  // Les rangées suivent les bandes : chaque trait de couleur tombe pile sur une arête.
  const [bande, blanc, eau] = [0.22 * h, 0.3 * h, -0.03]
  const niveau = (haut: number, k: number) => k < 2 ? haut - (bande * k) / 2 : k < 3 ? haut - bande + (bande - blanc) * (k - 2) : k < 6 ? haut - blanc + ((eau - haut + blanc) * (k - 3)) / 3 : eau + ((fond - eau) * (k - 6)) / 7
  const point = (u: number, v: number): [number, number, number] => {
    const haut = bord(u)
    const q = Math.min(1, Math.max(0, (niveau(haut, Math.min(v, 1 - v) * 26) - haut) / (fond - haut)))
    const b = Math.asin(q ** (1 / 0.75))
    const a = v < 0.5 ? b : PI - b
    // L'étrave part un peu vers l'avant en montant.
    return [-Math.cos(a) * (Math.abs(Math.cos(a)) ** -0.45 || 0) * large(u) * (1 - q * 0.12), haut + (fond - haut) * q, (u - 0.5) * L - q * u ** 5 * 0.5]
  }
  // Les bandes suivent le bord du bateau.
  const teinte = (_: number, __: number, ___: number, v: number) => {
    const k = Math.min(v, 1 - v) * 26
    return k > 6 ? '#7c2430' : k < 2 ? p.bande : k < 3 ? '#ffffff' : p.coque
  }
  const pont = bord(0.3) - 0.2
  return [
    ...en('laque', [nappe(26, 26, (u, v) => point(u, 1 - v), teinte), nappe(1, 26, (u, v) => { const [x, y, z] = point(0, v); return [x * (1 - u), y, z] }, teinte)]),
    // Le pont et l'intérieur du bord
    ...en('bois', [nappe(22, 6, (u, v) => [(v * 2 - 1) * large(u) * 0.95, pont + Math.max(0, u - 0.45) ** 1.6 * 0.5 * h, (u - 0.5) * L * 0.97], (x) => ['#c9a071', '#bd9263'][Math.abs(Math.round(x * 6)) % 2])]),
    ...en('boisPeint', [-1, 1].flatMap((s) => [
      nappe(22, 1, (u, v) => [s * large(u) * (s < 0 ? 0.93 + v * 0.1 : 1.03 - v * 0.1), bord(u) + 0.015, (u - 0.5) * L], () => '#fdfaf0'),
      nappe(22, 1, (u, v) => [s * large(u) * 0.93, pont - 0.05 + (bord(u) - pont + 0.05) * (s < 0 ? 1 - v : v), (u - 0.5) * L * 0.98], () => '#efe6d2'),
    ])),
  ]
}
/** Un chalutier d'environ `L` de long, avec sa cabine, ses mâts et son treuil. La ligne d'eau est à y = 0. */
export function chalutier(p: Peinture, L = 4.6, numero = 0, charge = true): Pieces {
  const [l, h] = [L * 0.36, L * 0.15]
  const pont = h * 0.86
  const [cl, ch, cz] = [l * 0.56, L * 0.25, L * 0.1]
  const vitre = '#9fd0e6'
  return [
    ...coque(L, l, h, p),
    // La cabine
    ...en('boisPeint', [boite(cl, ch, L * 0.2, p.cabine, 0, pont, cz, {}, 0.05), boite(cl + 0.22, 0.09, L * 0.2 + 0.26, p.toit, 0, pont + ch, cz + 0.02, {}, 0.04), pave(cl + 0.02, 0.09, L * 0.2 + 0.02, p.coque, 0, pont + ch * 0.22, cz), pave(cl * 0.36, ch * 0.72, 0.03, p.coque, 0, pont + 0.03, cz - L * 0.1)]),
    ...en('ecran', [...[-0.27, 0.27].map((k) => pave(cl * 0.4, ch * 0.36, 0.03, vitre, k * cl, pont + ch * 0.5, cz + L * 0.1)), ...[-1, 1].map((s) => pave(0.03, ch * 0.36, L * 0.12, vitre, s * cl * 0.5, pont + ch * 0.5, cz))]),
    // Les mâts, les bras du chalut et les cordages
    ...en('metal', [tube(0.035, 0.05, L * 0.42, '#f0c23c', 0, pont + ch, cz - 0.1, {}, 8), tube(0.03, 0.045, L * 0.44, '#f0c23c', 0, pont, -L * 0.33, {}, 8), ...[-1, 1].map((s) => tube(0.025, 0.03, L * 0.36, '#f0c23c', s * l * 0.17, pont + L * 0.22, -L * 0.33, { rz: -s * 0.75 }, 6))]),
    pave(0.012, 0.012, Math.hypot(L * 0.43, 0.3), '#4b4f58', 0, pont + ch + L * 0.26, -L * 0.125, { rx: -0.32 }), pave(0.012, 0.012, L * 0.5, '#4b4f58', 0, pont + ch + L * 0.2, L * 0.31, { rx: 0.62 }),
    // Le treuil, le filet, les bouées et le fanion
    ...(charge ? [...en('metal', [tube(0.11, 0.11, l * 0.4, '#5d6475', 0, pont + 0.12, -L * 0.13, { rz: DEBOUT }, 14)]), ...serie(9, (i) => touffe(['#3f8f86', '#2f7a74', '#e08a3c'][i % 3], Math.sin(i * 2.4) * l * 0.2, pont + 0.09 + (i % 3) * 0.05, -L * 0.28 + Math.cos(i * 2.4) * 0.2, [0.17, 0.1, 0.15]))] : []),
    ...[-1, 1].flatMap((s) => [bille('#f0803c', s * l * 0.52, h * 0.55, -L * 0.16, [0.09, 0.13, 0.13]), bille('#ffffff', s * l * 0.525, h * 0.55, L * 0.04, [0.09, 0.12, 0.12])]),
    anneau('#ffffff', 0.13, 0.04, { x: cl / 2 + 0.03, y: pont + ch * 0.3, z: cz - L * 0.04, ry: DEBOUT }), ...serie(4, (i) => anneau('#e0342c', 0.13, 0.043, { x: cl / 2 + 0.03, y: pont + ch * 0.3, z: cz - L * 0.04, ry: DEBOUT, rz: (i * PI) / 2 }, 0.6)),
    ...en('toile', [['#2f55a4', 0], ['#ffffff', 1], ['#e0342c', 2]].map(([c, i]) => pave(0.02, 0.2, 0.11, c as string, 0, pont + L * 0.44 - 0.1, -L * 0.33 - 0.09 - (i as number) * 0.11))),
    // Quelques traits blancs, comme une immatriculation
    ...[-1, 1].flatMap((s) => serie(4, (i) => pave(0.02, 0.1, 0.05 + ((i + numero) % 2) * 0.05, '#ffffff', s * l * 0.468, h * 0.52, L * 0.18 + i * 0.13, { ry: -s * 0.16 }))),
  ]
}
/** Un petit canot à rames. */
export const canot = (c: string): Pieces => [...coque(2.3, 0.95, 0.32, { coque: c, bande: '#ffffff', cabine: c, toit: c }), ...en('bois', [-0.45, 0.25].map((z) => boite(0.8, 0.05, 0.2, '#d9b483', 0, 0.27, z, {}, 0.02)))]

// ---------- Le phare et sa jetée ----------
export function phare(): Pieces {
  const { r, balcon: h } = PHARE
  const rayon = (y: number) => r * (1 - (y / h) * 0.34)
  const n = 7
  return [
    ...en('pierre', [tube(r + 0.12, r + 0.2, 0.32, '#cfc7b8', 0, 0, 0, {}, 32)]),
    ...en('laque', [
      ...serie(n, (i) => { const [a, b] = [0.3 + ((h - 0.3) * i) / n, 0.3 + ((h - 0.3) * (i + 1)) / n]; return tube(rayon(b), rayon(a), b - a, i % 2 ? '#e0342c' : '#fdfaf2', 0, a, 0, {}, 40) }),
      tube(rayon(h) + 0.34, rayon(h) + 0.05, 0.22, '#fdfaf2', 0, h - 0.22, 0, {}, 36), tube(rayon(h) + 0.42, rayon(h) + 0.42, 0.07, '#d9d2c4', 0, h, 0, {}, 36),
      tube(0.42, 0.45, 0.3, '#e0342c', 0, h + 0.07, 0, {}, 24), cone(0.62, 0.5, '#e0342c', 0, h + 1.42, 0), bille('#f0c04a', 0, h + 1.98, 0, 0.08), tube(0.56, 0.56, 0.07, '#b9281f', 0, h + 1.36, 0, {}, 28),
    ]),
    ...en('metal', [...serie(8, (i) => tube(0.018, 0.018, 1, '#4b4f58', Math.sin(i * 0.785) * 0.42, h + 0.37, Math.cos(i * 0.785) * 0.42, {}, 6))]),
    ...en('fonte', [...serie(18, (i) => { const a = (i / 18) * PI * 2; return pave(0.022, 0.5, 0.022, '#f6f1e6', Math.sin(a) * (rayon(h) + 0.37), h + 0.07, Math.cos(a) * (rayon(h) + 0.37)) }), ...[0.3, 0.57].map((y) => anneau('#f6f1e6', rayon(h) + 0.37, 0.016, { y: h + y, rx: DEBOUT }))]),
    // La porte et les petites fenêtres
    ...en('boisPeint', [boite(0.56, 1.25, 0.14, '#2458a6', 0, 0.3, r - 0.05, {}, 0.05), boite(0.72, 0.12, 0.2, '#fdfaf2', 0, 1.56, r - 0.07, {}, 0.03)]), bille('#f0c04a', 0.17, 0.92, r + 0.04, 0.035), pave(0.9, 0.12, 0.35, '#cfc7b8', 0, 0.12, r + 0.18), pave(0.9, 0.12, 0.6, '#cfc7b8', 0, 0, r + 0.25),
    ...en('ecran', [2.5, 3.9].map((y) => boite(0.26, 0.4, 0.1, '#5b7f9a', 0, y, rayon(y + 0.2) - 0.03, {}, 0.05))),
  ]
}
/** La lampe du phare, dans sa cage de verre. */
export const lanterne = (): Pieces => [tube(0.17, 0.2, 0.7, '#ffe9a8', 0, PHARE.balcon + 0.45, 0, {}, 18), bille('#fff6d8', 0, PHARE.balcon + 0.85, 0, [0.24, 0.3, 0.24])]
/** Un rayon du phare : un long cône de lumière très léger, clair près de la lampe, qui s'éteint au loin. */
export function rayon(force: number): Mesh<ConeGeometry, MeshBasicMaterial> {
  const g = new ConeGeometry(2.1, 17, 28, 10, true).translate(0, -8.5, 0).rotateX(DEBOUT)
  const p = g.getAttribute('position')
  const c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) c.fill(Math.max(0, 1 + p.getZ(i) / 17) ** 1.4, i * 3, i * 3 + 3)
  g.setAttribute('color', new BufferAttribute(c, 3))
  const o = new Mesh(g, new MeshBasicMaterial({ color: '#ffe9a0', vertexColors: true, transparent: true, opacity: force, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }))
  o.renderOrder = 8
  return o
}
export function jetee(): Pieces {
  const { x0, x1, z0 } = JETEE
  const [l, c] = [x1 - x0, (x0 + x1) / 2]
  const n = Math.round((MUR - z0) / 0.26)
  return [
    ...en('bois', [
      ...serie(n, (i) => pave(l, 0.09, 0.235, ['#b8956a', '#a98659', '#c4a176', '#b08d61'][Math.floor(alea(i) * 4)], c, -0.085, z0 + (i + 0.5) * 0.26)),
      ...serie(6, (i) => [-1, 1].map((s) => tube(0.13, 0.14, 2.1, '#7a5f42', c + s * (l / 2 - 0.1), -1.5, z0 + 0.3 + i * 2.1, {}, 10))).flat(), ...serie(6, (i) => pave(l, 0.18, 0.16, '#8a6b49', c, -0.29, z0 + 0.3 + i * 2.1)),
      ...[-1, 1].map((s) => pave(0.14, 0.2, MUR - z0, '#8a6b49', c + s * (l / 2 - 0.06), -0.27, (MUR + z0) / 2)),
    ]),
    // La rambarde blanche
    ...en('boisPeint', [...[-1, 1].flatMap((s) => [...serie(7, (i) => boite(0.1, 0.85, 0.1, '#fdfaf2', c + s * (l / 2 - 0.08), 0, z0 + 0.2 + i * 1.8, {}, 0.02)), ...[0.4, 0.78].map((y) => boite(0.06, 0.09, 10.9, '#fdfaf2', c + s * (l / 2 - 0.08), y, z0 + 5.55, {}, 0.02))]), ...[0.4, 0.78].map((y) => boite(l - 0.1, 0.09, 0.06, '#fdfaf2', c, y, z0 + 0.12, {}, 0.02))]),
  ]
}

// ---------- Le quai ----------
export const bitte = (): Pieces => en('fonte', [tube(0.13, 0.17, 0.34, '#3a4048', 0, 0, 0, {}, 16), tube(0.2, 0.2, 0.09, '#4b525c', 0, 0.32, 0, {}, 18)])
/** Le mur du quai qui descend dans l'eau, l'échelle et les pneus. */
export const murDuQuai = (): Pieces => [
  ...en('pierre', [pave(JETEE.x0 - 12.9, 1.4, 0.16, '#9c9484', (JETEE.x0 + 12.9) / 2, -1.42, MUR - 0.09), pave(0.16, 1.4, 14, '#9c9484', 13.09, -1.42, 5), pave(0.4, 1.4, 9, '#9c9484', PLAGE.x0 - 0.2, -1.42, 8)]),
  ...en('pierre', serie(24, (i) => touffe(['#8f8a80', '#a39d90', '#7d796f'][i % 3], PLAGE.x0 - 0.05 + alea(i) * 0.4, hauteur(PLAGE.x0, 3 + i * 0.37) - 0.05, 3 + i * 0.37, [0.36, 0.28 + alea(i + 3) * 0.14, 0.3], { ry: i }))),
]
export const casier = (c = '#3f8f86'): Pieces => [boite(0.72, 0.05, 0.5, '#8a6b49', 0, 0, 0, {}, 0.01), ...serie(4, (i) => anneau('#8a6b49', 0.25, 0.018, { x: -0.33 + i * 0.22, y: 0.04, ry: DEBOUT }, PI, 14)), ...serie(5, (i) => { const a = 0.35 + i * 0.61; return pave(0.7, 0.016, 0.016, c, 0, 0.04 + Math.sin(a) * 0.25, Math.cos(a) * 0.25) }), ...serie(14, (i) => pave(0.012, 0.012, 0.26, c, -0.3 + (i % 7) * 0.1, 0.2, i < 7 ? -0.17 : 0.17, { rx: i < 7 ? -0.8 : 0.8 }))]
/** Un tas de filets avec ses flotteurs. */
export const tasDeFilets = (): Pieces => en('tapis', [...serie(22, (i) => touffe(['#3f8f86', '#2f7a74', '#4fa198', '#c9703c'][i % 4], Math.sin(i * 2.4) * 0.66 * Math.sqrt(i / 22), 0.1 + (1 - i / 22) * 0.26, Math.cos(i * 2.4) * 0.42 * Math.sqrt(i / 22), [0.28, 0.15, 0.22])), ...serie(9, (i) => bille(i % 2 ? '#f0803c' : '#fdfaf0', Math.sin(i * 0.7) * 0.75, 0.13 + (i % 3) * 0.09, Math.cos(i * 0.7) * 0.46, [0.1, 0.07, 0.07], { ry: i }))])
export const tonneau = (): Pieces => [...en('bois', [tube(0.27, 0.24, 0.35, '#a5774a', 0, 0.35, 0, {}, 18), tube(0.24, 0.27, 0.35, '#a5774a', 0, 0, 0, { rx: 0 }, 18)]), ...en('metal', [0.12, 0.35, 0.58].map((y) => anneau('#5d6475', y === 0.35 ? 0.275 : 0.265, 0.018, { y, rx: DEBOUT })))]
/** L'étal de la poissonnière : glace, auvent rayé, et trois caisses vides devant. */
export const etal = (): Pieces => [
  ...en('boisPeint', [boite(4, 0.72, 0.95, '#2f6fae', 0, 0, -0.2, {}, 0.04), ...serie(10, (i) => pave(0.05, 0.62, 0.02, '#ffffff', -1.85 + i * 0.41, 0.05, 0.28)), boite(4.1, 0.08, 1.05, '#fdfaf2', 0, 0.72, -0.2, {}, 0.02)]),
  ...serie(44, (i) => touffe(['#eef7fb', '#dcecf4', '#ffffff'][i % 3], -1.9 + alea(i) * 3.8, 0.81, -0.62 + alea(i + 60) * 0.35, [0.12, 0.06, 0.1])),
  ...serie(9, (i) => poissonPlat(['#7fa3bd', '#e88a5a', '#9fb4c4'][i % 3]).slice(0, 4).map((g) => g.scale(0.85, 0.85, 0.85).rotateY(0.25 + alea(i) * 0.3).translate(-1.7 + i * 0.42, 0.88, -0.45))).flat(),
]
export const auventEtal = (): Pieces => [
  ...en('metal', [-1.95, 1.95].flatMap((x) => [tube(0.035, 0.035, 2.35, '#e4e8ed', x, 0, -0.65, {}, 8), tube(0.035, 0.035, 2.05, '#e4e8ed', x, 0, 0.42, {}, 8)])),
  ...en('toile', serie(10, (i) => pave(0.43, 0.04, 1.65, i % 2 ? '#fffdf6' : '#2f6fae', -1.935 + i * 0.43, 2.17, -0.05, { rx: 0.24 }))), ...en('toile', serie(10, (i) => pave(0.43, 0.2, 0.03, i % 2 ? '#fffdf6' : '#2f6fae', -1.935 + i * 0.43, 1.8, 0.75))),
]
/** Une caisse en plastique, ouverte. */
export const caisse = (c: string): Pieces => [boite(0.95, 0.05, 0.62, c, 0, 0, 0, {}, 0.01), ...[-1, 1].flatMap((s) => [boite(0.95, 0.3, 0.05, c, 0, 0, s * 0.3, {}, 0.02), boite(0.05, 0.3, 0.62, c, s * 0.455, 0, 0, {}, 0.02)])]
/** Un poisson couché, la tête vers x positif. */
export const poissonPlat = (c: string): Pieces => [bille(c, 0, 0.05, 0, [0.24, 0.05, 0.1]), bille('#eef3f5', 0.02, 0.045, 0.035, [0.2, 0.045, 0.075]), cone(0.1, 0.13, c, -0.27, -0.015, 0, { rz: -DEBOUT, t: [0.35, 1, 1] }), bille('#ffffff', 0.16, 0.085, 0.03, 0.025), bille('#1b1a22', 0.165, 0.103, 0.032, 0.013)]

export const cabineBlanche = (c: string): Pieces => [
  ...en('boisPeint', [boite(1.55, 1.95, 1.5, '#fdfaf2', 0, 0.1, 0, {}, 0.03), ...serie(8, (i) => pave(0.02, 1.9, 0.02, '#ddd6c8', -0.68 + i * 0.195, 0.12, 0.755)), boite(0.72, 1.55, 0.06, c, 0, 0.12, 0.76, {}, 0.02), ...[-1, 1].map((s) => boite(1.02, 0.08, 1.75, c, s * 0.43, 2.2, 0, { rz: -s * 0.55 }, 0.02)), tube(0.5, 0.5, 0.02, '#fdfaf2', 0, 2.03, 0.735, { rx: DEBOUT }, 3)]),
  bille('#f0c04a', 0.24, 0.85, 0.81, 0.04), pave(1.7, 0.1, 1.6, '#b7966f', 0, 0, 0),
]
/** La tour de galets commencée, sur une grosse pierre plate. */
export const socleGalets = (): Pieces => en('pierre', [touffe('#a9a5a0', 0, 0.02, 0, [0.62, 0.2, 0.5]), touffe('#bab6af', -0.42, 0, 0.3, [0.25, 0.13, 0.2]), touffe('#95918b', 0.46, 0, 0.26, [0.22, 0.12, 0.2])])
export const galet = (c: string, r = 0.3, h = 0.11): BufferGeometry => en('pierre', [bille(c, 0, 0, 0, [r, h, r * 0.8])])[0]

// ---------- Au loin ----------
/** Une falaise de craie, de `a` à `b`, haute de `h` : des couches de silex et de l'herbe dessus. */
export function falaise([x0, z0]: [number, number], [x1, z1]: [number, number], h: (u: number) => number, graine = 0): Pieces {
  const L = Math.hypot(x1 - x0, z1 - z0)
  const [nx, nz] = [(z1 - z0) / L, -(x1 - x0) / L]
  const n = Math.round(L / 1.1)
  const relief = (u: number, y: number) => Math.sin(u * L * 0.75 + graine) * 0.55 + Math.sin(u * L * 2.1 + graine * 2) * 0.3 + Math.sin(y * 1.4 + u * 40) * 0.12
  const base = (u: number, recul: number, y: number): [number, number, number] => [x0 + (x1 - x0) * u + nx * recul, y, z0 + (z1 - z0) * u + nz * recul]
  const blancs = ['#f7f3e8', '#eee8da', '#fbf8ef', '#e9e2d2']
  return [
    ...en('pierre', [nappe(n, 20, (u, w) => { const v = (Math.floor(w * 10 + 0.01) + (Math.round(w * 20) % 2 ? 0.78 : 0)) / 10; const y = -1.4 + (h(u) + 1.4) * (1 - v); return base(u, relief(u, y) - (1 - v) * h(u) * 0.12, y) }, (_, __, ___, v) => (Math.floor(v * 20) % 2 ? '#c3bcae' : blancs[Math.floor(v * 10) % 4]))]),
    nappe(n, 4, (u, v) => { const recul = relief(u, h(u)) - h(u) * 0.12 + 0.12 - (1 - v) * 16; return base(u, recul, h(u) + 0.06 + Math.sin((1 - v) * 2) * 0.8) }, (_, __, ___, v) => ['#7fae58', '#8cba62', '#74a150', '#83b25b'][Math.floor(v * 4)]),
    ...en('pierre', serie(Math.round(L / 1.6), (i) => { const u = (i + 0.5) / Math.round(L / 1.6); const [x, , z] = base(u, relief(u, 0) - 0.5, 0); return touffe(blancs[i % 4], x, EAU + 0.05, z, [0.7 + alea(i + graine), 0.35 + alea(i + 9) * 0.4, 0.6]) })),
  ]
}
/** Une vieille maison du port, vue de loin : briques, bandes claires, ardoises. */
function vieille(i: number, x: number, z: number, l: number, h: number): Pieces {
  const mur = ['#c97a58', '#efe3cb', '#d68e6a', '#e8d2ae', '#b96a50'][i % 5]
  const volet = ['#3f6f9f', '#5f8f7a', '#ffffff', '#8f4a3a'][i % 4]
  const n = Math.max(2, Math.round(l / 0.95))
  return [
    ...en('brique', [pave(l, h, 3, mur, x, -0.2, z)]), ...en('mur', serie(Math.floor(h / 1.3), (e) => pave(l + 0.03, 0.12, 3.03, '#f7efe0', x, 1.15 + e * 1.3, z))),
    ...en('laque', [piece(new ExtrudeGeometry(new Shape().moveTo(-1.75, 0).lineTo(0, 1.6).lineTo(1.75, 0), { depth: l + 0.15, bevelEnabled: false }), ['#5f6b7c', '#6b7787'][i % 2], { x: x - l / 2 - 0.075, y: h - 0.2, z, ry: DEBOUT })]),
    ...serie(Math.floor(h / 1.3), (e) => serie(n, (k) => { const a = x - l / 2 + ((k + 0.5) * l) / n; const y = 0.3 + e * 1.3; return [pave(0.36, 0.66, 0.05, '#56697c', a, y, z + 1.5), ...[-1, 1].map((s) => pave(0.15, 0.7, 0.05, volet, a + s * 0.27, y - 0.02, z + 1.54))] }).flat()).flat(),
    ...en('brique', [pave(0.4, 0.9, 0.5, '#b5654a', x + l * 0.28, h + 0.7, z)]),
  ]
}
/** Tout ce qui est loin et ne bouge pas. */
export function auLoin(): Pieces {
  return [
    // À gauche : la vieille ville, l'église et le château sur sa falaise
    ...serie(6, (i) => vieille(i, 11.2 - i * 3.5, -3.2 - (i % 2) * 0.5, 3.3, 4.4 + alea(i) * 1.4)).flat(), ...serie(5, (i) => vieille(i + 2, -2.4 - i * 3.6, 6.5 + (i % 2) * 0.6, 3.5, 4 + alea(i + 5) * 1.6)).flat(), ...serie(6, (i) => vieille(i + 1, 9 - i * 4.4, -9, 4, 5.6 + alea(i + 8) * 1.6)).flat(),
    ...en('pierre', [boite(2.6, 9.6, 2.6, '#ddd2bd', -3.4, 0, -12.5, {}, 0.05), boite(2.9, 0.3, 2.9, '#efe6d4', -3.4, 9.6, -12.5, {}, 0.04), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => cone(0.24, 1.1, '#efe6d4', -3.4 + s * 1.2, 9.9, -12.5 + q * 1.2)))]), ...serie(2, (i) => pave(0.55, 1.7, 0.06, '#4b5560', -3.9 + i, 7, -11.18)), tube(0.75, 0.75, 0.05, '#fdfaf2', -3.4, 5.5, -11.18, { rx: DEBOUT }, 24),
    ...falaise([6, -58], [-62, -46], (u) => 5.5 + u * 3 + Math.sin(u * 7) * 0.6, 3),
    // Le château, tout en haut
    ...en('pierre', [boite(7, 2.4, 3, '#d8cbb2', -34, 7.6, -55, {}, 0.06), ...[-37.6, -30.4].map((x) => tube(1.15, 1.2, 3.6, '#e4d8c0', x, 7.4, -54, {}, 20))]), ...[-37.6, -30.4].map((x) => cone(1.4, 1.9, '#5f6b7c', x, 11, -54)),
    // À droite : la grande falaise, qui commence au bout de la plage
    ...falaise([57, 4], [66, -38], (u) => 11 - u * 1.5 + Math.sin(u * 9) * 0.7, 1), ...falaise([53.6, 26], [57, 4], (u) => 3 + u * 8, 5),
  ]
}

// ---------- La mer et la plage ----------
const SERRE = (u: number, a: number, b: number, c: number, d: number) => (u < 0.15 ? a + (b - a) * (u / 0.15) ** 0.6 : u > 0.85 ? c + (d - c) * ((u - 0.85) / 0.15) ** 1.7 : b + ((c - b) * (u - 0.15)) / 0.7)
/** La mer : laiteuse et claire près des galets et des falaises, plus profonde au large. */
export function mer(e: Eclairage): { objets: Object3D[]; animer: (t: number) => void } {
  const rive = MUR + EAU / PENTE
  const [nx, nz] = [90, 46]
  const g = nappe(nx, nz, (u, w) => { const v = 1 - w; return [SERRE(u, -150, -4, 60, 210), 0, v > 0.3 ? rive + 5 - ((1 - v) / 0.7) * 26 : rive - 21 - ((0.3 - v) / 0.3) ** 2 * 150] }, () => '#ffffff')
  const p = g.getAttribute('position')
  const rgba = new Float32Array(p.count * 4)
  const [clair, moyen, fonce, t] = [new Color('#b3d3c6'), new Color('#5f9c9e'), new Color('#3b7487'), new Color()]
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)]
    // Loin du bord des galets.
    const plage = Math.max(0, Math.min(1, (x - 35.5) / 4))
    const d = (rive - z) * plage + (1 - plage) * 7
    const k = Math.max(0, Math.min(1, d / 7))
    t.copy(clair).lerp(moyen, Math.min(1, k * 1.5)).lerp(fonce, Math.max(0, Math.min(1, (4 - z) / 24)) * k)
    rgba.set([t.r, t.g, t.b, plage > 0.9 ? Math.max(0, Math.min(1, (d + 0.05) / 1.7)) ** 0.7 : 1], i * 4)
  }
  g.setAttribute('color', new BufferAttribute(rgba, 4))
  g.translate(0, EAU, 0)
  const eau = new Mesh(g, e.matiere('eau', { vertexColors: true, transparent: true, roughness: 0.16, depthWrite: false }))
  eau.receiveShadow = true
  eau.renderOrder = 1

  const ecume = imageEcume()
  // La pente de galets, sous l'eau et au-dessus.
  const [L, P] = [40, 11]
  const image = imagePeinte(1600, 880, (k) => {
    k.scale(1600 / 20, 880 / P)
    k.fillStyle = '#a5a39e'
    k.fillRect(0, 0, 20, P)
    galets(k, 0, 0, 20, P, 11000)
    // Mouillés, donc plus foncés, près de l'eau.
    const o = k.createLinearGradient(0, 0, 0, P)
    const h = (z: number) => (z - (MUR - P)) / P
    o.addColorStop(0, '#2f4a50cc')
    o.addColorStop(h(rive - 1), '#3b4d4faa')
    o.addColorStop(h(rive + 0.7), '#3b454766')
    o.addColorStop(h(rive + 1.3), '#3b454700')
    k.fillStyle = o
    k.fillRect(0, 0, 20, P)
  })
  image.wrapS = RepeatWrapping
  image.repeat.set(L / 20, 1)
  const pente = new PlaneGeometry(L, P).rotateX(-DEBOUT)
  const q = pente.getAttribute('position')
  for (let i = 0; i < q.count; i++) q.setY(i, q.getZ(i) < 0 ? -P * PENTE : 0)
  pente.computeVertexNormals()
  const plage = new Mesh(pente.translate(PLAGE.x0 + L / 2, 0, MUR - P / 2), e.matiere('terrain', { map: image, roughness: 0.85 }))
  plage.receiveShadow = true

  // La terre autour, au-delà du plan.
  const terres = new Mesh(piece(new PlaneGeometry(60, 60), '#b3a898', { x: -29, y: -0.02, z: 20, rx: -DEBOUT }), e.matiere('terrain', { vertexColors: true, roughness: 1 }))
  const secs = imagePeinte(800, 800, (k) => {
    k.scale(80, 80)
    k.fillStyle = '#a9a7a2'
    k.fillRect(0, 0, 10, 10)
    galets(k, 0, 0, 10, 10, 6000)
  })
  secs.wrapS = secs.wrapT = RepeatWrapping
  secs.repeat.set(4, 3)
  const terres2 = new Mesh(new PlaneGeometry(40, 30).rotateX(-DEBOUT).translate(LARGE + 19.5, -0.015, MUR + 15), e.matiere('terrain', { map: secs, roughness: 1 }))
  for (const o of [terres2]) o.receiveShadow = true
  const terres3 = new Mesh(piece(new PlaneGeometry(LARGE + 60, 20), '#c4b498', { x: LARGE / 2, y: -0.025, z: PROFOND + 9, rx: -DEBOUT }), e.matiere('terrain', { vertexColors: true, roughness: 1 }))
  // L'écume va et vient sur les galets.
  const ecumes = serie(2, (i) => {
    const r = nappe(60, 1, (u, v) => { const x = PLAGE.x0 + 0.2 + u * 34; return [x, 0, Math.sin(x * 0.7) * 0.22 + Math.sin(x * 1.9 + i) * 0.1 + (0.5 - v) * 1.1] }, () => '#ffffff', true)
    const w = r.getAttribute('uv')
    for (let k = 0; k < w.count; k++) w.setXY(k, w.getX(k) * 4.2 + i * 0.4, 1 - w.getY(k))
    const o = new Mesh(r, e.matiere('objet', { map: ecume, transparent: true, depthWrite: false, roughness: 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }))
    o.renderOrder = 2
    return o
  })
  return {
    objets: [eau, plage, terres, terres2, terres3, ...ecumes],
    animer: (t) => ecumes.forEach((o, i) => {
      const k = (t / 6 + i / 2) % 1
      const z = rive - 1.6 + 1.75 * (1 - (1 - k) ** 1.8)
      // Au ras de l'eau, puis au ras des galets.
      o.position.set(0, Math.max(EAU, -(MUR - z) * PENTE) + 0.03, z)
      o.rotation.x = z > rive ? PENTE * Math.min(1, (z - rive) * 6) * 0.6 : 0
      ;(o.material as MeshStandardMaterial).opacity = Math.min(1, k * 4, (1 - k) * 2.5) * 0.9
    }),
  }
}
