import { DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry, type Object3D } from 'three'
import { souderMatieres as souder } from '../../rendu/matieres'
import { ACCESSOIRES, type Accessoire } from './accessoires'
import { GESTES, REPOS, type Geste, type Pose } from './gestes'

/*
 * Un personnage articulé (enfant ou adulte) : il marche, et il fait les gestes de gestes.ts en tenant les objets
 * de accessoires.ts. Il passe d'un geste à l'autre en douceur. Il regarde vers les z positifs, les pieds en y = 0.
 */

export interface Personnage {
  groupe: Group
  /** Hauteur des fesses quand il est assis (0 pour Alma). */
  readonly assise: number
  /** Hauteur du sommet de la tête, dans l'appartement. */
  hauteur: number
  /** `pas` : avancée des pas ; `elan` de 0 (arrêté) à 1 (il marche). */
  animer: (dt: number, temps: number, pas: number, elan: number) => void
  /** Un geste par son nom, avec les objets qu'il tient. Rien = il se repose. */
  faire: (geste?: string, objets?: readonly string[]) => void
  /** Couché sur le dos, les yeux fermés. */
  coucher: (oui: boolean) => void
  /** Tourne la tête (radians), pour regarder quelqu'un. */
  regard: number
}

export interface Corps {
  corps: BufferGeometry
  tete: BufferGeometry
  yeux: BufferGeometry | null
  bras: BufferGeometry
  gauche: BufferGeometry
  droite: BufferGeometry
}
export interface Mesures {
  echelle: number
  hanche: number
  buste: number
  /** Hauteur de la tête au-dessus du buste, et sa taille. */
  tete: number
  tailleTete: number
  epaule: [x: number, y: number]
  bras: number
  yeux: number
}

/** Ces gestes vont exprès jusqu'au visage : on n'écarte pas la main. */
const AU_VISAGE = new Set(['boire', 'manger', 'dents', 'lecher', 'maquiller', 'telephoner', 'chanter', 'photo', 'cache', 'yeuxCaches'])

/** La place que prend une tête dans chaque direction, avec ses cheveux et son chapeau (gardée avec la forme). */
const [TOURS, RANGS] = [24, 14]
const volumes = new WeakMap<BufferGeometry, Float32Array>()
const direction = (x: number, y: number, z: number, r: number) =>
  Math.min(TOURS - 1, Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * TOURS)) * RANGS + Math.min(RANGS - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI) * RANGS))
function volumeDe(g: BufferGeometry): Float32Array {
  let v = volumes.get(g)
  if (v) return v
  v = new Float32Array(TOURS * RANGS)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const r = Math.hypot(x, y, z)
    if (r < 0.01) continue
    const d = direction(x, y, z, r)
    if (r > v[d]) v[d] = r
  }
  volumes.set(g, v)
  return v
}

/** Ces casques remplacent le chapeau au lieu de s'y ajouter. */
const CASQUES = new Set(['bombe', 'casquePompier'])

const CLES = Object.keys(REPOS) as (keyof Pose)[]
const formesObjets = new Map<string, BufferGeometry>()

export class Pantin implements Personnage {
  readonly groupe = new Group()
  readonly hauteur: number
  regard = 0
  /** Hauteur des fesses quand il est assis. */
  readonly assise: number
  /** Le corps, qui bascule pour se coucher. */
  private bascule = new Group()
  private buste = new Group()
  readonly tete = new Group()
  private bras: Mesh[]
  private jambes: Mesh[]
  private yeux: Mesh | null
  private geste: Geste | null = null
  private nom = ''
  private debut = 0
  private pose: Pose = { ...REPOS }
  private avant: Pose = { ...REPOS }
  private passage = 1
  private allonge = 0
  private couche = false
  private objets: Mesh[] = []
  private tenus = ''
  private m: Mesures
  private matiere: MeshStandardMaterial
  private volume: Float32Array
  /** La tête sans chapeau, pour mettre le casque d'équitation. */
  sousCasque: (() => BufferGeometry) | null = null
  private visage: Mesh
  private coiffee: BufferGeometry
  /** De combien chaque bras s'écarte pour ne pas entrer dans la tête. */
  private large = [0, 0]

