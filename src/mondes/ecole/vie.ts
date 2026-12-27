import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial } from 'three'
import type { Moment } from '../../app/moment'
import { bille, boite, tube, type Pieces } from '../../appartement/decor/formes'
import { imageCarreaux, nappe } from '../../appartement/decor/souffle'
import { imageHalo } from '../../modules/jeux/scene3d/base'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import { alea, pave, serie } from '../decor/nature'
import { CLASSE, LARGE } from './decor'
import type { Ecole } from './ecole'

/* Ce qui rend la classe vivante : l'aquarium, le globe qui tourne, les fanions, les dessins des élèves, le soleil au sol. */

export const AQUARIUM = { x: 20.72, y: 0.95, z: 7.82, l: 0.78, h: 0.44, p: 0.34 }
export const GLOBE = { x: 27.52, y: 1.22, z: 1.75 }
const POUSSIERES = 60
const MOMENTS: Record<Moment, { couleur: string; tache: number; poussiere: number }> = {
  jour: { couleur: '#ffe9c4', tache: 0.17, poussiere: 0.55 },
  soir: { couleur: '#ff9a55', tache: 0.26, poussiere: 0.5 },
  nuit: { couleur: '#8fa6ff', tache: 0.1, poussiere: 0.12 },
}

/** Une plante en pot : de longues feuilles qui retombent. */
export const plante = (t = 1): Pieces => [
  tube(0.2 * t, 0.14 * t, 0.3 * t, '#c96f4a', 0, 0, 0), tube(0.22 * t, 0.22 * t, 0.06 * t, '#d98259', 0, 0.27 * t, 0), bille('#5b4030', 0, 0.31 * t, 0, [0.18 * t, 0.03 * t, 0.18 * t]),
  ...serie(15, (i) => {
    const [a, k] = [i * 2.4, 0.35 + (i % 5) * 0.16]
    return bille(['#3f9a5a', '#5fae5f', '#2f8a52'][i % 3], Math.sin(a) * 0.2 * k * t * 1.6, (0.72 - k * 0.24) * t, Math.cos(a) * 0.2 * k * t * 1.6, [0.055 * t, 0.36 * t, 0.018 * t], { ry: a, rx: 0.3 + k * 0.75 })
  }),
]
/** Le coin des petits lecteurs : un tapis arc-en-ciel et deux gros coussins. */
export const coinLecture = (): Pieces => [
  ...['#f0803c', '#ffd23f', '#6fc07f', '#5cb8ea', '#b79bdc'].map((c, i) => tube(0.78 - i * 0.145, 0.78 - i * 0.145, 0.014 + i * 0.004, c, 0, 0, 0, {}, 40)),
  bille('#ef8fb4', -1.15, 0.16, 0.42, [0.32, 0.17, 0.27]), bille('#4aa0b5', -1.72, 0.16, 0.38, [0.3, 0.16, 0.26]), boite(0.24, 0.03, 0.18, '#e8483f', 0.2, 0.034, 0.1, { ry: 0.5 }, 0.01), boite(0.22, 0.03, 0.17, '#3a8ee6', -0.22, 0.034, -0.12, { ry: -0.3 }, 0.01),
]
/** Le meuble du fond : des casiers avec leurs bacs, des livres dessus. */
export const casiers = (l: number): Pieces => [
  boite(l, 0.07, 0.42, '#d9b483', 0, 0.88, 0, {}, 0.02), pave(l, 0.07, 0.4, '#c49358', 0, 0, 0), pave(l - 0.06, 0.8, 0.05, '#a9743f', 0, 0.07, -0.16), ...serie(5, (i) => pave(0.045, 0.82, 0.39, '#d9b483', (i / 4 - 0.5) * (l - 0.05), 0.06, 0)), pave(l - 0.08, 0.04, 0.37, '#d9b483', 0, 0.46, 0),
  ...serie(8, (i) => {
    const [x, y] = [((i % 4) / 4 - 0.375) * (l - 0.05), i < 4 ? 0.09 : 0.52]
    const c = ['#e8685a', '#f2b84e', '#5fae9a', '#6f8fd8', '#b88be0', '#f2944e', '#6fc07f', '#e85d9e'][i]
    return [boite(l / 4 - 0.12, 0.26, 0.32, c, x, y, 0.03, {}, 0.03), boite(0.14, 0.05, 0.02, '#fffaf0', x, y + 0.12, 0.196, {}, 0.008)]
  }).flat(),
  ...serie(11, (i) => boite(0.075 + alea(i + 3) * 0.03, 0.24 + alea(i) * 0.14, 0.25, ['#e8483f', '#3a8ee6', '#ffc531', '#2fb380', '#8e6cef', '#f0803c'][i % 6], -l / 2 + 0.1 + i * 0.107, 0.95, 0, i === 10 ? { rz: 0.16 } : {}, 0.012)),
]

