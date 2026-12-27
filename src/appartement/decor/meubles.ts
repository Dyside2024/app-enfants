import { Shape, ExtrudeGeometry } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'
import { anneau, bille, boite, cone, tube, type Pieces } from './formes'
import { autourDeLaTable, TABLE } from '../plan'

/*
 * Tous les meubles. Chaque forme reçoit sa largeur `l` et sa profondeur `p`, et se dessine posée au sol (y = 0),
 * centrée, tournée vers les z positifs. Le plan (plan.ts) dit où la poser et vers où la tourner.
 */

export interface Forme {
  pieces: Pieces
  /** Pièces qui s'allument le soir (abat-jour, écran). */
  lumieres?: Pieces
}

const BLANC = '#f7f4ee'
const OMBRE = '#dcd6cb'
const BOIS = '#d9b483'
const BOIS_FONCE = '#a8764a'
const GRIS = '#8d929b'
const GRIS_FONCE = '#4b4f59'
const METAL = '#c3c8d0'
const NOIR = '#23232b'
const ALLUME = '#ffe3a6'

const serie = <T,>(n: number, faire: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => faire(i))
/** Un hasard toujours pareil : le décor ne change pas d'une fois à l'autre. */
const alea = (i: number) => {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}

/** Des livres debout sur une étagère, de `x0` à `x1`. */
function livres(x0: number, x1: number, y: number, z: number, haut: number, graine: number): Pieces {
  const teintes = ['#e85d9e', '#3a8ee6', '#f2c14e', '#2fb380', '#f0803c', '#8e6cef', '#d8402f', '#7cc7ee']
  const g: Pieces = []
  for (let x = x0, i = graine; x < x1 - 0.05; i++) {
    const e = 0.07 + alea(i) * 0.06
    const h = haut * (0.72 + alea(i + 50) * 0.28)
    g.push(boite(e - 0.008, h, 0.28, teintes[i % teintes.length], x + e / 2, y, z, {}, 0.012))
    x += e
  }
  return g
}

function plante(x: number, y: number, z: number, t = 1): Pieces {
  return [
    tube(0.13 * t, 0.1 * t, 0.2 * t, '#e9a27c', x, y, z), tube(0.145 * t, 0.145 * t, 0.045 * t, '#e29168', x, y + 0.16 * t, z), tube(0.122 * t, 0.122 * t, 0.012 * t, '#5a4032', x, y + 0.2 * t, z, {}, 16),
    // Chaque feuille monte, puis retombe : deux morceaux qui se suivent.
    ...serie(13, (i) => {
      const a = i * 2.4
      const pli = 0.22 + (i % 4) * 0.2
      const long = (0.15 + ((i * 5) % 4) * 0.018) * t
      const vert = ['#4f9d5b', '#6fb86a', '#3f8a4e'][i % 3]
      const [s, c] = [Math.sin(a), Math.cos(a)]
      const morceau = (r: number, h: number, p: number, d: number, large: number) => bille(vert, x + s * r, y + h, z + c * r, [large, d, 0.014 * t], { rx: p, ry: a })
      const [r1, h1] = [Math.sin(pli) * long, 0.2 * t + Math.cos(pli) * long]
      const p2 = pli + 0.75
      return [morceau(r1, h1, pli, long, 0.042 * t), morceau(r1 * 1.8 + Math.sin(p2) * long * 0.6, 0.2 * t + (h1 - 0.2 * t) * 1.8 + Math.cos(p2) * long * 0.6, p2, long * 0.72, 0.05 * t)]
    }).flat(),
  ]
}

const chaise = (x: number, z: number, ry: number, assise: string, pieds: string): Pieces => {
  const [s, c] = [Math.sin(ry), Math.cos(ry)]
  // `dx`, `dz` sont dans le repère de la chaise : le dossier est derrière (z négatifs).
  const en = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c]
  const [ax, az] = en(0, 0)
  const [bx, bz] = en(0, -0.2)
  return [
    boite(0.46, 0.1, 0.44, assise, ax, 0.42, az, { ry }, 0.045),
    boite(0.44, 0.46, 0.09, assise, bx, 0.5, bz, { ry }, 0.045),
    ...[[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].map(([dx, dz]) => {
      const [px, pz] = en(dx, dz)
      return tube(0.025, 0.02, 0.43, pieds, px, 0, pz, {}, 10)
    }),
  ]
}

/** Un tabouret avec un coussin, sans dossier : un sac à dos, des ailes ou une queue ne traversent rien. */
const tabouret = (x: number, z: number, ry: number, coussin: string): Pieces => {
  const [s, c] = [Math.sin(ry), Math.cos(ry)]
  return [
    boite(0.42, 0.09, 0.4, '#b3b6bd', x, 0.43, z, { ry }, 0.045), boite(0.4, 0.1, 0.38, coussin, x, 0.51, z, { ry }, 0.045),
    ...[[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]].map(([dx, dz]) => tube(0.025, 0.02, 0.44, '#3b3b42', x + dx * c + dz * s, 0, z - dx * s + dz * c, {}, 10)),
  ]
}

/** Une guitare électrique noire, couchée à plat dans le plan (x, y), le manche vers le haut. */
export function guitare(corps: string): Pieces {
  const s = new Shape()
  s.moveTo(0, -0.34)
  s.bezierCurveTo(0.24, -0.36, 0.33, -0.18, 0.22, -0.03)
  s.bezierCurveTo(0.17, 0.05, 0.24, 0.1, 0.23, 0.19)
  s.bezierCurveTo(0.2, 0.17, 0.12, 0.14, 0.08, 0.2)
  s.lineTo(-0.05, 0.24)
  s.bezierCurveTo(-0.2, 0.3, -0.25, 0.16, -0.18, 0.02)
  s.bezierCurveTo(-0.33, -0.16, -0.24, -0.36, 0, -0.34)
  const caisse = new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 })
  return [
    piece(caisse, corps, {}),
    boite(0.075, 0.72, 0.04, '#5a3a26', 0, 0.12, 0.075, {}, 0.01),
    boite(0.12, 0.17, 0.04, corps, 0, 0.83, 0.07, {}, 0.02),
    ...[-0.02, 0.09].map((y) => boite(0.15, 0.05, 0.03, '#e8c766', 0, y - 0.1, 0.08, {}, 0.01)),
    boite(0.13, 0.03, 0.03, '#e8c766', 0, -0.24, 0.08, {}, 0.01),
    ...serie(5, (i) => boite(0.078, 0.012, 0.012, '#e9e4d6', 0, 0.3 + i * 0.1, 0.097, {}, 0.002)),
    ...[-1, 1].flatMap((c) => serie(3, (i) => bille('#e8c766', c * 0.075, 0.87 + i * 0.05, 0.08, 0.016))),
  ]
}

