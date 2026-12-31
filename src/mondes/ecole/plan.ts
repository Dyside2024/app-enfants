import type { PlanMonde } from '../base/monde'
import { ARBRES, CLASSE, LARGE, PROFOND, peindreSol } from './decor'

/* Le plan de l'école : où l'on marche, ce qui gêne, et la place de chaque jeu. Le dessin est dans decor.ts. */

const { x0, x1, z1 } = CLASSE
/** Les pupitres : quatre par rang. Le deuxième du premier rang est celui de l'enfant. */
export const PUPITRES: [number, number][] = [4.1, 6.5].flatMap((z) => [20.5, 22.6, 24.7, 26.8].map((x): [number, number] => [x, z]))
export const MA_PLACE = 1
export const MARELLE = { x: 10.6, bas: 16.2 }
export const CORDE = { x: 4.4, z: 13.2, demi: 1.85 }
export const BILLES = { x: 14.9, z: 7.6 }
export const PANIER = { x: 27.75, y: 2.12, z: 14.6, tir: 23.7 }
export const XYLO = { x: 26.6, z: 8.45 }

export const PLAN_ECOLE: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindreSol,
  autour: '#a9a49b',
  horizon: 'paris',
  zones: [[0, 0, LARGE, PROFOND]],
  murs: [
    [-1, -1, LARGE + 1, 0.2], [-1, 0, 0.3, PROFOND], [LARGE - 0.2, 0, LARGE + 1, PROFOND], [0, PROFOND - 0.5, LARGE, PROFOND + 1],
    // La classe : on y entre par la porte, à gauche.
    [x0 - 0.12, 0, x0 + 0.12, 5.2], [x0 - 0.12, 6.9, x0 + 0.12, z1], [x0 - 0.12, z1 - 0.12, x1 + 0.2, z1 + 0.12],
    ...PUPITRES.map(([x, z]): [number, number, number, number] => [x - 0.55, z - 0.3, x + 0.55, z + 0.92]),
    [25.9, 1.35, 27.9, 2.2], [19, 7.6, 21.2, 8.05], [21.85, 8.45, 23.1, 9.1], [28.05, 0, 28.8, 0.9], [XYLO.x - 0.9, XYLO.z - 0.25, XYLO.x + 0.9, XYLO.z + 0.3],
    // La cour : le banc du préau, les poteaux, le panier
    [1.6, 0.4, 5.2, 0.95], [28, 14.4, 28.6, 14.8],
  ],
  ronds: [...ARBRES.map(([x, z]) => ({ x, z, r: 0.85 })), ...[0.9, 3.4, 5.95].map((x) => ({ x, z: 2.35, r: 0.1 }))],
  abris: [{ zone: [x0, 0, x1 + 0.3, z1], haut: 2.6 }, { zone: [0.5, 0, 6.3, 2.5], haut: 2.6 }, { zone: [1.2, 16.6, 9.5, 17.8], haut: 0.3 }],
  bonshommes: [[17.6, 16.6, -0.3]],
  depart: [13.4, 11.4, Math.PI],
}
