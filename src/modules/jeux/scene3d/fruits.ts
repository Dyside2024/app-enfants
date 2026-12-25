import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshLambertMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { imagePeinte, piece, silhouette, souder } from '../course3d/outils'
import { boule, reserve } from './base'
import { formeCoeur } from './monstres'
import { matiereGrain, nuances, type Grain } from './textures'

/*
 * Les fruits de « Salade de fruits » : leur forme, l'image de leur chair, et le couteau (`trancher`),
 * qui coupe vraiment la forme en deux là où le doigt est passé.
 * Chaque fruit est centré en 0, d'un rayon d'environ 1, la queue vers le haut (y).
 */

export type SorteFruit =
  | 'pasteque' | 'orange' | 'citron' | 'pomme' | 'poire' | 'fraise' | 'kiwi' | 'banane' | 'ananas' | 'peche' | 'pitaya' | 'coco'
  | 'etoile' | 'glace' | 'coeur'

/** Les fruits ordinaires, dans l'ordre où ils arrivent dans la partie. */
export const FRUITS: SorteFruit[] = ['pomme', 'orange', 'pasteque', 'fraise', 'banane', 'kiwi', 'citron', 'poire', 'ananas', 'peche', 'pitaya', 'coco']
/** Les fruits géants, à tour de rôle. */
export const GEANTS: SorteFruit[] = ['pasteque', 'ananas', 'pitaya', 'orange']

interface Fruit {
  /** Taille à l'écran, en unités du terrain (rayon). */
  rayon: number
  /** Couleurs du jus. */
  jus: string[]
  /** `finesse` : nombre de facettes, plus grand pour le fruit géant. */
  corps: (finesse?: number) => BufferGeometry
  /** Queue, feuilles, graines : coupées aussi, mais elles n'ont pas de chair. */
  details?: () => BufferGeometry[]
  chair: (ctx: CanvasRenderingContext2D) => void
  matiere: { grain: Grain; echelle: number; force: number; relief: number; mat: number }
  /** Se coupe toujours en travers (la banane). */
  enTravers?: boolean
  /** Brille tout seul (les fruits magiques). */
  eclat?: string
}

type Pieces = BufferGeometry[]
const cone = (r: number, h: number, n = 14) => new ConeGeometry(r, h, n)
const capsule = (r: number, h: number) => new CapsuleGeometry(r, h, 6, 12)
const petite = new SphereGeometry(1, 8, 6)
const melange = (a: string, b: string, k: number) => new Color(a).lerp(new Color(b), Math.max(0, Math.min(1, k)))

/** Une boule qu'on déforme point par point (`forme`), puis qu'on peint selon l'endroit (`peindre` reçoit le point d'origine). */
function modeler(forme: (v: Vector3) => void, peindre: (v: Vector3) => Color, base: BufferGeometry = new IcosahedronGeometry(1, 11)): BufferGeometry {
  const brut = base.clone()
  brut.deleteAttribute('uv')
  brut.deleteAttribute('normal')
  const g = mergeVertices(brut, 1e-4)
  const p = g.getAttribute('position')
  const couleurs = new Float32Array(p.count * 3)
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    peindre(v).toArray(couleurs, i * 3)
    forme(v)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('color', new BufferAttribute(couleurs, 3))
  g.computeVertexNormals()
  return g.toNonIndexed()
}

/** Une feuille plate un peu pliée, qui part de 0 vers le haut. */
function feuille(couleur: string, l: number, h: number, p: Parameters<typeof piece>[2], creux = 0.25): BufferGeometry {
  const g = new SphereGeometry(1, 12, 8)
  const q = g.getAttribute('position')
  for (let i = 0; i < q.count; i++) {
    const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]
    const k = (y + 1) / 2
    const pointe = 1 - k ** 3 * 0.75
    q.setXYZ(i, x * l * pointe, k * h, z * 0.035 + Math.abs(x) * l * 0.35 + k * k * creux * h)
  }
  g.computeVertexNormals()
  return piece(g, couleur, p)
}
/** Une couronne de feuilles qui s'ouvrent vers l'extérieur. */
const couronne = (n: number, couleurs: string[], l: number, h: number, y: number, ouverture: number, r = 0.04): Pieces =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + y * 3
    // Pliée d'abord vers l'extérieur, puis tournée autour de la queue.
    return feuille(couleurs[i % couleurs.length], l, h, { rx: ouverture }).rotateY(a).translate(Math.sin(a) * r, y, Math.cos(a) * r)
  })
const queue = (y: number, h = 0.34, couleur = '#6b4423'): BufferGeometry => piece(new CylinderGeometry(0.045, 0.06, h, 10), couleur, { y: y + h / 2, rz: -0.16 })

// --- La chair : une image ronde, étirée ensuite jusqu'au bord de la coupe ---

