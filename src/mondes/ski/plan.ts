import type { Rond } from '../../appartement/deplacement'
import type { Rect } from '../../appartement/plan'
import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/*
 * Le plan de la station de ski. Le village est tout plat, devant nous (z grands) ; la montagne monte au fond, à partir de
 * z = 0 vers les z négatifs. Deux pistes en descendent : la luge à gauche, le ski à droite, à côté du télésiège.
 */

export const [LARGE, PROFOND] = [40, 28]
/** Longueur des pistes, du village jusqu'en haut. */
export const LONG = 190

export const CHALET = { x: 14.6, z: 3.9, l: 6.8, p: 3.6 }
export const PATINOIRE = { x: 31, z: 14, l: 10, p: 6.6 }
export const BONHOMME = { x: 20.6, z: 15.6 }
/** La bataille de boules de neige : notre mur devant, ceux des autres au fond. */
export const BATAILLE = { x: 8, z: 21.6, murs: [[4.6, 15.6], [8, 14.6], [11.4, 15.6]] as [number, number][] }
export const ANGE = { x: 33.2, z: 22.8 }
export const SAPIN = { x: 9.4, z: 11.8 }
/** En bas des pistes. */
export const LUGE = { x: 7, z: 3.4 }
export const SKI = { x: 24, z: 3.4 }
export const SIEGES = { x: 34, haut: 5.2, ecart: 1.5, bas: 2 }
/** Le tas de choses à prendre et le panneau du retour. */
export const RETOUR = { x: 20, z: 26 }

export const LAMPES: [x: number, z: number][] = [[11, 8.2], [18.8, 8.6], [29.4, 9.9], [26.4, 19.8], [36.8, 18.6], [14.2, 18.4], [17, 25.2], [23, 25.2], [2, 10.5]]
/** Les grands sapins du village : [x, z, taille]. */
export const SAPINS: [x: number, z: number, t: number][] = [[1.3, 6.4, 1.25], [1.2, 13.4, 1.05], [0.9, 19.4, 1.2], [1.6, 25.4, 1], [38.9, 8.4, 1.2], [39, 20.4, 1.15], [38.4, 25.6, 1], [28.6, 26.4, 0.8], [10.4, 26.6, 0.8]]
/** Les bancs, tournés vers les z positifs. */
export const BANCS: [x: number, z: number, angle: number][] = [[28.4, 19, Math.PI], [33.4, 19, Math.PI], [4.6, 9.2, 0.5]]

// ---------- La montagne ----------
/** Le milieu des pistes, à la distance `d` du village. */
const doux = (k: number) => {
  const t = Math.max(0, Math.min(1, k))
  return t * t * (3 - 2 * t)
}
export const pisteSki = (d: number) => SKI.x + Math.sin(d * 0.047) * 5 * doux(d / 26)
export const pisteLuge = (d: number) => LUGE.x + Math.sin(d * 0.062 + 0.5) * 3.4 * doux(d / 26)
/** Demi-largeur de chaque piste. */
export const DEMI = { ski: 4.7, luge: 1.7 }

/** La hauteur du milieu d'une piste : de grandes ondulations douces, comme de vraies pistes. */
export function pente(d: number): number {
  if (d <= 0) return 0
  const base = d < 10 ? 0.015 * d * d : 0.3 * (d - 5)
  return base + Math.sin(d * 0.105) * 1.15 * doux(d / 30)
}
/** La hauteur de la neige, partout. */
export function hauteur(x: number, z: number): number {
  if (z >= 0) return 0
  const d = -z
  const [us, ul] = [Math.abs(x - pisteSki(d)), Math.abs(x - pisteLuge(d))]
  const r = doux(d / 24)
  // Hors des pistes, la neige est bosselée ; plus loin sur les côtés, la vallée remonte.
  const libre = doux((us - DEMI.ski - 0.6) / 3) * doux((ul - 3) / 3)
  const loin = Math.max(0, Math.abs(x - 20) - 27)
  const bosses = (Math.sin(x * 0.42 + d * 0.13) * 0.45 + Math.sin(x * 0.17 - d * 0.21) * 0.5 + 0.55) * r * libre
  const talusSki = 0.45 * doux((us - DEMI.ski) / 0.9) * doux(d / 8)
  const talusLuge = 0.85 * doux((ul - 1) / 1.2) * (1 - doux((ul - 2.3) / 1.3)) * doux(d / 8)
  return pente(d) + bosses + talusSki * (1 - doux((us - DEMI.ski - 1.4) / 2)) + talusLuge + Math.min(34, loin * loin * 0.022) * doux(d / 60)
}
/** L'inclinaison de la piste, en radians. */
export const inclinaison = (d: number) => Math.atan((pente(d + 0.8) - pente(d - 0.8)) / 1.6)

