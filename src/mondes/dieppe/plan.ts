import type { Rond } from '../../appartement/deplacement'
import type { Rect } from '../../appartement/plan'
import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/*
 * Le plan de Dieppe. La mer est au fond (z petits). De gauche à droite : la maison de Papi Guitare et Fanny, le quai et
 * ses bateaux de pêche, la jetée en bois et son phare, puis la plage de galets et les falaises.
 */

export const [LARGE, PROFOND] = [52, 23]
/** La façade de la maison et le bord du quai. */
export const MUR = 12
/** La hauteur de l'eau et du fond. */
export const [EAU, FOND] = [-0.65, -1.35]

/** La maison : une grande pièce, le salon de musique à gauche et la cuisine à droite. */
export const MAISON = { x0: 1, x1: 12, z0: 5, milieu: 6.5, porte: 6.5, passage: 1.7, haut: 3.1 }
export const SCENE = { x: 3.15, z: 7.7 }
export const TABLE = { x: 9.5, z: 8.7, l: 2.3, p: 1.05, haut: 0.78 }
export const CANAPE = { x: 1.85, z: 10.2 }
export const CHEMINEE = { x: 6.3, z: 5.35 }

/** Le port : où s'arrête le quai, à droite. */
export const PORT = { x0: 13, x1: 36 }
/** Les bateaux à quai : [x, z, longueur, coque, bande, cabine]. Le premier part en mer avec l'enfant. */
export const CHALUTIER = { x: 30.6, z: 10.2 }
export const PECHE = { x: 16.2, z: 12.62 }
export const ETAL = { x: 22.6, z: 17.4 }
export const FILETS = { x: 27.2, z: 14.6 }
export const JETEE = { x0: 36, x1: 38.8, z0: 0.6 }
export const PHARE = { x: 37.4, z: 2.5, r: 0.85, balcon: 5.3 }
/** Le bord de l'eau sur la plage, et sa pente. */
export const [PENTE, RIVE] = [0.14, MUR + EAU / 0.14]
export const PLAGE = { x0: 39.3 }
export const RICOCHETS = { x: 42.2, z: 8.6 }
export const GALETS = { x: 46.2, z: 14.6 }
export const CERF = { x: 49, z: 18 }
/** Les cabines blanches, dos au bord droit. */
export const CABINES = [12.9, 14.8, 16.7]
export const LAMPES: [number, number][] = [[13.6, 18.4], [20.2, 13], [29.4, 18.4], [35.2, 13], [40, 18.6], [51.3, 21.2]]
export const BANCS: [number, number][] = [[17.6, 18.8], [32.6, 18.8]]
export const BITTES = [14.4, 18.4, 21.6, 24.6, 28.4, 33.2]
const CASIERS = { x: 25, z: 13.2 }
export const TAS_CASIERS = CASIERS

const dans = (x0: number, z0: number, x1: number, z1: number): Rect => [x0, z0, x1, z1]

function peindre(c: CanvasRenderingContext2D) {
  // Le quai : de grands pavés de grès gris et miel.
  c.fillStyle = '#b9ae9d'
  c.fillRect(0, 0, LARGE, PROFOND)
  for (let j = 0; j < 40; j++) {
    const z = MUR + 1.1 + j * 0.42
    for (let i = 0; i < 66; i++) {
      const x = i * 0.62 + (j % 2) * 0.31
      if (x > PLAGE.x0) break
      c.fillStyle = ['#c3b8a5', '#b6aa97', '#cabfae', '#aea594', '#bfb09a'][Math.floor(alea(i * 7 + j * 31) * 5)]
      c.beginPath()
      c.roundRect(x + 0.02, z + 0.02, 0.57, 0.37, 0.06)
      c.fill()
    }
  }
  // La bordure en granit, au bord de l'eau.
  for (let i = 0; i < 27; i++) {
    c.fillStyle = ['#d8d2c6', '#cfc8ba', '#dfd9cd'][i % 3]
    c.fillRect(13 + i * 1 + 0.02, MUR, 0.96, 1.04)
  }
  // Le pied de la maison : un petit trottoir de briques.
  for (let i = 0; i < 62; i++)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#c98a6c', '#bf7d60', '#d39678'][Math.floor(alea(i + j * 70) * 3)]
      c.fillRect(0.4 + i * 0.205, MUR + 0.05 + j * 0.27, 0.185, 0.245)
    }
  // Le parquet de la maison, puis le carrelage de la cuisine.
  for (let j = 0; j < 30; j++) {
    let x = 1
    for (let i = 0; x < 12; i++) {
      const l = 1 + alea(i * 5 + j * 13) * 1.3
      c.fillStyle = ['#c79a68', '#bd8f5e', '#cfa474', '#b88a5a'][Math.floor(alea(i + j * 17) * 4)]
      c.fillRect(x, 4.8 + j * 0.25, Math.min(l, 12 - x) - 0.015, 0.235)
      x += l
    }
  }
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6; j++) {
      c.fillStyle = (i + j) % 2 ? '#f3efe4' : '#4d7fae'
      c.fillRect(7.7 + i * 0.5, 4.8 + j * 0.5, 0.485, 0.485)
    }
  // Les galets : des milliers de petits ronds gris, blancs et roux.
  c.fillStyle = '#a9a7a2'
  c.fillRect(PLAGE.x0, 0, LARGE - PLAGE.x0, PROFOND)
  galets(c, PLAGE.x0 + 0.1, 0, LARGE, PROFOND, 13000)
  // La promenade en planches, au fond de la plage.
  for (let x = PLAGE.x0; x < LARGE; x += 0.32) {
    c.fillStyle = ['#c2a27c', '#b7966f', '#cbad89'][Math.floor(x * 3) % 3]
    c.fillRect(x, 19.6, 0.28, 2.2)
  }
}
/** Des galets peints dans un rectangle. */
export function galets(c: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number, n: number) {
  for (let i = 0; i < n; i++) {
    const [x, z, r] = [x0 + alea(i) * (x1 - x0), z0 + alea(i + 0.37) * (z1 - z0), 0.045 + alea(i + 400) * 0.075]
    const a = alea(i + 77) * 3
    c.fillStyle = '#6f6d6a66'
    c.beginPath()
    c.ellipse(x + 0.015, z + 0.03, r, r * 0.75, a, 0, 7)
    c.fill()
    c.fillStyle = ['#b9b8b5', '#9c9b99', '#d2d0cb', '#8b8c8e', '#c4b39b', '#e6e3dc', '#a59d94'][i % 7]
    c.beginPath()
    c.ellipse(x, z, r, r * 0.75, a, 0, 7)
    c.fill()
  }
}

