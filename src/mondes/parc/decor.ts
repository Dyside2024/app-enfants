import { ConeGeometry, DoubleSide, MeshBasicMaterial, type CanvasTexture } from 'three'
import { anneau, bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { imagePeinte, piece } from '../../modules/jeux/course3d/outils'
import { alea, pave, serie, touffe } from '../decor/nature'
import { BALANCOIRE, KIOSQUE, TOBOGGAN } from './plan'

/* Les objets du parc. Les nombres sont en unités du monde ; chaque objet est dessiné autour de son milieu, posé au sol. */

const PI = Math.PI
const OR = '#e8b93f'

// ---------- Le manège ----------
export const PLACES_MANEGE = 8
export const socleManege = (r: number): Pieces => [tube(r + 0.1, r + 0.18, 0.12, '#c9a06a', 0, 0, 0, {}, 48)]
/** Ce qui tourne : le plancher, le mât, les barres et le toit rayé. */
export const plateau = (r: number): Pieces => [
  tube(r, r, 0.12, '#e9cfa0', 0, 0.12, 0, {}, 48), tube(r * 0.72, r * 0.72, 0.02, '#d95f56', 0, 0.24, 0, {}, 40), tube(r * 0.34, r * 0.34, 0.03, '#f6ecd6', 0, 0.24, 0, {}, 32),
  tube(0.52, 0.58, 3.3, '#fbf1dc', 0, 0.2, 0, {}, 16), ...serie(8, (i) => { const a = (i / 8) * PI * 2; return [boite(0.34, 0.75, 0.05, '#a9d9ee', Math.sin(a) * 0.55, 1.35, Math.cos(a) * 0.55, { ry: a }, 0.02), boite(0.4, 0.08, 0.06, OR, Math.sin(a) * 0.55, 2.16, Math.cos(a) * 0.55, { ry: a }, 0.02)] }).flat(),
]
export const barres = (r: number): Pieces => serie(PLACES_MANEGE, (i) => { const a = (i / PLACES_MANEGE) * PI * 2; return tube(0.03, 0.03, 3, OR, Math.sin(a) * r * 0.76, 0.24, Math.cos(a) * r * 0.76, {}, 8) })
export const toitManege = (r: number): Pieces => [
  tube(r, r, 0.04, '#f6d9a8', 0, 3.27, 0, {}, 40),
  ...serie(16, (i) => {
    const a = ((i + 0.5) / 16) * PI * 2
    const c = i % 2 ? '#fdf3df' : '#e0564f'
    return [piece(new ConeGeometry(r * 1.06, 1.15, 2, 1, true, a - PI / 16, PI / 8), c, { y: 3.88 }), boite(r * 0.43, 0.34, 0.06, i % 2 ? '#2f8f9f' : '#fdf3df', Math.sin(a) * (r + 0.05), 3.05, Math.cos(a) * (r + 0.05), { ry: a }, 0.02), bille(OR, Math.sin(a) * (r + 0.09), 3.05, Math.cos(a) * (r + 0.09), 0.06)]
  }).flat(),
  cone(0.5, 0.42, '#e0564f', 0, 4.05, 0), bille(OR, 0, 4.55, 0, 0.13), tube(0.02, 0.02, 0.5, OR, 0, 4.6, 0, {}, 6), pave(0.42, 0.22, 0.02, '#ffc531', 0.22, 4.86, 0),
]
export const ampoules = (r: number): Pieces => serie(16, (i) => { const a = (i / 16) * PI * 2; return bille('#fff0bd', Math.sin(a) * (r + 0.1), 3.22, Math.cos(a) * (r + 0.1), 0.07) })
/** Un cheval de bois, tourné vers les z positifs ; on s'assoit à 0,72 au-dessus de son origine. */
export const chevalDeBois = (c: string, crin: string, selle: string): Pieces => [
  bille(c, 0, 0.5, 0, [0.21, 0.23, 0.42]), bille(c, 0, 0.76, 0.35, [0.12, 0.3, 0.15], { rx: 0.5 }), bille(c, 0, 1.0, 0.53, [0.11, 0.13, 0.23], { rx: 0.35 }), ...[-1, 1].map((s) => cone(0.05, 0.15, c, s * 0.07, 1.08, 0.43)), ...[-1, 1].map((s) => bille('#231a18', s * 0.1, 1.04, 0.55, 0.028)),
  ...serie(5, (i) => bille(crin, 0, 1.08 - i * 0.12, 0.35 - i * 0.055, [0.05, 0.1, 0.08])), ...serie(3, (i) => bille(crin, 0, 0.52 - i * 0.12, -0.44 - i * 0.05, [0.06, 0.12, 0.08])),
  ...[[-0.12, 0.28, -0.7], [0.12, 0.28, -0.9], [-0.12, -0.26, 0.6], [0.12, -0.26, 0.8]].flatMap(([x, z, rx]) => [tube(0.06, 0.05, 0.4, c, x, 0.08, z + Math.sin(rx) * -0.16, { rx }, 8), bille('#3b2a24', x, 0.13, z - Math.sin(rx) * 0.36, 0.06)]),
  bille(selle, 0, 0.7, -0.03, [0.17, 0.05, 0.22]), bille(selle, 0, 0.55, -0.02, [0.222, 0.16, 0.13]), anneau(0.215, 0.018, OR, { y: 0.52, z: 0.2 }),
]
/** Le bras qui tend l'anneau à attraper. */
export const brasAnneau = (): Pieces => [tube(0.05, 0.08, 2.35, '#2f8f9f', 0, 0, 0, {}, 10), bille(OR, 0, 2.4, 0, 0.09), boite(0.06, 0.06, 0.85, '#2f8f9f', 0, 2.2, -0.42, {}, 0.02)]

// ---------- Guignol ----------
export function theatre(): Pieces {
  const [bleu, rouge] = ['#3f63b8', '#d8413c']
  return [
    boite(3.4, 1.05, 1.2, bleu, 0, 0, 0, {}, 0.05), ...serie(5, (i) => bille(OR, -1.3 + i * 0.65, 0.55, 0.61, [0.15, 0.24, 0.03])), boite(3.6, 0.12, 1.4, OR, 0, 1.02, 0.02, {}, 0.03),
    ...[-1.5, 1.5].map((x) => boite(0.42, 1.9, 1, bleu, x, 1.1, 0, {}, 0.04)), boite(3.1, 1.9, 0.08, '#2a3763', 0, 1.1, -0.46), boite(3.9, 0.5, 1.2, bleu, 0, 2.95, 0, {}, 0.08), ...serie(9, (i) => bille(OR, -1.6 + i * 0.4, 2.98, 0.6, [0.2, 0.1, 0.04])),
    cone(0.9, 0.7, rouge, 0, 3.42, 0, { t: [2, 1, 0.7] }), bille(OR, 0, 4.16, 0, 0.12),
    ...[-1, 1].flatMap((s) => serie(4, (i) => bille(i % 2 ? '#c2322f' : rouge, s * (1.27 - i * 0.12), 2.05 - i * 0.01, 0.36, [0.09, 0.95, 0.09]))),
    ...serie(7, (i) => bille(i % 2 ? '#c2322f' : rouge, -1.2 + i * 0.4, 2.86, 0.4, [0.23, 0.18, 0.08])),
  ]
}
/** Une marionnette à gaine : la tête et le haut du costume ; son bas est caché par le théâtre. */
export const MARIONNETTES: { id: string; forme: () => Pieces }[] = [
  { id: 'guignol', forme: () => [...costume('#7a4a2c', '#e0b04a'), ...tete('#f0c8a4'), bille('#2b2026', 0, 0.86, -0.03, [0.27, 0.2, 0.25]), bille('#2b2026', 0, 0.98, 0.06, [0.33, 0.06, 0.24]), bille('#e0564f', 0, 0.93, 0.18, [0.14, 0.04, 0.05]), bille('#2b2026', -0.02, 0.62, -0.28, [0.06, 0.2, 0.06])] },
  { id: 'loup', forme: () => [...costume('#5d6475', '#e8483f'), bille('#7d8596', 0, 0.68, 0, [0.27, 0.26, 0.25]), bille('#99a1b1', 0, 0.6, 0.24, [0.13, 0.1, 0.22]), bille('#1d1b29', 0, 0.65, 0.45, 0.055), ...yeux(0.72, 0.21), ...[-1, 1].flatMap((s) => [cone(0.1, 0.24, '#7d8596', s * 0.17, 0.82, -0.02, { rz: -s * 0.2 }), cone(0.03, 0.07, '#ffffff', s * 0.06, 0.47, 0.36, { rx: PI })])] },
  { id: 'gendarme', forme: () => [...costume('#2c4f9e', '#ffffff'), ...tete('#edbd9b'), boite(0.72, 0.26, 0.12, '#1f2f63', 0, 0.86, 0.06, {}, 0.05), boite(0.66, 0.05, 0.13, OR, 0, 0.86, 0.065, {}, 0.02), ...[-1, 1].map((s) => bille('#4a2f1c', s * 0.08, 0.6, 0.25, [0.1, 0.035, 0.03], { rz: -s * 0.3 }))] },
  { id: 'princesse', forme: () => [...costume('#e85d9e', '#ffffff'), ...tete('#a8714a'), bille('#33201a', 0, 0.76, -0.07, [0.29, 0.27, 0.23]), ...[-1, 1].map((s) => bille('#33201a', s * 0.24, 0.52, -0.04, [0.08, 0.24, 0.1])), tube(0.17, 0.15, 0.09, OR, 0, 0.95, 0.02, {}, 14), ...serie(5, (i) => cone(0.04, 0.1, OR, Math.sin(i * 1.256) * 0.15, 1.02, 0.02 + Math.cos(i * 1.256) * 0.15))] },
  { id: 'crocodile', forme: () => [...costume('#3f8f4f', '#ffd84d'), bille('#5fb05a', 0, 0.68, 0, [0.24, 0.2, 0.24]), bille('#5fb05a', 0, 0.68, 0.32, [0.16, 0.07, 0.3]), bille('#4d9a4c', 0, 0.55, 0.28, [0.14, 0.05, 0.26], { rx: 0.15 }), ...[-1, 1].flatMap((s) => [bille('#ffffff', s * 0.11, 0.86, 0.08, 0.075), bille('#1d1b29', s * 0.11, 0.87, 0.145, 0.035), ...serie(4, (i) => cone(0.022, 0.05, '#ffffff', s * 0.12, 0.6, 0.2 + i * 0.09, { rx: PI }))])] },
]
const yeux = (y: number, z: number): Pieces => [-1, 1].flatMap((s) => [bille('#ffffff', s * 0.1, y, z, [0.06, 0.07, 0.04]), bille('#1d1b29', s * 0.1, y, z + 0.035, 0.032)])
const tete = (c: string): Pieces => [bille(c, 0, 0.68, 0, [0.25, 0.27, 0.24]), bille('#e8685a', 0, 0.66, 0.25, 0.055), ...yeux(0.74, 0.2), ...[-1, 1].map((s) => bille('#ee9a86', s * 0.15, 0.62, 0.18, [0.05, 0.04, 0.03])), anneau(0.07, 0.014, '#a8433c', { y: 0.58, z: 0.225, rz: PI }, PI)]
const costume = (c: string, col: string): Pieces => [cone(0.36, 0.75, c, 0, -0.25, 0), bille(col, 0, 0.42, 0.02, [0.17, 0.06, 0.16]), ...[-1, 1].flatMap((s) => [tube(0.07, 0.1, 0.32, c, s * 0.22, 0.12, 0.08, { rz: s * 1.1, rx: 0.4 }, 10), bille('#f6e6cf', s * 0.37, 0.36, 0.16, 0.07)]), ...serie(2, (i) => bille('#ffffff', 0, 0.12 + i * 0.13, 0.24 - i * 0.05, 0.03))]
export const petitBanc = (l: number): Pieces => [boite(l, 0.08, 0.34, '#d8413c', 0, 0.36, 0, {}, 0.03), ...[-1, 0, 1].map((s) => boite(0.09, 0.37, 0.28, '#8a5a36', s * (l / 2 - 0.25), 0, 0, {}, 0.02))]

// ---------- Le kiosque à musique ----------
export function kiosque(): { bas: Pieces; haut: Pieces } {
  const { r } = KIOSQUE
  const coins = serie(8, (i) => ((i + 0.5) / 8) * PI * 2)
  return {
    bas: [
      tube(r, r + 0.08, 0.34, '#d9cdb4', 0, 0, 0, {}, 8).rotateY(PI / 8), tube(r - 0.12, r - 0.12, 0.04, '#c99a63', 0, 0.33, 0, {}, 8).rotateY(PI / 8), boite(1.3, 0.17, 0.4, '#cbbd9f', 0, 0, r + 0.02, {}, 0.02),
      ...coins.map((a) => tube(0.05, 0.06, 2.6, '#2f6b4a', Math.sin(a) * (r - 0.18), 0.34, Math.cos(a) * (r - 0.18), {}, 8)),
      // La balustrade, ouverte devant
      ...serie(8, (i) => i).filter((i) => i !== 0).flatMap((i) => { const a = (i / 8) * PI * 2; const d = (r - 0.18) * Math.cos(PI / 8); const l = 2 * (r - 0.18) * Math.sin(PI / 8); return [0.4, 0.85].map((y) => boite(l, 0.05, 0.05, '#3f8a5f', Math.sin(a) * d, y + 0.1, Math.cos(a) * d, { ry: a }, 0.01)).concat(serie(5, (k) => { const u = (k - 2) * (l / 5.5); return pave(0.03, 0.45, 0.03, '#3f8a5f', Math.sin(a) * d + Math.cos(a) * u, 0.5, Math.cos(a) * d - Math.sin(a) * u) })) }),
    ],
    haut: [
      ...serie(8, (i) => { const a = (i / 8) * PI * 2; return [piece(new ConeGeometry(r * 1.12, 0.95, 1, 1, true, a - PI / 8, PI / 4), i % 2 ? '#5b8f8a' : '#6ba39b', { y: 3.5 }), boite(r * 0.83, 0.22, 0.06, '#f4ead2', Math.sin(a) * r * 0.97, 2.84, Math.cos(a) * r * 0.97, { ry: a }, 0.02)] }).flat(), tube(r, r, 0.04, '#efe3cb', 0, 3.02, 0, {}, 8).rotateY(PI / 8),
      cone(0.32, 0.6, '#4a7a75', 0, 3.7, 0), bille(OR, 0, 4.36, 0, 0.1),
    ],
  }
}

// ---------- L'eau ----------
export const bordBassin = (r: number): Pieces => serie(12, (i) => { const a = ((i + 0.5) / 12) * PI * 2; const l = 2 * (r + 0.12) * Math.tan(PI / 12); return [boite(l + 0.05, 0.34, 0.34, '#e6dcc4', Math.sin(a) * (r + 0.12), 0, Math.cos(a) * (r + 0.12), { ry: a }, 0.05), boite(l + 0.1, 0.08, 0.44, '#f2ead6', Math.sin(a) * (r + 0.12), 0.32, Math.cos(a) * (r + 0.12), { ry: a }, 0.03)] }).flat()
export const imageEau = (): CanvasTexture => imagePeinte(512, 512, (ctx) => {
  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 256)
  g.addColorStop(0, '#58b4dd')
  g.addColorStop(1, '#86d3ea')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)
  ctx.strokeStyle = '#ffffff70'
  ctx.lineCap = 'round'
  for (let i = 0; i < 60; i++) {
    const [x, y, l] = [alea(i) * 512, alea(i + 70) * 512, 12 + alea(i + 9) * 26]
    ctx.lineWidth = 2 + alea(i + 3) * 3
    ctx.beginPath()
    ctx.moveTo(x - l, y)
    ctx.quadraticCurveTo(x, y - 7, x + l, y)
    ctx.stroke()
  }
})
export const matiereOnde = () => new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide })
/** Un voilier de bois, tourné vers les z positifs. */
export const voilier = (coque: string, voile: string): Pieces => [
  bille(coque, 0, 0.08, 0, [0.17, 0.13, 0.42]), boite(0.27, 0.05, 0.62, '#e0b878', 0, 0.15, -0.02, {}, 0.04), tube(0.017, 0.02, 0.95, '#8a5a36', 0, 0.18, 0.02, {}, 6), boite(0.02, 0.02, 0.44, '#8a5a36', 0, 0.3, -0.18, {}, 0.005),
  ...serie(7, (i) => pave(0.02, 0.11, 0.42 * (1 - i / 7.5), i % 2 ? voile : '#ffffff', 0, 0.35 + i * 0.105, -0.01 - 0.21 * (1 - i / 7.5))), ...serie(5, (i) => pave(0.02, 0.11, 0.26 * (1 - i / 5.5), '#fff8e8', 0, 0.35 + i * 0.105, 0.06 + 0.13 * (1 - i / 5.5))), pave(0.02, 0.08, 0.14, coque, 0, 1.08, -0.05),
]
export function canard(t: number, corps: string, tete: string): { corps: Pieces; tete: Pieces } {
  return {
    corps: [bille(corps, 0, 0.09 * t, 0, [0.17 * t, 0.14 * t, 0.26 * t]), bille(corps, 0, 0.17 * t, -0.24 * t, [0.08 * t, 0.06 * t, 0.12 * t], { rx: 0.6 }), ...[-1, 1].map((s) => bille(corps, s * 0.14 * t, 0.13 * t, -0.03 * t, [0.05 * t, 0.09 * t, 0.18 * t]))],
    tete: [tube(0.055 * t, 0.08 * t, 0.18 * t, tete, 0, 0, 0, {}, 10), bille(tete, 0, 0.22 * t, 0.03 * t, 0.105 * t), bille('#f0a030', 0, 0.2 * t, 0.16 * t, [0.05 * t, 0.025 * t, 0.075 * t]), ...[-1, 1].map((s) => bille('#1b1410', s * 0.075 * t, 0.25 * t, 0.09 * t, 0.019 * t))],
  }
}

