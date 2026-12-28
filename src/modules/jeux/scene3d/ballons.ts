import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type CanvasTexture,
  type Texture,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { objetDecor } from '../course3d/decors'
import { auHasard, courbure, hasard, imagePeinte, matiereDecor, piece, souder } from '../course3d/outils'
import { cylindre, fabriquerAnimal, type Animal3D } from './animaux'
import { Monde3D, Particules, bille, boule, formeFlamme, imageEclat, imageHalo, ouater, reserve, scintiller } from './base'
import { STYLE } from '../../../rendu/finition'
import { imageCalculee, imageSol, matiereGrain, nuances, ombreContact } from './textures'
import { Papillons } from './vie'

/*
 * Le monde 3D du jeu des ballons. Ballons.tsx garde les règles et donne l'état à chaque image ; ici on montre.
 * Repère : l'écran fait 20 unités de haut (y de -10 à 10) en z = 0, quelle que soit sa taille. Les ballons et la
 * montgolfière de l'enfant montent avec la caméra (`altitude`, 1 par question) ; le décor, lui, ne bouge pas :
 * la prairie, les îles volantes, la mer de nuages, le coucher du soleil, puis la nuit et la lune.
 */

export const DEMI_HAUTEUR = 10
/** Unités montées pour une question. */
const MONTEE = 14
const ANGLE = 35
const RECUL = DEMI_HAUTEUR / Math.tan((ANGLE * Math.PI) / 360)
/** L'altitude à laquelle la partie se termine, devant la lune. */
export const ALTITUDE_LUNE = 13

export type FormeBallon = 'ballon' | 'coeur' | 'etoile'
export interface BallonVu {
  id: number
  forme: FormeBallon
  couleur: string
  /** Le nombre écrit dessus, ou rien. */
  n: number | null
  points: boolean
  x: number
  y: number
  z: number
  vx: number
  vy: number
  r: number
  phase: number
  etat: 'vole' | 'gonfle' | 'degonfle' | 'part'
  /** Secondes depuis le début de cet état. */
  depuis: number
  /** Secondes pendant lesquelles il fait encore « non ». */
  non: number
  tour: number
}

export interface EtatBallons {
  dt: number
  temps: number
  altitude: number
  /** Altitudes par seconde. */
  montee: number
  ballons: BallonVu[]
  /** Secondes de joie restantes pour l'animal, après une bonne réponse. */
  joie: number
  /** Bonnes réponses d'affilée. */
  serie: number
  /** Place de la montgolfière (pieds de la nacelle) et sa taille. */
  heros: { x: number; y: number; t: number }
}

export const COULEURS_BALLON = ['#f0324f', '#1f86f0', '#f59a00', '#12a86b', '#8350ec', '#f0508f']
const FETE = ['#ff5c7a', '#ffd23f', '#4db4ff', '#63d98c', '#a77bff', '#ffffff']
const forme = reserve()

// --- Le ballon ---

/** Une boule déformée point par point, bien lisse partout. */
function pate(changer: (v: Vector3) => void): BufferGeometry {
  const brut = new IcosahedronGeometry(1, 14)
  brut.deleteAttribute('uv')
  brut.deleteAttribute('normal')
  const g = mergeVertices(brut)
  const p = g.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    changer(v.fromBufferAttribute(p, i))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
const FORMES: Record<FormeBallon, () => BufferGeometry> = {
  ballon: () =>
    pate((v) => {
      if (v.y < 0) {
        const pince = 1 - 0.24 * v.y ** 4
        v.set(v.x * pince, v.y * 1.22, v.z * pince)
      } else v.y *= 1.06
    }),
  coeur: () =>
    pate((v) => {
      const a = Math.abs(v.x)
      v.set(v.x * 1.12, v.y * 0.92 + 0.62 * Math.sqrt(a * a + 0.004) - 0.3, v.z * (0.62 - 0.18 * Math.max(0, -v.y)))
    }),
  etoile: () =>
    pate((v) => {
      const plat = Math.hypot(v.x, v.y)
      const k = 0.98 + 0.27 * Math.cos(5 * (Math.atan2(v.y, v.x) - Math.PI / 2)) * plat
      v.set(v.x * k * 1.05, v.y * k * 1.05, v.z * 0.5)
    }),
}
/** Où commence le nœud, sous chaque forme. */
const BAS: Record<FormeBallon, number> = { ballon: -1.2, coeur: -1.2, etoile: -0.85 }
const noeud = () => souder([piece(new ConeGeometry(0.13, 0.2, 14), '#ffffff', { y: -0.03 }), piece(new TorusGeometry(0.09, 0.035, 8, 16), '#ffffff', { y: -0.13, rx: Math.PI / 2 })])
/** La ficelle, qui ondule (calculé par la carte graphique). */
const ficelle = () => new PlaneGeometry(0.045, 2.4, 1, 18).translate(0, -1.2, 0)

const DES: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1.15, -1.15], [0, 0], [1.15, 1.15]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1.15, -1.15], [1.15, -1.15], [0, 0], [-1.15, 1.15], [1.15, 1.15]],
}
const etiquettes = new Map<string, CanvasTexture>()
/** Le nombre ou les points : en rouge ce qui sera blanc, en vert le contour foncé. */
function etiquette(n: number | null, points: boolean): CanvasTexture {
  const cle = n + (points ? 'p' : '')
  let t = etiquettes.get(cle)
  if (t) return t
  t = imagePeinte(512, 512, (ctx) => {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, 512, 512)
    if (n === null) return
    ctx.lineJoin = 'round'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 ' + (n > 9 ? 250 : 310) + 'px ui-rounded, system-ui'
    const tracer = (contour: boolean) => {
      ctx.fillStyle = contour ? '#00ff00' : '#ff0000'
      ctx.strokeStyle = '#00ff00'
      if (points) {
        for (const [x, y] of DES[n]) {
          ctx.beginPath()
          ctx.arc(256 + x * 82, 252 + y * 82, contour ? 52 : 42, 0, 7)
          ctx.fill()
        }
      } else if (contour) {
        ctx.lineWidth = 34
        ctx.strokeText(String(n), 256, 268)
      } else ctx.fillText(String(n), 256, 268)
    }
    tracer(true)
    tracer(false)
  })
  t.colorSpace = ''
  etiquettes.set(cle, t)
  return t
}

/** Du caoutchouc bien gonflé : brillant, plus foncé sur les bords, et la lumière passe un peu au travers. Le nombre est projeté de face. */
function matiereBallon(couleur: string, image: Texture): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: couleur, roughness: 0.17, metalness: 0, envMapIntensity: 1.5 })
  m.onBeforeCompile = (s) => {
    s.uniforms.etiquette = { value: image }
    s.vertexShader = 'varying vec3 vBallon;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBallon = position;')
    s.fragmentShader =
      'uniform sampler2D etiquette;\nvarying vec3 vBallon;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 pure = diffuseColor.rgb;
          vec2 marque = vBallon.z > 0.0 ? texture2D(etiquette, vBallon.xy * 0.5 + 0.5).rg : vec2(0.0);
          diffuseColor.rgb = mix(mix(pure, pure * 0.32, marque.g * 0.85), vec3(1.0), marque.r);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float face = abs(dot(normal, normalize(vViewPosition)));
          vec3 traverse = pure * (0.16 + 0.42 * smoothstep(0.35, -1.1, vBallon.y)) * smoothstep(0.05, 0.75, face);
          outgoingLight += traverse * (1.0 - marque.g * 0.85) * (1.0 - marque.r);
          outgoingLight = mix(outgoingLight, outgoingLight * (pure + 0.2), pow(1.0 - face, 2.0) * 0.55);
          outgoingLight = mix(outgoingLight, max(outgoingLight, vec3(0.96)), marque.r);
          #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'ballon'
  return m
}

