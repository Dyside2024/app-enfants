import type { Rond } from '../../appartement/deplacement'
import type { Rect } from '../../appartement/plan'
import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/*
 * Le plan de la plage. La mer est au fond (z petits), la promenade devant nous (z grands), la vieille ville d'Antibes
 * de l'autre côté de l'eau, à gauche. Tous les nombres sont en unités du monde.
 */

export const [LARGE, PROFOND] = [38, 27]
/** Le bord de l'eau : une ligne qui ondule. Plus petit que cela, on a les pieds dans la mer. */
export const rive = (x: number) => 9.2 + Math.sin(x * 0.31 + 0.4) * 0.55 + Math.sin(x * 0.83 + 2) * 0.28
/** Jusqu'où l'on peut marcher dans l'eau. */
export const BORD = 6.7
/** Là où l'on nage. */
export const NAGE = { x0: 6.5, x1: 25.5, z0: -3.5, z1: 6 }

export const PONTON = { x: 28.5, z0: 1, z1: 9, large: 1.7, haut: 0.5 }
export const CHATEAU = { x: 21.6, z: 12.9, l: 5.6, p: 3, y: 0.04 }
export const DESSIN = { x: 12.2, z: 12.9, l: 5.6, p: 3.2 }
/** La taille de l'image où l'on dessine dans le sable. */
export const [IMAGE_L, IMAGE_P] = [1120, 640]
export const TRESOR = { x: 12.6, z: 19.2, l: 6, p: 3.6 }
export const ENFOUIR = { x: 23.4, z: 18.8 }
export const BALLON = { x: 31.2, z: 14.8, ecart: 1.75 }
export const CRABES = { x: 3.3, z: 7.9 }
export const GLACIER = { x: 34.4, z: 20.8 }
export const BARQUE = { x: 6.6, z: 13.4, angle: 0.55 }
export const SAUVETEUR = { x: 35.6, z: 11.8 }
/** Les cabines rayées, dos au bord gauche. */
export const CABINES = [14.6, 16.5, 18.4, 20.3, 22.2]
/** Les parasols : [x, z, couleur]. Une serviette est posée à côté. */
export const PARASOLS: [x: number, z: number, couleur: string][] = [[5.4, 17, '#e8483f'], [6.9, 21.6, '#2f9fd0'], [17.7, 16.8, '#ffb52e'], [27.4, 22.4, '#2fb380'], [27.1, 17.2, '#3a6fc4']]
export const PALMIERS: [x: number, z: number, t: number][] = [[1.1, 12, 1], [1.2, 24.6, 1.1], [36.9, 24.8, 1.1], [35.4, 25.4, 0.85]]
export const PINS: [x: number, z: number, t: number][] = [[36.9, 15.6, 1.05], [36.7, 20.6, 1.15]]
export const LAMPES: [x: number, z: number][] = [[3.4, 24.9], [15.4, 25.1], [22.6, 25.1], [33, 25], [26.8, 10.6], [8.7, 16.3]]

