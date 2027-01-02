import { place } from '../../mondes/decor/nature'
import { boite, bille, cone, tube, type Pieces } from '../decor/formes'
import { anneau, rouleau } from '../personnages/formes'
import { ANIMAL } from '../plan'
import type { LieuId } from './lieux'

/*
 * L'emplacement de l'animal à la maison : un seul endroit (`ANIMAL`, plan.ts), où il dort, mange et se lave. Son dessin change avec
 * l'animal choisi : un panier, un perchoir, un terrarium… La hauteur où chacun se pose est dans lieux.ts (`CHEZ`).
 */

/** L'identifiant d'un animal parmi les habitants de la maison. */
export const HABITANT = 'ami-'

export const CHEZ: Record<string, LieuId> = {
  chien: 'chezChien', chat: 'chezChat', lapin: 'chezLapin', cochon: 'chezCochon', renard: 'chezRenard', herisson: 'chezHerisson',
  tortue: 'chezTortue', perroquet: 'chezPerroquet', serpent: 'chezSerpent', crocodile: 'chezCrocodile',
}

const { PI, sin, cos } = Math
const serie = <T,>(n: number, faire: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => faire(i))
const gamelle = (c: string, x: number, z: number, dedans = '#8a5a36'): Pieces => [tube(0.1, 0.125, 0.06, c, x, 0.02, z), bille(dedans, x, 0.08, z, [0.085, 0.022, 0.085])]
const coussin = (c: string, bord: string, r: number, y = 0.02): Pieces => [tube(r, r + 0.02, 0.05, bord, 0, y, 0), anneau(bord, r, 0.05, { y: y + 0.07, rx: PI / 2 }), bille(c, 0, y + 0.05, 0, [r - 0.03, 0.035, r - 0.03])]
/** Des barreaux le long d'un côté. */
const grille = (x0: number, z0: number, x1: number, z1: number, y: number, h: number, n: number, c: string): Pieces => [
  ...serie(n, (i) => tube(0.009, 0.009, h, c, x0 + ((x1 - x0) * i) / (n - 1), y, z0 + ((z1 - z0) * i) / (n - 1), {}, 6)),
  boite(Math.abs(x1 - x0) + 0.03, 0.03, Math.abs(z1 - z0) + 0.03, c, (x0 + x1) / 2, y + h, (z0 + z1) / 2, {}, 0.01),
]
const feuille = (c: string, x: number, y: number, z: number, ry: number, t = 1) => bille(c, x, y, z, [0.085 * t, 0.016, 0.05 * t], { ry, rz: 0.25 })