/** Quatre dessins d'enfants : une maison, un chat, un arc-en-ciel, une fusée. */
function imageDessins() {
  return imagePeinte(1024, 256, (ctx) => {
    const fonds = ['#fff6df', '#e4f3ff', '#ffe9ef', '#e9e4ff']
    fonds.forEach((f, i) => {
      ctx.fillStyle = f
      ctx.fillRect(i * 256, 0, 256, 256)
    })
    ctx.lineCap = ctx.lineJoin = 'round'
    const trait = (c: string, l: number, f: () => void, plein = false) => {
      ctx.strokeStyle = ctx.fillStyle = c
      ctx.lineWidth = l
      ctx.beginPath()
      f()
      if (plein) ctx.fill()
      else ctx.stroke()
    }
    const rond = (x: number, y: number, r: number) => () => ctx.arc(x, y, r, 0, 7)
    // La maison
    trait('#7cc77a', 26, () => { ctx.moveTo(14, 232); ctx.quadraticCurveTo(128, 214, 242, 232) })
    trait('#f2b84e', 1, () => ctx.rect(74, 122, 108, 98), true)
    trait('#e8483f', 1, () => { ctx.moveTo(56, 126); ctx.lineTo(128, 62); ctx.lineTo(200, 126) }, true)
    trait('#6b4a2e', 1, () => ctx.rect(112, 164, 32, 56), true)
    trait('#ffd23f', 1, rond(212, 44, 22), true)
    for (let i = 0; i < 8; i++) trait('#ffd23f', 6, () => { ctx.moveTo(212 + Math.cos(i * 0.785) * 30, 44 + Math.sin(i * 0.785) * 30); ctx.lineTo(212 + Math.cos(i * 0.785) * 40, 44 + Math.sin(i * 0.785) * 40) })
    // Le chat
    trait('#f0953c', 1, () => ctx.ellipse(384, 178, 48, 58, 0, 0, 7), true)
    trait('#f0953c', 1, rond(384, 96, 44), true)
    for (const s of [-1, 1]) {
      trait('#f0953c', 1, () => { ctx.moveTo(384 + s * 42, 86); ctx.lineTo(384 + s * 36, 34); ctx.lineTo(384 + s * 8, 58) }, true)
      trait('#2b2430', 1, rond(384 + s * 16, 92, 6), true)
      for (const d of [-6, 4]) trait('#2b2430', 3, () => { ctx.moveTo(384 + s * 20, 110 + d / 2); ctx.lineTo(384 + s * 56, 108 + d * 1.6) })
    }
    trait('#e85d7a', 1, rond(384, 106, 5), true)
    trait('#f0953c', 14, () => { ctx.moveTo(428, 212); ctx.quadraticCurveTo(482, 206, 466, 150) })
    // L'arc-en-ciel
    ;['#e8483f', '#f0803c', '#ffd23f', '#5fae6f', '#3a8ee6', '#8e6cef'].forEach((c, i) => trait(c, 14, () => ctx.arc(640, 196, 104 - i * 14, Math.PI, 0)))
    for (const x of [540, 736]) for (const d of [-18, 0, 18]) trait('#ffffff', 1, rond(x + d, 200 - (d ? 0 : 10), 20), true)
    // La fusée
    for (const [x, y] of [[800, 50], [980, 80], [820, 180], [990, 200], [950, 30]]) trait('#ffd23f', 1, rond(x, y, 6), true)
    trait('#fbfbff', 1, () => { ctx.moveTo(896, 28); ctx.quadraticCurveTo(944, 90, 926, 184); ctx.lineTo(866, 184); ctx.quadraticCurveTo(848, 90, 896, 28) }, true)
    trait('#e8483f', 1, () => { ctx.moveTo(862, 140); ctx.lineTo(832, 200); ctx.lineTo(870, 184); ctx.moveTo(930, 140); ctx.lineTo(960, 200); ctx.lineTo(922, 184) }, true)
    trait('#3a8ee6', 1, rond(896, 100, 17), true)
    trait('#f0803c', 1, () => { ctx.moveTo(874, 188); ctx.lineTo(896, 240); ctx.lineTo(918, 188) }, true)
  })
}

