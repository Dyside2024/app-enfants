import { Euler, InstancedMesh, Matrix4, Mesh, Plane, Quaternion, Vector3, type Object3D } from 'three'
import { souderMatieres } from '../../rendu/matieres'
import { jouerBravo, jouerGlisse, jouerRire, jouerSaut, jouerSerie } from '../../ui/bruitages'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie } from '../decor/nature'
import { ligne } from '../../velo/longtail'
import { arche, ASSISE, ASSIS, engin, etoile, fanionPorte, tasDeNeige, tremplin, type Glisse } from './decor'
import { DEMI, hauteur, inclinaison, LONG, pente, pisteLuge, pisteSki, LUGE, SKI } from './plan'
import type { Station } from './ski'

/*
 * Le ski et la luge. On monte (télésiège, ou Papa qui tire la luge), puis on glisse jusqu'au village : l'enfant va là où
 * est le doigt, et descend tout seul si personne ne touche. On ne tombe pas, on ne perd rien : un tas de neige éclate,
 * on rit, et on repart. `d` est la distance qui reste jusqu'au village, `u` l'écart au milieu de la piste.
 */

const PI = Math.PI
const DEPART = LONG - 5
/** L'enfant s'arrête ici, dans le village. */
const FIN = -3

type Sorte = 'porte' | 'tremplin' | 'tas' | 'etoile' | 'arche'
interface Chose {
  sorte: Sorte
  d: number
  u: number
}
/** Ce que l'on rencontre, du haut vers le bas : d'abord facile, puis un peu plus de tout. */
const SKI_FIXES: Chose[] = [
  ...([[164, -1], [152, 1], [141, -1], [118, 1.4], [107, -1.6], [96, 1.4], [70, -1.6], [59, 1.6], [48, -1.4], [27, 1], [17, 0]] as const).map(([d, u]): Chose => ({ sorte: 'porte', d, u })),
  ...([[130, 0], [83, 1.2], [37, -0.6]] as const).map(([d, u]): Chose => ({ sorte: 'tremplin', d, u })),
]
const SKI_TAS: Chose[] = ([[146, 2.6], [112, -2.8], [101, 2.9], [64, 2.4], [54, -2.6], [43, 2.6], [22, -2.8]] as const).map(([d, u]) => ({ sorte: 'tas', d, u }))
const LUGE_FIXES: Chose[] = [[158, 0], [122, 0], [86, 0], [50, 0], [18, 0]].map(([d, u]) => ({ sorte: 'arche', d, u }))
const LUGE_TAS: Chose[] = ([[140, 0.6], [104, -0.6], [68, 0.5], [34, -0.5]] as const).map(([d, u]) => ({ sorte: 'tas', d, u }))
/** Les étoiles changent de place à chaque descente. */
const traineeSki = (n: number): Chose[] => [172, 160, 147, 135, 126, 113, 102, 90, 78, 66, 53, 42, 32, 21].flatMap((d, i) => {
  const cote = Math.sin(i * 2.1 + n * 1.7) * 2.6
  return serie(3, (k): Chose => ({ sorte: 'etoile', d: d - k * 1.7, u: cote + Math.sin(i + n) * k * 0.4 }))
})
const traineeLuge = (n: number): Chose[] => [174, 164, 152, 146, 133, 127, 115, 109, 97, 91, 79, 73, 61, 55, 43, 28, 23].flatMap((d, i) => serie(3, (k): Chose => ({ sorte: 'etoile', d: d - k * 1.6, u: Math.sin(i * 1.9 + n * 1.3 + k * 0.35) * 1.05 })))

/** Les portes, les tremplins et les arches restent en place : on les voit aussi depuis le village. */
export function decorDesPistes(m: Station): Object3D[] {
  const sur = (piste: (d: number) => number, c: Chose, g: ReturnType<typeof tremplin>, decale = 0) => {
    const a = inclinaison(c.d)
    return g.map((q) => q.rotateX(a).translate(piste(c.d) + c.u + decale, pente(c.d), -c.d))
  }
  return [
    m.objetPose(SKI_FIXES.flatMap((c, i) => c.sorte === 'tremplin' ? sur(pisteSki, c, tremplin()) : [-1, 1].flatMap((s) => sur(pisteSki, c, fanionPorte(i % 2 ? '#3a8ee6' : '#e8483f', s), s * 1.75)))),
    m.objetPose(LUGE_FIXES.flatMap((c) => sur(pisteLuge, c, arche(2.35)))),
  ]
}