// --- Ce qui s'envole quand un ballon éclate : des lambeaux de caoutchouc et des confettis ---

interface Envol {
  p: Vector3
  v: Vector3
  tour: Vector3
  angle: Vector3
  taille: number
  duree: number
  age: number
}
class Envols {
  readonly mesh: InstancedMesh<BufferGeometry, MeshLambertMaterial>
  private liste: (Envol | null)[]
  private matrice = new Matrix4()
  private q = new Quaternion()
  private e = new Euler()
  private s = new Vector3()
  private c = new Color()
  private poids: number
  private air: number

  constructor(geometrie: BufferGeometry, nombre: number, poids: number, air: number) {
    this.poids = poids
    this.air = air
    this.liste = Array.from({ length: nombre }, () => null)
    this.mesh = new InstancedMesh(geometrie, new MeshLambertMaterial({ side: DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.06 }), nombre)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.matrice.makeScale(0, 0, 0)
    for (let i = 0; i < nombre; i++) {
      this.mesh.setMatrixAt(i, this.matrice)
      this.mesh.setColorAt(i, this.c)
    }
  }

  lancer(x: number, y: number, z: number, force: number, taille: number, duree: number, couleur: string) {
    const i = this.liste.indexOf(null)
    if (i < 0) return
    const v = new Vector3(hasard(-1, 1), hasard(-1, 1), hasard(-0.5, 1)).normalize()
    const p = new Vector3(x, y, z).addScaledVector(v, force * 0.05)
    this.liste[i] = { p, v: v.multiplyScalar(force * hasard(0.5, 1.15)), tour: new Vector3(hasard(-12, 12), hasard(-12, 12), hasard(-12, 12)), angle: new Vector3(hasard(0, 6), hasard(0, 6), hasard(0, 6)), taille, duree, age: 0 }
    this.mesh.setColorAt(i, this.c.set(couleur))
    this.mesh.instanceColor!.needsUpdate = true
  }

  animer(dt: number) {
    const frein = Math.exp(-dt * this.air)
    this.liste.forEach((o, i) => {
      if (!o) return
      o.age += dt
      const k = o.age / o.duree
      if (k >= 1) {
        this.liste[i] = null
        this.mesh.setMatrixAt(i, this.matrice.makeScale(0, 0, 0))
        return
      }
      o.v.multiplyScalar(frein)
      o.v.y -= this.poids * dt
      o.p.addScaledVector(o.v, dt)
      o.angle.addScaledVector(o.tour, dt)
      this.q.setFromEuler(this.e.set(o.angle.x, o.angle.y, o.angle.z))
      this.mesh.setMatrixAt(i, this.matrice.compose(o.p, this.q, this.s.setScalar(o.taille * Math.min(1, (1 - k) * 4))))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

// --- La montgolfière de l'enfant : pieds de la nacelle en y = 0, environ 10 unités de haut ---

function toile(couleur: string): BufferGeometry {
  const profil: Vector2[] = []
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 0.9
    const bas = Math.max(0, -Math.cos(a))
    profil.push(new Vector2(Math.sin(a) * 3.1 * (1 - bas * 0.12), 7 + Math.cos(a) * (3.1 + bas * 0.35)))
  }
  const g = new LatheGeometry(profil.reverse(), 96)
  g.rotateY(Math.PI)
  const p = g.getAttribute('position')
  // Des fuseaux bombés, cousus ensemble.
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const k = 0.955 + 0.06 * Math.sqrt(Math.abs(Math.sin(a * 8)))
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
  }
  g.computeVertexNormals()
  return piece(g, couleur, {}, 1, ['#fff7ea', 16])
}

function nacelle(couleur: string): BufferGeometry {
  const p = [piece(new LatheGeometry([new Vector2(0, 0), new Vector2(0.92, 0), new Vector2(1.02, 0.1), new Vector2(1.16, 1.2), new Vector2(1.06, 1.2), new Vector2(0.92, 0.14), new Vector2(0, 0.14)], 32), '#c98d4d')]
  for (const [r, y] of [[1.14, 1.22], [1.09, 0.72], [1.02, 0.12]]) p.push(piece(new TorusGeometry(r, y > 1 ? 0.12 : 0.07, 10, 36), y > 1 ? '#8a5227' : '#a36a35', { y, rx: Math.PI / 2 }))
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    p.push(piece(cylindre(0.045, 0.045, 1.1, 6), i % 2 ? '#dba765' : '#b07a3f', { x: Math.sin(a) * 1.1, y: 0.65, z: Math.cos(a) * 1.1, rx: Math.cos(a) * 0.12, rz: -Math.sin(a) * 0.12 }))
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    p.push(piece(cylindre(0.035, 0.035, 2.9, 6), '#7a5230', { x: x * 0.82, y: 2.6, z: z * 0.82, rx: 0, rz: 0 }))
    p.push(boule('#f1dcb4', x * 0.98, 0.62, z * 0.72, [0.2, 0.3, 0.2]), boule('#8a5227', x * 0.98, 0.92, z * 0.72, 0.07))
  }
  // Une guirlande de fanions tout autour.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    p.push(piece(new ConeGeometry(0.15, 0.34, 3), [couleur, '#ffd23f', '#ffffff'][i % 3], { x: Math.sin(a) * 1.2, y: 0.98, z: Math.cos(a) * 1.2, rx: Math.PI, ry: a, t: [1, 1, 0.35] }))
  }
  // Le brûleur.
  p.push(piece(new TorusGeometry(0.5, 0.05, 8, 24), '#7d879c', { y: 3.45, rx: Math.PI / 2 }), piece(cylindre(0.2, 0.3, 0.4, 16), '#9aa5ba', { y: 3.5 }))
  for (const r of [0, Math.PI / 2]) p.push(piece(cylindre(0.03, 0.03, 2.3, 6), '#7d879c', { y: 3.45, rz: Math.PI / 2, ry: r + Math.PI / 4 }))
  return souder(p)
}

// --- Le décor ---

