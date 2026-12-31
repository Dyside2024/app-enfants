import type { Rect } from '../../appartement/plan'
import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/*
 * Le plan de la rue : sept lieux côte à côte au fond (z de 0 à MUR), le trottoir, la chaussée, puis l'autre trottoir.
 * Chaque lieu a sa façade ; quand l'enfant passe la porte, elle se soulève comme celle d'une maison de poupée (rue.ts).
 * Les places de chaque chose sont ici, les dessins dans facades.ts et decor.ts.
 */

export type LieuId = 'maison' | 'courses' | 'boulangerie' | 'immeuble' | 'bricolage' | 'pharmacie' | 'caserne' | 'animalerie'
export interface Lieu {
  id: LieuId
  nom: string
  couleur: string
  x0: number
  x1: number
  /** Le milieu de la porte, et la largeur du passage. */
  porte: number
  passage: number
}
/** Le mur des façades, et la hauteur des pièces. */
export const MUR = 7
export const PLAFOND = 3.3
const TRAVEES = 4 * 2.1 + 0.5
const lieu = (id: LieuId, nom: string, couleur: string, i: number, large = TRAVEES, porte = 1.05, passage = 1.3): Lieu => {
  const x0 = 0.2 + i * TRAVEES
  return { id, nom, couleur, x0, x1: x0 + large, porte: x0 + large / 2 + porte, passage }
}
export const LIEUX: Lieu[] = [
  lieu('maison', 'La maison', '#b5703a', 0),
  lieu('courses', 'Le magasin', '#3f9a4a', 1),
  lieu('boulangerie', 'La boulangerie', '#d97a2b', 2),
  lieu('immeuble', "L'immeuble", '#1f7a63', 3),
  lieu('bricolage', 'Le magasin de bricolage', '#3a7fd0', 4),
  lieu('pharmacie', 'La pharmacie', '#2fb35f', 5),
  lieu('caserne', 'La caserne des pompiers', '#e0352b', 6, 12, 2.9, 3.2),
  lieu('animalerie', "L'animalerie", '#e8743a', 6 + 12 / TRAVEES),
]
export const lieuDe = (id: LieuId) => LIEUX.find((l) => l.id === id)!
export const milieu = (id: LieuId) => (lieuDe(id).x0 + lieuDe(id).x1) / 2
export const LARGE = lieuDe('animalerie').x1 + 0.2
export const PROFOND = 20
export const ROUTE = { z0: 10.6, z1: 15.8 }
/** Les deux files : l'une va vers la gauche, l'autre vers la droite. */
export const FILES = { ouest: 11.9, est: 14.5 }
export const PASSAGE = { x: 31.4, l: 3 }

/** Une place dans un lieu : `x` compté depuis son milieu. */
const dans = (id: LieuId, x: number, z: number) => ({ x: milieu(id) + x, z })
export const CHEZ_NOUS = { ...dans('maison', 2.7, 0.3), pots: [-3.5, -2.35, -1.2].map((x) => dans('maison', x, 2.4)), boites: dans('maison', 0.2, 0.2) }
/** L'ascenseur qui monte à l'appartement, contre le mur du hall ; `devant` : la place de ses portes. */
export const ASCENSEUR = { ...dans('maison', 2.7, 0.65), l: 1.9, p: 1.3, devant: 1.26 }
export const RAYONS = { ...dans('courses', -1.5, 0.55), l: 5.2 }
export const CAISSE = dans('courses', 2.6, 3)
export const FOUR = dans('boulangerie', 3.1, 0.7)
export const PETRIN = dans('boulangerie', 2.9, 3.4)
export const COMPTOIR = { ...dans('boulangerie', -1.8, 2.9), l: 4 }
export const GATEAU = dans('boulangerie', -2.9, 5.5)
export const BOITES = dans('immeuble', -0.5, 0.25)
export const CABINE = dans('immeuble', 3.1, 0.9)
export const ETABLI = dans('bricolage', 2.7, 4)
export const FRESQUE = { ...dans('bricolage', 2.1, 0.24), y: 1.5, l: 3.9, h: 2 }
export const VENTE = dans('bricolage', -2.4, 2.7)
export const GUICHET = { ...dans('pharmacie', -2.1, 2.7), l: 3.4 }
export const SOIN = dans('pharmacie', 2.8, 3.9)
export const TOISE = dans('pharmacie', 3.3, 0.5)
export const CASIERS = { ...dans('pharmacie', 0.7, 0.3), y: 1.45 }
export const CAMION = dans('caserne', -3.4, 3.4)
export const PERCHE = { ...dans('caserne', 4.4, 1.5), haut: 3.6 }
export const INCENDIE = { ...dans('caserne', 1.6, 0.6), l: 3.2 }
/** L'animalerie : les niches au mur, l'aquarium, le parc, le bassin du crocodile, le perchoir et le comptoir. */
export const NICHES = { ...dans('animalerie', -2.75, 0.5), l: 3.2 }
export const AQUARIUM = { ...dans('animalerie', -0.15, 0.5), l: 1.5 }
export const PARC = { ...dans('animalerie', 2.75, 1.05), l: 2.9, p: 1.6 }
export const BASSIN = { ...dans('animalerie', -2.85, 4.2), r: 1.12 }
export const PERCHOIR = dans('animalerie', -0.9, 2.5)
export const COMPTOIR_A = { ...dans('animalerie', 3.05, 4.5), l: 2.1 }
/** L'arbre du chat perché et du nichoir, devant les immeubles. */
export const ARBRE_CHAT = { x: 26.9, z: 9.5 }
export const ARBRES: [number, number][] = [[0.9, 18.7], [40.2, 18.7], [51.6, 18.7], [61.6, 18.7]]
export const LAMPES: [number, number][] = [[9.1, 10.1], [35.9, 10.1], [53.6, 10.1], [74.1, 10.1], [15, 16.4], [45.6, 16.4], [57.4, 16.4]]
export const BANCS: [number, number][] = [[12, 17.4], [44, 17.4], [54.6, 17.4]]