const C = 128
function disque(ctx: CanvasRenderingContext2D, r: number, couleur: string | CanvasGradient) {
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.arc(C, C, r * C, 0, 7)
  ctx.fill()
}
/** Des anneaux du bord vers le milieu : [rayon, couleur]. Le premier remplit aussi les coins. */
function anneaux(ctx: CanvasRenderingContext2D, liste: [number, string][]) {
  ctx.fillStyle = liste[0][1]
  ctx.fillRect(0, 0, 256, 256)
  for (const [r, c] of liste) disque(ctx, r, c)
}
function degrade(ctx: CanvasRenderingContext2D, r: number, milieu: string, bord: string) {
  const g = ctx.createRadialGradient(C, C, 0, C, C, r * C)
  g.addColorStop(0, milieu)
  g.addColorStop(1, bord)
  disque(ctx, r, g)
}
/** Des pépins en rond, la pointe vers le milieu. */
function pepins(ctx: CanvasRenderingContext2D, n: number, r: number, l: number, h: number, couleur: string, zigzag = 0) {
  for (let i = 0; i < n; i++) {
    ctx.save()
    ctx.translate(C, C)
    ctx.rotate((i / n) * Math.PI * 2 + 0.2)
    ctx.translate(0, -(r + (i % 2 ? zigzag : 0)) * C)
    ctx.fillStyle = couleur
    ctx.beginPath()
    ctx.moveTo(0, h)
    ctx.bezierCurveTo(-l * 1.6, 0, -l, -h, 0, -h)
    ctx.bezierCurveTo(l, -h, l * 1.6, 0, 0, h)
    ctx.fill()
    ctx.fillStyle = '#ffffff88'
    ctx.beginPath()
    ctx.ellipse(-l * 0.25, -h * 0.35, l * 0.22, h * 0.25, 0, 0, 7)
    ctx.fill()
    ctx.restore()
  }
}
/** Des rayons clairs, comme les fibres d'un fruit. */
function fibres(ctx: CanvasRenderingContext2D, n: number, de: number, a: number, couleur: string, epais: number) {
  ctx.strokeStyle = couleur
  ctx.lineWidth = epais
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + Math.sin(i * 7) * 0.05
    ctx.beginPath()
    ctx.moveTo(C + Math.cos(t) * de * C, C + Math.sin(t) * de * C)
    ctx.lineTo(C + Math.cos(t) * a * C, C + Math.sin(t) * a * C)
    ctx.stroke()
  }
}
/** Les quartiers d'une orange ou d'un citron. */
function quartiers(ctx: CanvasRenderingContext2D, peau: string, blanc: string, pulpe: string, clair: string) {
  anneaux(ctx, [[1, peau], [0.93, blanc]])
  const n = 10
  for (let i = 0; i < n; i++) {
    ctx.save()
    ctx.translate(C, C)
    ctx.rotate((i / n) * Math.PI * 2)
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 0.84 * C)
    g.addColorStop(0, clair)
    g.addColorStop(1, pulpe)
    ctx.fillStyle = ctx.strokeStyle = g
    ctx.lineJoin = 'round'
    ctx.lineWidth = 9
    const [r, a] = [0.78 * C, Math.PI / n - 0.085]
    ctx.beginPath()
    ctx.moveTo(0, -17)
    ctx.arc(0, 0, r, -Math.PI / 2 - a, -Math.PI / 2 + a)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Les petites poches de jus.
    ctx.strokeStyle = '#ffffff55'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    for (const x of [-0.13, 0.02, 0.14]) {
      ctx.beginPath()
      ctx.moveTo(x * C * 0.55, -0.42 * C)
      ctx.lineTo(x * C, -0.7 * C)
      ctx.stroke()
    }
    ctx.restore()
  }
  disque(ctx, 0.07, blanc)
}
function coeurDePomme(ctx: CanvasRenderingContext2D, peau: string, chair: string, bord: string) {
  anneaux(ctx, [[1, peau], [0.95, bord]])
  degrade(ctx, 0.92, chair, bord)
  ctx.strokeStyle = '#cdbb7a'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2
    const r = (0.3 + 0.06 * Math.cos(t * 5)) * C
    ctx.lineTo(C + Math.sin(t) * r, C - Math.cos(t) * r)
  }
  ctx.stroke()
  pepins(ctx, 5, 0.17, 6, 11, '#5b3217')
}

// --- Les fruits ---

const GOUTTES = 46 // graines posées sur la fraise
function autour(n: number, poser: (d: Vector3, i: number) => BufferGeometry | null): Pieces {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) / n) * 2
    const a = i * 2.39996
    const r = Math.sqrt(1 - y * y)
    return poser(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), i)
  }).filter((g) => g !== null)
}
const formeFraise = (v: Vector3) => {
  const k = (v.y + 1) / 2 // 0 en bas (la pointe), 1 en haut
  const l = 0.36 + 0.6 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.5)
  v.set(v.x * l, v.y * 1.05 - (v.y > 0.7 ? (v.y - 0.7) * 0.6 : 0), v.z * l)
}
const formeAnanas = (v: Vector3) => {
  const s = 1 + 0.035 * Math.sin((Math.atan2(v.z, v.x) * 7 + v.y * 11)) * Math.sin(Math.atan2(v.z, v.x) * 7 - v.y * 11)
  const l = 0.8 * Math.max(0.0001, 1 - v.y * v.y) ** -0.16 // plus « tonneau » que boule
  v.set(v.x * l * s, v.y * 1.02, v.z * l * s)
}