function rocheVolante(): BufferGeometry {
  const g = mergeVertices(new IcosahedronGeometry(1, 12).deleteAttribute('uv').deleteAttribute('normal'))
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const f = 1 + 0.13 * Math.sin(x * 6 + z * 3) * Math.cos(z * 5 - y * 4) + 0.06 * Math.sin(y * 13 + x * 9)
    const k = y < 0 ? 1 + y * 0.35 : 1
    p.setXYZ(i, x * f * k * 5, y > 0 ? y * 0.7 : y * 5.4 * f, z * f * k * 4)
  }
  g.computeVertexNormals()
  return piece(g, '#a08a78')
}
const herbeVolante = () => souder([boule('#7ccb4a', 0, 0.35, 0, [5.1, 0.75, 4.1]), ...Array.from({ length: 18 }, (_, i) => boule(i % 2 ? '#6fbd40' : '#8bd957', Math.sin(i * 0.35) * 4.75, 0.12, Math.cos(i * 0.35) * 3.75, [0.75, 0.55, 0.6]))])
const NUAGES = [
  () => souder([[0, 0, 0, 2], [2, -0.2, 0.3, 1.5], [-2, -0.3, 0.2, 1.6], [0.9, 0.9, -0.2, 1.4], [-0.9, 0.8, 0, 1.3], [3.3, -0.6, 0, 0.9], [-3.3, -0.7, 0, 1]].map(([x, y, z, t]) => boule('#ffffff', x, y, z, [t, t * 0.8, t * 0.85]))),
  () => souder([[0, 0, 0, 1.7], [1.7, 0.2, 0.2, 1.8], [-1.6, -0.3, 0.3, 1.2], [3.4, -0.3, 0, 1.3], [0.4, 1, -0.3, 1.1], [2.2, 1.2, -0.1, 1], [4.6, -0.7, 0, 0.7]].map(([x, y, z, t]) => boule('#ffffff', x - 1, y, z, [t, t * 0.8, t * 0.85]))),
]
const petiteMontgolfiere = (c1: string, c2: string) =>
  souder([piece(new SphereGeometry(2.4, 24, 18), c1, { y: 5.4, t: [1, 1.1, 1] }, 1, [c2, 10]), piece(new ConeGeometry(1.7, 2.4, 24), c1, { y: 2.75, rx: Math.PI }, 1, [c2, 10]), piece(cylindre(0.55, 0.45, 0.7, 14), '#a8692f', { y: 0.4 })])
