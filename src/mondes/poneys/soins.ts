import { Mesh, Vector3 } from 'three'
import { bille, boite } from '../../appartement/decor/formes'
import { jouerBravo, jouerBrosse, jouerClic, jouerCroquettes, jouerHennir, jouerPaire, jouerPop, jouerPoule, jouerSaut, jouerSerie, jouerTape } from '../../ui/bruitages'
import type { Passant } from '../base/gens'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie } from '../decor/nature'
import type { Poney } from '../personnages/poney'
import type { Centre } from './centre'
import { crottin, litiere, oeuf, saleteForme } from './decor'
import { ATTACHE, BOX, ECURIE, PORTES, POULAILLER } from './plan'

/* S'occuper des poneys : les brosser, les faire beaux, leur donner des carottes, nettoyer le box, ramasser les œufs. */

const PI = Math.PI

// ---------- Le pansage ----------
const TACHES = [[-0.35, 1.05], [-0.1, 0.8], [0.15, 1.1], [0.42, 0.95], [0.5, 1.2], [-0.05, 1.18], [0.25, 0.75], [-0.5, 0.85]]
/** Le poney est de profil ; on frotte avec le doigt et les taches de boue s'en vont. */
export class Pansage implements Partie {
  private m: Centre
  private p: Passant
  private x: number
  private z: number
  private taches: { o: Mesh; reste: number }[] = []
  private frotte = 0
  private fini = 0
  constructor(m: Centre) {
    this.m = m
    this.p = m.attaches[1]
    // S'il rentrait encore de promenade, il est déjà là.
    this.p.aller({ ou: ATTACHE[1], angle: -PI / 2 }, true)
    ;[this.x, this.z] = ATTACHE[1]
    m.joueur.faire('brosserPoney')
  }
  /** Une tache par image : chercher la peau du poney est long. */
  private aSalir = [...TACHES]
  private salir() {
    // Sur le flanc, l'épaule, la croupe et l'encolure ; un rayon trouve la surface du poney.
    const ou = this.aSalir.shift()
    if (ou) {
      const [dx, y] = ou
      const [ax, ay] = [this.x + dx * 0.95, y * 0.98]
      const o = this.m.objet(saleteForme(), ax, ay, this.z + this.m.flanc(this.p, ax, ay, this.z))
      o.rotation.z = dx * 9
      this.taches.push({ o, reste: 1 })
    }
  }
  cadre = (): Cadre => ({ x: this.x - 0.15, y: 1.05, z: this.z, haut: 2.9, large: 3.1, pente: 0.22 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve' || this.fini > 0) return
    this.frotte = 0.3
    jouerBrosse()
    for (const t of this.taches) {
      const { x, y, z } = t.o.position
      if (!this.m.pres(d.ecran, x, y, z, 0.2)) continue
      t.reste -= d.sorte === 'pose' ? 0.45 : 0.13
      t.o.scale.setScalar(Math.max(0.01, 0.3 + t.reste * 0.7))
      if (t.reste > 0) continue
      t.o.removeFromParent()
      jouerSerie(8 - this.taches.length)
      this.m.feter({ x, z: z + 0.2 }, 4, y)
    }
    this.taches = this.taches.filter((t) => t.reste > 0)
    if (this.taches.length || this.aSalir.length) return
    this.fini = 3
    this.m.reussir('pansage')
    jouerBravo()
    jouerHennir()
    this.p.corps.faire('content')
    for (let i = 0; i < 6; i++) this.m.signes.lancer('coeur', new Vector3(this.x - 0.6 + i * 0.25, 1.6, this.z + 0.3), 0.34)
  }
  image(dt: number) {
    this.salir()
    this.m.glisser(this.x + 1.45, 0, this.z + 0.7, PI + 0.75, dt)
    this.frotte -= dt
    this.m.joueur.faire(this.fini > 0 ? 'encourager' : 'brosserPoney')
    if (this.fini > 0 && (this.fini -= dt) <= 0) {
      // Il est retourné jouer dans la boue : on peut recommencer.
      this.p.corps.faire('')
      this.aSalir = [...TACHES]
    }
  }
  indice(): Indice | null {
    const t = this.taches[0]?.o.position
    return this.frotte < -2.5 && t && this.taches.length > 5 ? { de: [t.x - 0.25, t.y, t.z], vers: [t.x + 0.25, t.y, t.z] } : null
  }
  finir() {
    this.taches.forEach((t) => t.o.removeFromParent())
    this.p.corps.faire('')
    this.m.placer(this.x + 0.2, this.z + 1.3)
  }
}

// ---------- Se faire beau ----------
const TAPIS = [['#e85d9e', 'Rose'], ['#3a8ee6', 'Bleu'], ['#ffc531', 'Jaune'], ['#2fb380', 'Vert']] as const
const RUBANS = ['#e8483f', '#8e6cef', '#ffc531', '#7cc7ee', '#ff8fb3']
export class Beaute implements Partie {
  readonly boutons: Bouton[] = [...TAPIS.map(([couleur, nom]) => ({ id: couleur, nom: `Tapis : ${nom.toLowerCase()}`, couleur })), { id: 'ruban', nom: 'Changer les rubans', image: 'ruban' }, { id: 'selle', nom: 'Mettre la selle', image: 'selle' }]
  private m: Centre
  private p: Passant
  private selle = false
  private joie = 0
  private essais = 0
  constructor(m: Centre) {
    this.m = m
    this.p = m.attaches[0]
    this.p.aller({ ou: ATTACHE[0], angle: -PI / 2 }, true)
    m.joueur.faire('donner')
  }
  cadre = (): Cadre => ({ x: ATTACHE[0][0] - 0.2, y: 1.1, z: ATTACHE[0][1], haut: 3.1, large: 3.2, pente: 0.22 })
  choisir(id: string) {
    const { m } = this
    if (id === 'selle') (this.p.corps as Poney).seller((this.selle = !this.selle))
    else if (id === 'ruban') m.parure.ruban = RUBANS[(RUBANS.indexOf(m.parure.ruban ?? '') + 1) % RUBANS.length]
    else m.parure.tapis = m.parure.tapis === id ? null : id
    m.habiller()
    this.joie = 1.3
    this.p.corps.faire('content')
    jouerPop()
    jouerPaire()
    m.feter({ x: ATTACHE[0][0] - 0.2, z: ATTACHE[0][1] + 0.5 }, 5, 1.4)
    if (++this.essais >= 3) m.reussir('beaute')
  }
  toucher(d: Doigt) {
    if (d.sorte === 'pose') this.choisir('ruban')
  }
  image(dt: number) {
    this.m.glisser(ATTACHE[0][0] + 1.35, 0, ATTACHE[0][1] + 0.7, PI + 0.8, dt)
    if (this.joie > 0 && (this.joie -= dt) <= 0) this.p.corps.faire('')
  }
  finir() {
    ;(this.p.corps as Poney).seller(false)
    this.p.corps.faire('')
    this.m.placer(ATTACHE[0][0] + 0.2, ATTACHE[0][1] + 1.3)
  }
}

// ---------- Les carottes ----------
/** Trois têtes aux portes de l'écurie : on touche un poney, une carotte vole jusqu'à lui. */
export class Carottes implements Partie {
  private m: Centre
  private vols: { o: Mesh; t: number; i: number }[] = []
  private mange = [0, 0, 0]
  private donnees = 0
  private geste = 0
  constructor(m: Centre) {
    this.m = m
    m.joueur.faire('donner', ['carotte'])
    m.auxPortes.forEach((p) => (p.muet = true))
  }
  private milieu = PORTES[1]
  cadre = (): Cadre => ({ x: this.milieu, y: 1.35, z: ECURIE.z + 0.6, haut: 4.1, large: 8.6, pente: 0.2 })
  compte = () => this.donnees
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    // Le poney le plus près du doigt : impossible de viser à côté.
    const i = PORTES.map((x) => Math.abs(x - d.sol.x)).reduce((m, v, k, t) => (v < t[m] ? k : m), 0)
    if (this.vols.some((v) => v.i === i) || this.mange[i] > 0) return this.m.auxPortes[i].corps.faire('content')
    const o = this.m.objet([bille('#f0803c', 0, 0, 0, [0.07, 0.07, 0.24]), bille('#f0803c', 0, 0, 0.18, [0.045, 0.045, 0.12]), ...serie(3, (k) => boite(0.02, 0.02, 0.16, '#4f9d5b', (k - 1) * 0.04, 0, -0.28, { ry: (k - 1) * 0.4 }, 0.008))], 0, -9, 0)
    this.vols.push({ o, t: 0, i })
    this.geste = 0.5
    this.m.joueur.faire('lancer')
    jouerSaut()
  }
  image(dt: number) {
    const { m } = this
    const g = m.joueur.groupe.position
    m.glisser(this.milieu - 1.55, 0, ECURIE.z + 2.3, PI, dt)
    if (this.geste > 0 && (this.geste -= dt) <= 0) m.joueur.faire('donner', ['carotte'])
    for (const v of [...this.vols]) {
      v.t = Math.min(1, v.t + dt / 0.6)
      const [x, y, z] = [PORTES[v.i], 1.42, ECURIE.z + 0.72]
      // Elle part de la main, devant l'enfant.
      const [x0, y0, z0] = [g.x + 0.3, 0.75, g.z - 0.5]
      v.o.position.set(x0 + (x - x0) * v.t, y0 + (y - y0) * v.t + 4 * v.t * (1 - v.t) * 0.6, z0 + (z - z0) * v.t)
      v.o.rotation.set(v.t * 9, 0, 0)
      if (v.t < 1) continue
      v.o.removeFromParent()
      this.vols = this.vols.filter((w) => w !== v)
      this.mange[v.i] = 1.7
      this.donnees++
      m.auxPortes[v.i].corps.faire('manger')
      jouerCroquettes()
      jouerSerie((this.donnees - 1) % 10)
      for (let k = 0; k < 3; k++) m.signes.lancer('coeur', new Vector3(x + (k - 1) * 0.3, 2.1, z), 0.36)
      if (this.donnees % 6 === 0) jouerBravo()
      if (this.donnees >= 3) m.reussir('carottes')
    }
    this.mange = this.mange.map((t, i) => {
      if (t <= 0) return t
      if (t - dt <= 0) {
        m.auxPortes[i].corps.faire(Math.random() < 0.5 ? 'content' : '')
        if (Math.random() < 0.3) jouerHennir()
      }
      return t - dt
    })
  }
  indice(): Indice | null {
    return this.donnees < 1 ? { de: [PORTES[1], 1.4, ECURIE.z + 0.6] } : null
  }
  finir() {
    this.vols.forEach((v) => v.o.removeFromParent())
    this.m.auxPortes.forEach((p) => {
      p.muet = false
      p.corps.faire('')
    })
    this.m.placer(this.milieu - 1.55, ECURIE.z + 2.3)
  }
}