const CATALOGUE: Record<SorteFruit, Fruit> = {
  pasteque: {
    rayon: 14.5,
    jus: ['#ff3b52', '#ff6b78', '#e01f3d'],
    corps: (finesse = 13) => modeler((v) => v.set(v.x * 1.12, v.y * 0.95, v.z * 0.95), (v) => {
      const a = Math.atan2(v.z, v.y) / (Math.PI * 2) + 0.5
      const onde = (nuances(a, v.x * 0.5 + 0.5, 12, 7, 3, 3) - 0.5) * 0.9
      const raie = Math.abs(((a * 10 + onde) % 1) - 0.5) * 2
      return melange('#1f6b2c', '#8fd44f', (raie - 0.42) * 5)
    }, new IcosahedronGeometry(1, finesse)),
    details: () => [piece(new CylinderGeometry(0.04, 0.07, 0.16, 10), '#7a6a35', { x: 1.15, rz: -Math.PI / 2 })],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#2f8a3a'], [0.955, '#c9efa0'], [0.91, '#fff3e6']])
      degrade(ctx, 0.86, '#ff2f4b', '#ff5a66')
      fibres(ctx, 26, 0.12, 0.78, '#ffffff18', 5)
      pepins(ctx, 12, 0.5, 7, 12, '#2a1418', 0.17)
      pepins(ctx, 4, 0.22, 6, 10, '#2a1418')
    },
    matiere: { grain: 'peau', echelle: 0.7, force: 0.12, relief: 0.04, mat: 0.3 },
  },
  orange: {
    rayon: 10.5,
    jus: ['#ff9a1f', '#ffb84d', '#ff7a00'],
    corps: () => modeler((v) => {
      const creux = Math.max(0, v.y - 0.9) * 0.9
      v.y = v.y * 0.95 - creux
    }, (v) => melange('#ff8412', '#ffa733', v.y * 0.5 + 0.5)),
    details: () => [piece(new CylinderGeometry(0.07, 0.09, 0.07, 10), '#6f8f3a', { y: 0.88 }), feuille('#3f9e3a', 0.17, 0.62, { y: 0.88, rz: -1.05, ry: 0.4 })],
    chair: (ctx) => quartiers(ctx, '#ff8a14', '#fff0d2', '#ff8f12', '#ffc45c'),
    matiere: { grain: 'peau', echelle: 0.95, force: 0.16, relief: 0.12, mat: 0.42 },
  },
  citron: {
    rayon: 9.8,
    jus: ['#ffe838', '#fff48a', '#f5d400'],
    corps: () => modeler((v) => {
      const bout = Math.max(0, Math.abs(v.y) - 0.78) / 0.22
      v.set(v.x * 0.86, v.y * 1.08 + Math.sign(v.y) * bout ** 2 * 0.24, v.z * 0.86)
    }, (v) => melange('#ffe11f', '#d4d92e', Math.max(0, Math.abs(v.y) - 0.86) * 5)),
    details: () => [feuille('#4aa83e', 0.17, 0.55, { y: 1.22, rz: -0.95 })],
    chair: (ctx) => quartiers(ctx, '#ffdc14', '#fffbe0', '#ffe22e', '#fff7a0'),
    matiere: { grain: 'peau', echelle: 0.9, force: 0.14, relief: 0.11, mat: 0.4 },
  },
  pomme: {
    rayon: 10.8,
    jus: ['#fff2b8', '#ffe27a', '#ffd0a8'],
    corps: () => modeler((v) => {
      const r = Math.hypot(v.x, v.z)
      const l = 1.02 + v.y * 0.1
      v.set(v.x * l, v.y * 0.95 - (v.y > 0 ? 0.42 : -0.22) * Math.exp(-((r / 0.3) ** 2)), v.z * l)
    }, (v) => {
      const a = Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5
      const trait = nuances(a, v.y * 0.5 + 0.5, 26, 3, 9, 2)
      return melange('#e2172c', '#ffc93c', (v.y - 0.72) * 2.6 + (trait - 0.5) * 0.7)
    }),
    details: () => [queue(0.5, 0.62), feuille('#4db33d', 0.19, 0.62, { x: 0.03, y: 0.86, rz: -1, ry: 0.3 })],
    chair: (ctx) => coeurDePomme(ctx, '#d8142a', '#fffbe4', '#fff0b4'),
    matiere: { grain: 'peau', echelle: 0.8, force: 0.08, relief: 0.03, mat: 0.22 },
  },
  poire: {
    rayon: 11.5,
    jus: ['#f3f7b0', '#e2ec6a', '#fff9d6'],
    corps: () => modeler((v) => {
      const k = (v.y + 1) / 2
      const l = 0.92 - 0.42 * k ** 1.7
      v.set(v.x * l * (1 + 0.45 * k), v.y * 1.12 - 0.03, v.z * l * (1 + 0.45 * k))
      const s = v.y > 0.1 ? 1 - Math.min(0.32, (v.y - 0.1) * 0.55) : 1
      v.x *= s
      v.z *= s
    }, (v) => {
      const a = Math.atan2(v.z, v.x)
      return melange('#c6d63a', '#f0a63c', Math.max(0, Math.cos(a - 0.6)) * 0.75 * (1 - Math.abs(v.y)))
    }),
    details: () => [queue(1, 0.42), feuille('#57ad3c', 0.17, 0.55, { y: 1.12, rz: -1 })],
    chair: (ctx) => coeurDePomme(ctx, '#c0cc36', '#fffdf0', '#f6f4c4'),
    matiere: { grain: 'crepi', echelle: 0.9, force: 0.16, relief: 0.06, mat: 0.38 },
  },
  fraise: {
    rayon: 9.6,
    jus: ['#ff3355', '#ff6f86', '#ff97a5'],
    corps: () => modeler(formeFraise, (v) => melange('#f01e3a', '#ff6a5a', (v.y - 0.75) * 2)),
    details: () => [
      ...autour(GOUTTES, (d) => {
        if (d.y > 0.8) return null
        const [a, p] = [Math.atan2(d.x, d.z), d.clone()]
        formeFraise(p)
        return piece(petite, '#ffe27a', { x: p.x * 1.005, y: p.y, z: p.z * 1.005, ry: a, t: [0.032, 0.058, 0.02] })
      }),
      ...couronne(8, ['#3fa336', '#58bd46'], 0.17, 0.62, 0.84, 1.75), queue(0.86, 0.28, '#58a03c'),
    ],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#e8142f'], [0.93, '#ff4358']])
      degrade(ctx, 0.88, '#ffe9e4', '#ff5468')
      fibres(ctx, 22, 0.3, 0.84, '#ffffff70', 4)
      degrade(ctx, 0.3, '#fff6f2', '#ffc4c2')
    },
    matiere: { grain: 'peau', echelle: 0.8, force: 0.12, relief: 0.05, mat: 0.26 },
  },
  kiwi: {
    rayon: 9.4,
    jus: ['#8fdc3a', '#b9f06a', '#5db81e'],
    corps: () => modeler((v) => v.set(v.x * 0.92, v.y * 1.1, v.z * 0.92), (v) => melange('#8f6a35', '#6e4d24', Math.abs(v.y) ** 6)),
    details: () => [piece(petite, '#4a3216', { y: 1.09, t: [0.13, 0.06, 0.13] })],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#7a5a2a'], [0.95, '#6fbf2a']])
      degrade(ctx, 0.91, '#b4ec58', '#69c223')
      fibres(ctx, 40, 0.3, 0.86, '#dcffa055', 5)
      pepins(ctx, 26, 0.42, 3.6, 7.5, '#1d1a12', 0.09)
      degrade(ctx, 0.27, '#fdffe8', '#dff5a4')
    },
    matiere: { grain: 'poil', echelle: 1, force: 0.42, relief: 0.05, mat: 0.8 },
  },
  banane: {
    rayon: 12.5,
    jus: ['#fff0a8', '#ffe36b', '#fffbe0'],
    corps: () => modeler((v) => {
      // Un boudin à cinq côtés, plus fin aux bouts, plié en arc.
      const cotes = 1 + 0.07 * Math.cos(Math.atan2(v.z, v.y) * 5)
      const bout = Math.min(1, (1.28 - Math.abs(v.x)) / 0.55)
      const fin = (0.35 + 0.65 * Math.sqrt(Math.max(0, bout))) * cotes
      const [y, z] = [v.y * fin, v.z * fin]
      const [R, a] = [1.25, v.x / 1.25]
      v.set(Math.sin(a) * (R - y), R - Math.cos(a) * (R - y) - 0.3, z)
    }, (v) => melange('#ffd91f', v.x > 0 ? '#8a9a2a' : '#5a3d1a', (Math.abs(v.x) - 1.08) * 7), new CapsuleGeometry(0.36, 1.84, 10, 30, 24).rotateZ(Math.PI / 2)),
    details: () => [piece(new CylinderGeometry(0.075, 0.12, 0.34, 10), '#7d8a2c', { x: 1.13, y: 0.4, rz: -0.55 })],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#f2c81a'], [0.93, '#fffbe6']])
      degrade(ctx, 0.88, '#fff3bd', '#fffae0')
      fibres(ctx, 3, 0.02, 0.4, '#e8cf86', 4)
      pepins(ctx, 9, 0.24, 3, 5, '#8a6a35')
    },
    matiere: { grain: 'peau', echelle: 0.6, force: 0.1, relief: 0.03, mat: 0.42 },
    enTravers: true,
  },
  ananas: {
    rayon: 13.5,
    jus: ['#ffd93b', '#fff07a', '#ffb81f'],
    corps: (finesse = 13) => modeler(formeAnanas, (v) => {
      const a = Math.atan2(v.z, v.x)
      const [i, j] = [Math.sin((a * 7 + v.y * 11) / 2), Math.sin((a * 7 - v.y * 11) / 2)]
      const joint = Math.min(Math.abs(i), Math.abs(j))
      return joint < 0.2 ? melange('#7a4d14', '#c97e1c', joint * 5) : melange('#e8a024', '#ffd048', (joint - 0.2) * 1.8)
    }, new IcosahedronGeometry(1, finesse)),
    details: () => [
      ...couronne(9, ['#2f8f45', '#49b04f'], 0.13, 0.75, 0.88, 0.95, 0.14), ...couronne(7, ['#3da24b', '#63c25a'], 0.12, 0.95, 0.92, 0.5, 0.08), ...couronne(4, ['#57b853', '#7fd56a'], 0.1, 1.05, 0.94, 0.16, 0.03),
    ],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#a86a18'], [0.95, '#ffcf3a']])
      degrade(ctx, 0.9, '#fff08a', '#ffd22e')
      fibres(ctx, 34, 0.3, 0.86, '#fffbd0aa', 4)
      fibres(ctx, 34, 0.6, 0.88, '#f0a81c66', 3)
      degrade(ctx, 0.25, '#fff9c8', '#ffec8a')
    },
    matiere: { grain: 'ecaille', echelle: 0.45, force: 0.12, relief: 0.1, mat: 0.55 },
  },
  peche: {
    rayon: 10.2,
    jus: ['#ffb14d', '#ffd08a', '#ff8f5c'],
    corps: () => modeler((v) => {
      const r = Math.hypot(v.x, v.z)
      const sillon = Math.exp(-((v.x / 0.13) ** 2)) * Math.max(0, v.z) * 0.1
      const s = 1 - sillon
      v.set(v.x * s, v.y * 0.95 * s - (v.y > 0 ? 0.28 * Math.exp(-((r / 0.26) ** 2)) : 0), v.z * s)
    }, (v) => melange('#ffb65c', '#f0566a', 0.45 + v.x * 0.5 + (nuances(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 5, 5, 6, 3) - 0.5) * 1.3)),
    details: () => [queue(0.62, 0.32), feuille('#4fae43', 0.16, 0.7, { y: 0.78, rz: -1.1 }), feuille('#3f9a3a', 0.15, 0.6, { y: 0.78, rz: 1 })],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#f0705a'], [0.94, '#ffc054']])
      degrade(ctx, 0.9, '#ff7a4a', '#ffc65e')
      fibres(ctx, 30, 0.36, 0.8, '#fff0b055', 5)
      fibres(ctx, 22, 0.34, 0.46, '#e0383a', 6)
      degrade(ctx, 0.36, '#9a5a30', '#6e3a1c')
      pepins(ctx, 7, 0.18, 4, 7, '#4a2410', 0.06)
    },
    matiere: { grain: 'peau', echelle: 1.6, force: 0.1, relief: 0.03, mat: 0.62 },
  },
  pitaya: {
    rayon: 11.2,
    jus: ['#ff4fa8', '#ffffff', '#ff8cc8'],
    corps: () => modeler((v) => v.set(v.x * 0.86, v.y * 1.02, v.z * 0.86), (v) => melange('#f02e8c', '#ff70b4', v.y * 0.4 + 0.4)),
    details: () => [
      ...autour(17, (d) => {
        if (Math.abs(d.y) > 0.9) return null
        const a = Math.atan2(d.x, d.z)
        const g = feuille('#ff5aa8', 0.17, 0.5, { rx: 0.42 })
        // Le bout des écailles est vert.
        const [p, c] = [g.getAttribute('position'), g.getAttribute('color')]
        const [rose, vert] = [new Color('#ff5aa8'), new Color('#9bdc4a')]
        for (let i = 0; i < p.count; i++) rose.clone().lerp(vert, Math.max(0, Math.min(1, (p.getY(i) - 0.2) * 4))).toArray(c.array, i * 3)
        return g.rotateY(a).translate(d.x * 0.82, d.y * 0.98 - 0.08, d.z * 0.82)
      }),
      ...couronne(6, ['#8fd545', '#6fbf3a'], 0.11, 0.6, 0.92, 0.5, 0.08),
    ],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#e8207c'], [0.92, '#ff7ab8'], [0.86, '#ffffff']])
      ctx.fillStyle = '#26222e'
      for (let i = 0; i < 120; i++) {
        const [r, a] = [Math.sqrt((i + 0.5) / 120) * 0.78 * C, i * 2.39996]
        ctx.beginPath()
        ctx.ellipse(C + Math.cos(a) * r, C + Math.sin(a) * r, 2.6, 3.8, a, 0, 7)
        ctx.fill()
      }
    },
    matiere: { grain: 'peau', echelle: 0.7, force: 0.12, relief: 0.05, mat: 0.34 },
  },
  coco: {
    rayon: 11.4,
    jus: ['#ffffff', '#e6f6ff', '#f4fbff'],
    corps: () => modeler((v) => v.multiplyScalar(0.98 + (nuances(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 6, 6, 12, 2) - 0.5) * 0.06), (v) => {
      const [a, y] = [Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5, v.y * 0.5 + 0.5]
      return melange('#5a3517', '#a8763e', nuances(a, y, 60, 6, 14, 2) * 1.3 - 0.15)
    }),
    details: () => [0, 1, 2].map((i) => piece(petite, '#2c190b', { x: Math.sin(i * 2.09) * 0.2, y: 0.95, z: Math.cos(i * 2.09) * 0.2, t: [0.1, 0.05, 0.1] })),
    chair: (ctx) => {
      anneaux(ctx, [[1, '#5e3819'], [0.91, '#8a5a2c'], [0.87, '#ffffff']])
      degrade(ctx, 0.62, '#a9cfe4', '#dff1fa')
      degrade(ctx, 0.52, '#c8e6f4', '#9cc6de')
      ctx.fillStyle = '#ffffffcc'
      ctx.beginPath()
      ctx.ellipse(C - 26, C - 24, 17, 8, -0.7, 0, 7)
      ctx.fill()
    },
    matiere: { grain: 'poil', echelle: 1.2, force: 0.5, relief: 0.12, mat: 0.9 },
  },
  // --- Les fruits magiques ---
  // La carambole dorée : une pluie de fruits.
  etoile: {
    rayon: 11.5,
    jus: ['#ffe14d', '#fff6b0', '#ffb300'],
    corps: () => piece(silhouette((s) => {
      for (let i = 0; i < 10; i++) {
        const [r, a] = [i % 2 ? 0.52 : 1.12, (i / 10) * Math.PI * 2]
        if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r)
        else s.moveTo(0, r)
      }
    }, 0.8, 0.16).rotateY(-Math.PI / 2), '#ffc61a'),
    chair: (ctx) => {
      anneaux(ctx, [[1, '#ffb400'], [0.9, '#ffe45c']])
      degrade(ctx, 0.8, '#fffbd0', '#ffe45c')
    },
    matiere: { grain: 'peau', echelle: 0.6, force: 0.08, relief: 0.03, mat: 0.2 },
    eclat: '#ffc400',
  },
  // Le fruit gelé : le temps ralentit.
  glace: {
    rayon: 10.8,
    jus: ['#a8ecff', '#ffffff', '#5cc8ff'],
    corps: () => {
      const g = new IcosahedronGeometry(1, 1)
      return piece(g, '#7fd8ff')
    },
    details: () => [
      ...[0, 1, 2].map((i) => piece(capsule(0.05, 0.95), '#ffffff', { z: 0.98, rz: (i * Math.PI) / 3 })),
      ...Array.from({ length: 6 }, (_, i) => piece(capsule(0.04, 0.16), '#ffffff', { x: Math.sin((i * Math.PI) / 3) * 0.4, y: Math.cos((i * Math.PI) / 3) * 0.4, z: 0.98, rz: Math.PI / 2 - (i * Math.PI) / 3 })),
      boule('#ffffff', 0, 0.82, 0, [0.56, 0.24, 0.56]), boule('#ffffff', 0.42, 0.68, 0.2, 0.2), boule('#ffffff', -0.4, 0.7, 0.24, 0.17),
    ],
    chair: (ctx) => {
      anneaux(ctx, [[1, '#8fdcff'], [0.9, '#d8f6ff']])
      degrade(ctx, 0.84, '#ffffff', '#a4e4ff')
      fibres(ctx, 6, 0, 0.7, '#5cc0f5', 7)
    },
    matiere: { grain: 'peau', echelle: 0.6, force: 0.06, relief: 0.02, mat: 0.1 },
    eclat: '#4cc4ff',
  },
  // Le cœur : il rend un cœur.
  coeur: {
    rayon: 10.5,
    jus: ['#ff4d6d', '#ffb3c1', '#ff8fa3'],
    corps: () => formeCoeur(),
    chair: (ctx) => {
      anneaux(ctx, [[1, '#ff2f55'], [0.9, '#ff8fa3']])
      degrade(ctx, 0.8, '#fff0f3', '#ff9db0')
    },
    matiere: { grain: 'peau', echelle: 0.6, force: 0.06, relief: 0.02, mat: 0.2 },
    eclat: '#ff4d7a',
  },
}