/** Un arc-en-ciel plat, dont les bords se fondent dans le ciel. */
const imageArc = () =>
  imagePeinte(512, 256, (ctx) => {
    ;['#ff5a6e', '#ff9f3d', '#ffe14d', '#5cd97a', '#4db4ff', '#a77bff'].forEach((c, i) => {
      ctx.strokeStyle = c
      ctx.lineWidth = 9
      ctx.beginPath()
      ctx.arc(256, 256, 240 - i * 8, Math.PI, 0)
      ctx.stroke()
    })
    ctx.globalCompositeOperation = 'destination-in'
    const g = ctx.createLinearGradient(0, 60, 0, 256)
    g.addColorStop(0, '#000000')
    g.addColorStop(1, '#00000000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 256)
  })
const imageCascade = () => {
  const t = imageCalculee(64, 256, (u, v) => [235, 248, 255, Math.min(1, Math.min(u, 1 - u) * 5) * (120 + nuances(u, v, 9, 3, 7, 3) * 150)])
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

// --- Le ciel, de la prairie à la nuit ---

interface Heure {
  a: number
  haut: string
  bas: string
  nuages: string
  soleil: string
  force: number
  nuit: number
}
const HEURES: Heure[] = [
  { a: 0, haut: '#2f97ec', bas: '#d9f4ff', nuages: '#ffffff', soleil: '#fff3d6', force: 2.7, nuit: 0 },
  { a: 3.5, haut: '#3c86e6', bas: '#dff0ff', nuages: '#ffffff', soleil: '#fff0cc', force: 2.7, nuit: 0 },
  { a: 6, haut: '#5a6fdc', bas: '#ffd2a1', nuages: '#ffe3cb', soleil: '#ffd9a0', force: 2.6, nuit: 0.02 },
  { a: 8, haut: '#4a3fa8', bas: '#ff8f86', nuages: '#f0a6bd', soleil: '#ffc09a', force: 2.4, nuit: 0.3 },
  { a: 10, haut: '#1d1c66', bas: '#8a4fb0', nuages: '#8d7fd0', soleil: '#dcd2ff', force: 2.2, nuit: 0.85 },
  { a: 12, haut: '#0b0d3c', bas: '#33307f', nuages: '#6a6fc4', soleil: '#dfe4ff', force: 2.2, nuit: 1 },
]
const COULEURS_HEURE = HEURES.map((h) => ({ haut: new Color(h.haut), bas: new Color(h.bas), nuages: new Color(h.nuages), soleil: new Color(h.soleil) }))

interface VueBallon {
  groupe: Group
  corps: Group
  peau: Mesh<BufferGeometry, MeshStandardMaterial>
  corde: Mesh
}
interface Flash {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>
  anneau: Mesh<RingGeometry, MeshBasicMaterial>
  age: number
  taille: number
}

export class SceneBallons extends Monde3D {
  private monte = new Group() // tout ce qui monte avec la caméra
  private heros: Animal3D
  private nacelle = new Group()
  private animal = new Group()
  private tissu: MeshStandardMaterial
  private flammes: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private lueur: Mesh<PlaneGeometry, MeshBasicMaterial>
  private ciel: ShaderMaterial
  private brume = new Fog('#ffffff', 75, 270)
  private soleil = new DirectionalLight('#ffffff', 2.6)
  private ambiance = new HemisphereLight('#ffffff', '#b9c4e8', 0.75)
  private astre: Mesh<PlaneGeometry, MeshBasicMaterial>
  private etoiles: Points<BufferGeometry, PointsMaterial>
  /** Les plus belles, avec leurs quatre branches. */
  private brillantes: Points<BufferGeometry, PointsMaterial>
  private matiereNuage = ouater(new MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.32 }))
  private nuages: { m: Mesh; v: number }[] = []
  private iles: { g: Group; y: number; phase: number }[] = []
  private oiseaux: { g: Group; ailes: Mesh[]; y: number; v: number; phase: number }[] = []
  private voisines: { m: Mesh; y: number; v: number }[] = []
  private cascade = imageCascade()
  private terres: MeshLambertMaterial[] = []
  private fleurs: InstancedMesh[] = []
  private papillons = new Papillons(8, { x: [-22, 22], y: [-7, 4], z: [-14, -4] }, 0.55, ['#ffb52e', '#ff7fb6', '#7cc7ff', '#c59bff'])
  private lune = new Group()
  private planete = new Group()
  private vues = new Map<BallonVu, VueBallon>()
  private matieres = new Map<string, MeshStandardMaterial>()
  private vent = { value: 0 }
  private ouSoleil = new Vector3()
  private matiereFicelle: MeshBasicMaterial
  private lambeaux = new Envols(new SphereGeometry(1, 5, 4, 0, 0.9, 1.1, 0.8).translate(-0.4, 0, -0.85), 150, 22, 1.6)
  private confettis = new Envols(new PlaneGeometry(1, 1.5), 260, 5.5, 2.6)
  private etincelles = new Particules(170, true, 1)
  private bouffees = new Particules(70, false, 0.8)
  private flashs: Flash[] = []
  private secousse = 0
  private tete = 0 // l'animal dit « non »
  private feu = 0
  private y = 0 // hauteur de la caméra dans le monde
  private reste = 0
  private etoileFilante = 4

  constructor(avatar: string, couleur: string) {
    super(ANGLE, 0.55, true)
    if (this.finition) this.finition.style = { ...STYLE, creux: 0.55, rayonCreux: 1.1, halo: 0.24, rayons: 0.3, flou: 0.5, contraste: 0.14 }
    // Ces deux réglages servent aux virages de la course de voitures : ici le monde est droit.
    courbure.uBas.value = 0
    courbure.uCote.value = 0
    const { scene } = this
    scene.fog = this.brume
    this.soleil.position.set(-12, 22, 26)
    this.soleil.castShadow = true
    this.soleil.shadow.mapSize.set(1024, 1024)
    Object.assign(this.soleil.shadow.camera, { left: -24, right: 24, top: 14, bottom: -14, near: 5, far: 70 })
    this.soleil.shadow.bias = -0.0015
    this.soleil.shadow.normalBias = 0.06
    const contre = new DirectionalLight('#b9d4ff', 0.8)
    contre.position.set(16, -6, -12)
    this.monte.add(this.soleil, this.soleil.target, contre, contre.target)
    scene.add(this.monte, this.ambiance)

    this.ciel = new ShaderMaterial({
      uniforms: { t: { value: 0 }, forme: { value: 1 }, haut: { value: new Color() }, bas: { value: new Color() }, nuit: { value: 0 }, vite: { value: 0 }, y: { value: 0 } },
      vertexShader: 'varying vec2 vP;\nvoid main() { vP = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform float t; uniform float forme; uniform float nuit; uniform float vite; uniform float y; uniform vec3 haut; uniform vec3 bas; varying vec2 vP;
        float alea(float x) { return fract(sin(x * 127.1) * 43758.5); }
        float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x), mix(grain(i + vec2(0.0, 1.0)), grain(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          vec3 c = mix(bas, haut, smoothstep(0.02, 1.0, vP.y));
          // De longs voiles de nuages, très loin.
          vec2 n = vec2(vP.x * forme * 2.4 + t * 0.012, vP.y * 5.0 + y * 0.03);
          float voile = bruit(n + bruit(n * 0.7) * 2.0) * 0.6 + bruit(n * vec2(2.3, 3.1)) * 0.28 + bruit(n * vec2(5.1, 6.9)) * 0.12;
          c = mix(c, mix(vec3(1.0), bas, 0.35), smoothstep(0.5, 0.88, voile) * 0.38 * (1.0 - nuit) * smoothstep(0.35, 0.6, vP.y));
          // Les aurores boréales.
          float x = vP.x * forme;
          for (int i = 0; i < 2; i++) {
            float k = float(i);
            float h = 0.62 + k * 0.14 + 0.07 * sin(x * (2.6 + k) + t * 0.25 + k * 2.0) + 0.03 * sin(x * 7.0 - t * 0.4);
            float d = vP.y - h;
            float v = smoothstep(-0.012, 0.03, d) * exp(-max(d, 0.0) * 7.5) * (0.7 + 0.3 * sin(x * 34.0 + sin(x * 9.0 + t) * 2.0));
            c += mix(vec3(0.1, 0.95, 0.62), vec3(0.62, 0.3, 1.0), clamp(d * 5.0 + k * 0.35, 0.0, 1.0)) * v * 0.42 * smoothstep(0.6, 1.0, nuit);
          }
          // Des traits de vitesse quand on monte.
          float col = floor(x * 46.0);
          float trait = step(0.86, alea(col)) * smoothstep(0.5, 0.0, abs(fract(x * 46.0) - 0.5) * 1.4);
          float fil = fract(vP.y * 0.55 + alea(col + 3.0) + y * (0.05 + 0.05 * alea(col + 9.0)));
          c += trait * smoothstep(0.75, 1.0, fil) * vite * 0.45;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      depthWrite: false,
      depthTest: false,
    })
    const toileCiel = new Mesh(new PlaneGeometry(2, 2), this.ciel)
    toileCiel.frustumCulled = false
    toileCiel.renderOrder = -20
    scene.add(toileCiel)

    const halo = imageHalo()
    this.astre = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false }))
    this.astre.renderOrder = -12
    scene.add(this.astre)
    this.etoiles = this.fabriquerEtoiles(halo, 420, 4.4)
    this.brillantes = this.fabriquerEtoiles(imageEclat(), 46, 13)
    this.monte.add(this.etoiles, this.brillantes)

    // La ficelle ondule : plus on descend, plus elle bouge.
    this.matiereFicelle = new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide, fog: false })
    this.matiereFicelle.onBeforeCompile = (s) => {
      s.uniforms.vent = this.vent
      s.vertexShader = 'uniform float vent;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bas = -position.y;\ntransformed.x += sin(vent * 2.6 + bas * 2.4 + modelMatrix[3].x) * 0.16 * bas * 0.6;')
    }

    // --- La montgolfière ---
    this.tissu = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide, emissive: '#ff8a2a', emissiveIntensity: 0 })
    const bois = matiereGrain('bois', { echelle: 0.8, force: 0.3, relief: 0.05, mat: 0.75 })
    const enveloppe = new Mesh(toile(couleur), this.tissu)
    const panier = new Mesh(nacelle(couleur), bois)
    for (const m of [enveloppe, panier]) m.castShadow = m.receiveShadow = true
    this.heros = fabriquerAnimal(avatar)
    this.heros.groupe.scale.setScalar(0.92)
    this.animal.add(this.heros.groupe)
    this.animal.position.set(0, 0.42, 0.12)
    const cone = formeFlamme(0.34, 1)
    for (const [c, l] of [['#ff6a1f', 1], ['#ffb02e', 0.7], ['#fff6c4', 0.4]] as const) {
      const m = new Mesh(cone, new MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
      m.position.y = 3.68
      m.scale.x = m.scale.z = l
      this.flammes.push(m)
      this.nacelle.add(m)
    }
    this.lueur = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: halo, color: '#ff9a3a', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
    this.lueur.position.set(0, 4, 1)
    this.nacelle.add(enveloppe, panier, this.animal, this.lueur)
    this.monte.add(this.nacelle)

    this.poserPrairie()
    this.poserCiel()
    this.poserNuit(halo)

    for (const m of [this.lambeaux.mesh, this.confettis.mesh, this.etincelles.mesh, this.bouffees.mesh]) scene.add(m)
    this.etincelles.mesh.renderOrder = 6
    for (let i = 0; i < 9; i++) {
      const lumiere = { transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending }
      const mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: halo, ...lumiere }))
      const anneau = new Mesh(new RingGeometry(0.93, 1, 56), new MeshBasicMaterial({ ...lumiere }))
      mesh.visible = anneau.visible = false
      mesh.renderOrder = anneau.renderOrder = 7
      scene.add(mesh, anneau)
      this.flashs.push({ mesh, anneau, age: 9, taille: 1 })
    }
    this.camera.position.set(0, 0, RECUL)
  }

  // --- Construction du décor ---

  private fabriquerEtoiles(halo: Texture, n: number, taille: number) {
    const [p, c] = [new Float32Array(n * 3), new Float32Array(n * 3)]
    const couleur = new Color()
    for (let i = 0; i < n; i++) {
      p.set([hasard(-190, 190), hasard(-85, 85), -200 + hasard(-15, 15)], i * 3)
      couleur.set(auHasard(['#ffffff', '#ffffff', '#cfe0ff', '#ffe9c4', '#ffd0ec'])).multiplyScalar(hasard(0.35, 1)).toArray(c, i * 3)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p, 3))
    g.setAttribute('color', new BufferAttribute(c, 3))
    const m = new Points(g, scintiller(new PointsMaterial({ size: taille, map: halo, vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false })))
    m.frustumCulled = false
    m.renderOrder = -15
    return m
  }

  private terre(color: string, map: Texture) {
    const m = new MeshLambertMaterial({ color, map, transparent: true })
    this.terres.push(m)
    return m
  }

  private poserPrairie() {
    const herbe = imageSol('herbe').clone()
    herbe.repeat.set(26, 26)
    const pre = new Mesh(new PlaneGeometry(700, 420).rotateX(-Math.PI / 2), this.terre('#86cf4e', herbe))
    pre.position.set(0, -9.6, -190)
    this.scene.add(pre)
    const colline = new SphereGeometry(1, 40, 24)
    for (const [x, z, l, h, c] of [[-70, -150, 60, 17, '#7cc95a'], [55, -165, 80, 22, '#6fbf5c'], [-10, -200, 90, 27, '#7fc98a'], [130, -140, 60, 15, '#82cc52'], [-140, -170, 70, 24, '#74c06a']] as const) {
      const m = new Mesh(colline, this.terre(c, herbe))
      m.scale.set(l, h, 40)
      m.position.set(x, -10, z)
      this.scene.add(m)
    }
    const poser = (nom: string, x: number, z: number, taille: number) => {
      const m = objetDecor(nom)
      m.castShadow = false
      m.position.set(x, -9.6, z)
      m.rotation.y = nom === 'moulin' || nom === 'maison' ? hasard(-0.6, 0.6) : hasard(0, 6)
      m.scale.setScalar(taille)
      const o = ombreContact(4.5, 4, 0.4)
      m.add(o)
      this.scene.add(m)
    }
    this.semerFleurs()
    poser('moulin', 17, -48, 1.7)
    poser('maison', -30, -62, 1.7)
    poser('maison', 38, -74, 1.8)
    poser('maison', -4, -84, 1.7)
    for (let i = 0; i < 38; i++) poser(auHasard(['arbre', 'arbre', 'arbre', 'sapin', 'buisson', 'fleurs']), hasard(-75, 75), -hasard(22, 110), hasard(1.1, 1.8))
  }

  /** Des herbes hautes et des fleurs qui se balancent au bas de l'écran. */
  private semerFleurs() {
    const m = new Matrix4()
    const q = new Quaternion()
    const matiere = matiereGrain('feuille', { echelle: 1, force: 0.3, relief: 0, mat: 0.9, pied: 0.9, souple: 5 })
    this.fleurs.push(...['#ff6f91', '#ffd23f', '#ffffff'].map((c, k) => {
      const p = Array.from({ length: 13 }, (_, i) => piece(new ConeGeometry(0.05, 1 + (i % 4) * 0.3, 4).translate(0, 0.5 + (i % 4) * 0.15, 0), i % 2 ? '#58a838' : '#7ccb4a', { x: Math.sin(i * 2.4) * 0.42, z: Math.cos(i * 2.4) * 0.42, rz: -Math.sin(i * 2.4) * 0.28, rx: Math.cos(i * 2.4) * 0.28 }))
      for (const [x, y] of [[-0.28, 1.45], [0.3, 1.2]]) {
        for (let i = 0; i < 5; i++) p.push(bille(c, x + Math.sin(i * 1.257) * 0.13, y + Math.cos(i * 1.257) * 0.13, 0.3, [0.1, 0.1, 0.04]))
        p.push(bille(k === 1 ? '#e8743a' : '#ffc531', x, y, 0.33, 0.07))
      }
      const touffes = new InstancedMesh(souder(p.map((g) => (g.index ? g.toNonIndexed() : g))), matiere, 34)
      for (let i = 0; i < 34; i++) {
        const z = -hasard(1, 34)
        const t = hasard(0.8, 1.35)
        touffes.setMatrixAt(i, m.compose(new Vector3(hasard(-1, 1) * (22 - z * 0.7), -9.62, z), q.setFromAxisAngle(new Vector3(0, 1, 0), hasard(-0.5, 0.5)), new Vector3(t, t, t)))
      }
      touffes.frustumCulled = false
      this.scene.add(touffes)
      return touffes
    }))
    this.scene.add(this.papillons.mesh)
  }

  private nuage(x: number, y: number, z: number, taille: number, v = hasard(0.3, 0.9)) {
    const i = Math.floor(Math.random() * NUAGES.length)
    const m = new Mesh(forme('nuage' + i, NUAGES[i]), this.matiereNuage)
    m.position.set(x, y, z)
    m.scale.setScalar(taille)
    if (Math.random() < 0.5) m.rotation.y = Math.PI
    this.nuages.push({ m, v })
    this.scene.add(m)
  }

  private poserCiel() {
    // Des nuages partout, puis une vraie mer de nuages à mi-chemin.
    for (let i = 0; i < 46; i++) this.nuage(hasard(-110, 110), hasard(12, 11.5 * MONTEE), -hasard(45, 170), hasard(1.4, 4))
    for (let i = 0; i < 34; i++) this.nuage(-95 + (i % 17) * 12 + hasard(-4, 4), 6.3 * MONTEE + hasard(-5, 2) - (i < 17 ? 0 : 6), i < 17 ? -hasard(80, 120) : -hasard(38, 60), hasard(2.6, 4.2), 0.25)

    // Les îles volantes.
    const roche = matiereGrain('pierre', { echelle: 0.28, force: 0.55, relief: 0.2, mat: 0.95 })
    const chutes = new MeshBasicMaterial({ map: this.cascade, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide })
    // L'eau devient brume en tombant.
    const chute = new PlaneGeometry(1.5, 9, 1, 6)
    const haut = chute.getAttribute('position')
    chute.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: haut.count }, (_, i) => [1, 1, 1, Math.min(1, (haut.getY(i) + 4.5) / 6)]).flat()), 4))
    const iles: [number, number, number, number, string[]][] = [
      [24, 1.5, -44, 1, ['maison', 'arbre']], [-19, 2.4, -62, 1.2, ['arbre', 'moulin']], [9, 3.3, -78, 1.35, ['sapin', 'maison', 'arbre']],
      [-27, 4.2, -52, 1, ['arbre', 'arbre']], [21, 4.7, -58, 1.15, ['moulin', 'arbre']], [-4, 5.6, -92, 1.5, ['chalet', 'sapin', 'sapin']],
      [26, 7.4, -66, 1.1, ['chalet', 'sapin']], [-22, 8.4, -72, 1.2, ['sapin', 'sapin']],
    ]
    for (const [i, [x, a, z, t, objets]] of iles.entries()) {
      const g = new Group()
      g.add(new Mesh(forme('roche', rocheVolante), roche), new Mesh(forme('herbeIle', herbeVolante), matiereDecor))
      objets.forEach((nom, k) => {
        const m = objetDecor(nom)
        m.castShadow = false
        m.scale.setScalar(nom === 'maison' || nom === 'chalet' || nom === 'moulin' ? 0.62 : 0.72)
        m.position.set((k - (objets.length - 1) / 2) * 4.2, 0.95, hasard(-0.8, 0.4))
        m.rotation.y = hasard(-0.4, 0.4)
        g.add(m)
      })
      if (i % 2 === 0) {
        const eau = new Mesh(chute, chutes)
        eau.position.set(1.5, -4.1, 4.05)
        g.add(eau)
      }
      g.position.set(x, a * MONTEE, z)
      g.scale.setScalar(t)
      this.iles.push({ g, y: a * MONTEE, phase: i * 1.7 })
      this.scene.add(g)
    }

    const arc = new Mesh(new PlaneGeometry(150, 75), new MeshBasicMaterial({ map: imageArc(), transparent: true, opacity: 0.62, depthWrite: false, fog: false }))
    arc.position.set(8, 3.6 * MONTEE, -175)
    arc.renderOrder = -5
    this.scene.add(arc)

    // Les oiseaux et les autres montgolfières.
    const plume = new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.25 })
    const aile = new BufferGeometry()
    aile.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.35, 0, 0, 0.35, 1.9, 0, -0.25]), 3))
    aile.computeVertexNormals()
    for (const [i, a] of [1.2, 2.9, 4.6, 6.8].entries()) {
      for (let k = 0; k < 5; k++) {
        const g = new Group()
        const ailes = [1, -1].map((c) => {
          const m = new Mesh(aile, plume)
          m.scale.x = c
          g.add(m)
          return m
        })
        const rang = Math.ceil(k / 2)
        g.position.set(-60 + i * 25 - rang * 3, 0, -40 - rang * 2 * (k % 2 ? 1 : -1))
        this.oiseaux.push({ g, ailes, y: a * MONTEE - rang * 1.2, v: 5 + i, phase: k * 0.8 })
        this.scene.add(g)
      }
    }
    for (const [i, [x, a, z, c1, c2]] of ([[32, 0.9, -70, '#ff5c7a', '#ffffff'], [-38, 2, -95, '#ffb02e', '#ff6a3d'], [30, 3.9, -105, '#5cb8ff', '#ffffff'], [-30, 6.3, -100, '#a77bff', '#ffe14d'], [40, 8.7, -110, '#ff7eb3', '#fff3c4']] as const).entries()) {
      const m = new Mesh(petiteMontgolfiere(c1, c2), matiereDecor)
      m.position.set(x, 0, z)
      this.voisines.push({ m, y: a * MONTEE, v: i % 2 ? 0.7 : -0.7 })
      this.scene.add(m)
    }
  }

  private poserNuit(halo: Texture) {
    // La lune : des cratères, et un petit visage endormi.
    const crateres = Array.from({ length: 34 }, () => [Math.random(), hasard(0.12, 0.88), hasard(0.012, 0.05)])
    const peau = imageCalculee(512, 256, (u, v) => {
      let g = 238 + (nuances(u, v, 7, 5, 51, 4) - 0.5) * 46
      for (const [cu, cv, r] of crateres) {
        const d = Math.hypot((u - cu) * 2, v - cv) / r
        if (d < 1) g -= 26 * (1 - d ** 4)
        else if (d < 1.25) g += 10
      }
      return [Math.min(255, g + 8), g, g * 0.84, 255]
    })
    const sphere = new SphereGeometry(1, 64, 48)
    const face = new MeshStandardMaterial({ map: peau, roughness: 1, emissive: '#fff2c4', emissiveMap: peau, emissiveIntensity: 0.36, fog: false })
    const traits = new MeshBasicMaterial({ color: '#8a6f8f', fog: false })
    const rose = new MeshBasicMaterial({ color: '#ffb0b4', transparent: true, opacity: 0.6, fog: false })
    this.lune.add(new Mesh(sphere, face))
    for (const c of [-1, 1]) {
      const oeil = new Mesh(new TorusGeometry(0.13, 0.022, 8, 24, Math.PI), traits)
      oeil.position.set(c * 0.33, 0.12, 0.95)
      oeil.rotation.set(0, c * 0.33, Math.PI)
      const joue = new Mesh(sphere, rose)
      joue.scale.set(0.13, 0.08, 0.02)
      joue.position.set(c * 0.5, -0.14, 0.86)
      joue.rotation.y = c * 0.5
      this.lune.add(oeil, joue)
    }
    const bouche = new Mesh(new TorusGeometry(0.16, 0.024, 8, 24, Math.PI), traits)
    bouche.position.set(0, -0.16, 0.985)
    bouche.rotation.z = Math.PI
    const aura = new Mesh(new PlaneGeometry(4.6, 4.6), new MeshBasicMaterial({ map: halo, color: '#ffe9b0', transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false, fog: false }))
    aura.position.z = -0.6
    this.lune.add(bouche, aura)
    this.scene.add(this.lune)

    const bandes = imageCalculee(256, 128, (u, v) => {
      const b = 0.5 + 0.5 * Math.sin((v + (nuances(u, v, 5, 8, 61, 3) - 0.5) * 0.1) * 34)
      return [255, 150 + b * 70, 150 + b * 40, 255]
    })
    const p = new Mesh(sphere, new MeshStandardMaterial({ map: bandes, roughness: 0.9, emissive: '#ffffff', emissiveMap: bandes, emissiveIntensity: 0.18, fog: false }))
    const anneau = new Mesh(new RingGeometry(1.35, 2.1, 72), new MeshBasicMaterial({ color: '#ffe3b0', side: DoubleSide, transparent: true, opacity: 0.6, depthWrite: false, fog: false }))
    anneau.rotation.x = 1.25
    this.planete.add(p, anneau)
    this.planete.rotation.z = 0.35
    this.scene.add(this.planete)
  }

  // --- Ce que les règles déclenchent ---

  /** Un ballon éclate en (x, y). `fete` : une bonne réponse, avec une grande gerbe de confettis. */
  eclater(b: BallonVu, fete: boolean) {
    const y = b.y + this.y
    for (let i = 0; i < 13; i++) this.lambeaux.lancer(b.x, y, b.z, 17 + b.r * 4, b.r * hasard(0.2, 0.46), hasard(0.5, 0.95), b.couleur)
    for (let i = 0; i < (fete ? 46 : 9); i++) this.confettis.lancer(b.x, y, b.z, fete ? 30 : 15, hasard(0.17, 0.34), hasard(1, fete ? 2.2 : 1.3), auHasard(FETE))
    for (let i = 0; i < (fete ? 16 : 5); i++) {
      const [a, v] = [Math.random() * 6.283, hasard(5, fete ? 17 : 9)]
      this.etincelles.lancer({ x: b.x, y, z: b.z + 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, duree: hasard(0.35, 0.8), taille: hasard(0.12, 0.26), grossit: 0, gravite: 8 }, auHasard(['#fff6c9', '#ffffff', b.couleur]))
    }
    const f = this.flashs.reduce((a, c) => (c.age > a.age ? c : a))
    f.age = 0
    f.taille = b.r * (fete ? 1.5 : 1)
    f.mesh.position.set(b.x, y, b.z + 1)
    f.anneau.position.set(b.x, y, b.z + 0.8)
    f.anneau.material.color.set(b.couleur).lerp(new Color('#ffffff'), 0.5)
    this.secousse = Math.max(this.secousse, fete ? 0.22 : 0.08)
  }

  /** L'air qui s'échappe d'un ballon qui se dégonfle. */
  souffler(b: BallonVu) {
    this.bouffees.lancer({ x: b.x, y: b.y + this.y, z: b.z, vx: hasard(-2, 2) - b.vx * 0.2, vy: hasard(-2, 2) - b.vy * 0.2, vz: 0, duree: 0.45, taille: 0.16, grossit: 0.7 }, '#ffffff')
  }

  /** L'animal secoue la tête : ce n'est pas celui-là. */
  nier() {
    this.tete = 0.7
  }

  /** Des étoiles sous le doigt qui glisse. */
  briller(x: number, y: number) {
    this.etincelles.lancer({ x: x + hasard(-0.3, 0.3), y: y + this.y + hasard(-0.3, 0.3), z: 2, vx: hasard(-1, 1), vy: hasard(-1, 1), vz: 0, duree: 0.45, taille: 0.2, grossit: 0, gravite: 3 }, auHasard(FETE))
  }

  /** Un feu d'artifice, pour l'arrivée devant la lune. */
  feuArtifice(x: number, y: number) {
    const c = auHasard(FETE)
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * 6.283
      const v = i % 2 ? 11 : 6.5
      this.etincelles.lancer({ x, y: y + this.y, z: -6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, duree: hasard(0.8, 1.2), taille: 0.24, grossit: 0, gravite: 6 }, i % 2 ? c : '#ffffff')
    }
  }

  // --- Mise à jour ---

  private vueDe(b: BallonVu): VueBallon {
    let v = this.vues.get(b)
    if (v) return v
    const cle = b.couleur + b.n + b.points
    let matiere = this.matieres.get(cle)
    if (!matiere) this.matieres.set(cle, (matiere = matiereBallon(b.couleur, etiquette(b.n, b.points))))
    const peau = new Mesh(forme(b.forme, FORMES[b.forme]), matiere)
    const attache = new Mesh(forme('noeud', noeud), matiere)
    const corde = new Mesh(forme('ficelle', ficelle), this.matiereFicelle)
    peau.castShadow = peau.receiveShadow = true
    attache.position.y = BAS[b.forme]
    corde.position.y = BAS[b.forme] - 0.12
    const corps = new Group()
    corps.add(peau, attache, corde)
    const groupe = new Group()
    groupe.add(corps)
    this.monte.add(groupe)
    v = { groupe, corps, peau, corde }
    this.vues.set(b, v)
    return v
  }

  private majBallons(e: EtatBallons) {
    const vus = new Set(e.ballons)
    for (const [b, v] of this.vues) {
      if (vus.has(b)) continue
      this.monte.remove(v.groupe)
      this.vues.delete(b)
    }
    for (const b of e.ballons) {
      const { groupe, corps } = this.vueDe(b)
      groupe.position.set(b.x, b.y, b.z)
      let t = b.r
      if (b.etat === 'gonfle') t *= 1 + b.depuis * 3.6
      if (b.etat === 'degonfle') t *= Math.max(0.05, 1 - b.depuis * 0.85) * (1 + Math.sin(b.depuis * 60) * 0.08)
      // Il s'étire quand il va vite, comme de la gelée.
      const etire = b.etat === 'degonfle' ? 0.2 : Math.max(-0.14, Math.min(0.2, b.vy * 0.014))
      const gelee = b.non > 0 ? Math.sin(b.non * 34) * 0.09 * b.non : 0
      groupe.scale.set(t * (1 - etire * 0.5 + gelee), t * (1 + etire - gelee), t * (1 - etire * 0.5 + gelee))
      const balance = Math.sin(e.temps * 1.5 + b.phase) * 0.07 - b.vx * 0.03 + (b.non > 0 ? Math.sin(b.non * 26) * 0.4 * b.non : 0)
      // Il se tourne vers nous, même au bord de l'écran : son nombre reste bien au milieu.
      corps.rotation.set(Math.atan(b.y / RECUL) + Math.sin(e.temps * 1.1 + b.phase * 2) * 0.05, -Math.atan(b.x / RECUL) + Math.sin(e.temps * 0.8 + b.phase) * 0.1, b.etat === 'degonfle' ? b.tour : balance)
    }
  }

  private majHeros(e: EtatBallons) {
    const { x, y, t } = e.heros
    const { nacelle } = this
    nacelle.position.set(x + Math.sin(e.temps * 0.6) * 0.18, y + Math.sin(e.temps * 1.1) * 0.22, 0)
    nacelle.scale.setScalar(t)
    nacelle.rotation.set(0, Math.sin(e.temps * 0.4) * 0.12 + (x < -1 ? 0.22 : 0), Math.sin(e.temps * 0.9) * 0.025 + Math.sin(e.joie * 9) * 0.03 * e.joie)
    // L'animal saute de joie, ou fait non de la tête.
    const saute = Math.abs(Math.sin(e.joie * 8)) * Math.min(1, e.joie * 2)
    this.tete = Math.max(0, this.tete - e.dt)
    this.heros.animer(e.temps, 0, Math.min(1, e.joie * 3) * 0.95, 0)
    this.animal.position.y = 0.42 + saute * 0.42
    this.animal.rotation.y = this.tete > 0 ? Math.sin(this.tete * 24) * 0.45 : Math.sin(e.temps * 0.7) * 0.2
    // La flamme : petite au repos, immense quand on monte.
    const force = 0.55 + Math.min(1.9, e.montee * 1.5) + Math.sin(e.temps * 31) * 0.09
    this.feu += (force - this.feu) * Math.min(1, e.dt * 10)
    this.flammes.forEach((m, i) => {
      m.scale.y = this.feu * (2.1 - i * 0.35) * (1 + Math.sin(e.temps * (23 + i * 9)) * 0.12)
      // Trois bonnes réponses d'affilée : la flamme prend toutes les couleurs.
      if (i < 2) m.material.color.setHSL(e.serie >= 3 ? (e.temps * 0.9 + i * 0.15) % 1 : 0.05 + i * 0.05, 1, 0.55)
    })
    this.lueur.scale.setScalar(2.4 + this.feu * 2.6)
    this.lueur.material.opacity = 0.18 + this.feu * 0.16
    this.tissu.emissiveIntensity = 0.03 + Math.max(0, this.feu - 0.5) * 0.16
    if (e.serie >= 3 && e.montee > 0.2) {
      this.reste += e.dt * 55
      while (this.reste > 1) {
        this.reste--
        this.etincelles.lancer({ x: x + hasard(-1, 1) * t, y: y + this.y - 0.2, z: 0.5, vx: hasard(-1.5, 1.5), vy: hasard(-6, -2), vz: 0, duree: 0.8, taille: 0.26, grossit: 0 }, `hsl(${Math.floor(Math.random() * 360)} 100% 65%)`)
      }
    }
  }

  private majCiel(e: EtatBallons, l: number, h: number) {
    const a = e.altitude
    const i = Math.max(0, HEURES.findLastIndex((x) => x.a <= a))
    const j = Math.min(HEURES.length - 1, i + 1)
    const k = i === j ? 0 : (a - HEURES[i].a) / (HEURES[j].a - HEURES[i].a)
    const [c1, c2] = [COULEURS_HEURE[i], COULEURS_HEURE[j]]
    const nuit = HEURES[i].nuit + (HEURES[j].nuit - HEURES[i].nuit) * k
    const u = this.ciel.uniforms
    u.t.value = e.temps
    u.forme.value = l / h
    u.y.value = this.y
    u.vite.value += (Math.min(1, e.montee * 0.9) - u.vite.value) * Math.min(1, e.dt * 6)
    u.nuit.value = nuit
    u.haut.value.copy(c1.haut).lerp(c2.haut, k)
    u.bas.value.copy(c1.bas).lerp(c2.bas, k)
    this.brume.color.copy(u.bas.value).lerp(u.haut.value, 0.25)
    this.matiereNuage.color.copy(c1.nuages).lerp(c2.nuages, k)
    this.matiereNuage.emissive.copy(this.matiereNuage.color)
    this.soleil.color.copy(c1.soleil).lerp(c2.soleil, k)
    this.soleil.intensity = HEURES[i].force + (HEURES[j].force - HEURES[i].force) * k
    this.etoiles.material.opacity = Math.max(0, nuit * 1.15 - 0.15)
    this.brillantes.material.opacity = this.etoiles.material.opacity
    this.etoiles.position.y = this.brillantes.position.y = -a * 1.2

    // Le soleil descend et devient énorme au moment où il se couche.
    const couche = Math.max(0, Math.min(1, (a - 3) / 6))
    this.astre.scale.setScalar(70 + couche * 90)
    this.astre.position.set((l / h) * 34, this.y + 62 - couche * 105, -230)
    this.astre.material.color.set('#fffbe0').lerp(new Color('#ff9a4d'), couche)
    this.astre.material.opacity = Math.max(0, Math.min(1, (9.4 - a) / 1.6)) // il disparaît avant la nuit
    this.astre.visible = a < 9.4

    // La prairie s'efface dans la brume quand on est très haut.
    for (const m of this.terres) {
      m.opacity = Math.max(0, Math.min(1, (5.2 - a) / 1.7))
      m.visible = m.opacity > 0
    }
    for (const f of this.fleurs) f.visible = a < 2
    this.papillons.mesh.visible = a < 2
    if (a < 2) this.papillons.animer(e.temps)
    for (const n of this.nuages) {
      n.m.position.x += n.v * e.dt
      if (n.m.position.x > 125) n.m.position.x -= 250
      n.m.visible = Math.abs(n.m.position.y - this.y) < (RECUL - n.m.position.z) * 0.32 + 14
    }
    for (const o of this.iles) {
      o.g.position.y = o.y + Math.sin(e.temps * 0.5 + o.phase) * 0.7
      o.g.visible = Math.abs(o.y - this.y) < 70
    }
    this.cascade.offset.y = e.temps * 0.55
    for (const o of this.oiseaux) {
      o.g.position.x += o.v * e.dt
      if (o.g.position.x > 75) o.g.position.x -= 150
      o.g.position.y = o.y + Math.sin(e.temps + o.phase) * 0.6
      o.g.rotation.y = -0.25
      o.g.visible = Math.abs(o.y - this.y) < 45
      const bat = Math.sin(e.temps * 7 + o.phase) * 0.55 + 0.15
      o.ailes[0].rotation.z = bat
      o.ailes[1].rotation.z = -bat
    }
    for (const o of this.voisines) {
      o.m.position.x += o.v * e.dt
      if (Math.abs(o.m.position.x) > 65) o.v = -Math.sign(o.m.position.x) * Math.abs(o.v)
      o.m.position.y = o.y + Math.sin(e.temps * 0.6 + o.y) * 1.2
      o.m.rotation.y = e.temps * 0.12
    }

    // La lune et la planète, placées selon la largeur de l'écran.
    const large = Math.min(1.5, l / h)
    const r = large > 1 ? 17 : 14
    this.lune.scale.setScalar(r)
    this.lune.position.set(large > 1 ? 14 : 0, ALTITUDE_LUNE * MONTEE + (large > 1 ? 4 : 10), -95)
    this.lune.rotation.z = Math.sin(e.temps * 0.5) * 0.06 - 0.1
    this.lune.visible = a > 8
    this.planete.scale.setScalar(5)
    this.planete.position.set(-24 * large, 10.6 * MONTEE, -120)
    this.planete.visible = a > 6
    // De temps en temps, une étoile filante.
    if (nuit > 0.6 && (this.etoileFilante -= e.dt) < 0) {
      this.etoileFilante = hasard(1.6, 4)
      const [x, y] = [hasard(-10, 30), this.y + hasard(8, 26)]
      for (let q = 0; q < 14; q++) this.etincelles.lancer({ x: x + q * 0.8, y: y + q * 0.4, z: -60, vx: -46, vy: -23, vz: 0, duree: 0.7, taille: 0.75 - q * 0.045, grossit: 0 }, '#eaf2ff')
    }
  }

  dessiner(e: EtatBallons, l: number, h: number) {
    this.dimensionner(l, h)
    this.y = e.altitude * MONTEE
    this.monte.position.y = this.y
    this.vent.value = e.temps
    this.majBallons(e)
    this.majHeros(e)
    this.majCiel(e, l, h)
    this.lambeaux.animer(e.dt)
    this.confettis.animer(e.dt)
    this.etincelles.animer(e.dt)
    this.bouffees.animer(e.dt)
    for (const f of this.flashs) {
      f.age += e.dt
      f.mesh.visible = f.age < 0.16
      f.anneau.visible = f.age < 0.38
      f.mesh.scale.setScalar(f.taille * (3 + f.age * 10))
      f.mesh.material.opacity = 0.8 * (1 - f.age / 0.16)
      f.anneau.scale.setScalar(f.taille * (0.8 + Math.sqrt(f.age) * 2.6))
      f.anneau.material.opacity = Math.max(0, 0.75 - f.age * 2.1)
    }
    this.secousse = Math.max(0, this.secousse - e.dt)
    const choc = this.secousse * 0.9
    this.camera.position.set(Math.sin(e.temps * 71) * choc, this.y + Math.cos(e.temps * 83) * choc, RECUL + Math.min(1, e.montee) * 0.6)
    const f = this.finition
    if (f) {
      // Le ciel file quand on monte ; les ballons à lire, eux, restent nets.
      f.net.set(0, this.y, 0, 17)
      f.astre = this.astre.getWorldPosition(this.ouSoleil)
      f.style.rayons = 0.2 * (1 - this.ciel.uniforms.nuit.value)
      f.style.halo = 0.24 + 0.3 * this.ciel.uniforms.nuit.value
    }
    this.afficher(e.dt)
  }

  override liberer() {
    this.heros.liberer()
    this.papillons.liberer()
    super.liberer()
  }
}
