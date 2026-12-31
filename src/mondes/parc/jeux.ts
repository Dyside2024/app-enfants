import { Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { jouerAnneau, jouerApplaudir, jouerBonk, jouerBravo, jouerCoin, jouerCroquettes, jouerEchange, jouerGuitare, jouerJuste, jouerLimonaire, jouerMots, jouerPaire, jouerPlouf, jouerPop, jouerRire, jouerSaut, jouerSerie, jouerTape } from '../../ui/bruitages'
import { baisserMusique } from '../../ui/musique'
import type { MondeLibre } from '../base/monde'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie } from '../decor/nature'
import { cornet } from '../gestes'
import { MARIONNETTES, PARFUMS, PLACES_MANEGE, seau } from './decor'
import type { Parc } from './parc'
import { BALANCOIRE, BASSIN, GLACIER, GUIGNOL, KIOSQUE, MANEGE, SABLE, TOBOGGAN, TRAMPOLINES } from './plan'

/* Les jeux du parc. Personne ne perd : on continue tant qu'on s'amuse, et la flèche fait descendre. */

const PI = Math.PI
const doux = (k: number) => k * k * (3 - 2 * k)

// ---------- Le manège ----------
/** L'enfant monte sur un cheval et attrape l'anneau quand il passe devant. */
export class Manege implements Partie {
  private m: Parc
  private pris = 0
  private attrape = 0
  private note = 0
  private tour = 0
  constructor(m: Parc) {
    this.m = m
    m.joueur.faire('aCheval')
    baisserMusique(true)
  }
  cadre = (): Cadre => ({ x: MANEGE.x + 0.3, y: 1.75, z: MANEGE.z + 1.4, haut: 5.6, large: 5.4, pente: 0.2 })
  compte = () => this.pris

  /** L'angle du cheval de l'enfant, 0 = tout devant. */
  private get angle() {
    const a = this.m.angleManege
    return Math.atan2(Math.sin(a), Math.cos(a))
  }
  /** L'anneau est à portée un peu avant et un peu après le poteau. */
  private get portee() {
    return Math.abs(this.angle - ANNEAU) < 0.36 && this.tour === 0
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.attrape > 0) return
    this.attrape = 0.7
    this.m.joueur.faire('aChevalAttrape')
    if (!this.portee) return jouerSaut()
    this.pris++
    this.tour = 1
    jouerAnneau()
    jouerSerie((this.pris - 1) % 10)
    const p = this.m.anneau.position
    this.m.feter(p, 7, p.y)
    if (this.pris >= 2) this.m.reussir('manege')
    if (this.pris % 5 === 0) jouerBravo()
  }
  image(dt: number) {
    const { m } = this
    if (this.attrape > 0 && (this.attrape -= dt) <= 0) m.joueur.faire('aCheval')
    if ((this.note -= dt) <= 0) {
      this.note = 0.27
      jouerLimonaire()
    }
    m.asseoirAuManege(m.joueur.groupe, 0, dt)
    // L'anneau suivant arrive quand l'enfant est de l'autre côté.
    if (Math.abs(this.angle - ANNEAU) > 2) {
      this.tour = 0
    }
    m.anneau.visible = this.tour === 0
    m.anneau.scale.setScalar(this.portee ? 1.35 + Math.sin(m.temps * 14) * 0.1 : 1)
    ;(m.anneau.material as MeshStandardMaterial).emissiveIntensity = this.portee ? 0.8 : 0.15
  }
  indice(): Indice | null {
    const p = this.m.anneau.position
    return this.portee && this.pris < 2 ? { de: [p.x, p.y, p.z] } : null
  }
  finir() {
    baisserMusique(false)
    this.m.anneau.visible = true
    this.m.anneau.scale.setScalar(1)
    this.m.placer(MANEGE.x + 1.2, MANEGE.z + MANEGE.r + 0.7)
  }
}
/** L'angle du poteau à anneaux, sur le bord du manège. */
export const ANNEAU = 0.55

