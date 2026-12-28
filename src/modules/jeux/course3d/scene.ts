import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { STYLE } from '../../../rendu/finition'
import { melanger } from '../jeux'
import { Monde3D, imageHalo } from '../scene3d/base'
import type { TypeVoiture } from '../voitures'
import {
  DECORS,
  objetArche,
  objetDecor,
  objetEclair,
  objetEtoile,
  objetObstacle,
  objetTremplin,
  SORTES_OBSTACLES,
  poserAuBord,
  type Arche,
  type Decor,
  type SorteObstacle,
} from './decors'
import { attelageVolant, chateauFort, volcan } from './paysages'
import { imageGrain } from '../../../rendu/grain'
import { DECODER, Reflet, SANS_REFLET } from '../../../rendu/miroir'
import { courbure, courber, defile, courberPoint, hasard, imagePeinte, piece, souder, vent } from './outils'
import { fabriquerVoiture, type Voiture3D } from './voitures3d'

/*
 * Le monde 3D de la course. Course.tsx garde les règles du jeu (vitesse, chocs, cœurs, mètres) et
 * donne à chaque image l'état de la partie ; ici on ne fait que le montrer.
 * Les distances du jeu sont en « H » ; UNITES les convertit en unités du monde 3D.
 */

const UNITES = 14 // unités 3D pour 1 H
const LARGEUR_FILE = 3
/** Les tremplins : longueur en H (comme toutes les distances du jeu), hauteur en unités 3D. */
export const LONGUEUR_TREMPLIN = 5 / UNITES
export const HAUTEUR_TREMPLIN = 1.3
const FILES = 3
const VUE = 170 // jusqu'où le décor est construit
const LONGUEUR_ROUTE = 260
const MOTIF_ROUTE = 5.6 // longueur d'un motif de route (un tiret et un vide)

export interface ObjetPiste {
  x: number // place sur la course (H)
  file: number
  sorte: 'obstacle' | 'turbo' | 'tremplin' | 'riviere'
  e: SorteObstacle | 'eclair' | 'tremplin' | 'grandTremplin' | 'riviere'
  longueur?: number // d'une rivière (H)
  prise: boolean
  envol: number // secondes depuis le choc
}

export interface EtatCourse {
  dt: number
  temps: number
  distance: number // H
  vitesse: number // H par seconde
  file: number // place de la voiture, en files (0 à gauche, 2 à droite)
  fileVoulue: number
  hauteur: number // de la voiture au-dessus de la route (unités 3D)
  vy: number // vitesse vers le haut
  surTremplin: boolean
  turbo: number // secondes de turbo restantes
  tremble: number // secondes de secousse restantes
  /** Feux du départ : 0 à 3 rouges, 4 = vert. */
  feux: number
  perdu: boolean
  choses: ObjetPiste[]
}

interface Morceau {
  objet: Object3D
  d: number // place le long de la route (unités 3D)
}

interface Particule {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  duree: number
  taille: number
  grossit: number
}

const NB_PARTICULES = 90
const NB_FLOCONS = 320
const NB_TRAITS = 26

function xFile(f: number): number {
  return (f - (FILES - 1) / 2) * LARGEUR_FILE
}

/** L'image de la route : goudron usé, tirets, lignes et vibreurs rouges et blancs. */
function peindreRoute(): CanvasTexture {
  // 11 unités de large : 9 de route et 1 de vibreur de chaque côté.
  const t = imagePeinte(1408, 704, (ctx) => {
    const u = 128
    const [l, h] = [1408, 704]
    ctx.fillStyle = '#565b68'
    ctx.fillRect(0, 0, l, h)
    // Des nuances larges ; tout ce qui touche un bord est dessiné deux fois, pour que l'image se répète sans couture.
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [u + Math.random() * u * 9, Math.random() * h, 50 + Math.random() * 130]
      for (const d of [-h, 0, h]) {
        const g = ctx.createRadialGradient(x, y + d, 0, x, y + d, r)
        g.addColorStop(0, i % 2 ? '#6d728033' : '#3f434f30')
        g.addColorStop(1, '#565b6800')
        ctx.fillStyle = g
        ctx.fillRect(x - r, y + d - r, r * 2, r * 2)
      }
    }
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = ['#ffffff1c', '#00000026', '#c9d2e61a'][i % 3]
      ctx.fillRect(Math.random() * l, Math.random() * h, 2 + (i % 2), 2)
    }
    // Traces de pneus au milieu de chaque file, avec des bords fondus.
    for (let f = 0; f < 3; f++)
      for (const d of [0.75, 1.95]) {
        const x = (1 + f * 3 + d) * u
        const g = ctx.createLinearGradient(x - 40, 0, x + 40, 0)
        g.addColorStop(0, '#1c1e2600')
        g.addColorStop(0.5, '#1c1e2634')
        g.addColorStop(1, '#1c1e2600')
        ctx.fillStyle = g
        ctx.fillRect(x - 40, 0, 80, h)
      }
    // Quelques fissures
    ctx.strokeStyle = '#3a3d4877'
    ctx.lineWidth = 2.4
    for (let i = 0; i < 5; i++) {
      let [x, y] = [u * (1.4 + i * 1.8), 60 + Math.random() * (h - 260)]
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let k = 0; k < 8; k++) ctx.lineTo((x += (Math.random() - 0.5) * 34), (y += 8 + Math.random() * 14))
      ctx.stroke()
    }
    ctx.fillStyle = '#f7f7f2'
    ctx.fillRect(u * 1.08, 0, 22, h)
    ctx.fillRect(l - u * 1.08 - 22, 0, 22, h)
    for (const f of [1, 2]) ctx.fillRect((1 + f * 3) * u - 12, 120, 24, 352)
    // La peinture est un peu usée.
    for (let i = 0; i < 1500; i++) {
      const x = [u * 1.08 + 11, l - u * 1.08 - 11, 4 * u, 7 * u][i % 4] + (Math.random() - 0.5) * 24
      ctx.fillStyle = '#565b6855'
      ctx.fillRect(x, Math.random() * h, 3, 3)
    }
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k % 2 ? '#fbfaf6' : '#e2364a'
      ctx.fillRect(0, k * 176, u, 176)
      ctx.fillRect(l - u, k * 176, u, 176)
    }
    // Les vibreurs sont bombés : clairs dessus, sombres au bord.
    for (const x of [0, l - u]) {
      const g = ctx.createLinearGradient(x, 0, x + u, 0)
      ;([[0, '#00000050'], [0.22, '#ffffff30'], [0.6, '#ffffff10'], [1, '#00000058']] as const).forEach(([k, c]) => g.addColorStop(k, c))
      ctx.fillStyle = g
      ctx.fillRect(x, 0, u, h)
      for (let k = 0; k < 16; k++) {
        ctx.fillStyle = '#0000001c'
        ctx.fillRect(x, k * 44 + 40, u, 4)
      }
    }
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(1, LONGUEUR_ROUTE / MOTIF_ROUTE)
  return t
}

/** Le sol : deux tons en larges bandes, pour bien sentir la vitesse. Le grain est ajouté par la carte graphique. */
function peindreSol(): CanvasTexture {
  const t = imagePeinte(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#e4e9e4'
    ctx.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = i % 2 ? '#0000000c' : '#ffffff55'
      ctx.beginPath()
      ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 0, 7)
      ctx.fill()
    }
  })
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