const PLANTES = [dans('maison', -4, 5.9), dans('courses', 4, 6.1), dans('boulangerie', -4.05, 6.3), dans('immeuble', -1.6, 6.1), dans('immeuble', 4, 6.1), dans('pharmacie', 4, 6.1), dans('caserne', 5.5, 6.1), dans('animalerie', 4, 6.2)].map((p) => ({ ...p, r: 0.3 }))
const bloc = (p: { x: number; z: number }, l: number, h: number): Rect => [p.x - l / 2, p.z - h / 2, p.x + l / 2, p.z + h / 2]
const murs: Rect[] = LIEUX.flatMap((l): Rect[] => [
  [l.x0 - 0.12, -1, l.x0 + 0.12, MUR + 0.1],
  [l.x0, MUR - 0.35, l.porte - l.passage / 2, MUR + 0.12],
  [l.porte + l.passage / 2, MUR - 0.35, l.x1, MUR + 0.12],
])
export const PLAN_RUE: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindreSol,
  autour: '#a9a49b',
  horizon: 'paris',
  zones: [[0, 0, LARGE, PROFOND]],
  murs: [
    [-1, -1, LARGE + 1, 0.2], [-1, 0, 0.3, PROFOND], [LARGE - 0.3, 0, LARGE + 1, PROFOND], [0, PROFOND - 0.45, LARGE, PROFOND + 1], ...murs,
    // La maison : l'ascenseur, les plantes, le banc
    bloc(ASCENSEUR, ASCENSEUR.l, ASCENSEUR.p), ...CHEZ_NOUS.pots.map((p) => bloc(p, 0.7, 0.7)), bloc(dans('maison', -2.4, 0.5), 2.6, 0.7), bloc(dans('maison', 4.12, 5.4), 0.4, 1.2), bloc(dans('maison', 4.05, 0.75), 0.4, 0.4),
    // Le magasin
    bloc(RAYONS, RAYONS.l, 1.1), bloc(CAISSE, 1.1, 2.6), bloc(dans('courses', 2.7, 0.5), 2.4, 0.9), bloc(dans('courses', -3.2, 5.75), 1.8, 0.6),
    // La boulangerie
    bloc(COMPTOIR, COMPTOIR.l, 0.8), bloc(dans('boulangerie', -1.8, 0.4), 4.6, 0.7), bloc(PETRIN, 2, 0.95), bloc(FOUR, 2.2, 1.3),
    // L'immeuble : l'escalier, la loge
    bloc(dans('immeuble', -3.4, 1.9), 2, 3.6), bloc(CABINE, 2, 1.5), bloc(dans('immeuble', 3.2, 4.2), 1.5, 0.7),
    // Le bricolage
    bloc(ETABLI, 2.1, 0.95), bloc(VENTE, 2.2, 0.7), bloc(dans('bricolage', -2.4, 0.4), 3.8, 0.7), bloc(dans('bricolage', -3.5, 5.2), 1.4, 1.2), bloc(dans('bricolage', -4.1, 3.7), 0.4, 0.4),
    // La pharmacie
    bloc(GUICHET, GUICHET.l, 0.7), bloc(dans('pharmacie', -2.1, 0.4), 4, 0.6), bloc(SOIN, 1.7, 1.1), bloc(dans('pharmacie', 0.95, 0.3), 2.3, 0.4), bloc(dans('pharmacie', -4.05, 5.3), 0.6, 1.2),
    // La caserne : le camion, la maison d'entraînement, les casiers
    bloc(CAMION, 2.2, 5.6), bloc(INCENDIE, INCENDIE.l, 1), bloc(dans('caserne', -3.65, 0.4), 4.3, 0.6), bloc(dans('caserne', 3.9, 0.45), 0.6, 0.45), bloc(dans('caserne', 5.2, 1.35), 0.6, 0.2),
    // L'animalerie
    bloc(NICHES, NICHES.l, 0.95), bloc(AQUARIUM, AQUARIUM.l, 0.9), bloc(PARC, PARC.l, PARC.p), bloc(COMPTOIR_A, COMPTOIR_A.l, 0.75),
    // Dehors
    ...BANCS.map(([x, z]) => bloc({ x, z }, 1.9, 0.8)), bloc({ x: milieu('courses') - 2.1, z: MUR + 0.55 }, 4, 0.9),
  ],
  ronds: [
    // Les plantes, et la borne des pompiers
    ...PLANTES, { ...dans('caserne', -0.55, 3.4), r: 0.18 },
    { ...BASSIN }, { ...PERCHOIR, r: 0.3 }, { ...dans('animalerie', -4.05, 2.4), r: 0.35 }, { ...GATEAU, r: 0.55 }, { x: PERCHE.x, z: PERCHE.z, r: 0.12 }, { ...ARBRE_CHAT, r: 0.4 }, ...ARBRES.map(([x, z]) => ({ x, z, r: 0.4 })), ...LAMPES.map(([x, z]) => ({ x, z, r: 0.22 })),
    { x: 35.4, z: 18.2, r: 0.75 }, { x: 18.2, z: 18.4, r: 0.5 }, { x: PASSAGE.x - 2, z: 10.2, r: 0.12 }, { x: PASSAGE.x + 2, z: 16.2, r: 0.12 },
  ],
  // Les boutiques, le passage pour piétons, et les traces des roues.
  abris: [
    { zone: [-2, -2, LARGE + 2, MUR], haut: 9 }, { zone: [PASSAGE.x - PASSAGE.l / 2, ROUTE.z0, PASSAGE.x + PASSAGE.l / 2, ROUTE.z1], haut: 0.3 },
    ...[FILES.ouest, FILES.est].flatMap((z) => [-0.5, 0.5].map((d) => ({ zone: [-2, z + d - 0.05, LARGE + 2, z + d + 0.05] as Rect, haut: 0.3 }))),
  ],
  bonshommes: [[21.4, 17.8, 0.2], [48.2, 8.3, 0]],
  depart: [milieu('maison') + 3, 8.4, 0.9],
}