const [quat, tourne, point, taille, matrice] = [new Quaternion(), new Euler(0, 0, 0, 'YXZ'), new Vector3(), new Vector3(1, 1, 1), new Matrix4()]

abstract class Descente implements Partie {
  readonly degage = true
  readonly suivi = true
  protected m: Station
  protected etape: 'monte' | 'pret' | 'descend' | 'arrive' = 'monte'
  protected t = 0
  protected glisse: Glisse
  protected engin!: Mesh
  protected d = DEPART
  protected u = 0
  protected v = 0
  /** La hauteur au-dessus de la neige, et sa vitesse. */
  protected a = 0
  protected va = 0
  protected angle = 0
  private penche = 0
  private vise: number | null = null
  /** Le doigt levé, l'enfant garde sa place sur la piste (l'écart au milieu). */
  private garde: number | null = null
  private doigt = false
  private prises = 0
  private descentes = 0
  private figure = 0
  private figures = 0
  private touches = 0
  private etoiles: InstancedMesh
  private tas: InstancedMesh
  private lesEtoiles: (Chose & { vue: boolean })[] = []
  private lesTas: (Chose & { vue: boolean })[] = []
  private plan = new Plane()
  abstract readonly boutons: Bouton[]
  protected abstract piste(d: number): number
  protected abstract fixes: Chose[]
  protected abstract obstacles: Chose[]
  protected abstract trainee(n: number): Chose[]
  protected abstract readonly demi: number
  protected abstract readonly vitesse: number
  /** Le geste de l'enfant : en glissant, en l'air, à l'arrivée. */
  protected abstract geste(quand: 'glisse' | 'air' | 'arrive'): void
  protected abstract monter(dt: number): void
  protected abstract cadreMonte(): Cadre
  protected abstract readonly nom: string

  constructor(m: Station, glisse: Glisse) {
    this.m = m
    this.glisse = glisse
    m.joueur.groupe.rotation.order = 'YXZ'
    const instances = (g: ReturnType<typeof etoile>, n: number) => {
      const o = new InstancedMesh(souderMatieres(g), m.matiere, n)
      o.position.y = 0.05 // pas de neige posée dessus
      o.frustumCulled = false
      m.scene.add(o)
      return o
    }
    this.etoiles = instances(etoile(), 60)
    this.tas = instances(tasDeNeige(), 8)
  }
  /** À la fin du constructeur de chaque jeu. */
  protected commencer() {
    this.choisir(this.glisse)
    this.repartir()
  }
  compte = () => this.prises
  choisir(id: string) {
    this.glisse = id as Glisse
    this.m.actif = id
    this.engin?.removeFromParent()
    this.engin?.geometry.dispose()
    this.engin = this.m.objet(engin(this.glisse), 0, 0.05, 0, true)
    this.engin.rotation.order = 'YXZ'
    if (this.etape === 'descend') this.geste(this.a > 0.05 ? 'air' : 'glisse')
  }

