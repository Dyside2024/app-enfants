import { ExtrudeGeometry, Shape } from 'three'
import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { anneau, capsule } from '../../appartement/personnages/formes'
import { en } from '../../appartement/personnages/soin'
import { piece } from '../../modules/jeux/course3d/outils'
import { alea, buisson, pave, place, serie, touffe } from '../decor/nature'
import { CANAPE, CHEMINEE, MAISON, MUR, SCENE, TABLE } from './plan'

/* La maison de Papi Guitare et Fanny : une façade de briques qui se soulève quand on entre, et la grande pièce de dessous. */

const PI = Math.PI
const DEBOUT = PI / 2
const { x0, x1, z0, milieu, porte, haut } = MAISON
const [L, P] = [x1 - x0, MUR - z0]
const [BRIQUE, PIERRE, BLEU, ARDOISE] = ['#c56a49', '#f6efe0', '#2f6fae', '#66748a']
/** La hauteur des murs, sous le toit. */
const MURS = 5.7

/** Une fenêtre à petits carreaux et ses volets, posée sur la façade. */
function fenetre(x: number, y: number, l: number, h: number, z = MUR): Pieces {
  return [
    ...en('mur', [boite(l + 0.3, 0.16, 0.2, PIERRE, x, y + h, z + 0.02, {}, 0.02), boite(l + 0.36, 0.12, 0.3, PIERRE, x, y - 0.12, z + 0.06, {}, 0.02)]),
    ...en('ecran', [pave(l, h, 0.06, '#6f93ac', x, y, z)]), ...en('tissu', [-1, 1].map((s) => pave(l * 0.2, h, 0.07, '#fbf7ee', x + s * l * 0.38, y, z))),
    ...en('boisPeint', [...[-0.5, 0, 0.5].map((k) => pave(0.06, h, 0.1, '#ffffff', x + k * l, y, z + 0.01)), ...[0, 0.36, 0.7, 1].map((k) => pave(l, 0.05, 0.1, '#ffffff', x, y + k * (h - 0.05), z + 0.01)), ...[-1, 1].flatMap((s) => [boite(0.46, h + 0.08, 0.06, BLEU, x + s * (l / 2 + 0.3), y - 0.03, z + 0.05, {}, 0.015), ...serie(7, (i) => pave(0.36, 0.04, 0.02, '#4a86c0', x + s * (l / 2 + 0.3), y + 0.1 + (i * (h - 0.15)) / 7, z + 0.085))])]),
  ]
}
const FENETRES: [number, number, number, number][] = [[3.6, 0.95, 1.5, 1.35], [9.6, 0.95, 1.5, 1.35], [2.9, 3.45, 1.1, 1.35], [6.5, 3.45, 1.1, 1.35], [10.1, 3.45, 1.1, 1.35]]
/** La lumière derrière les carreaux, le soir. */
export const vitresAllumees = (): Pieces => FENETRES.map(([x, y, l, h]) => pave(l * 0.56, h - 0.01, 0.07, '#b8641c', x, y + 0.005, MUR))
/** Tout ce qui se soulève : les quatre murs, l'étage et le toit. */
export function facade(): Pieces {
  const rangs = serie(5, (i) => 0.55 + i * 1.12)
  const pignon = new Shape().moveTo(-P / 2, 0).lineTo(0, 2.5).lineTo(P / 2, 0)
  const pente = Math.atan2(2.5, P / 2)
  const versant = Math.hypot(P / 2 + 0.35, 2.75)
  return [
    ...en('brique', [pave(L, MURS, P, BRIQUE, milieu, 0, (z0 + MUR) / 2), piece(new ExtrudeGeometry(pignon, { depth: L, bevelEnabled: false }), BRIQUE, { x: x0, y: MURS, z: (z0 + MUR) / 2, ry: DEBOUT }), ...[3, 10.4].flatMap((x) => [pave(0.7, 2.1, 0.6, '#b85f42', x, MURS + 1.4, 8)])]),
    // Le soubassement et les bandes de pierre blanche
    ...en('mur', [pave(L + 0.1, 0.42, P + 0.1, '#a9a294', milieu, 0, (z0 + MUR) / 2), ...rangs.map((y) => pave(L + 0.03, 0.13, P + 0.03, PIERRE, milieu, y + 0.42, (z0 + MUR) / 2)), ...serie(13, (i) => [-1, 1].map((s) => pave(i % 2 ? 0.5 : 0.34, 0.3, 0.08, PIERRE, s > 0 ? x1 - (i % 2 ? 0.24 : 0.16) : x0 + (i % 2 ? 0.24 : 0.16), 0.42 + i * 0.405, MUR + 0.01))).flat(), pave(L + 0.3, 0.2, P + 0.3, PIERRE, milieu, MURS - 0.1, (z0 + MUR) / 2), ...[3, 10.4].map((x) => pave(0.86, 0.12, 0.76, PIERRE, x, MURS + 3.5, 8))]),
    ...en('brique', [3, 10.4].flatMap((x) => [-0.18, 0.18].map((d) => tube(0.11, 0.13, 0.4, '#d98a5e', x + d, MURS + 3.6, 8, {}, 12)))),
    // Le toit d'ardoises, rang par rang
    ...en('laque', [-1, 1].flatMap((s) => serie(11, (i) => { const k = (i + 0.5) / 11; const d = (1 - k) * versant - 0.0; return pave(L + 0.6, 0.07, versant / 11 + 0.06, ['#66748a', '#6f7d93', '#5f6c82'][i % 3], milieu, MURS + 2.62 - Math.sin(pente) * d + 0.0, (z0 + MUR) / 2 + s * Math.cos(pente) * d, { rx: s * (pente - 0.05) }) }))), ...en('metal', [tube(0.09, 0.09, L + 0.64, '#8e99a8', milieu, MURS + 2.64 - (L + 0.64) / 2, (z0 + MUR) / 2, { rz: DEBOUT }, 10)]),
    // Deux lucarnes
    ...[4.1, 8.9].flatMap((x) => [...en('mur', [pave(1.15, 1.2, 1.6, PIERRE, x, MURS + 0.35, MUR - 1.15)]), ...en('ecran', [pave(0.7, 0.8, 0.05, '#6f93ac', x, MURS + 0.52, MUR - 0.34)]), ...en('boisPeint', [pave(0.05, 0.8, 0.07, '#ffffff', x, MURS + 0.52, MUR - 0.33), pave(0.7, 0.05, 0.07, '#ffffff', x, MURS + 0.95, MUR - 0.33), ...[-1, 1].map((s) => boite(0.92, 0.08, 1.9, ARDOISE, x + s * 0.36, MURS + 1.72, MUR - 1.1, { rz: -s * 0.62 }, 0.02))]), ...en('mur', [tube(0.34, 0.34, 1.5, PIERRE, x, MURS + 0.95, MUR - 1.12, { rx: DEBOUT }, 3)])]),
    ...FENETRES.flatMap((f) => fenetre(...f)),
    // La porte bleue, son hublot et sa marquise
    ...en('mur', [boite(1.9, 0.2, 0.24, PIERRE, porte, 2.42, MUR + 0.03, {}, 0.03), ...[-1, 1].map((s) => pave(0.22, 2.42, 0.18, PIERRE, porte + s * 0.8, 0, MUR + 0.02))]),
    ...en('boisPeint', [boite(1.36, 2.38, 0.1, BLEU, porte, 0.02, MUR + 0.03, {}, 0.02), ...[-0.33, 0.33].map((d) => boite(0.48, 0.85, 0.04, '#3f80bf', porte + d, 0.22, MUR + 0.085, {}, 0.02))]),
    ...en('metal', [tube(0.3, 0.3, 0.06, '#d9b25a', porte, 1.66, MUR + 0.085, { rx: DEBOUT }, 28)]), ...en('ecran', [tube(0.23, 0.23, 0.03, '#bfe0ee', porte, 1.675, MUR + 0.125, { rx: DEBOUT }, 24)]), bille('#f0c04a', porte + 0.5, 1.16, MUR + 0.12, 0.055),
    ...en('laque', [boite(2.3, 0.07, 0.85, ARDOISE, porte, 2.75, MUR + 0.42, { rx: 0.28 }, 0.02)]),
    // L'enseigne : une guitare
    ...en('bois', guitareMur('#d98a3c').map((g) => g.rotateZ(-0.5).translate(porte + 1.55, 2.55, MUR + 0.1))),
    // Une bouée accrochée au mur
    ...bouee(0.3).map((g) => g.translate(porte - 1.6, 2.75, MUR + 0.12)),
  ]
}
export const bouee = (r = 0.3): Pieces => [anneau('#ffffff', r, r * 0.3, {}), ...serie(4, (i) => anneau('#e0342c', r, r * 0.31, { rz: (i * PI) / 2 }, 0.65))]
/** Une guitare debout, vue de face, le manche en haut. */
export const guitareMur = (c: string): Pieces => [
  bille(c, 0, 0, 0, [0.21, 0.2, 0.06]), bille(c, 0, 0.23, 0, [0.155, 0.15, 0.058]), tube(0.06, 0.06, 0.02, '#3a2417', 0, 0.09, 0.055, { rx: DEBOUT }, 20), pave(0.055, 0.62, 0.035, '#6b4226', 0, 0.26, 0.055), pave(0.1, 0.17, 0.035, '#6b4226', 0, 0.86, 0.05), pave(0.13, 0.03, 0.03, '#6b4226', 0, -0.1, 0.055),
  ...serie(3, (i) => pave(0.005, 0.95, 0.005, '#fff6e0', -0.014 + i * 0.014, -0.08, 0.094)), ...serie(4, (i) => bille('#e4e8ed', i < 2 ? -0.065 : 0.065, 0.91 + (i % 2) * 0.07, 0.05, 0.018)),
]

