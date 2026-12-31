import { DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry, type Object3D } from 'three'
import { souderMatieres as souder } from '../../rendu/matieres'
import { Etoffe } from './etoffes'
import { ACCESSOIRES, type Accessoire } from './accessoires'
import { plusTard } from './reserve'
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
  /** Jupe, robe, cape ou queue : ce qui suit les jambes (etoffes.ts). */
  souple: BufferGeometry | null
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

/** Ces gestes vont exprès jusqu'au visage : la main n'est pas écartée sur le côté, elle s'arrête devant. */
const AU_VISAGE = new Set(['boire', 'boireAssis', 'manger', 'croquer', 'dents', 'lecher', 'maquiller', 'telephoner', 'chanter', 'photo', 'cache', 'yeuxCaches', 'peur'])

/** La place que prend une tête dans chaque direction, avec ses cheveux et son chapeau (gardée avec la forme). */
const [TOURS, RANGS] = [24, 14]
/** Sous cette hauteur, ce n'est plus la tête. */
const BAS = -0.6
const volumes = new WeakMap<BufferGeometry, Float32Array>()
const direction = (x: number, y: number, z: number, r: number) =>
  Math.min(TOURS - 1, Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * TOURS)) * RANGS + Math.min(RANGS - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI) * RANGS))
