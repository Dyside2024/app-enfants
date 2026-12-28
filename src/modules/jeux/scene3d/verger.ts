import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
  type Object3D,
} from 'three'
import { auHasard, hasard, imagePeinte, piece, souder } from '../course3d/outils'
import { fabriquerAnimal, type Animal3D } from './animaux'
import { Monde3D, Particules, bille, imageHalo, matiereJouet, scintiller } from './base'
import { BOUT_MECHE, FRUITS, GEANTS, chairFruit, formeBombe, formeEntaille, formeFruit, formeGeante, formeSouche, infosFruit, peauFruit, trancher, type SorteFruit } from './fruits'
import { STYLE } from '../../../rendu/finition'
import { matiereGrain } from './textures'
import { Papillons } from './vie'

/*
 * Le verger magique de « Salade de fruits ». Salade.tsx garde les règles (lancers, coups, cœurs) ; ici on montre.
 * Repère : le petit côté de l'écran fait 100 unités ; x = 0 au milieu, y = 0 en bas de l'écran, vers le haut.
 * Le jeu se passe autour de z = 0, le décor est derrière.
 */

export interface FruitVolant {
  sorte: SorteFruit | 'bombe'
  x: number
  y: number
  vx: number
  vy: number
  /** Rayon à l'écran. */
  rayon: number
  /** Le fruit géant : coups qu'il reste à donner. */
  vie?: number
}
export interface PointLame {
  x: number
  y: number
  /** Âge en secondes. */
  age: number
}

export interface EtatVerger {
  dt: number
  /** Le temps vrai, pour la lame et le décor, même au ralenti. */
  dtReel: number
  temps: number
  u: number
  large: number
  haut: number
  numero: number
  fruits: FruitVolant[]
  lames: PointLame[][]
  /** Pluie de fruits et temps gelé, de 0 à 1. */
  fete: number
  gel: number
  /** Joie de l'animal, de 0 à 1. */
  joie: number
  /** Là où l'animal regarde. */
  regard: { x: number; y: number }
}

export const GRAVITE = 130 // pour les moitiés et les gouttes
export const DUREE_LAME = 0.17
const NB_LAMES = 4
const POINTS_LAME = 26
const NB_LUCIOLES = 70
const NB_TACHES = 16

/** Une ambiance tous les 5 lancers : le haut du ciel, le bas, et la lumière. */
const CIELS = [
  { haut: '#1a1650', bas: '#1f7f8c', lueur: '#58e0c0' },
  { haut: '#2c1257', bas: '#c2487e', lueur: '#ffb06a' },
  { haut: '#0c2350', bas: '#2f6fd0', lueur: '#8fd0ff' },
  { haut: '#2a0f4a', bas: '#7d3fc4', lueur: '#ff9be0' },
]

interface MoitieVue {
  objet: Group
  formes: BufferGeometry[]
  x: number
  y: number
  z: number
  vx: number
  vy: number
  axe: Vector3
  depart: Quaternion
  age: number
  tour: number
}
interface FruitVu {
  objet: Group
  corps: Mesh
  z: number
  tour: Vector3
  halo: Mesh<PlaneGeometry, MeshBasicMaterial> | null
  choc: number
}
interface Eclat {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>
  age: number
  duree: number
  tailleX: number
  tailleY: number
}
interface Tache {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>
  age: number
}

export class SceneVerger extends Monde3D {
  private ciel: ShaderMaterial
  private cibles = CIELS.map((c) => ({ haut: new Color(c.haut), bas: new Color(c.bas), lueur: new Color(c.lueur) }))
  private halo = imageHalo()
  private vus = new Map<FruitVolant, FruitVu>()
  private moities: MoitieVue[] = []
  private eclats: Eclat[] = []
  private taches: Tache[] = []
  private imagesTaches: Texture[]
  private gouttes = new Particules(220, false, 1, true)
  private etincelles = new Particules(160, true, 1)
  private lucioles: Points<BufferGeometry, PointsMaterial>
  private buissons: InstancedMesh
  private branches: Group[] = []
  private lames: { coeur: Mesh<BufferGeometry, MeshBasicMaterial>; lueur: Mesh<BufferGeometry, MeshBasicMaterial> }[] = []
  private animal: Animal3D
  private perchoir = new Group()
  private champignons: { g: Group; halo: Mesh<PlaneGeometry, MeshBasicMaterial>; x: number }[] = []
  private papillons = new Papillons(6, { x: [-70, 70], y: [22, 88], z: [-42, -32] }, 1.9, ['#8ff0ff', '#ffb3e6', '#fff1a0'], 1.1)
  private lampe = new PointLight('#ffffff', 0, 90, 1.2)
  private matiereBombe = matiereGrain('metal', { echelle: 0.4, force: 0.08, relief: 0.04, mat: 0.3, metal: 0.2 })
  private matiereEntaille = matiereJouet(0.35)
  private secousse = 0
  private rang = 0
  private pose = 0
  private quat = new Quaternion()
  private vec = new Vector3()
  private carre = new PlaneGeometry(1, 1)
  private anneau = new RingGeometry(0.45, 0.5, 56)