const { porte, passage, x0, x1, z0 } = MAISON
const autour = (x: number, z: number, l: number, p: number): Rect => [x - l / 2, z - p / 2, x + l / 2, z + p / 2]
export const PLAN_DIEPPE: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindre,
  autour: '#2f6f86',
  terre: [[0, 0, PORT.x0, MUR], [0, MUR, LARGE, PROFOND]],
  fond: FOND,
  horizon: 'large',
  zones: [[0, MUR, LARGE, PROFOND], [x0, z0, x1, MUR], [JETEE.x0, JETEE.z0, JETEE.x1, MUR + 0.5], [PLAGE.x0, 7.2, LARGE, MUR + 0.5]],
  murs: [
    // Les bords du monde, et celui du quai
    dans(-1, MUR, 0.35, PROFOND), dans(LARGE - 0.5, 0, LARGE + 1, PROFOND), dans(0, PROFOND - 1, LARGE, PROFOND + 1),
    dans(x1, -1, JETEE.x0 + 0.12, MUR + 0.12), dans(JETEE.x1 - 0.12, -1, PLAGE.x0 + 0.25, MUR + 0.12), dans(JETEE.x0, -1, LARGE + 1, JETEE.z0 + 0.1), dans(PLAGE.x0, 0, LARGE, 6.95),
    // La maison
    dans(-1, -1, x0 + 0.15, MUR + 0.12), dans(x1 - 0.15, -1, x1 + 0.2, MUR + 0.12), dans(0, -1, x1, z0 + 0.12), dans(x0, MUR - 0.25, porte - passage / 2, MUR + 0.12), dans(porte + passage / 2, MUR - 0.25, x1, MUR + 0.12),
    autour(TABLE.x, TABLE.z, TABLE.l, TABLE.p), autour(CANAPE.x, CANAPE.z, 1, 2.2), autour(CHEMINEE.x, CHEMINEE.z, 1.7, 0.8), dans(8.1, z0, x1, 6), autour(1.75, 6.1, 0.9, 0.9), autour(3.1, 5.4, 2, 0.5),
    // Les hortensias, de chaque côté de la porte
    autour(3.6, MUR + 0.55, 3.2, 0.9), autour(9.6, MUR + 0.55, 3.2, 0.9),
    // Le port
    autour(ETAL.x, ETAL.z - 0.2, 4.4, 1.5), autour(FILETS.x, FILETS.z, 1.9, 1.2), autour(CASIERS.x, CASIERS.z, 1.7, 0.8), ...BANCS.map(([x, z]) => autour(x, z, 1.9, 0.8)),
    dans(50, CABINES[0] - 0.9, LARGE, CABINES[2] + 0.9),
  ],
  ronds: [
    { x: PHARE.x, z: PHARE.z, r: PHARE.r + 0.05 }, ...LAMPES.map(([x, z]): Rond => ({ x, z, r: 0.22 })), ...BITTES.map((x): Rond => ({ x, z: MUR + 0.45, r: 0.16 })),
    { ...GALETS, r: 0.55 }, { x: 13.9, z: 13.1, r: 0.35 }, { x: 47.6, z: 12.3, r: 0.75 },
  ],
  depart: [7.6, 16.4, 2.9],
}

/** Dans la maison ? `avant` évite que la façade hésite quand on reste sur le pas de la porte. */
export const dansMaison = (x: number, z: number, avant: boolean) => x > x0 && x < x1 && z < MUR + (avant ? 0.75 : 0.32)
/** Le sol descend vers la mer, sur la plage. */
export const hauteur = (x: number, z: number) => (x > PLAGE.x0 - 0.2 && z < MUR ? -(MUR - z) * PENTE : 0)