export function volumeDe(g: BufferGeometry): Float32Array {
  let v = volumes.get(g)
  if (v) return v
  v = new Float32Array(TOURS * RANGS)
  const p = g.attributes.position
  // Les triangles se partagent leurs coins : un coin sur trois suffit pour les voir tous.
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const r = Math.hypot(x, y, z)
    // Des cheveux longs qui tombent dans le dos ne comptent pas : ils passent derrière les bras.
    if (r < 0.01 || y < BAS) continue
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
function formeObjet(id: string): BufferGeometry {
  let g = formesObjets.get(id)
  if (!g) formesObjets.set(id, (g = souder(ACCESSOIRES[id].forme())))
  return g
}
/** Quelqu'un va s'en servir ici : les plus détaillés se fabriquent d'avance, un par un. */
export const prevoirObjets = (...ids: string[]) => ids.forEach((id) => plusTard(() => enveloppe(formeObjet(id))))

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
  private etoffe: Etoffe | null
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
  private torse: Float32Array
  /** Ce qui ne doit entrer ni dans la tête ni dans le buste, pour chaque bras : des boules (x, y, z, rayon) dans le repère du bras. */
  private boules: [Boule[], Boule[]]
  /** De combien chaque bras s'écarte (z) et se baisse (x) pour cela. */
  private large = [[0, 0], [0, 0]]

  constructor(f: Corps, m: Mesures) {
    this.m = m
    this.volume = volumeDe(f.tete)
    this.torse = volumeDe(f.corps)
    this.boules = [this.membre(), this.membre()]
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
    this.etoffe = f.souple && new Etoffe(f.souple, this.matiere, m.hanche - m.buste)
    if (this.etoffe) this.buste.add(this.etoffe.mesh)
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
    this.boules = [this.membre(), this.membre()]
    this.objets = objets.map((id) => {
      const a: Accessoire = ACCESSOIRES[id]
      const g = formeObjet(id)
      const o = new Mesh(g, this.matiere)
      // Un casque se met par-dessus les cheveux.
      if (CASQUES.has(id)) o.scale.setScalar(this.tourDeTete())
      if (a.ou === 'torse') this.buste.add(o)
      else if (a.ou === 'tete') this.tete.add(o)
      else if (a.ou === 'corps') this.bascule.add(o)
      else {
        o.position.y = -this.m.bras
        const i = a.ou === 'droite' ? 0 : 1
        this.bras[i].add(o)
        this.boules[i].push(...enveloppe(g).map(([x, y, z, r]): Boule => [x, y - this.m.bras, z, r]))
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
      const but = this.couche ? LIBRE : this.ecarter(i, x, z)
      const l = this.large[i]
      // Il s'écarte tout de suite, et revient doucement.
      for (const k of [0, 1]) l[k] += (but[k] - l[k]) * Math.min(1, dt * (Math.abs(but[k]) > Math.abs(l[k]) ? 60 : 6))
      this.bras[i].rotation.set(x + l[1], 0, (i ? 1 : -1) * (z + l[0]))
    })
    for (const o of this.objets) if (o.parent === this.bras[0]) o.rotation.x = q.o
    this.etoffe?.poser(q.jd - q.bx, q.jg - q.bx, q.jz, elan)
    if (!this.yeux) return
    this.yeux.visible = !this.couche
    this.yeux.scale.y = Math.max(0.08, Math.min(1, Math.abs(((temps + m.echelle * 9) % 3.9) - 0.12) * 11))
  }

  /** 1 pour des cheveux courts, un peu plus pour des cheveux épais. */
  private tourDeTete() {
    const haut = [2, 3, 4, 5].flatMap((rang) => Array.from({ length: TOURS }, (_, t) => this.volume[t * RANGS + rang])).sort((a, b) => a - b)
    return Math.max(1, Math.min(1.2, haut[Math.floor(haut.length * 0.9)] / 0.62))
  }

  /** L'avant-bras et la main. */
  private membre(): Boule[] {
    const l = this.m.bras
    return [[0, -l, 0.01, 0.1], [0, -l * 0.72, 0, 0.095], [0, -l * 0.5, 0, 0.05]]
  }

  /** Tout est-il hors de la tête et du buste, avec ce bras à cet angle ? `main` : on ne regarde que la main. */
  private libre(cote: number, x: number, z: number, main = false): boolean {
    const { epaule } = this.m
    const s = cote ? 1 : -1
    const [cx, sx, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(z), s * Math.sin(z)]
    return this.boules[cote].every(([a, b, c, r], n) => {
      if (main && n) return true
      const [px, h] = [a * cz - b * sz, a * sz + b * cz]
      point.set(s * epaule[0] + px, epaule[1] + h * cx - c * sx, h * sx + c * cx)
      // Le bras part du buste : seule la main (et ce qu'elle tient) ne doit pas y entrer.
      if (n === 0 || n > 2) {
        const t = point.length()
        if (t < this.torse[direction(point.x, point.y, point.z, t || 1)] + r * 0.75) return false
      }
      point.applyMatrix4(versTete)
      const t = point.length()
      return t > this.volume[direction(point.x, point.y, point.z, t || 1)] + r
    })
  }

  /** De combien écarter et baisser ce bras pour que rien n'entre dans la tête ni dans le buste, quelle que soit la coiffure. */
  private ecarter(cote: number, x: number, z: number): readonly [number, number] {
    if (this.libre(cote, x, z)) return LIBRE
    const visage = AU_VISAGE.has(this.nom)
    // Un bras très haut redescend sur le côté ; les autres s'ouvrent.
    const sens = z > 1.4 ? -1 : 1
    // Si le bras ne trouve pas de place, au moins la main.
    for (const main of [false, true]) for (let plus = 0.05; plus < 1.6; plus += 0.05) {
      // Vers le visage, la main s'arrête juste devant. Un bras tendu devant le ventre se lève un peu.
      if (visage && this.libre(cote, x + plus, z, main)) return [0, plus]
      if (!visage && this.libre(cote, x, z + sens * plus, main)) return [sens * plus, 0]
      if (!visage && x < -0.3 && x > -1.3 && this.libre(cote, x - plus, z, main)) return [0, -plus]
    }
    return LIBRE
  }
}
type Boule = [x: number, y: number, z: number, r: number]
const LIBRE = [0, 0] as const
const enveloppes = new WeakMap<BufferGeometry, Boule[]>()
/** Quelques points qui font le tour d'un objet tenu dans la main : les plus loin dans quatorze directions. */
function enveloppe(g: BufferGeometry): Boule[] {
  let e = enveloppes.get(g)
  if (e) return e
  const p = g.attributes.position
  e = []
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    if (![1, 3].includes(Math.abs(x) + Math.abs(y) + Math.abs(z))) continue
    let [loin, qui] = [-Infinity, 0]
    for (let i = 0; i < p.count; i += 3) {
      const d = p.getX(i) * x + p.getY(i) * y + p.getZ(i) * z
      if (d > loin) [loin, qui] = [d, i]
    }
    e.push([p.getX(qui), p.getY(qui), p.getZ(qui), 0.012])
  }
  enveloppes.set(g, e)
  return e
}
const versTete = new Matrix4()
const point = new Vector3()