  constructor(avatar: string, couleur: string) {
    super(32, 0.62, true, { haut: '#3fa79a', horizon: '#d8ffe6', sol: '#2f6a52', soleil: '#fff3d0', eclat: 18, direction: new Vector3(-45, 80, 95), fenetres: 0 })
    if (this.finition) {
      this.finition.style = { ...STYLE, creux: 0.65, rayonCreux: 3, halo: 0.42, rayons: 0.16, couleurRayons: [0.75, 1, 0.85], flou: 0.35, contraste: 0.16 }
      this.finition.astre = new Vector3(-70, 150, -160) // la trouée de lumière, en haut à gauche
    }
    const { scene } = this
    const soleil = new DirectionalLight('#fff1d8', 3)
    soleil.position.set(-45, 130, 95)
    soleil.target.position.set(0, 50, 0)
    // La queue et les feuilles font de l'ombre sur les fruits, et les fruits les uns sur les autres.
    soleil.castShadow = true
    soleil.shadow.mapSize.set(1536, 1536)
    Object.assign(soleil.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 5, far: 260 })
    soleil.shadow.bias = -0.001
    soleil.shadow.normalBias = 0.18
    soleil.shadow.radius = 2
    const contre = new DirectionalLight('#7fe0ff', 1.6)
    contre.position.set(60, 20, -50)
    scene.add(soleil, soleil.target, contre, new HemisphereLight('#dfe6ff', '#4a7a5a', 0.75), this.lampe)