export const infosFruit = (s: SorteFruit) => CATALOGUE[s]

const formes = reserve()
const corpsDe = (s: SorteFruit) => formes('corps-' + s, () => CATALOGUE[s].corps())
const detailsDe = (s: SorteFruit) => {
  const d = CATALOGUE[s].details
  return d ? formes('details-' + s, () => souder(d())) : null
}
/** Le fruit entier, en un seul objet. */
export const formeFruit = (s: SorteFruit) =>
  formes(s, () => {
    const d = detailsDe(s)
    return d ? souder([corpsDe(s), d]) : corpsDe(s)
  })

/** Le même, plus finement peint : on le voit de près. */
export const formeGeante = (s: SorteFruit) =>
  formes('geant-' + s, () => {
    const d = detailsDe(s)
    const corps = CATALOGUE[s].corps(26)
    return d ? souder([corps, d]) : corps
  })
/** Une entaille sur le fruit géant : la chair entre deux lèvres claires. Large de 1, couchée, tournée vers nous. */
export const formeEntaille = (s: SorteFruit) =>
  formes('entaille-' + s, () => souder([boule('#fff4d8', 0, 0, 0, [0.52, 0.085, 0.05]), boule(CATALOGUE[s].jus[0], 0, 0, 0.012, [0.46, 0.05, 0.05])]))

