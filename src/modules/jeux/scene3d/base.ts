import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  ConeGeometry,
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  Texture,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Object3D,
  type PointsMaterial,
  type WebGLRenderTarget,
} from 'three'
import { imageReflets, type Reflets } from '../../../rendu/ambiance'
import '../../../rendu/douceur'
import { Cadence } from '../../../rendu/cadence'
import { Finition } from '../../../rendu/finition'
import { Rythme } from '../../../rendu/rythme'
import { SANS_REFLET } from '../../../rendu/miroir'
import { demanderProgrammes, toutDessiner, unSeulPassage } from '../../../rendu/preparation'
import { aMarche, JEU_PERDU, quandVisible } from '../../../rendu/reprise'
import { ouvert, ouvre } from '../../../ui/ouverture'
import { imagePeinte, piece, vent } from '../course3d/outils'

/*
 * Ce que partagent le grand saut et la fusée en 3D : la surface de dessin, la matière « jouet »,
 * les particules et la baisse de qualité automatique quand l'appareil est trop lent.
 */

/** Matière des personnages : lisse et un peu brillante, chaque pièce garde sa couleur. */
export function matiereJouet(brillant = 0.45): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: brillant, metalness: 0 })
}

const rond = new IcosahedronGeometry(1, 4)
/** Une boule peinte, étirée selon `t`. La brique de base de tous les personnages. */
export function boule(couleur: string, x: number, y: number, z: number, t: number | [number, number, number], rz = 0, ry = 0, rx = 0): BufferGeometry {
  return piece(rond, couleur, { x, y, z, t, rx, ry, rz })
}

const menu = new SphereGeometry(1, 10, 7)
/** La même, avec 40 fois moins de triangles : pour ce qui reste tout petit à l'écran (pétales, cailloux, champignons). */
export function bille(couleur: string, x: number, y: number, z: number, t: number | [number, number, number], rz = 0): BufferGeometry {
  return piece(menu, couleur, { x, y, z, t, rz })
}

/** Des formes fabriquées une seule fois, la première fois qu'on en a besoin. */
export function reserve(): (cle: string, fabriquer: () => BufferGeometry) => BufferGeometry {
  const formes = new Map<string, BufferGeometry>()
  return (cle, fabriquer) => {
    let g = formes.get(cle)
    if (!g) formes.set(cle, (g = fabriquer()))
    return g
  }
}

/** Un halo tout doux, blanc au milieu et transparent au bord. */
export function imageHalo(): Texture {
  return imagePeinte(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffffffff')
    g.addColorStop(0.25, '#ffffff99')
    g.addColorStop(0.6, '#ffffff22')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}

/** Un éclat d'étoile : un cœur doux et quatre branches fines. */
export function imageEclat(): Texture {
  return imagePeinte(128, 128, (ctx) => {
    const coeur = ctx.createRadialGradient(64, 64, 0, 64, 64, 34)
    ;[[0, 'ff'], [0.18, 'e0'], [0.45, '38'], [1, '00']].forEach(([k, a]) => coeur.addColorStop(k as number, '#ffffff' + a))
    ctx.fillStyle = coeur
    ctx.fillRect(0, 0, 128, 128)
    ctx.globalCompositeOperation = 'lighter'
    for (const [l, h] of [[64, 2.6], [2.6, 64]]) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, '#ffffffd0')
      g.addColorStop(1, '#ffffff00')
      ctx.save()
      ctx.translate(64, 64)
      ctx.scale(l, h)
      ctx.fillStyle = g
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
  })
}

