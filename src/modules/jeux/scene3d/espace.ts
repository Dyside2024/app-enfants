import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { auHasard, hasard, imagePeinte } from '../course3d/outils'
import { BOSS, type Boss, type Monstre } from '../vagues'
import { pelage, teteAnimal } from './animaux'
import { Monde3D, Particules, formeFlamme, imageEclat, imageHalo, scintiller } from './base'
import { formeBonus, formeBoss, formeCoeur, formeMonstre, formeRocher, formeSoucoupe, formesFusee, type SorteBonus } from './monstres'
import { STYLE } from '../../../rendu/finition'
import { imageCalculee, matiereGrain, nuances } from './textures'

/*
 * L'espace en 3D du jeu de la fusée. Fusee.tsx garde les règles (tirs, chocs, vagues, cœurs) ; ici on montre.
 * Repère : le terrain fait 100 unités de large, x vers la droite et y vers le bas comme dans les règles ;
 * `haut` est sa hauteur. Le jeu se passe en z = 0, le ciel est derrière.
 */

export interface Mobile {
  x: number
  y: number
}
/** Un bonus qui tombe, à attraper avec la fusée. */
export interface BonusVu extends Mobile {
  e: SorteBonus
}
const COULEUR_BONUS: Record<SorteBonus, string> = { triple: '#ffb02e', rapide: '#ffe14d', bouclier: '#4db4ff' }

export interface EtatEspace {
  dt: number
  temps: number
  /** Taille d'une unité du terrain en pixels, hauteur du terrain, et place du terrain dans l'écran entier (pixels). */
  u: number
  haut: number
  decalageY: number
  vague: number
  fusee: Mobile
  hautFusee: number
  tire: boolean
  triple: boolean
  clignote: number
  /** Secondes depuis la fin de la partie (-1 = en jeu). */
  perdu: number
  monstres: Monstre[]
  tailleMonstre: number
  boss: Boss | null
  tailleBoss: number
  soucoupe: Mobile | null
  missiles: (Mobile & { vx: number })[]
  vitesseMissile: number
  boules: (Mobile & { feu: boolean })[]
  rochers: (Mobile & { taille: number; angle: number })[]
  bonus: BonusVu[]
  /** La fusée est dans une bulle qui la protège d'un choc. */
  protege: boolean
  rapide: boolean
  /** Entre deux vagues, on file à toute vitesse. */
  hyper: boolean
}

/** Les couleurs du ciel : une ambiance par groupe de 5 vagues, qui se termine par un boss. */
const CIELS = [
  { fond: '#0d0b2e', a: '#6a3fc4', b: '#1f6fd6' },
  { fond: '#081c30', a: '#12a594', b: '#2f56d6' },
  { fond: '#260a2c', a: '#e04a8c', b: '#7a35d0' },
  { fond: '#26120a', a: '#e8752e', b: '#b5316e' },
]
const BLANC = new Color('#ffffff')
const formeBulle = new SphereGeometry(1.2, 28, 20)
const NB_MISSILES = 60
const NB_BOULES = 50
const NB_TRAITS = 46
const COULEURS_MONSTRE: Record<string, string[]> = {
  '👾': ['#b478ff', '#e3c4ff'], '👽': ['#7be08a', '#d2ffc9'], '👻': ['#ffffff', '#d5c8ff'], '🤖': ['#8fc4ff', '#ffb35c'], '🐙': ['#ff7a59', '#ffd0b0'],
}

/** Une coque laquée : le ciel coloré de l'espace et l'éclat du soleil glissent dessus quand la fusée penche. */
function laquer(m: MeshStandardMaterial): MeshStandardMaterial {
  const [avant, cle] = [m.onBeforeCompile, m.customProgramCacheKey]
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r)
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
      vec3 vers = normalize(vViewPosition);
      vec3 re = reflect(-vers, normal);
      float rase = 0.14 + 0.86 * pow(1.0 - saturate(dot(normal, vers)), 3.0);
      vec3 vu = mix(vec3(0.16, 0.08, 0.4), vec3(0.62, 0.5, 1.0), smoothstep(-0.7, 0.8, re.y));
      vu += vec3(1.0, 0.95, 0.85) * (smoothstep(0.1, 0.16, re.x + 0.62) * smoothstep(0.34, 0.28, re.x + 0.62)) * smoothstep(-0.2, 0.3, re.y); // la longue fenêtre de lumière d'un studio
      outgoingLight = mix(outgoingLight, vu, rase * 0.8);
    }
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'laque' + cle.call(m)
  return m
}

interface Eclat {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>
  age: number
  taille: number
}
interface MonstreVu {
  objet: Group
  bulle: Mesh
  phase: number
}