const peaux = new Map<SorteFruit, MeshStandardMaterial>()
export function peauFruit(s: SorteFruit): MeshStandardMaterial {
  let m = peaux.get(s)
  if (!m) {
    const { grain, ...o } = CATALOGUE[s].matiere
    m = matiereGrain(grain, o)
    const { eclat } = CATALOGUE[s]
    if (eclat) {
      m.emissive.set(eclat)
      m.emissiveIntensity = 0.32
    }
    peaux.set(s, m)
  }
  return m
}

const chairs = new Map<SorteFruit, MeshLambertMaterial>()
/** La matière de la tranche : presque la même clarté partout, pour que la chair se voie bien sous tous les angles. */
export function chairFruit(s: SorteFruit): MeshLambertMaterial {
  let m = chairs.get(s)
  if (!m) {
    const image: CanvasTexture = imagePeinte(256, 256, CATALOGUE[s].chair)
    m = new MeshLambertMaterial({ map: image, color: '#5c5c5c', emissive: '#ffffff', emissiveMap: image, emissiveIntensity: 0.78 })
    chairs.set(s, m)
  }
  return m
}

/** La bombe à ne pas toucher : ronde et noire, avec une croix rouge et une mèche. */
export const formeBombe = () =>
  formes('bombe', () => souder([
    boule('#3a3560', 0, 0, 0, 0.94), piece(new CylinderGeometry(0.28, 0.32, 0.24, 24), '#6a6490', { y: 0.95 }), piece(new TorusGeometry(0.29, 0.05, 8, 24), '#7a7499', { y: 1.06, rx: Math.PI / 2 }),
    ...Array.from({ length: 9 }, (_, i) => boule('#d8b37a', Math.sin(i * 0.22) * 0.16 * i * 0.32, 1.06 + i * 0.062, 0, 0.07)),
    // La croix, posée sur le devant.
    ...[-1, 1].map((s) => piece(boule('#ffffff', 0, 0, 0, 1), '#ff2d3f', { z: 0.84, rz: s * 0.785, t: [0.52, 0.12, 0.17] }, 1.35)),
  ]))