  /** On remonte. */
  protected repartir() {
    this.etape = 'monte'
    this.t = 0
    this.vise = this.garde = null
    this.u = this.v = this.a = this.va = 0
    this.lesEtoiles = this.trainee(this.descentes).map((c) => ({ ...c, vue: true }))
    this.lesTas = this.obstacles.map((c) => ({ ...c, vue: true }))
    this.poserChoses()
    this.m.regarder(27)
  }
  /** Tout en haut, prêt à glisser. */
  protected enHaut() {
    this.etape = 'pret'
    this.t = 0
    this.d = DEPART
    this.geste('glisse')
    this.m.regarder(42)
  }

  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.doigt = false
      if (this.vise !== null) this.garde = this.borner(this.vise - this.piste(this.d))
      this.vise = null
      return
    }
    if (d.sorte === 'pose') {
      this.doigt = true
      if (this.etape === 'monte') {
        // Un petit toucher de plus, et l'on est déjà en haut.
        if (this.t > 1.1) this.enHaut()
        return
      }
      if (this.etape === 'arrive') {
        if (this.t > 1.2) this.repartir()
        return
      }
      this.touches++
      if (this.etape === 'pret') this.partir()
      if (this.a > 0.12 && this.figures < 3) {
        this.figures++
        jouerSaut()
      }
    }
    if (!this.doigt || this.etape === 'monte' || this.etape === 'arrive') return
    // L'enfant va sous le doigt.
    this.plan.setFromNormalAndCoplanarPoint(point.set(0, 0, 1), this.engin.position)
    const p = this.m.surPlan(d.ecran, this.plan)
    if (p) this.vise = p.x
  }
  private borner(u: number) {
    return Math.max(-this.demi, Math.min(this.demi, u))
  }
  private partir() {
    this.etape = 'descend'
    this.t = 0
    this.v = Math.max(this.v, 3.5)
    jouerSaut()
  }

  image(dt: number) {
    this.t += dt
    if (this.etape === 'monte') this.monter(dt)
    else {
      if (this.etape === 'pret' && this.t > 2.2) this.partir()
      if (this.etape === 'descend') this.descendre(dt)
      this.poserEnfant(dt)
    }
    for (let i = 0; i < this.lesEtoiles.length; i++) if (this.lesEtoiles[i].vue && Math.abs(this.lesEtoiles[i].d - this.d) < 60) this.poserEtoile(i)
    this.etoiles.instanceMatrix.needsUpdate = true
  }

  private descendre(dt: number) {
    const { m } = this
    const avant = this.d
    // Le village approche : on freine en douceur.
    const but = this.d < 10 ? Math.max(1.1, this.d * 0.75 + 3.6) : this.vitesse
    this.v += (but - this.v) * Math.min(1, dt * (this.d < 10 ? 2.6 : 0.7))
    this.d -= this.v * dt
    // À gauche ou à droite, vers le doigt.
    const libre = this.vise === null && this.garde === null
    const cible = this.vise !== null ? this.borner(this.vise - this.piste(this.d)) : (this.garde ?? 0)
    const du = this.d < 3 ? 0 : Math.max(-6.5, Math.min(6.5, (cible - this.u) * 4.2)) * (libre ? 0.3 : 1)
    this.u += du * dt
    const dx = this.piste(this.d - 0.5) - this.piste(this.d + 0.5) + du / Math.max(3, this.v)
    this.angle += (Math.atan2(dx, 1) - this.angle) * Math.min(1, dt * 8)
    this.penche += (-du * 0.045 - this.penche) * Math.min(1, dt * 7)

    if (this.a > 0 || this.va > 0) {
      this.a += this.va * dt
      this.va -= 7.2 * dt
      if (this.a <= 0) {
        this.a = this.va = 0
        const [x, y, z] = this.ou()
        m.poudre(x, y, z, 18, 1.1, this.v * 0.6)
        this.geste('glisse')
        if (this.figures) {
          jouerBravo()
          m.feter({ x, z: z + 1.5 }, 4 + this.figures * 4, y + 1.6)
        }
        this.figures = 0
      }
    } else {
      jouerGlisse(Math.min(1, this.v / 11))
      if (Math.random() < dt * 34) {
        const [x, y, z] = this.ou()
        m.poudre(x - du * 0.04, y + 0.03, z - 0.5, 1 + Math.round(Math.abs(du) * 0.4), 0.45 + Math.abs(du) * 0.06, this.v * 0.55)
      }
    }
    this.figure += (this.figures * PI * 2 - this.figure) * Math.min(1, dt * 6)
    if (!this.figures && this.figure > PI) this.figure = 0

    const croise = (c: Chose) => avant > c.d && this.d <= c.d
    for (const c of this.fixes) {
      if (!croise(c)) continue
      const [x, y, z] = this.ou()
      if (c.sorte === 'tremplin' && Math.abs(this.u - c.u) < 1.7) {
        this.va = 4.6
        this.a = 0.5
        this.geste('air')
        jouerSaut()
        jouerRire(1.5)
      } else if (c.sorte === 'porte' && Math.abs(this.u - c.u) < 1.8) {
        jouerSerie(this.portes++ % 10)
        m.feter({ x, z: z + 1.6 }, 3, y + 1.5)
      } else if (c.sorte === 'arche') {
        jouerSerie(this.portes++ % 10)
        this.v = Math.min(this.vitesse + 3.5, this.v + 3.5)
        m.poudre(x, y + 1.9, z + 1, 14, 0.8, this.v)
      }
    }
    this.lesTas.forEach((c, i) => {
      if (!c.vue || Math.abs(c.d - this.d) > 0.7 || Math.abs(c.u - this.u) > 0.85 || this.a > 0.55) return
      c.vue = false
      this.poserTas(i)
      const [x, y, z] = this.ou()
      this.v *= 0.5
      this.va = 1.7
      this.a = 0.02
      m.eclater(x, y + 0.4, z + 0.5, 40)
      jouerRire(1.45)
    })
    this.lesEtoiles.forEach((c, i) => {
      if (!c.vue || Math.abs(c.d - this.d) > 0.75 || Math.abs(c.u - this.u) > 0.95) return
      c.vue = false
      this.poserEtoile(i)
      this.prises++
      jouerSerie((this.prises - 1) % 10)
    })
    if (this.d > FIN) return
    this.d = FIN
    this.v = 0
    this.etape = 'arrive'
    this.t = 0
    this.descentes++
    this.geste('arrive')
    const [x, y, z] = this.ou()
    m.poudre(x, y, z, 26, 1.2, 1.4)
    m.feter({ x, z }, 14, 1.4)
    jouerBravo()
    m.reussi(this.nom)
  }
  private portes = 0
  /** Le point de la piste sous l'enfant. */
  protected ou(): [number, number, number] {
    const x = this.piste(this.d) + this.u
    return [x, hauteur(x, -this.d), -this.d]
  }

  /** L'enfant et ce sur quoi il glisse, posés sur la pente. */
  protected poserEnfant(dt: number) {
    const [x, y, z] = this.ou()
    const air = Math.min(1, this.a * 1.6)
    if (this.etape === 'arrive') {
      this.angle *= Math.exp(-dt * 4)
      this.penche *= Math.exp(-dt * 6)
    }
    tourne.set(inclinaison(this.d) * (1 - air * 0.7), this.angle + this.figure, this.penche)
    this.installer(x, y + this.a, z)
  }
  /** Pose l'engin en ce point avec l'inclinaison de `tourne`, et l'enfant dessus. */
  protected installer(x: number, y: number, z: number) {
    quat.setFromEuler(tourne)
    this.engin.position.set(x, y + 0.03, z)
    this.engin.rotation.copy(tourne)
    const g = this.m.joueur.groupe
    const siege = ASSIS[this.glisse]
    // Assis, ses fesses sont à la hauteur du siège ; debout, ses pieds sont sur les skis.
    point.set(0, siege === undefined ? 0.06 : siege - this.m.joueur.assise, siege === undefined ? 0 : -0.12).applyQuaternion(quat)
    g.position.set(x + point.x, y + 0.03 + point.y, z + point.z)
    g.rotation.copy(tourne)
    // De côté sur le surf.
    if (this.glisse === 'surf') g.rotation.y += PI * 0.42
  }

  // ---------- Ce que l'on rencontre ----------
  private poserEtoile(i: number) {
    const c = this.lesEtoiles[i]
    const x = this.piste(c.d) + c.u
    quat.setFromAxisAngle(point.set(0, 1, 0), this.m.temps * 2.2 + i * 0.4)
    matrice.compose(new Vector3(x, hauteur(x, -c.d) + 0.62 + Math.sin(this.m.temps * 3 + i) * 0.05, -c.d), quat, c.vue ? taille : point.set(0, 0, 0))
    this.etoiles.setMatrixAt(i, matrice)
  }
  private poserTas(i: number) {
    const c = this.lesTas[i]
    const x = this.piste(c.d) + c.u
    matrice.compose(new Vector3(x, hauteur(x, -c.d) - 0.08, -c.d), quat.identity(), c.vue ? taille : point.set(0, 0, 0))
    this.tas.setMatrixAt(i, matrice)
    this.tas.instanceMatrix.needsUpdate = true
  }
  private poserChoses() {
    this.etoiles.count = this.lesEtoiles.length
    this.tas.count = this.lesTas.length
    this.lesEtoiles.forEach((_, i) => this.poserEtoile(i))
    this.lesTas.forEach((_, i) => this.poserTas(i))
  }

  cadre = (): Cadre => {
    if (this.etape === 'monte') return this.cadreMonte()
    // La caméra court derrière : on vise un peu en avance, sinon l'enfant s'échappe.
    const d = Math.max(FIN - 1, this.d - 1.6 - this.v / 3.5)
    const bas = Math.max(0, Math.min(1, (12 - this.d) / 14))
    const x = this.piste(d) + this.u * 0.55
    return { x, y: pente(d) + 1.95 - bas * 0.6, z: -d, haut: 6.8 - bas * 1.2, large: 5.8, pente: 0.27 - bas * 0.03, tour: PI }
  }
  indice(): Indice | null {
    const g = this.engin.position
    if (this.etape === 'arrive') return this.t > 2.4 ? { de: [g.x, g.y + 0.9, g.z] } : null
    if (this.descentes || this.etape === 'monte' || this.touches > 2 || this.t > 7) return null
    return { de: [g.x + 1.1, g.y + 0.5, g.z], vers: [g.x - 1.1, g.y + 0.5, g.z] }
  }
  finir() {
    const { m } = this
    for (const o of [this.engin, this.etoiles, this.tas]) {
      o.removeFromParent()
      o.geometry.dispose()
    }
    m.actif = null
    m.regarder(27)
    m.joueur.groupe.rotation.set(0, PI, 0)
    m.joueur.groupe.rotation.order = 'XYZ'
  }
}

