import { Group, type Mesh } from 'three'
import type { Point } from '../../appartement/deplacement'
import { bille } from '../../appartement/decor/formes'
import { jouerAnneau, jouerBravo, jouerCraie, jouerEchange, jouerJuste, jouerPop, jouerRire, jouerSerie, jouerTape } from '../../ui/bruitages'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie, touffe } from '../decor/nature'
import { en } from '../../appartement/personnages/soin'
import { Chateau } from '../parc/jeux'
import { coffre, couvercle, MOULES_PLAGE, SABLES, tas, TROUVAILLES } from './decor'
import type { Plage } from './plage'
import { CHATEAU, DESSIN, ENFOUIR, IMAGE_L, IMAGE_P, TRESOR } from './plan'

/* Les jeux dans le sable. */

const PI = Math.PI
const VAGUE = { id: 'vague', nom: 'La grosse vague', image: 'vague' } as const

// ---------- Le château ----------
/** Comme au parc, avec de plus grands moules ; une vague vient tout effacer. */
export class ChateauDePlage extends Chateau {
  private plage: Plage
  private rit = 0
  constructor(m: Plage) {
    super(m, CHATEAU, MOULES_PLAGE, VAGUE)
    this.plage = m
    m.actif = MOULES_PLAGE[0].id
  }
  override cadre = (): Cadre => ({ x: CHATEAU.x - 0.3, y: 0.3, z: CHATEAU.z + 0.35, haut: 4.8, large: CHATEAU.l + 2.3, pente: 0.82 })
  override choisir(id: string) {
    if (id !== 'vague') return super.choisir(id)
    const p = this.plage
    const venue = p.mer.appeler(CHATEAU.x, 11, CHATEAU.z + 1.9, () => {
      p.fondreChateau()
      p.joueur.faire('sauterHaut')
      this.rit = 1.4
      jouerRire(1.45)
    })
    if (venue) p.joueur.faire('encourager')
  }
  override toucher(d: Doigt) {
    if (!this.plage.mer.arrive) super.toucher(d)
  }
  override image(dt: number) {
    super.image(dt)
    if (this.rit > 0 && (this.rit -= dt) <= 0) this.plage.joueur.faire('accroupi')
  }
}