// ---------- Les bateaux du bassin ----------
export class Bateau implements Partie {
  private m: Parc
  private but: { x: number; z: number } | null = null
  private pris = 0
  private bouge = false
  constructor(m: Parc) {
    this.m = m
    m.joueur.faire('encourager')
    m.bouees.forEach((b) => (b.visible = true))
  }
  cadre = (): Cadre => ({ x: BASSIN.x, y: 0.2, z: BASSIN.z + 0.5, haut: 7.6, large: 8.6, pente: 0.88 })
  compte = () => this.pris
  toucher(d: Doigt) {
    this.but = d.sorte === 'leve' ? null : { ...d.sol }
    if (d.sorte === 'pose') this.bouge = true
  }
  image(dt: number) {
    const { m } = this
    const b = m.bateaux[0]
    m.glisser(BASSIN.x - 1.2, 0, BASSIN.z + BASSIN.r + 0.85, PI, dt)
    if (this.bouge) m.joueur.faire('commander')
    // Le vent pousse le voilier vers le doigt.
    if (this.but) {
      const [dx, dz] = [this.but.x - b.x, this.but.z - b.z]
      const d = Math.hypot(dx, dz)
      if (d > 0.15) {
        b.vx += (dx / d) * dt * 3.4
        b.vz += (dz / d) * dt * 3.4
      }
    }
    for (const o of m.bouees) {
      if (!o.visible || Math.hypot(o.position.x - b.x, o.position.z - b.z) > 0.55) continue
      this.pris++
      jouerSerie((this.pris - 1) % 10)
      jouerPlouf()
      m.feter(o.position, 6, 0.6)
      if (this.pris % 6 === 0) jouerBravo()
      if (this.pris >= 3) m.reussir('bateau')
      // L'étoile réapparaît ailleurs sur l'eau.
      let [x, z] = [0, 0]
      do {
        const [a, r] = [Math.random() * PI * 2, 0.6 + Math.random() * (BASSIN.r - 1.3)]
        ;[x, z] = [BASSIN.x + Math.sin(a) * r, BASSIN.z + Math.cos(a) * r]
      } while (Math.hypot(x - b.x, z - b.z) < 1.6 || m.bouees.some((q) => q !== o && Math.hypot(q.position.x - x, q.position.z - z) < 1.1))
      o.position.set(x, 0.3, z)
    }
  }
  indice(): Indice | null {
    if (this.pris > 1 || this.but) return null
    const b = this.m.bateaux[0]
    const o = [...this.m.bouees].sort((p, q) => Math.hypot(p.position.x - b.x, p.position.z - b.z) - Math.hypot(q.position.x - b.x, q.position.z - b.z))[0].position
    return { de: [b.x, 0.3, b.z], vers: [o.x, 0.3, o.z] }
  }
  finir() {
    this.m.bouees.forEach((b) => (b.visible = false))
    this.m.placer(BASSIN.x - 1.2, BASSIN.z + BASSIN.r + 0.85)
  }
}

// ---------- Les canards ----------
export class Canards implements Partie {
  private m: Parc
  private grains: { o: Mesh; t: number; de: Vector3; a: Vector3 }[] = []
  private jetes = 0
  private nourris = 0
  private geste = 0
  constructor(m: Parc) {
    this.m = m
    m.joueur.faire('donner', ['graines'])
  }
  cadre = (): Cadre => ({ x: BASSIN.x + 1, y: 0.4, z: BASSIN.z, haut: 5.6, large: 6.6, pente: 0.72 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.grains.length > 8) return
    const { m } = this
    // Toujours dans l'eau, même si le doigt touche à côté.
    let [dx, dz] = [d.sol.x - BASSIN.x, d.sol.z - BASSIN.z]
    const l = Math.hypot(dx, dz)
    if (l > BASSIN.r - 0.5) [dx, dz] = [(dx / l) * (BASSIN.r - 0.5), (dz / l) * (BASSIN.r - 0.5)]
    const o = m.objet(serie(6, (i) => bille('#ffd97a', Math.sin(i * 2.4) * 0.14, 0, Math.cos(i * 2.4) * 0.14, [0.045, 0.03, 0.045])), 0, -9, 0)
    this.grains.push({ o, t: 0, de: new Vector3(m.joueur.groupe.position.x - 0.6, 0.75, m.joueur.groupe.position.z), a: new Vector3(BASSIN.x + dx, 0.3, BASSIN.z + dz) })
    this.jetes++
    this.geste = 0.45
    m.joueur.faire('lancerGraines', ['graines'])
    jouerCroquettes()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(BASSIN.x + BASSIN.r + 0.8, 0, BASSIN.z + 0.7, -PI / 2 - 0.2, dt)
    if (this.geste > 0 && (this.geste -= dt) <= 0) m.joueur.faire('donner', ['graines'])
    for (const g of [...this.grains]) {
      g.t += dt
      const k = Math.min(1, g.t / 0.5)
      g.o.position.lerpVectors(g.de, g.a, k)
      g.o.position.y += 4 * k * (1 - k) * 0.7
      if (k < 1) continue
      // Le canard le plus proche se dépêche, les autres suivent.
      const c = m.canards.find((q) => Math.hypot(q.x - g.a.x, q.z - g.a.z) < 0.34)
      m.canards.forEach((q) => {
        const pour = [...this.grains].filter((h) => h.t >= 0.5).sort((h, i) => Math.hypot(h.a.x - q.x, h.a.z - q.z) - Math.hypot(i.a.x - q.x, i.a.z - q.z))[0]
        if (pour) q.but = { x: pour.a.x, z: pour.a.z }
      })
      if (!c) continue
      c.mange = 1.6
      c.but = null
      jouerCoin()
      m.signes.lancer('coeur', new Vector3(c.x, 0.9, c.z), 0.32)
      g.o.removeFromParent()
      this.grains = this.grains.filter((h) => h !== g)
      if (++this.nourris >= 3) m.reussir('canards')
    }
  }
  indice(): Indice | null {
    return this.jetes < 1 ? { de: [BASSIN.x + 1.4, 0.3, BASSIN.z + 0.5] } : null
  }
  finir() {
    for (const g of this.grains) g.o.removeFromParent()
    this.m.canards.forEach((c) => (c.but = null))
    this.m.placer(BASSIN.x + BASSIN.r + 0.9, BASSIN.z + 0.7)
  }
}