/** Des points de lumière qui scintillent chacun à son rythme, sans rien recalculer. */
export function scintiller(m: PointsMaterial): PointsMaterial {
  m.onBeforeCompile = (s) => {
    s.uniforms.uVent = vent
    s.vertexShader = 'uniform float uVent;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      float graine = fract(sin(position.x * 12.9 + position.z * 4.1) * 437.5);
      vClin = 0.5 + 0.5 * sin(uVent * (1.0 + graine * 3.0) + graine * 40.0);`).replace('void main() {', 'varying float vClin;\nvoid main() {')
    s.fragmentShader = 'varying float vClin;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 0.45 + 0.75 * vClin;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'scintille'
  return m
}

/** Un cône de feu : plein au départ, transparent à la pointe. `sens` : -1 = vers le bas. */
export function formeFlamme(rayon: number, sens: 1 | -1): BufferGeometry {
  const g = new ConeGeometry(rayon, 1, 24, 10, true)
  const p = g.getAttribute('position')
  const c = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) + 0.5 // 0 au départ, 1 à la pointe
    const ventre = 1 + Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.35
    p.setXYZ(i, p.getX(i) * ventre, sens * k, p.getZ(i) * ventre)
    c.set([1, 1, 1, Math.min(1, k * 9 + 0.25) * (1 - k) ** 1.2], i * 4)
  }
  g.setAttribute('color', new BufferAttribute(c, 4))
  return g
}

/** Les nuages : le ventre dans l'ombre, le dessus au soleil, et un bord cotonneux. */
export function ouater(m: MeshLambertMaterial): MeshLambertMaterial {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vHaut;\nvarying vec3 vOeil;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvHaut = normal;\nvOeil = normalize(normalMatrix * normal);')
    s.fragmentShader = 'varying vec3 vHaut;\nvarying vec3 vOeil;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight *= mix(vec3(0.74, 0.8, 0.93), vec3(1.06), smoothstep(-0.75, 0.45, vHaut.y));
      outgoingLight += diffuseColor.rgb * 0.22 * pow(1.0 - saturate(vOeil.z), 2.0) * smoothstep(-0.5, 0.6, vHaut.y);
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'nuage'
  return m
}

/** Une petite goutte ronde : sombre dessous, un point de lumière dessus. Aucune lampe à calculer. */
function mouiller(m: MeshBasicMaterial) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vRond;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRond = position;')
    s.fragmentShader = 'varying vec3 vRond;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 rn = normalize(vRond);
      outgoingLight *= 0.62 + 0.5 * smoothstep(-0.7, 0.8, dot(rn, normalize(vec3(-0.5, 0.8, 0.5))));
      outgoingLight += smoothstep(0.86, 0.97, dot(rn, normalize(vec3(-0.45, 0.6, 0.66)))) * 0.8;
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'goutte'
}

interface Particule {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  duree: number
  taille: number
  grossit: number
  gravite?: number
  age: number
}

/** Des petites boules (ou des points de lumière, vus de face) qui s'envolent puis disparaissent : poussière, étincelles, fumée. */
export class Particules {
  readonly mesh: InstancedMesh<BufferGeometry, MeshBasicMaterial>
  private liste: (Particule | null)[]
  private matrice = new Matrix4()
  private couleur = new Color()

  /** `goutte` : des boules mouillées, avec du volume et un reflet (jus, éclats), au lieu d'un rond uni. */
  constructor(nombre: number, lumineuses: boolean, opacite: number, goutte = false) {
    this.liste = Array.from({ length: nombre }, () => null)
    this.mesh = new InstancedMesh(
      lumineuses ? new PlaneGeometry(5, 5) : new IcosahedronGeometry(1, 1),
      new MeshBasicMaterial({ transparent: true, opacity: opacite, depthWrite: false, ...(lumineuses ? { map: imageHalo(), blending: AdditiveBlending } : {}) }),
      nombre,
    )
    if (goutte) mouiller(this.mesh.material)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.matrice.makeScale(0, 0, 0)
    for (let i = 0; i < nombre; i++) {
      this.mesh.setMatrixAt(i, this.matrice)
      this.mesh.setColorAt(i, this.couleur)
    }
  }

  lancer(p: Omit<Particule, 'age'>, couleur: string) {
    const i = this.liste.indexOf(null)
    if (i < 0) return
    this.liste[i] = { ...p, age: 0 }
    this.mesh.setColorAt(i, this.couleur.set(couleur))
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }

  /** `glisse` : le décor avance vers la gauche, la poussière reste derrière. */
  animer(dt: number, glisse = 0) {
    this.liste.forEach((p, i) => {
      if (!p) return
      p.age += dt
      const v = p.age / p.duree
      if (v >= 1) {
        this.liste[i] = null
        this.mesh.setMatrixAt(i, this.matrice.makeScale(0, 0, 0))
        return
      }
      p.vy -= (p.gravite ?? 0) * dt
      p.x += (p.vx - glisse) * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const t = Math.max(0, (p.taille + p.grossit * p.age) * (1 - v * v))
      this.mesh.setMatrixAt(i, this.matrice.makeScale(t, t, t).setPosition(p.x, p.y, p.z))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

/**
 * Ce que l'appareil supporte, trouvé pendant la visite et oublié en quittant l'app. `simple` : sans les reflets, les creux
 * ni les rayons ; `sobre` : sans les ombres mobiles non plus. 1,6 au départ : à l'œil, la même netteté que 2 pour un tiers
 * de calcul en moins. Les jeux, plus légers, ont leur propre réglage : ils ne perdent rien si l'appartement a ralenti.
 */
interface ReglageAppareil {
  finesse: number
  sobre: boolean
  simple: boolean
}
export const reglage: ReglageAppareil = { finesse: 1.6, sobre: false, simple: false }
export const reglageJeux: ReglageAppareil = { finesse: 1.6, sobre: false, simple: false }

/** Le ciel que reflètent les objets des jeux, quand la scène n'en donne pas un à elle. */
export const CIEL_JEUX: Reflets = { haut: '#7fbcf5', horizon: '#fff6e6', sol: '#b5a888', soleil: '#fff0cf', eclat: 16, direction: new Vector3(-0.55, 0.62, 0.5), fenetres: 0 }

/** Une surface 3D prête à l'emploi. Toujours appeler liberer() : iOS n'en autorise que quelques-unes à la fois. */
export class Monde3D {
  readonly toile = document.createElement('canvas')
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  protected rendu: WebGLRenderer
  /** Contours, creux, rayons, halo, flou de mouvement et couleurs : absent sur un appareil qui ne sait pas le faire. */
  protected finition: Finition | null
  protected largeur = 0
  protected hauteur = 0
  private finesse: number
  /** Le réglage trouvé pour cet appareil est gardé d'un lieu à l'autre, et d'un jeu à l'autre. */
  private reglage: ReglageAppareil
  private etat: 'neuf' | 'attend' | 'chaud' | 'pret' | 'perdu' = 'neuf'
  private cadence = new Cadence({ essayer: (finesse) => this.essayer(finesse), retablir: () => this.retablir(), baisser: () => this.baisser() })
  private ciel3d: WebGLRenderTarget | null = null
  private annulerAttente = () => {}
  private quitte = false

  /** `reflets` : le ciel qui éclaire un jeu ; l'appartement et les mondes règlent le leur eux-mêmes (src/rendu/). */
  constructor(angle: number, ambiance: number, ombres: boolean, reflets: Reflets | null = CIEL_JEUX) {
    this.camera = new PerspectiveCamera(angle, 1, 0.5, 900)
    this.camera.layers.enable(SANS_REFLET)
    const fini = Finition.possible()
    this.rendu = new WebGLRenderer({ canvas: this.toile, antialias: !fini, powerPreference: 'high-performance' })
    this.finition = fini ? new Finition(this.rendu) : null
    // Relire les messages de la carte graphique la fait attendre, surtout sur iPhone : utile seulement en développement.
    this.rendu.debug.checkShaderErrors = import.meta.env.DEV
    this.rendu.shadowMap.enabled = ombres
    this.rendu.shadowMap.type = PCFShadowMap
    this.toile.className = 'jx-canvas'
    ouvre(this)
    this.toile.style.opacity = '0'
    this.reglage = reflets ? reglageJeux : reglage
    this.finesse = Math.min(window.devicePixelRatio || 1, this.reglage.finesse)
    if (this.reglage.simple) this.finition?.alleger()
    if (!reflets) return
    this.refaireCiel(reflets)
    this.scene.environmentIntensity = ambiance
    // L'appartement et les mondes se refont en entier (rendu/reprise.ts). Un jeu, lui, garde sa partie : le temps s'arrête
    // (`enPlace`), puis reprend quand iOS rend la surface. S'il ne la rend pas, on rouvre le jeu (Jeux.tsx).
    this.toile.addEventListener('webglcontextlost', () => {
      if (this.quitte) return
      this.etat = 'perdu'
      this.annulerAttente()
      this.annulerAttente = quandVisible(() => window.dispatchEvent(new Event(JEU_PERDU)), 2500)
    })
    this.toile.addEventListener('webglcontextrestored', () => {
      this.annulerAttente()
      this.refaireCiel(reflets)
      this.etat = 'neuf'
    })
  }

  private refaireCiel(reflets: Reflets) {
    this.ciel3d = imageReflets(this.rendu, reflets)
    this.scene.environment = this.ciel3d.texture
  }

  /** `d` : la distance de la caméra à ce qu'elle regarde. Plus rien ne se dessine tout contre l'objectif,
      et les surfaces presque collées (moulures, vitres, voiles) ne clignotent plus au loin. */
  protected viserA(d: number) {
    const pres = Math.min(3, Math.max(0.5, d * 0.13))
    if (Math.abs(pres - this.camera.near) < 0.05) return
    this.camera.near = pres
    this.camera.updateProjectionMatrix()
  }

  /** Adapte la surface à l'écran ; vrai si la taille a changé. */
  protected dimensionner(l: number, h: number): boolean {
    if (l === this.largeur && h === this.hauteur) return false
    this.largeur = l
    this.hauteur = h
    this.finesse = Finition.finesse(this.finesse, l, h)
    this.rendu.setPixelRatio(this.finesse)
    this.rendu.setSize(l, h, false)
    this.camera.aspect = l / h
    this.camera.updateProjectionMatrix()
    return true
  }

  /** Faux pendant la courte préparation du début : le jeu attend, rien n'est encore à l'écran. */
  get enPlace() {
    return this.etat === 'pret'
  }

  protected afficher() {
    if (this.etat !== 'pret' && !this.toutPreparer()) return
    if (this.finition) this.finition.afficher(this.scene, this.camera)
    else this.rendu.render(this.scene, this.camera)
    if (this.images < 60) this.cadence.passer()
    else this.cadence.image()
    this.vueBouge = this.camera.position.distanceTo(this.vueAvant) > 0.004 || this.camera.quaternion.angleTo(this.sensAvant) > 0.0004
    this.vueAvant.copy(this.camera.position)
    this.sensAvant.copy(this.camera.quaternion)
  }

  // ---------- Le rythme (rendu/rythme.ts) ----------
  private vueBouge = false
  private vueAvant = new Vector3()
  private sensAvant = new Quaternion()
  private images = 60

  /** L'enfant marche : au bord d'une pièce, la caméra ne le suit pas. */
  protected get enMarche(): boolean {
    return false
  }
  /** Une activité est en cours : l'image reste vive plus longtemps après un toucher. */
  protected get enJeu(): boolean {
    return false
  }

  /** Combien d'images par seconde il faut en ce moment. À demander à chaque passage, avant `image()`. */
  rythme(): number {
    this.images = this.etat !== 'pret' || this.cadence.enEssai ? 60 : Rythme.voulu(this.vueBouge || this.enMarche, this.enJeu)
    return this.images
  }

  // ---------- La préparation ----------
  /** Ce qui n'existe pas encore dans la scène mais arrivera en jouant : un exemplaire de chaque matière. */
  protected echantillons(): Object3D[] {
    return []
  }
  /** Ce qui se dessine à part (les reflets), une fois. */
  protected prechauffer() {}

  /** Tout est fabriqué à l'ouverture, pour que rien ne se fige ensuite. Vrai quand c'est fini. */
  private toutPreparer(): boolean {
    if (this.etat === 'attend' || this.etat === 'perdu') return false
    const cible = this.finition?.image ?? null
    const essais = this.etat === 'neuf' ? this.echantillons() : this.exemples
    if (this.etat === 'neuf') {
      this.etat = 'attend'
      this.exemples = essais
      if (essais.length) this.scene.add(...essais)
      unSeulPassage(this.scene)
      this.finition?.dimensionner()
      const suite = () => {
        if (this.etat === 'attend') this.etat = 'chaud'
      }
      demanderProgrammes(this.rendu, this.scene, this.camera, cible).then(suite, suite)
      if (essais.length) this.scene.remove(...essais)
      return false
    }
    if (essais.length) this.scene.add(...essais)
    toutDessiner(this.rendu, this.scene, this.camera, cible)
    this.prechauffer()
    if (essais.length) this.scene.remove(...essais)
    this.exemples = []
    this.finition?.preparer(this.camera)
    this.rendu.shadowMap.needsUpdate = true
    this.etat = 'pret'
    this.toile.style.opacity = '1' // d'un coup : c'est l'écran d'attente, posé dessus, qui s'efface en douceur
    ouvert(this)
    aMarche()
    return true
  }
  private exemples: Object3D[] = []

  // ---------- La vitesse ----------
  /** Un instant avec l'image la plus légère, pour savoir si c'est bien le calcul qui ralentit. */
  private essayer(finesse: boolean) {
    this.finition?.alleger()
    this.simplifier(true)
    if (finesse || this.reglage.simple) this.rendu.setPixelRatio(1)
  }

  private retablir() {
    const { simple } = this.reglage
    if (!simple) this.finition?.retablir()
    this.simplifier(simple)
    this.rendu.setPixelRatio(this.finesse)
  }

  /** D'abord les finitions les plus lourdes : la netteté ne change pas. Ensuite un peu moins fin, plutôt que de saccader. */
  private baisser() {
    const r = this.reglage
    if (this.finition && !r.simple) {
      r.simple = true
      this.finition.alleger()
      this.simplifier(true)
      return
    }
    if (!r.sobre) {
      r.sobre = true
      this.alleger()
    }
    if (this.finesse <= 1) return
    r.finesse = this.finesse = Math.max(1, this.finesse - 0.35)
    this.rendu.setPixelRatio(this.finesse)
  }

  /** L'appareil peine un peu : enlever les reflets du décor, ou les remettre. */
  protected simplifier(_oui: boolean) {}

  /** Appareil trop lent : ce qu'on peut enlever sans que cela se voie beaucoup. */
  protected alleger() {}

  liberer() {
    ouvert(this)
    this.quitte = true
    this.annulerAttente()
    this.etat = 'attend'
    this.ciel3d?.dispose()
    this.finition?.liberer()
    this.rendu.dispose()
    this.rendu.forceContextLoss()
    this.toile.remove()
  }
}