  constructor(f: Corps, m: Mesures) {
    this.m = m
    this.volume = volumeDe(f.tete)
    this.matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: DoubleSide })
    this.hauteur = (m.buste + m.tete + 0.56 * m.tailleTete) * m.echelle
    this.assise = (m.hanche - 0.12) * m.echelle
    const montrer = (g: BufferGeometry, parent: Group, x = 0, y = 0) => {
      const o = new Mesh(g, this.matiere)
      o.receiveShadow = true
      o.position.set(x, y, 0)
      parent.add(o)
      return o
    }
    this.groupe.add(this.bascule)
    this.groupe.scale.setScalar(m.echelle)
    this.bascule.add(this.buste)
    this.buste.position.y = m.buste
    this.tete.position.set(0, m.tete, 0.02)
    this.tete.scale.setScalar(m.tailleTete)
    this.buste.add(this.tete)
    montrer(f.corps, this.buste)
    this.visage = montrer(f.tete, this.tete)
    this.coiffee = f.tete
    this.yeux = f.yeux && montrer(f.yeux, this.tete, 0, m.yeux)
    this.jambes = [montrer(f.gauche, this.bascule, -0.165, m.hanche), montrer(f.droite, this.bascule, 0.165, m.hanche)]
    this.bras = [-1, 1].map((c) => montrer(f.bras, this.buste, c * m.epaule[0], m.epaule[1]))
  }

  faire(nom = '', objets: readonly string[] = []) {
    if (nom === this.nom && objets.join() === this.tenus) return
    this.nom = nom
    this.tenus = objets.join()
    this.geste = GESTES[nom] ?? null
    this.avant = { ...this.pose }
    this.passage = 0
    this.debut = -1
    for (const o of this.objets) o.removeFromParent()
    this.visage.geometry = (objets.some((o) => CASQUES.has(o)) && this.sousCasque?.()) || this.coiffee
    this.volume = volumeDe(this.visage.geometry)
    this.objets = objets.map((id) => {
      const a: Accessoire = ACCESSOIRES[id]
      let g = formesObjets.get(id)
      if (!g) formesObjets.set(id, (g = souder(a.forme())))
      const o = new Mesh(g, this.matiere)
      // Un casque se met par-dessus les cheveux.
      if (CASQUES.has(id)) o.scale.setScalar(this.tourDeTete())
      if (a.ou === 'torse') this.buste.add(o)
      else if (a.ou === 'tete') this.tete.add(o)
      else if (a.ou === 'corps') this.bascule.add(o)
      else {
        o.position.y = -this.m.bras
        this.bras[a.ou === 'droite' ? 0 : 1].add(o)
      }
      return o
    })
  }

  /** Un casque posé sur la tête, à la place du chapeau. Rend le tour de tête (1 = cheveux courts). */
  casquer(casque: Object3D): number {
    this.coiffee = this.visage.geometry = this.sousCasque?.() ?? this.coiffee
    this.volume = volumeDe(this.coiffee)
    this.tete.add(casque)
    return this.tourDeTete()
  }
  /** Une autre expression du visage. */
  grimace(tete: BufferGeometry, yeux: BufferGeometry) {
    this.coiffee = this.visage.geometry = tete
    if (this.yeux) this.yeux.geometry = yeux
  }
  /** Cache les bras et les jambes, et rend ces quatre attaches : gauche, droite, puis les hanches. */
  sansMembres(): { bras: Object3D[]; jambes: Object3D[]; matiere: MeshStandardMaterial } {
    for (const o of [...this.bras, ...this.jambes]) o.visible = false
    return { bras: this.bras, jambes: this.jambes, matiere: this.matiere }
  }

  coucher(oui: boolean) {
    this.couche = oui
  }

  animer(dt: number, temps: number, pas: number, elan: number) {
    if (this.debut < 0) this.debut = temps
    const p: Pose = { ...REPOS }
    // Au repos : il respire et regarde un peu autour de lui.
    p.dz = p.gz = 0.3 + Math.sin(temps * 1.8) * 0.03
    p.y = Math.sin(temps * 2.2) * 0.012
    p.ty = Math.sin(temps * 0.7) * 0.22
    p.tz = Math.sin(temps * 1.1) * 0.035
    if (this.geste) this.geste(temps - this.debut, p)
    else {
      p.dx = Math.sin(pas) * -0.8 * elan
      p.gx = Math.sin(pas + Math.PI) * -0.8 * elan
      p.ty *= 1 - elan
      p.tx -= 0.05 * elan
    }
    if (elan > 0.03) {
      p.jd += Math.sin(pas) * 0.75 * elan
      p.jg += Math.sin(pas + Math.PI) * 0.75 * elan
      p.y += Math.abs(Math.sin(pas)) * 0.06 * elan
      p.bx += 0.07 * elan
      p.by += Math.sin(pas) * 0.09 * elan
    }
    this.passage = Math.min(1, this.passage + dt / 0.35)
    const k = this.passage * this.passage * (3 - 2 * this.passage)
    for (const c of CLES) this.pose[c] = this.avant[c] + (p[c] - this.avant[c]) * k

    const q = this.pose
    const { m } = this
    this.allonge += ((this.couche ? 1 : 0) - this.allonge) * Math.min(1, dt * 7)
    this.bascule.rotation.x = (-Math.PI / 2) * this.allonge
    this.bascule.position.y = q.y
    const lever = [Math.max(0, Math.cos(pas)), Math.max(0, -Math.cos(pas))]
    this.jambes[0].rotation.set(q.jd, 0, -q.jz)
    this.jambes[1].rotation.set(q.jg, 0, q.jz)
    this.jambes.forEach((j, i) => (j.position.y = m.hanche + lever[i] * 0.07 * elan))
    this.buste.rotation.set(q.bx, q.by, q.bz)
    // Penché, le haut du corps tourne autour des hanches et non de son milieu.
    const h = m.buste - m.hanche
    this.buste.position.set(-Math.sin(q.bz) * h, m.hanche + Math.cos(q.bx) * h, Math.sin(q.bx) * h)
    // Il lève un peu le nez : vu d'en haut, on voit mieux son visage.
    this.tete.rotation.set(q.tx, q.ty + this.regard, q.tz)
    this.tete.updateMatrix()
    versTete.copy(this.tete.matrix).invert()
    ;[[q.dx, q.dz], [q.gx, q.gz]].forEach(([x, z], i) => {
      const but = AU_VISAGE.has(this.nom) ? 0 : this.ecarter(i, x, z)
      // Il s'écarte vite, et revient doucement.
      this.large[i] += (but - this.large[i]) * Math.min(1, dt * (Math.abs(but) > Math.abs(this.large[i]) ? 40 : 6))
      this.bras[i].rotation.set(x, 0, (i ? 1 : -1) * (z + this.large[i]))
    })
    if (!this.yeux) return
    this.yeux.visible = !this.couche
    this.yeux.scale.y = Math.max(0.08, Math.min(1, Math.abs(((temps + m.echelle * 9) % 3.9) - 0.12) * 11))
  }

  /** 1 pour des cheveux courts, un peu plus pour des cheveux épais. */
  private tourDeTete() {
    const haut = [2, 3, 4, 5].flatMap((rang) => Array.from({ length: TOURS }, (_, t) => this.volume[t * RANGS + rang])).sort((a, b) => a - b)
    return Math.max(1, Math.min(1.2, haut[Math.floor(haut.length * 0.9)] / 0.62))
  }

  /** De combien écarter ce bras pour que la main et l'avant-bras restent hors de la tête, quelle que soit la coiffure. */
  private ecarter(cote: number, x: number, z: number): number {
    // Le bras est bas : rien à craindre.
    if (Math.cos(x) * Math.cos(z) > 0.35) return 0
    const { epaule, bras } = this.m
    const s = cote ? 1 : -1
    // Un bras déjà très haut redescend sur le côté ; les autres s'ouvrent.
    const sens = z > 1.4 ? -1 : 1
    for (let plus = 0; plus < 2.2; plus += 0.08) {
      const a = z + sens * plus
      const libre = [1.12, 0.75].every((part) => {
        const l = bras * part
        point.set(s * (epaule[0] + Math.sin(a) * l), epaule[1] - Math.cos(a) * Math.cos(x) * l, -Math.cos(a) * Math.sin(x) * l).applyMatrix4(versTete)
        const r = point.length()
        return r > this.volume[direction(point.x, point.y, point.z, r || 1)] + 0.07
      })
      if (libre) return sens * plus
    }
    return 0
  }
}
const versTete = new Matrix4()
const point = new Vector3()