// ---------- Le toboggan ----------
export class Toboggan implements Partie {
  private m: Parc
  private etape: 'va' | 'grimpe' | 'haut' | 'glisse' | 'bas' = 'va'
  private t = 0
  private descentes = 0
  constructor(m: Parc) {
    this.m = m
    // Tout près de l'échelle, pour ne pas attendre.
    m.joueur.groupe.position.set(TOBOGGAN.x + 1.3, 0, TOBOGGAN.z + 1.15)
  }
  cadre = (): Cadre => ({ x: TOBOGGAN.x + 2.5, y: 1.25, z: TOBOGGAN.z, haut: 4.9, large: 6.6, pente: 0.36 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.etape !== 'haut') return
    this.passer('glisse', 'glisse')
    jouerSaut()
    jouerRire(1.45)
  }
  private passer(e: Toboggan['etape'], geste = '') {
    this.etape = e
    this.t = 0
    this.m.joueur.faire(geste)
  }
  image(dt: number) {
    const { m } = this
    const { x, z, haut, fin } = TOBOGGAN
    const g = m.joueur.groupe
    this.t += dt
    const assise = m.joueur.assise
    if (this.etape === 'va') {
      // Il refait le tour par devant pour revenir à l'échelle.
      const loin = g.position.x > x - 0.2
      const [bx, bz] = loin ? [Math.max(x - 0.4, g.position.x - 1.2), z + 1.15] : [x - 0.45, z]
      const d = Math.hypot(bx - g.position.x, bz - g.position.z)
      const v = Math.min(d, dt * 4.2)
      if (d > 0.02) {
        g.position.x += ((bx - g.position.x) / d) * v
        g.position.z += ((bz - g.position.z) / d) * v
        g.rotation.y += Math.atan2(Math.sin(Math.atan2(bx - g.position.x, bz - g.position.z) - g.rotation.y), Math.cos(Math.atan2(bx - g.position.x, bz - g.position.z) - g.rotation.y)) * Math.min(1, dt * 12)
      }
      g.position.y = 0
      m.elan = 1
      m.pas += v * 4.4
      if (!loin && d < 0.12) {
        m.elan = 0
        this.passer('grimpe', 'grimper')
      }
    } else if (this.etape === 'grimpe') {
      const k = Math.min(1, this.t / 1.3)
      g.position.set(x - 0.35 + k * 0.85, k * haut, z)
      g.rotation.y = PI / 2
      if (Math.floor(this.t / 0.22) !== Math.floor((this.t - dt) / 0.22)) jouerTape()
      if (k === 1) this.passer('haut', 'balance')
    } else if (this.etape === 'haut') {
      m.glisser(x + 1.05, haut - assise + 0.06, z, PI / 2, dt)
    } else if (this.etape === 'glisse') {
      const k = Math.min(1, this.t / 0.95)
      const u = k * k
      const [x0, x1] = [x + 1.05, fin - 0.35]
      g.position.set(x0 + (x1 - x0) * u, Math.max(0.27, haut + 0.06 - (haut - 0.25) * Math.min(1, u * 1.09)) - assise, z)
      g.rotation.set(0, PI / 2, 0)
      if (k === 1) {
        this.descentes++
        jouerJuste()
        m.feter(g.position, 7)
        this.passer('bas', 'encourager')
        if (this.descentes % 5 === 0) jouerBravo()
        m.reussir('toboggan')
      }
    } else {
      m.glisser(fin + 0.45, 0, z + 0.2, 0.3, dt)
      if (this.t > 0.9) this.passer('va')
    }
  }
  indice(): Indice | null {
    return this.etape === 'haut' && (this.descentes < 2 || this.t > 4) ? { de: [TOBOGGAN.x + 2.4, 1.5, TOBOGGAN.z + 0.3] } : null
  }
  finir() {
    this.m.elan = 0
    this.m.placer(TOBOGGAN.fin + 0.6, TOBOGGAN.z + 0.3)
  }
}

