import { DoubleSide, Group, Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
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
  private m: Mesures
  private matiere: MeshStandardMaterial

  constructor(f: Corps, m: Mesures) {
    this.m = m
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
    montrer(f.tete, this.tete)
    this.yeux = f.yeux && montrer(f.yeux, this.tete, 0, m.yeux)
    this.jambes = [montrer(f.gauche, this.bascule, -0.165, m.hanche), montrer(f.droite, this.bascule, 0.165, m.hanche)]
    this.bras = [-1, 1].map((c) => montrer(f.bras, this.buste, c * m.epaule[0], m.epaule[1]))
  }

  faire(nom = '', objets: readonly string[] = []) {
    if (nom === this.nom && objets.length === this.objets.length) return
    this.nom = nom
    this.geste = GESTES[nom] ?? null
    this.avant = { ...this.pose }
    this.passage = 0
    this.debut = -1
    for (const o of this.objets) o.removeFromParent()
    this.objets = objets.map((id) => {
      const a: Accessoire = ACCESSOIRES[id]
      let g = formesObjets.get(id)
      if (!g) formesObjets.set(id, (g = souder(a.forme())))
      const o = new Mesh(g, this.matiere)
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
    this.bras[0].rotation.set(q.dx, 0, -q.dz)
    this.bras[1].rotation.set(q.gx, 0, q.gz)
    // Il lève un peu le nez : vu d'en haut, on voit mieux son visage.
    this.tete.rotation.set(q.tx, q.ty + this.regard, q.tz)
    if (!this.yeux) return
    this.yeux.visible = !this.couche
    this.yeux.scale.y = Math.max(0.08, Math.min(1, Math.abs(((temps + m.echelle * 9) % 3.9) - 0.12) * 11))
  }
}