/** Le bout de la mèche, là où sont les étincelles. */
export const BOUT_MECHE = { x: 0.45, y: 1.6 }

/** Une petite souche, sur laquelle se tient l'animal de l'enfant. */
export const formeSouche = () =>
  formes('souche', () => souder([
    piece(new CylinderGeometry(0.86, 1.08, 1.1, 28), '#8a5a34', { y: -0.55 }), piece(new CylinderGeometry(0.9, 0.88, 0.1, 28), '#6f4526', { y: -0.04 }),
    ...[0.84, 0.62, 0.4, 0.18].map((r, i) => piece(new CylinderGeometry(r, r, 0.03, 28), i % 2 ? '#d9a766' : '#efc88a', { y: 0.015 + i * 0.006 })),
    ...[0.4, 2.1, 3.7, 5.2].map((a) => piece(cone(0.34, 0.95), '#7a4c2a', { x: Math.sin(a) * 0.95, y: -0.75, z: Math.cos(a) * 0.95, rx: -Math.cos(a) * 0.35, rz: Math.sin(a) * 0.35 })),
  ]))

// --- Le couteau ---

export interface Moitie {
  peau: BufferGeometry
  chair: BufferGeometry | null
  /** Le milieu de la moitié (la forme est recentrée dessus, pour tourner joliment). */
  centre: Vector3
}