// ---------- La balançoire ----------
export class Balancoire implements Partie {
  private m: Parc
  private a = 0.12
  private v = 0
  private pousses = 0
  private sens = 1
  constructor(m: Parc) {
    this.m = m
    m.joueur.faire('balance')
  }
  cadre = (): Cadre => ({ x: BALANCOIRE.x + 0.5, y: 1.6, z: BALANCOIRE.z, haut: 5, large: 4.6, pente: 0.24, tour: 0.62 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    // Pousser dans le bon sens compte plus, mais chaque toucher aide.
    const bon = Math.abs(this.v) > 0.05 ? Math.sign(this.v) : 1
    this.v += bon * (this.v * bon > 0.6 ? 0.55 : 0.3)
    this.pousses++
    jouerSaut()
  }
  image(dt: number) {
    const { m } = this
    const L = BALANCOIRE.haut - 0.52
    for (let i = 0; i < 3; i++) {
      this.v -= Math.sin(this.a) * (6.4 / L) * (dt / 3)
      this.v *= 1 - 0.09 * (dt / 3)
      this.a += this.v * (dt / 3)
      if (Math.abs(this.a) > 0.9) this.v *= 0.9
    }
    m.nacelles[0].rotation.x = -this.a
    const g = m.joueur.groupe
    const assise = m.joueur.assise
    // Assis sur la planche : le corps penche avec les chaînes.
    const r = L - assise
    g.position.set(BALANCOIRE.x - 0.85, BALANCOIRE.haut - Math.cos(this.a) * (L + assise) + 0.03, BALANCOIRE.z + Math.sin(this.a) * (L + assise * (r / L)))
    g.rotation.set(-this.a, 0, 0)
    if (Math.sign(this.v) !== this.sens) {
      this.sens = Math.sign(this.v)
      if (Math.abs(this.a) > 0.8) {
        jouerRire(1.45)
        m.feter({ x: g.position.x, z: g.position.z }, 3, g.position.y + 1.2)
        m.reussir('balancoire')
      }
    }
  }
  indice(): Indice | null {
    return this.pousses < 4 && this.v > 0.08 ? { de: [BALANCOIRE.x - 0.85, 1, BALANCOIRE.z] } : null
  }
  finir() {
    this.m.nacelles[0].rotation.x = 0
    this.m.joueur.groupe.rotation.set(0, 0, 0)
    this.m.placer(BALANCOIRE.x - 0.85, BALANCOIRE.z + 1)
  }
}

// ---------- Le château de sable ----------
const S = ['#e9c67c', '#f0d394', '#dfb866']
export interface Moule { id: string; nom: string; image: Bouton['image']; forme: () => Pieces; pose: number }
/** Le carré de sable : son milieu, sa taille, la hauteur du sable. */
export interface Sable { x: number; z: number; l: number; p: number; y: number }
type MondeAuSable = MondeLibre & { chateau: Parc['chateau']; reussir?: (jeu: string) => void }
export const MOULES: Moule[] = [
  { id: 'tour', nom: 'Une tour', image: 'chateau', pose: 0.62, forme: () => [tube(0.23, 0.29, 0.5, S[0], 0, 0, 0, {}, 18), tube(0.26, 0.26, 0.08, S[1], 0, 0.48, 0, {}, 18), ...serie(6, (i) => boite(0.1, 0.12, 0.09, S[1], Math.sin(i * 1.047) * 0.21, 0.55, Math.cos(i * 1.047) * 0.21, { ry: i * 1.047 }, 0.015)), boite(0.1, 0.17, 0.04, '#b98f4c', 0, 0.02, 0.26, {}, 0.03)] },
  { id: 'mur', nom: 'Un mur', image: 'mur', pose: 0.42, forme: () => [boite(0.72, 0.32, 0.24, S[2], 0, 0, 0, {}, 0.04), ...serie(4, (i) => boite(0.12, 0.11, 0.24, S[1], -0.27 + i * 0.18, 0.3, 0, {}, 0.02))] },
  { id: 'pointe', nom: 'Une pointe', image: 'pointe', pose: 0.6, forme: () => [tube(0.16, 0.2, 0.28, S[1], 0, 0, 0, {}, 16), cone(0.22, 0.42, S[0], 0, 0.27, 0), bille(S[2], 0, 0.7, 0, 0.05)] },
  { id: 'drapeau', nom: 'Un drapeau', image: 'drapeau', pose: 0.05, forme: () => [tube(0.014, 0.014, 0.62, '#8a5a36', 0, 0, 0, {}, 6), boite(0.28, 0.18, 0.02, '#e8483f', 0.15, 0.42, 0, {}, 0.01), bille('#ffc531', 0.14, 0.51, 0.012, [0.05, 0.05, 0.012])] },
  { id: 'coquillage', nom: 'Un coquillage', image: 'coquillage', pose: 0.05, forme: () => serie(6, (i) => bille(i % 2 ? '#ffd9e2' : '#f7a8bd', (i - 2.5) * 0.045, 0.05 + Math.cos((i - 2.5) * 0.5) * 0.05, 0, [0.03, 0.1, 0.07], { rz: -(i - 2.5) * 0.28 })) },
]
export class Chateau implements Partie {
  readonly boutons: Bouton[]
  protected m: MondeAuSable
  protected lieu: Sable
  private moules: Moule[]
  private choisi: Moule
  private sauts: { o: Mesh; t: number }[] = []
  private seau: Mesh
  private poses = 0
  /** `effacer` : le dernier bouton, qui remet le sable à plat. */
  constructor(m: MondeAuSable, lieu: Sable = { ...SABLE, y: 0.15 }, moules = MOULES, effacer: Bouton = { id: 'gomme', nom: 'Tout effacer', image: 'gomme' }) {
    this.m = m
    this.lieu = lieu
    this.moules = moules
    this.choisi = moules[0]
    this.boutons = [...moules.map(({ id, nom, image }) => ({ id, nom, image })), effacer]
    m.actif = 'tour'
    m.joueur.faire('accroupi')
    this.seau = m.objet(seau(), this.lieu.x - this.lieu.l / 2 + 0.5, this.lieu.y + 0.03, this.lieu.z + this.lieu.p / 2 - 0.5)
  }
  cadre = (): Cadre => ({ x: this.lieu.x, y: 0.3, z: this.lieu.z + 0.35, haut: 4.8, large: this.lieu.l + 0.9, pente: 0.86 })
  choisir(id: string) {
    if (id === 'gomme') {
      this.m.chateau.forEach((c) => c.o.removeFromParent())
      this.m.chateau = []
      return jouerEchange()
    }
    this.choisi = this.moules.find((q) => q.id === id)!
    this.m.actif = id
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m, choisi } = this
    // Toucher une pièce déjà là pose la suivante dessus : on construit en hauteur.
    let vise = d.sol
    const dessus = m.viser(d.ecran, ...m.chateau.map((c) => c.o))
    const base = dessus && m.chateau.find((c) => c.o === dessus.object)
    if (base) vise = { x: base.x, z: base.z }
    const x = Math.max(this.lieu.x - this.lieu.l / 2 + 0.4, Math.min(this.lieu.x + this.lieu.l / 2 - 0.4, vise.x))
    const z = Math.max(this.lieu.z - this.lieu.p / 2 + 0.4, Math.min(this.lieu.z + this.lieu.p / 2 - 0.35, vise.z))
    const y = base ? base.y + base.pose : this.lieu.y
    if (y > 2.6) return jouerPop()
    const o = m.objet(choisi.forme(), x, y, z)
    m.chateau.push({ o, x, z, y, pose: choisi.pose })
    if (m.chateau.length > 60) m.chateau.shift()!.o.removeFromParent()
    this.sauts.push({ o, t: 0 })
    this.poses++
    m.joueur.faire('mailloche')
    jouerTape()
    if (this.poses === 6) m.reussir?.('chateau')
    if (this.poses % 10 === 0) {
      jouerBravo()
      m.feter({ x, z }, 9)
    }
  }
  image(dt: number) {
    this.m.glisser(this.lieu.x - this.lieu.l / 2 - 0.55, 0, this.lieu.z + 0.2, PI / 2, dt)
    for (const s of this.sauts) {
      s.t = Math.min(1, s.t + dt / 0.35)
      const k = 1 + Math.sin(s.t * PI * 2) * 0.22 * (1 - s.t)
      s.o.scale.set(2 - k, k, 2 - k)
      if (s.t === 1) this.m.joueur.faire('accroupi')
    }
    this.sauts = this.sauts.filter((s) => s.t < 1)
  }
  indice(): Indice | null {
    return this.poses < 1 ? { de: [this.lieu.x, 0.2, this.lieu.z] } : null
  }
  finir() {
    this.m.actif = null
    this.seau.removeFromParent()
    this.sauts.forEach((s) => s.o.scale.setScalar(1))
    this.m.placer(this.lieu.x - this.lieu.l / 2 - 0.6, this.lieu.z + 0.2)
  }
}