// ---------- Nettoyer le box ----------
export class Menage implements Partie {
  private m: Centre
  private tas: { o: Mesh; t: number }[] = []
  private paille: { o: Mesh; t: number }[] = []
  private etape: 'sale' | 'paille' | 'propre' = 'sale'
  private t = 0
  private touches = 0
  constructor(m: Centre) {
    this.m = m
    this.salir()
  }
  private salir() {
    this.etape = 'sale'
    this.paille.forEach((p) => p.o.removeFromParent())
    this.paille = []
    this.m.joueur.faire('pelleter', ['fourche'])
    this.tas = ([[13, 2.2], [14.6, 1.9], [15.6, 3], [13.4, 3.5], [14.7, 3.9]] as const).map(([x, z], i) => {
      const o = this.m.objet(crottin(), x, 0.02, z)
      o.rotation.y = i
      return { o, t: -1 }
    })
  }
  cadre = (): Cadre => ({ x: (BOX.x0 + BOX.x1) / 2 + 0.75, y: 0.4, z: 3.1, haut: 5.1, large: 7, pente: 0.84 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve') return
    if (this.etape === 'sale') {
      const p = this.tas.find((q) => q.t < 0 && Math.hypot(q.o.position.x - d.sol.x, q.o.position.z - d.sol.z) < 0.55)
      if (!p) return
      p.t = 0
      this.touches++
      jouerTape()
    } else if (this.etape === 'paille') {
      const x = Math.max(BOX.x0 + 0.75, Math.min(BOX.x1 - 0.75, d.sol.x))
      const z = Math.max(BOX.z0 + 0.95, Math.min(BOX.z1 - 0.6, d.sol.z))
      if (this.paille.some((p) => Math.hypot(p.o.position.x - x, p.o.position.z - z) < 0.62)) return
      const o = this.m.objet(litiere(this.paille.length), x, 0.02, z)
      o.scale.setScalar(0.01)
      this.paille.push({ o, t: 0 })
      jouerCroquettes()
      if (this.paille.length < 8) return
      this.etape = 'propre'
      this.t = 0
      this.m.joueur.faire('encourager')
      jouerBravo()
      this.m.feter({ x: 14.3, z: 3 }, 16)
      this.m.reussir('menage')
    }
  }
  image(dt: number) {
    const { m } = this
    const b = m.brouette.position
    m.glisser(BOX.x1 + 0.5, 0, BOX.z1 + 0.95, PI + 0.9, dt)
    for (const p of this.tas) {
      if (p.t < 0 || p.t >= 1) continue
      const [x0, z0] = [p.o.position.x, p.o.position.z]
      p.t = Math.min(1, p.t + dt / 0.55)
      const k = Math.min(1, dt / (0.55 * (1.02 - p.t)))
      p.o.position.set(x0 + (b.x - x0) * k, 0.05 + 4 * p.t * (1 - p.t) * 1.3 + p.t * 0.65, z0 + (b.z - z0) * k)
      if (p.t < 1) continue
      jouerPop()
      jouerSerie(this.tas.filter((q) => q.t === 1).length)
      p.o.scale.setScalar(0.8)
      p.o.position.set(b.x + (Math.random() - 0.5) * 0.4, 0.62, b.z + (Math.random() - 0.5) * 0.25)
      if (this.tas.every((q) => q.t === 1)) {
        this.etape = 'paille'
        this.touches = 0
        m.feter(b, 8)
        jouerPaire()
      }
    }
    for (const p of this.paille) if (p.t < 1) p.o.scale.setScalar((p.t = Math.min(1, p.t + dt / 0.25)))
    this.t += dt
    if (this.etape === 'propre' && this.t > 4) {
      this.tas.forEach((p) => p.o.removeFromParent())
      this.salir()
    }
  }
  indice(): Indice | null {
    if (this.etape === 'paille') return this.paille.length ? null : { de: [13, 0.1, 2.4], vers: [15.6, 0.1, 3] }
    const p = this.tas.find((q) => q.t < 0)?.o.position
    return this.etape === 'sale' && this.touches < 1 && p ? { de: [p.x, 0.15, p.z] } : null
  }
  finir() {
    for (const p of [...this.tas, ...this.paille]) p.o.removeFromParent()
    this.m.placer(BOX.x1 + 0.8, BOX.z1 + 0.5)
  }
}

// ---------- Les poules ----------
/** On jette du grain, les poules accourent ; elles pondent, et on ramasse les œufs. */
const PANIER_PLEIN = 14
export class Poules implements Partie {
  private m: Centre
  private oeufs: { o: Mesh; t: number }[] = []
  private ramasses = 0
  private grains: { o: Mesh; x: number; z: number; t: number }[] = []
  private attente = 1
  constructor(m: Centre) {
    this.m = m
    m.joueur.faire('donner', ['graines'])
  }
  cadre = (): Cadre => ({ x: POULAILLER.x + 0.7, y: 0.5, z: 3.5, haut: 5, large: 7.2, pente: 0.62 })
  compte = () => this.ramasses
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m } = this
    const e = this.oeufs.find((q) => q.t < 0 && m.pres(d.ecran, q.o.position.x, 0.12, q.o.position.z, 0.42))
    if (e) {
      e.t = 0
      this.ramasses++
      jouerSerie((this.ramasses - 1) % 10)
      jouerClic()
      m.feter(e.o.position, 4, 0.5)
      if (this.ramasses % 6 === 0) jouerBravo()
      if (this.ramasses >= 4) m.reussir('poules')
      return
    }
    const h = m.poules.find((q) => m.pres(d.ecran, q.o.position.x, 0.3, q.o.position.z, 0.35))
    if (h) {
      jouerPoule()
      h.saute = 0.4
      this.attente = 0
      return
    }
    if (this.grains.length > 3) return
    const x = Math.max(POULAILLER.x0 + 0.4, Math.min(POULAILLER.x1 - 0.4, d.sol.x))
    const z = Math.max(2.9, Math.min(POULAILLER.z1 - 0.4, d.sol.z))
    this.grains.push({ x, z, t: 0, o: m.objet(serie(9, (i) => bille('#f2c94c', Math.sin(i * 2.4) * 0.05 * i, 0.02, Math.cos(i * 2.4) * 0.04 * i, 0.03)), x, 0, z) })
    m.joueur.faire('lancerGraines', ['graines'])
    jouerCroquettes()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(POULAILLER.x1 - 0.2, 0, 4.9, PI + 0.9, dt)
    this.attente -= dt
    for (const g of [...this.grains]) {
      g.t += dt
      m.poules.forEach((h, i) => (h.but = { x: g.x + Math.sin(i * 1.6) * 0.42, z: g.z + Math.cos(i * 1.6) * 0.34 }))
      if (g.t < 3.4) continue
      g.o.removeFromParent()
      this.grains = this.grains.filter((q) => q !== g)
      this.attente = 0
      m.joueur.faire('donner', ['graines'])
    }
    if (this.attente <= 0 && this.oeufs.filter((e) => e.t < 0).length < 5) {
      this.attente = 3.5
      const h = m.poules[Math.floor(Math.random() * m.poules.length)]
      const { x, z } = h.o.position
      this.oeufs.push({ o: m.objet(oeuf(), x, 0, Math.max(2.9, z - 0.1)), t: -1 })
      h.but = { x: x + (x > POULAILLER.x ? -1.2 : 1.2), z: z + 0.5 }
      h.saute = 0.4
      jouerPoule()
    }
    for (const e of this.oeufs) {
      if (e.t < 0) {
        e.o.rotation.z = Math.sin(m.temps * 5) * 0.12
        continue
      }
      if (e.t >= 1) continue
      e.t = Math.min(1, e.t + dt / 0.5)
      const b = m.panier.position
      const k = Math.min(1, dt / (0.5 * (1.02 - e.t)))
      e.o.position.set(e.o.position.x + (b.x - e.o.position.x) * k, 4 * e.t * (1 - e.t) + e.t * 0.22, e.o.position.z + (b.z - e.o.position.z) * k)
      if (e.t === 1) e.o.position.set(b.x + (Math.random() - 0.5) * 0.3, 0.2 + Math.random() * 0.08, b.z + (Math.random() - 0.5) * 0.26)
    }
    // Le panier est plein : les plus anciens, tout au fond, ne se voient plus.
    const dedans = this.oeufs.filter((e) => e.t >= 1)
    if (dedans.length > PANIER_PLEIN) {
      dedans[0].o.removeFromParent()
      this.oeufs = this.oeufs.filter((e) => e !== dedans[0])
    }
  }
  indice(): Indice | null {
    const e = this.oeufs.find((q) => q.t < 0)?.o.position
    return this.ramasses < 1 && e ? { de: [e.x, 0.12, e.z] } : null
  }
  finir() {
    for (const q of [...this.oeufs, ...this.grains]) q.o.removeFromParent()
    this.m.poules.forEach((h) => (h.but = null))
    this.m.placer(POULAILLER.x1 - 0.3, 5)
  }
}