/** Le lieu où l'on est, ou la rue. `avant` évite que la façade hésite quand on reste sur le pas de la porte. */
export function ou(x: number, z: number, avant: LieuId | null): LieuId | null {
  if (z > MUR + (avant ? 0.75 : 0.32)) return null
  return LIEUX.find((l) => x >= l.x0 && x < l.x1)?.id ?? null
}

type Ctx = CanvasRenderingContext2D
const carreaux = (ctx: Ctx, [x0, z0, x1, z1]: Rect, t: number, couleurs: string[], joint: string) => {
  ctx.fillStyle = joint
  ctx.fillRect(x0, z0, x1 - x0, z1 - z0)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, z0, x1 - x0, z1 - z0)
  ctx.clip()
  for (let i = 0; i * t < x1 - x0; i++)
    for (let j = 0; j * t < z1 - z0; j++) {
      ctx.fillStyle = couleurs[(i + j) % couleurs.length]
      ctx.fillRect(x0 + i * t + 0.012, z0 + j * t + 0.012, t - 0.024, t - 0.024)
    }
  ctx.restore()
}
const planches = (ctx: Ctx, [x0, z0, x1, z1]: Rect, couleurs: string[]) => {
  for (let j = 0; j * 0.24 < z1 - z0; j++)
    for (let x = x0 - alea(j) * 1.4; x < x1; x += 1.5) {
      ctx.fillStyle = couleurs[Math.floor(alea(j * 31 + Math.round(x * 7)) * couleurs.length)]
      const g = Math.max(x0, x)
      ctx.fillRect(g, z0 + j * 0.24, Math.min(x1, x + 1.49) - g, Math.min(0.23, z1 - z0 - j * 0.24))
    }
}
function peindreSol(ctx: Ctx) {
  // Les trottoirs, en grandes dalles : chacune a sa teinte, une arête claire et une arête sombre.
  carreaux(ctx, [0, MUR, LARGE, PROFOND], 0.8, ['#cfc6b8', '#c8beaf', '#d5cdc0', '#cbc2b4', '#c4baab'], '#968d80')
  for (let i = 0; i * 0.8 < LARGE; i++)
    for (let j = 0; j * 0.8 < PROFOND - MUR; j++) {
      const [x, z, a] = [i * 0.8, MUR + j * 0.8, alea(i * 57 + j)]
      ctx.fillStyle = a < 0.5 ? `rgba(92,74,52,${(a * 0.2).toFixed(3)})` : `rgba(255,248,232,${((a - 0.5) * 0.42).toFixed(3)})`
      ctx.fillRect(x + 0.02, z + 0.02, 0.76, 0.76)
      ctx.fillStyle = '#ffffff40'
      ctx.fillRect(x + 0.02, z + 0.02, 0.76, 0.025)
      ctx.fillStyle = '#00000026'
      ctx.fillRect(x + 0.02, z + 0.755, 0.76, 0.025)
    }
  // De la patine : de grandes taches douces, plus sombres au pied des murs.
  const tache = (x: number, z: number, r: number, c: string) => {
    const g = ctx.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, c)
    g.addColorStop(1, c.slice(0, 7) + '00')
    ctx.fillStyle = g
    ctx.fillRect(x - r, z - r, r * 2, r * 2)
  }
  for (let i = 0; i < 90; i++) tache(alea(i + 3) * LARGE, MUR + alea(i + 61) * (PROFOND - MUR), 0.5 + alea(i) * 1.6, i % 3 ? '#6b594220' : '#fff6e41c')
  // La chaussée : du bitume usé, des raccords, deux passages de roues plus lisses.
  const { z0, z1 } = ROUTE
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, z0, LARGE, z1 - z0)
  ctx.clip()
  ctx.fillStyle = '#77757a'
  ctx.fillRect(0, z0, LARGE, z1 - z0)
  for (let i = 0; i < 70; i++) tache(alea(i + 8) * LARGE, z0 + alea(i + 31) * (z1 - z0), 0.8 + alea(i) * 2, i % 2 ? '#8d8a8c44' : '#55535a3c')
  for (const f of [FILES.ouest, FILES.est])
    for (const d of [-0.55, 0.55]) {
      ctx.fillStyle = '#5b595f2e'
      ctx.fillRect(0, f + d - 0.2, LARGE, 0.4)
    }
  for (let i = 0; i < 11; i++) {
    const [x, z, l, p] = [alea(i * 3 + 1) * LARGE, z0 + 0.5 + alea(i * 5) * 3.4, 1.1 + alea(i) * 2.2, 0.6 + alea(i + 9) * 0.8]
    ctx.fillStyle = i % 2 ? '#65636899' : '#85838877'
    ctx.fillRect(x, z, l, p)
    ctx.strokeStyle = '#4a484c88'
    ctx.lineWidth = 0.035
    ctx.strokeRect(x, z, l, p)
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = ['#0000001c', '#ffffff26', '#d8cfc030'][i % 3]
    ctx.fillRect(alea(i) * LARGE, z0 + alea(i + 9000) * (z1 - z0), 0.045, 0.035)
  }
  // Quelques fissures fines
  ctx.strokeStyle = '#47454a99'
  ctx.lineWidth = 0.022
  for (let i = 0; i < 16; i++) {
    let [x, z] = [alea(i * 7 + 2) * LARGE, z0 + alea(i * 9) * (z1 - z0)]
    ctx.beginPath()
    ctx.moveTo(x, z)
    for (let k = 0; k < 9; k++) ctx.lineTo((x += 0.12 + alea(i * 20 + k) * 0.24), (z += (alea(i * 20 + k + 5) - 0.5) * 0.36))
    ctx.stroke()
  }
  // Les plaques d'égout
  for (const [x, z] of [[14.2, 12.4], [38.6, 14.1], [50.4, 12.1]]) {
    for (const [r, c] of [[0.46, '#4e4c51'], [0.41, '#6f6d72'], [0.33, '#5a585d']] as const) {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(x, z, r, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = '#7d7b80'
    for (let k = 0; k < 21; k++) ctx.fillRect(x - 0.26 + (k % 5) * 0.115, z - 0.22 + Math.floor(k / 5) * 0.105, 0.07, 0.055)
  }
  ctx.restore()
  for (const z of [z0, z1]) {
    for (let x = 0; x < LARGE; x += 1) {
      ctx.fillStyle = ['#b9b1a6', '#aaa298', '#c2baae'][Math.floor(alea(x + z) * 3)]
      ctx.fillRect(x, z - 0.16, 0.98, 0.32)
    }
    ctx.fillStyle = '#00000022'
    ctx.fillRect(0, z === z0 ? z + 0.16 : z - 0.28, LARGE, 0.12)
  }
  // La ligne du milieu, puis le passage pour les piétons
  ctx.fillStyle = '#f3f1ea'
  const milieuRoute = (z0 + z1) / 2
  for (let x = 0.5; x < LARGE; x += 2.4) if (Math.abs(x + 0.6 - PASSAGE.x) > 3.2) ctx.fillRect(x, milieuRoute - 0.06, 1.2, 0.12)
  for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.86) ctx.fillRect(PASSAGE.x - PASSAGE.l / 2, z, PASSAGE.l, 0.44)
  for (const s of [-1, 1]) ctx.fillRect(PASSAGE.x + s * 2.6 - 0.12, s < 0 ? milieuRoute : z0 + 0.3, 0.24, (z1 - z0) / 2 - 0.3)
  // Devant la caserne, la sortie des camions
  const k = lieuDe('caserne')
  ctx.strokeStyle = '#e9b93a'
  ctx.lineWidth = 0.1
  ctx.strokeRect(k.x0 + 0.7, MUR + 0.4, 3.9, z0 - MUR - 0.7)
  ctx.beginPath()
  for (const s of [0, 1]) {
    ctx.moveTo(k.x0 + 0.7 + s * 3.9, MUR + 0.4)
    ctx.lineTo(k.x0 + 4.6 - s * 3.9, z0 - 0.3)
  }
  ctx.stroke()
  // Les sols des sept lieux
  const sol = (id: LieuId): Rect => [lieuDe(id).x0, 0, lieuDe(id).x1, MUR + 0.05]
  carreaux(ctx, sol('immeuble'), 0.62, ['#f6f1e6', '#3a3d44'], '#d8d0c2')
  carreaux(ctx, sol('maison'), 0.9, ['#e9ddc6', '#e2d4ba', '#eee4d1'], '#c9b998')
  carreaux(ctx, sol('courses'), 0.6, ['#f7f6ef', '#e4efdc'], '#cfd6c8')
  const [hx, hz] = [milieu('immeuble') + 0.6, 4.2]
  for (const [r, f] of [[1.35, '#f6f1e6'], [1.2, '#8f2f2c'], [0.95, '#e8c98a'], [0.78, '#f6f1e6']] as const) {
    ctx.fillStyle = f
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const [a, q] = [(i / 16) * Math.PI * 2, i % 2 ? r * 0.72 : r]
      ctx.lineTo(hx + Math.sin(a) * q, hz + Math.cos(a) * q)
    }
    ctx.fill()
  }
  carreaux(ctx, sol('boulangerie'), 0.5, ['#f3e3c8', '#e3b98c', '#efdcbc', '#d9a878'], '#c9a880')
  planches(ctx, sol('bricolage'), ['#b98a5a', '#c49765', '#ad7f50', '#bf9260'])
  carreaux(ctx, sol('pharmacie'), 0.7, ['#f6faf7', '#ecf4ef', '#f9fbfa'], '#cfe0d6')
  carreaux(ctx, sol('caserne'), 1.1, ['#b5b8bd', '#aeb1b7', '#babdc2'], '#9a9da3')
  planches(ctx, sol('animalerie'), ['#e2bd8c', '#dbb27e', '#e8c799', '#d6ab76'])
  ctx.strokeStyle = '#e9b93a'
  ctx.lineWidth = 0.12
  ctx.strokeRect(CAMION.x - 1.55, 0.5, 3.1, 6.2)
  // Une ombre douce au pied des murs du fond et des façades
  for (const [z, h] of [[0, 1.1], [MUR + 0.1, 0.9]]) {
    const g = ctx.createLinearGradient(0, z, 0, z + h)
    g.addColorStop(0, '#2b1c1466')
    g.addColorStop(1, '#2b1c1400')
    ctx.fillStyle = g
    ctx.fillRect(0, z, LARGE, h)
  }
}