// ---------- Les jeux ----------
export function toboggan(): Pieces {
  const { x, haut, fin } = TOBOGGAN
  const [bleu, rouge, jaune] = ['#2f7fc4', '#e8483f', '#ffc531']
  const [x0, x1] = [x + 1.3, fin - 0.55]
  const l = Math.hypot(x1 - x0, haut - 0.25)
  const pente = Math.atan2(haut - 0.25, x1 - x0)
  const [mx, my] = [(x0 + x1) / 2 - x, (haut + 0.25) / 2]
  return [
    // L'échelle
    ...[-0.36, 0.36].map((z) => boite(0.09, haut + 0.15, 0.09, bleu, 0.15, 0, z, { rz: -0.2 }, 0.03)), ...serie(6, (i) => boite(0.12, 0.05, 0.74, jaune, -0.08 + i * 0.062, 0.22 + i * 0.29, 0, {}, 0.02)),
    // La plateforme et son petit toit
    boite(1, 0.1, 0.95, jaune, 0.85, haut - 0.1, 0, {}, 0.03), ...[[0.42, -0.42], [0.42, 0.42], [1.28, -0.42], [1.28, 0.42]].map(([a, z]) => boite(0.09, haut + 1.55, 0.09, bleu, a, 0, z, {}, 0.03)), ...[-0.42, 0.42].map((z) => boite(0.86, 0.5, 0.05, rouge, 0.85, haut + 0.05, z, {}, 0.03)),
    ...[-1, 1].map((s) => boite(1.15, 0.07, 0.78, s > 0 ? rouge : '#d63b34', 0.85, haut + 1.66, s * 0.3, { rx: s * 0.62 }, 0.03)),
    // La glissière
    boite(l, 0.06, 0.66, '#dfe6ef', mx, my - 0.03, 0, { rz: -pente }, 0.02), ...[-0.35, 0.35].map((z) => boite(l, 0.2, 0.07, rouge, mx, my - 0.02, z, { rz: -pente }, 0.03)), boite(0.75, 0.06, 0.66, '#dfe6ef', x1 - x + 0.3, 0.21, 0, {}, 0.02), ...[-0.35, 0.35].map((z) => boite(0.75, 0.2, 0.07, rouge, x1 - x + 0.3, 0.2, z, {}, 0.03)), boite(0.1, 0.25, 0.6, bleu, x1 - x + 0.3, 0, 0, {}, 0.02), boite(0.1, haut * 0.5, 0.5, bleu, mx, 0, 0, {}, 0.02),
  ]
}
export function portique(): Pieces {
  const h = BALANCOIRE.haut
  return [tube(0.07, 0.07, 4.3, '#2f8f9f', 0, h - 2.15, 0, { rz: PI / 2 }, 12), ...[-2.05, 2.05].flatMap((x) => [-1, 1].map((s) => tube(0.06, 0.07, h + 0.12, '#2f8f9f', x, -0.03, s * 0.42, { rx: -s * 0.31 }, 10))), ...[-2.05, 2.05].map((x) => bille('#ffc531', x, h, 0, 0.12))]
}
/** Une balançoire, accrochée en haut (y = 0 est la barre). */
export const nacelle = (c: string): Pieces => [...[-0.3, 0.3].map((x) => tube(0.018, 0.018, BALANCOIRE.haut - 0.55, '#8d95a8', x, 0.55 - BALANCOIRE.haut, 0, {}, 6)), boite(0.72, 0.07, 0.34, c, 0, 0.48 - BALANCOIRE.haut, 0, {}, 0.03)]
export const cadreSable = (l: number, p: number): Pieces => [
  boite(l, 0.16, p, '#f2d79a', 0, 0, 0, {}, 0.05), ...[-1, 1].flatMap((s) => [boite(l + 0.3, 0.27, 0.2, '#c98d52', 0, 0, s * (p / 2), {}, 0.05), boite(0.2, 0.27, p + 0.3, '#c98d52', s * (l / 2), 0, 0, {}, 0.05)]),
  ...serie(9, (i) => touffe('#ecd08e', (alea(i) - 0.5) * (l - 1), 0.13, (alea(i + 20) - 0.5) * (p - 1), [0.5, 0.07, 0.4])),
]
export const seau = (): Pieces => [tube(0.17, 0.12, 0.26, '#e8483f', 0, 0, 0, {}, 14), anneau(0.17, 0.014, '#ffffff', { y: 0.25, rx: 0.9 }, PI), tube(0.175, 0.175, 0.03, '#ffffff', 0, 0.24, 0, {}, 14)]
export const trampoline = (): Pieces => [
  anneau(1, 0.14, '#3a8ee6', { y: 0.42, rx: PI / 2, t: [1, 1, 0.6] }), ...serie(8, (i) => { const a = (i / 8) * PI * 2; return tube(0.04, 0.04, 0.42, '#5d6475', Math.sin(a) * 0.98, 0, Math.cos(a) * 0.98, {}, 6) }), ...serie(20, (i) => { const a = (i / 20) * PI * 2; return pave(0.03, 0.02, 0.16, '#c3c8d0', Math.sin(a) * 0.86, 0.42, Math.cos(a) * 0.86, { ry: a }) }),
]
export const toile = (): Pieces => [tube(0.82, 0.82, 0.03, '#2f2b45', 0, 0, 0, {}, 28), anneau(0.42, 0.02, '#ffc531', { y: 0.03, rx: PI / 2 })]