/** Les hortensias devant la maison : de grosses boules bleues, roses et violettes. */
export const hortensias = (): Pieces => [3.6, 9.6].flatMap((x, k) => [
  ...place(buisson(k, 1.1), x - 0.95, 0, MUR + 0.55), ...place(buisson(k + 2, 1.15), x, 0, MUR + 0.55), ...place(buisson(k + 4, 1.1), x + 0.95, 0, MUR + 0.55),
  ...en('petale', serie(17, (i) => { const [dx, dy, dz] = [-1.4 + (i % 9) * 0.35 + alea(i) * 0.12, 0.42 + alea(i + 3 + k) * 0.35, 0.18 + alea(i + 8) * 0.28]; const c = ['#6f8fe0', '#8aa6ee', '#b59ae6', '#f0a6c8'][(i + k) % 4]; return [touffe(c, x + dx, dy, MUR + 0.55 + dz, 0.15), ...serie(5, (q) => pave(0.035, 0.035, 0.02, ['#dfe6ff', '#ffffff'][q % 2], x + dx + Math.sin(q * 1.3) * 0.1, dy + 0.035 + Math.cos(q * 1.3) * 0.06, MUR + 0.55 + dz + 0.115, { rz: q }))] }).flat()),
])

// ---------- L'intérieur ----------
const cadre = (x: number, y: number, l: number, h: number, dedans: Pieces, z = z0 + 0.08): Pieces => [boite(l, h, 0.06, '#fdfaf2', x, y, z, {}, 0.01), ...dedans.map((g) => g.translate(x, y + h / 2, z + 0.035))]
/** Une caisse à musique : l'ampli de Papi Guitare. */
const ampli = (): Pieces => [boite(0.86, 0.72, 0.42, '#2b2c35', 0, 0, 0, {}, 0.04), ...en('tapis', [pave(0.76, 0.48, 0.03, '#8a7a60', 0, 0.06, 0.205)]), pave(0.76, 0.09, 0.03, '#d9c9a0', 0, 0.58, 0.205), ...serie(6, (i) => tube(0.022, 0.022, 0.03, '#2b2c35', -0.3 + i * 0.1, 0.61, 0.23, { rx: DEBOUT }, 10)), bille('#e0342c', 0.3, 0.625, 0.225, 0.018)]
export const piedMicro = (h = 1.12): Pieces => en('metal', [tube(0.018, 0.018, h, '#3a3f4a', 0, 0.03, 0, {}, 8), tube(0.17, 0.19, 0.03, '#2b2c35', 0, 0, 0, {}, 20), capsule('#2b2c35', 0.03, 0.1, { y: h + 0.05, z: 0.02, rx: 1 }), bille('#aeb6c2', 0, h + 0.09, 0.085, 0.055)])
/** La grande pièce : `pieces` est soudé, `lueurs` brille le soir. */
export function interieur(): { pieces: Pieces; lueurs: Pieces } {
  const MURAL = '#f2e7d2'
  const fond = z0 + 0.06
  return {
    pieces: [
      // Les murs : lambris bleu en bas, crème en haut
      ...en('mur', [pave(L, haut, 0.2, MURAL, milieu, 0, z0 - 0.06), pave(0.2, haut, P, '#eadcc3', x0 + 0.04, 0, (z0 + MUR) / 2), pave(0.2, haut, P, '#eadcc3', x1 - 0.04, 0, (z0 + MUR) / 2)]),
      ...en('boisPeint', [pave(L, 0.95, 0.06, '#5b8fbf', milieu, 0, fond), pave(L, 0.06, 0.1, '#fdfaf2', milieu, 0.95, fond + 0.01), ...serie(36, (i) => pave(0.02, 0.9, 0.07, '#4a7dac', x0 + 0.3 + i * 0.3, 0.02, fond)), ...[x0 + 0.16, x1 - 0.16].flatMap((x) => [pave(0.05, 0.95, P, '#5b8fbf', x, 0, (z0 + MUR) / 2), pave(0.08, 0.06, P, '#fdfaf2', x, 0.95, (z0 + MUR) / 2)]), pave(L, 0.1, 0.1, '#fdfaf2', milieu, haut - 0.1, fond)]),
      // ---- Le coin musique ----
      ...['#d98a3c', '#a5452c', '#2f4a6b', '#f0d9a8'].flatMap((c, i) => en('bois', guitareMur(c)).map((g) => g.translate(x0 + 0.75 + i * 0.72, 1.45, fond + 0.08))),
      ...ampli().map((g) => g.translate(1.75, 0, 6.1)), ...en('tapis', [tube(1.75, 1.75, 0.02, '#b5483c', SCENE.x, 0.004, SCENE.z, {}, 48), tube(1.55, 1.55, 0.02, '#f0d9a8', SCENE.x, 0.01, SCENE.z, {}, 48), tube(1.4, 1.4, 0.02, '#2f5f8f', SCENE.x, 0.016, SCENE.z, {}, 48)]),
      // Le meuble à disques
      ...en('bois', [boite(1.8, 0.7, 0.45, '#b98a5b', 3.1, 0, 5.38, {}, 0.03)]), ...serie(28, (i) => pave(0.04, 0.32, 0.36, ['#e0342c', '#2f6fae', '#ffc531', '#2fb380', '#8e6cef', '#fdfaf2'][i % 6], 2.35 + i * 0.054, 0.2, 5.42)), boite(0.5, 0.1, 0.36, '#8a5a36', 3.1, 0.7, 5.38, {}, 0.02), tube(0.15, 0.15, 0.015, '#1d1b22', 3.05, 0.8, 5.38, {}, 24), tube(0.05, 0.05, 0.017, '#e0342c', 3.05, 0.8, 5.38, {}, 14),
      // Le canapé rayé, contre le mur
      ...en('tissu', [boite(0.95, 0.42, 2.1, '#2f5f8f', 0, 0.1, 0, {}, 0.08), boite(0.28, 0.55, 2.1, '#2f5f8f', -0.36, 0.42, 0, { rz: 0.1 }, 0.1), ...[-1, 1].map((s) => boite(0.95, 0.3, 0.26, '#28527d', 0, 0.42, s * 0.95, {}, 0.1)), ...[-0.4, 0.4].map((z) => boite(0.72, 0.16, 0.78, '#f4efe2', 0.1, 0.48, z, {}, 0.07)), boite(0.16, 0.4, 0.42, '#e0342c', -0.16, 0.62, -0.5, { rz: 0.35 }, 0.07), boite(0.16, 0.4, 0.42, '#ffc531', -0.16, 0.62, 0.5, { rz: 0.35 }, 0.07)].map((g) => g.translate(CANAPE.x, 0, CANAPE.z))),
      // ---- La cheminée ----
      ...en('brique', [boite(0.34, 1.2, 0.6, '#c56a49', -0.62, 0, 0, {}, 0.02), boite(0.34, 1.2, 0.6, '#c56a49', 0.62, 0, 0, {}, 0.02), pave(1.58, 0.25, 0.58, '#c56a49', 0, 0.95, 0), pave(1.05, haut - 1.35, 0.4, '#d3785a', 0, 1.35, -0.08)].map((g) => g.translate(CHEMINEE.x, 0, CHEMINEE.z))),
      ...[pave(0.9, 0.95, 0.1, '#3a2f2c', 0, 0, -0.2), ...en('bois', [boite(1.8, 0.1, 0.7, '#8a5a36', 0, 1.2, 0.02, {}, 0.02)]), ...[-0.14, 0.1].map((y, i) => tube(0.07, 0.07, 0.6, '#6b4226', i * 0.06, y - 0.08, 0.05, { rz: DEBOUT + i * 0.2 }, 10))].map((g) => g.translate(CHEMINEE.x, 0, CHEMINEE.z)),
      // Un bateau dans sa bouteille, un phare miniature
      ...en('ecran', [capsule('#bfe0ee', 0.09, 0.28, { x: CHEMINEE.x - 0.45, y: 1.42, z: CHEMINEE.z + 0.05, rz: DEBOUT })]), ...serie(5, (i) => tube(0.055 - i * 0.004, 0.06 - i * 0.004, 0.09, i % 2 ? '#e0342c' : '#fdfaf2', CHEMINEE.x + 0.5, 1.3 + i * 0.09, CHEMINEE.z + 0.05, {}, 14)), cone(0.06, 0.08, '#e0342c', CHEMINEE.x + 0.5, 1.75, CHEMINEE.z + 0.05),
      // ---- La cuisine ----
      ...en('boisPeint', [boite(3.5, 0.85, 0.75, '#f7f2e6', 9.95, 0, 5.52, {}, 0.02), ...serie(5, (i) => [boite(0.6, 0.62, 0.04, '#ffffff', 8.58 + i * 0.68, 0.12, 5.91, {}, 0.02), bille('#d9b25a', 8.76 + i * 0.68, 0.48, 5.95, 0.028)]).flat(), ...serie(3, (i) => boite(0.98, 0.72, 0.36, '#5b8fbf', 8.75 + i * 1.02, 2.05, 5.24, {}, 0.02))]), ...en('bois', [boite(3.56, 0.07, 0.82, '#c79a68', 9.95, 0.85, 5.53, {}, 0.015)]),
      ...serie(24, (i) => pave(0.28, 0.28, 0.02, (i + Math.floor(i / 12)) % 2 ? '#ffffff' : '#8fb8d9', 8.35 + (i % 12) * 0.29, 1.05 + Math.floor(i / 12) * 0.29, fond + 0.06)),
      tube(0.2, 0.18, 0.24, '#e0342c', 9.2, 0.92, 5.5, {}, 20), tube(0.21, 0.21, 0.03, '#b9281f', 9.2, 1.16, 5.5, {}, 20), bille('#2b2c35', 9.2, 1.22, 5.5, 0.03), ...en('metal', [tube(0.26, 0.26, 0.05, '#4b4f58', 9.2, 0.915, 5.5, {}, 20), tube(0.02, 0.02, 0.3, '#d5dae1', 10.3, 0.92, 5.3, {}, 8)]), boite(0.6, 0.02, 0.45, '#d5dae1', 10.3, 0.915, 5.55, {}, 0.01), ...serie(3, (i) => tube(0.09, 0.09, 0.2 + i * 0.05, ['#ffc531', '#2fb380', '#e0342c'][i], 11 + i * 0.2 - 0.05, 0.92, 5.4, {}, 14)),
      ...en('or', [[3.78, 0.7, 5.38], [8.55, 0.92, 5.45]].flatMap(([a, b, c]) => [tube(0.08, 0.1, 0.04, '#d9b25a', a, b, c), tube(0.02, 0.02, 0.24, '#d9b25a', a, b, c, {}, 8)])),
      // La table des crêpes
      ...en('bois', [boite(TABLE.l, 0.08, TABLE.p, '#d3a877', TABLE.x, TABLE.haut - 0.08, TABLE.z, {}, 0.03), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => boite(0.1, TABLE.haut - 0.08, 0.1, '#b98a5b', TABLE.x + s * (TABLE.l / 2 - 0.14), 0, TABLE.z + q * (TABLE.p / 2 - 0.13), {}, 0.02)))]),
      ...en('tissu', [pave(TABLE.l + 0.01, 0.012, 0.5, '#fdfaf2', TABLE.x, TABLE.haut, TABLE.z), ...[-0.2, 0.2].map((d) => pave(TABLE.l + 0.012, 0.016, 0.05, '#e0342c', TABLE.x, TABLE.haut, TABLE.z + d))]),
      // Des tableaux : un voilier, un soleil sur la mer
      ...cadre(7.55, 1.45, 0.8, 0.65, [pave(0.7, 0.55, 0.01, '#9fd6f0', 0, -0.275, 0), pave(0.7, 0.18, 0.02, '#2f6fae', 0, -0.275, 0), pave(0.012, 0.34, 0.03, '#6b4226', 0.02, -0.12, 0), piece(new ExtrudeGeometry(new Shape().moveTo(0, 0).lineTo(0.22, 0).lineTo(0, 0.3), { depth: 0.012, bevelEnabled: false }), '#ffffff', { x: 0.04, y: -0.09, z: 0.004 }), pave(0.32, 0.05, 0.03, '#e0342c', 0.02, -0.16, 0)]),
      ...cadre(4.75, 1.5, 0.7, 0.55, [pave(0.6, 0.45, 0.01, '#ffd9a0', 0, -0.225, 0), tube(0.11, 0.11, 0.014, '#f0803c', 0, 0, -0.002, { rx: DEBOUT }, 20), pave(0.6, 0.17, 0.024, '#3f8fa8', 0, -0.225, 0)]),
      // La longue-vue près du canapé, et une ancre
      ...en('or', [tube(0.045, 0.065, 0.55, '#d9b25a', 1.7, 0.95, 11.25, { rz: 0, rx: -1.1 }, 14)]), ...en('bois', serie(3, (i) => tube(0.018, 0.022, 1.15, '#8a5a36', 1.7 + Math.sin(i * 2.09) * 0.16, 0, 11.3 + Math.cos(i * 2.09) * 0.16, { rx: -Math.cos(i * 2.09) * 0.22, rz: Math.sin(i * 2.09) * 0.22 }, 8))),
    ],
    lueurs: [tube(0.13, 0.2, 0.2, '#ffe2a0', 3.78, 0.93, 5.38, {}, 20), tube(0.13, 0.2, 0.2, '#ffe2a0', 8.55, 1.16, 5.45, {}, 20)],
  }
}
