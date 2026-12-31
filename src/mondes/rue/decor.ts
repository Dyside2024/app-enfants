import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { anneau, capsule, rouleau } from '../../appartement/personnages/formes'
import { alea, pave, serie, touffe } from '../decor/nature'
import type { ImageId } from '../images'
import { baguette, brioche, croissant, grosGateau, marteau, patisserie, pot, scie, tarte } from './objets'
import { PLAFOND, type LieuId } from './plan'

/*
 * L'intérieur des sept lieux, vu par-dessus la façade ouverte. `x` part du milieu du lieu, le mur du fond est en z = 0.
 * Ce qui bouge pendant les activités est dans les jeux, pas ici.
 */

export interface Interieur {
  pieces: Pieces
  /** Ce qui brille le soir. */
  lueurs: Pieces
  /** Des images accrochées : quoi, taille, où. */
  plaques: [ImageId, number, number, number, number][]
}
const PI = Math.PI
const DEBOUT = PI / 2
const LAITON = '#d9b25a'

/** Les murs : la peinture en haut, le soubassement en bas, une corniche. */
function murs(l: number, haut: string, bas: string, liste: string, h = 0.95, profond = 6.9): Pieces {
  const H = PLAFOND
  return [
    pave(l, H, 0.16, haut, 0, 0, 0.04), pave(l, h, 0.05, bas, 0, 0, 0.145), pave(l, 0.07, 0.1, liste, 0, h, 0.15), pave(l, 0.12, 0.07, liste, 0, 0, 0.17), pave(l, 0.16, 0.2, '#fbf4e4', 0, H - 0.1, 0.1), pave(l + 0.1, 0.1, 0.34, '#efe4cc', 0, H + 0.06, 0.05),
    ...[-1, 1].flatMap((s) => {
      const X = s * (l / 2 - 0.05)
      return [pave(0.1, H, profond, haut, X, 0, profond / 2), pave(0.05, h, profond, bas, X - s * 0.06, 0, profond / 2), pave(0.09, 0.07, profond, liste, X - s * 0.06, h, profond / 2), pave(0.07, 0.12, profond, liste, X - s * 0.08, 0, profond / 2), pave(0.24, 0.1, profond, '#efe4cc', X, H + 0.06, profond / 2)]
    }),
  ]
}
/** Une étagère murale à plusieurs planches. */
const etagere = (x: number, l: number, ys: number[], c: string, z = 0.38, p = 0.42): Pieces => [
  ...ys.map((y) => boite(l, 0.05, p, c, x, y, z, {}, 0.015)), ...[-1, 1].map((s) => pave(0.06, Math.max(...ys) + 0.45, p, c, x + s * (l / 2 - 0.03), 0, z)), pave(l, Math.max(...ys) + 0.45, 0.03, c, x, 0, z - p / 2 + 0.02),
]
const suspension = (x: number, z: number, c: string, y = 2.95): [Pieces, Pieces] => [[pave(0.02, 1.4, 0.02, '#3a3a40', x, y + 0.3, z), cone(0.3, 0.26, c, x, y + 0.08, z)], [bille('#fff0c8', x, y + 0.07, z, [0.17, 0.1, 0.17])]]
const plante = (x: number, z: number, t = 1, c = '#cf7d55'): Pieces => [tube(0.24 * t, 0.17 * t, 0.36 * t, c, x, 0, z), ...serie(13, (i) => touffe(['#4f9d5b', '#6cb35e', '#3f8a4e'][i % 3], x + Math.sin(i * 2.4) * 0.22 * t, (0.5 + alea(i) * 0.55) * t, z + Math.cos(i * 2.4) * 0.2 * t, [0.1 * t, 0.2 * t, 0.1 * t], { rz: Math.sin(i * 2.4) * -0.5 }))]
const tapis = (x: number, z: number, l: number, p: number, c: string, bord: string): Pieces => [pave(l, 0.015, p, bord, x, 0.005, z), pave(l - 0.16, 0.02, p - 0.16, c, x, 0.006, z)]
const comptoir = (x: number, z: number, l: number, corps: string, dessus: string, moulure: string, h = 0.82, p = 0.62): Pieces => [
  boite(l, h, p, corps, x, 0, z, {}, 0.03), boite(l + 0.14, 0.07, p + 0.14, dessus, x, h, z, {}, 0.03), pave(l + 0.04, 0.1, p + 0.04, moulure, x, 0, z), ...serie(Math.round(l / 0.75), (i) => { const n = Math.round(l / 0.75); const L = l / n; return boite(L - 0.16, h - 0.32, 0.04, moulure, x - l / 2 + (i + 0.5) * L, 0.18, z + p / 2, {}, 0.02) }),
]
/** Une caisse enregistreuse à l'ancienne. */
const caisse = (x: number, y: number, z: number, c = '#8f2f2c'): Pieces => [boite(0.42, 0.18, 0.38, c, x, y, z, {}, 0.04), boite(0.36, 0.2, 0.2, c, x, y + 0.16, z - 0.06, { rx: -0.3 }, 0.04), pave(0.26, 0.1, 0.02, '#d8f0dc', x, y + 0.25, z + 0.05, { rx: -0.3 }), ...serie(9, (i) => bille('#fff3dc', x - 0.1 + (i % 3) * 0.1, y + 0.19, z + 0.08 + Math.floor(i / 3) * 0.05, 0.024))]