/** L'herbe en relief de chaque côté de la route. Elle défile toute seule et ne pousse que sur un sol vert ou doré. */
const [NB_TOUFFES, FOND_HERBE] = [1500, 84]
function brinsHerbe(): BufferGeometry {
  const [p, n, c, o]: number[][] = [[], [], [], []]
  for (let i = 0; i < NB_TOUFFES; i++) {
    // Bien plus d'herbe près de la route, là où on la voit.
    const x = (i % 2 ? 1 : -1) * (6.1 + Math.random() ** 1.8 * 15)
    const z = Math.random() * FOND_HERBE
    const t = hasard(0.75, 1.35)
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * 6.28
      const [dx, dz] = [Math.cos(a), Math.sin(a)]
      const h = t * hasard(0.26, 0.5)
      const [bx, bz] = [x + dx * 0.1, z + dz * 0.1]
      const l = 0.035 * t
      const ton = hasard(0.75, 1.1)
      for (const [px, py, pz, v] of [[bx - dz * l, 0, bz + dx * l, 0.62], [bx + dz * l, 0, bz - dx * l, 0.62], [bx + dx * h * 0.45, h, bz + dz * h * 0.45, 1.3]]) {
        p.push(px, py, 0)
        n.push(0, 1, 0)
        c.push(v * ton, v * ton, v * ton)
        o.push(pz)
      }
    }
  }
  const g = new BufferGeometry()
  for (const [nom, l, t] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['recul', o, 1]] as const) g.setAttribute(nom, new BufferAttribute(new Float32Array(l), t))
  return g
}