// ---------- Le dessin ----------
type Crayon = CanvasRenderingContext2D
const CREUX = '#a57f46'
const BORD = '#f3dfb0'
/** Une forme en creux : le bord éclairé d'un côté, l'ombre dedans. */
function creuser(c: Crayon, tracer: () => void) {
  for (const [d, couleur] of [[5, BORD], [0, CREUX]] as const) {
    c.save()
    c.translate(d * 0.7, d)
    c.fillStyle = c.strokeStyle = couleur
    tracer()
    c.restore()
  }
}
const ovale = (c: Crayon, x: number, y: number, a: number, b: number, r = 0) => {
  c.beginPath()
  c.ellipse(x, y, a, b, r, 0, 7)
  c.fill()
}
const TAMPONS: Record<string, (c: Crayon) => void> = {
  mainSable: (c) => {
    ovale(c, 0, 18, 32, 34)
    ;[[-30, -16, -0.42], [-11, -31, -0.13], [10, -31, 0.13], [29, -16, 0.4]].forEach(([x, y, r]) => ovale(c, x, y, 9, 25, r))
    ovale(c, 41, 20, 9, 22, 0.95)
  },
  pied: (c) => {
    ovale(c, 0, -10, 24, 30, 0.1)
    ovale(c, 4, 34, 18, 22)
    ovale(c, 2, 14, 14, 26)
    ;[[-21, -46, 10], [-4, -53, 8], [10, -51, 7], [22, -45, 6.5], [31, -36, 6]].forEach(([x, y, r]) => ovale(c, x, y, r, r * 1.15))
  },
  etoileMer: (c) => {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const [a, r] = [(i * PI) / 5, i % 2 ? 23 : 54]
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    c.closePath()
    c.lineWidth = 14
    c.lineJoin = 'round'
    c.fill()
    c.stroke()
  },
  coquillage: (c) => {
    c.lineWidth = 9
    c.lineCap = 'round'
    for (let i = -3; i <= 3; i++) {
      c.beginPath()
      c.moveTo(i * 3, 36)
      c.quadraticCurveTo(i * 13, 4, i * 15, -36 + Math.abs(i) * 8)
      c.stroke()
    }
    ovale(c, 0, 40, 15, 8)
  },
}
/** Un cœur et un soleil attendent déjà dans le sable : ils donnent envie de continuer. */
export function premierDessin(c: Crayon) {
  creuser(c, () => {
    c.lineWidth = 13
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(860, 250)
    c.bezierCurveTo(720, 150, 790, 60, 860, 125)
    c.bezierCurveTo(930, 60, 1000, 150, 860, 250)
    c.stroke()
    c.beginPath()
    c.arc(190, 170, 48, 0, 7)
    for (let i = 0; i < 8; i++) {
      const [x, z] = [Math.cos((i * PI) / 4), Math.sin((i * PI) / 4)]
      c.moveTo(190 + x * 68, 170 + z * 68)
      c.lineTo(190 + x * 98, 170 + z * 98)
    }
    c.stroke()
  })
}
/** On dessine au doigt, avec un bâton, une main, un pied… et la vague efface. */
export class Dessin implements Partie {
  readonly boutons: Bouton[] = [{ id: 'batonnet', nom: 'Le bâton', image: 'batonnet' }, { id: 'mainSable', nom: 'Une main', image: 'mainSable' }, { id: 'pied', nom: 'Un pied', image: 'pied' }, { id: 'etoileMer', nom: 'Une étoile de mer', image: 'etoileMer' }, { id: 'coquillage', nom: 'Un coquillage', image: 'coquillage' }, VAGUE]
  readonly degage = true
  private m: Plage
  private outil = 'batonnet'
  private avant: Point | null = null
  private fil: Point[] = []
  private z: number = DESSIN.z
  private traits = 0
  private bruit = 0
  private rit = 0
  private cote = 1
  constructor(m: Plage) {
    this.m = m
    m.actif = 'batonnet'
    m.joueur.faire('baton', ['batonBois'])
  }
  cadre = (): Cadre => ({ x: DESSIN.x + 0.25, y: 0.2, z: DESSIN.z + 0.25, haut: 4.7, large: DESSIN.l + 1.9, pente: 0.98 })
  choisir(id: string) {
    const { m } = this
    if (id !== 'vague') {
      this.outil = id
      m.actif = id
      return
    }
    const venue = m.mer.appeler(DESSIN.x, 11, DESSIN.z + 2.1, () => {
      m.lisser()
      this.rit = 1.4
      m.joueur.faire('sauterHaut')
      jouerRire(1.45)
    })
    if (venue) m.joueur.faire('encourager')
  }
  toucher(d: Doigt) {
    if (d.sorte === 'leve' || this.m.mer.arrive) return void (this.avant = null)
    const c = this.m.toileSable
    const p = { x: ((d.sol.x - DESSIN.x) / DESSIN.l + 0.5) * IMAGE_L, z: ((d.sol.z - DESSIN.z) / DESSIN.p + 0.5) * IMAGE_P }
    this.z = Math.max(DESSIN.z - 1.1, Math.min(DESSIN.z + 1.2, d.sol.z))
    const dedans = p.x > 34 && p.x < IMAGE_L - 34 && p.z > 34 && p.z < IMAGE_P - 34
    if (this.outil !== 'batonnet') {
      if (d.sorte !== 'pose') return
      // Une empreinte reste entière dans le sable mouillé.
      const [x, z] = [Math.max(75, Math.min(IMAGE_L - 75, p.x)), Math.max(80, Math.min(IMAGE_P - 80, p.z))]
      this.cote = -this.cote
      creuser(c, () => {
        c.translate(x, z)
        c.rotate((Math.random() - 0.5) * 0.5)
        if (this.outil === 'mainSable' || this.outil === 'pied') c.scale(this.cote, 1)
        TAMPONS[this.outil](c)
      })
      this.traits++
      jouerTape()
    } else {
      if (!dedans) return void (this.avant = null)
      const de = this.avant ?? p
      if (!this.avant) this.traits++
      // Le bord clair, le sillon, puis son fond plus foncé : le sillon repasse un peu en arrière, il reste continu.
      this.fil = this.avant ? [...this.fil.slice(-5), p] : [p]
      for (const [e, l, couleur, points] of [[5, 18, BORD, [de, p]], [0, 17, CREUX, this.fil], [-1, 9, '#92703b', this.fil]] as const) {
        c.strokeStyle = couleur
        c.lineWidth = l
        c.lineCap = c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(points[0].x + e * 0.7, points[0].z + e)
        for (const q of points) c.lineTo(q.x + e * 0.7 + 0.01, q.z + e)
        c.stroke()
      }
      this.avant = p
      if (this.m.temps - this.bruit > 0.12) {
        this.bruit = this.m.temps
        jouerCraie()
      }
    }
    this.m.textureSable.needsUpdate = true
  }
  image(dt: number) {
    this.m.glisser(DESSIN.x + DESSIN.l / 2 + 0.55, 0, this.z, -PI / 2 + 0.25, dt, 5)
    if (this.rit > 0 && (this.rit -= dt) <= 0) this.m.joueur.faire('baton', ['batonBois'])
  }
  indice(): Indice | null {
    return this.traits < 1 ? { de: [DESSIN.x - 1.3, 0, DESSIN.z + 0.3], vers: [DESSIN.x + 0.9, 0, DESSIN.z - 0.2] } : null
  }
  finir() {
    this.m.actif = null
    this.m.placer(DESSIN.x + DESSIN.l / 2 + 0.6, this.z)
  }
}