type Dessin = Omit<Interieur, 'pieces'> & { pieces: (Pieces | Pieces[number])[] }
const INTERIEURS: Record<LieuId, () => Dessin> = {
  // ---------- La maison : le hall de l'immeuble ----------
  maison: () => {
    const [a, b] = suspension(-0.85, 1.2, '#c2a45c')
    return {
      pieces: [
        ...murs(8.9, '#f4e6cf', '#c98f56', '#a86f3a', 1.15),
        // Les boiseries
        ...serie(12, (i) => pave(0.03, 1.1, 0.03, '#a86f3a', -4.2 + i * 0.44, 0.05, 0.18)),
        // L'ascenseur : une vraie cabine, avec son miroir. Les portes et les lumières sont posées par le jeu.
        boite(1.9, 0.06, 1.24, '#5a3f28', 2.7, 0, 0.63, {}, 0.02), pave(1.7, 0.015, 1.06, '#a8433a', 2.7, 0.055, 0.68), pave(1.74, 2.6, 0.04, '#c98f56', 2.7, 0.05, 0.21), pave(1.1, 1.15, 0.02, '#cfe6f0', 2.7, 1.05, 0.24), ...[-1, 1].flatMap((s) => [boite(0.1, 2.72, 1.2, '#8d6a3a', 2.7 + s * 0.9, 0, 0.63, {}, 0.02), boite(0.24, 2.4, 0.1, '#8d6a3a', 2.7 + s * 0.83, 0, 1.24, {}, 0.02)]),
        rouleau(LAITON, 0.025, 0.025, 1.5, { x: 2.7, y: 0.92, z: 0.3, rz: DEBOUT }), boite(1.9, 0.42, 0.12, '#8d6a3a', 2.7, 2.36, 1.24, {}, 0.02), boite(2.02, 0.14, 1.4, '#6f5230', 2.7, 2.74, 0.68, {}, 0.03), pave(1.5, 0.2, 0.02, '#3a2a1c', 2.7, 2.46, 1.305),
        boite(0.2, 0.42, 0.05, LAITON, 1.55, 1.05, 0.2, {}, 0.03),
        // Les boîtes aux lettres
        boite(1.56, 0.98, 0.16, '#8a5a36', 0.25, 1.2, 0.24, {}, 0.03), ...serie(8, (i) => { const [x, y] = [-0.3 + (i % 4) * 0.37, 1.26 + Math.floor(i / 4) * 0.45]; return [boite(0.33, 0.4, 0.05, ['#e9c98a', '#efd6a2'][i % 2], x, y, 0.33, {}, 0.02), pave(0.2, 0.025, 0.02, '#4a3422', x, y + 0.3, 0.36), bille(LAITON, x + 0.1, y + 0.12, 0.365, 0.02)] }).flat(),
        // Le banc, le miroir, le tapis
        boite(2.5, 0.09, 0.5, '#b9793f', -2.4, 0.42, 0.52, {}, 0.03), ...[-1, 1].map((s) => pave(0.09, 0.42, 0.42, '#8a5a36', -2.4 + s * 1.05, 0, 0.52)), ...[-0.7, 0.1].map((d, i) => boite(0.44, 0.36, 0.14, ['#e8685a', '#3a8ea0'][i], -2.4 + d, 0.52, 0.4, { rx: -0.25 }, 0.06)),
        boite(1.9, 1.05, 0.05, LAITON, -2.4, 1.5, 0.15, {}, 0.05), pave(1.74, 0.9, 0.02, '#cfe6f0', -2.4, 1.575, 0.18), pave(0.1, 0.9, 0.006, '#ffffff', -2.8, 1.575, 0.192, { rz: -0.35, t: [0.1, 0.8, 0.006] }),
        ...tapis(1.05, 5.3, 1.7, 1.2, '#a8433a', '#7d2a26'), ...tapis(2.7, 1.95, 1.6, 0.9, '#4b7a6a', '#33584c'),
        // La trottinette et les parapluies
        tube(0.17, 0.14, 0.5, '#3a6fb0', 4.05, 0, 0.75), ...serie(3, (i) => rouleau(['#e8483f', '#ffc531', '#2fb37c'][i], 0.03, 0.045, 0.85, { x: 4.02 + (i - 1) * 0.07, y: 0.5, z: 0.75, rz: (i - 1) * -0.12 })),
        rouleau('#3a8ee6', 0.02, 0.02, 0.95, { x: 4.12, y: 0.5, z: 5.75, rx: -0.1 }), rouleau('#22232a', 0.024, 0.024, 0.36, { x: 4.1, y: 0.98, z: 5.7, rz: DEBOUT }), boite(0.13, 0.04, 0.72, '#3a8ee6', 4.12, 0.1, 5.35, {}, 0.02), ...[5.03, 5.8].map((z) => rouleau('#22232a', 0.09, 0.09, 0.05, { x: 4.12, y: 0.09, z, rz: DEBOUT })),
        ...plante(-4, 5.9, 1.15, '#3b8f86'), ...a,
      ],
      lueurs: b,
      plaques: [['maison', 0.42, 2.7, 3.1, 1.3]],
    }
  },
  // ---------- Le magasin pour faire ses courses ----------
  courses: () => {
    const lampes = [-3.6, 0.7].map((x) => suspension(x, 1.4, '#3f9a4a'))
    const tas = (x: number, z: number, y: number, f: string[]): Pieces => [boite(0.78, 0.2, 0.5, '#c99a62', x, y, z, {}, 0.02), ...serie(12, (i) => bille(f[i % f.length], x - 0.27 + (i % 4) * 0.18, y + 0.2 + (i > 7 ? 0 : 0.03), z - 0.15 + Math.floor(i / 4) * 0.15, 0.092))]
    return {
      pieces: [
        ...murs(8.9, '#fbf3dc', '#7fb56a', '#4f8a44', 0.8),
        // Les rayons : les produits à prendre sont posés dessus par le jeu
        boite(5.2, 0.62, 0.95, '#e6d2ac', -1.5, 0, 0.55, {}, 0.03), boite(5.24, 0.62, 0.62, '#efdfbf', -1.5, 0.55, 0.38, {}, 0.03), boite(5.24, 0.6, 0.3, '#e6d2ac', -1.5, 1.1, 0.24, {}, 0.03), ...[0.6, 1.15, 1.68].map((y, i) => pave(5.26, 0.07, 0.03, '#4f9d4a', -1.5, y - 0.03, [1.04, 0.71, 0.41][i])),
        // Le frigo vitré
        boite(2.3, 2.3, 0.72, '#e9eef2', 2.7, 0, 0.5, {}, 0.05), ...[-1, 1].flatMap((s) => [pave(1, 1.85, 0.03, '#bfe0ee', 2.7 + s * 0.54, 0.25, 0.86), pave(0.04, 0.7, 0.05, '#8d95a8', 2.7 + s * 0.1, 0.8, 0.9), ...serie(9, (i) => boite(0.17, 0.26, 0.04, ['#ffffff', '#3a8ee6', '#ffc531', '#e85d9e', '#8fd06a'][(i + (s > 0 ? 2 : 0)) % 5], 2.7 + s * 0.54 - 0.28 + (i % 3) * 0.28, 0.36 + Math.floor(i / 3) * 0.56, 0.89, {}, 0.02))]),
        // La caisse et son tapis roulant
        boite(1.05, 0.72, 2.5, '#4f9d4a', 2.6, 0, 3, {}, 0.05), boite(1.13, 0.08, 2.58, '#f6efdc', 2.6, 0.72, 3, {}, 0.02), pave(0.62, 0.02, 1.35, '#3a3d44', 2.5, 0.8, 3.5), pave(0.5, 0.012, 0.34, '#22232a', 2.5, 0.805, 2.55), ...caisse(2.86, 0.8, 2.05, '#5d6475'),
        // Les fruits en cageots, sur un meuble bas
        ...[-3.6, -2.75].flatMap((x, i) => tas(x, 5.75, 0.3, [['#f0803c', '#ff9a4a'], ['#5fae4e', '#8fd06a']][i])), boite(1.75, 0.3, 0.56, '#8a5a36', -3.2, 0, 5.75, {}, 0.03),
        ...plante(4, 6.1, 0.9, '#e0902c'), ...lampes.flatMap(([a]) => a), ...tapis(1.05, 5.9, 1.5, 0.8, '#4f8a44', '#2f6b3a'),
        // Des fanions
        ...serie(18, (i) => cone(0.11, 0.2, ['#e8483f', '#ffc531', '#3a8ee6', '#2fb37c'][i % 4], -4.1 + i * 0.48, 2.62 - Math.sin((i % 6) / 6 * PI) * 0.16, 0.2, { rx: PI, t: [1, 1, 0.2] })),
      ],
      lueurs: lampes.flatMap(([, b]) => b),
      plaques: [['courses', 0.62, -1.5, 2.45, 0.2]],
    }
  },
  // ---------- La boulangerie ----------
  boulangerie: () => {
    const lampes = [-3.6, 0.6].map((x) => suspension(x, 1.5, '#b5603a'))
    return {
      pieces: [
        ...murs(8.9, '#fbe6cb', '#c5764a', '#9a5230'),
        // Le mur des pains
        ...etagere(-1.8, 4.6, [0.95, 1.45, 1.95], '#a5693a'), boite(4.6, 0.9, 0.5, '#8f5630', -1.8, 0, 0.4, {}, 0.03),
        ...serie(13, (i) => baguette(0.72).map((q) => q.rotateZ(DEBOUT + 0.08 * ((i % 3) - 1)).translate(-3.95 + i * 0.16, 1.35, 0.42))), ...serie(7, (i) => brioche(1.05).map((q) => q.translate(-1.55 + i * 0.33, 1, 0.42))),
        ...serie(6, (i) => [bille('#b8702c', -3.9 + i * 0.42, 1.62, 0.42, [0.19, 0.12, 0.16]), ...[-0.08, 0, 0.08].map((d) => capsule('#f0cf98', 0.012, 0.12, { x: -3.9 + i * 0.42 + d, y: 1.735, z: 0.43, rx: DEBOUT }))]).flat(), ...serie(6, (i) => croissant(1).map((q) => q.translate(-1.2 + i * 0.36, 1.5, 0.42))),
        ...serie(9, (i) => (i % 2 ? patisserie(0.95) : tarte(0.85)).map((q) => q.translate(-3.8 + i * 0.5, 2, 0.42))),
        // Le comptoir
        ...comptoir(-1.8, 2.9, 4, '#f6e4c4', '#fffaf0', '#c5764a'), ...caisse(-3.5, 0.89, 2.85),
        // Le four à bois, en briques
        boite(2.2, 1.7, 1.2, '#c5714c', 3.1, 0, 0.65, {}, 0.08), boite(2.3, 0.12, 1.3, '#e8d2ac', 3.1, 1.7, 0.65, {}, 0.03), boite(1, 1.6, 0.7, '#b9633f', 3.1, 1.8, 0.4, {}, 0.05), ...serie(22, (i) => pave(0.36, 0.13, 0.02, ['#d08560', '#b4603c', '#cb7a54'][i % 3], 2.25 + (i % 5) * 0.42 + (Math.floor(i / 5) % 2) * 0.1, 0.1 + Math.floor(i / 5) * 0.34, 1.255)),
        rouleau('#3a2a24', 0.44, 0.44, 0.05, { x: 3.1, y: 0.92, z: 1.27, rx: DEBOUT }), pave(0.88, 0.42, 0.05, '#3a2a24', 3.1, 0.5, 1.27), boite(1.1, 0.07, 0.24, '#8d95a8', 3.1, 0.45, 1.35, {}, 0.02), ...serie(5, (i) => capsule('#8a5a36', 0.05, 0.4, { x: 1.7, y: 0.07 + (i > 2 ? 0.1 : 0), z: 0.5 + (i % 3) * 0.13, rz: DEBOUT })),
        // Le pétrin en bois
        boite(1.9, 0.1, 0.9, '#d9a86c', 2.9, 0.72, 3.4, {}, 0.03), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => pave(0.12, 0.72, 0.12, '#a5693a', 2.9 + s * 0.8, 0, 3.4 + d * 0.32))), pave(1.6, 0.05, 0.6, '#b9804a', 2.9, 0.22, 3.4), boite(0.34, 0.42, 0.3, '#f7efdc', 2.5, 0.27, 3.4, {}, 0.1), boite(0.34, 0.36, 0.3, '#efe3c8', 3.1, 0.27, 3.4, {}, 0.1), rouleau('#c98d52', 0.055, 0.055, 0.46, { x: 3.6, y: 0.88, z: 3.3, rz: DEBOUT, ry: 0.4 }), tube(0.15, 0.1, 0.14, '#7fb4d8', 2.15, 0.82, 3.2),
        // La table du gâteau
        tube(0.5, 0.5, 0.06, '#fffaf0', -2.9, 0.62, 5.5), tube(0.06, 0.09, 0.6, '#b9804a', -2.9, 0, 5.5), tube(0.26, 0.3, 0.05, '#b9804a', -2.9, 0, 5.5),
        ...plante(-4.05, 6.3, 0.75, '#e8c98a'), ...tapis(1.05, 5.9, 1.5, 0.8, '#b5603a', '#7d2a26'), ...lampes.flatMap(([a]) => a),
      ],
      lueurs: [...lampes.flatMap(([, b]) => b), ...serie(7, (i) => cone(0.07, 0.2 + (i % 3) * 0.07, i % 2 ? '#ff9a3c' : '#ffcf4a', 2.8 + i * 0.1, 0.55, 1.26))],
      plaques: [['boulangerie', 0.55, 1.05, 2.1, 0.2]],
    }
  },
  // ---------- L'immeuble haussmannien : le hall et sa gardienne ----------
  immeuble: () => {
    const [a, b] = [serie(8, (i) => [bille('#fff3cf', 1.15 + Math.sin(i * 0.785) * 0.36, 2.92, 1.5 + Math.cos(i * 0.785) * 0.36, 0.055)]).flat(), serie(8, (i) => anneau(LAITON, 0.18, 0.014, { x: 1.15 + Math.sin(i * 0.785) * 0.18, y: 2.86, z: 1.5 + Math.cos(i * 0.785) * 0.18, ry: i * 0.785 + DEBOUT }, PI).rotateZ(0))]
    return {
      pieces: [
        ...murs(8.9, '#f7efdf', '#e6dac2', LAITON, 1),
        ...serie(5, (i) => { const x = -1.9 + i * 0.95; return [boite(0.1, 2.9, 0.05, '#fffaf0', x + 0.47, 0.15, 0.17, {}, 0.02)] }).flat(),
        // L'escalier de pierre, sa rampe et son tapis rouge
        ...serie(9, (i) => [boite(1.9, 0.24 * (i + 1), 0.4, '#efe6d4', -3.4, 0, 3.5 - i * 0.38, {}, 0.02), pave(1, 0.025, 0.4, '#a8332c', -3.4, 0.24 * (i + 1), 3.5 - i * 0.38), pave(1, 0.23, 0.02, '#a8332c', -3.4, 0.24 * i, 3.71 - i * 0.38), pave(0.03, 0.75, 0.03, '#2b2c30', -2.52, 0.24 * (i + 1), 3.5 - i * 0.38), anneau(LAITON, 0.1, 0.012, { x: -2.52, y: 0.24 * (i + 1) + 0.38, z: 3.5 - i * 0.38, ry: DEBOUT })]).flat(),
        rouleau('#6b3f28', 0.04, 0.04, 3.75, { x: -2.52, y: 1.93, z: 1.98, rx: -1.005 }), tube(0.09, 0.11, 1.1, '#6b3f28', -2.52, 0, 3.82), bille(LAITON, -2.52, 1.2, 3.82, 0.11),
        // Le mur des boîtes : les portes sont posées par le jeu
        boite(2.5, 1.42, 0.14, '#7a4a28', -0.5, 0.86, 0.22, {}, 0.03),
        // La cabine d'ascenseur, en fer forgé
        boite(1.9, 0.12, 1.5, '#2b2c30', 3.1, 0, 0.9, {}, 0.02), boite(2, 0.24, 1.6, '#2b2c30', 3.1, 2.75, 0.9, {}, 0.04), pave(1.7, 2.6, 0.04, '#8a5a36', 3.1, 0.12, 0.2), ...[-1, 1].flatMap((s) => [pave(0.08, 2.65, 0.08, '#2b2c30', 3.1 + s * 0.91, 0.12, 1.61), pave(0.08, 2.65, 0.08, '#2b2c30', 3.1 + s * 0.91, 0.12, 0.2)]), ...serie(3, (i) => anneau(LAITON, 0.24, 0.02, { x: 2.5 + i * 0.6, y: 2.73, z: 1.7 }, PI)), boite(0.18, 0.4, 0.06, LAITON, 1.95, 1.05, 0.22, {}, 0.03),
        // La loge de la gardienne
        ...comptoir(3.2, 4.2, 1.5, '#1f4a3c', '#6b3f28', '#2a5c4b', 0.82, 0.55), tube(0.09, 0.07, 0.17, '#7fb4d8', 3.7, 0.89, 4.15), ...serie(5, (i) => bille(['#e8483f', '#ffc531', '#e85d9e'][i % 3], 3.7 + Math.sin(i * 1.3) * 0.09, 1.17 + (i % 2) * 0.05, 4.15 + Math.cos(i * 1.3) * 0.07, 0.055)), rouleau(LAITON, 0.07, 0.09, 0.05, { x: 2.75, y: 0.92, z: 4.3 }), bille(LAITON, 2.75, 0.95, 4.3, [0.07, 0.05, 0.07]),
        ...tapis(1.05, 5.4, 1.3, 1.9, '#a8332c', '#7d2a26'), ...plante(-1.6, 6.1, 1.2, '#efe6d4'), ...plante(4, 6.1, 1.2, '#efe6d4'), ...b, pave(0.02, 0.8, 0.02, LAITON, 1.15, 2.9, 1.5),
      ],
      lueurs: a,
      plaques: [['courrier', 0.4, -0.5, 2.52, 0.24], ['ascenseur', 0.4, 3.1, 3.08, 1.72]],
    }
  },
  // ---------- Le magasin de bricolage ----------
  bricolage: () => {
    const lampes = [-0.2, 4.1].map((x) => suspension(x, 1.3, '#e0902c'))
    return {
      pieces: [
        ...murs(8.9, '#e7d3b0', '#3f6f9f', '#24507f', 0.85),
        // Le panneau des outils
        boite(3.8, 1.45, 0.06, '#b98a5a', -2.4, 1.45, 0.17, {}, 0.02), ...serie(6, (i) => marteau().map((q) => q.scale(0.9, 0.9, 0.9).translate(-4 + i * 0.34, 1.6, 0.27))), ...serie(2, (i) => scie().map((q) => q.scale(0.95, 0.95, 0.95).translate(-1.7 + i * 0.9, 1.95 - i * 0.28, 0.25))),
        ...serie(6, (i) => [rouleau(['#e8483f', '#ffc531', '#2fb37c'][i % 3], 0.045, 0.035, 0.17, { x: -3.95 + i * 0.25, y: 2.65, z: 0.24 }), rouleau('#d5dae1', 0.013, 0.013, 0.2, { x: -3.95 + i * 0.25, y: 2.47, z: 0.24 })]).flat(), ...serie(4, (i) => [anneau('#aab1bd', 0.065, 0.024, { x: -1.9 + i * 0.4, y: 2.7, z: 0.24, rz: -0.8 }, 4.7), rouleau('#aab1bd', 0.022, 0.022, 0.3, { x: -1.9 + i * 0.4, y: 2.48, z: 0.24 })]).flat(),
        // Les pots de peinture
        boite(3.8, 0.85, 0.6, '#8a5a36', -2.4, 0, 0.45, {}, 0.03), ...serie(11, (i) => pot(['#e8483f', '#ffc531', '#2fb37c', '#3a8ee6', '#e85d9e', '#8e6cef'][i % 6]).map((q) => q.translate(-4.05 + i * 0.33, 0.85, 0.5))), ...serie(12, (i) => { const [x, y] = [-4 + (i % 6) * 0.63, 0.12 + Math.floor(i / 6) * 0.36]; return [boite(0.56, 0.3, 0.04, '#c99a62', x, y, 0.755, {}, 0.02), bille(LAITON, x, y + 0.15, 0.79, 0.03)] }).flat(),
        // Le comptoir
        ...comptoir(-2.4, 2.7, 2.2, '#24507f', '#c99a62', '#3f6f9f', 0.82, 0.6), ...caisse(-3.1, 0.89, 2.65, '#2fb37c'),
        // L'établi, son étau et sa boîte à outils
        boite(2.1, 0.12, 0.9, '#c99a62', 2.7, 0.7, 4, {}, 0.02), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => pave(0.14, 0.7, 0.14, '#8a5a36', 2.7 + s * 0.88, 0, 4 + d * 0.32))), pave(1.8, 0.06, 0.66, '#a87a48', 2.7, 0.2, 4), boite(0.6, 0.24, 0.3, '#e8483f', 2.3, 0.26, 4, {}, 0.03), anneau('#2b2c35', 0.12, 0.016, { x: 2.3, y: 0.5, z: 4 }, PI), boite(0.24, 0.16, 0.2, '#5d6475', 1.85, 0.82, 4.25, {}, 0.02),
        // Des planches et une échelle
        ...serie(5, (i) => pave(0.22, 2 + (i % 3) * 0.2, 0.05, ['#d9a86c', '#c98d52', '#e6c08a'][i % 3], -4.1, 0, 3.6 + i * 0.05, { rx: -0.1 })), boite(1.3, 0.5, 1.1, '#b98a5a', -3.5, 0, 5.2, {}, 0.03), ...serie(8, (i) => rouleau(['#d9a86c', '#c98d52'][i % 2], 0.06, 0.06, 0.95, { x: -4 + i * 0.14, y: 0.55 + (i % 2) * 0.09, z: 5.2, rx: DEBOUT })),
        // Le mur blanc à peindre, son cadre et sa bâche
        boite(4.1, 0.12, 0.1, '#8a5a36', 2.1, 0.38, 0.2, {}, 0.02), boite(4.1, 0.12, 0.1, '#8a5a36', 2.1, 2.5, 0.2, {}, 0.02), ...[-1, 1].map((s) => boite(0.12, 2.24, 0.1, '#8a5a36', 2.1 + s * 2.01, 0.38, 0.2, {}, 0.02)), pave(4.1, 0.012, 0.9, '#e6eef4', 2.1, 0.004, 0.75), ...serie(7, (i) => pave(0.16, 0.014, 0.12, ['#e8483f', '#3a8ee6', '#ffc531', '#2fb37c'][i % 4], 0.6 + i * 0.5, 0.005, 0.6 + alea(i) * 0.45)),
        ...tapis(1.05, 5.9, 1.5, 0.8, '#3f6f9f', '#24507f'), ...lampes.flatMap(([a]) => a),
      ],
      lueurs: lampes.flatMap(([, b]) => b),
      plaques: [['bricolage', 0.5, -2.4, 3, 0.2]],
    }
  },
  // ---------- La pharmacie ----------
  pharmacie: () => {
    const lampes = [-3.9, 1.6].map((x) => suspension(x, 1.3, '#2fb35f'))
    const fiole = (x: number, y: number, z: number, i: number): Pieces => i % 3 === 0 ? [tube(0.07, 0.08, 0.2, ['#7cc7ee', '#8fd6a8', '#f5b8cc'][i % 3 + (i % 2)], x, y, z), tube(0.035, 0.035, 0.06, '#ffffff', x, y + 0.2, z)] : [boite(0.16, 0.24, 0.1, ['#ffffff', '#eaf7ee', '#dfeefb'][i % 3], x, y, z, {}, 0.01), pave(0.162, 0.05, 0.102, ['#2fb35f', '#3a8ee6', '#e8685a', '#f0a03c'][i % 4], x, y + 0.05, z)]
    return {
      pieces: [
        ...murs(8.9, '#f3faf4', '#bfe3cb', '#4fae74', 0.85),
        ...etagere(-2.1, 4, [0.55, 1.05, 1.55, 2.05], '#ffffff', 0.34, 0.36), ...serie(4, (r) => serie(13, (i) => fiole(-3.92 + i * 0.3, [0.6, 1.1, 1.6, 2.1][r], 0.36, i + r * 5))).flat(2),
        ...comptoir(-2.1, 2.7, 3.4, '#ffffff', '#dff3e6', '#4fae74', 0.82, 0.6), ...caisse(-3.4, 0.89, 2.65, '#4fae74'), tube(0.11, 0.08, 0.15, '#f6f1e6', -0.8, 0.89, 2.75), rouleau('#f6f1e6', 0.03, 0.02, 0.24, { x: -0.76, y: 1.08, z: 2.75, rz: -0.5 }),
        // Le meuble à ranger : les cases sont posées par le jeu
        boite(2.3, 1.3, 0.34, '#e8f5ec', 0.95, 0, 0.3, {}, 0.03), boite(2.36, 0.07, 0.42, '#4fae74', 0.95, 1.28, 0.32, {}, 0.02),
        // La table de soin
        boite(1.7, 0.12, 1, '#ffffff', 2.8, 0.62, 3.9, {}, 0.05), boite(1.62, 0.1, 0.92, '#9ad4c4', 2.8, 0.72, 3.9, {}, 0.05), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => tube(0.04, 0.04, 0.62, '#aab6bd', 2.8 + s * 0.7, 0, 3.9 + d * 0.38, {}, 10))), boite(0.26, 0.09, 0.2, '#ffffff', 3.4, 0.82, 3.6, {}, 0.02), pave(0.12, 0.012, 0.035, '#e8483f', 3.4, 0.91, 3.6), pave(0.035, 0.012, 0.12, '#e8483f', 3.4, 0.911, 3.6),
        // La toise, avec ses animaux
        boite(0.46, 2.35, 0.06, '#ffd97a', 3.3, 0.1, 0.17, {}, 0.05), ...serie(22, (i) => pave(i % 5 ? 0.1 : 0.2, 0.014, 0.02, '#8a5a36', 3.13 + (i % 5 ? 0 : 0.05), 0.3 + i * 0.09, 0.205)), pave(0.9, 0.02, 0.6, '#ffd97a', 3.3, 0.004, 0.62),
        // Les sièges
        ...[0, 0.62].flatMap((z, i) => [boite(0.5, 0.07, 0.5, ['#7cc7ee', '#ffc531'][i], -4, 0.4, 5 + z, {}, 0.03), boite(0.07, 0.5, 0.5, ['#7cc7ee', '#ffc531'][i], -4.24, 0.42, 5 + z, {}, 0.03), tube(0.03, 0.03, 0.4, '#8d95a8', -4, 0, 5 + z, {}, 8)]),
        ...plante(4, 6.1, 1, '#ffffff'), ...tapis(1.05, 5.9, 1.5, 0.8, '#4fae74', '#2f8f5f'), ...lampes.flatMap(([a]) => a),
      ],
      lueurs: [...lampes.flatMap(([, b]) => b), pave(0.42, 0.14, 0.05, '#4dff9a', -2.1, 2.88, 0.2), pave(0.14, 0.42, 0.05, '#4dff9a', -2.1, 2.74, 0.2)],
      plaques: [],
    }
  },
  // ---------- L'animalerie ----------
  animalerie: () => {
    const lampes = [-2.9, 0.9].map((x) => suspension(x, 2, '#e8743a'))
    const coussin = (x: number, y: number, z: number, c: string): Pieces => [tube(0.33, 0.35, 0.07, c, x, y, z), anneau(c, 0.32, 0.05, { x, y: y + 0.07, z, rx: DEBOUT })]
    const NX = [-3.77, -2.75, -1.73]
    const [bx, bz, br] = [-2.85, 4.2, 1.12]
    const [px, pz, pl, pp] = [2.75, 1.05, 2.9, 1.6]
    return {
      pieces: [
        ...murs(8.9, '#fdeed2', '#7cc4b8', '#3f8f86', 0.95),
        // Les six niches, chacune avec son fond de couleur
        boite(3.24, 2.32, 0.1, '#c98d52', -2.75, 0.1, 0.2, {}, 0.02), pave(3.2, 0.16, 0.85, '#8a5a36', -2.75, 0, 0.55), ...[0.16, 1.28, 2.4].map((y) => boite(3.24, 0.08, 0.92, '#d9a86c', -2.75, y, 0.56, {}, 0.02)), ...[-4.33, -3.26, -2.24, -1.17].map((x) => boite(0.08, 2.24, 0.88, '#d9a86c', x, 0.2, 0.56, {}, 0.02)),
        ...NX.flatMap((x, i) => [0, 1].flatMap((r) => [pave(0.96, 1.02, 0.03, ['#f7c9a0', '#bfe3cb', '#f9d9e6', '#cfe3f3', '#fbe3a8', '#dcd0f5'][i + r * 3], x, 0.24 + r * 1.12, 0.27), pave(0.96, 0.1, 0.03, '#c98d52', x, 0.22 + r * 1.12, 1)])),
        ...coussin(NX[0], 0.24, 0.62, '#e8685a'), ...coussin(NX[1], 0.24, 0.62, '#3a8ea0'), ...coussin(NX[2], 0.24, 0.62, '#8fbf6a'), ...coussin(NX[0], 1.36, 0.62, '#8e6cef'), ...coussin(NX[1], 1.36, 0.62, '#5fae6f'),
        
        ...serie(7, (i) => boite(0.3, 0.05, 0.05, '#e6c25f', NX[2] - 0.36 + i * 0.12, 1.36, 0.9 - (i % 2) * 0.1, { ry: i }, 0.01)),
        // L'aquarium
        boite(1.56, 0.78, 0.76, '#3f8f86', -0.15, 0, 0.52, {}, 0.03), ...[-1, 1].map((s) => boite(0.7, 0.58, 0.04, '#7cc4b8', -0.15 + s * 0.37, 0.1, 0.9, {}, 0.02)), boite(1.5, 0.1, 0.7, '#2b2c35', -0.15, 0.78, 0.52, {}, 0.02), pave(1.4, 0.86, 0.04, '#5ab4e0', -0.15, 0.88, 0.2), pave(1.44, 0.08, 0.6, '#ecd08e', -0.15, 0.88, 0.5), boite(1.5, 0.09, 0.7, '#2b2c35', -0.15, 1.74, 0.52, {}, 0.02), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => pave(0.035, 0.88, 0.035, '#2b2c35', -0.15 + s * 0.72, 0.87, 0.52 + d * 0.32))),
        ...serie(9, (i) => touffe(['#4f9d5b', '#6cb35e', '#2fa39a'][i % 3], -0.75 + (i % 3) * 0.1 + (i > 4 ? 1 : 0), 1.02 + (i % 4) * 0.08, 0.4 + (i % 2) * 0.12, [0.045, 0.2, 0.045])), bille('#a9abad', 0.02, 0.98, 0.45, [0.2, 0.12, 0.13]),
        ...[[-0.5, 1.45, '#ff7a2a'], [-0.05, 1.3, '#ffc531'], [0.32, 1.5, '#ff7a2a'], [-0.28, 1.18, '#e85d9e'], [0.4, 1.2, '#ffffff']].flatMap(([x, y, c], i) => { const s = i % 2 ? -1 : 1; return [bille(c as string, x as number, y as number, 0.62, [0.095, 0.06, 0.035]), cone(0.055, 0.09, c as string, (x as number) - s * 0.12, y as number, 0.62, { rz: -s * DEBOUT, t: [1, 1, 0.4] }), bille('#1b1418', (x as number) + s * 0.055, (y as number) + 0.012, 0.65, 0.012)] }),
        // Le parc du chien, du chat et du renard
        pave(pl - 0.1, 0.03, pp - 0.1, '#a9d59a', px, 0, pz), ...[-1, 1].flatMap((s) => [boite(0.07, 0.07, pp, '#fffaf0', px + s * pl / 2, 0.42, pz, {}, 0.02), ...serie(6, (i) => boite(0.05, 0.5, 0.07, '#fffaf0', px + s * pl / 2, 0, pz - pp / 2 + 0.1 + i * 0.28, {}, 0.02))]), boite(pl, 0.07, 0.07, '#fffaf0', px, 0.34, pz + pp / 2, {}, 0.02), ...serie(13, (i) => boite(0.08, 0.44, 0.05, '#fffaf0', px - pl / 2 + i * pl / 12, 0, pz + pp / 2, {}, 0.02)),
        bille('#e8483f', px - 0.66, 0.14, pz + 0.58, 0.11), bille('#3a8ee6', px + 0.12, 0.12, pz + 0.6, 0.09),
        // Le carnet aux douze empreintes, en grand sur le mur
        boite(2.5, 1.5, 0.06, '#8a5a36', 2.75, 1.42, 0.16, {}, 0.05), boite(2.36, 1.36, 0.03, '#fff8e8', 2.75, 1.49, 0.2, {}, 0.03), ...serie(12, (i) => empreinte(i, i < 5 ? '#d3e4f5' : i < 9 ? '#f8e0c6' : '#f8d5e3')).flat(),
        // Le bassin du crocodile
        tube(br, br + 0.04, 0.34, '#d8c8a8', bx, 0, bz, {}, 36), rouleau('#5ab4d8', br - 0.14, br - 0.14, 0.03, { x: bx, y: 0.34, z: bz }), ...serie(17, (i) => { const a = (i / 17) * PI * 2; return bille(['#b9b3a8', '#a39d92', '#cbc4b6'][i % 3], bx + Math.sin(a) * (br - 0.06), 0.34, bz + Math.cos(a) * (br - 0.06), [0.19, 0.1, 0.15]) }), bille('#a39d92', bx - 0.05, 0.31, bz - 0.05, [0.66, 0.12, 0.5]), ...[[-0.72, 0.45], [0.55, -0.62]].map(([x, z]) => rouleau('#5fae4e', 0.16, 0.16, 0.015, { x: bx + x, y: 0.365, z: bz + z })), bille('#f6b3cd', bx + 0.55, 0.4, bz - 0.62, [0.07, 0.05, 0.07]),
        // Le perroquet sur son perchoir
        tube(0.26, 0.3, 0.06, '#8a5a36', -0.9, 0, 2.5), tube(0.035, 0.045, 1.02, '#a5693a', -0.9, 0.05, 2.5), rouleau('#c98d52', 0.035, 0.035, 0.66, { x: -0.9, y: 1.06, z: 2.52, rz: DEBOUT }), tube(0.08, 0.06, 0.09, '#3a8ee6', -0.62, 1.09, 2.52), 
        // Le comptoir, sa caisse et le portant des colliers
        ...comptoir(3.05, 4.5, 2.1, '#fff3dc', '#c98d52', '#e8743a', 0.82, 0.6), ...caisse(3.75, 0.89, 4.45, '#3f8f86'), tube(0.12, 0.13, 0.03, '#8a5a36', 2.45, 0.89, 4.5), tube(0.018, 0.018, 0.5, LAITON, 2.45, 0.9, 4.5), ...serie(3, (i) => [rouleau(LAITON, 0.014, 0.014, 0.5, { x: 2.45, y: 1.38, z: 4.5, rz: DEBOUT, ry: i * 1.05 })]).flat(), ...serie(4, (i) => [anneau(['#e8483f', '#3a8ee6', '#8e6cef', '#2fb37c'][i], 0.085, 0.017, { x: 2.24 + i * 0.14, y: 1.28, z: 4.52, ry: 0.5 }), bille('#ffc531', 2.24 + i * 0.14, 1.18, 4.55, 0.024)]).flat(),
        // Les sacs de croquettes et le panier de balles
        ...[[-0.1, '#3a8ee6'], [0.32, '#e85d9e']].flatMap(([d, c], i) => [boite(0.36, 0.56, 0.22, c as string, -4.1, 0, 2.2 + (d as number), { ry: DEBOUT - 0.1 * i }, 0.06)]),
        ...tapis(1.05, 5.9, 1.5, 0.8, '#e8743a', '#b5501f'), ...plante(4, 6.2, 0.9, '#3f8f86'), ...lampes.flatMap(([a]) => a),
      ],
      lueurs: [...lampes.flatMap(([, b]) => b), pave(1.3, 0.03, 0.5, '#dff6ff', -0.15, 1.715, 0.52)],
      plaques: [['animalerie', 0.6, -0.15, 2.5, 0.2]],
    }
  },
  // ---------- La caserne ----------
  caserne: () => {
    const lampes = [-0.7, 3.4].map((x) => suspension(x, 1.4, '#c3c8d0', 3))
    const tenue = (x: number, i: number): Pieces => [pave(0.62, 1.9, 0.4, '#c92d24', x, 0, 0.36), pave(0.54, 1.8, 0.04, '#8f1f18', x, 0.05, 0.55), boite(0.4, 0.62, 0.14, '#2b3a5a', x, 0.72, 0.6, {}, 0.05), pave(0.41, 0.06, 0.145, '#e8f06a', x, 0.88, 0.6), pave(0.41, 0.06, 0.145, '#dfe3ea', x, 1.12, 0.6), bille('#d9dee6', x, 1.62, 0.56, [0.17, 0.14, 0.17]), pave(0.3, 0.03, 0.05, '#e0352b', x, 1.58, 0.72), ...[-1, 1].map((s) => boite(0.14, 0.24, 0.22, '#22232a', x + s * 0.11, 0.08, 0.62, {}, 0.04)), bille(['#ffc531', '#7cc7ee', '#8fd06a'][i % 3], x, 1.82, 0.57, 0.04)]
    return {
      pieces: [
        ...murs(12, '#efe3d0', '#b8433a', '#8f2f2c', 1.05), ...serie(7, (i) => pave(0.86, 0.012, 0.012, '#f3d9c9', -5.4 + i * 1.8, 0.5, 0.172)),
        // Les tenues, sur le mur du fond, derrière le camion
        ...[-5.4, -4.7, -4, -3.3, -2.6, -1.9].flatMap((x, i) => tenue(x, i)),
        // La maison d'entraînement
        boite(3.2, 2.55, 0.5, '#d9a86c', 1.6, 0, 0.42, {}, 0.02), ...serie(8, (i) => pave(3.22, 0.02, 0.51, '#a87a48', 1.6, 0.3 + i * 0.3, 0.42)), ...[-1, 1].map((s) => boite(1.95, 0.12, 0.72, '#8f2f2c', 1.6 + s * 0.82, 2.72, 0.45, { rz: -s * 0.38 }, 0.03)),
        ...[[0.75, 1.55], [2.45, 1.55], [0.75, 0.45], [2.45, 0.45]].flatMap(([x, y]) => [boite(0.78, 0.74, 0.06, '#fff3dc', x, y, 0.66, {}, 0.02), pave(0.62, 0.58, 0.03, '#3a2a24', x, y + 0.08, 0.685)]), boite(0.66, 1.25, 0.06, '#fff3dc', 1.6, 0, 0.66, {}, 0.02), pave(0.52, 1.14, 0.03, '#6b3f28', 1.6, 0, 0.685),
        // La borne et le tuyau enroulé
        tube(0.13, 0.15, 0.62, '#e0352b', -0.55, 0, 3.4), bille('#e0352b', -0.55, 0.64, 3.4, [0.15, 0.12, 0.15]), rouleau('#ffc531', 0.07, 0.07, 0.36, { x: -0.55, y: 0.42, z: 3.4, rz: DEBOUT }), ...serie(4, (i) => anneau('#d8c09a', 0.17 + i * 0.075, 0.036, { x: -0.55, y: 0.04, z: 4.2, rx: DEBOUT })),
        // La plate-forme et la perche
        boite(1.75, 0.14, 1.1, '#8a5a36', 4.55, 2.35, 0.7, {}, 0.02), pave(0.4, 0.05, 0.05, '#e8c766', 3.87, 3.1, 1.2), ...serie(3, (i) => pave(0.04, 0.65, 0.04, '#e8c766', 3.69 + i * 0.18, 2.45, 1.2)), ...serie(8, (i) => rouleau('#c98d52', 0.028, 0.028, 0.5, { x: 5.2, y: 0.25 + i * 0.3, z: 1.35, rz: DEBOUT })), ...[-1, 1].map((s) => pave(0.06, 2.5, 0.06, '#a5693a', 5.2 + s * 0.27, 0, 1.35)),
        ...plante(5.5, 6.1, 0.9, '#c92d24'), ...lampes.flatMap(([a]) => a), boite(0.6, 0.45, 0.45, '#ffffff', 3.9, 0, 0.45, {}, 0.05), pave(0.3, 0.09, 0.02, '#e8483f', 3.9, 0.2, 0.685), pave(0.09, 0.3, 0.02, '#e8483f', 3.9, 0.095, 0.686),
      ],
      lueurs: lampes.flatMap(([, b]) => b),
      plaques: [['caserne', 0.62, -0.75, 2.2, 0.2]],
    }
  },
}
/** Une des douze empreintes du grand carnet de l'animalerie : bleu = quête, orange = devoir, rose = histoire ; pâle = pas encore gagnée. */
export function empreinte(i: number, c: string, plus = 0): Pieces {
  const [x, y, z, t] = [1.93 + (i % 4) * 0.55, 2.62 - Math.floor(i / 4) * 0.43, 0.24 + plus, 1.25]
  return [bille(c, x, y - 0.035 * t, z, [0.085 * t, 0.068 * t, 0.02]), ...[[-0.1, 0.045], [-0.037, 0.1], [0.037, 0.1], [0.1, 0.045]].map(([a, b]) => bille(c, x + a * t, y + b * t, z, [0.032 * t, 0.043 * t, 0.02]))]
}
export function interieur(id: LieuId): Interieur {
  const d = INTERIEURS[id]()
  return { ...d, pieces: d.pieces.flat() }
}