// ---------- Le ski ----------
export class Ski extends Descente {
  readonly boutons: Bouton[] = [{ id: 'skis', nom: 'Les skis', image: 'skis' }, { id: 'surf', nom: 'Le surf', image: 'surf' }]
  protected readonly nom = 'ski'
  protected readonly demi = DEMI.ski - 0.7
  protected readonly vitesse = 11
  protected fixes = SKI_FIXES
  protected obstacles = SKI_TAS
  /** Le siège du télésiège où il est assis. */
  private siege = 0
  constructor(m: Station) {
    super(m, 'skis')
    this.commencer()
  }
  protected piste = pisteSki
  protected trainee = traineeSki
  protected geste(quand: 'glisse' | 'air' | 'arrive') {
    const { joueur } = this.m
    const batons = this.glisse === 'skis' ? ['batonD', 'batonG'] : []
    if (quand === 'arrive') joueur.faire('encourager', batons)
    else if (quand === 'air') joueur.faire(this.glisse === 'surf' ? 'enEtoile' : 'skierSaut', batons)
    else joueur.faire(this.glisse === 'surf' ? 'surfer' : 'skier', batons)
  }
  protected override repartir() {
    super.repartir()
    const { m } = this
    m.joueur.faire('telesiege')
    m.allure = 5
    // Le prochain siège vide arrive juste devant lui.
    let mieux = Infinity
    for (let i = 0; ; i++) {
      const p = m.placeSiege(i)
      if (i && p.monte && p.d > 7 && p.d < mieux) [mieux, this.siege] = [p.d, i]
      if (i > 60) break
    }
    if (mieux === Infinity) this.siege = 0
  }
  protected override enHaut() {
    this.m.allure = 1.5
    super.enHaut()
  }
  protected monter() {
    const p = this.m.placeSiege(this.siege)
    tourne.set(0, PI, 0)
    const g = this.m.joueur.groupe
    g.position.set(p.x + 0.42, p.y + ASSISE - this.m.joueur.assise + 0.02, p.z - 0.12)
    g.rotation.copy(tourne)
    this.engin.position.set(p.x + 0.42, g.position.y + 0.02, p.z - 0.62)
    this.engin.rotation.set(-0.12 + Math.sin(this.t * 2.6) * 0.05, PI, 0)
    this.d = p.d
    if (this.t > 7.5) this.enHaut()
  }
  protected cadreMonte(): Cadre {
    const p = this.m.placeSiege(this.siege)
    // De face : les skis qui se balancent, et le village tout en bas.
    return { x: p.x + 0.3, y: p.y - 1.1, z: p.z - 0.9 - 5 / 3.5, haut: 5.2, large: 4.4, pente: 0.16, tour: PI + 0.5 }
  }
  override finir() {
    this.m.allure = 1.5
    super.finir()
    this.m.placer(SKI.x, SKI.z)
  }
}