// ---------- Le trésor ----------
interface Bosse {
  o: Mesh
  x: number
  z: number
  coups: number
  quoi: Mesh | null
  /** Depuis combien de temps l'objet est sorti. */
  t: number
}
/** Trois coups de pelle sur une bosse, et quelque chose apparaît. Toutes creusées : le grand coffre sort du sable. */
export class Tresor implements Partie {
  readonly degage = true
  private m: Plage
  private bosses: Bosse[] = []
  private ici: Bosse | null = null
  private coups = 0
  private secousse = 0
  private coffre: { g: Group; couvercle: Mesh; t: number } | null = null
  private parties = 0
  constructor(m: Plage) {
    this.m = m
    this.semer()
    m.joueur.faire('creuser', ['pelleMain'])
  }
  cadre = (): Cadre => ({ x: TRESOR.x, y: 0.35, z: TRESOR.z + 0.1, haut: 4.9, large: TRESOR.l + 0.7, pente: 0.8 })
  compte = () => this.bosses.filter((b) => b.quoi).length

  private semer() {
    this.ranger()
    const quoi = [...TROUVAILLES].sort(() => Math.random() - 0.5)
    this.bosses = serie(6, (i) => {
      const [x, z] = [TRESOR.x + 0.25 + ((i % 3) - 1) * 2, TRESOR.z + (i < 3 ? -0.85 : 0.95)]
      const o = this.m.objet(tas(1.15, i), x, 0, z)
      o.userData.quoi = quoi[i]
      return { o, x, z, coups: 0, quoi: null, t: 0 }
    })
  }
  private ranger() {
    for (const b of this.bosses) {
      b.o.removeFromParent()
      b.quoi?.removeFromParent()
    }
    this.coffre?.g.removeFromParent()
    this.coffre = null
    this.ici = null
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m } = this
    if (this.coffre) {
      if (this.coffre.t > 3) {
        this.semer()
        jouerEchange()
      }
      return
    }
    const b = this.bosses.filter((q) => !q.quoi).sort((p, q) => Math.hypot(p.x - d.sol.x, p.z - d.sol.z) - Math.hypot(q.x - d.sol.x, q.z - d.sol.z))[0]
    if (!b || Math.hypot(b.x - d.sol.x, b.z - d.sol.z) > 1.15) return
    this.ici = b
    b.coups++
    this.coups++
    this.secousse = 1
    m.volerSable(b.x, 0.25, b.z, 12)
    if (b.coups < 3) return
    b.quoi = m.objet((b.o.userData.quoi as (typeof TROUVAILLES)[number]).forme(), b.x, -0.3, b.z)
    b.t = 0
    const n = this.bosses.filter((q) => q.quoi).length
    jouerSerie(n)
    m.feter(b, 6, 0.8)
    if (n === this.bosses.length) this.sortirCoffre()
  }
  private sortirCoffre() {
    const g = new Group()
    const c = this.m.objet(couvercle(), 0, 0.42, -0.31)
    g.add(this.m.objet(coffre()), c)
    g.position.set(TRESOR.x + 0.25, -1.2, TRESOR.z + 0.05)
    this.m.scene.add(g)
    this.coffre = { g, couvercle: c, t: -0.9 }
    this.parties++
  }
  image(dt: number) {
    const { m } = this
    const b = this.ici
    this.secousse = Math.max(0, this.secousse - dt * 4)
    if (this.coffre) m.glisser(TRESOR.x - 1.05, 0, TRESOR.z + 0.35, 0.5, dt, 5)
    else if (b) m.glisser(b.x - 1.02, 0, b.z - 0.2, PI / 2 - 0.45, dt, 8)
    else m.glisser(TRESOR.x - TRESOR.l / 2 - 0.1, 0, TRESOR.z + 0.2, PI / 2 - 0.4, dt)
    for (const q of this.bosses) {
      const k = q.quoi ? 0.42 : 1 - q.coups * 0.17
      const s = q === b ? this.secousse : 0
      const y = q.o.scale.y + (k - q.o.scale.y) * Math.min(1, dt * 10)
      q.o.scale.set(1 + (1 - y) * 0.3 + s * 0.06, y, 1 + (1 - y) * 0.3 - s * 0.06)
      if (!q.quoi) continue
      q.t += dt
      const u = Math.min(1, q.t / 0.55)
      // Il jaillit, tourne un moment, puis reste posé dans son trou.
      q.quoi.position.y = u < 1 ? -0.3 + Math.sin(u * PI * 0.62) * 0.9 : 0.12 + Math.max(0, 0.42 - (q.t - 0.55) * 0.5)
      q.quoi.rotation.y = q.t < 2.4 ? (1 - q.t / 2.4) ** 2 * PI * 4 : Math.sin(m.temps * 1.5 + q.x) * 0.25
      q.quoi.scale.setScalar(1.35)
      // Les trésors sautent dans le coffre, l'un après l'autre.
      const v = this.coffre ? (this.coffre.t - 1.3 - this.bosses.indexOf(q) * 0.22) / 0.55 : 0
      if (v <= 0 || !this.coffre) continue
      const k2 = Math.min(1, v)
      const { x, z } = this.coffre.g.position
      q.quoi.position.set(q.x + (x - q.x) * k2, 0.12 + 0.42 * k2 + 4 * 1.1 * k2 * (1 - k2), q.z + (z - q.z) * k2)
      q.quoi.scale.setScalar(1.35 - 0.75 * k2)
      if (v >= 1 && q.quoi.visible) {
        q.quoi.visible = false
        jouerPop()
      }
    }
    const c = this.coffre
    if (!c) return
    const avant = c.t
    c.t += dt
    const passe = (t: number) => avant < t && c.t >= t
    if (passe(0)) {
      m.volerSable(c.g.position.x, 0.2, c.g.position.z, 40, 1.4)
      m.joueur.faire('sauterHaut')
    }
    if (passe(0.9)) {
      jouerAnneau()
      jouerBravo()
      m.feter(c.g.position, 16, 1.1)
      m.reussir('tresor')
    }
    if (passe(3)) m.joueur.faire('danser')
    c.g.position.y = -1.2 + 1.2 * Math.min(1, Math.max(0, c.t) / 0.6)
    c.g.rotation.z = c.t < 0.9 ? Math.sin(m.temps * 30) * 0.03 : 0
    c.couvercle.rotation.x = -1.75 * Math.min(1, Math.max(0, c.t - 0.75) / 0.45)
    if (c.t > 7.5) {
      this.semer()
      m.joueur.faire('creuser', ['pelleMain'])
    }
  }
  indice(): Indice | null {
    const b = this.ici && !this.ici.quoi ? this.ici : this.bosses.find((q) => !q.quoi)
    return this.coups < 4 && this.parties === 0 && b ? { de: [b.x, 0.3, b.z] } : null
  }
  finir() {
    this.ranger()
    this.m.placer(TRESOR.x, TRESOR.z + TRESOR.p / 2 + 0.5)
  }
}