/** Le poteau brillant des pompiers. */
export const perche = (h: number): Pieces => [tube(0.05, 0.05, h, '#f0d27a'), tube(0.4, 0.44, 0.1, '#e8685a'), tube(0.1, 0.12, 0.12, '#e8c766')]

/** Le vieux camion rouge, sans toit : on voit l'enfant conduire. Il roule vers les z positifs. */
export const camion = (): Pieces => [
  boite(1.7, 0.5, 4.9, '#e0352b', 0, 0.42, 0, {}, 0.1), boite(1.76, 0.1, 4.95, '#ffffff', 0, 0.62, 0, {}, 0.02), boite(1.55, 0.62, 1, '#e0352b', 0, 0.85, 1.95, {}, 0.14), boite(1.66, 0.7, 2.3, '#c92d24', 0, 0.88, -1.25, {}, 0.05), boite(1.72, 0.08, 2.36, '#e8c766', 0, 1.56, -1.25, {}, 0.02),
  // La calandre, les phares, le pare-brise
  boite(1, 0.42, 0.06, '#dfe3ea', 0, 0.78, 2.46, {}, 0.03), ...serie(6, (i) => pave(0.05, 0.34, 0.02, '#5d6475', -0.38 + i * 0.15, 0.82, 2.5)), ...[-1, 1].flatMap((s) => [rouleau('#e8c766', 0.15, 0.12, 0.12, { x: s * 0.66, y: 1, z: 2.47, rx: DEBOUT }), rouleau('#fff6d8', 0.12, 0.12, 0.03, { x: s * 0.66, y: 1, z: 2.54, rx: DEBOUT }), pave(0.05, 0.62, 0.05, '#e8c766', s * 0.74, 1.45, 1.42)]), pave(1.48, 0.05, 0.05, '#e8c766', 0, 2.05, 1.42), boite(1.8, 0.14, 0.24, '#dfe3ea', 0, 0.36, 2.5, {}, 0.04),
  // Les sièges, le volant, la cloche
  boite(1.5, 0.16, 0.5, '#6b3f28', 0, 0.86, 0.72, {}, 0.05), boite(1.5, 0.5, 0.12, '#6b3f28', 0, 0.98, 0.42, {}, 0.05), anneau('#22232a', 0.19, 0.024, { x: 0, y: 1.32, z: 1.22, rx: -0.7 }), rouleau('#22232a', 0.02, 0.02, 0.34, { y: 1.2, z: 1.34, rx: 0.9 }), bille('#e8c766', 0.6, 1.62, 1.42, [0.09, 0.1, 0.09]),
  // Les casiers et les tuyaux
  ...[-1, 1].flatMap((s) => serie(3, (i) => [boite(0.04, 0.46, 0.62, '#dfe3ea', s * 0.84, 0.98, -0.5 - i * 0.74, {}, 0.02), ...serie(2, (k) => anneau('#d8c09a', 0.09 + k * 0.075, 0.03, { x: s * 0.87, y: 1.21, z: -0.5 - i * 0.74, ry: DEBOUT }))]).flat()),
  // Les roues
  ...[-1, 1].flatMap((s) => [1.6, -1.45].flatMap((z) => [rouleau('#22232a', 0.42, 0.42, 0.26, { x: s * 0.76, y: 0.42, z, rz: DEBOUT }), rouleau('#e0352b', 0.25, 0.25, 0.28, { x: s * 0.76, y: 0.42, z, rz: DEBOUT }), rouleau('#e8c766', 0.09, 0.09, 0.3, { x: s * 0.76, y: 0.42, z, rz: DEBOUT }), boite(0.34, 0.08, 1.05, '#c92d24', s * 0.76, 0.84, z, {}, 0.04)])),
  tube(0.3, 0.34, 0.12, '#dfe3ea', 0, 1.62, -1.5),
]
/** L'échelle : elle part de l'arrière vers l'avant, posée sur le dos ; son pied est à l'origine. */
export const grandeEchelle = (l = 3.4): Pieces => [...[-1, 1].map((s) => boite(0.07, 0.1, l, '#e8edf2', s * 0.24, 0, l / 2, {}, 0.02)), ...serie(Math.round(l / 0.3), (i) => rouleau('#aab6c2', 0.026, 0.026, 0.48, { y: 0.05, z: 0.15 + i * 0.3, rz: DEBOUT }))]
/** Le panier au bout de l'échelle. */
export const nacelle = (): Pieces => [boite(0.9, 0.07, 0.8, '#aab6c2', 0, 0, 0, {}, 0.02), ...[-1, 1].flatMap((s) => [pave(0.05, 0.5, 0.05, '#ffc531', s * 0.42, 0, 0.37), pave(0.05, 0.5, 0.05, '#ffc531', s * 0.42, 0, -0.37), pave(0.05, 0.05, 0.8, '#ffc531', s * 0.42, 0.48, 0)]), ...[-1, 1].map((s) => pave(0.88, 0.05, 0.05, '#ffc531', 0, 0.48, s * 0.37))]