// ---------- Guignol ----------
/** Coucou ! Les marionnettes se cachent et se montrent ; quand on en touche une, elle rit et disparaît. */
export class Guignol implements Partie {
  private m: Parc
  private la: { o: Mesh; i: number; t: number; duree: number; ri: boolean; x: number }[] = []
  private attente = 0.8
  private vus = 0
  constructor(m: Parc) {
    this.m = m
    m.joueur.faire('applaudir')
  }
  cadre = (): Cadre => ({ x: GUIGNOL.x, y: 1.95, z: GUIGNOL.z + 0.4, haut: 4.2, large: 4.1, pente: 0.16 })
  compte = () => this.vus
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m } = this
    const p = this.la.filter((q) => !q.ri && m.pres(d.ecran, q.x, q.o.position.y + 0.55, q.o.position.z, 0.6))[0]
    if (!p) return
    p.ri = true
    p.t = 0
    this.vus++
    jouerBonk()
    jouerRire([1.2, 0.6, 0.75, 1.5, 0.9][p.i])
    jouerSerie((this.vus - 1) % 10)
    m.feter({ x: p.x, z: GUIGNOL.z + 0.6 }, 5, 2)
    if (this.vus >= 4) m.reussir('guignol')
    if (this.vus % 8 === 0) {
      jouerApplaudir()
      jouerBravo()
    }
  }
  image(dt: number) {
    const { m } = this
    m.glisser(GUIGNOL.x, 0.44 - m.joueur.assise, GUIGNOL.z + 3.2, PI, dt)
    this.attente -= dt
    // De plus en plus vives, sans jamais aller trop vite.
    const duree = Math.max(1.5, 2.8 - this.vus * 0.05)
    if (this.attente <= 0 && this.la.length < (this.vus > 5 ? 2 : 1)) {
      const places = [-0.85, 0, 0.85].map((x) => GUIGNOL.x + x).filter((x) => !this.la.some((q) => q.x === x))
      const libres = MARIONNETTES.map((_, i) => i).filter((i) => !this.la.some((q) => q.i === i))
      const i = libres[Math.floor(Math.random() * libres.length)]
      const x = places[Math.floor(Math.random() * places.length)]
      const o = m.marionnettes[i]
      o.visible = true
      this.la.push({ o, i, t: 0, duree, ri: false, x })
      this.attente = 0.5 + Math.random() * 0.7
      jouerPop()
    }
    for (const p of [...this.la]) {
      p.t += dt
      const monte = p.ri ? 1 - doux(Math.max(0, Math.min(1, (p.t - 0.55) / 0.3))) : doux(Math.min(1, p.t / 0.3, Math.max(0, p.duree - p.t) / 0.3))
      p.o.position.set(p.x, 0.35 + monte * 1.02, GUIGNOL.z - 0.02)
      p.o.rotation.set(0, Math.sin(m.temps * 3 + p.i) * 0.3, p.ri ? Math.sin(p.t * 26) * 0.24 : Math.sin(m.temps * 5 + p.i) * 0.12)
      if (p.t < (p.ri ? 0.85 : p.duree)) continue
      p.o.visible = false
      this.la = this.la.filter((q) => q !== p)
    }
  }
  indice(): Indice | null {
    const p = this.la.find((q) => !q.ri && q.t > 0.5)
    return this.vus < 2 && p ? { de: [p.x, 2, GUIGNOL.z + 0.2] } : null
  }
  finir() {
    this.m.marionnettes.forEach((o) => (o.visible = false))
    this.m.placer(GUIGNOL.x + 2.5, GUIGNOL.z + 2.6)
  }
}

