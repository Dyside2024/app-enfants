import { ExtrudeGeometry, Shape } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'
import { bille, boite, tube, type Pieces } from './formes'
import { BLANC, BOIS, type Forme } from './meubles'

/* Ce qui est accroché aux murs. Le mur est en z = 0, l'objet dépasse vers les z positifs ; `l` = largeur. */

const cadre = (l: number, h: number, x: number, y: number, bord: string, fond: string): Pieces => [boite(l, h, 0.05, bord, x, y, 0.03, {}, 0.02), boite(l - 0.1, h - 0.1, 0.02, fond, x, y + 0.05, 0.055, {}, 0.004)]
/** Un rond, une colline… posés à plat sur un tableau. */
const plat = (c: string, x: number, y: number, rx: number, ry: number, z = 0.066) => bille(c, x, y, z, [rx, ry, 0.006])

/** Une étoile à cinq branches, à plat. */
export function etoile(r: number, epais = 0.04): ExtrudeGeometry {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? r * 0.52 : r
    const [x, y] = [q * Math.sin((Math.PI * i) / 5), q * Math.cos((Math.PI * i) / 5)]
    if (i) s.lineTo(x, y)
    else s.moveTo(x, y)
  }
  s.closePath()
  return new ExtrudeGeometry(s, { depth: epais, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: epais * 0.4, bevelSegments: 2 })
}

const rideau = (x: number, couleur: string): Pieces => Array.from({ length: 5 }, (_, i) => tube(0.045, 0.06, 1.72, couleur, x + (i - 2) * 0.075, 0.55, 0.17, {}, 10))
const rideaux = (l: number, couleur: string): Pieces => [
  tube(0.022, 0.022, l + 0.7, BOIS, 0, 2.29, 0.17, { rz: Math.PI / 2, y: 2.3 }, 12), ...[-1, 1].map((c) => bille(BOIS, c * (l / 2 + 0.36), 2.3, 0.17, 0.045)),
  ...rideau(-l / 2 - 0.13, couleur), ...rideau(l / 2 + 0.13, couleur),
]