// ---------- Le sol du village ----------
function peindre(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#e9f0f8'
  ctx.fillRect(0, 0, LARGE, PROFOND)
  // Les chemins tassés, à peine plus gris.
  ctx.strokeStyle = '#8fa3bd'
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.lineWidth = 2.2
  for (const [de, a, b] of [[[20, 28], [19, 18], [24, 4]], [[19.4, 19], [12, 14], [7, 4]], [[20, 21], [26, 21], [33, 21]], [[20, 21], [14, 20], [8, 24]], [[20, 12], [17, 9], [15, 7]]]) {
    ctx.beginPath()
    ctx.moveTo(de[0], de[1])
    ctx.quadraticCurveTo(a[0], a[1], b[0], b[1])
    ctx.stroke()
  }
  // La terrasse en bois du chalet.
  const { x, z, l, p } = CHALET
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = ['#b98352', '#c08d5b', '#a8764a'][i % 3]
    ctx.fillRect(x - l / 2, z + p / 2 + i * 0.24, l, 0.21)
  }
  // La glace : bleu pâle, avec les lignes blanches laissées par les patins.
  const g = PATINOIRE
  ctx.fillStyle = '#a9d3ea'
  ctx.fillRect(g.x - g.l / 2 - 0.3, g.z - g.p / 2 - 0.3, g.l + 0.6, g.p + 0.6)
  for (let i = 0; i < 26; i++) {
    const [cx, cz, r] = [g.x + (alea(i) - 0.5) * g.l, g.z + (alea(i + 40) - 0.5) * g.p, 1 + alea(i + 9) * 3]
    const d = ctx.createRadialGradient(cx, cz, 0, cx, cz, r)
    d.addColorStop(0, i % 2 ? '#d8eef955' : '#7fb8dc40')
    d.addColorStop(1, '#a9d3ea00')
    ctx.fillStyle = d
    ctx.fillRect(cx - r, cz - r, r * 2, r * 2)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(g.x - g.l / 2, g.z - g.p / 2, g.l, g.p)
  ctx.clip()
  for (let i = 0; i < 46; i++) {
    ctx.strokeStyle = i % 3 ? '#ffffff88' : '#ffffffcc'
    ctx.lineWidth = 0.03
    ctx.beginPath()
    const a = alea(i + 3) * 6
    ctx.arc(g.x + (alea(i + 11) - 0.5) * g.l, g.z + (alea(i + 23) - 0.5) * g.p, 0.6 + alea(i + 31) * 2.6, a, a + 0.8 + alea(i) * 1.6)
    ctx.stroke()
  }
  ctx.strokeStyle = '#e8685acc'
  ctx.lineWidth = 0.1
  ctx.beginPath()
  ctx.arc(g.x, g.z, 1.4, 0, 7)
  ctx.stroke()
  ctx.restore()
}

const autour = (x: number, z: number, l: number, p: number): Rect => [x - l / 2, z - p / 2, x + l / 2, z + p / 2]
export const PLAN_SKI: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindre,
  autour: '#e9f0f8',
  horizon: 'campagne',
  zones: [[0, 1.6, LARGE, PROFOND]],
  murs: [
    [-1, 0, 0.6, PROFOND], [LARGE - 0.6, 0, LARGE + 1, PROFOND], [0, 26.9, LARGE, PROFOND + 1], [0, 0, LARGE, 1.8],
    autour(CHALET.x, CHALET.z, CHALET.l, CHALET.p), autour(PATINOIRE.x, PATINOIRE.z, PATINOIRE.l + 0.7, PATINOIRE.p + 0.7),
    autour(SIEGES.x, 2.6, 4.6, 2.6),
    ...BATAILLE.murs.map(([x, z]): Rect => autour(x, z, 2.2, 0.6)), autour(BATAILLE.x, BATAILLE.z, 2.6, 0.6),
  ],
  ronds: [
    { x: SAPIN.x, z: SAPIN.z, r: 1.1 }, ...SAPINS.map(([x, z, t]): Rond => ({ x, z, r: 0.75 * t })), ...LAMPES.map(([x, z]): Rond => ({ x, z, r: 0.2 })), ...BANCS.map(([x, z]): Rond => ({ x, z, r: 0.7 })),
    { x: BONHOMME.x, z: BONHOMME.z, r: 0.75 },
  ],
  depart: [20, 22.6, Math.PI],
  abris: [
    { zone: [PATINOIRE.x - PATINOIRE.l / 2, PATINOIRE.z - PATINOIRE.p / 2, PATINOIRE.x + PATINOIRE.l / 2, PATINOIRE.z + PATINOIRE.p / 2], haut: 0.03 },
    { zone: [CHALET.x - CHALET.l / 2, CHALET.z + CHALET.p / 2 - 0.4, CHALET.x + CHALET.l / 2, CHALET.z + CHALET.p / 2 + 2.1], haut: 0.03 },
  ],
}