// ---------- Les glaces ----------
export class Glace implements Partie {
  private m: MondeLibre & { reussir?: (jeu: string) => void }
  private ou: { x: number; z: number }
  private boules: string[] = []
  private cornet: Mesh | null = null
  private mange = -1
  private saut = 1
  private faites = 0
  constructor(m: MondeLibre, ou: { x: number; z: number } = GLACIER) {
    this.m = m
    this.ou = ou
    this.refaire()
  }
  get boutons(): Bouton[] {
    return this.mange >= 0 ? [] : [...PARFUMS.map(({ id, nom, couleur }) => ({ id, nom, couleur })), ...(this.boules.length ? [{ id: 'manger', nom: 'Manger la glace', image: 'glace' as const }] : [])]
  }
  cadre = (): Cadre => ({ x: this.ou.x, y: 1.25, z: this.ou.z + 1.2, haut: 3.1, large: 2.9, pente: 0.2 })
  private refaire() {
    const ou = this.cornet?.position
    this.cornet?.removeFromParent()
    // Le cornet tout droit : la pointe en bas.
    this.cornet = this.m.objet(cornet(this.boules).map((g) => g.rotateX(-PI / 2)), 0, 0, 0)
    if (ou) this.cornet.position.copy(ou)
  }
  choisir(id: string) {
    if (this.mange >= 0) return
    if (id === 'manger') {
      this.mange = 0
      this.m.joueur.faire('lecher')
      return jouerPop()
    }
    const c = PARFUMS.find((p) => p.id === id)!.couleur
    // Quatre boules, c'est déjà une très grande glace : la suivante remplace celle du haut.
    if (this.boules.length >= 4) this.boules.pop()
    this.boules.push(c)
    this.refaire()
    this.saut = 0
    jouerSerie(this.boules.length)
    jouerTape()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(this.ou.x - 0.35, 0, this.ou.z + 1.35, 0.12, dt)
    this.saut = Math.min(1, this.saut + dt / 0.35)
    const o = this.cornet!
    const k = 1.5 * (1 + Math.sin(this.saut * PI * 2) * 0.13 * (1 - this.saut))
    o.scale.set(3 - k, k, 3 - k)
    if (this.mange < 0) {
      if (this.faites === 0 || this.boules.length) m.joueur.faire('donner')
      // Bien en vue, juste à côté de l'enfant.
      o.position.set(this.ou.x + 0.5, 0.95, this.ou.z + 1.75)
      o.rotation.set(0, m.temps * 0.5, 0)
      return
    }
    const avant = this.mange
    this.mange += dt
    o.position.x += (this.ou.x - 0.27 - o.position.x) * Math.min(1, dt * 6)
    // La boule du haut arrive juste devant la bouche, sans entrer dans le visage.
    const taille = m.joueur.groupe.scale.y
    o.position.y += (taille * 1.5 - 0.54 - Math.max(0, this.boules.length - 1) * 0.21 - o.position.y) * Math.min(1, dt * 6)
    o.position.z += (this.ou.z + 1.35 + taille * 0.55 + 0.3 - o.position.z) * Math.min(1, dt * 6)
    o.rotation.set(-0.25 + Math.sin(this.mange * 3) * 0.1, 0, 0)
    if (Math.floor(avant / 1.1) !== Math.floor(this.mange / 1.1)) {
      if (this.boules.length) {
        this.boules.pop()
        this.refaire()
        this.saut = 0
        jouerCroquettes()
        m.signes.lancer('coeur', new Vector3(this.ou.x - 0.35, 1.7, this.ou.z + 1.5), 0.32)
      } else {
        this.mange = -1
        this.faites++
        jouerBravo()
        m.feter({ x: this.ou.x, z: this.ou.z + 1.4 }, 10)
        m.reussir?.('glace')
        m.joueur.faire('danser')
      }
    }
  }
  finir() {
    this.cornet?.removeFromParent()
    this.m.placer(this.ou.x - 0.4, this.ou.z + 1.35)
  }
}