// ---------- Le glacier ----------
export const PARFUMS: { id: string; nom: string; couleur: string }[] = [
  { id: 'fraise', nom: 'Fraise', couleur: '#f58fae' }, { id: 'chocolat', nom: 'Chocolat', couleur: '#7a4a2c' }, { id: 'vanille', nom: 'Vanille', couleur: '#fbe3a0' }, { id: 'pistache', nom: 'Pistache', couleur: '#a9d27c' }, { id: 'myrtille', nom: 'Myrtille', couleur: '#8f7fd6' }, { id: 'mangue', nom: 'Mangue', couleur: '#ffb03a' },
]
export const chariot = (): Pieces => [
  boite(2.5, 0.85, 0.85, '#fdf3df', 0, 0.22, 0, {}, 0.08), ...serie(6, (i) => pave(0.2, 0.7, 0.02, '#f39ab5', -1.05 + i * 0.42, 0.3, 0.43)), boite(2.65, 0.08, 1, '#f39ab5', 0, 1.05, 0, {}, 0.03), ...PARFUMS.map((p, i) => [tube(0.15, 0.15, 0.06, '#c3c8d0', -1.0 + i * 0.4, 1.12, -0.12, {}, 14), bille(p.couleur, -1.0 + i * 0.4, 1.17, -0.12, [0.13, 0.07, 0.13])]).flat(),
  ...[-0.85, 0.85].flatMap((x) => [anneau(0.28, 0.04, '#8a5a36', { x, y: 0.3, z: 0.47 }), ...serie(4, (i) => boite(0.54, 0.03, 0.03, '#8a5a36', x, 0.285, 0.47, { rz: (i * PI) / 4 }, 0.01))]),
  ...[-1.15, 1.15].map((x) => tube(0.04, 0.04, 1.5, '#ffffff', x, 1.1, -0.38, {}, 8)),
]
export const auvent = (): Pieces => [...serie(9, (i) => [boite(0.32, 0.05, 1.3, i % 2 ? '#ffffff' : '#f07f9f', -1.28 + i * 0.32, 2.5, 0.05, { rx: 0.24 }, 0.01), bille(i % 2 ? '#ffffff' : '#f07f9f', -1.28 + i * 0.32, 2.35, 0.7, [0.16, 0.1, 0.03])]).flat(), cone(0.2, 0.6, '#e0a75e', 0, 2.72, -0.1, { rx: PI }), bille('#f58fae', 0, 3.38, -0.1, 0.23), bille('#fbe3a0', 0, 3.65, -0.1, 0.18), bille('#e8483f', 0, 3.86, -0.1, 0.06)]