const DESSINS: Record<string, () => Pieces> = {
  // Une corbeille en osier, et un os.
  chien: () => [...coussin('#e8604a', '#c98d52', 0.37), anneau('#e2b073', 0.37, 0.038, { y: 0.15, rx: PI / 2 }), ...gamelle('#3a8ee6', 0.02, 0.56), rouleau('#fffaf0', 0.018, 0.018, 0.13, { x: 0.42, y: 0.05, z: 0.36, rz: PI / 2, ry: 0.5 }), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => bille('#fffaf0', 0.42 + s * 0.06, 0.05, 0.36 - s * 0.035 + d * 0.02, 0.026)))],
  // Un pouf douillet, une souris et un poteau à griffer.
  chat: () => [tube(0.33, 0.36, 0.11, '#8e6cef', 0, 0, 0), bille('#c9b8ff', 0, 0.12, 0, [0.3, 0.04, 0.3]), ...gamelle('#f2c14e', 0.05, 0.5), tube(0.045, 0.045, 0.52, '#d9b483', -0.44, 0, -0.05), ...serie(5, (i) => anneau('#b98d58', 0.046, 0.008, { x: -0.44, y: 0.08 + i * 0.09, z: -0.05, rx: PI / 2 })), tube(0.1, 0.1, 0.04, '#8e6cef', -0.44, 0.51, -0.05), bille('#8d929b', 0.4, 0.05, 0.3, [0.07, 0.045, 0.045]), bille('#f7b5c4', 0.35, 0.08, 0.3, 0.02)],
  // Une caisse de paille devant une petite façade, et des carottes.
  lapin: () => [boite(0.72, 0.1, 0.6, '#d9a86c', 0, 0, 0), bille('#f0d27a', 0, 0.1, 0, [0.32, 0.035, 0.26]), ...serie(9, (i) => boite(0.17, 0.014, 0.014, '#e6c25f', sin(i * 2.4) * 0.26, 0.125, cos(i * 2.4) * 0.2, { ry: i * 1.3 }, 0.005)),
    boite(0.72, 0.5, 0.05, '#7cc4b8', 0, 0.08, -0.29), ...[-1, 1].map((s) => boite(0.5, 0.05, 0.14, '#e8604a', s * 0.19, 0.66, -0.27, { rz: -s * 0.55 }, 0.015)), cone(0.34, 0.24, '#fff3dc', 0, 0.56, -0.29, { t: [1, 1, 0.08] }), bille('#e85d9e', -0.03, 0.66, -0.25, 0.035), bille('#e85d9e', 0.03, 0.66, -0.25, 0.035), cone(0.055, 0.07, '#e85d9e', 0, 0.59, -0.25, { rx: PI, t: [1, 1, 0.5] }),
    ...gamelle('#e85d9e', 0, 0.46, '#8fbf6a'), ...[0, 1].flatMap((i) => [cone(0.035, 0.17, '#f0803c', 0.3 + i * 0.07, 0.02, 0.43, { rx: PI / 2, ry: 0.5 }), feuille('#4f9d5b', 0.27 + i * 0.07, 0.05, 0.33, 1.2, 0.6)])],
  // Une cage ouverte devant, une roue et une petite maison.
  cochon: () => [boite(0.78, 0.13, 0.6, '#3a8ee6', 0, 0, 0), bille('#f0dca8', 0, 0.13, 0, [0.34, 0.025, 0.26]), ...grille(-0.37, -0.28, 0.37, -0.28, 0.12, 0.42, 12, '#fffaf0'), ...[-1, 1].flatMap((s) => grille(s * 0.37, -0.28, s * 0.37, 0.28, 0.12, 0.42, 9, '#fffaf0')),
    anneau('#f2c14e', 0.13, 0.016, { x: -0.22, y: 0.3, z: -0.2 }), ...serie(4, (i) => boite(0.25, 0.012, 0.012, '#f2c14e', -0.22, 0.295, -0.2, { rz: (i * PI) / 4 }, 0.004)), boite(0.2, 0.15, 0.13, '#e8604a', 0.22, 0.13, -0.19), cone(0.17, 0.11, '#fff3dc', 0.22, 0.28, -0.19, { ry: PI / 4 }), ...gamelle('#2fb380', 0, 0.44, '#8fbf6a')],
  // Une tanière de branches et de feuilles d'automne.
  renard: () => [...coussin('#c9793a', '#7a5233', 0.35), ...serie(4, (i) => anneau(['#8a5a36', '#a5693a', '#7a4c2c', '#9a6238'][i], 0.42 - i * 0.012, 0.045, { y: 0.02, z: -0.3 + i * 0.065, t: [1, 1.5, 1] }, PI)), ...serie(15, (i) => { const a = (i / 14) * PI; return feuille(['#e8743a', '#f2a93c', '#c9482e', '#8fae4a'][i % 4], cos(a) * 0.44, 0.06 + sin(a) * 0.66, -0.2 + (i % 3) * 0.05, a, 1.1) }), ...gamelle('#8fae4a', 0, 0.54)],
  // Un nid de feuilles sous un grand champignon.
  herisson: () => [tube(0.3, 0.33, 0.04, '#8a5a36', 0, 0, 0), ...serie(20, (i) => feuille(['#e8943a', '#c9652e', '#f2c14e', '#a8783c'][i % 4], sin(i * 2.4) * (0.1 + (i % 4) * 0.065), 0.055 + (i % 3) * 0.008, cos(i * 2.4) * (0.1 + (i % 4) * 0.065), i * 1.7)),
    tube(0.06, 0.08, 0.5, '#fff3dc', -0.22, 0, -0.24), bille('#e0352b', -0.2, 0.5, -0.2, [0.3, 0.16, 0.3]), ...[[-0.3, 0.6, -0.02], [-0.1, 0.62, -0.08], [-0.2, 0.655, -0.2], [0.02, 0.56, -0.12], [-0.4, 0.57, -0.14]].map(([x, y, z]) => bille('#ffffff', x, y, z, [0.04, 0.02, 0.04])), ...gamelle('#e8604a', 0.02, 0.42)],
  // Un jardin de sable, avec des pierres, de l'herbe, et une lampe qui chauffe.
  tortue: () => [boite(0.84, 0.1, 0.68, '#a8764a', 0, 0, 0), boite(0.76, 0.03, 0.6, '#ecd9a0', 0, 0.085, 0), ...[[-0.32, -0.22, 0.1], [-0.22, -0.26, 0.07], [0.33, 0.2, 0.05]].map(([x, z, r]) => bille('#a9abad', x, 0.12, z, [r, r * 0.8, r])), ...serie(7, (i) => cone(0.025, 0.16 + (i % 3) * 0.05, ['#5fae4e', '#7cc25a'][i % 2], 0.24 + (i % 4) * 0.04, 0.1, -0.24 + (i % 2) * 0.05, { rz: (i % 3 - 1) * 0.25 })),
    tube(0.015, 0.015, 0.62, '#4b4f59', -0.38, 0.05, -0.3), boite(0.2, 0.025, 0.025, '#4b4f59', -0.29, 0.65, -0.3, {}, 0.01), cone(0.09, 0.1, '#f2c14e', -0.19, 0.57, -0.3), ...gamelle('#5ab4d8', 0.05, 0.47, '#8fbf6a')],
  // Un perchoir, avec ses graines et une clochette.
  perroquet: () => [tube(0.24, 0.28, 0.06, '#8a5a36', 0, 0, 0), tube(0.032, 0.042, 0.98, '#a5693a', 0, 0.05, 0), rouleau('#c98d52', 0.032, 0.032, 0.66, { y: 1.02, z: 0.06, rz: PI / 2 }), tube(0.07, 0.055, 0.08, '#3a8ee6', 0.28, 1.05, 0.06), bille('#f2c14e', 0.28, 1.13, 0.06, [0.06, 0.02, 0.06]), tube(0.004, 0.004, 0.14, '#4b4f59', -0.27, 0.87, 0.06, {}, 6), cone(0.045, 0.07, '#f2c14e', -0.27, 0.81, 0.06)],
  // Un terrarium ouvert devant : du sable, une branche, des feuilles et sa lampe.
  serpent: () => [boite(0.86, 0.26, 0.6, '#3f8f86', 0, 0, 0), boite(0.78, 0.04, 0.54, '#e6cd8f', 0, 0.24, 0), boite(0.82, 0.78, 0.03, '#a5d6a0', 0, 0.26, -0.28, {}, 0.01), ...[-1, 1].flatMap((s) => [boite(0.03, 0.78, 0.03, '#2b5f59', s * 0.41, 0.26, 0.28, {}, 0.01), boite(0.03, 0.78, 0.03, '#2b5f59', s * 0.41, 0.26, -0.26, {}, 0.01)]), boite(0.86, 0.05, 0.6, '#3f8f86', 0, 1.03, 0), boite(0.3, 0.035, 0.12, '#ffe3a6', 0, 1, 0),
    tube(0.022, 0.03, 0.62, '#8a5a36', -0.27, 0.27, -0.15, { rz: -0.35 }), ...serie(8, (i) => feuille(['#4f9d5b', '#6cb35e'][i % 2], -0.34 + sin(i * 2) * 0.1 + i * 0.03, 0.42 + i * 0.065, -0.17 + cos(i * 2) * 0.05, i, 0.9)), bille('#a9abad', 0.3, 0.29, 0.14, [0.08, 0.05, 0.07])],
  // Une petite piscine, un canard et un palmier.
  crocodile: () => [tube(0.5, 0.5, 0.05, '#5ab4e0', 0, 0.01, 0, {}, 32), ...[0, 1, 2].map((i) => anneau(['#f2c14e', '#ffffff', '#3a8ee6'][i], 0.5, 0.052, { y: 0.05 + i * 0.07, rx: PI / 2 })), rouleau('#8fd6f2', 0.48, 0.48, 0.02, { y: 0.11 }), bille('#ffd84d', 0.3, 0.16, 0.2, [0.065, 0.05, 0.055]), bille('#ffd84d', 0.28, 0.23, 0.22, 0.037), cone(0.016, 0.035, '#f0803c', 0.26, 0.21, 0.255, { rx: PI / 2 }),
    tube(0.03, 0.045, 0.6, '#a5693a', -0.42, 0.05, -0.34, { rz: -0.12 }), ...serie(6, (i) => bille('#4f9d5b', -0.38 + sin(i * 1.05) * 0.15, 0.66, -0.34 + cos(i * 1.05) * 0.15, [0.045, 0.02, 0.17], { ry: i * 1.05, rx: 0.35 })), ...gamelle('#e8604a', 0.02, 0.68)],
}

export const dessinerCoin = (id: string): Pieces => place(DESSINS[id](), ANIMAL.x, 0.02, ANIMAL.z, ANIMAL.angle)