/** Une bande de montagnes (ou d'immeubles) tout au fond, en arc de cercle devant nous. */
function horizon(rayon: number, pas: number, hauteur: (i: number) => number, carre: boolean): BufferGeometry {
  const p: number[] = []
  const bas = -60
  const point = (a: number, y: number) => p.push(Math.sin(a) * rayon, y, -Math.cos(a) * rayon)
  const n = Math.round(3.6 / pas)
  for (let i = 0; i < n; i++) {
    const [a, b] = [-1.8 + i * pas, -1.8 + (i + 1) * pas]
    const [ha, hb] = [hauteur(i), carre ? hauteur(i) : hauteur(i + 1)]
    point(a, bas)
    point(b, bas)
    point(b, hb)
    point(a, bas)
    point(b, hb)
    point(a, ha)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  return g
}

/** Teintes et réglages du paysage à l'instant présent (ils glissent d'un décor à l'autre). */
class Teintes {
  cielHaut = new Color()
  cielBas = new Color()
  collines = new Color()
  nuages = new Color()
  soleil = new Color()
  lumiere = new Color()
  ambiance = new Color()
  flocon = new Color()
  n = { force: 0, forceAmbiance: 0, montagnes: 0, immeubles: 0, neige: 0, nuit: 0, volcan: 0, chateau: 0, traineau: 0, braises: 0 }

  private static cible = new Color()

  vers(d: Decor, part: number) {
    for (const k of ['cielHaut', 'cielBas', 'collines', 'nuages', 'soleil', 'lumiere', 'ambiance'] as const) this[k].lerp(Teintes.cible.set(d[k]), part)
    this.flocon.lerp(Teintes.cible.set(d.flocon ?? '#ffffff'), part)
    for (const k of Object.keys(this.n) as (keyof Teintes['n'])[]) this.n[k] += ((d[k] ?? 0) - this.n[k]) * part
  }
}

export class SceneCourse extends Monde3D {
  private voiture: Voiture3D
  private teintes = new Teintes()
  private suite: number[] = [] // l'ordre des paysages de cette partie, tiré au hasard
  private soleil = new DirectionalLight('#ffffff', 1)
  private ambiance = new HemisphereLight('#ffffff', '#8aa37a', 1)
  private brume = new Fog('#ffffff', 70, 175)
  private route: Mesh<PlaneGeometry, MeshStandardMaterial>
  private sol: Mesh<PlaneGeometry, MeshLambertMaterial>
  private solAvant = { value: new Color() }
  private solApres = { value: new Color() }
  private frontiere = { value: -9999 }
  private nuit = { value: 0 }
  private avance = { value: 0 }
  private reflet = new Reflet()
  private parcouru = { value: 0 }
  private mouille = { value: 0 }
  private herbe: Mesh<BufferGeometry, MeshLambertMaterial>
  private fond = new Group() // ciel, montagnes, nuages : suit la caméra
  private ciel: ShaderMaterial
  private montagnes: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private immeubles: Mesh<BufferGeometry, MeshBasicMaterial>
  private grandVolcan: Mesh
  private grandChateau: Mesh
  private attelage: Mesh // le Père Noël qui traverse le ciel
  private astre: Mesh<PlaneGeometry, MeshBasicMaterial>
  private nuages: Mesh<BufferGeometry, MeshLambertMaterial>[] = []
  private etoilesCiel: Points<BufferGeometry, PointsMaterial>
  private flocons: Points<BufferGeometry, PointsMaterial>
  private phares: Mesh<PlaneGeometry, MeshBasicMaterial>
  /** Ce qui coule dans les rivières, avec les reflets à la surface. */
  private liquides = {
    eau: { fond: courber(new MeshLambertMaterial({ color: '#2aa7e0', emissive: '#0b5c86', emissiveIntensity: 0.3 })), reflet: courber(new MeshLambertMaterial({ color: '#ffffff' })) },
    lave: { fond: courber(new MeshLambertMaterial({ color: '#ff5a1f', emissive: '#ff4a10', emissiveIntensity: 0.8 })), reflet: courber(new MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffb52e', emissiveIntensity: 0.8 })) },
    chocolat: { fond: courber(new MeshLambertMaterial({ color: '#7a4322' })), reflet: courber(new MeshLambertMaterial({ color: '#b9794a' })) },
  }
  private matiereMer = courber(new MeshLambertMaterial({ color: '#26a9d8', emissive: '#0b5c86', emissiveIntensity: 0.35 }))
  private matiereEcume = courber(new MeshLambertMaterial({ color: '#ffffff' }))
  private berge = courber(new MeshLambertMaterial({ color: '#8a6242' }))
  private flammes: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private traits: InstancedMesh<IcosahedronGeometry, MeshBasicMaterial>
  private particules: (Particule | null)[] = Array.from({ length: NB_PARTICULES }, () => null)
  private bulles: InstancedMesh<IcosahedronGeometry, MeshLambertMaterial>
  private etourdi = new Group() // étoiles qui tournent quand la partie est finie
  private bord: Morceau[] = []
  private prochainBord = 0
  private arches: (Morceau & { arche: Arche })[] = []
  private prochaineArche = 1
  private depart: Morceau & { arche: Arche }
  private rivieres: { d: number; longueur: number }[] = []
  private rebond = 0 // la voiture s'écrase un peu en retombant
  private pistes = new Map<ObjetPiste, Object3D>()
  private palier: number
  private nomPalier: (k: number) => string
  private recul = 8.4
  private visee = new Vector3()
  private penche = 0
  private fumee = 0
  private matrice = new Matrix4()
  private vec = new Vector3()

  /** `palier` = distance entre deux arches, en H ; `nomPalier` = le texte de l'arche n° k. */
  constructor(
    type: TypeVoiture,
    couleur: string,
    pilote: string,
    palier: number,
    nomPalier: (k: number) => string,
  ) {
    super(50, 0.45, true, { haut: '#7fbcf5', horizon: '#fff6e6', sol: '#a99d86', soleil: '#fff0cf', eclat: 18, direction: new Vector3(-16, 22, -4), fenetres: 0 })
    this.palier = palier
    this.nomPalier = nomPalier
    const { scene } = this
    scene.fog = this.brume
    if (this.finition) {
      this.finition.style = { ...STYLE, creux: 0.6, rayonCreux: 0.6, halo: 0.24, contraste: 0.16 }
      this.finition.astre = new Vector3()
    }

    // --- Lumières ---
    const s = this.soleil
    s.position.set(-16, 26, 12)
    s.target.position.set(0, 0, -14)
    s.castShadow = true
    s.shadow.mapSize.set(2048, 2048)
    Object.assign(s.shadow.camera, { left: -30, right: 30, top: 34, bottom: -26, near: 1, far: 90 })
    s.shadow.bias = -0.0006
    s.shadow.normalBias = 0.04
    scene.add(s, s.target, this.ambiance)

    // --- Sol et route ---
    const imageSol = peindreSol()
    imageSol.repeat.set(26, LONGUEUR_ROUTE / 14)
    const matiereSol = courber(new MeshLambertMaterial({ map: imageSol }))
    const courbe = matiereSol.onBeforeCompile
    // Le sol change de couleur pile sous l'arche : une teinte avant, une autre après.
    matiereSol.onBeforeCompile = (sh, r) => {
      courbe.call(matiereSol, sh, r)
      Object.assign(sh.uniforms, { uGrain: { value: imageGrain() }, solAvant: this.solAvant, solApres: this.solApres, frontiere: this.frontiere })
      sh.vertexShader = 'varying float vProfondeur;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vProfondeur = (modelMatrix * vec4(transformed, 1.0)).z;\n#include <project_vertex>')
      sh.fragmentShader =
        'varying float vProfondeur;\nuniform vec3 solAvant;\nuniform vec3 solApres;\nuniform float frontiere;\n' +
        'uniform mediump sampler2DArray uGrain;\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          vec3 teinte = vProfondeur > frontiere ? solAvant : solApres;
          // L'herbe, la terre, le sable ou la neige : reconnus à leur couleur. Deux tailles du même grain, pour casser la répétition.
          float vert = smoothstep(0.03, 0.14, teinte.g - max(teinte.r * 0.94, teinte.b));
          vec2 q = vMapUv * 4.0; // un nombre entier : l'image défile sans à-coup
          vec4 t1 = texture(uGrain, vec3(q, vert > 0.5 ? 3.0 : 2.0));
          vec4 t2 = texture(uGrain, vec3(vMapUv.yx + 0.3, 2.0));
          float g = t1.r - 0.5;
          diffuseColor.rgb *= teinte * (1.0 + g * mix(0.3, 0.75, vert) + (t2.r - 0.5) * 0.55);`)
    }
    matiereSol.customProgramCacheKey = () => 'sol-course'
    this.sol = new Mesh(new PlaneGeometry(364, LONGUEUR_ROUTE, 24, 90).rotateX(-Math.PI / 2), matiereSol)
    this.sol.position.set(0, -0.03, 30 - LONGUEUR_ROUTE / 2)
    this.route = new Mesh(new PlaneGeometry(11, LONGUEUR_ROUTE, 2, 90).rotateX(-Math.PI / 2), this.goudronner(courber(new MeshStandardMaterial({ map: peindreRoute(), roughness: 0.62, metalness: 0, envMapIntensity: 1.1 }))))
    this.route.position.set(0, 0, 30 - LONGUEUR_ROUTE / 2)
    for (const m of [this.sol, this.route]) {
      m.receiveShadow = true
      m.frustumCulled = false
      m.layers.set(SANS_REFLET)
      scene.add(m)
    }

    const matiereHerbe = courber(new MeshLambertMaterial({ vertexColors: true, side: 2 }))
    const pli = matiereHerbe.onBeforeCompile
    matiereHerbe.onBeforeCompile = (sh, r) => {
      pli.call(matiereHerbe, sh, r)
      Object.assign(sh.uniforms, { solAvant: this.solAvant, solApres: this.solApres, frontiere: this.frontiere, avance: this.avance, uVent: vent })
      sh.vertexShader =
        'attribute float recul;\nuniform vec3 solAvant;\nuniform vec3 solApres;\nuniform float frontiere;\nuniform float avance;\nuniform float uVent;\n' +
        sh.vertexShader
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.z = mod(recul + avance, ${FOND_HERBE}.0) - ${FOND_HERBE - 10}.0;
            vec3 teinte = transformed.z > frontiere ? solAvant : solApres;
            float pousse = step(0.02, teinte.g - max(teinte.r * 0.94, teinte.b));
            transformed.y = transformed.y * pousse - (1.0 - pousse);
            transformed.x += sin(uVent * 2.1 + recul * 0.7 + position.x) * position.y * 0.3;`)
          .replace('#include <color_vertex>', '#include <color_vertex>\nfloat zt = mod(recul + avance, ' + FOND_HERBE + '.0) - ' + (FOND_HERBE - 10) + '.0;\nvColor.rgb *= zt > frontiere ? solAvant : solApres;')
    }
    matiereHerbe.customProgramCacheKey = () => 'herbe-course'
    this.herbe = new Mesh(brinsHerbe(), matiereHerbe)
    this.herbe.receiveShadow = true
    this.herbe.frustumCulled = false
    this.herbe.layers.set(SANS_REFLET)
    scene.add(this.herbe)

    // --- Le fond : ciel, soleil, montagnes, ville, nuages ---
    this.ciel = new ShaderMaterial({
      uniforms: { haut: { value: this.teintes.cielHaut }, bas: { value: this.teintes.cielBas }, soleil: { value: this.teintes.soleil }, nuages: { value: this.teintes.nuages }, astre: { value: new Vector3(-190, 78, -560).normalize() }, nuit: this.nuit, uVent: vent },
      vertexShader: 'varying vec3 vD;\nvoid main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 haut; uniform vec3 bas; uniform vec3 soleil; uniform vec3 astre; uniform vec3 nuages; uniform float nuit; uniform float uVent; varying vec3 vD;
        float alea(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
        float voile(vec2 p) { return bruit(p) * 0.5 + bruit(p * 2.3 + 5.0) * 0.27 + bruit(p * 5.1 + 9.0) * 0.15 + bruit(p * 11.0) * 0.08; }
        void main() {
          vec3 d = normalize(vD);
          vec3 c = mix(bas, haut, smoothstep(-0.03, 0.27, d.y));
          // La lumière du soleil se répand dans le ciel autour de lui.
          float s = max(0.0, dot(d, astre));
          c += soleil * (pow(s, 22.0) * 0.16 + pow(s, 120.0) * 0.34) * (1.0 - nuit * 0.55);
          // De grands nuages fins, très hauts, éclairés du côté du soleil et qui glissent avec le vent.
          if (d.y > 0.02) {
            vec2 p = d.xz / (d.y + 0.16) * vec2(1.5, 2.4) + vec2(uVent * 0.012, uVent * 0.004);
            float n = voile(p);
            float epais = smoothstep(0.5, 0.74, n) * smoothstep(0.02, 0.14, d.y);
            float eclaire = clamp(0.62 + (n - voile(p + vec2(-0.16, 0.1))) * 3.2, 0.0, 1.0);
            c = mix(c, nuages * mix(vec3(0.72, 0.77, 0.9), vec3(1.08), eclaire) + soleil * pow(s, 20.0) * 0.35, epais * (0.85 - 0.45 * nuit));
          }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: 1,
      depthWrite: false,
      fog: false,
    })
    const dome = new Mesh(new SphereGeometry(700, 24, 24), this.ciel)
    dome.renderOrder = -10
    this.fond.add(dome)

    const etoiles = new Float32Array(260 * 3)
    for (let i = 0; i < 260; i++) this.vec.set(hasard(-1, 1), hasard(0.05, 0.8), -hasard(0.3, 1)).normalize().multiplyScalar(650).toArray(etoiles, i * 3)
    const gEtoiles = new BufferGeometry()
    gEtoiles.setAttribute('position', new BufferAttribute(etoiles, 3))
    this.etoilesCiel = new Points(gEtoiles, new PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }))
    this.etoilesCiel.renderOrder = -9
    this.fond.add(this.etoilesCiel)

    const imageAstre = imagePeinte(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
      g.addColorStop(0, '#ffffffff')
      g.addColorStop(0.36, '#ffffffff')
      g.addColorStop(0.4, '#ffffff66')
      g.addColorStop(1, '#ffffff00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 256, 256)
    })
    this.astre = new Mesh(new PlaneGeometry(170, 170), new MeshBasicMaterial({ map: imageAstre, transparent: true, fog: false, depthWrite: false }))
    this.astre.position.set(-190, 78, -560)
    this.astre.renderOrder = -8
    this.fond.add(this.astre)

    const vague = (a: number, b: number, c: number) => (i: number) => a + b * Math.abs(Math.sin(i * 0.41 + c)) + b * 0.6 * Math.abs(Math.sin(i * 0.17 + c * 2))
    const plans: [number, number, (i: number) => number][] = [
      [520, 0.045, vague(-14, 46, 1)],
      [440, 0.05, vague(-26, 34, 4)],
    ]
    plans.forEach(([rayon, pas, h], i) => {
      const m = new Mesh(horizon(rayon, pas, h, false), this.modeler(new MeshBasicMaterial({ fog: false, side: 2, depthWrite: false }), rayon))
      m.renderOrder = -7 + i
      this.montagnes.push(m)
      this.fond.add(m)
    })
    this.immeubles = new Mesh(horizon(430, 0.055, (i) => -8 + ((i * 7919) % 11) * 5.4, true), new MeshBasicMaterial({ fog: false, side: 2, depthWrite: false }))
    this.immeubles.renderOrder = -5
    this.fond.add(this.immeubles)

    const auFond = (g: BufferGeometry, x: number, z: number, taille: [number, number, number]) => {
      const m = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, fog: false }))
      m.position.set(x, 0, z)
      m.scale.set(...taille)
      m.visible = false
      this.fond.add(m)
      return m
    }
    this.grandVolcan = auFond(volcan(true), 125, -470, [150, 135, 150])
    this.grandChateau = auFond(chateauFort(), -120, -450, [9, 9.5, 9])
    this.grandChateau.rotation.y = 0.25
    this.attelage = auFond(attelageVolant(), 0, -250, [5, 5, 5])

    const rond = new IcosahedronGeometry(1, 2)
    const gNuage = souder([[0, 0, 0, 14], [13, -3, 2, 10], [-14, -3, 2, 11], [6, 7, -2, 10], [24, -6, 0, 6], [-25, -6, 0, 6]].map(([x, y, z, t]) => piece(rond, '#ffffff', { x, y, z, t: [t, t * 0.8, t] })))
    const mNuage = new MeshLambertMaterial({ fog: false, emissive: '#ffffff', emissiveIntensity: 0.42 })
    for (let i = 0; i < 7; i++) {
      const m = new Mesh(gNuage, mNuage)
      m.position.set(-330 + i * 110, 78 + ((i * 37) % 60), -430 + ((i * 53) % 70))
      m.scale.setScalar(0.8 + ((i * 3) % 4) * 0.22)
      this.nuages.push(m)
      this.fond.add(m)
    }
    scene.add(this.fond)

    // --- Neige qui tombe ---
    const f = new Float32Array(NB_FLOCONS * 3)
    for (let i = 0; i < NB_FLOCONS; i++) f.set([hasard(-26, 26), hasard(0, 18), hasard(-50, 10)], i * 3)
    const gFlocons = new BufferGeometry()
    gFlocons.setAttribute('position', new BufferAttribute(f, 3).setUsage(DynamicDrawUsage))
    this.flocons = new Points(gFlocons, new PointsMaterial({ color: '#ffffff', size: 0.3, map: imageHalo(), transparent: true, depthWrite: false }))
    this.flocons.frustumCulled = false
    scene.add(this.flocons)

    // --- La voiture et ses effets ---
    this.voiture = fabriquerVoiture(type, couleur, pilote)
    scene.add(this.voiture.groupe)
    // Deux faisceaux aux bords fondus, qui s'élargissent et se mélangent.
    const lueur = imagePeinte(256, 512, (ctx) => {
      const image = ctx.createImageData(256, 512)
      for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) {
        const loin = 1 - y / 512 // 0 contre la voiture, 1 au bout
        const large = 0.075 + loin * 0.3
        const l = [-1, 1].reduce((a, c) => a + Math.exp(-(((x / 256 - 0.5 - c * (0.13 + loin * 0.05)) / large) ** 2)), 0)
        const v = l * Math.min(1, loin * 14) * (1 - loin) ** 1.5 * 0.85
        image.data.set([Math.min(255, v * 255), Math.min(255, v * 236), Math.min(255, v * 178), 255], (y * 256 + x) * 4)
      }
      ctx.putImageData(image, 0, 0)
    })
    this.phares = new Mesh(new PlaneGeometry(9, 18).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: lueur, transparent: true, blending: AdditiveBlending, depthWrite: false }))
    this.phares.position.set(0, 0.05, -10.6)
    this.voiture.groupe.add(this.phares)

    const flamme = souder([piece(rond, '#ff7a1a', { z: 0.55, t: [0.26, 0.26, 0.75] }), piece(rond, '#ffe14d', { z: 0.3, t: [0.17, 0.2, 0.48], y: 0.04 })])
    for (const [x, y, z] of this.voiture.echappements) {
      const m = new Mesh(flamme, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }))
      m.position.set(x, y, z)
      this.flammes.push(m)
      this.voiture.groupe.add(m)
    }

    this.bulles = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshLambertMaterial({ transparent: true, opacity: 0.6 }), NB_PARTICULES)
    this.traits = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), NB_TRAITS)
    for (const m of [this.bulles, this.traits]) {
      m.frustumCulled = false
      m.instanceMatrix.setUsage(DynamicDrawUsage)
      scene.add(m)
    }
    const blanc = new Color('#ffffff')
    for (let i = 0; i < NB_PARTICULES; i++) {
      this.bulles.setColorAt(i, blanc)
      this.bulles.setMatrixAt(i, this.matrice.makeScale(0, 0, 0))
    }

    for (let i = 0; i < 5; i++) {
      const e = objetEtoile()
      e.position.set(Math.cos((i / 5) * Math.PI * 2) * 1.3, 0, Math.sin((i / 5) * Math.PI * 2) * 1.3)
      this.etourdi.add(e)
    }
    this.etourdi.visible = false
    scene.add(this.etourdi)

    // --- Le départ ---
    const arche = objetArche(null, '#e8506a')
    this.depart = { objet: arche.groupe, d: 20, arche }
    this.arches.push(this.depart)
    scene.add(arche.groupe)
    for (const cote of [-1, 1]) {
      const t = objetDecor('tribune')
      t.position.x = cote * 8.6
      t.rotation.y = cote > 0 ? 0 : Math.PI
      this.ajouterBord(t, 30)
    }
    this.prochainBord = 40
    // Quelques objets du premier paysage, derrière et à côté du départ.
    const premier = this.decorDe(0)
    for (let d = -12; d < 40; d += 7) for (const cote of [-1, 1] as const) if (!premier.mer || cote < 0) this.ajouterBord(poserAuBord(premier, cote, true), d)
    if (premier.mer) this.ajouterMer(-40, palier * UNITES + 40)

    this.teintes.vers(premier, 1)
  }

  /**
   * Le goudron : un vrai grain en relief, qui brille au soleil rasant, et des plaques plus lisses (mouillées la nuit,
   * gelées dans la neige) où se reflètent la voiture, les obstacles et les lumières du bord.
   */
  private goudronner(m: MeshStandardMaterial): MeshStandardMaterial {
    const avant = m.onBeforeCompile
    m.onBeforeCompile = (s, r) => {
      avant.call(m, s, r)
      Object.assign(s.uniforms, this.reflet.uniformes, { uGrain: { value: imageGrain() }, uParcouru: this.parcouru, uMouille: this.mouille })
      s.vertexShader = 'uniform mat4 uRefletMatrice;\nvarying vec4 vReflet;\nvarying vec2 vSol;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 surLeSol = modelMatrix * vec4(position, 1.0);
        vSol = surLeSol.xz;
        vReflet = uRefletMatrice * surLeSol;`)
      s.fragmentShader = DECODER + 'uniform sampler2D uReflet;\nuniform float uRefletForce;\nuniform float uParcouru;\nuniform float uMouille;\nuniform mediump sampler2DArray uGrain;\nvarying vec4 vReflet;\nvarying vec2 vSol;\nvec4 goudron;\nfloat flaque;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec2 q = vec2(vSol.x, vSol.y - uParcouru);
          goudron = texture(uGrain, vec3(q * 0.5, 4.0));
          float grandes = textureLod(uGrain, vec3(q * vec2(0.05, 0.03125) + 0.21, 2.0), 3.6).r + (goudron.r - 0.5) * 0.06;
          float vibreur = smoothstep(4.45, 4.6, abs(vSol.x));
          flaque = smoothstep(0.58 - 0.12 * uMouille, 0.66 - 0.11 * uMouille, grandes) * (1.0 - vibreur);
          diffuseColor.rgb *= 0.9 + (goudron.r - 0.5) * 0.7 * (1.0 - vibreur);
          diffuseColor.rgb *= 1.0 - flaque * 0.45 * uMouille; // mouillé, le goudron fonce`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(mix(0.6 + (goudron.a - 0.5) * 0.6, 0.34, vibreur) - flaque * 0.4 * uMouille, 0.1, 1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {
            vec2 pente = (goudron.gb * 2.0 - 1.0) * 0.9 * (1.0 - flaque * uMouille) * (1.0 - vibreur) / (1.0 + dot(vViewPosition, vViewPosition) * 0.004);
            normal = normalize(normal - (viewMatrix * vec4(pente.x, 0.0, pente.y, 0.0)).xyz);
          }`)
        .replace('#include <opaque_fragment>', `
          if (uRefletForce > 0.0) {
            vec2 uvR = vReflet.xy / vReflet.w + (goudron.gb - 0.5) * vec2(0.012, 0.03) * (1.0 - 0.8 * flaque);
            vec4 r = textureLod(uReflet, uvR, mix(2.6, 0.6, flaque));
            vec2 b = abs(uvR - 0.5);
            float d = length(vViewPosition);
            float rase = pow(1.0 - saturate(dot(normalize(vNormal), vViewPosition / d)), 2.0);
            // La route tourne au loin : là-bas, le reflet ne tomberait plus en face.
            float ici = (1.0 - smoothstep(20.0, 42.0, d)) * (1.0 - smoothstep(0.44, 0.5, max(b.x, b.y)));
            outgoingLight = mix(outgoingLight, decoder(r.rgb / max(r.a, 0.01)), r.a * ici * (0.1 + rase) * mix(0.04 + 0.43 * uMouille, 0.06 + 0.8 * uMouille, flaque));
          }
          #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'goudron'
    return m
  }

  protected override prechauffer() {
    this.reflet.preparer(this.rendu, this.scene, this.camera)
  }
  protected override simplifier(oui: boolean) {
    this.reflet.eteindre(oui)
  }

  /** Le reflet sur la route : seulement ce qui est assez près pour s'y voir. */
  private refleter() {
    if (!this.enPlace) return
    const caches: Object3D[] = []
    for (const { objet: o } of [...this.bord, ...this.arches]) {
      if (!o.visible || (o.position.z > -48 && !o.userData.longueur)) continue
      o.visible = false
      caches.push(o)
    }
    this.reflet.dessiner(this.rendu, this.scene, this.camera, 0, true)
    for (const o of caches) o.visible = true
  }

  /** Ce qui arrivera sur la route et au bord : tous les obstacles, les rivières, la mer, une arche. */
  protected override echantillons(): Object3D[] {
    this.archeEssai = objetArche('0 m', '#3a8ee6')
    const plat = (m: Material) => {
      const o = new Mesh(new PlaneGeometry(1, 1), m)
      o.receiveShadow = true
      return o
    }
    return [
      this.archeEssai.groupe,
      ...SORTES_OBSTACLES.map(objetObstacle),
      objetEclair(),
      ...[true, false].map((large) => objetTremplin(large, LONGUEUR_TREMPLIN * UNITES, HAUTEUR_TREMPLIN)),
      ...['arbre', 'buisson', 'sapin', 'lampadaire'].map(objetDecor),
      ...Object.values(this.liquides).flatMap(({ fond, reflet }) => [plat(fond), plat(reflet)]),
      plat(this.berge), plat(this.matiereMer), plat(this.matiereEcume),
    ]
  }
  /** Gardée jusqu'à la fin : elle retient le programme des banderoles, que l'on jette quand elles sont passées. */
  private archeEssai: Arche | null = null

  /** Les collines du fond : des versants au soleil et à l'ombre, des forêts, et la brume qui monte de la vallée. */
  private modeler(m: MeshBasicMaterial, rayon: number): MeshBasicMaterial {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uGrain: { value: imageGrain() }, uAir: { value: this.teintes.cielBas }, uSoleil: { value: this.teintes.lumiere } })
      s.vertexShader = 'varying vec3 vMont;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMont = position;')
      s.fragmentShader = 'uniform mediump sampler2DArray uGrain;\nuniform vec3 uAir;\nuniform vec3 uSoleil;\nvarying vec3 vMont;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 q = vec2(atan(vMont.x, -vMont.z) * ${(rayon / 100).toFixed(1)}, vMont.y * 0.012);
        vec4 grand = textureLod(uGrain, vec3(q * vec2(0.32, 0.5), 2.0), 3.0), fin = texture(uGrain, vec3(q * 1.6, 3.0));
        float versant = clamp(0.5 - (grand.g - 0.5) * 3.4 + (grand.b - 0.5) * 2.0, 0.0, 1.0);
        outgoingLight *= mix(vec3(0.66, 0.7, 0.84), uSoleil * 1.12, versant) * (0.86 + 0.3 * fin.r);
        outgoingLight = mix(outgoingLight, uAir, 0.46 * (1.0 - smoothstep(-26.0, 26.0, vMont.y)));
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'collines' + rayon
    return m
  }

  /** Le paysage après la k-ième arche. On les voit tous une fois, dans le désordre, avant d'en revoir un. */
  private decorDe(k: number): Decor {
    while (this.suite.length <= k) {
      const tirage = melanger(DECORS.map((_, i) => i))
      // Jamais deux fois de suite le même, entre deux tirages.
      if (tirage[0] === this.suite.at(-1)) tirage.push(tirage.shift()!)
      this.suite.push(...tirage)
    }
    return DECORS[this.suite[Math.max(0, k)]]
  }

  private ajouterBord(objet: Object3D, d: number) {
    if (!objet.userData.longueur && this.rivieres.some((r) => d > r.d - 4 && d < r.d + r.longueur + 4)) return // rien ne pousse dans l'eau
    this.scene.add(objet)
    this.bord.push({ objet, d })
  }

  protected override dimensionner(l: number, h: number): boolean {
    if (!super.dimensionner(l, h)) return false
    const c = this.camera
    // Écran debout : on ouvre un peu l'angle et on recule, pour toujours voir les 3 files.
    c.fov = l < h ? 58 : 50
    this.recul = Math.max(8.4, 5.5 / (Math.tan((c.fov * Math.PI) / 360) * c.aspect))
    courbure.uDebut.value = this.recul + 5
    return true
  }

  /** Quelle file est sous le doigt ? (x, y) en pixels dans la zone de jeu. */
  fileTouchee(x: number, y: number): number {
    if (this.largeur === 0) return 1
    const cx = (x / this.largeur) * 2 - 1
    const cy = 1 - (y / this.hauteur) * 2
    const ecran = (px: number, pz: number) => courberPoint(this.vec.set(px, 0, pz).applyMatrix4(this.camera.matrixWorldInverse)).applyMatrix4(this.camera.projectionMatrix)
    // On cherche à quelle profondeur de la route correspond la hauteur du doigt.
    // Trop loin, les files sont minuscules : on s'arrête à une distance où elles restent faciles à viser.
    let mieux = 0
    let ecart = Infinity
    for (let z = 3; z >= -30; z -= 0.5) {
      const e = Math.abs(ecran(0, z).y - cy)
      if (e < ecart) [ecart, mieux] = [e, z]
    }
    const demi = (LARGEUR_FILE * FILES) / 2
    const g = ecran(-demi, mieux).x
    const d = ecran(demi, mieux).x
    return Math.max(0, Math.min(FILES - 1, Math.floor(((cx - g) / (d - g)) * FILES)))
  }

  /** Fait apparaître une petite bulle (fumée, poussière, éclat). */
  private souffler(p: Omit<Particule, 'age'>, couleur: Color) {
    const i = this.particules.indexOf(null)
    if (i < 0) return
    this.particules[i] = { ...p, age: 0 }
    this.bulles.setColorAt(i, couleur)
    if (this.bulles.instanceColor) this.bulles.instanceColor.needsUpdate = true
  }

  /** Éclats au moment où l'on touche quelque chose. */
  eclater(file: number, sorte: 'obstacle' | 'turbo') {
    const teintes = sorte === 'turbo' ? ['#ffe14d', '#ffffff', '#ffb52e'] : ['#ffffff', '#d8d2c8', '#ffb52e', '#b9b2a8']
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2
      this.souffler(
        { x: xFile(file), y: 1, z: -1.6, vx: Math.cos(a) * hasard(2, 6), vy: hasard(2, 7), vz: Math.sin(a) * 3 - 3, duree: hasard(0.4, 0.8), taille: hasard(0.12, 0.3), grossit: sorte === 'turbo' ? -0.2 : 0.5 },
        new Color(teintes[i % teintes.length]),
      )
    }
  }

  /** Change de décor, pose ce qui arrive au loin, retire ce qui est passé. */
  private majMonde(d: number, dt: number) {
    const palier = this.palier * UNITES
    const numero = Math.max(0, Math.floor(d / palier))
    this.teintes.vers(this.decorDe(numero), 1 - Math.exp(-dt * 1.6))
    // Le sol : la limite est l'arche la plus proche (devant, ou juste derrière nous).
    const k = Math.floor((d + 60) / palier) // l'arche que l'on voit
    this.frontiere.value = k > 0 ? d - k * palier : -9999
    this.solApres.value.set(this.decorDe(k).sol)
    this.solAvant.value.set(this.decorDe(k - 1).sol)
    // Au-delà de 60 unités l'arche suivante est encore dans la brume : on prépare sa limite dès que possible.
    const suivante = Math.floor((d + VUE + 40) / palier)
    if (suivante > k && d - k * palier > 40) {
      this.frontiere.value = d - suivante * palier
      this.solAvant.value.set(this.decorDe(suivante - 1).sol)
      this.solApres.value.set(this.decorDe(suivante).sol)
    }

    while (this.prochainBord < d + VUE) {
      const ici = this.prochainBord
      const decor = this.decorDe(Math.floor(ici / palier))
      const presArche = Math.abs(ici - Math.round(ici / palier) * palier) < 4 && ici > palier / 2
      for (const cote of [-1, 1] as const) {
        const mer = decor.mer && cote > 0
        if (!presArche && Math.random() < 0.8) this.ajouterBord(poserAuBord(decor, cote, false), ici + hasard(-1.5, 1.5))
        if (!mer && Math.random() < 0.75) this.ajouterBord(poserAuBord(decor, cote, true), ici + hasard(-2, 2))
        if (mer && Math.random() < 0.14) {
          const v = objetDecor('voilier')
          v.position.x = hasard(30, 62)
          v.rotation.y = hasard(-0.5, 0.5)
          this.ajouterBord(v, ici)
        }
      }
      this.prochainBord += 6
    }
    while (this.prochaineArche * palier < d + VUE) {
      const n = this.prochaineArche++
      const couleurs = ['#3a8ee6', '#8e6cef', '#2fb380', '#f0803c']
      const arche = objetArche(this.nomPalier(n), couleurs[(n - 1) % couleurs.length])
      this.arches.push({ objet: arche.groupe, d: n * palier, arche })
      this.scene.add(arche.groupe)
      if (this.decorDe(n).mer) this.ajouterMer(n * palier, palier)
    }

    const derriere = this.recul + 3
    this.bord = this.bord.filter((m) => {
      m.objet.position.z = d - m.d
      const longueur = (m.objet.userData.longueur as number | undefined) ?? 0
      if (m.objet.position.z - longueur < derriere) return true
      this.scene.remove(m.objet)
      if (longueur) (m.objet as Mesh).geometry.dispose()
      return false
    })
    this.arches = this.arches.filter((m) => {
      m.objet.position.z = d - m.d
      if (m.objet.position.z < this.recul - 3) return true
      this.scene.remove(m.objet)
      m.arche.liberer()
      return false
    })
  }

  /** La mer, à droite de la route de la plage. */
  private ajouterMer(d: number, longueur: number) {
    const g = new PlaneGeometry(170, longueur, 10, 70).rotateX(-Math.PI / 2)
    g.translate(85 + 14.5, 0.02, -longueur / 2)
    const mer = new Mesh(g, this.matiereMer)
    const ecume = new Mesh(new PlaneGeometry(1.1, longueur, 1, 70).rotateX(-Math.PI / 2).translate(14.3, 0.05, -longueur / 2), this.matiereEcume)
    mer.add(ecume)
    mer.userData.longueur = longueur
    mer.frustumCulled = ecume.frustumCulled = false
    this.ajouterBord(mer, d)
  }

  /** Une rivière qui traverse tout le paysage, route comprise. */
  private creuserRiviere(d: number, longueur: number): Group {
    const g = new Group()
    const bande = (l: number, z: number, y: number, matiere: MeshLambertMaterial) => {
      const m = new Mesh(new PlaneGeometry(364, l, 40, 3).rotateX(-Math.PI / 2).translate(0, y, z), matiere)
      m.receiveShadow = true
      m.frustumCulled = false
      g.add(m)
    }
    const { fond, reflet } = this.liquides[this.decorDe(Math.floor(d / (this.palier * UNITES))).riviere ?? 'eau']
    bande(longueur, -longueur / 2, 0.05, fond)
    bande(0.35, -0.17, 0.07, reflet)
    bande(0.9, -longueur + 0.45, 0.07, this.berge) // la berge d'en face, que l'on voit de face
    for (let k = 0; k < 7; k++) {
      const m = new Mesh(new PlaneGeometry(hasard(1.4, 3), 0.16).rotateX(-Math.PI / 2).translate(hasard(-12, 12), 0.08, -hasard(0.15, 0.8) * longueur), reflet)
      m.frustumCulled = false
      g.add(m)
    }
    this.rivieres.push({ d, longueur })
    if (this.rivieres.length > 4) this.rivieres.shift()
    this.bord = this.bord.filter((m) => {
      if (m.objet.userData.longueur || m.d < d - 4 || m.d > d + longueur + 4) return true
      this.scene.remove(m.objet)
      return false
    })
    return g
  }

  /** Les roues retouchent la route : de la poussière de chaque côté, et la voiture s'écrase un peu. */
  atterrir(file: number) {
    this.rebond = 1
    for (let i = 0; i < 14; i++) {
      const cote = i % 2 ? 1 : -1
      this.souffler({ x: xFile(file) + cote, y: 0.2, z: hasard(-1.5, 1.5), vx: cote * hasard(1.5, 5), vy: hasard(0.5, 2), vz: 3, duree: 0.5, taille: 0.2, grossit: 0.7 }, new Color('#f3f1ec'))
    }
  }

  private majPiste(e: EtatCourse, d: number) {
    for (const c of e.choses) {
      let o = this.pistes.get(c)
      if (!o) {
        if (c.x * UNITES > d + VUE) continue
        if (c.e === 'riviere') o = this.creuserRiviere(c.x * UNITES, (c.longueur ?? 0.6) * UNITES)
        else if (c.e === 'tremplin' || c.e === 'grandTremplin') o = objetTremplin(c.e === 'grandTremplin', LONGUEUR_TREMPLIN * UNITES, HAUTEUR_TREMPLIN)
        else o = c.e === 'eclair' ? objetEclair() : objetObstacle(c.e)
        o.position.x = xFile(c.file)
        this.pistes.set(c, o)
        this.scene.add(o)
      }
      o.position.z = d - c.x * UNITES
      if (c.sorte === 'turbo') {
        const m = o.children[0]
        m.rotation.y = Math.sin(e.temps * 3) * 0.75 // il se balance : de profil on ne le reconnaîtrait plus
        m.position.y = 1.5 + Math.sin(e.temps * 5) * 0.16
        o.visible = !c.prise
      } else if (c.prise) {
        // L'obstacle touché s'envole en tournant, loin devant.
        const t = c.envol
        o.visible = t < 1
        o.position.set(xFile(c.file) + t * (c.file > 0 ? 7 : -7), t * 9 - t * t * 7, -2.4 - t * 14)
        o.rotation.set(-t * 9, t * 5, t * 4)
      }
    }
    const encore = new Set(e.choses)
    for (const [c, o] of this.pistes) {
      if (encore.has(c) && o.position.z - (c.longueur ?? 0) * UNITES < this.recul + 2) continue
      if (encore.has(c)) {
        o.visible = false
        continue
      }
      this.scene.remove(o)
      if (c.sorte === 'riviere') o.traverse((m) => m instanceof Mesh && m.geometry.dispose())
      this.pistes.delete(c)
    }
  }

  private majVoiture(e: EtatCourse) {
    const { groupe, caisse } = this.voiture
    const x = xFile(e.file)
    const ecart = e.fileVoulue - e.file
    this.penche += (ecart - this.penche) * Math.min(1, e.dt * 14)
    const secousse = e.tremble > 0 ? Math.sin(e.temps * 55) * e.tremble : 0
    const roule = Math.min(1, e.vitesse)
    groupe.position.set(x + secousse * 0.25, e.hauteur, 0)
    // Le nez suit la pente du tremplin, puis la courbe du saut.
    const pente = e.surTremplin ? 0.25 : e.hauteur > 0 ? Math.max(-0.35, Math.min(0.4, e.vy * 0.05)) : 0
    groupe.rotation.x += (pente - groupe.rotation.x) * Math.min(1, e.dt * 12)
    this.rebond = Math.max(0, this.rebond - e.dt * 3.5)
    const ecrase = Math.sin(this.rebond * Math.PI) * 0.16
    caisse.scale.set(1 + ecrase * 0.4, 1 - ecrase, 1)
    groupe.rotation.y = -this.penche * 0.3 + secousse * 0.25
    caisse.rotation.z = this.penche * 0.13 + secousse * 0.12
    // Le nez se lève au turbo, et toute la caisse vibre un peu en roulant.
    const cabre = (e.turbo > 0 ? 0.05 : 0) - (e.tremble > 0 ? 0.08 : 0)
    caisse.rotation.x += (cabre - caisse.rotation.x) * Math.min(1, e.dt * 8)
    caisse.position.y = Math.sin(e.temps * 31) * 0.012 * roule + 0.02
    this.voiture.animer(e.distance * UNITES, -this.penche * 0.45, e.temps)

    this.phares.material.opacity = this.teintes.n.nuit * 0.8
    this.phares.visible = this.teintes.n.nuit > 0.02
    this.flammes.forEach((m, i) => {
      m.visible = e.turbo > 0
      m.scale.set(1, 1, 1.5 + Math.sin(e.temps * 50 + i * 2) * 0.4)
    })

    // Fumée du pot (douce), poussière dans les changements de file, grosse fumée quand c'est fini.
    this.fumee += e.dt * (e.perdu ? 14 : 4 + Math.abs(this.penche) * 40 + (e.turbo > 0 ? 20 : 0))
    while (this.fumee > 1) {
      this.fumee--
      if (e.hauteur > 0.5 && !e.perdu) continue // pas de poussière en l'air
      const [ex, ey, ez] = this.voiture.echappements[Math.floor(Math.random() * this.voiture.echappements.length)]
      if (e.perdu) this.souffler({ x: x + hasard(-0.4, 0.4), y: 1, z: -1.4, vx: hasard(-0.4, 0.4), vy: 2, vz: 0.4, duree: 1.1, taille: 0.2, grossit: 0.6 }, new Color('#8c8f9a'))
      else {
        const glisse = Math.abs(this.penche) > 0.15
        this.souffler(
          { x: x + (glisse ? hasard(-0.9, 0.9) : ex), y: glisse ? 0.15 : ey, z: ez, vx: hasard(-0.4, 0.4), vy: hasard(0.3, 1), vz: 1.5 + e.vitesse * 4, duree: 0.55, taille: glisse ? 0.14 : 0.08, grossit: 0.6 },
          new Color(e.turbo > 0 ? '#ffb347' : '#f3f1ec'),
        )
      }
    }
    this.etourdi.visible = e.perdu
    this.etourdi.position.set(x, 3.1, 0.2)
    this.etourdi.rotation.y = e.temps * 3
  }

  private majEffets(e: EtatCourse) {
    const { matrice } = this
    this.particules.forEach((p, i) => {
      if (!p) return
      p.age += e.dt
      const v = p.age / p.duree
      if (v >= 1) {
        this.particules[i] = null
        this.bulles.setMatrixAt(i, matrice.makeScale(0, 0, 0))
        return
      }
      p.x += p.vx * e.dt
      p.y = Math.max(0.05, p.y + p.vy * e.dt)
      p.z += p.vz * e.dt
      const t = Math.max(0, (p.taille + p.grossit * p.age) * (1 - v * v))
      this.bulles.setMatrixAt(i, matrice.makeScale(t, t, t).setPosition(p.x, p.y, p.z))
    })
    this.bulles.instanceMatrix.needsUpdate = true

    // Traits de vitesse pendant le turbo.
    this.traits.visible = e.turbo > 0
    if (e.turbo > 0) {
      for (let i = 0; i < NB_TRAITS; i++) {
        const a = i * 2.4
        const r = 4.5 + (i % 5) * 0.9
        const z = ((i * 13.7 + e.temps * 95) % 70) - 62
        this.traits.setMatrixAt(i, matrice.makeScale(0.03, 0.03, 2.4).setPosition(Math.cos(a) * r * 1.5, 0.6 + Math.abs(Math.sin(a)) * r * 1.3, z))
      }
      this.traits.instanceMatrix.needsUpdate = true
    }

    const neige = this.teintes.n.neige
    // Sans neige, il reste du pollen dans le soleil, et des lucioles la nuit : l'air se voit, et la vitesse aussi.
    const m = this.flocons.material
    m.opacity = Math.max(neige, 0.55)
    m.size = 0.13 + 0.25 * neige
    m.color.copy(this.teintes.soleil).lerp(this.teintes.flocon, Math.min(1, neige * 1.5))
    {
      const chute = neige * (1 - 1.6 * this.teintes.n.braises) + 0.05 // la neige tombe, les braises montent, le pollen flotte
      const p = this.flocons.geometry.getAttribute('position')
      for (let i = 0; i < NB_FLOCONS; i++) {
        let y = p.getY(i) - e.dt * (2.4 + (i % 3)) * chute
        let z = p.getZ(i) + e.dt * (1 + e.vitesse * UNITES * 0.6)
        if (y < 0) y += 18
        else if (y > 18) y -= 18
        if (z > 10) z -= 60
        p.setXYZ(i, p.getX(i) + Math.sin(e.temps + i) * e.dt * 0.6, y, z)
      }
      p.needsUpdate = true
    }
  }

  private majLumieres(e: EtatCourse) {
    const { teintes: t } = this
    this.brume.color.copy(t.cielBas)
    this.soleil.color.copy(t.lumiere)
    this.soleil.intensity = t.n.force * 1.2
    this.ambiance.color.copy(t.ambiance)
    this.ambiance.intensity = t.n.forceAmbiance * 0.82 // des ombres plus franches : le relief ressort
    this.scene.environmentIntensity = 0.45 - 0.2 * t.n.nuit
    this.astre.material.color.copy(t.soleil)
    this.etoilesCiel.material.opacity = t.n.nuit
    this.nuit.value = t.n.nuit
    this.mouille.value = Math.min(1, t.n.nuit * 0.95 + t.n.neige * (1 - t.n.braises) * 0.4 + 0.12)
    defile.uHaut.value.copy(t.cielHaut)
    defile.uBasCiel.value.copy(t.cielBas)
    defile.uHaies.value.copy(t.collines)
    this.etoilesCiel.visible = t.n.nuit > 0.02
    this.montagnes.forEach((m, i) => {
      m.material.color.copy(t.collines).lerp(t.cielBas, i === 0 ? 0.55 : 0.2)
      m.position.y = -34 * (1 - Math.min(1, t.n.montagnes))
      m.scale.y = Math.max(0.2, t.n.montagnes)
    })
    this.immeubles.material.color.copy(t.collines)
    this.immeubles.position.y = -70 * (1 - t.n.immeubles)
    this.immeubles.visible = t.n.immeubles > 0.02
    // Le volcan et le château sortent de l'horizon quand on arrive dans leur paysage.
    this.grandVolcan.visible = t.n.volcan > 0.02
    this.grandVolcan.position.y = -62 - 230 * (1 - t.n.volcan)
    this.grandChateau.visible = t.n.chateau > 0.02
    this.grandChateau.position.y = -52 - 150 * (1 - t.n.chateau)
    this.attelage.visible = t.n.traineau > 0.02
    const vol = ((e.temps * 0.055) % 1) * 2 - 1 // de droite à gauche, puis on recommence
    const large = this.largeur > this.hauteur // écran couché : on voit moins haut dans le ciel
    this.attelage.scale.setScalar(large ? 3.4 : 5)
    this.attelage.position.set(-vol * 260, (large ? 15 : 36) + Math.sin(e.temps * 0.9) * 3 + (1 - t.n.traineau) * 120, -250)
    this.attelage.rotation.z = Math.cos(e.temps * 0.9) * -0.05
    const nuage = this.nuages[0].material
    nuage.color.copy(t.nuages)
    nuage.emissive.copy(t.nuages)
    for (const n of this.nuages) {
      n.position.x += e.dt * 2.5
      if (n.position.x > 400) n.position.x -= 780
    }
  }

  /** Hauteur de la caméra quand la voiture est au sol. */
  private get oeil(): number {
    return 3 + this.recul * 0.33
  }

  private majCamera(e: EtatCourse, d: number) {
    // De longs virages, à gauche puis à droite, et la route qui plonge doucement au loin.
    const lance = Math.min(1, d / 60)
    const virage = Math.sin(d * 0.0085) * 0.0013 * lance
    courbure.uCote.value = virage
    courbure.uBas.value = 0.0006
    this.fond.rotation.y = -virage * 110

    const c = this.camera
    const x = xFile(e.file)
    const choc = e.tremble > 0 ? Math.sin(e.temps * 70) * e.tremble * 0.5 : 0
    const fov = (this.largeur < this.hauteur ? 58 : 50) + (e.turbo > 0 ? 7 : 0)
    c.fov += (fov - c.fov) * Math.min(1, e.dt * 5)
    c.position.set(x * 0.42 + choc, this.oeil + choc * 0.4 + e.hauteur * 0.3, this.recul)
    this.visee.set(x * 0.3, 0.5 + e.hauteur * 0.35, -7.1 - (this.recul - 8.4) * 0.9)
    c.lookAt(this.visee)
    c.rotateZ(-this.penche * 0.018)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.fond.position.copy(c.position)
  }

  /** Appareil trop lent : plus d'ombres. */
  protected override alleger() {
    this.soleil.castShadow = false
  }

  dessiner(e: EtatCourse, largeur: number, hauteur: number) {
    this.dimensionner(largeur, hauteur)
    const d = e.distance * UNITES
    this.majMonde(d, e.dt)
    this.majPiste(e, d)
    this.majVoiture(e)
    this.majEffets(e)
    this.majLumieres(e)
    this.majCamera(e, d)
    for (const a of this.arches) a.arche.degager(this.oeil)
    this.depart.arche.feux(e.feux)
    // Le motif avance avec la distance (le reste suffit, l'image se répète).
    if (this.route.material.map) this.route.material.map.offset.y = (d / MOTIF_ROUTE) % 1
    this.avance.value = d % FOND_HERBE
    this.parcouru.value = d % 512 // le grain et les flaques se répètent juste à cette longueur
    defile.uDefile.value = d % 1000
    if (this.sol.material.map) this.sol.material.map.offset.y = (d / 14) % 1
    this.finir(e)
  }

  /** Les finitions communes : le décor file un peu flou, la route et ce qui est dessus restent nets. */
  private finir(e: EtatCourse) {
    const f = this.finition
    if (!f) return this.afficher()
    this.fond.updateMatrixWorld()
    this.refleter()
    this.astre.getWorldPosition(f.astre!)
    f.glisse.set(0, 0, e.vitesse * UNITES * e.dt)
    // La route et ses obstacles restent nets jusqu'au bout.
    f.net.set(0, 1, 0, 4.5)
    f.netForme.set(0.75, 0.6, 0.02)
    const { nuit } = this.teintes.n
    f.style.rayons = 0.22 - 0.1 * nuit
    f.style.halo = 0.26 + 0.34 * nuit
    f.style.flou = e.turbo > 0 ? 0.6 : 0.42
    this.afficher()
  }

  override liberer() {
    for (const a of this.arches) a.arche.liberer()
    this.archeEssai?.liberer()
    this.voiture.liberer()
    this.reflet.liberer()
    super.liberer()
  }
}