// ---------- La luge ----------
export class Luge extends Descente {
  readonly boutons: Bouton[] = [{ id: 'bois', nom: 'La luge en bois, avec Papa', image: 'luge' }, { id: 'bouee', nom: 'La bouée', image: 'boueeSki' }, { id: 'bob', nom: 'Le bob', image: 'bob' }]
  protected readonly nom = 'luge'
  protected readonly demi = DEMI.luge - 0.4
  protected readonly vitesse = 11.5
  protected fixes = LUGE_FIXES
  protected obstacles = LUGE_TAS
  private corde: Mesh
  constructor(m: Station) {
    super(m, 'bois')
    m.papa.etat = 'mene'
    this.corde = m.objet([-1, 1].map((s) => ligne('#8a5a36', 0.014, [[s * 0.3, 0.4, 1.05], [s * 0.24, 0.52, 1.6], [s * 0.2, 0.78, 2.1]], 8)), 0, 0.05, 0)
    this.commencer()
  }
  protected piste = pisteLuge
  protected trainee = traineeLuge
  protected geste(quand: 'glisse' | 'air' | 'arrive') {
    this.m.joueur.faire(quand !== 'glisse' ? 'lugerBras' : this.glisse === 'bois' ? 'lugerDerriere' : 'luger')
  }
  protected override repartir() {
    super.repartir()
    this.m.joueur.faire('luger')
    this.m.papa.corps.faire('tirerLuge')
    this.m.papa.allure = 0.75
  }
  protected override enHaut() {
    this.m.papa.allure = 0
    super.enHaut()
  }
  protected monter(dt: number) {
    // Papa tire la luge vers le haut.
    this.d = 9 + this.t * 1.35
    this.m.papa.pas += dt * 6.4
    const x = this.piste(this.d)
    const y = hauteur(x, -this.d)
    tourne.set(-inclinaison(this.d), PI, 0)
    this.installer(x, y, -this.d)
    this.corde.visible = this.glisse !== 'bouee'
    this.corde.position.copy(this.engin.position)
    this.corde.rotation.copy(tourne)
    this.corde.rotation.order = 'YXZ'
    const p = this.m.papa.corps.groupe
    const dp = this.d + 2.35
    p.position.set(this.piste(dp), hauteur(this.piste(dp), -dp), -dp)
    p.rotation.set(0, PI, 0)
    if (this.t > 5.5) this.enHaut()
  }
  protected override poserEnfant(dt: number) {
    super.poserEnfant(dt)
    this.corde.visible = false
    const { papa, joueur } = this.m
    const p = papa.corps.groupe
    if (this.glisse !== 'bois') {
      // Il attend en bas et encourage.
      p.position.set(LUGE.x + 2.6, 0, 2.6)
      p.rotation.set(0, -0.4 - PI * 0.35, 0)
      papa.corps.faire('encourager')
      return
    }
    // Sur la luge en bois, Papa est devant et l'enfant derrière lui : c'est l'enfant que l'on voit.
    quat.setFromEuler(tourne)
    const g = joueur.groupe
    g.position.add(point.set(0, 0, -0.42).applyQuaternion(quat))
    point.set(0, ASSIS.bois! - papa.corps.assise, 0.26).applyQuaternion(quat)
    p.rotation.order = 'YXZ'
    p.position.copy(this.engin.position).add(point)
    p.rotation.copy(tourne)
    papa.corps.faire(this.etape === 'arrive' ? 'lugerBras' : 'luger')
  }
  protected cadreMonte(): Cadre {
    const d = this.d + 1.1
    return { x: this.piste(d) - 0.1, y: pente(d) + 1, z: -d, haut: 5.4, large: 5, pente: 0.2, tour: -0.75 }
  }
  override finir() {
    const { papa } = this.m
    this.corde.removeFromParent()
    this.corde.geometry.dispose()
    papa.corps.groupe.rotation.set(0, 0, 0)
    papa.corps.groupe.rotation.order = 'XYZ'
    papa.allure = 0
    if (papa.poste) papa.aller(papa.poste, true)
    super.finir()
    this.m.placer(LUGE.x, LUGE.z)
  }
}