/** Une petite auto toute ronde, qui roule vers les x positifs. */
export const auto = (c: string, sorte: 'auto' | 'camionnette' | 'taxi' = 'auto'): Pieces => [
  boite(2.7, 0.5, 1.3, c, 0, 0.3, 0, {}, 0.18), ...(sorte === 'camionnette' ? [boite(1.75, 0.95, 1.26, c, -0.42, 0.72, 0, {}, 0.12), boite(0.72, 0.62, 1.2, c, 0.72, 0.74, 0, {}, 0.18), boite(0.1, 0.42, 1.04, '#a9d3e6', 1.06, 0.84, 0, {}, 0.03), ...[-1, 1].map((s) => boite(0.5, 0.36, 0.03, '#a9d3e6', 0.68, 0.88, s * 0.6, {}, 0.02))]
    : [boite(1.55, 0.58, 1.14, c, -0.12, 0.74, 0, {}, 0.24), boite(1.3, 0.36, 1.17, '#a9d3e6', -0.12, 0.84, 0, {}, 0.12), boite(1.6, 0.34, 0.96, '#a9d3e6', -0.12, 0.84, 0, {}, 0.12), ...[-0.45, 0.2].map((x) => pave(0.07, 0.4, 1.19, c, x, 0.82, 0))]),
  ...(sorte === 'taxi' ? [boite(0.4, 0.16, 0.22, '#fff6d8', -0.12, 1.3, 0, {}, 0.04)] : []),
  ...[-1, 1].flatMap((s) => [...[-0.82, 0.82].flatMap((x) => [rouleau('#22232a', 0.27, 0.27, 0.2, { x, y: 0.27, z: s * 0.58, rx: DEBOUT }), rouleau('#dfe3ea', 0.15, 0.15, 0.22, { x, y: 0.27, z: s * 0.58, rx: DEBOUT })]), bille('#fff6d8', 1.32, 0.56, s * 0.42, [0.05, 0.1, 0.12]), bille('#e8483f', -1.33, 0.58, s * 0.44, [0.04, 0.08, 0.1])]),
  boite(0.1, 0.14, 1.24, '#dfe3ea', 1.36, 0.28, 0, {}, 0.04), boite(0.1, 0.14, 1.24, '#dfe3ea', -1.36, 0.28, 0, {}, 0.04),
]
/** Le feu des piétons, tourné vers les z positifs. */
export const feu = (): Pieces => [tube(0.05, 0.06, 2.1, '#33443d', 0, 0, 0, {}, 10), boite(0.34, 0.66, 0.2, '#22232a', 0, 1.85, 0, {}, 0.05), boite(0.2, 0.3, 0.12, '#ffc531', 0, 0.95, 0.08, {}, 0.04), rouleau('#ffffff', 0.05, 0.05, 0.03, { y: 1.1, z: 0.15, rx: DEBOUT })]

