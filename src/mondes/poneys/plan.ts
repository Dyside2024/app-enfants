import type { Rond } from '../../appartement/deplacement'
import type { Rect } from '../../appartement/plan'
import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/* Le plan du poney-club : l'écurie en haut, la carrière de sable, et le grand pré de Rosyla à droite. */

export const [LARGE, PROFOND] = [40, 27]
/** L'écurie, et les portes d'où sortent les têtes des poneys. */
export const ECURIE = { x0: 1.4, x1: 11.6, z: 3.7 }
export const PORTES = [3.4, 6.5, 9.6]
/** Le box ouvert, que l'on nettoie. */
export const BOX = { x0: 12, x1: 16.6, z0: 0.9, z1: 4.6 }
/** Où l'on attache les poneys pour les brosser : [x, z] de chacun. */
export const ATTACHE: [number, number][] = [[4.6, 7.9], [9.8, 7.9]]
export const POULAILLER = { x: 21.6, z: 1.9, x0: 18.8, x1: 25.2, z0: 1, z1: 5.8 }
/** La carrière, entourée d'une barrière blanche ouverte en haut. */
export const CARRIERE = { x0: 2, x1: 23, z0: 12.2, z1: 24.6, ouvert: [11, 14] as [number, number] }
/** Le grand pré, ouvert à gauche. */
export const PRE = { x0: 27, x1: 39, z0: 1.4, z1: 25, ouvert: [11.6, 14.6] as [number, number] }
/** Les barres à sauter : milieu et direction (0 = on saute vers le haut ou le bas, sinon vers les côtés). */
export const BARRES: { x: number; z: number; debout: boolean; c: string }[] = [
  { x: 6.6, z: 15.6, debout: true, c: '#e8483f' }, { x: 18.4, z: 15.6, debout: true, c: '#3a8ee6' }, { x: 4.4, z: 19.6, debout: false, c: '#ffc531' }, { x: 20.6, z: 19.8, debout: false, c: '#2fb380' }, { x: 12.6, z: 22.6, debout: true, c: '#8e6cef' },
]
export const CONES: [number, number][] = [[8.4, 19], [10.6, 19.6], [14.6, 19.6], [16.8, 19]]
export const ARBRES: [number, number, number][] = [[1.2, 9.6, 1], [25.2, 8.6, 0.95], [38, 3, 1.15], [28.6, 3.4, 1], [37.6, 22.8, 1.1], [29, 22.4, 0.95]]
export const LAMPES: [number, number][] = [[24.8, 24.4], [24.8, 13], [1, 6.2], [17.6, 5.6]]

function peindre(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#93c86b'
  ctx.fillRect(0, 0, LARGE, PROFOND)
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = ['#7fb659', '#a6d97e', '#88bf60'][i % 3]
    ctx.fillRect(alea(i) * LARGE, alea(i + 9100) * PROFOND, 0.05, 0.17)
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = ['#ffffff', '#ffe27a', '#ffc4dc', '#c9b8f5'][i % 4]
    ctx.beginPath()
    ctx.arc((i % 3 ? PRE.x0 + alea(i) * 12 : alea(i) * LARGE), alea(i + 800) * PROFOND, 0.065, 0, 7)
    ctx.fill()
  }
  const terre = (c: string, tracer: () => void, grains = 0) => {
    ctx.beginPath()
    tracer()
    ctx.fillStyle = c
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let i = 0; i < grains; i++) {
      ctx.fillStyle = i % 2 ? '#8a6a4022' : '#ffffff3a'
      ctx.fillRect(alea(i + 3) * LARGE, alea(i + 5100) * PROFOND, 0.07, 0.05)
    }
    ctx.restore()
  }
  // La cour en terre et les chemins
  terre('#dcc198', () => ctx.roundRect(0.6, 3.4, 24.8, 7.6, 1.4), 2600)
  terre('#dcc198', () => ctx.roundRect(23.6, 5, 2.8, 23, 1.2), 2600)
  terre('#dcc198', () => ctx.rect(11, 10, 3, 3), 2600)
  terre('#dcc198', () => ctx.rect(26, 11.6, 1.6, 3), 2600)
  // La carrière : du sable ratissé
  const { x0, x1, z0, z1 } = CARRIERE
  terre('#efd9a8', () => ctx.roundRect(x0, z0, x1 - x0, z1 - z0, 0.5), 5200)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, z0, x1 - x0, z1 - z0)
  ctx.clip()
  ctx.strokeStyle = '#d9bf8855'
  ctx.lineWidth = 0.05
  for (let i = 0; i < 26; i++) {
    ctx.beginPath()
    ctx.ellipse((x0 + x1) / 2, (z0 + z1) / 2, 0.6 + i * 0.42, 0.3 + i * 0.25, 0, 0, 7)
    ctx.stroke()
  }
  // La piste, usée par les sabots
  ctx.strokeStyle = '#d8bb8066'
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.roundRect(x0 + 1, z0 + 1, x1 - x0 - 2, z1 - z0 - 2, 2.6)
  ctx.stroke()
  ctx.restore()
  // Le sol du box
  ctx.fillStyle = '#c9b08a'
  ctx.fillRect(BOX.x0, BOX.z0, BOX.x1 - BOX.x0, BOX.z1 - BOX.z0)
  // La mare du pré
  ctx.fillStyle = '#6f9f52'
  ctx.beginPath()
  ctx.ellipse(31, 18.6, 1.75, 1.15, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#7fcbe6'
  ctx.beginPath()
  ctx.ellipse(31, 18.6, 1.55, 0.98, 0, 0, 7)
  ctx.fill()
  ctx.strokeStyle = '#ffffff99'
  ctx.lineWidth = 0.05
  for (const [x, z] of [[30.4, 18.3], [31.5, 18.9], [31, 18.5]]) {
    ctx.beginPath()
    ctx.moveTo(x - 0.3, z)
    ctx.quadraticCurveTo(x, z - 0.1, x + 0.3, z)
    ctx.stroke()
  }
}