/**
 * Coupe un fruit le long du plan (n, d) : les points où n·p > d vont dans la première moitié.
 * `n` est donné dans le repère du fruit, de longueur 1.
 */
export function trancher(s: SorteFruit, n: Vector3, d: number): [Moitie, Moitie] {
  const morceaux = [corpsDe(s), detailsDe(s)].filter((g) => g !== null)
  // Des tableaux assez grands dès le départ : la coupe se fait en un instant, même sur un appareil ancien.
  const place = morceaux.reduce((t, g) => t + g.getAttribute('position').count, 0) * 6
  const cotes = [0, 1].map(() => ({ nb: 0, p: new Float32Array(place), n: new Float32Array(place), c: new Float32Array(place) }))
  const bord: number[] = []
  for (const [rang, g] of morceaux.entries()) {
    const plein = rang === 0
    const P = g.getAttribute('position').array
    const N = g.getAttribute('normal').array
    const K = g.getAttribute('color').array
    const h = [0, 0, 0]
    for (let t = 0; t < P.length; t += 9) {
      for (let k = 0; k < 3; k++) h[k] = P[t + k * 3] * n.x + P[t + k * 3 + 1] * n.y + P[t + k * 3 + 2] * n.z - d
      const dessus = +(h[0] > 0) + +(h[1] > 0) + +(h[2] > 0)
      if (dessus === 3 || dessus === 0) {
        const c = cotes[dessus ? 0 : 1]
        for (let i = t; i < t + 9; i++) {
          c.p[c.nb] = P[i]
          c.n[c.nb] = N[i]
          c.c[c.nb++] = K[i]
        }
        continue
      }
      // Le triangle est traversé : un coin d'un côté (a), deux de l'autre (b et c).
      const seul = dessus === 1
      const a = h.findIndex((v) => v > 0 === seul)
      const [ia, ib, ic] = [t + a * 3, t + ((a + 1) % 3) * 3, t + ((a + 2) % 3) * 3]
      const [kb, kc] = [h[a] / (h[a] - h[(a + 1) % 3]), h[a] / (h[a] - h[(a + 2) % 3])]
      const mettre = (c: (typeof cotes)[0], i: number, j: number, k: number) => {
        for (let x = 0; x < 3; x++) {
          c.p[c.nb] = P[i + x] + (P[j + x] - P[i + x]) * k
          c.n[c.nb] = N[i + x] + (N[j + x] - N[i + x]) * k
          c.c[c.nb++] = K[i + x] + (K[j + x] - K[i + x]) * k
        }
      }
      const [un, deux] = seul ? cotes : [cotes[1], cotes[0]]
      mettre(un, ia, ia, 0)
      mettre(un, ia, ib, kb)
      if (plein) bord.push(un.p[un.nb - 3], un.p[un.nb - 2], un.p[un.nb - 1])
      mettre(un, ia, ic, kc)
      if (plein) bord.push(un.p[un.nb - 3], un.p[un.nb - 2], un.p[un.nb - 1])
      mettre(deux, ia, ib, kb)
      mettre(deux, ib, ib, 0)
      mettre(deux, ic, ic, 0)
      mettre(deux, ia, ib, kb)
      mettre(deux, ic, ic, 0)
      mettre(deux, ia, ic, kc)
    }
  }
  return [0, 1].map((i) => {
    const c = cotes[i]
    const centre = new Vector3()
    for (let k = 0; k < c.nb; k += 3) {
      centre.x += c.p[k]
      centre.y += c.p[k + 1]
      centre.z += c.p[k + 2]
    }
    centre.multiplyScalar(3 / Math.max(3, c.nb))
    const peau = new BufferGeometry()
    for (const [nom, valeurs] of [['position', c.p], ['normal', c.n], ['color', c.c]] as const) peau.setAttribute(nom, new BufferAttribute(valeurs.slice(0, c.nb), 3))
    peau.translate(-centre.x, -centre.y, -centre.z)
    const chair = fermer(bord, n, i === 0 ? -1 : 1)
    chair?.translate(-centre.x, -centre.y, -centre.z)
    return { peau, chair, centre }
  }) as [Moitie, Moitie]
}