/** Un étage de l'immeuble, vu en coupe : `y` = 0 est son plancher. */
export function etage(n: number): Pieces {
  const [haut, bas, liste] = [['#cfe3f3', '#8fb8d8', '#5a8ab0'], ['#d9efd6', '#8fc49a', '#4f9d6a'], ['#fbe3bf', '#e8b06a', '#c07f3a'], ['#f9d9e6', '#e8a0bc', '#c0608a']][n]
  const communs = [...murs(8.9, haut, bas, liste, 0.85, 5.6), pave(8.9, 0.14, 5.7, '#b98a5a', 0, -0.14, 2.85), ...serie(11, (i) => pave(8.8, 0.012, 0.03, '#9a6f44', 0, 0, 0.4 + i * 0.5)), pave(8.9, 0.24, 0.1, '#fbf4e4', 0, -0.24, 5.72)]
  const fenetre = (x: number): Pieces => [boite(1.2, 1.7, 0.06, '#ffffff', x, 1, 0.16, {}, 0.03), pave(1.02, 1.5, 0.03, '#bfe0f3', x, 1.1, 0.185), pave(0.05, 1.5, 0.04, '#ffffff', x, 1.1, 0.19), pave(1.02, 0.05, 0.04, '#ffffff', x, 1.8, 0.19), ...[-1, 1].map((s) => boite(0.3, 2, 0.1, liste, x + s * 0.75, 0.85, 0.24, {}, 0.05))]
  const decors: Pieces[] = [
    // La musique
    [boite(1.7, 1.15, 0.62, '#4a2f22', -3, 0, 0.6, {}, 0.05), pave(1.5, 0.05, 0.24, '#fffdf6', -3, 0.72, 1), ...serie(9, (i) => pave(0.07, 0.03, 0.14, '#22232a', -3.6 + i * 0.15, 0.77, 0.95)), ...fenetre(-0.6), boite(1.8, 0.4, 0.8, '#e8685a', -0.4, 0.1, 2, {}, 0.14), boite(1.8, 0.6, 0.24, '#e8685a', -0.4, 0.4, 1.65, {}, 0.1), ...tapis(-0.6, 3.4, 2.8, 1.6, '#3a6fb0', '#ffc531')],
    // La cuisine
    [boite(3.4, 0.85, 0.65, '#fffaf0', -2.4, 0, 0.55, {}, 0.03), boite(3.5, 0.07, 0.72, '#b98a5a', -2.4, 0.85, 0.55, {}, 0.02), ...serie(4, (i) => boite(0.7, 0.6, 0.04, '#7fbf8a', -3.7 + i * 0.86, 0.13, 0.88, {}, 0.02)), tube(0.2, 0.18, 0.2, '#e8483f', -3.4, 0.92, 0.55), ...etagere(-2.4, 3, [1.9], '#b98a5a', 0.3, 0.3), ...serie(7, (i) => tube(0.09, 0.08, 0.17, ['#e8483f', '#ffc531', '#7cc7ee'][i % 3], -3.6 + i * 0.4, 1.95, 0.32)), ...fenetre(0.7), tube(0.75, 0.75, 0.06, '#fffaf0', -0.4, 0.62, 3), tube(0.08, 0.12, 0.62, '#b98a5a', -0.4, 0, 3), ...grosGateau(1.5).map((q) => q.translate(-0.4, 0.68, 3))],
    // La fête
    [...fenetre(-3), ...fenetre(-0.4), ...tapis(-1.4, 3, 3.4, 2.2, '#e85d9e', '#ffc531'), ...serie(16, (i) => cone(0.13, 0.24, ['#e8483f', '#ffc531', '#3a8ee6', '#2fb37c'][i % 4], -4.1 + i * 0.4, 2.7 - Math.sin((i % 8) / 8 * PI) * 0.25, 0.26, { rx: PI, t: [1, 1, 0.2] })), ...serie(5, (i) => [bille(['#e8483f', '#ffc531', '#3a8ee6', '#e85d9e', '#2fb37c'][i], -4 + i * 0.22, 2 + (i % 2) * 0.25, 1.1, [0.17, 0.21, 0.17]), pave(0.01, 1.7, 0.01, '#ffffff', -4 + i * 0.22, 0.1, 1.1)]).flat()],
    // Le salon du chat
    [...fenetre(-0.4), boite(2, 0.42, 0.9, '#8e6cef', -2.9, 0.1, 1.2, {}, 0.16), boite(2, 0.7, 0.28, '#8e6cef', -2.9, 0.4, 0.8, {}, 0.12), ...etagere(1.2, 1.2, [0.5, 1, 1.5, 2], '#b98a5a', 0.32, 0.3), ...serie(4, (r) => serie(8, (i) => pave(0.09, 0.26 + alea(i + r) * 0.1, 0.18, ['#e8483f', '#3a8ee6', '#ffc531', '#2fb37c', '#efe3c8'][(i + r) % 5], 0.75 + i * 0.12, 0.55 + r * 0.5, 0.34))).flat(), ...tapis(-1.6, 3.2, 2.6, 1.6, '#ffd9a0', '#e85d9e'), ...plante(-4, 3.4, 1)],
  ]
  return [...communs, ...decors[n]]
}
/** La terrasse, tout en haut. */
export const terrasseHaute = (): Pieces => [
  pave(8.9, 0.14, 6.6, '#cdbfa8', 0, -0.14, 3.3), ...serie(13, (i) => pave(8.8, 0.012, 0.03, '#b0a28a', 0, 0, 0.3 + i * 0.5)), pave(8.9, 0.24, 0.1, '#fbf4e4', 0, -0.24, 6.62),
  pave(8.9, 0.06, 0.07, '#22262b', 0, 0.92, 0.2), ...serie(37, (i) => pave(0.03, 0.9, 0.03, '#22262b', -4.4 + i * 0.245, 0, 0.2)), ...[-1, 1].flatMap((s) => [boite(1.4, 0.5, 0.6, '#b5703a', s * 3.4, 0, 0.75, {}, 0.04), ...serie(9, (i) => touffe(i % 3 ? '#5a9a4c' : ['#e85d9e', '#ffc531'][i % 2], s * 3.4 - 0.55 + i * 0.14, 0.62 + (i % 2) * 0.13, 0.75, 0.17))]),
  tube(0.5, 0.5, 0.05, '#ffffff', -2.3, 0.6, 2.9), tube(0.05, 0.05, 0.6, '#33443d', -2.3, 0, 2.9), rouleau('#c98d52', 0.03, 0.03, 2.3, { x: -2.3, y: 1.15, z: 2.9 }), cone(1.25, 0.5, '#e8685a', -2.3, 2.05, 2.9),
]