// ---------- Papa dans le sable ----------
const PELLETEES = 9
/** Là où sont ses pieds ; sa tête est à gauche. */
const PIEDS = ENFOUIR.x + 0.95
const Z = ENFOUIR.z + 0.15
/** La butte de sable qui recouvre Papa, des pieds jusqu'au cou. */
const butte = () => en('sable', [...serie(6, (i) => bille(SABLES[i % 2], PIEDS - 0.02 - i * 0.2, 0, Z, [0.36, 0.66 + Math.sin((i / 5) * PI) * 0.09, 0.56 + (i > 2 ? 0.05 : 0)])), ...serie(20, (i) => touffe(SABLES[i % 3], PIEDS + 0.16 - (i % 10) * 0.15, 0, Z + (i < 10 ? 0.55 : -0.55), [0.16, 0.11, 0.14], { ry: i }))])
const DECORS = [TROUVAILLES[0], TROUVAILLES[1], TROUVAILLES[6], TROUVAILLES[0], TROUVAILLES[1]]
/** À chaque toucher, une pelletée. Quand Papa est recouvert, on décore… puis il se secoue ! */
export class Enfouir implements Partie {
  readonly degage = true
  private m: Plage
  private butte: Mesh
  private n = 0
  private haut = 0
  private decors: Mesh[] = []
  private rit = 0
  private pelle = 0
  /** Il se relève en se secouant. */
  private debout = -1
  constructor(m: Plage) {
    this.m = m
    const { corps } = m.papa
    m.papa.etat = 'mene'
    m.papa.allure = 0
    corps.faire('enfoui')
    corps.groupe.rotation.order = 'YXZ'
    this.butte = m.objet(butte(), 0, 0, 0)
    this.butte.scale.y = 0.001
    m.joueur.faire('donner', ['pelleMain'])
  }
  cadre = (): Cadre => ({ x: ENFOUIR.x, y: 0.65, z: ENFOUIR.z + 0.1, haut: 3.7, large: 4.1, pente: 0.5 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.debout >= 0) return
    const { m } = this
    this.n++
    if (this.n <= PELLETEES) {
      this.pelle = 0.4
      m.joueur.faire('creuser', ['pelleMain'])
      m.volerSable(PIEDS - 0.15 - ((this.n * 0.37) % 1) * 1, 0.55, Z, 14, 0.8)
      this.rire(0.7)
      if (this.n === PELLETEES) {
        jouerJuste()
        m.feter({ x: ENFOUIR.x, z: Z }, 8, 1)
      }
      return
    }
    const i = this.n - PELLETEES - 1
    if (i < DECORS.length) {
      // Bien rangés sur le ventre, du cou jusqu'aux pieds.
      const o = m.objet(DECORS[i].forme(), PIEDS - 1 + i * 0.24, 0.42, Z + 0.42, false)
      o.rotation.x = -0.65
      o.scale.setScalar(0.75)
      this.decors.push(o)
      jouerPop()
      jouerSerie(i)
      return
    }
    this.debout = 0
    m.papa.corps.groupe.rotation.set(0, 0, 0)
    m.papa.corps.faire('sauterHaut')
    m.joueur.faire('rire')
    m.volerSable(ENFOUIR.x, 0.5, Z, 60, 1.9)
    jouerRire(0.6)
    jouerRire(1.45)
    this.butte.visible = false
    this.decors.forEach((o) => o.removeFromParent())
    this.decors = []
  }
  private rire(t: number) {
    if (this.rit <= 0) this.m.papa.corps.faire('enfouiRit')
    this.rit = t
    if (this.n % 3 === 0) jouerRire(0.6)
  }
  image(dt: number) {
    const { m } = this
    const g = m.papa.corps.groupe
    m.glisser(ENFOUIR.x + (this.debout >= 0 ? 0.55 : 0.25), 0, ENFOUIR.z - 0.95, -0.15, dt)
    if (this.pelle > 0 && (this.pelle -= dt) <= 0) m.joueur.faire('donner', ['pelleMain'])
    if (this.debout >= 0) {
      this.debout += dt
      g.position.set(ENFOUIR.x - 0.75, Math.abs(Math.sin(this.debout * 7)) * 0.16 * Math.max(0, 1 - this.debout / 1.6), Z)
      g.rotation.set(0, Math.sin(this.debout * 24) * 0.14 * Math.max(0, 1 - this.debout / 1.6), 0)
      if (this.debout > 0.5 && this.debout - dt <= 0.5) m.volerSable(ENFOUIR.x - 0.55, 1, Z, 24, 1.3)
      if (this.debout > 1.6 && this.debout - dt <= 1.6) {
        m.papa.corps.faire('rire')
        jouerBravo()
        m.reussir('enfouir')
      }
      if (this.debout < 3.4) return
      // Et on recommence, si l'on veut.
      this.debout = -1
      this.n = 0
      this.haut = 0
      this.butte.visible = true
      m.papa.corps.faire('enfoui')
      m.joueur.faire('donner', ['pelleMain'])
    }
    if (this.rit > 0 && (this.rit -= dt) <= 0) m.papa.corps.faire('enfoui')
    // Couché sur le dos, la tête à gauche.
    g.position.set(PIEDS, 0.24, Z)
    g.rotation.set(-PI / 2, PI / 2, 0)
    this.haut += (Math.min(1, this.n / PELLETEES) - this.haut) * Math.min(1, dt * 7)
    this.butte.scale.y = Math.max(0.001, this.haut) * (1 + Math.sin(m.temps * 1.6) * 0.012 + (this.rit > 0 ? Math.sin(m.temps * 26) * 0.02 : 0))
    this.butte.visible = this.haut > 0.02
  }
  indice(): Indice | null {
    return this.n < 2 && this.debout < 0 ? { de: [ENFOUIR.x + 0.3, 0.4, Z] } : null
  }
  finir() {
    const { papa } = this.m
    this.butte.removeFromParent()
    this.decors.forEach((o) => o.removeFromParent())
    papa.corps.groupe.rotation.order = 'XYZ'
    papa.corps.groupe.rotation.set(0, 0, 0)
    if (papa.poste) papa.aller(papa.poste, true)
    this.m.placer(ENFOUIR.x - 0.1, ENFOUIR.z + 1.5)
  }
}