    this.ciel = new ShaderMaterial({
      uniforms: {
        t: { value: 0 }, forme: { value: 1 }, fete: { value: 0 }, gel: { value: 0 },
        haut: { value: this.cibles[0].haut.clone() }, bas: { value: this.cibles[0].bas.clone() }, lueur: { value: this.cibles[0].lueur.clone() },
      },
      vertexShader: 'varying vec2 vP;\nvoid main() { vP = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform float t; uniform float forme; uniform float fete; uniform float gel; uniform vec3 haut; uniform vec3 bas; uniform vec3 lueur; varying vec2 vP;
        float alea(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
        float brume(vec2 p) { return bruit(p) * 0.55 + bruit(p * 2.1 + 7.0) * 0.28 + bruit(p * 4.3 + 3.0) * 0.17; }
        void main() {
          vec2 p = vec2((vP.x - 0.5) * forme, vP.y);
          vec3 c = mix(bas, haut, smoothstep(0.0, 0.95, vP.y)) * 0.72;
          float g = smoothstep(0.42, 0.9, brume(p * 2.6 + vec2(t * 0.03, 0.0)));
          c += lueur * g * 0.17;
          // Des rayons de lumière qui descendent du haut de l'écran.
          vec2 r = p - vec2(-0.35 * forme, 1.35);
          float a = atan(r.x, -r.y);
          float rayon = smoothstep(0.35, 1.0, bruit(vec2(a * 9.0 + t * 0.05, 1.0)) * 0.7 + bruit(vec2(a * 21.0 - t * 0.04, 5.0)) * 0.45);
          c += lueur * rayon * 0.26 * smoothstep(0.0, 1.0, vP.y);
          // Trois rangées de feuillages, de la plus lointaine à la plus proche.
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            float x = p.x * (2.2 + k * 0.9) + k * 13.0;
            float bosse = bruit(vec2(x, k)) * 0.15 + sqrt(abs(sin(x * 3.1 + bruit(vec2(x, k + 4.0)) * 3.0))) * 0.045 + sqrt(abs(sin(x * 9.7 + k))) * 0.014;
            float cime = 0.4 - k * 0.12 + bosse;
            // Le haut des feuillages accroche la lumière, le pied se perd dans la brume.
            float sous = cime - vP.y;
            if (sous < -0.01) continue;
            float feuilles = bruit(vec2(x * 9.0, vP.y * 38.0 + k * 5.0)) * 0.6 + bruit(vec2(x * 22.0, vP.y * 80.0)) * 0.4;
            vec3 vert = mix(bas, haut, 0.45 + k * 0.2) * (0.62 - k * 0.13) * (0.8 + 0.4 * feuilles) + lueur * 0.05 * (2.0 - k);
            vert += lueur * (0.3 - k * 0.07) * exp(-max(sous, 0.0) * 42.0) * (0.35 + feuilles);
            vert = mix(vert, mix(bas, lueur, 0.35) * 0.55, (0.34 - k * 0.1) * smoothstep(0.02, 0.2, sous));
            c = mix(c, vert, smoothstep(0.004, -0.004, vP.y - cime));
          }
          // De gros ronds de lumière flous, qui dérivent.
          for (int i = 0; i < 6; i++) {
            float k = float(i);
            vec2 ici = vec2((fract(k * 0.618 + t * 0.006 * (1.0 + mod(k, 3.0))) - 0.5) * forme * 1.2, 0.25 + 0.65 * fract(k * 0.377) + 0.02 * sin(t * 0.5 + k));
            float r = 0.02 + 0.028 * fract(k * 0.73);
            float d = length(p - ici) / r;
            c += lueur * (smoothstep(1.0, 0.86, d) * 0.07 + smoothstep(0.16, 0.0, abs(d - 0.92)) * 0.05) * (0.6 + 0.4 * sin(t * 0.9 + k * 2.0));
          }
          // Pluie de fruits : tout s'illumine. Temps gelé : tout devient bleu.
          vec3 arc = 0.5 + 0.5 * cos(6.283 * (vP.y * 0.7 + p.x * 0.35 - t * 0.35 + vec3(0.0, 0.33, 0.67)));
          c = mix(c, c * 0.7 + arc * 0.3, fete);
          float bord = max(abs(vP.x - 0.5), abs(vP.y - 0.5)) * 2.0;
          c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.55, 0.95, 1.5) + vec3(0.1, 0.22, 0.36) * (0.25 + smoothstep(0.55, 1.0, bord)), gel * 0.8);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      depthWrite: false,
      depthTest: false,
    })
    const toile = new Mesh(new PlaneGeometry(2, 2), this.ciel)
    toile.frustumCulled = false
    toile.renderOrder = -20
    scene.add(toile)

    // --- Les lucioles ---
    const p = new Float32Array(NB_LUCIOLES * 3)
    for (let i = 0; i < NB_LUCIOLES; i++) p.set([hasard(-1, 1), hasard(0, 1), hasard(-60, -25)], i * 3)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p, 3))
    this.lucioles = new Points(g, scintiller(new PointsMaterial({ size: 6, map: this.halo, color: '#fff2a8', transparent: true, blending: AdditiveBlending, depthWrite: false })))
    this.lucioles.frustumCulled = false
    this.lucioles.renderOrder = -10
    scene.add(this.lucioles)

    // --- Les feuillages : des buissons en bas (les fruits en sortent) et des palmes dans les coins ---
    const matiereFeuille = matiereGrain('feuille', { echelle: 0.12, force: 0.22, relief: 0.4, mat: 0.6, souple: 2.4 })
    matiereFeuille.side = DoubleSide
    this.buissons = new InstancedMesh(formeBuisson(), matiereFeuille, 14)
    this.buissons.frustumCulled = false
    const m = new Matrix4()
    for (let i = 0; i < 14; i++) this.buissons.setMatrixAt(i, m.makeRotationY(i % 2 ? Math.PI : 0).setPosition((i - 6.5) * 27, 7 + Math.sin(i * 2.3) * 1.2, i % 2 ? 13 : 16))
    scene.add(this.buissons)
    const palme = formePalme()
    for (let i = 0; i < 6; i++) {
      const b = new Group()
      const f = new Mesh(palme, matiereFeuille)
      b.add(f)
      this.branches.push(b)
      scene.add(b)
    }

    // --- Des champignons qui luisent entre les feuilles ---
    const chapeaux = ['#59d8ff', '#ff8fd0', '#8dffb0'].map((c) => {
      const p = [[0, 0, 1], [0.95, -0.25, 0.62], [-0.8, -0.35, 0.5]].flatMap(([x, y, t]) => [bille('#fff6e4', x, y - 0.1 * t, 0, [0.2 * t, 0.85 * t, 0.2 * t]), bille(c, x, y + 0.7 * t, 0, [0.72 * t, 0.46 * t, 0.72 * t]), bille('#fff6e4', x, y + 0.56 * t, 0, [0.62 * t, 0.16 * t, 0.62 * t]), ...[[-0.3, 0.98], [0.28, 1.02], [0.02, 0.86]].map(([a, b], i) => bille('#ffffff', x + a * t, y + b * t, (i === 2 ? 0.66 : 0.5) * t, 0.1 * t))])
      const m = matiereJouet(0.35)
      m.emissive.set(c)
      m.emissiveIntensity = 0.28
      return { forme: souder(p), matiere: m, c }
    })
    for (const [i, x] of [-0.46, -0.2, 0.12, 0.31, 0.47].entries()) {
      const { forme, matiere, c } = chapeaux[i % 3]
      const lueur = new Mesh(this.carre, new MeshBasicMaterial({ map: this.halo, color: c, transparent: true, blending: AdditiveBlending, depthWrite: false }))
      lueur.position.set(0, 0.5, -1)
      lueur.scale.setScalar(6)
      const g = new Group()
      g.add(new Mesh(forme, matiere), lueur)
      g.scale.setScalar(4.2 - (i % 2) * 1.1)
      this.champignons.push({ g, halo: lueur, x })
      scene.add(g)
    }
    scene.add(this.papillons.mesh)

    // --- L'animal de l'enfant, sur sa souche ---
    this.animal = fabriquerAnimal(avatar)
    const souche = new Mesh(formeSouche(), matiereGrain('bois', { echelle: 0.5, force: 0.3, relief: 0.25, mat: 0.8 }))
    souche.receiveShadow = true
    this.perchoir.add(souche, this.animal.groupe)
    scene.add(this.perchoir)

    // --- Les traces de la lame ---
    for (let i = 0; i < NB_LAMES; i++) {
      const ruban = (c: string, additif: boolean, ordre: number) => {
        const f = new BufferGeometry()
        const attribut = (n: number) => new BufferAttribute(new Float32Array(POINTS_LAME * 2 * n), n).setUsage(DynamicDrawUsage)
        f.setAttribute('position', attribut(3))
        f.setIndex(Array.from({ length: POINTS_LAME - 1 }, (_, k) => [k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2]).flat())
        const o = new Mesh(f, new MeshBasicMaterial({ color: c, transparent: true, opacity: additif ? 0.55 : 1, side: DoubleSide, depthTest: false, depthWrite: false, ...(additif ? { blending: AdditiveBlending } : {}) }))
        o.frustumCulled = false
        o.renderOrder = ordre
        scene.add(o)
        return o
      }
      this.lames.push({ lueur: ruban(couleur, true, 20), coeur: ruban('#ffffff', false, 21) })
    }

    this.imagesTaches = [0, 1, 2].map(imageTache)
    this.etincelles.mesh.renderOrder = 8
    this.gouttes.mesh.renderOrder = 5
    scene.add(this.gouttes.mesh, this.etincelles.mesh)
  }

  /** Tout ce qui servira : aucun à-coup au premier fruit tranché. Les matières d'essai gardent les programmes de celles que l'on jette. */
  protected override echantillons(): Object3D[] {
    const essai: Object3D[] = []
    const sortes: SorteFruit[] = [...FRUITS, 'etoile', 'glace', 'coeur']
    for (const s of sortes) {
      const chair = chairFruit(s)
      const fruit = new Mesh(formeFruit(s), peauFruit(s))
      fruit.castShadow = fruit.receiveShadow = true
      const tranche = new Mesh(this.carre, chair)
      tranche.receiveShadow = true
      essai.push(fruit, tranche)
    }
    for (const s of GEANTS) essai.push(new Mesh(formeGeante(s), peauFruit(s)), new Mesh(formeEntaille(s), this.matiereEntaille))
    const bombe = new Mesh(formeBombe(), this.matiereBombe)
    bombe.receiveShadow = true
    essai.push(bombe)
    const lueur = { transparent: true, blending: AdditiveBlending, depthWrite: false }
    for (const map of this.imagesTaches) essai.push(new Mesh(this.carre, new MeshBasicMaterial({ map, transparent: true, depthWrite: false })))
    for (const m of [{ map: this.halo, ...lueur }, { map: this.halo, depthTest: false, ...lueur }, { depthTest: false, ...lueur }]) essai.push(new Mesh(this.carre, new MeshBasicMaterial(m)))
    return essai
  }

  // --- Les événements du jeu ---

  private eclat(forme: BufferGeometry, couleur: string, x: number, y: number, tailleX: number, tailleY: number, duree: number, angle = 0) {
    const mesh = new Mesh<BufferGeometry, MeshBasicMaterial>(forme, new MeshBasicMaterial({ color: couleur, map: forme === this.anneau ? null : this.halo, transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false }))
    mesh.position.set(x, y, 0)
    mesh.rotation.z = angle
    mesh.renderOrder = 9
    this.scene.add(mesh)
    this.eclats.push({ mesh, age: 0, duree, tailleX, tailleY })
  }

  private gicler(x: number, y: number, dx: number, dy: number, couleurs: string[], taille: number, nombre: number) {
    for (let i = 0; i < nombre; i++) {
      // Le jus part surtout dans le sens de la lame.
      const a = Math.random() * Math.PI * 2
      const v = hasard(0.8, 3.4) * taille
      const elan = hasard(0, 4) * taille
      this.gouttes.lancer({ x, y, z: hasard(0, 6), vx: Math.cos(a) * v + dx * elan, vy: Math.sin(a) * v + dy * elan + taille, vz: hasard(-1, 2) * taille, duree: hasard(0.4, 0.95), taille: taille * hasard(0.035, 0.115), grossit: 0, gravite: GRAVITE }, auHasard(couleurs))
    }
  }

  private tacher(x: number, y: number, taille: number, couleur: string) {
    const mesh = new Mesh(this.carre, new MeshBasicMaterial({ map: auHasard(this.imagesTaches), color: couleur, transparent: true, opacity: 0.6, depthWrite: false }))
    mesh.position.set(x, y, -30)
    mesh.rotation.z = Math.random() * 6.28
    mesh.scale.setScalar(taille * hasard(3, 4.2))
    mesh.renderOrder = -5
    this.scene.add(mesh)
    this.taches.push({ mesh, age: 0 })
    if (this.taches.length > NB_TACHES) this.retirerTache(this.taches.shift()!)
  }
  private retirerTache(t: Tache) {
    this.scene.remove(t.mesh)
    t.mesh.material.dispose()
  }

  /** Coupe un fruit : (dx, dy) = sens de la lame, `ecart` = distance de la lame au milieu du fruit (en rayons). */
  couper(f: FruitVolant, dx: number, dy: number, ecart: number) {
    if (f.sorte === 'bombe') return
    const info = infosFruit(f.sorte)
    const vu = this.vus.get(f)
    const z = vu?.z ?? 0
    const q = vu ? vu.corps.quaternion.clone() : new Quaternion()
    const n = new Vector3(-dy, dx, 0) // le travers de la lame
    if (info.enTravers) {
      // La banane se tourne pour être coupée en travers, un peu de biais.
      const long = new Vector3(1, 0, 0).applyQuaternion(q)
      const but = n.clone().applyAxisAngle(new Vector3(0, 0, 1), hasard(-0.35, 0.35))
      if (long.dot(but) < 0) but.negate()
      q.premultiply(new Quaternion().setFromUnitVectors(long, but))
    }
    const local = n.clone().applyQuaternion(q.clone().invert()).normalize()
    const [A, B] = trancher(f.sorte, local, Math.max(-0.35, Math.min(0.35, ecart)))
    for (const [m, sens] of [[A, 1], [B, -1]] as const) {
      const objet = new Group()
      const peau = new Mesh(m.peau, peauFruit(f.sorte))
      peau.castShadow = peau.receiveShadow = true
      objet.add(peau)
      if (m.chair) {
        const chair = new Mesh(m.chair, chairFruit(f.sorte))
        chair.receiveShadow = true
        objet.add(chair)
      }
      objet.scale.setScalar(f.rayon)
      const c = m.centre.clone().applyQuaternion(q).multiplyScalar(f.rayon)
      // Chaque moitié bascule pour montrer sa chair.
      const dehors = n.clone().multiplyScalar(-sens)
      this.moities.push({
        objet, formes: m.chair ? [m.peau, m.chair] : [m.peau],
        x: f.x + c.x, y: f.y + c.y, z: z + c.z,
        vx: f.vx * 0.55 + n.x * sens * hasard(16, 26) + dx * 7, vy: Math.max(f.vy * 0.5, -8) + n.y * sens * hasard(14, 22) + 16,
        axe: dehors.cross(new Vector3(0, 0, 1)).normalize(), depart: q, age: 0, tour: hasard(0.4, 1.3),
      })
      this.scene.add(objet)
    }
    this.gicler(f.x, f.y, dx, dy, info.jus, f.rayon, 20)
    this.tacher(f.x, f.y, f.rayon, info.jus[0])
    // L'éclair blanc le long de la coupe.
    this.eclat(this.carre, '#ffffff', f.x, f.y, f.rayon * 5.2, f.rayon * 0.5, 0.2, Math.atan2(dy, dx))
    this.eclat(this.carre, info.jus[0], f.x, f.y, f.rayon * 3.6, f.rayon * 3.6, 0.26)
    if (info.eclat) {
      this.eclat(this.anneau, info.eclat, f.x, f.y, f.rayon * 7, f.rayon * 7, 0.55)
      this.etoiler(f.x, f.y, info.eclat, 30)
    }
  }

  /** Un coup sur le fruit géant : il gicle, mais tient bon. */
  entailler(f: FruitVolant, x: number, y: number, dx: number, dy: number) {
    const { jus } = infosFruit(f.sorte as SorteFruit)
    const vu = this.vus.get(f)
    if (vu) {
      vu.choc = 1
      // L'entaille reste sur le fruit et tourne avec lui.
      const e = new Mesh(formeEntaille(f.sorte as SorteFruit), this.matiereEntaille)
      const p = new Vector3(x - f.x, y - f.y, 0).divideScalar(f.rayon).clampLength(0, 0.5)
      p.z = Math.sqrt(1 - p.lengthSq())
      const versNous = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), p.clone().normalize())
      const retour = vu.corps.quaternion.clone().invert()
      e.quaternion.setFromAxisAngle(new Vector3(0, 0, 1), Math.atan2(dy, dx)).premultiply(versNous).premultiply(retour)
      e.position.copy(p.multiplyScalar(0.92).applyQuaternion(retour))
      e.scale.setScalar(0.85)
      vu.corps.add(e)
    }
    this.gicler(x, y, dx, dy, jus, 11, 13)
    this.tacher(x + hasard(-14, 14), y + hasard(-14, 14), 9, jus[0])
    this.eclat(this.carre, '#ffffff', x, y, f.rayon * 3.4, 6, 0.22, Math.atan2(dy, dx))
    this.secousse = Math.max(this.secousse, 0.08)
  }

  /** Le fruit géant éclate. */
  eclater(f: FruitVolant, dx: number, dy: number) {
    const { jus } = infosFruit(f.sorte as SorteFruit)
    this.couper(f, dx, dy, 0)
    this.gicler(f.x, f.y, 0, 0, jus, 20, 90)
    for (let i = 0; i < 5; i++) this.tacher(f.x + hasard(-34, 34), f.y + hasard(-30, 30), 14, auHasard(jus))
    this.eclat(this.anneau, '#ffffff', f.x, f.y, 150, 150, 0.6)
    this.eclat(this.carre, '#fff3c4', f.x, f.y, 170, 170, 0.45)
    this.secousse = 0.45
  }

  exploser(f: FruitVolant) {
    this.eclat(this.carre, '#ffb35c', f.x, f.y, 190, 190, 0.5)
    this.eclat(this.anneau, '#ff5a3c', f.x, f.y, 150, 150, 0.55)
    this.etoiler(f.x, f.y, '#ff9b2f', 46)
    for (let i = 0; i < 26; i++) {
      const [a, v] = [Math.random() * 6.283, hasard(8, 42)]
      this.gouttes.lancer({ x: f.x, y: f.y, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 8, vz: 0, duree: hasard(0.6, 1.2), taille: hasard(1.5, 3.4), grossit: 3.5 }, auHasard(['#4a4562', '#6b6585', '#2f2b45']))
    }
    this.lampe.position.set(f.x, f.y, 20)
    this.lampe.intensity = 2600
    this.secousse = 0.6
  }

  /** Un fruit ou une bombe qui disparaît dans un petit nuage. */
  effacer(f: FruitVolant) {
    this.etoiler(f.x, f.y, '#ffffff', 9)
  }

  private etoiler(x: number, y: number, couleur: string, n: number) {
    for (let i = 0; i < n; i++) {
      const [a, v] = [(i / n) * 6.283 + Math.random(), hasard(12, 58)]
      this.etincelles.lancer({ x, y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, duree: hasard(0.35, 0.75), taille: hasard(0.5, 1.2), grossit: -0.8 }, i % 3 ? couleur : '#ffffff')
    }
  }

  // --- À chaque image ---

  private majFruits(e: EtatVerger) {
    for (const f of e.fruits) {
      let v = this.vus.get(f)
      const bombe = f.sorte === 'bombe'
      if (!v) {
        const corps = f.sorte === 'bombe' ? new Mesh(formeBombe(), this.matiereBombe) : new Mesh((f.vie ? formeGeante : formeFruit)(f.sorte), peauFruit(f.sorte))
        corps.castShadow = corps.receiveShadow = true
        const lueur = f.sorte === 'bombe' ? '#ff2d3f' : infosFruit(f.sorte).eclat
        const halo = lueur ? new Mesh(this.carre, new MeshBasicMaterial({ map: this.halo, color: lueur, transparent: true, blending: AdditiveBlending, depthWrite: false })) : null
        const objet = new Group()
        objet.add(corps)
        if (halo) {
          halo.position.z = -1.6
          objet.add(halo)
        }
        // La bombe et les fruits magiques restent de face, en se balançant, pour être reconnus ; les autres tournent dans tous les sens.
        const deFace = bombe || !!lueur
        if (!deFace) corps.quaternion.set(hasard(-1, 1), hasard(-1, 1), hasard(-1, 1), hasard(-1, 1)).normalize()
        const tour = deFace ? new Vector3() : new Vector3(hasard(-1, 1), hasard(-1, 1), hasard(-1, 1)).setLength(f.vie ? 0.55 : hasard(1.4, 2.8))
        this.rang = (this.rang + 1) % 5
        v = { objet, corps, z: (this.rang - 2) * 3.2, tour, halo, choc: 0 }
        this.vus.set(f, v)
        this.scene.add(objet)
      }
      v.objet.position.set(f.x, f.y, v.z)
      v.choc = Math.max(0, v.choc - e.dtReel * 5)
      const gonfle = 1 + v.choc * 0.14 * Math.sin(v.choc * 9)
      v.objet.scale.setScalar(f.rayon * gonfle)
      const w = v.tour.length()
      if (w > 0) v.corps.quaternion.premultiply(this.quat.setFromAxisAngle(this.vec.copy(v.tour).divideScalar(w), w * e.dt))
      if (w === 0) v.corps.rotation.set(0.1, Math.sin(e.temps * 2.1 + v.z) * 0.35, Math.sin(e.temps * 2.7 + v.z) * 0.22)
      if (v.halo) {
        v.halo.scale.setScalar(bombe ? 4.6 + Math.sin(e.temps * 9) * 0.5 : 5.4 + Math.sin(e.temps * 6) * 0.4)
        v.halo.material.opacity = bombe ? 0.75 : 0.95
      }
      if (bombe && Math.random() < e.dtReel * 60) {
        // Les étincelles au bout de la mèche.
        this.vec.set(BOUT_MECHE.x, BOUT_MECHE.y, 0).applyQuaternion(v.corps.quaternion).multiplyScalar(f.rayon).add(v.objet.position)
        this.etincelles.lancer({ x: this.vec.x, y: this.vec.y, z: this.vec.z + 1, vx: hasard(-14, 14), vy: hasard(-4, 20), vz: 0, duree: hasard(0.15, 0.35), taille: hasard(0.5, 1), grossit: -1 }, auHasard(['#ffe14d', '#ff9b2f', '#ffffff']))
      } else if (v.halo && !bombe && Math.random() < e.dtReel * 26) {
        this.etincelles.lancer({ x: f.x + hasard(-1, 1) * f.rayon, y: f.y + hasard(-1, 1) * f.rayon, z: v.z, vx: 0, vy: -6, vz: 0, duree: 0.6, taille: 0.6, grossit: -0.6 }, v.halo.material.color.getStyle())
      }
    }
    if (this.vus.size === e.fruits.length) return
    const encore = new Set(e.fruits)
    for (const [f, v] of this.vus) {
      if (encore.has(f)) continue
      this.scene.remove(v.objet)
      v.halo?.material.dispose()
      this.vus.delete(f)
    }
  }

  private majMoities(e: EtatVerger) {
    this.moities = this.moities.filter((m) => {
      m.age += e.dt
      m.vy -= GRAVITE * e.dt
      m.x += m.vx * e.dt
      m.y += m.vy * e.dt
      const angle = 1.15 * (1 - Math.exp(-7 * m.age)) + m.tour * m.age
      m.objet.quaternion.setFromAxisAngle(m.axe, angle).multiply(m.depart)
      m.objet.position.set(m.x, m.y, m.z)
      if (m.y > -45) return true
      this.scene.remove(m.objet)
      for (const g of m.formes) g.dispose()
      return false
    })
  }

  private majLames(e: EtatVerger) {
    this.lames.forEach((l, i) => {
      const points = (e.lames[i] ?? []).slice(-POINTS_LAME)
      for (const [o, epais] of [[l.lueur, 3.6], [l.coeur, 1.25]] as const) {
        o.visible = points.length > 1
        if (!o.visible) continue
        const pos = o.geometry.getAttribute('position')
        points.forEach((p, k) => {
          const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(points.length - 1, k + 1)]]
          const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
          // Fine à la queue, large près du doigt, pointue au bout.
          const vie = Math.max(0, 1 - p.age / DUREE_LAME)
          const w = epais * vie * (k === points.length - 1 ? 0.25 : 1)
          const [nx, ny] = [(-(b.y - a.y) / long) * w, ((b.x - a.x) / long) * w]
          pos.setXYZ(k * 2, p.x + nx, p.y + ny, 0)
          pos.setXYZ(k * 2 + 1, p.x - nx, p.y - ny, 0)
        })
        pos.needsUpdate = true
        o.geometry.setDrawRange(0, (points.length - 1) * 6)
      }
    })
  }

  private majDecor(e: EtatVerger) {
    const u = this.ciel.uniforms
    const c = this.cibles[Math.floor((e.numero - 1) / 5) % CIELS.length]
    const part = 1 - Math.exp(-e.dtReel * 0.9)
    u.t.value = e.temps
    u.forme.value = this.largeur / this.hauteur
    u.haut.value.lerp(c.haut, part)
    u.bas.value.lerp(c.bas, part)
    u.lueur.value.lerp(c.lueur, part)
    u.fete.value = e.fete
    u.gel.value = e.gel
    const p = this.lucioles.geometry.getAttribute('position')
    for (let i = 0; i < NB_LUCIOLES; i++) {
      // Elles montent doucement en se dandinant ; la largeur suit l'écran.
      let y = p.getY(i) + e.dtReel * (0.012 + (i % 5) * 0.005)
      if (y > 1.05) y -= 1.1
      p.setXY(i, p.getX(i) + Math.sin(e.temps * 0.8 + i * 1.7) * e.dtReel * 0.02, y)
    }
    p.needsUpdate = true
    this.lucioles.scale.set(e.large * 0.68, e.haut * 1.1, 1)
    this.lucioles.material.opacity = 0.7 + Math.sin(e.temps * 2) * 0.2
    this.papillons.animer(e.temps)
    this.champignons.forEach(({ g, halo, x }, i) => {
      g.position.set(x * e.large, 11.5 - (i % 2) * 1.6, 9)
      halo.material.opacity = 0.42 + Math.sin(e.temps * 1.3 + i * 2) * 0.16
    })
    this.branches.forEach((b, i) => {
      const s = i % 2 ? 1 : -1
      const k = Math.floor(i / 2)
      // Deux palmes tombent de chaque coin du haut, une autre dépasse du bord plus bas.
      const place = [[0.56, 1.1, 2.55], [0.4, 1.12, 2.95], [0.6, 0.86, 2.1]][k]
      b.position.set(s * e.large * place[0], e.haut * place[1], -18 - k * 4)
      b.scale.set(s * 46, 46, 46)
      b.rotation.z = -s * (place[2] + Math.sin(e.temps * 0.8 + i * 1.3) * 0.045)
    })
    // L'animal lève les bras quand on enchaîne, et suit la lame des yeux.
    this.pose += ((e.joie > 0 ? 1 : 0) - this.pose) * Math.min(1, e.dtReel * 12)
    const taille = Math.min(12.5, e.large * 0.13)
    this.perchoir.scale.setScalar(taille)
    this.perchoir.position.set(-e.large * 0.36, taille * 0.72, -30)
    this.animal.animer(e.temps, 0, this.pose, 0)
    const a = this.animal.groupe
    a.position.y = Math.abs(Math.sin(e.temps * 9)) * 0.42 * this.pose
    const but = Math.max(-0.9, Math.min(0.9, (e.regard.x - this.perchoir.position.x) / 70))
    a.rotation.y += (but - a.rotation.y) * Math.min(1, e.dtReel * 8)
  }

  private majEffets(e: EtatVerger) {
    this.eclats = this.eclats.filter((x) => {
      x.age += e.dtReel
      const k = x.age / x.duree
      if (k >= 1) {
        this.scene.remove(x.mesh)
        x.mesh.material.dispose()
        return false
      }
      const t = 0.4 + 0.6 * Math.sqrt(k)
      x.mesh.scale.set(x.tailleX * t, x.tailleY * (x.tailleX === x.tailleY ? t : 1 - k), 1)
      x.mesh.material.opacity = (1 - k) * (1 - k)
      return true
    })
    this.taches = this.taches.filter((t) => {
      t.age += e.dtReel
      t.mesh.material.opacity = 0.6 * Math.min(1, (3.2 - t.age) / 1.8)
      t.mesh.position.y -= e.dtReel * 0.9 // le jus coule un peu
      if (t.age < 3.2) return true
      this.retirerTache(t)
      return false
    })
    this.lampe.intensity *= Math.exp(-e.dtReel * 8)
    this.gouttes.animer(e.dt)
    this.etincelles.animer(e.dtReel)
  }

  dessiner(e: EtatVerger, l: number, h: number) {
    this.dimensionner(l, h)
    const c = this.camera
    // En z = 0, une unité fait exactement `u` pixels : on coupe bien là où passe le doigt.
    const recul = e.haut / 2 / Math.tan((c.fov * Math.PI) / 360)
    this.secousse = Math.max(0, this.secousse - e.dtReel)
    const choc = this.secousse * 3
    c.position.set(Math.sin(e.temps * 71) * choc, e.haut / 2 + Math.cos(e.temps * 83) * choc, recul)
    this.majDecor(e)
    this.majFruits(e)
    this.majMoities(e)
    this.majLames(e)
    this.majEffets(e)
    this.afficher()
  }

  liberer() {
    for (const m of this.moities) for (const g of m.formes) g.dispose()
    for (const x of this.eclats) x.mesh.material.dispose()
    for (const t of this.taches) t.mesh.material.dispose()
    for (const t of this.imagesTaches) t.dispose()
    this.halo.dispose()
    this.animal.liberer()
    this.papillons.liberer()
    super.liberer()
  }
}