// ---------- Le trampoline ----------
export class Trampoline implements Partie {
  private m: Parc
  private y = 0
  private v = 3
  private force = 3
  private appui = 9
  private sauts = 0
  private vrille = 0
  constructor(m: Parc) {
    this.m = m
  }
  cadre = (): Cadre => ({ x: TRAMPOLINES[0][0], y: 1.5 + this.force * 0.17, z: TRAMPOLINES[0][1], haut: 4.3 + this.force * 0.4, large: 3.4, pente: 0.24 })
  compte = () => this.sauts
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    this.appui = 0
  }
  image(dt: number) {
    const { m } = this
    const [x, z] = TRAMPOLINES[0]
    this.appui += dt
    this.y += this.v * dt
    this.v -= 9 * dt
    const g = m.joueur.groupe
    if (this.y <= 0) {
      this.y = 0
      // Toucher un peu avant d'arriver sur la toile fait rebondir plus haut ; sinon on redescend doucement.
      const bien = this.appui < 0.45
      this.force = Math.max(3, Math.min(7.2, bien ? this.force + 0.6 : this.force - 0.5))
      this.v = this.force
      this.vrille = bien && this.force > 4.6 ? 1 : 0
      if (bien) {
        this.sauts++
        jouerSerie((this.sauts - 1) % 10)
        m.feter({ x, z }, 3, 0.8)
        if (this.sauts % 10 === 0) jouerBravo()
        if (this.sauts >= 3) m.reussir('trampoline')
      }
      m.joueur.faire(bien ? 'sauterHaut' : 'sauter')
      jouerSaut()
    }
    m.toiles[0].position.y = 0.42 - Math.max(0, 0.32 - this.y) * 0.55
    m.toiles[0].scale.y = 1
    g.position.x += (x - g.position.x) * Math.min(1, dt * 8)
    g.position.z += (z - g.position.z) * Math.min(1, dt * 8)
    g.position.y = 0.45 + this.y - Math.max(0, 0.3 - this.y) * 0.4
    // Un tour sur soi-même quand on saute haut.
    const vol = (this.force - this.v) / (2 * this.force)
    g.rotation.y = this.vrille ? doux(Math.min(1, Math.max(0, vol))) * PI * 2 : 0
  }
  indice(): Indice | null {
    return this.sauts < 3 && this.v < 0 && this.y < 1.3 ? { de: [TRAMPOLINES[0][0], 0.6, TRAMPOLINES[0][1] + 0.4] } : null
  }
  finir() {
    this.m.toiles[0].position.y = 0.42
    this.m.placer(TRAMPOLINES[0][0], TRAMPOLINES[0][1] - 1.7)
  }
}