function peindre(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#eed9a8'
  ctx.fillRect(0, 0, LARGE, PROFOND)
  // De grandes nuances, puis les grains.
  for (let i = 0; i < 90; i++) {
    const [x, z, r] = [alea(i) * LARGE, 9 + alea(i + 300) * 18, 0.8 + alea(i + 600) * 1.8]
    const g = ctx.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, i % 2 ? '#fbeccb70' : '#d9bd8450')
    g.addColorStop(1, '#eed9a800')
    ctx.fillStyle = g
    ctx.fillRect(x - r, z - r, r * 2, r * 2)
  }
  // Les petites dunes laissées par le vent.
  ctx.lineWidth = 0.05
  for (let i = 0; i < 230; i++) {
    const [x, z, l] = [alea(i + 11) * LARGE, 12 + alea(i + 77) * 14, 0.4 + alea(i + 5) * 0.9]
    ctx.strokeStyle = i % 2 ? '#cfae7455' : '#fff4d866'
    ctx.beginPath()
    ctx.moveTo(x - l, z)
    ctx.quadraticCurveTo(x, z - 0.14, x + l, z + 0.03)
    ctx.stroke()
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = ['#b8935a3a', '#ffffff50', '#8f6f4430'][i % 3]
    ctx.fillRect(alea(i) * LARGE, alea(i + 4000) * PROFOND, 0.045, 0.045)
  }
  // Le sable mouillé, de plus en plus foncé, puis le fond de la mer.
  const bande = (decale: number, c: string) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.moveTo(-1, -1)
    for (let x = -1; x <= LARGE + 1; x += 0.25) ctx.lineTo(x, rive(x) + decale)
    ctx.lineTo(LARGE + 1, -1)
    ctx.fill()
  }
  for (const [d, c] of [[1.5, '#c9a56a2e'], [1.25, '#c39c6040'], [0.95, '#b98f5450'], [0.6, '#ad844a55']] as const) bande(d, c)
  for (const [d, c] of [[-0.5, '#a9d8c066'], [-1.1, '#86d0c288'], [-1.9, '#62c3c0'], [-3, '#46b5bf'], [-4.4, '#35a5ba'], [-6, '#2c96b4']] as const) bande(d, c)
  // Des galets et des coquillages, le long de l'eau.
  for (let i = 0; i < 190; i++) {
    const x = alea(i + 21) * LARGE
    const z = rive(x) + 0.7 + alea(i + 90) * 1.1
    ctx.fillStyle = ['#a99f92', '#d8cfc2', '#8f8a86', '#f6d9d2', '#ffffff'][i % 5]
    ctx.beginPath()
    ctx.ellipse(x, z, 0.035 + alea(i) * 0.05, 0.03 + alea(i + 1) * 0.03, alea(i) * 3, 0, 7)
    ctx.fill()
  }
  // La promenade et ses dalles claires.
  ctx.fillStyle = '#e3d3b8'
  ctx.fillRect(0, 26, LARGE, 2)
  // Le chemin de planches, de la promenade jusqu'au sable.
  for (let z = 21.6; z < 27; z += 0.34) {
    ctx.fillStyle = ['#c49a68', '#b98d5b', '#cda673'][Math.floor(z * 3) % 3]
    ctx.fillRect(18.05 + alea(z) * 0.08, z, 1.95, 0.27)
    ctx.fillStyle = '#7d5a3444'
    ctx.fillRect(18.05, z + 0.27, 2, 0.07)
  }
}

export const PLAN_PLAGE: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindre,
  autour: '#e6cf9c',
  horizon: 'mer',
  zones: [[0, BORD, LARGE, PROFOND], [PONTON.x - PONTON.large / 2, PONTON.z0, PONTON.x + PONTON.large / 2, BORD + 0.4]],
  murs: [
    [-1, -1, PONTON.x - PONTON.large / 2, BORD - 0.3], [PONTON.x + PONTON.large / 2, -1, LARGE + 1, BORD - 0.3], [0, -1, LARGE, PONTON.z0 - 0.1],
    // On monte sur le ponton par le bout, pas par les côtés.
    ...[-1, 1].map((s): Rect => [PONTON.x + s * (PONTON.large / 2 + 0.06) - 0.06, 0, PONTON.x + s * (PONTON.large / 2 + 0.06) + 0.06, PONTON.z1 - 0.4]),
    [-1, 0, 0.6, PROFOND], [LARGE - 0.6, 0, LARGE + 1, PROFOND], [0, 26, 17.8, PROFOND + 1], [20.2, 26, LARGE, PROFOND + 1], [17, 26.5, 21, PROFOND + 1],
    [0, CABINES[0] - 0.9, 2.1, CABINES[4] + 0.9],
    [CHATEAU.x - CHATEAU.l / 2, CHATEAU.z - CHATEAU.p / 2, CHATEAU.x + CHATEAU.l / 2, CHATEAU.z + CHATEAU.p / 2],
    [GLACIER.x - 1.4, GLACIER.z - 0.6, GLACIER.x + 1.4, GLACIER.z + 0.5],
    [SAUVETEUR.x - 0.6, SAUVETEUR.z - 0.6, SAUVETEUR.x + 0.6, SAUVETEUR.z + 0.6],
  ],
  ronds: [
    { x: CRABES.x, z: CRABES.z, r: 2.1 }, { x: BARQUE.x - 0.45, z: BARQUE.z - 0.75, r: 0.7 }, { x: BARQUE.x + 0.45, z: BARQUE.z + 0.75, r: 0.7 },
    ...PARASOLS.map(([x, z]): Rond => ({ x, z, r: 0.1 })), ...PALMIERS.map(([x, z]): Rond => ({ x, z, r: 0.3 })), ...PINS.map(([x, z]): Rond => ({ x, z, r: 0.35 })),
  ],
  depart: [19, 20.8, Math.PI],
}