export const ACCROCHABLES: Record<string, (l: number) => Forme> = {
  television: (l) => ({ pieces: [boite(l, 1.16, 0.07, '#1c1c23', 0, 0.78, 0.05, {}, 0.03)], lumieres: [boite(l - 0.09, 1.06, 0.012, '#27304a', 0, 0.83, 0.088, {}, 0.004)] }),
  miroirRond: () => ({ pieces: [tube(0.42, 0.42, 0.04, BOIS, 0, 0, 0.03, { rx: Math.PI / 2, y: 1.6 }, 40), tube(0.37, 0.37, 0.05, '#c9e0ea', 0, 0, 0.035, { rx: Math.PI / 2, y: 1.6 }, 40)] }),
  miroirRect: (l) => ({ pieces: [boite(l, 0.95, 0.05, BOIS, 0, 1.15, 0.03, {}, 0.02), boite(l - 0.1, 0.85, 0.03, '#c9e0ea', 0, 1.2, 0.045, {}, 0.006), boite(0.08, 0.7, 0.01, '#eaf6fa', -l * 0.2, 1.27, 0.062, { rz: -0.35 }, 0.003)] }),
  tableaux: (l) => ({
    pieces: [
      ...cadre(l * 0.52, 0.72, -l * 0.24, 1.3, BOIS, '#fbf3e2'), plat('#f0a35c', -l * 0.24, 1.76, 0.12, 0.12), plat('#7fb7a4', -l * 0.3, 1.46, 0.2, 0.1), plat('#4f8f7c', -l * 0.18, 1.44, 0.18, 0.08, 0.07),
      ...cadre(l * 0.36, 0.42, l * 0.26, 1.62, BLANC, '#ef8d6b'), plat('#fbf3e2', l * 0.26, 1.83, 0.09, 0.12), ...cadre(l * 0.3, 0.3, l * 0.23, 1.25, '#3b3b42', '#cfe3ee'), plat('#e85d9e', l * 0.23, 1.4, 0.07, 0.07),
    ],
  }),
  rideaux: (l) => ({ pieces: rideaux(l, '#eadcc3') }),
  rideauxEnfants: (l) => ({ pieces: rideaux(l, '#f4c56a') }),
  horloge: () => ({ pieces: [tube(0.24, 0.24, 0.05, '#3b3b42', 0, 0, 0.03, { rx: Math.PI / 2, y: 1.75 }, 32), tube(0.2, 0.2, 0.06, '#ffffff', 0, 0, 0.03, { rx: Math.PI / 2, y: 1.75 }, 32), boite(0.02, 0.14, 0.01, '#3b3b42', 0, 1.75, 0.068, {}, 0.002), boite(0.1, 0.02, 0.01, '#e8483f', 0.05, 1.74, 0.07, {}, 0.002)] }),
  hotte: (l) => ({ pieces: [boite(l, 0.12, 0.55, '#c3c8d0', 0, 1.72, 0.28, {}, 0.03), boite(0.36, 0.62, 0.3, '#d5d9df', 0, 1.82, 0.16, {}, 0.03)], lumieres: [boite(0.5, 0.02, 0.2, '#fff0cf', 0, 1.71, 0.3, {}, 0.005)] }),
  etagere: (l) => ({ pieces: [boite(l, 0.05, 0.26, BOIS, 0, 1.5, 0.14, {}, 0.012), ...['#7fb7a4', '#ef8d6b', '#fbf3e2', '#f4c56a', '#9db7dd'].map((c, i) => tube(0.075, 0.06, 0.12 + (i % 2) * 0.05, c, -l / 2 + 0.18 + i * 0.26, 1.55, 0.14))] }),
  applique: () => ({ pieces: [boite(0.09, 0.18, 0.05, BOIS, 0, 1.68, 0.03, {}, 0.02)], lumieres: [tube(0.15, 0.09, 0.18, '#fbeccb', 0, 1.78, 0.14)] }),
  guirlande: (l) => ({
    pieces: Array.from({ length: 24 }, (_, i) => boite(l / 23, 0.014, 0.014, '#5a4a3a', ((i + 0.5) / 24 - 0.5) * l, 2.15 - Math.sin((((i + 0.5) / 24) * 3 % 1) * Math.PI) * 0.17, 0.05, {}, 0.003)),
    lumieres: Array.from({ length: 13 }, (_, i) => bille(['#ffd84d', '#ff9fc4', '#8fdcff', '#b8f0a0'][i % 4], (i / 12 - 0.5) * l, 2.1 - Math.sin((((i / 12) * 3) % 1) * Math.PI) * 0.17, 0.07, 0.05)),
  }),
  affiches: (l) => ({
    pieces: [
      ...cadre(l * 0.46, 0.62, -l * 0.26, 1.15, '#ffffff', '#33408a'), piece(etoile(0.13, 0.01), '#ffd84d', { x: -l * 0.26, y: 1.5, z: 0.06 }), plat('#ffffff', -l * 0.35, 1.32, 0.03, 0.03), plat('#ffffff', -l * 0.16, 1.65, 0.025, 0.025),
      ...cadre(l * 0.46, 0.62, l * 0.26, 1.15, '#ffffff', '#cdeeff'), plat('#5fae6f', l * 0.26, 1.4, 0.2, 0.13), plat('#5fae6f', l * 0.37, 1.57, 0.1, 0.08, 0.07), plat('#2d2a3e', l * 0.39, 1.59, 0.014, 0.018, 0.08), ...[-0.12, 0, 0.12].map((d) => plat('#f2c14e', l * 0.26 + d - 0.04, 1.53 - Math.abs(d) * 0.3, 0.035, 0.05, 0.075)),
    ],
  }),
  nuages: (l) => ({ pieces: [-0.38, 0.05, 0.4].flatMap((k, i) => [[0, 0, 0.17], [-0.17, -0.04, 0.12], [0.18, -0.03, 0.13]].map(([x, y, r]) => bille(['#dcecf7', '#fbe3ec', '#e6f3dc'][i], k * l + x, 2.12 + y + (i % 2) * 0.08, 0.03, [r, r * 0.75, 0.05]))) }),
  porteManteaux: (l) => ({
    pieces: [
      boite(l, 0.1, 0.04, BOIS, 0, 1.6, 0.03, {}, 0.015), ...[-0.25, 0, 0.25].map((x) => tube(0.02, 0.02, 0.12, '#a8764a', x, 0, 0.1, { rx: Math.PI / 2, y: 1.64 }, 10)),
      boite(0.25, 0.82, 0.15, '#3f6fa8', -0.25, 0.8, 0.13, {}, 0.065), boite(0.23, 0.56, 0.15, '#e85d9e', 0.01, 1.05, 0.13, {}, 0.065), boite(0.21, 0.5, 0.15, '#2f8f7a', 0.26, 1.12, 0.13, {}, 0.065),
    ],
  }),
  portesPlacard: (l) => ({ pieces: [boite(l, 2.15, 0.03, '#e6ddcd', 0, 0.03, 0.02, {}, 0.01), ...[-1, 1].flatMap((c) => [boite(l / 2 - 0.05, 2.05, 0.04, '#fffdf8', c * (l / 4), 0.07, 0.035, {}, 0.015), bille(BOIS, c * 0.09, 1.05, 0.08, 0.035)])] }),
}