const place = (g: Pieces, x: number, y: number, z: number): Pieces => g.map((q) => q.translate(x, y, z))

/** Un meuble de cuisine bas, avec ses portes et son plan de travail. */
function meubleBas(l: number, p: number, portes: number, facade = BLANC, dessus = '#cfa877'): Pieces {
  return [
    boite(l, 0.86, p - 0.06, OMBRE, 0, 0, -0.03, {}, 0.02),
    ...serie(portes, (i) => boite(l / portes - 0.04, 0.72, 0.04, facade, (i + 0.5) * (l / portes) - l / 2, 0.08, p / 2 - 0.04, {}, 0.015)),
    ...serie(portes, (i) => boite(Math.min(0.24, l / portes / 2), 0.025, 0.03, METAL, (i + 0.5) * (l / portes) - l / 2, 0.7, p / 2, {}, 0.01)),
    boite(l, 0.07, p, dessus, 0, 0.86, 0, {}, 0.02),
  ]
}

function lit(l: number, p: number, drap: string, oreiller: string, y: number): Pieces {
  return [
    boite(l, 0.18, p, BLANC, 0, y, 0, {}, 0.08),
    boite(l * 0.7, 0.13, p + 0.03, drap, l * 0.15, y + 0.1, 0, {}, 0.06),
    boite(l * 0.13, 0.08, p + 0.04, '#ffffff', -l * 0.16, y + 0.165, 0, {}, 0.035),
    boite(l * 0.17, 0.13, p * 0.72, oreiller, -l * 0.36, y + 0.16, 0, {}, 0.06),
  ]
}

const vetement = (couleur: string, x: number, z: number, haut: number, long: number, robe: boolean): Pieces => [
  boite(0.05, 0.012, 0.42, METAL, x, haut + 0.02, z, {}, 0.004),
  boite(0.1, robe ? long : long * 0.72, 0.46, couleur, x, haut - (robe ? long : long * 0.72), z, {}, 0.045),
]