// --- Les formes du décor ---

/** Une lame de feuille courbée, du pied (0) à la pointe, vers le haut. */
function brin(couleur: string, l: number, h: number, courbe: number): BufferGeometry {
  const g = new PlaneGeometry(1, 1, 4, 8)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, k] = [p.getX(i), p.getY(i) + 0.5]
    const large = Math.sin(Math.min(1, k * 1.05 + 0.12) * Math.PI) ** 0.8 * l
    p.setXYZ(i, x * large, k * h * (1 - courbe * k * 0.25), Math.abs(x) * large * 0.35 + courbe * k * k * h * 0.6)
  }
  g.computeVertexNormals()
  const q = piece(g, couleur)
  // Plus sombre au pied, plus clair à la pointe.
  const [pos, col] = [q.getAttribute('position'), q.getAttribute('color')]
  for (let i = 0; i < pos.count; i++) {
    const f = 0.35 + 0.75 * Math.max(0, Math.min(1, pos.getY(i) / h))
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f)
  }
  return q
}

function formeBuisson(): BufferGeometry {
  const verts = ['#1f7a4d', '#2b9458', '#176044', '#3aa85c', '#1a6b55']
  return souder(Array.from({ length: 30 }, (_, i) => {
    const x = ((i * 0.618) % 1) * 34 - 17
    return brin(verts[i % 5], 3.4 + (i % 3) * 0.8, 9 + ((i * 7) % 5) * 1.1, 0.7).rotateY((i % 2 ? 0.5 : -0.5) + Math.sin(i) * 0.5).rotateZ(-x * 0.02 + Math.sin(i * 5) * 0.4).translate(x, -3 - (i % 3), Math.sin(i * 3) * 4)
  }))
}