export class VieClasse {
  private tache = new MeshBasicMaterial({ map: imageCarreaux(), blending: AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: DoubleSide })
  private grains = new PointsMaterial({ size: 0.05, map: imageHalo(), transparent: true, depthWrite: false, blending: AdditiveBlending })
  private nuee: Points
  private poissons: { g: Group; queue: Mesh; phase: number }[] = []
  private bulles: Mesh[]
  private globe: Mesh
  private fanions: Mesh[]

  constructor(m: Ecole) {
    const { x0, x1, z1 } = CLASSE
    const { scene } = m
    // Le soleil entre par les fenêtres du mur coupé, devant nous.
    const sol = new Mesh(nappe([0, 1, 2].map((i) => [x0 + 0.7 + i * 3.1, 0.03, z1 - 0.2, x0 + 2.9 + i * 3.1, 0.95, 0.03, z1 - 3.3])), this.tache)
    this.nuee = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(POUSSIERES * 3), 3)), this.grains)
    this.nuee.frustumCulled = false
    for (const o of [sol, this.nuee]) {
      o.renderOrder = 1
      o.userData.sansOmbre = true
      scene.add(o)
    }

    // --- Les dessins des élèves, sur le mur de droite ---
    const image = imageDessins()
    const papier = new MeshStandardMaterial({ map: image, roughness: 0.95 })
    for (let i = 0; i < 4; i++) {
      const g = new PlaneGeometry(0.8, 0.72)
      const uv = g.getAttribute('uv')
      for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 4)
      const o = new Mesh(g, papier)
      o.position.set(LARGE - 0.262, 1.04 + (i % 2) * 0.08, 2.3 + i * 1.5)
      o.rotation.set(0, -Math.PI / 2, i % 2 ? 0.03 : -0.04, 'YXZ')
      o.receiveShadow = true
      scene.add(o)
    }

    // --- Les fanions au-dessus du tableau ---
    this.fanions = serie(2, (r) => {
      const [a, b] = r ? [23.6, x1 - 0.2] : [x0 + 0.3, 23.4]
      const creux = (k: number) => -Math.sin(k * Math.PI) * 0.2
      return m.objet([
        ...serie(16, (i) => {
          const [k0, k1] = [i / 16, (i + 1) / 16]
          return boite((b - a) / 16 + 0.01, 0.018, 0.018, '#fffaf0', (b - a) * (k0 + 0.5 / 16), (creux(k0) + creux(k1)) / 2, 0, { rz: Math.atan2(creux(k1) - creux(k0), (b - a) / 16) }, 0.005)
        }),
        ...serie(12, (i) => {
          const k = (i + 0.5) / 12
          return tube(0.15, 0.004, 0.28, ['#e8685a', '#ffd23f', '#5fae9a', '#6f8fd8', '#ef8fb4', '#6fc07f'][i % 6], (b - a) * k, creux(k) - 0.29, 0, { ry: Math.PI / 6, t: [1, 1, 0.07] }, 3)
        }),
      ], a, 3.2, 0.3)
    })

    // --- Le globe ---
    this.globe = m.objet([bille('#4b9bd6', 0, 0, 0, 0.21), ...serie(9, (i) => {
      const [h, a] = [Math.sin(i * 1.7) * 0.7, i * 2.3]
      const l = Math.sqrt(1 - h * h)
      return bille(i % 4 ? '#7fb565' : '#e6c88a', Math.cos(a) * l * 0.165, h * 0.165, Math.sin(a) * l * 0.165, [0.07 + (i % 3) * 0.015, 0.06, 0.07])
    })], GLOBE.x, GLOBE.y, GLOBE.z)
    this.globe.rotation.z = -0.4

    // --- L'aquarium ---
    const A = AQUARIUM
    m.objet([
      boite(A.l, 0.05, A.p, '#2c4a5e', 0, 0, 0, {}, 0.012), ...[-1, 1].flatMap((s) => [boite(A.l, 0.03, 0.03, '#2c4a5e', 0, A.h, s * (A.p / 2 - 0.015), {}, 0.008), boite(0.03, 0.03, A.p, '#2c4a5e', s * (A.l / 2 - 0.015), A.h, 0, {}, 0.008)]), pave(A.l - 0.05, 0.05, A.p - 0.05, '#e8c98f', 0, 0.05, 0),
      ...serie(6, (i) => bille(['#c9b08a', '#9aa5b0', '#d98d64'][i % 3], (alea(i) - 0.5) * 0.6, 0.11, (alea(i + 9) - 0.5) * 0.18, 0.024 + alea(i + 4) * 0.02)),
      ...serie(7, (i) => bille(i % 2 ? '#3f9a5a' : '#6fc07f', -0.29 + (i % 3) * 0.045 + (i > 4 ? 0.5 : 0), 0.2, -0.06 + (i % 2) * 0.05, [0.014, 0.12 + (i % 3) * 0.03, 0.02], { rz: (i % 3) * 0.14 - 0.14 })),
    ], A.x, A.y, A.z)
    const eau = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: '#5cc3ea', transparent: true, opacity: 0.3, depthWrite: false }))
    eau.scale.set(A.l - 0.03, A.h - 0.06, 1)
    eau.position.set(A.x, A.y + A.h / 2 + 0.02, A.z + A.p / 2 - 0.012)
    const dessus = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#9be4ff', transparent: true, opacity: 0.38, depthWrite: false }))
    dessus.scale.set(A.l - 0.06, 1, A.p - 0.06)
    dessus.position.set(A.x, A.y + A.h - 0.05, A.z)
    const fond = m.objet([pave(A.l - 0.04, A.h - 0.06, 0.012, '#3f94bd', 0, 0.04, 0)], A.x, A.y, A.z - A.p / 2 + 0.02)
    fond.receiveShadow = false
    for (const o of [eau, dessus]) {
      o.userData.sansOmbre = true
      o.renderOrder = 2
      scene.add(o)
    }
    this.poissons = ['#ff8a2e', '#ffd23f', '#ff6fae'].map((c, i) => {
      const g = new Group()
      const corps = m.objet([bille(c, 0, 0, 0, [0.055, 0.036, 0.02]), bille('#fffaf0', 0.012, 0, 0, [0.012, 0.035, 0.021]), ...[-1, 1].map((s) => bille('#23232b', 0.036, 0.008, s * 0.016, 0.007)), bille(c, -0.005, 0.034, 0, [0.022, 0.018, 0.006])])
      const queue = m.objet([bille(c, -0.026, 0.012, 0, [0.028, 0.013, 0.006], { rz: -0.6 }), bille(c, -0.026, -0.012, 0, [0.028, 0.013, 0.006], { rz: 0.6 })])
      queue.position.x = -0.05
      g.add(corps, queue)
      g.scale.setScalar(1.7)
      scene.add(g)
      return { g, queue, phase: i * 2.1 }
    })
    this.bulles = serie(5, () => {
      const b = m.objet([bille('#eafaff', 0, 0, 0, 0.011)])
      b.receiveShadow = false
      return b
    })
  }

  changerMoment(moment: Moment) {
    const m = MOMENTS[moment]
    const c = new Color(m.couleur)
    this.tache.color.copy(c).multiplyScalar(m.tache)
    this.grains.color.copy(c)
    this.grains.opacity = m.poussiere
  }

  alleger() {
    this.nuee.visible = false
  }

  /** `x`, `z` : l'enfant. Loin de la classe, rien ne bouge : personne ne le verrait. */
  image(t: number, x: number, z: number) {
    if (x < CLASSE.x0 - 7 || z > CLASSE.z1 + 7) return
    const A = AQUARIUM
    this.poissons.forEach(({ g, queue, phase }, i) => {
      const v = t * (0.42 + i * 0.09) + phase
      g.position.set(A.x + Math.sin(v) * (A.l / 2 - 0.16), A.y + 0.18 + i * 0.07 + Math.sin(t * 0.9 + phase) * 0.02, A.z + Math.cos(v * 0.7) * 0.05)
      // Il se retourne doucement au bout de l'aquarium.
      g.rotation.y = Math.PI / 2 - Math.atan(Math.cos(v) * 5)
      queue.rotation.y = Math.sin(t * 9 + phase) * 0.5
    })
    this.bulles.forEach((b, i) => {
      const k = (t * 0.22 + i / 5) % 1
      b.position.set(A.x + 0.2 + Math.sin(t * 3 + i * 2) * 0.01, A.y + 0.12 + k * (A.h - 0.19), A.z + 0.03)
    })
    this.globe.rotation.y = t * 0.35
    this.fanions.forEach((f, i) => (f.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.07 + Math.sin(t * 2.3 + i) * 0.025))
    if (!this.nuee.visible) return
    const p = this.nuee.geometry.getAttribute('position')
    const { x0, x1, z1 } = CLASSE
    for (let i = 0; i < p.count; i++) {
      const monte = (i * 0.755 + t * (0.006 + (i % 5) * 0.002)) % 1
      p.setXYZ(i, x0 + 0.5 + ((i * 0.618) % 1) * (x1 - x0 - 1) + Math.sin(t * 0.3 + i) * 0.15, 0.2 + monte * 1.7, z1 - 0.6 - ((i * 0.37) % 1) * 4.5 + Math.cos(t * 0.25 + i * 2) * 0.12)
    }
    p.needsUpdate = true
  }
}