export class SceneEspace extends Monde3D {
  private ciel: ShaderMaterial
  private cibles = CIELS.map((c) => ({ fond: new Color(c.fond), a: new Color(c.a), b: new Color(c.b) }))
  private etoiles: Points<BufferGeometry, PointsMaterial>[] = []
  private astres: Group[] = []
  private matiere = matiereGrain('peau', { echelle: 0.8, force: 0.13, relief: 0.1, mat: 0.4 })
  private matiereMetal = matiereGrain('metal', { echelle: 0.7, force: 0.22, relief: 0.1, mat: 0.3, metal: 0.25 })
  private matierePierre = matiereGrain('pierre', { echelle: 0.75, force: 0.5, relief: 0.55, mat: 0.92 })
  private matieresBoss = {
    ecaille: matiereGrain('ecaille', { echelle: 0.75, force: 0.32, relief: 0.6, mat: 0.42 }),
    peau: matiereGrain('peau', { echelle: 1, force: 0.2, relief: 0.35, mat: 0.42 }),
  }
  private bonus = new Map<BonusVu, Group>()
  private bulleFusee: Mesh
  private traits: InstancedMesh
  private hyper = 0
  private recule = 0
  private halo = imageHalo()
  private fusee = new Group()
  private coque: MeshStandardMaterial
  private coqueCouleur: MeshStandardMaterial
  private flammes: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private lueurMoteur: Mesh<PlaneGeometry, MeshBasicMaterial>
  private tete: Mesh
  private bouche: Mesh<PlaneGeometry, MeshBasicMaterial>
  private monstres = new Map<Monstre, MonstreVu>()
  private rochers = new Map<object, Mesh>()
  private boss: { de: Boss; objet: Mesh; colere: Mesh<PlaneGeometry, MeshBasicMaterial> } | null = null
  private soucoupe = new Group()
  private missiles: InstancedMesh
  private boules: InstancedMesh
  private halos: InstancedMesh
  private eclats: Eclat[] = []
  private eclairsLibres: Eclat['mesh'][] = []
  private formeEclair = new PlaneGeometry(1, 1)
  private formeOnde = new RingGeometry(0.455, 0.5, 64)
  private enAttente: { dans: number; faire: () => void }[] = []
  private etincelles = new Particules(170, true, 1)
  private debris = new Particules(110, false, 1)
  private coeur: Mesh
  private ageCoeur = 9
  private placeCoeur = { x: 0, y: 0 }
  private matiereBulle: ShaderMaterial
  private lampe = new PointLight('#ffffff', 0, 70, 1.2)
  /** Le feu du moteur éclaire la coque, les rochers et les monstres tout proches. */
  private moteur = new PointLight('#ff8a3a', 0, 46, 1.3)
  /** Le soleil de ce coin de l'espace, tout en haut à gauche : ses rayons passent entre les monstres. */
  private lieuSoleil = new Vector3()
  private soleilVu = new Group()
  private contre = new DirectionalLight('#8f9bff', 4.2)
  private eclat = imageEclat()
  private comete = 5
  private secousse = 0
  private vitesseX = 0
  private xAvant = 50
  private recul = 0
  private reste = 0
  private haut = 100
  private defile = 0
  private couleur: Color
  private or = new Color('#ffb400') // la fusée devient dorée avec les trois missiles
  private matrice = new Matrix4()
  private tour = new Quaternion()
  private pos = new Vector3()
  private ech = new Vector3()
  private axe = new Vector3(0, 0, 1)