/** Une grande palme, haute de 1, ses folioles de chaque côté. */
function formePalme(): BufferGeometry {
  const tige = piece(new SphereGeometry(1, 8, 12), '#2c7a4a', { y: 0.5, t: [0.012, 0.52, 0.012] })
  const folioles = Array.from({ length: 26 }, (_, i) => {
    const [k, s] = [0.1 + (Math.floor(i / 2) / 13) * 0.88, i % 2 ? 1 : -1]
    const long = 0.4 * Math.sin((0.18 + k * 0.78) * Math.PI) + 0.06
    return brin(i % 4 < 2 ? '#1f7f58' : '#2a9465', 0.075, long, 0.35).rotateZ(-s * (1.15 - k * 0.6)).translate(0, k, 0)
  })
  return souder([tige, ...folioles])
}

/** Une éclaboussure blanche, à colorer. */
function imageTache(n: number): Texture {
  return imagePeinte(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff'
    const alea = (i: number) => {
      const s = Math.sin(i * 91.7 + n * 37.1) * 43758.5
      return s - Math.floor(s)
    }
    const rond = (x: number, y: number, r: number) => {
      ctx.beginPath()
      ctx.arc(128 + x, 128 + y, r, 0, 7)
      ctx.fill()
    }
    rond(0, 0, 38)
    for (let i = 0; i < 9; i++) rond(Math.cos(i * 0.7) * 26, Math.sin(i * 0.7) * 26, 14 + alea(i) * 16)
    for (let i = 0; i < 13; i++) {
      const [a, d, r] = [i * 0.483 + alea(i + 20) * 0.3, 56 + alea(i + 40) * 58, 3 + alea(i + 60) * 8]
      rond(Math.cos(a) * d, Math.sin(a) * d, r)
      if (alea(i + 80) < 0.55) {
        // Une coulure relie la goutte à la tache.
        ctx.beginPath()
        ctx.moveTo(128 + Math.cos(a - 0.2) * 34, 128 + Math.sin(a - 0.2) * 34)
        ctx.quadraticCurveTo(128 + Math.cos(a) * d * 0.7, 128 + Math.sin(a) * d * 0.7, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d)
        ctx.quadraticCurveTo(128 + Math.cos(a) * d * 0.7, 128 + Math.sin(a) * d * 0.7, 128 + Math.cos(a + 0.2) * 34, 128 + Math.sin(a + 0.2) * 34)
        ctx.fill()
      }
    }
  })
}