/** Le disque de chair qui ferme une moitié : les points du bord, rangés en rond autour de leur milieu. */
function fermer(bord: number[], n: Vector3, sens: 1 | -1): BufferGeometry | null {
  const nb = bord.length / 3
  if (nb < 6) return null
  const normale = n.clone().multiplyScalar(sens)
  const e1 = new Vector3(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(normale).normalize()
  const e2 = normale.clone().cross(e1)
  const m = new Vector3()
  const points = Array.from({ length: nb }, (_, i) => new Vector3(bord[i * 3], bord[i * 3 + 1], bord[i * 3 + 2]))
  // Le milieu de la boîte qui les contient : plus juste que la moyenne quand les points sont mal répartis.
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const p of points) {
    const [x, y] = [p.dot(e1), p.dot(e2)]
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  m.copy(e1).multiplyScalar((x0 + x1) / 2).addScaledVector(e2, (y0 + y1) / 2).addScaledVector(normale, points[0].dot(normale))
  const ronde = points
    .map((p) => {
      const v = p.clone().sub(m)
      return { p, a: Math.atan2(v.dot(e2), v.dot(e1)) }
    })
    .sort((a, b) => a.a - b.a)
  const pos = new Float32Array(nb * 9)
  const nor = new Float32Array(nb * 9)
  const uv = new Float32Array(nb * 6)
  ronde.forEach(({ p, a }, i) => {
    const q = ronde[(i + 1) % nb]
    m.toArray(pos, i * 9)
    p.toArray(pos, i * 9 + 3)
    q.p.toArray(pos, i * 9 + 6)
    for (let k = 0; k < 3; k++) normale.toArray(nor, i * 9 + k * 3)
    uv.set([0.5, 0.5, 0.5 + Math.cos(a) * 0.495, 0.5 + Math.sin(a) * 0.495, 0.5 + Math.cos(q.a) * 0.495, 0.5 + Math.sin(q.a) * 0.495], i * 6)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
}