  constructor(avatar: string, couleur: string) {
    super(32, 0.48, true, { haut: '#5a4be0', horizon: '#c9b6ff', sol: '#3a2a86', soleil: '#fff1d6', eclat: 18, direction: new Vector3(-50, 66, 62), fenetres: 0 })
    const { scene } = this
    // Dans l'espace, ce qui brille déborde beaucoup : moteurs, tirs, étoiles.
    if (this.finition) this.finition.style = { ...STYLE, creux: 0.75, rayonCreux: 3.2, halo: 0.7, rayons: 0.2, couleurRayons: [1, 0.8, 0.58], flou: 0.45, contraste: 0.24, saturation: 1.06, ombres: [0, -0.002, 0.016], clairs: [0.004, 0.002, 0] }
    if (this.finition) this.finition.astre = this.lieuSoleil
    this.couleur = new Color(couleur)
    const soleil = new DirectionalLight('#ffeccd', 4.1)
    soleil.position.set(-50, 66, 62)
    // Les ailes, les cornes et les ailerons font de l'ombre sur le corps, et les monstres les uns sur les autres.
    soleil.castShadow = true
    soleil.shadow.mapSize.set(2048, 2048)
    Object.assign(soleil.shadow.camera, { left: -85, right: 85, top: 95, bottom: -95, near: 5, far: 230 })
    soleil.shadow.bias = -0.001
    soleil.shadow.normalBias = 0.14
    soleil.shadow.radius = 2
    const contre = this.contre
    contre.position.set(50, -30, -40)
    scene.add(soleil, contre, this.moteur, new HemisphereLight('#c3ccff', '#5a3f9c', 0.42), this.lampe)

    // --- Le ciel : des nuages de gaz colorés qui bougent doucement ---
    this.ciel = new ShaderMaterial({
      uniforms: { t: { value: 0 }, forme: { value: 1 }, fond: { value: this.cibles[0].fond.clone() }, a: { value: this.cibles[0].a.clone() }, b: { value: this.cibles[0].b.clone() }, danger: { value: 0 } },
      vertexShader: 'varying vec2 vP;\nvoid main() { vP = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform float t; uniform float forme; uniform float danger; uniform vec3 fond; uniform vec3 a; uniform vec3 b; varying vec2 vP;
        float alea(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
        float gaz(vec2 p) { return bruit(p) * 0.52 + bruit(p * 2.1 + 7.0) * 0.27 + bruit(p * 4.3 + 3.0) * 0.14 + bruit(p * 8.7) * 0.07; }
        void main() {
          vec2 p = vec2(vP.x * forme, vP.y) * 2.4 + vec2(3.0, t * 0.035);
          float n1 = gaz(p + gaz(p * 0.8 + t * 0.01));
          float n2 = gaz(p * 0.9 + 11.0);
          float g1 = smoothstep(0.42, 0.85, n1);
          float g2 = smoothstep(0.45, 0.88, n2);
          vec3 c = fond * (0.55 + 0.45 * vP.y) + a * g1 * 0.34 + b * g2 * 0.3;
          // Des filaments plus clairs dans le gaz, et des creux de poussière sombre : le ciel a de la profondeur.
          float fil = 1.0 - abs(n1 * 0.7 + n2 * 0.3 - 0.56) * 2.0;
          c += (a * 0.7 + b * 0.5 + 0.08) * pow(fil, 7.0) * 0.26;
          // Le gaz est éclairé par le soleil, du même côté que les monstres : on voit ses volutes en relief.
          float volute = n1 - gaz(p + gaz(p * 0.8 + t * 0.01) + vec2(-0.09, 0.09));
          c += (a * 0.8 + vec3(0.5, 0.42, 0.36)) * clamp(volute * 3.0, -0.12, 0.5) * g1 * 0.42;
          float s = length((vP - vec2(0.03, 0.93)) * vec2(forme, 1.0));
          c += vec3(1.0, 0.72, 0.46) * (0.13 * exp(-s * 2.6) + 0.2 * exp(-s * 8.0));
          c *= 1.0 - 0.45 * smoothstep(0.52, 0.34, n1 * 0.5 + n2 * 0.5);
          // Une fine poussière d'étoiles, plus serrée dans les nuages.
          vec2 q = p * 46.0;
          float h = alea(floor(q));
          float point = smoothstep(0.32, 0.0, length(fract(q) - 0.25 - 0.5 * vec2(fract(h * 57.0), fract(h * 91.0))));
          c += point * step(0.965 - 0.07 * g1, h) * (0.08 + 0.3 * fract(h * 130.0)) * (0.7 + 0.3 * sin(t * 2.0 + h * 90.0));
          c = mix(c, c * vec3(1.5, 0.55, 0.6) + vec3(0.05, 0.0, 0.0), danger * (0.55 + 0.25 * sin(t * 3.0)));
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

    // Trois couches d'étoiles, qui descendent plus ou moins vite.
    for (const [i, [n, taille, z]] of ([[260, 1.1, -190], [150, 1.7, -120], [44, 5.2, -60]] as const).entries()) {
      const p = new Float32Array(n * 3)
      const c = new Float32Array(n * 3)
      for (let k = 0; k < n; k++) {
        p.set([hasard(-1, 1) * (190 - i * 35), hasard(-1, 1) * 170, z + hasard(-12, 12)], k * 3)
        this.couleurAlea().toArray(c, k * 3)
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(p, 3))
      g.setAttribute('color', new BufferAttribute(c, 3))
      const m = new Points(g, scintiller(new PointsMaterial({ size: taille * 2.2, map: i === 2 ? this.eclat : this.halo, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false })))
      m.frustumCulled = false
      m.renderOrder = -15
      this.etoiles.push(m)
      scene.add(m)
    }
    this.poserAstres()
    // Le soleil : un disque blanc, sa couronne et ses longues branches.
    for (const [couleur, t, map] of [['#fff3d6', 26, this.halo], ['#a8602c', 62, this.halo], ['#c9a06a', 84, this.eclat]] as const) {
      const m = new Mesh(new PlaneGeometry(t, t), new MeshBasicMaterial({ map, color: couleur, transparent: true, blending: AdditiveBlending, depthWrite: false }))
      m.renderOrder = -18
      this.soleilVu.add(m)
    }
    scene.add(this.soleilVu)

    // --- La fusée ---
    this.coque = laquer(matiereGrain('metal', { echelle: 0.5, force: 0.16, relief: 0.14, mat: 0.2, metal: 0.25 }))
    this.coqueCouleur = laquer(matiereGrain('metal', { echelle: 0.5, force: 0.2, relief: 0.14, mat: 0.18, metal: 0.4 }))
    const f = formesFusee()
    const verre = new Mesh(new SphereGeometry(0.37, 24, 16), new MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }))
    verre.position.set(0, 0.06, 0.42)
    verre.scale.z = 0.62
    this.tete = new Mesh(teteAnimal(avatar), pelage(avatar))
    this.tete.position.set(0, 0.02, 0.44)
    this.tete.scale.set(0.46, 0.46, 0.3)
    const corps = [new Mesh(f.blanc, this.coque), new Mesh(f.couleur, this.coqueCouleur)]
    for (const m of corps) m.castShadow = m.receiveShadow = true
    this.fusee.add(...corps, this.tete, verre)
    const flamme = formeFlamme(0.24, -1)
    for (const [c, l] of [['#ff6a1f', 1], ['#ffb02e', 0.72], ['#fff6c4', 0.42]] as const) {
      const m = new Mesh(flamme, new MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
      m.position.y = -0.92
      m.scale.x = m.scale.z = l
      this.flammes.push(m)
      this.fusee.add(m)
    }
    this.lueurMoteur = this.lueur('#ff8a2a', 2.2)
    this.lueurMoteur.position.set(0, -1.15, -0.2)
    this.bouche = this.lueur('#fff3b0', 1.1)
    this.bouche.position.set(0, 1.15, 0.2)
    this.fusee.add(this.lueurMoteur, this.bouche)
    scene.add(this.fusee)

    // --- La soucoupe ---
    const s = new Mesh(formeSoucoupe(), this.matiere)
    s.rotation.x = 0.35
    const l = this.lueur('#ffe45c', 3.4)
    l.position.z = -1
    this.soucoupe.add(s, l)
    scene.add(this.soucoupe)

    // --- Tirs ---
    const instances = (g: BufferGeometry, m: MeshBasicMaterial, n: number, ordre: number) => {
      const i = new InstancedMesh(g, m, n)
      i.frustumCulled = false
      i.renderOrder = ordre
      for (let k = 0; k < n; k++) i.setColorAt(k, new Color('#ffffff'))
      scene.add(i)
      return i
    }
    const additif = (o: object = {}) => new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, ...o })
    this.halos = instances(new PlaneGeometry(1, 1), additif({ map: this.halo }), NB_MISSILES + NB_BOULES, 4)
    this.missiles = instances(new SphereGeometry(1, 12, 10), new MeshBasicMaterial(), NB_MISSILES, 5)
    this.boules = instances(new IcosahedronGeometry(1, 2), new MeshBasicMaterial(), NB_BOULES, 5)

    // Le bouclier : une bulle qui brille sur les bords.
    this.matiereBulle = new ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY;\nvoid main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vY = position.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float t; varying vec3 vN; varying vec3 vV; varying float vY;\nvoid main() { float bord = pow(1.0 - abs(dot(vN, vV)), 2.0); float onde = 0.12 * smoothstep(0.85, 1.0, sin(vY * 6.0 - t * 4.0)); gl_FragColor = vec4(0.42, 0.85, 1.0, bord * 0.95 + 0.13 + onde); }',
      transparent: true,
      depthWrite: false,
    })
    this.bulleFusee = new Mesh(formeBulle, this.matiereBulle)
    this.bulleFusee.renderOrder = 6
    // Les traits de lumière quand on file vers la vague suivante.
    this.traits = instances(new PlaneGeometry(1, 1), additif({ map: this.halo }), NB_TRAITS, 1)
    scene.add(this.bulleFusee)
    this.coeur = new Mesh(formeCoeur(), this.matiere)
    scene.add(this.coeur, this.etincelles.mesh, this.debris.mesh)
    this.etincelles.mesh.renderOrder = 6
  }

  private couleurAlea(): Color {
    return new Color(auHasard(['#ffffff', '#ffffff', '#cfe0ff', '#ffe9c4', '#ffd0ec'])).multiplyScalar(hasard(0.45, 1))
  }

  private lueur(couleur: string, taille: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
    return new Mesh(new PlaneGeometry(taille, taille), new MeshBasicMaterial({ map: this.halo, color: couleur, transparent: true, blending: AdditiveBlending, depthWrite: false }))
  }

  /** Les planètes du fond : une à anneaux, une lune et une planète bleue, qui passent très lentement. */
  private poserAstres() {
    // Assombries : elles restent au fond, on ne les prend pas pour des rochers.
    const matiere = (point: (u: number, v: number) => [number, number, number], air: string) => {
      const m = new MeshStandardMaterial({ map: imageCalculee(512, 256, (u, v) => [...point(u, v), 255]), color: '#a5a1c6', roughness: 0.9 })
      // Une fine couche d'air brille au bord, du côté du soleil.
      m.onBeforeCompile = (s) => {
        s.uniforms.uAir = { value: new Color(air) }
        s.fragmentShader = 'uniform vec3 uAir;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
          float jour = smoothstep(-0.25, 0.55, dot(normalize(vNormal), normalize(vec3(-0.6, 0.66, 0.3))));
          outgoingLight *= 0.2 + 1.15 * jour; // une vraie nuit de l'autre côté
          float bordAir = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
          outgoingLight += uAir * bordAir * (0.12 + 0.75 * smoothstep(-0.3, 0.7, dot(normalize(vNormal), normalize(vec3(-0.5, 0.66, 0.5)))));
          #include <opaque_fragment>`)
      }
      m.customProgramCacheKey = () => 'planete'
      return m
    }
    const sphere = new SphereGeometry(1, 48, 32)
    const melange = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * Math.max(0, Math.min(1, k))) as [number, number, number]
    // Des bandes de nuages qui tourbillonnent, et une grande tache.
    const rayee = new Mesh(sphere, matiere((u, v) => {
      const onde = v + (nuances(u, v, 6, 10, 41, 4) - 0.5) * 0.09
      const bande = 0.5 + 0.5 * Math.sin(onde * 46) * Math.sin(onde * 17 + 1)
      const tache = Math.hypot((u - 0.3) * 5, (v - 0.62) * 11)
      const c = melange([226, 124, 72], [255, 222, 170], bande + (nuances(u, v, 12, 40, 42, 3) - 0.5) * 0.5)
      return tache < 1 ? melange([190, 70, 44], c, tache ** 3) : c
    }, '#ffb27a'))
    const anneau = new Mesh(new RingGeometry(1.35, 2.15, 80, 1), new MeshBasicMaterial({
      color: '#8f8ab0',
      side: DoubleSide, transparent: true, depthWrite: false,
      map: imagePeinte(256, 256, (ctx) => {
        for (let r = 78; r < 128; r += 1) {
          ctx.strokeStyle = r % 2 ? '#ffe0aa' : '#ffcfaa'
          ctx.globalAlpha = r % 13 < 2 ? 0.08 : 0.35 + ((r * 5) % 7) * 0.07
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(128, 128, r, 0, 7)
          ctx.stroke()
        }
      }),
    }))
    anneau.rotation.x = -1.25
    const crateres = Array.from({ length: 34 }, (_, i) => [Math.random(), 0.12 + Math.random() * 0.76, i < 5 ? 0.075 : hasard(0.015, 0.045)])
    const lune = new Mesh(sphere, matiere((u, v) => {
      let g = 178 + (nuances(u, v, 8, 5, 43, 5) - 0.5) * 120
      for (const [x, y, t] of crateres) {
        const dx = Math.min(Math.abs(u - x), 1 - Math.abs(u - x)) * 2 * Math.sin(v * Math.PI)
        const d = Math.hypot(dx, v - y) / t
        if (d < 1) g -= 42 * (1 - d ** 4)
        else if (d < 1.25) g += 34 * (1.25 - d) * 4
      }
      return [g, g * 0.98, Math.min(255, g * 1.09)]
    }, '#5a5c90'))
    const bleue = new Mesh(sphere, matiere((u, v) => {
      const terre = nuances(u, v, 5, 3, 44, 5)
      const pole = Math.abs(v - 0.5) * 2 + (terre - 0.5) * 0.5
      let c: [number, number, number] = terre > 0.53 ? melange([70, 170, 84], [170, 150, 92], (terre - 0.55) * 7) : melange([22, 84, 190], [64, 178, 232], (terre - 0.36) * 6)
      if (pole > 0.86) c = [240, 248, 255]
      return melange(c, [255, 255, 255], (nuances(u + v * 0.1, v, 7, 9, 45, 5) - 0.55) * 6)
    }, '#6cc4ff'))
    const places: [Mesh[], number, number, number, number][] = [
      [[rayee, anneau], 17, 0.72, 0.35, -110], [[lune], 9, -0.95, -0.25, -80], [[bleue], 13, -0.55, 1.1, -120],
    ]
    for (const [m, t, x, y, z] of places) {
      const g = new Group()
      const air = this.lueur(['#ff9f5c', '#aab0ff', '#4db4ff'][this.astres.length], 3.1) // un halo d'atmosphère
      air.position.z = -1.1
      air.material.opacity = 0.32
      g.add(...m, air)
      g.scale.setScalar(t)
      g.rotation.z = 0.35
      g.userData = { x, y }
      g.position.z = z
      this.astres.push(g)
      this.scene.add(g)
    }
  }

  private y(y: number): number {
    return this.haut / 2 - y
  }

  // --- Les événements du jeu ---

  /** Une explosion : un éclair, une onde et des étincelles. */
  private exploser(x: number, y: number, taille: number, couleurs: string[]) {
    const [px, py] = [x - 50, this.y(y)]
    const n = Math.round(12 + taille)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const v = hasard(0.5, 3.4) * taille
      this.etincelles.lancer({ x: px, y: py, z: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: hasard(-1, 2) * taille, duree: hasard(0.3, 0.7), taille: taille * hasard(0.05, 0.11), grossit: -taille * 0.05 }, auHasard(['#ffe14d', '#ff9b2f', '#fff6d0', couleurs[0]]))
      if (i % 2) this.debris.lancer({ x: px, y: py, z: 1, vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v * 0.7, vz: hasard(0, 1.5) * taille, duree: hasard(0.4, 0.8), taille: taille * hasard(0.06, 0.13), grossit: 0, gravite: taille * 3 }, auHasard(couleurs))
    }
    for (const [couleur, onde, t] of [['#fff3c4', false, 1.9], [couleurs[0], true, 2.4]] as const) {
      const m = this.eclair(onde)
      m.material.color.set(couleur)
      m.position.set(px, py, 3)
      this.scene.add(m)
      this.eclats.push({ mesh: m, age: 0, taille: taille * t })
    }
    this.lampe.position.set(px, py, 14)
    this.lampe.intensity = Math.max(this.lampe.intensity, 120 * taille)
  }

  /** L'éclair ou l'onde d'une explosion : les mêmes resservent, rien n'est fabriqué en pleine partie. */
  private eclair(onde: boolean): Mesh<BufferGeometry, MeshBasicMaterial> {
    const libre = this.eclairsLibres.find((m) => (m.geometry === this.formeOnde) === onde)
    if (libre) {
      this.eclairsLibres.splice(this.eclairsLibres.indexOf(libre), 1)
      return libre
    }
    const m = new Mesh<BufferGeometry, MeshBasicMaterial>(onde ? this.formeOnde : this.formeEclair, new MeshBasicMaterial({ map: onde ? null : this.halo, transparent: true, blending: AdditiveBlending, depthWrite: false }))
    m.renderOrder = 7
    return m
  }

  /** Tous les monstres, les boss, les rochers et les bonus, une fois : aucun ne fige l'image en arrivant. */
  protected override echantillons(): Object3D[] {
    this.eclairsLibres = Array.from({ length: 16 }, (_, i) => this.eclair(i % 2 > 0))
    const pieces: [BufferGeometry, Material][] = [
      ...Object.keys(COULEURS_MONSTRE).map((e): [BufferGeometry, Material] => [formeMonstre(e), e === '🤖' || e === '👾' ? this.matiereMetal : this.matiere]),
      ...BOSS.map((e): [BufferGeometry, Material] => [formeBoss(e), this.matiereBoss(e)]),
      ...[0, 1, 2].map((n): [BufferGeometry, Material] => [formeRocher(n), this.matierePierre]),
      ...(['triple', 'rapide', 'bouclier'] as const).map((e): [BufferGeometry, Material] => [formeBonus(e), this.matiere]),
    ]
    return [
      ...this.eclairsLibres.slice(0, 2),
      ...pieces.map(([g, matiere]) => {
        const m = new Mesh(g, matiere)
        m.castShadow = m.receiveShadow = true
        return m
      }),
    ]
  }

  private matiereBoss(e: string) {
    return this.matieresBoss[e === '🐲' || e === '🦖' ? 'ecaille' : 'peau']
  }

  monstreTouche(m: Monstre, taille: number) {
    this.secousse = Math.max(this.secousse, 0.07)
    this.exploser(m.x, m.y, taille, COULEURS_MONSTRE[m.e] ?? ['#ffffff'])
  }

  /** Le bouclier éclate en morceaux bleus. */
  bouclierCasse(x: number, y: number) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      this.etincelles.lancer({ x: x - 50 + Math.cos(a) * 5, y: this.y(y) + Math.sin(a) * 5, z: 2, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, vz: 0, duree: 0.4, taille: 0.8, grossit: -0.8 }, '#7fd4ff')
    }
  }

  /** Un missile qui tape sans détruire (rocher, boss). */
  impact(x: number, y: number) {
    for (let i = 0; i < 6; i++) this.etincelles.lancer({ x: x - 50, y: this.y(y), z: 4, vx: hasard(-22, 22), vy: hasard(-24, 6), vz: 5, duree: 0.28, taille: 0.65, grossit: -1 }, i % 2 ? '#ffe14d' : '#ffffff')
  }

  soucoupeTouchee(x: number, y: number) {
    this.exploser(x, y, 11, ['#ffd23f', '#8ff0ff', '#5cf08a'])
  }

  rocherCasse(x: number, y: number, taille: number) {
    this.exploser(x, y, taille, ['#a58d80', '#8f8a9e', '#c9b3a4'])
  }

  fuseeTouchee() {
    this.secousse = 0.5
  }

  /** Une longue série d'explosions, puis plus rien. */
  bossBattu(b: Boss) {
    const { x, y } = b
    for (let i = 0; i < 8; i++) this.enAttente.push({ dans: i * 0.11, faire: () => this.exploser(x + hasard(-12, 12), y + hasard(-10, 10), hasard(10, 15), ['#ff5c7a', '#ffe14d', '#5cf08a', '#a77bff']) })
    this.enAttente.push({ dans: 0.9, faire: () => this.exploser(x, y, 26, ['#ffffff', '#ffe14d', '#ff5c7a', '#5cb8ff']) })
    this.secousse = 0.7
  }

  coeurGagne(x: number, y: number) {
    this.enAttente.push({ dans: 0.7, faire: () => {
      this.ageCoeur = 0
      this.placeCoeur = { x, y }
    } })
  }

  // --- À chaque image ---

  private majCiel(e: EtatEspace, large: number, hautVu: number) {
    const u = this.ciel.uniforms
    const c = this.cibles[Math.floor((e.vague - 1) / 5) % CIELS.length]
    const part = 1 - Math.exp(-e.dt * 0.9)
    u.t.value = e.temps
    u.forme.value = this.largeur / this.hauteur
    u.fond.value.lerp(c.fond, part)
    u.a.value.lerp(c.a, part)
    u.b.value.lerp(c.b, part)
    // La lumière qui vient de derrière prend la couleur du ciel.
    this.contre.color.copy(u.a.value).lerp(BLANC, 0.35)
    // Une comète traverse le fond de temps en temps.
    if ((this.comete -= e.dt) < 0 && !e.hyper) {
      this.comete = hasard(6, 13)
      const [x, y, sens] = [hasard(-0.4, 0.4) * large, hautVu * hasard(0.2, 0.55), Math.random() < 0.5 ? 1 : -1]
      for (let q = 0; q < 16; q++) this.etincelles.lancer({ x: x - sens * q * 0.9, y: y + q * 0.5, z: -40, vx: sens * 44, vy: -24, vz: 0, duree: 0.95, taille: 0.62 - q * 0.036, grossit: 0 }, q ? '#9fd0ff' : '#ffffff')
    }
    u.danger.value += ((e.boss ? 1 : 0) - u.danger.value) * part * 1.6
    // Plus les vagues avancent, plus on file vite entre les étoiles.
    this.hyper += ((e.hyper ? 1 : 0) - this.hyper) * Math.min(1, e.dt * 4)
    const allure = 1 + Math.min(1.5, e.vague * 0.07) + this.hyper * 9
    const { matrice } = this
    this.traits.visible = this.hyper > 0.03
    if (this.traits.visible) {
      ;(this.traits.material as MeshBasicMaterial).opacity = this.hyper * 0.55
      for (let i = 0; i < NB_TRAITS; i++) {
        const y = hautVu * (0.7 - ((i * 0.618 + e.temps * (1.1 + (i % 5) * 0.22)) % 1) * 1.4)
        this.traits.setMatrixAt(i, matrice.makeScale(1.1, 26 + (i % 4) * 9, 1).setPosition((((i * 37.7) % 100) / 100 - 0.5) * large * 1.05, y, -14))
      }
      this.traits.instanceMatrix.needsUpdate = true
    }
    this.defile += e.dt * allure
    this.etoiles.forEach((m, i) => {
      const p = m.geometry.getAttribute('position')
      const dy = e.dt * allure * (5 + i * 9)
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k) - dy
        p.setY(k, y < -170 ? y + 340 : y)
      }
      p.needsUpdate = true
      m.material.opacity = 0.8 + 0.2 * Math.sin(e.temps * (1.5 + i) + i)
      m.position.x = -(e.fusee.x - 50) * 0.04 * (i + 1)
    })
    const loin = 150
    const large2 = 1 + loin / this.recul
    this.soleilVu.position.set(-0.47 * large * large2, this.camera.position.y + 0.43 * hautVu * large2, -loin)
    this.soleilVu.children[2].rotation.z = e.temps * 0.02
    this.lieuSoleil.copy(this.soleilVu.position)
    for (const g of this.astres) {
      const plus = 1 - g.position.z / this.recul // ce qui est loin doit être plus écarté pour être au bord de l'écran
      const cycle = 3.4 // d'un passage au suivant, en demi-écrans
      const y = ((((g.userData.y as number) - this.defile * 0.012 + 1.7) % cycle) + cycle) % cycle - 1.7
      g.position.x = (g.userData.x as number) * (large / 2) * plus - (e.fusee.x - 50) * 0.05
      g.position.y = y * (hautVu / 2) * plus
      g.children[0].rotation.y = e.temps * 0.06
    }
  }

  private majFusee(e: EtatEspace) {
    const f = this.fusee
    const v = (e.fusee.x - this.xAvant) / Math.max(e.dt, 0.001)
    this.xAvant = e.fusee.x
    this.vitesseX += (Math.max(-90, Math.min(90, v)) - this.vitesseX) * Math.min(1, e.dt * 9)
    const penche = this.vitesseX / 90
    const tombe = e.perdu >= 0 ? Math.min(1.5, e.perdu) : 0
    f.position.set(e.fusee.x - 50, this.y(e.fusee.y + tombe * tombe * 12) + Math.sin(e.temps * 2.6) * 0.4, 0)
    f.scale.setScalar(e.hautFusee / 2)
    f.rotation.set(0.12, penche * 0.75, -penche * 0.32 + (tombe ? tombe * 1.1 : 0))
    f.visible = !(e.clignote > 0 && Math.floor(e.temps * 10) % 2 === 0)
    this.coqueCouleur.color.lerp(e.triple ? this.or : this.couleur, Math.min(1, e.dt * 8))
    this.coqueCouleur.emissive.copy(this.or)
    this.coqueCouleur.emissiveIntensity = e.triple || e.rapide ? 0.25 + Math.sin(e.temps * 12) * 0.15 : 0
    this.tete.rotation.set(-0.08, -penche * 0.4 + Math.sin(e.temps * 1.3) * 0.12, Math.sin(e.temps * 2) * 0.07)
    this.recule = e.tire ? 1 : Math.max(0, this.recule - e.dt * 9)
    f.position.y -= this.recule * 0.9 // elle recule un peu à chaque tir
    const force = e.perdu >= 0 ? 0.25 : 1 + this.hyper * 0.9
    this.bulleFusee.visible = e.protege
    this.bulleFusee.position.set(f.position.x, f.position.y - 0.5, 0)
    this.bulleFusee.scale.setScalar(e.hautFusee * 0.52 * (1 + Math.sin(e.temps * 5) * 0.02))
    this.flammes.forEach((m, i) => (m.scale.y = (0.95 - i * 0.24) * force * (1 + 0.22 * Math.sin(e.temps * 40 + i * 2) + 0.1 * Math.sin(e.temps * 67))))
    this.lueurMoteur.material.opacity = 0.9 * force
    this.moteur.position.set(f.position.x, f.position.y - e.hautFusee * 0.62, 7)
    this.moteur.intensity = 190 * force * (1 + 0.18 * Math.sin(e.temps * 37) + 0.1 * Math.sin(e.temps * 61))
    // Un petit éclair au bout du nez à chaque tir.
    this.bouche.material.opacity = e.tire ? 1 : Math.max(0, this.bouche.material.opacity - e.dt * 9)
    this.reste += e.dt * (e.perdu >= 0 ? 22 : 26)
    while (this.reste > 1) {
      this.reste--
      const [x, y] = [f.position.x, f.position.y - e.hautFusee * 0.56]
      if (e.perdu >= 0) this.debris.lancer({ x: x + hasard(-2, 2), y: y + 8, z: 1, vx: hasard(-4, 4), vy: hasard(6, 14), vz: 0, duree: 0.8, taille: 1, grossit: 2 }, '#6f6a86')
      else this.etincelles.lancer({ x: x + hasard(-0.8, 0.8), y, z: 0, vx: hasard(-3, 3) - this.vitesseX * 0.06, vy: -hasard(14, 30), vz: 0, duree: hasard(0.25, 0.5), taille: hasard(0.25, 0.6), grossit: -0.4 }, auHasard(['#ff9b2f', '#ffe14d', '#ff6a1f']))
    }
  }

  private majMonstres(e: EtatEspace) {
    for (const m of e.monstres) {
      let v = this.monstres.get(m)
      if (!v) {
        const objet = new Group()
        const bulle = new Mesh(formeBulle, this.matiereBulle)
        bulle.renderOrder = 3
        const corps = new Mesh(formeMonstre(m.e), m.e === '🤖' || m.e === '👾' ? this.matiereMetal : this.matiere)
        corps.castShadow = corps.receiveShadow = true
        objet.add(corps, bulle)
        this.scene.add(objet)
        v = { objet, bulle, phase: this.monstres.size * 0.9 }
        this.monstres.set(m, v)
      }
      const t = e.temps + v.phase
      v.objet.position.set(m.x - 50, this.y(m.y + Math.sin(t * 5) * 0.6), 0)
      v.objet.scale.setScalar(e.tailleMonstre * 0.5)
      const corps = v.objet.children[0]
      corps.rotation.set(0.1 + Math.sin(t * 2.2) * 0.12, Math.sin(t * 1.7) * 0.45, Math.sin(t * 2.6) * 0.1)
      const s = Math.sin(t * 6) * 0.05
      corps.scale.set(1 - s, 1 + s, 1)
      v.bulle.visible = m.vie > 1
    }
    const encore = new Set(e.monstres)
    for (const [m, v] of this.monstres) {
      if (encore.has(m)) continue
      this.scene.remove(v.objet)
      this.monstres.delete(m)
    }
  }

  private majBoss(e: EtatEspace) {
    const b = e.boss
    if (this.boss && this.boss.de !== b) {
      this.scene.remove(this.boss.objet)
      this.boss = null
    }
    if (!b) return
    if (!this.boss) {
      const objet = new Mesh(formeBoss(b.e), this.matiereBoss(b.e))
      objet.castShadow = objet.receiveShadow = true
      const colere = this.lueur('#ff3b30', 3.6)
      colere.position.z = -1.2
      objet.add(colere)
      this.scene.add(objet)
      this.boss = { de: b, objet, colere }
    }
    const { objet, colere } = this.boss
    const furieux = b.vie < b.vieMax / 2
    const t = e.temps * (furieux ? 1.5 : 1)
    const pret = b.attaque < 0.35 ? 1 - b.attaque / 0.35 : 0 // il se gonfle juste avant de tirer
    const s = Math.sin(t * 4) * 0.03
    objet.position.set(b.x - 50 + (b.eclair > 0 ? hasard(-0.5, 0.5) : 0), this.y(b.y) + Math.sin(t * 2) * 1, 0)
    objet.scale.set(1 - s + pret * 0.08, 1 + s + pret * 0.08, 1).multiplyScalar(e.tailleBoss * 0.56)
    objet.rotation.set(0.1 + Math.sin(t * 1.6) * 0.08 + pret * 0.15, Math.cos(b.phase) * 0.35 + Math.sin(t * 1.3) * 0.12, Math.sin(t * 2.1) * 0.07)
    const peau = objet.material as MeshStandardMaterial
    peau.emissive.set('#ffffff')
    peau.emissiveIntensity = b.eclair > 0 ? 0.55 : 0
    colere.material.opacity = (furieux ? 0.45 + Math.sin(t * 8) * 0.2 : 0.12) + pret * 0.4
  }

  private majTirs(e: EtatEspace) {
    const { matrice, tour, pos, ech } = this
    const zero = matrice.clone().makeScale(0, 0, 0)
    const c = new Color()
    e.missiles.slice(0, NB_MISSILES).forEach((m, i) => {
      tour.setFromAxisAngle(this.axe, -Math.atan2(m.vx, e.vitesseMissile))
      pos.set(m.x - 50, this.y(m.y), 1)
      this.missiles.setMatrixAt(i, matrice.compose(pos, tour, ech.set(0.75, 2.6, 0.75)))
      this.missiles.setColorAt(i, c.set(e.triple ? '#fff0a0' : '#e8fbff'))
      this.halos.setMatrixAt(i, matrice.compose(pos.setZ(0.5), tour, ech.set(6.5, 13, 1)))
      this.halos.setColorAt(i, c.set(e.triple ? '#ffb400' : '#36b4ff'))
    })
    for (let i = Math.min(NB_MISSILES, e.missiles.length); i < NB_MISSILES; i++) {
      this.missiles.setMatrixAt(i, zero)
      this.halos.setMatrixAt(i, zero)
    }
    tour.identity()
    e.boules.slice(0, NB_BOULES).forEach((b, i) => {
      const bat = 1 + Math.sin(e.temps * 16 + i) * 0.12
      pos.set(b.x - 50, this.y(b.y), 2)
      this.boules.setMatrixAt(i, matrice.compose(pos, tour, ech.setScalar(1.75 * bat)))
      this.boules.setColorAt(i, c.set(b.feu ? '#fff0a8' : '#e2ffc4'))
      this.halos.setMatrixAt(NB_MISSILES + i, matrice.compose(pos.setZ(1.5), tour, ech.setScalar(12 * bat)))
      this.halos.setColorAt(NB_MISSILES + i, c.set(b.feu ? '#ff5a1f' : '#3dff4a'))
      if (Math.random() < e.dt * 30) this.etincelles.lancer({ x: b.x - 50 + hasard(-1, 1), y: this.y(b.y) + 1.5, z: 1, vx: 0, vy: hasard(0, 5), vz: 0, duree: 0.4, taille: 0.7, grossit: -0.8 }, b.feu ? '#ff7a2f' : '#8dff5a')
    })
    for (let i = Math.min(NB_BOULES, e.boules.length); i < NB_BOULES; i++) {
      this.boules.setMatrixAt(i, zero)
      this.halos.setMatrixAt(NB_MISSILES + i, zero)
    }
    for (const m of [this.missiles, this.boules, this.halos]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }

  private majBonus(e: EtatEspace) {
    for (const b of e.bonus) {
      let g = this.bonus.get(b)
      if (!g) {
        g = new Group()
        const bulle = new Mesh(formeBulle, this.matiereBulle)
        bulle.renderOrder = 3
        const lueur = this.lueur(COULEUR_BONUS[b.e], 5)
        lueur.position.z = -1
        g.add(new Mesh(formeBonus(b.e), this.matiere), bulle, lueur)
        this.scene.add(g)
        this.bonus.set(b, g)
      }
      g.position.set(b.x - 50, this.y(b.y), 3)
      g.scale.setScalar(4.3 + Math.sin(e.temps * 6) * 0.2)
      g.children[0].rotation.y = Math.sin(e.temps * 3) * 0.7
      if (Math.random() < e.dt * 14) this.etincelles.lancer({ x: b.x - 50 + hasard(-4, 4), y: this.y(b.y) + hasard(0, 5), z: 1, vx: 0, vy: 4, vz: 0, duree: 0.5, taille: 0.35, grossit: -0.4 }, COULEUR_BONUS[b.e])
    }
    const encore = new Set(e.bonus)
    for (const [b, g] of this.bonus) {
      if (encore.has(b)) continue
      this.scene.remove(g)
      this.bonus.delete(b)
    }
  }

  /** Bonus attrapé : un anneau de lumière autour de la fusée. */
  bonusPris(b: BonusVu) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2
      this.etincelles.lancer({ x: b.x - 50, y: this.y(b.y), z: 3, vx: Math.cos(a) * 34, vy: Math.sin(a) * 34, vz: 0, duree: 0.45, taille: 0.8, grossit: -0.9 }, i % 2 ? COULEUR_BONUS[b.e] : '#ffffff')
    }
  }

  private majRochers(e: EtatEspace) {
    for (const r of e.rochers) {
      let m = this.rochers.get(r)
      if (!m) {
        m = new Mesh(formeRocher(Math.floor(Math.random() * 3)), this.matierePierre)
        m.rotation.y = hasard(0, 6)
        m.castShadow = m.receiveShadow = true
        this.rochers.set(r, m)
        this.scene.add(m)
      }
      m.position.set(r.x - 50, this.y(r.y), 2)
      m.scale.set(r.taille * 0.5, r.taille * 0.46, r.taille * 0.5)
      m.rotation.z = -r.angle
      m.rotation.x = r.angle * 0.6
      if (Math.random() < e.dt * 9) this.debris.lancer({ x: r.x - 50 + hasard(-0.3, 0.3) * r.taille, y: this.y(r.y) + r.taille * 0.4, z: 0, vx: 0, vy: hasard(1, 5), vz: 0, duree: 0.6, taille: 0.5, grossit: 0.4 }, '#c9a48c')
    }
    const encore = new Set<object>(e.rochers)
    for (const [r, m] of this.rochers) {
      if (encore.has(r)) continue
      this.scene.remove(m)
      this.rochers.delete(r)
    }
  }

  private majEffets(e: EtatEspace) {
    this.enAttente = this.enAttente.filter((a) => {
      a.dans -= e.dt
      if (a.dans > 0) return true
      a.faire()
      return false
    })
    this.eclats = this.eclats.filter((x) => {
      x.age += e.dt
      const k = x.age / 0.42
      if (k >= 1) {
        this.scene.remove(x.mesh)
        this.eclairsLibres.push(x.mesh)
        return false
      }
      x.mesh.scale.setScalar(x.taille * (0.35 + 0.65 * Math.sqrt(k)))
      x.mesh.material.opacity = (1 - k) * (1 - k)
      return true
    })
    this.lampe.intensity *= Math.exp(-e.dt * 9)
    this.soucoupe.visible = e.soucoupe !== null
    if (e.soucoupe) {
      this.soucoupe.position.set(e.soucoupe.x - 50, this.y(e.soucoupe.y) + Math.sin(e.temps * 5) * 0.5, 0)
      this.soucoupe.scale.setScalar(6)
      this.soucoupe.children[0].rotation.y = e.temps * 2.5
      this.soucoupe.rotation.z = Math.sin(e.temps * 4) * 0.12
    }
    this.ageCoeur += e.dt
    this.coeur.visible = this.ageCoeur < 1.4
    if (this.coeur.visible) {
      const k = Math.min(1, this.ageCoeur * 4)
      this.coeur.position.set(this.placeCoeur.x - 50, this.y(this.placeCoeur.y - this.ageCoeur * 9), 5)
      this.coeur.scale.setScalar(4.5 * k * Math.min(1, (1.4 - this.ageCoeur) * 4))
      this.coeur.rotation.y = Math.sin(this.ageCoeur * 7) * 0.7
    }
    this.etincelles.animer(e.dt)
    this.debris.animer(e.dt)
    this.matiereBulle.uniforms.t.value = e.temps
  }

  /** (l, h) = tout l'écran ; le terrain commence `decalageY` pixels plus bas, sous la barre du haut. */
  dessiner(e: EtatEspace, l: number, h: number) {
    this.dimensionner(l, h)
    this.haut = e.haut
    const c = this.camera
    // En z = 0, une unité du terrain fait exactement `u` pixels : ce qu'on voit est ce qui compte pour les chocs.
    const [large, hautVu] = [l / e.u, h / e.u]
    this.recul = hautVu / 2 / Math.tan((c.fov * Math.PI) / 360)
    this.secousse = Math.max(0, this.secousse - e.dt)
    const choc = this.secousse * 3
    const y = e.haut / 2 + e.decalageY / e.u - hautVu / 2
    c.position.set(Math.sin(e.temps * 71) * choc, y + Math.cos(e.temps * 83) * choc, this.recul)
    this.majCiel(e, large, hautVu)
    this.majFusee(e)
    this.majMonstres(e)
    this.majBoss(e)
    this.majTirs(e)
    this.majRochers(e)
    this.majBonus(e)
    this.majEffets(e)
    this.afficher()
  }

  liberer() {
    for (const m of [...this.eclairsLibres, ...this.eclats.map((x) => x.mesh)]) m.material.dispose()
    this.formeEclair.dispose()
    this.formeOnde.dispose()
    this.halo.dispose()
    this.eclat.dispose()
    super.liberer()
  }
}