const lisse = (x0: number, z0: number, x1: number, z1: number): Rect => [Math.min(x0, x1) - 0.06, Math.min(z0, z1) - 0.06, Math.max(x0, x1) + 0.06, Math.max(z0, z1) + 0.06]
/** Les barrières : [de, à]. Dessinées dans decor.ts, et infranchissables. */
export const BARRIERES: [[number, number], [number, number]][] = [
  [[CARRIERE.x0, CARRIERE.z0], [CARRIERE.ouvert[0], CARRIERE.z0]], [[CARRIERE.ouvert[1], CARRIERE.z0], [CARRIERE.x1, CARRIERE.z0]], [[CARRIERE.x0, CARRIERE.z1], [CARRIERE.x1, CARRIERE.z1]], [[CARRIERE.x0, CARRIERE.z0], [CARRIERE.x0, CARRIERE.z1]], [[CARRIERE.x1, CARRIERE.z0], [CARRIERE.x1, CARRIERE.z1]],
  [[PRE.x0, PRE.z0], [PRE.x1, PRE.z0]], [[PRE.x0, PRE.z1], [PRE.x1, PRE.z1]], [[PRE.x1, PRE.z0], [PRE.x1, PRE.z1]], [[PRE.x0, PRE.z0], [PRE.x0, PRE.ouvert[0]]], [[PRE.x0, PRE.ouvert[1]], [PRE.x0, PRE.z1]],
]
/** Ce qui gêne aussi bien à pied qu'à poney. */
export const MURS: Rect[] = [
  [-1, -1, LARGE + 1, 0.8], [-1, 0, 0.4, PROFOND], [LARGE - 0.4, 0, LARGE + 1, PROFOND], [0, PROFOND - 0.6, LARGE, PROFOND + 1],
  [0, 0, ECURIE.x1 + 0.4, ECURIE.z + 0.15], [BOX.x0 - 0.15, 0, BOX.x0 + 0.1, BOX.z1], [BOX.x1 - 0.1, 0, BOX.x1 + 0.15, BOX.z1],
  [ATTACHE[0][0] - 1.9, 6.95, ATTACHE[1][0] + 1.4, 7.1], ...ATTACHE.map(([x, z]): Rect => [x - 1.05, z - 0.35, x + 0.9, z + 0.35]),
  [POULAILLER.x - 1.1, 0.8, POULAILLER.x + 1.1, 2.7], [16.9, 6.7, 18.7, 7.5],
  ...BARRIERES.map(([[a, b], [c, d]]) => lisse(a, b, c, d)),
]
export const RONDS: Rond[] = [...ARBRES.map(([x, z]) => ({ x, z, r: 0.35 })), { x: 31, z: 18.6, r: 1.5 }]

export const PLAN_PONEYS: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindre,
  autour: '#93c46c',
  horizon: 'campagne',
  zones: [[0, 0, LARGE, PROFOND]],
  murs: [...MURS, ...BARRES.map(({ x, z, debout }): Rect => (debout ? [x - 0.1, z - 0.95, x + 0.1, z + 0.95] : [x - 0.95, z - 0.1, x + 0.95, z + 0.1]))],
  ronds: [...RONDS, ...CONES.map(([x, z]) => ({ x, z, r: 0.2 }))],
  // Sous les toits, et l'enclos des poules, balayé : un œuf blanc dans la neige ne se verrait pas.
  abris: [{ zone: [ECURIE.x0, 0, ECURIE.x1, ECURIE.z - 0.1], haut: 2.6 }, { zone: [BOX.x0, BOX.z0, BOX.x1, BOX.z1], haut: 1.2 }, { zone: [POULAILLER.x0, POULAILLER.z0, POULAILLER.x1, POULAILLER.z1], haut: 0.4 }],
  bonshommes: [[21.8, 9.8, -0.4]],
  depart: [13, 9.6, Math.PI],
}