// ---------- Le kiosque à musique ----------
/** Un concert : chaque image lance quelqu'un (guitare, chant, danse, applaudissements). Les musiciens suivent. */
export class Concert implements Partie {
  readonly boutons: Bouton[] = [{ id: 'guitare', nom: 'Guitare', image: 'guitare' }, { id: 'chanter', nom: 'Chanter', image: 'chanter' }, { id: 'danser', nom: 'Danser', image: 'danse' }, { id: 'taper', nom: 'Taper des mains', image: 'main' }]
  private m: Parc
  private quoi = 'guitare'
  private note = 0
  private temps = 0
  constructor(m: Parc) {
    this.m = m
    baisserMusique(true)
    this.choisir('guitare')
  }
  cadre = (): Cadre => ({ x: KIOSQUE.x, y: 1.45, z: KIOSQUE.z + 0.8, haut: 4, large: 4.2, pente: 0.16 })
  choisir(id: string) {
    this.quoi = id
    this.m.actif = id
    const [geste, objets] = ({ guitare: ['guitareDebout', ['guitareSeche']], chanter: ['chanter', ['micro']], danser: ['danser', []], taper: ['tapeMain', []] } as Record<string, [string, string[]]>)[id]
    this.m.joueur.faire(geste, objets)
  }
  image(dt: number) {
    const { m } = this
    m.glisser(KIOSQUE.x, 0.37, KIOSQUE.z + 0.9, 0, dt)
    this.temps += dt
    if ((this.note -= dt) > 0) return
    this.note = this.quoi === 'taper' ? 0.45 : 0.62
    if (this.quoi === 'taper') jouerTape()
    else jouerGuitare()
    if (this.quoi === 'chanter' && Math.random() < 0.7) jouerMots(1.5)
    if (this.quoi === 'danser' && Math.random() < 0.3) jouerRire(1.45)
    m.signes.lancer('note', new Vector3(KIOSQUE.x + (Math.random() - 0.5) * 2, 2 + Math.random() * 0.4, KIOSQUE.z + 1), 0.36)
    if (this.temps > 14) {
      this.temps = 0
      jouerApplaudir()
      jouerPaire()
      m.feter({ x: KIOSQUE.x, z: KIOSQUE.z + 1 }, 12, 1.6)
      m.reussir('concert')
    }
  }
  finir() {
    this.m.actif = null
    baisserMusique(false)
    this.m.placer(KIOSQUE.x, KIOSQUE.z + KIOSQUE.r + 0.9)
  }
}

/** Assoit quelqu'un sur le cheval numéro `i`. */
export function surCheval(g: Group, assise: number, angle: number, i: number, saut: number, part: number) {
  const a = angle + (i / PLACES_MANEGE) * PI * 2
  const r = MANEGE.r * 0.76
  const [x, y, z] = [MANEGE.x + Math.sin(a) * r, 0.33 + saut + 0.72 - assise, MANEGE.z + Math.cos(a) * r]
  g.position.set(g.position.x + (x - g.position.x) * part, g.position.y + (y - g.position.y) * part, g.position.z + (z - g.position.z) * part)
  g.rotation.set(0, a + PI / 2, 0)
}