export const FORMES: Record<string, (l: number, p: number) => Forme> = {
  // ---------- Séjour ----------
  tapis: (l, p) => ({
    pieces: [boite(l, 0.03, p, '#e9ddc8', 0, 0.002, 0, {}, 0.012), boite(l - 0.3, 0.03, p - 0.3, '#f5ecdc', 0, 0.006, 0, {}, 0.012), ...[-0.75, 0, 0.75].map((x) => boite(0.09, 0.03, p - 0.45, '#c9b08a', x, 0.01, 0, {}, 0.01))],
  }),
  tapisRond: (l) => ({
    pieces: ['#7fb7a4', '#fbf3e2', '#f4c56a', '#fbf3e2'].map((c, i) => tube(l / 2 - i * 0.17, l / 2 - i * 0.17, 0.02, c, 0, 0.004 + i * 0.004, 0, {}, 48)),
  }),
  tableRonde: () => ({
    pieces: [
      tube(TABLE.rayon, TABLE.rayon - 0.02, 0.09, '#a9abad', 0, TABLE.dessus - 0.09, 0, {}, 40), tube(0.13, 0.2, 0.74, '#96989b', 0, 0.02, 0), tube(0.4, 0.44, 0.06, '#96989b', 0, 0, 0, {}, 32),
      ...Object.entries(TABLE.places).flatMap(([qui, degres]) => {
        // Le siège est un peu derrière celui qui s'assoit : son dos ne traverse pas le dossier.
        const adulte = qui === 'papa' || qui === 'maman'
        const [x, z] = autourDeLaTable(degres, TABLE.siege + (adulte ? 0.09 : 0.01))
        const place = [x - TABLE.x, z - TABLE.z, Math.atan2(TABLE.x - x, TABLE.z - z)] as const
        return adulte ? chaise(...place, '#b3b6bd', '#3b3b42') : tabouret(...place, qui === 'enfant' ? '#ef8fb4' : '#4aa0b5')
      }),
      tube(0.2, 0.12, 0.09, '#f3e7d3', 0.05, 0.85, 0.05), ...[['#e8483f', -0.03, 0], ['#f2a93c', 0.1, 0.08], ['#8fbf4d', 0.09, -0.04]].map(([c, x, z]) => bille(c as string, 0.03 + (x as number), 0.95, 0.03 + (z as number), 0.075)),
    ],
  }),
  meubleTele: (l, p) => ({
    pieces: [
      boite(l, 0.4, p, BLANC, 0, 0.08, 0, {}, 0.03), ...[-1, 0, 1].map((i) => boite(l / 3 - 0.06, 0.31, 0.04, BOIS, i * (l / 3), 0.125, p / 2, {}, 0.02)),
      ...[-1, 1].flatMap((i) => [-1, 1].map((j) => tube(0.03, 0.02, 0.08, BOIS_FONCE, i * (l / 2 - 0.12), 0, j * (p / 2 - 0.1)))),
      ...plante(-l / 2 + 0.25, 0.48, 0.02, 0.9), ...livres(l / 2 - 0.55, l / 2 - 0.2, 0.48, 0, 0.26, 3),
    ],
  }),
  guitareMur: () => ({ pieces: place(guitare('#1d1b22'), 0, 1.35, -0.03) }),
  guitarePied: () => ({
    pieces: [...place(guitare('#8a2f2a'), 0, 0.5, 0), tube(0.02, 0.02, 0.5, NOIR, -0.12, 0, 0.1, { rz: 0.3 }), tube(0.02, 0.02, 0.5, NOIR, 0.12, 0, 0.1, { rz: -0.3 })],
  }),
  lampadaire: () => ({
    pieces: [tube(0.2, 0.22, 0.05, BOIS_FONCE, 0, 0, 0), tube(0.022, 0.022, 1.5, BOIS_FONCE, 0, 0.05, 0)],
    lumieres: [tube(0.16, 0.27, 0.36, '#fbeccb', 0, 1.45, 0)],
  }),
  commode: (l, p) => ({
    pieces: [
      boite(l, 0.72, p, BLANC, 0, 0.08, 0, {}, 0.03), boite(l + 0.06, 0.06, p + 0.04, BOIS, 0, 0.8, 0, {}, 0.02),
      ...[-1, 1].flatMap((i) => [0, 1, 2].flatMap((j) => [boite(l / 2 - 0.07, 0.2, 0.03, '#ffffff', i * (l / 4), 0.12 + j * 0.22, p / 2, {}, 0.012), bille(BOIS, i * (l / 4), 0.22 + j * 0.22, p / 2 + 0.03, 0.028)])),
      ...plante(l / 2 - 0.25, 0.86, -0.08, 0.95), tube(0.06, 0.07, 0.16, '#f3b8a0', -l / 2 + 0.2, 0.86, 0.05), bille('#fff3dc', -l / 2 + 0.2, 1.03, 0.05, [0.03, 0.05, 0.03]),
    ],
  }),
  canape: (l, p) => ({
    pieces: [
      boite(l, 0.3, p, GRIS_FONCE, 0, 0.08, 0, {}, 0.08), boite(l, 0.52, 0.34, GRIS_FONCE, 0, 0.3, -p / 2 + 0.17, {}, 0.12),
      ...[-1, 1].map((i) => boite(0.3, 0.42, p, '#434752', i * (l / 2 - 0.15), 0.18, 0, {}, 0.12)),
      ...[-1, 1].map((i) => boite((l - 0.62) / 2, 0.2, p - 0.36, '#5a5f6b', i * ((l - 0.62) / 4), 0.36, 0.16, {}, 0.08)),
      ...[-1, 1].map((i) => boite((l - 0.66) / 2, 0.42, 0.2, '#5a5f6b', i * ((l - 0.62) / 4), 0.5, -p / 2 + 0.4, { rx: -0.16 }, 0.09)),
      boite(0.42, 0.4, 0.16, '#f2b85c', -l / 2 + 0.6, 0.54, -0.05, { rx: -0.4, ry: 0.3 }, 0.07), boite(0.38, 0.36, 0.16, '#7fb7a4', l / 2 - 0.6, 0.54, -0.05, { rx: -0.4, ry: -0.3 }, 0.07),
    ],
  }),
  arbreAChat: () => ({
    pieces: [
      boite(0.6, 0.07, 0.6, '#e6d7bd', 0, 0, 0), tube(0.07, 0.07, 1.3, '#c9a877', -0.14, 0.05, -0.12), tube(0.07, 0.07, 0.62, '#c9a877', 0.15, 0.05, 0.13),
      ...serie(9, (i) => anneau(0.071, 0.011, '#ad8a58', { x: -0.14, y: 0.14 + i * 0.13, z: -0.12, rx: Math.PI / 2 })), ...serie(4, (i) => anneau(0.071, 0.011, '#ad8a58', { x: 0.15, y: 0.14 + i * 0.13, z: 0.13, rx: Math.PI / 2 })),
      tube(0.25, 0.25, 0.08, '#efe3cd', 0.13, 0.66, 0.12), tube(0.27, 0.24, 0.13, '#efe3cd', -0.1, 1.32, -0.1), tube(0.2, 0.2, 0.02, '#d8c19b', -0.1, 1.45, -0.1),
      tube(0.006, 0.006, 0.24, NOIR, 0.27, 0.42, 0.26), bille('#e85d9e', 0.27, 0.4, 0.26, 0.05),
    ],
  }),
  gamelle: () => ({
    pieces: [tube(0.17, 0.2, 0.09, '#5fa8d8', 0, 0, 0), tube(0.14, 0.14, 0.012, '#8a5a36', 0, 0.085, 0), ...serie(6, (i) => bille('#a8703f', Math.sin(i) * 0.08, 0.1, Math.cos(i * 1.1) * 0.08, 0.025))],
  }),
  bureau: (l, p) => ({
    pieces: [
      boite(l, 0.06, p - 0.05, BLANC, 0, 0.72, -0.02, {}, 0.02), ...[-1, 1].map((i) => boite(0.05, 0.72, p - 0.15, OMBRE, i * (l / 2 - 0.05), 0, -0.02, {}, 0.02)),
      boite(0.62, 0.4, 0.04, NOIR, 0, 0.92, -0.24, {}, 0.02), tube(0.03, 0.1, 0.16, GRIS, 0, 0.78, -0.26),
      ...[-1, 1].flatMap((i) => [boite(0.18, 0.32, 0.18, '#2e2e37', i * 0.45, 0.78, -0.22, {}, 0.03), tube(0.055, 0.055, 0.015, '#f0b429', i * 0.45, 0.86, -0.125, { rx: Math.PI / 2 }), tube(0.028, 0.028, 0.015, '#d9dbe0', i * 0.45, 0.99, -0.125, { rx: Math.PI / 2 })]),
      boite(0.6, 0.045, 0.17, NOIR, 0, 0.78, 0.12, {}, 0.012), ...serie(12, (i) => boite(0.042, 0.012, 0.14, '#ffffff', -0.27 + i * 0.049, 0.82, 0.125, {}, 0.003)), ...[0, 1, 3, 4, 5, 7, 8, 10].map((i) => boite(0.022, 0.02, 0.08, NOIR, -0.245 + i * 0.049, 0.825, 0.09, {}, 0.003)),
      ...chaise(0, p / 2 - 0.06, Math.PI, '#e3c293', BOIS),
    ],
    lumieres: [boite(0.56, 0.34, 0.012, '#4f7fd0', 0, 0.95, -0.216, {}, 0.004), ...serie(9, (i) => boite(0.03, 0.05 + alea(i) * 0.17, 0.012, i % 2 ? '#7ff0c0' : '#ffe07a', -0.22 + i * 0.055, 1.0, -0.208, {}, 0.003))],
  }),
  // ---------- Cuisine ----------
  laveLinge: (l, p) => ({
    pieces: [0, 0.95].flatMap((y, i) => [
      boite(l, 0.93, p - 0.04, BLANC, 0, y, -0.02, {}, 0.04), anneau(0.27, 0.045, i ? METAL : '#b5bcc8', { y: y + 0.45, z: p / 2 - 0.04 }), tube(0.25, 0.25, 0.03, i ? '#3f4552' : '#6f9fc4', 0, y + 0.435, p / 2 - 0.04, { rx: Math.PI / 2 }),
      boite(0.3, 0.06, 0.02, '#cfd5dd', -0.25, y + 0.81, p / 2 - 0.03, {}, 0.01), tube(0.05, 0.05, 0.04, METAL, 0.3, y + 0.82, p / 2 - 0.03, { rx: Math.PI / 2 }),
    ]),
  }),
  evier: (l, p) => ({
    pieces: [
      ...meubleBas(l, p, 3), boite(l * 0.86, 0.02, p * 0.68, METAL, 0, 0.925, 0.02, {}, 0.01), boite(l * 0.36, 0.03, p * 0.52, '#7e858f', -l * 0.2, 0.925, 0.02, {}, 0.01),
      ...serie(6, (i) => boite(0.02, 0.02, p * 0.5, '#e4e8ed', l * 0.08 + i * 0.1, 0.94, 0.02, {}, 0.005)),
      tube(0.025, 0.03, 0.3, METAL, -l * 0.2, 0.93, -p * 0.36), anneau(0.1, 0.022, METAL, { x: -l * 0.2, y: 1.23, z: -p * 0.36 + 0.1, ry: Math.PI / 2 }, Math.PI),
      tube(0.05, 0.05, 0.17, '#f2c14e', l * 0.36, 0.93, -p * 0.36), boite(0.14, 0.06, 0.1, '#8fcf6a', -l * 0.42, 0.93, -p * 0.32, {}, 0.02),
    ],
  }),
  gaziniere: (l, p) => ({
    pieces: [
      boite(l - 0.02, 0.9, p - 0.04, '#e3e5e9', 0, 0, -0.02, {}, 0.03), boite(l - 0.02, 0.03, p - 0.06, '#3a3c45', 0, 0.9, -0.02, {}, 0.01), boite(l - 0.2, 0.42, 0.03, '#2c2e37', 0, 0.16, p / 2 - 0.03, {}, 0.02), boite(l - 0.26, 0.035, 0.05, METAL, 0, 0.61, p / 2, {}, 0.015),
      ...serie(5, (i) => tube(0.035, 0.035, 0.04, NOIR, -0.32 + i * 0.16, 0.73, p / 2 - 0.02, { rx: Math.PI / 2 })),
      ...[[-0.23, -0.2], [0.23, -0.2], [-0.23, 0.2], [0.23, 0.2]].flatMap(([x, z]) => [anneau(0.13, 0.016, '#15161b', { x, y: 0.945, z, rx: Math.PI / 2 }), tube(0.05, 0.06, 0.02, '#6d717c', x, 0.93, z)]),
      tube(0.18, 0.17, 0.2, '#e0503f', 0.23, 0.96, -0.2), tube(0.185, 0.185, 0.03, '#f07a62', 0.23, 1.16, -0.2), bille(NOIR, 0.23, 1.21, -0.2, 0.03), ...[-1, 1].map((i) => bille('#b53a2c', 0.23 + i * 0.2, 1.1, -0.2, [0.05, 0.025, 0.035])),
    ],
  }),
  laveVaisselle: (l, p) => ({
    pieces: [
      ...meubleBas(l, p, 1, '#9aa0a9'), tube(0.12, 0.09, 0.16, '#fbf6ec', -0.25, 0.93, -0.1), ...serie(3, (i) => tube(0.012, 0.012, 0.3, ['#c98d52', '#b9793f', '#e0b27a'][i], -0.28 + i * 0.04, 1, -0.1, { rz: 0.16 - i * 0.16 }, 8)),
      boite(0.36, 0.03, 0.26, '#c99457', 0.18, 0.93, 0.05, { ry: 0.2 }, 0.012), bille('#e2a357', 0.17, 1, 0.05, [0.15, 0.07, 0.08], { ry: 0.2 }),
    ],
  }),
  lingeSale: () => ({ pieces: [tube(0.26, 0.21, 0.55, '#d9bd8f', 0, 0, 0), anneau(0.26, 0.025, '#b8945c', { y: 0.55, rx: Math.PI / 2 }), bille('#7cc7ee', -0.06, 0.55, 0.05, [0.16, 0.12, 0.15]), bille('#e85d9e', 0.09, 0.56, -0.05, [0.13, 0.1, 0.13]), bille(BLANC, 0.05, 0.57, 0.1, [0.1, 0.08, 0.1])] }),
  aspirateur: () => ({
    pieces: [boite(0.3, 0.22, 0.3, '#d8402f', 0, 0.05, 0, {}, 0.1), ...[-1, 1].map((i) => tube(0.07, 0.07, 0.05, NOIR, i * 0.14, 0, 0.02, { rz: Math.PI / 2, y: 0.08 })), tube(0.025, 0.025, 1, GRIS, 0.1, 0.1, -0.12, { rx: -0.1 }, 10), boite(0.3, 0.06, 0.12, NOIR, 0.1, 0, 0.16, {}, 0.02)],
  }),
  planDeTravail: (l, p) => ({
    pieces: [
      ...meubleBas(l, p, 4), boite(0.32, 0.26, 0.3, '#d9dce1', -l / 2 + 0.35, 0.93, -0.15, {}, 0.05), boite(0.22, 0.02, 0.06, NOIR, -l / 2 + 0.35, 1.185, -0.15, {}, 0.005),
      tube(0.09, 0.08, 0.24, '#7fb7a4', 0.05, 0.93, -0.2), tube(0.08, 0.07, 0.19, '#f4c56a', 0.27, 0.93, -0.2), tube(0.07, 0.06, 0.15, '#ef8d6b', 0.47, 0.93, -0.2), ...plante(l / 2 - 0.3, 0.93, -0.12, 0.8),
      tube(0.17, 0.11, 0.1, BLANC, -0.35, 0.93, 0.05), ...serie(4, (i) => bille('#f2c14e', -0.35 + Math.sin(i * 1.7) * 0.07, 1.05, 0.05 + Math.cos(i * 1.7) * 0.07, [0.07, 0.05, 0.05])),
    ],
  }),
  placardHaut: (l, p) => ({ pieces: [boite(l, 1.75, p - 0.04, OMBRE, 0, 0, -0.02, {}, 0.02), ...[-1, 1].flatMap((i) => [boite(l / 2 - 0.04, 1.66, 0.04, BLANC, i * (l / 4), 0.05, p / 2 - 0.03, {}, 0.02), boite(0.025, 0.24, 0.03, METAL, i * 0.07, 0.8, p / 2 + 0.01, {}, 0.01)])] }),
  frigo: (l, p) => ({
    pieces: [
      boite(l - 0.04, 1.75, p - 0.04, '#51555f', 0, 0, -0.02, {}, 0.05), boite(l - 0.06, 1.12, 0.05, '#5d626d', 0, 0.6, p / 2 - 0.03, {}, 0.03), boite(l - 0.06, 0.52, 0.05, '#5d626d', 0, 0.05, p / 2 - 0.03, {}, 0.03),
      boite(0.035, 0.5, 0.04, METAL, -l / 2 + 0.13, 0.85, p / 2 + 0.02, {}, 0.015), boite(0.035, 0.24, 0.04, METAL, -l / 2 + 0.13, 0.26, p / 2 + 0.02, {}, 0.015),
      boite(0.24, 0.2, 0.012, '#fff7dc', 0.12, 1.25, p / 2, { rz: 0.06 }, 0.004), bille('#e8483f', 0.12, 1.45, p / 2 + 0.01, 0.025), bille('#3a8ee6', 0.3, 1.1, p / 2 + 0.01, 0.03), bille('#f2c14e', 0.02, 1.08, p / 2 + 0.01, 0.03),
    ],
  }),
  // ---------- Chambre des enfants ----------
  piscine: (l) => {
    const r = l / 2
    const teintes = ['#fffdf8', '#e9d7bb', '#c39a6b', '#fffdf8', '#efe2cd']
    return {
      pieces: [
        tube(r, r, 0.42, '#5fae6f', 0, 0, 0, {}, 40), anneau(r - 0.05, 0.075, '#6fc07f', { y: 0.42, rx: Math.PI / 2 }), tube(r - 0.09, r - 0.09, 0.02, '#d9c4a2', 0, 0.42, 0, {}, 32),
        ...serie(120, (i) => {
          const d = Math.sqrt((i + 0.5) / 120) * (r - 0.15)
          const a = i * 2.39996
          return bille(teintes[Math.floor(alea(i) * 5)], Math.sin(a) * d, 0.45 + alea(i + 9) * 0.05, Math.cos(a) * d, 0.075)
        }),
        bille('#fffdf8', r + 0.22, 0.075, 0.32, 0.075), bille('#c39a6b', 0.2, 0.075, r + 0.2, 0.075), bille('#e9d7bb', r + 0.05, 0.075, 0.62, 0.075),
      ],
    }
  },
  coffre: (l, p) => ({
    pieces: [
      boite(l, 0.42, p, '#f4c56a', 0, 0, 0, {}, 0.04), boite(l - 0.1, 0.03, p - 0.1, '#8a6a34', 0, 0.41, 0, {}, 0.01), boite(l, 0.06, 0.5, '#f7d58d', 0, 0.42, -p / 2 - 0.02, { rx: -1.3, y: 0.66 }, 0.02),
      ...[-0.3, 0, 0.3].map((x, i) => bille(['#e85d9e', '#3a8ee6', '#2fb380'][i], x, 0.22, p / 2, [0.07, 0.07, 0.015])),
      bille('#e8483f', -0.3, 0.52, 0.05, 0.15), boite(0.2, 0.2, 0.2, '#3a8ee6', 0.02, 0.42, 0.1, { ry: 0.4, rz: 0.2 }, 0.03), bille('#b9793f', 0.3, 0.52, 0, 0.13), bille('#b9793f', 0.22, 0.65, 0, 0.05), bille('#b9793f', 0.38, 0.65, 0, 0.05), bille('#f1d3a6', 0.3, 0.5, 0.11, [0.06, 0.05, 0.04]), cone(0.09, 0.24, '#8fcf6a', 0.05, 0.6, -0.12),
    ],
  }),
  litSuperpose: (l, p) => {
    const marches = 0.62 // l'escalier est au bout, côté fenêtre
    const long = l - marches
    const x = marches / 2
    const poteau = (dx: number, dz: number) => boite(0.11, 1.85, 0.11, '#f7f5f1', x + dx * (long / 2 - 0.055), 0, dz * (p / 2 - 0.055), {}, 0.03)
    const cadre = (y: number): Pieces => [
      ...[-1, 1].map((c) => boite(long, 0.2, 0.08, '#ffffff', x, y, c * (p / 2 - 0.05), {}, 0.03)), ...[-1, 1].map((c) => boite(0.08, 0.2, p, '#ffffff', x + c * (long / 2 - 0.05), y, 0, {}, 0.03)), boite(long - 0.1, 0.05, p - 0.1, '#f7f5f1', x, y, 0, {}, 0.01),
    ]
    const couchage = (y: number, drap: string, oreiller: string) => lit(long - 0.2, p - 0.24, drap, oreiller, y).map((g) => g.rotateY(Math.PI).translate(x, 0, 0))
    return {
      pieces: [
        poteau(-1, -1), poteau(1, -1), poteau(-1, 1), poteau(1, 1), ...cadre(0.2), ...cadre(1.14),
        ...couchage(0.3, '#4aa0b5', '#f4c56a'), ...couchage(1.22, '#ef8fb4', '#fff2c9'),
        // La barrière du haut
        ...[-1, 1].map((c) => boite(long, 0.09, 0.06, '#ffffff', x, 1.7, c * (p / 2 - 0.05), {}, 0.025)), ...[-1, 1].map((c) => boite(0.06, 0.09, p, '#ffffff', x + c * (long / 2 - 0.05), 1.7, 0, {}, 0.025)),
        // L'escalier, avec ses tiroirs
        ...serie(4, (i) => boite(marches, 0.3 * (i + 1), p / 4, i % 2 ? '#ffffff' : '#eeebe6', -l / 2 + marches / 2, 0, p / 2 - (i + 0.5) * (p / 4), {}, 0.025)),
        // Les doudous
        bille('#c9b8f2', x + 0.55, 1.62, -p * 0.32, [0.14, 0.15, 0.12]), bille('#c9b8f2', x + 0.55, 1.8, -p * 0.32, 0.11), ...[-1, 1].map((c) => bille('#c9b8f2', x + 0.55 + c * 0.05, 1.94, -p * 0.32, [0.03, 0.1, 0.03])),
      ],
    }
  },
  bibliotheque: (l, p) => ({
    pieces: [
      boite(l, 1.12, 0.05, '#efe3cd', 0, 0, -p / 2 + 0.03, {}, 0.02), ...[-1, 1].map((c) => boite(0.07, 1.16, p, BLANC, c * (l / 2 - 0.035), 0, 0, {}, 0.02)), ...[0, 0.4, 0.8].map((y) => boite(l, 0.05, p, BLANC, 0, y, 0, {}, 0.015)),
      ...livres(-l / 2 + 0.1, 0.25, 0.05, 0.05, 0.32, 0), ...livres(-l / 2 + 0.45, l / 2 - 0.1, 0.45, 0.05, 0.32, 21), ...livres(-l / 2 + 0.1, 0.42, 0.85, 0.05, 0.34, 44),
      // Un grand album posé de face, bien visible
      boite(0.42, 0.36, 0.05, '#8e6cef', 0.62, 0.86, 0.14, { rx: -0.18 }, 0.015), bille('#ffd84d', 0.62, 1.05, 0.175, [0.09, 0.09, 0.02]), bille('#ffd84d', -l / 2 + 0.24, 0.55, 0.1, 0.09), boite(0.34, 0.3, 0.28, '#7fb7a4', 0.62, 0.05, 0.05, {}, 0.03),
    ],
  }),
  tableDessin: (l, p) => ({
    pieces: [
      boite(l, 0.06, p * 0.56, '#ffffff', 0, 0.56, -p * 0.22, {}, 0.025), ...[-1, 1].flatMap((i) => [-0.44, 0].map((z) => tube(0.03, 0.025, 0.56, BOIS, i * (l / 2 - 0.08), 0, p * z + 0.02))),
      boite(0.46, 0.012, 0.32, '#fffdf4', -0.05, 0.62, -p * 0.2, { ry: 0.1 }, 0.003), anneau(0.09, 0.012, '#e8483f', { x: -0.05, y: 0.634, z: -p * 0.2, rx: Math.PI / 2 }), anneau(0.06, 0.012, '#f2c14e', { x: -0.05, y: 0.634, z: -p * 0.2, rx: Math.PI / 2 }), bille('#3a8ee6', 0.08, 0.635, -p * 0.12, [0.04, 0.006, 0.03]),
      ...['#e8483f', '#3a8ee6', '#2fb380', '#f2c14e', '#8e6cef'].map((c, i) => tube(0.016, 0.016, 0.24, c, 0.33 + (i % 3) * 0.035, 0.66, -p * 0.32 + Math.floor(i / 3) * 0.04, { rz: (i - 2) * 0.1 }, 8)), tube(0.075, 0.07, 0.14, '#7cc7ee', 0.37, 0.62, -p * 0.31),
      ...['#e8483f', '#f2c14e', '#3a8ee6', '#2fb380'].map((c, i) => tube(0.045, 0.045, 0.06, c, -0.4 + (i % 2) * 0.11, 0.62, -p * 0.36 + Math.floor(i / 2) * 0.11)),
      ...chaise(0, p * 0.24, Math.PI, '#f0803c', BOIS),
    ],
  }),
  // L'armoire est ouverte : d'en haut, on voit tout de suite les vêtements.
  armoireEnfants: (l, p) => {
    const habits = ['#e85d9e', '#3a8ee6', '#f2c14e', '#2fb380', '#8e6cef', '#f0803c', '#7cc7ee', '#d8402f', '#f6b3cd']
    return {
      pieces: [
        boite(l, 1.3, 0.06, '#ead9bd', 0, 0, -p / 2 + 0.03, {}, 0.02), ...[-1, 1].map((c) => boite(0.08, 1.3, p, BLANC, c * (l / 2 - 0.04), 0, 0, {}, 0.02)), boite(0.06, 1.24, p - 0.05, BLANC, l * 0.17, 0, 0, {}, 0.02), boite(l, 0.12, p, BLANC, 0, 0, 0, {}, 0.02),
        tube(0.022, 0.022, l * 0.64, METAL, -l * 0.155, 1.2, 0, { rz: Math.PI / 2, y: 1.22 }),
        ...habits.flatMap((c, i) => vetement(c, -l / 2 + 0.2 + i * 0.165, 0, 1.17, 0.75 + alea(i) * 0.2, i % 3 === 0)),
        ...[0.42, 0.78, 1.14].map((y) => boite(l * 0.3, 0.05, p - 0.06, BLANC, l * 0.325, y, 0, {}, 0.015)),
        ...serie(3, (i) => boite(0.44, 0.1, 0.4, habits[(i * 2 + 1) % 9], l * 0.325, 0.47 + i * 0.09, 0.03, {}, 0.045)), ...serie(2, (i) => boite(0.4, 0.1, 0.38, habits[i + 5], l * 0.325, 0.83 + i * 0.09, 0.03, {}, 0.045)),
        // Une casquette et des bottes
        bille('#d8402f', l * 0.325, 1.22, 0.02, [0.17, 0.14, 0.17]), bille('#a8301f', l * 0.325, 1.21, 0.18, [0.13, 0.025, 0.12]), ...[-0.1, 0.1].map((x) => boite(0.14, 0.24, 0.24, '#f2c14e', l * 0.325 + x, 0.12, 0.08, {}, 0.05)),
      ],
    }
  },
  // ---------- Entrée ----------
  paillasson: (l, p) => ({ pieces: [boite(l, 0.03, p, '#a8835a', 0, 0.002, 0, {}, 0.012), boite(l - 0.12, 0.03, p - 0.12, '#c49a6b', 0, 0.006, 0, {}, 0.012)] }),
  porteManteaux: (l) => ({
    pieces: [boite(l, 0.1, 0.04, BOIS, 0, 1.55, -0.06, {}, 0.015), ...[-0.24, 0, 0.24].map((x) => bille(BOIS_FONCE, x, 1.58, 0, 0.03)), boite(0.24, 0.72, 0.12, '#3f6fa8', -0.22, 0.86, 0.01, {}, 0.055), boite(0.22, 0.52, 0.12, '#e85d9e', 0.03, 1.05, 0.01, {}, 0.055), boite(0.2, 0.48, 0.12, '#2f8f7a', 0.25, 1.08, 0.01, {}, 0.055)],
  }),
  meubleChaussures: (l, p) => ({
    pieces: [boite(l, 0.56, p, BLANC, 0, 0.02, 0, {}, 0.03), ...[-1, 1].map((i) => boite(l / 2 - 0.05, 0.44, 0.03, '#ffffff', i * (l / 4), 0.08, p / 2, {}, 0.015)), ...[-1, 1].map((i) => boite(0.2, 0.025, 0.03, BOIS, i * (l / 4), 0.44, p / 2 + 0.015, {}, 0.01)), tube(0.12, 0.08, 0.06, '#7fb7a4', -l / 2 + 0.3, 0.58, 0), bille(METAL, -l / 2 + 0.3, 0.64, 0, [0.05, 0.02, 0.03]), ...[-0.12, 0.12].map((x) => bille('#f0803c', x - 0.35, 0.05, p / 2 + 0.17, [0.075, 0.06, 0.14]))],
  }),
  // La cachette d'Alma : un carton ouvert.
  carton: (l, p) => ({
    pieces: [
      boite(l, 0.03, p, '#b98a56', 0, 0, 0, {}, 0.008), ...[-1, 1].map((c) => boite(0.025, 0.32, p, '#cfa06a', c * (l / 2 - 0.012), 0, 0, {}, 0.008)), boite(l, 0.32, 0.025, '#c4945e', 0, 0, -p / 2 + 0.012, {}, 0.008), boite(l, 0.26, 0.025, '#d8ab76', 0, 0, p / 2 - 0.012, {}, 0.008),
      ...[-1, 1].map((c) => boite(0.2, 0.02, p - 0.04, '#dcb283', c * (l / 2 + 0.07), 0.27, 0, { rz: -c * 0.6 }, 0.006)), bille('#e85d9e', 0, 0.13, p / 2, [0.05, 0.045, 0.01]), ...[-0.055, -0.02, 0.02, 0.055].map((x) => bille('#e85d9e', x, 0.19 - Math.abs(x) * 0.35, p / 2, [0.018, 0.022, 0.01])),
    ],
  }),
  // Posé sur le meuble à chaussures.
  cartable: () => ({
    pieces: [
      boite(0.5, 0.46, 0.24, '#3a8ee6', 0, 0.58, 0, {}, 0.07), boite(0.52, 0.27, 0.28, '#2c74c4', 0, 0.8, 0.005, {}, 0.07), boite(0.36, 0.17, 0.08, '#5aa6f2', 0, 0.61, 0.14, {}, 0.03), ...[-0.13, 0.13].flatMap((x) => [boite(0.05, 0.2, 0.02, '#ffd84d', x, 0.74, 0.155, {}, 0.008), boite(0.085, 0.06, 0.03, '#ffffff', x, 0.72, 0.165, {}, 0.01)]),
      anneau(0.08, 0.02, '#2c74c4', { y: 1.07 }, Math.PI), ...[['#f0803c', -0.09], ['#2fb380', 0], ['#e85d9e', 0.08]].map(([c, x]) => tube(0.02, 0.02, 0.2, c as string, x as number, 1.0, -0.08, {}, 8)),
    ],
  }),
  // ---------- Couloir et petites pièces ----------
  etageres: (l, p) => ({
    pieces: [
      ...[-1, 1].map((c) => boite(0.06, 1.6, p, BLANC, c * (l / 2 - 0.03), 0, 0, {}, 0.02)), ...[0.05, 0.55, 1.05, 1.55].map((y) => boite(l, 0.05, p, BLANC, 0, y, 0, {}, 0.015)),
      ...[0.1, 0.6, 1.1].flatMap((y, j) => serie(3, (i) => boite(0.36, 0.3 + alea(i + j * 3) * 0.08, p - 0.15, ['#d9bd8f', '#7fb7a4', '#ef8d6b', '#9db7dd', '#f4c56a'][(i + j * 2) % 5], -l / 3.2 + i * (l / 3.2), y, 0, {}, 0.03))),
      boite(0.5, 0.26, p - 0.2, '#b8895a', -0.25, 1.6, 0, {}, 0.02), boite(0.4, 0.2, p - 0.3, '#c99c6b', 0.35, 1.6, 0, { ry: 0.2 }, 0.02),
    ],
  }),
  toilettes: (_, p) => ({
    pieces: [boite(0.62, 0.5, 0.26, '#ffffff', 0, 0.36, -p / 2 + 0.14, {}, 0.06), boite(0.12, 0.03, 0.08, METAL, 0, 0.86, -p / 2 + 0.14, {}, 0.01), tube(0.2, 0.16, 0.34, '#f2f2f2', 0, 0, -0.05), bille('#ffffff', 0, 0.36, 0.06, [0.3, 0.13, 0.4]), bille('#e6ebf0', 0, 0.45, 0.06, [0.28, 0.05, 0.37]), tube(0.06, 0.06, 0.12, '#ffffff', -0.52, 0.5, -p / 2 + 0.1, { rz: Math.PI / 2, y: 0.7 }), boite(0.22, 0.12, 0.16, '#7fb7a4', 0.55, 0, -0.2, {}, 0.03)],
  }),
  lavabo: (l, p) => ({
    pieces: [
      boite(l * 0.9, 0.62, p - 0.1, BOIS, 0, 0.06, -0.04, {}, 0.02), boite(l * 0.42, 0.5, 0.03, '#e3c293', -l * 0.22, 0.12, p / 2 - 0.08, {}, 0.015), boite(l * 0.42, 0.5, 0.03, '#e3c293', l * 0.22, 0.12, p / 2 - 0.08, {}, 0.015), boite(l, 0.17, p, '#ffffff', 0, 0.68, 0, {}, 0.06), bille('#d9e4ea', 0, 0.85, 0.04, [l * 0.36, 0.03, p * 0.34]),
      tube(0.022, 0.028, 0.2, METAL, 0, 0.84, -p * 0.36), boite(0.04, 0.03, 0.18, METAL, 0, 1.02, -p * 0.24, {}, 0.012), tube(0.05, 0.045, 0.11, '#7cc7ee', l * 0.36, 0.85, -0.15), ...['#e85d9e', '#2f8f7a', '#f2c14e'].map((c, i) => tube(0.01, 0.01, 0.2, c, l * 0.36 + (i - 1) * 0.02, 0.9, -0.15, { rz: (1 - i) * 0.2 }, 6)),
    ],
  }),
  litiere: (l, p) => ({ pieces: [boite(l * 0.92, 0.22, p * 0.86, '#6f8fae', 0, 0, 0, {}, 0.05), boite(l * 0.8, 0.03, p * 0.7, '#e6dcc8', 0, 0.2, 0, {}, 0.01), boite(0.05, 0.03, 0.26, '#f0803c', 0.2, 0.23, 0.05, { ry: 0.6 }, 0.01)] }),
  baignoire: (l, p) => ({
    pieces: [
      boite(l, 0.52, p, '#ffffff', 0, 0, 0, {}, 0.05), boite(l - 0.28, 0.03, p - 0.28, '#9fd8ea', 0, 0.51, 0, {}, 0.014), ...serie(16, (i) => bille('#ffffff', -l / 2 + 0.35 + alea(i) * 0.75, 0.55, (alea(i + 40) - 0.5) * (p - 0.5), 0.05 + alea(i + 20) * 0.06)),
      ...[-1, 1].map((c) => boite(l, 0.08, 0.12, '#ffffff', 0, 0.5, c * (p / 2 - 0.06), {}, 0.035)), ...[-1, 1].map((c) => boite(0.13, 0.08, p, '#ffffff', c * (l / 2 - 0.065), 0.5, 0, {}, 0.035)),
      // Le canard
      bille('#ffd23f', 0.35, 0.6, 0.05, [0.12, 0.08, 0.09]), bille('#ffd23f', 0.43, 0.7, 0.05, 0.065), cone(0.025, 0.06, '#f0803c', 0.5, 0.67, 0.05, { rz: -Math.PI / 2, y: 0.7 }), tube(0.022, 0.022, 0.24, METAL, l / 2 - 0.12, 0.56, 0), tube(0.022, 0.022, 0.16, METAL, l / 2 - 0.2, 0.78, 0, { rz: Math.PI / 2, y: 0.79 }),
    ],
  }),
  // ---------- Chambre des parents ----------
  armoireMiroir: (l, p) => ({ pieces: [boite(l, 2, p - 0.06, BLANC, 0, 0, -0.03, {}, 0.03), ...[-1, 1].flatMap((i) => [boite(l / 2 - 0.04, 1.9, 0.04, '#ffffff', i * (l / 4), 0.05, p / 2 - 0.04, {}, 0.015), boite(l / 2 - 0.2, 1.72, 0.02, '#c4dbe6', i * (l / 4), 0.14, p / 2 - 0.015, {}, 0.006), boite(0.1, 1.5, 0.012, '#e3f1f6', i * (l / 4) - 0.2, 0.25, p / 2 - 0.004, { rz: -0.22 }, 0.004), boite(0.03, 0.3, 0.04, METAL, i * 0.06, 0.8, p / 2, {}, 0.01)])] }),
  chevet: (l, p) => ({ pieces: [boite(l, 0.42, p, BOIS_FONCE, 0, 0.05, 0, {}, 0.03), boite(l - 0.1, 0.16, 0.03, '#c08d5b', 0, 0.24, p / 2, {}, 0.012), tube(0.07, 0.09, 0.12, '#f3e7d3', 0, 0.47, 0)], lumieres: [tube(0.1, 0.17, 0.2, '#fbeccb', 0, 0.6, 0)] }),
  litDouble: (l, p) => ({
    // Tête de lit contre le mur : la longueur du lit va de l'arrière vers l'avant.
    pieces: [
      boite(l, 0.24, p, BOIS_FONCE, 0, 0.06, 0, {}, 0.04), boite(l + 0.04, 0.95, 0.12, '#b98f63', 0, 0, -p / 2 + 0.06, {}, 0.05), boite(l - 0.08, 0.24, p - 0.2, '#ffffff', 0, 0.28, 0.06, {}, 0.09), boite(l + 0.02, 0.2, p * 0.62, '#c96f55', 0, 0.36, p * 0.19, {}, 0.08), boite(l + 0.04, 0.1, p * 0.13, '#fdf3e4', 0, 0.48, -p * 0.12, {}, 0.045),
      ...[-1, 1].map((i) => boite(l * 0.4, 0.17, 0.48, '#fffaf0', i * l * 0.23, 0.5, -p / 2 + 0.42, { rx: -0.2 }, 0.08)),
    ],
  }),
  coinSport: (l) => ({
    pieces: [boite(l * 0.62, 0.05, 0.62, '#b79bdc', l * 0.1, 0.002, 0.33, {}, 0.02), tube(0.3, 0.32, 0.04, '#4b4f59', -l * 0.25, 0, -0.25), tube(0.028, 0.028, 2.35, '#e2e6ec', -l * 0.25, 0.04, -0.25), ...[0, 0.24].flatMap((z) => [tube(0.018, 0.018, 0.26, METAL, l * 0.38, 0, -0.35 + z, { rz: Math.PI / 2, y: 0.07 }), ...[-1, 1].map((c) => tube(0.07, 0.07, 0.07, '#e85d9e', l * 0.38 + c * 0.12, 0, -0.35 + z, { rz: Math.PI / 2, y: 0.07 }))])],
  }),
  commodeBois: (l, p) => ({ pieces: [boite(l, 0.78, p, '#b98352', 0, 0.06, 0, {}, 0.03), ...[0, 1, 2].flatMap((j) => [boite(l - 0.12, 0.2, 0.03, '#cb9866', 0, 0.12 + j * 0.23, p / 2, {}, 0.012), ...[-1, 1].map((i) => bille('#f3dfbf', i * l * 0.25, 0.22 + j * 0.23, p / 2 + 0.03, 0.028))]), ...plante(-l / 2 + 0.28, 0.84, 0, 0.9), boite(0.3, 0.38, 0.03, '#f3e3c4', 0.35, 0.84, -0.1, { rx: -0.12 }, 0.012), bille('#c96f55', 0.35, 1.04, -0.075, [0.1, 0.12, 0.01]), tube(0.045, 0.055, 0.14, '#e8a0b4', 0.02, 0.84, 0.06), bille('#e8c766', 0.02, 1, 0.06, 0.03)] }),
  // Posé presque à plat sur la commode du séjour : d'en haut, on voit bien son écran.
  ipad: () => ({
    pieces: [boite(0.4, 0.09, 0.12, BOIS_FONCE, 0, 0.86, -0.14, {}, 0.02), boite(0.8, 0.05, 0.6, '#2b2c35', 0, 0.9, 0, { rx: 0.2 }, 0.024)],
    lumieres: [
      boite(0.7, 0.02, 0.5, '#43c79a', 0, 0.922, 0, { rx: 0.2 }, 0.008), bille('#ffffff', 0, 0.955, 0, [0.21, 0.02, 0.1], { rx: 0.2 }), ...[-1, 1].map((c) => bille('#ffffff', c * 0.17, 0.945, 0.05, [0.075, 0.02, 0.1], { rx: 0.2, ry: c * 0.4 })),
      boite(0.1, 0.02, 0.03, '#2b2c35', -0.1, 0.966, -0.005, { rx: 0.2 }, 0.005), boite(0.03, 0.02, 0.1, '#2b2c35', -0.1, 0.966, -0.005, { rx: 0.2 }, 0.005), bille('#e8483f', 0.08, 0.972, 0.015, [0.026, 0.012, 0.026]), bille('#3a8ee6', 0.14, 0.978, -0.02, [0.026, 0.012, 0.026]),
    ],
  }),
}

export { ALLUME, BOIS, BLANC }
