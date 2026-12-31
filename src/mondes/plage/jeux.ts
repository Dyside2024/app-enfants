import type { Mesh } from 'three'
import { jouerBonk, jouerBravo, jouerPop, jouerRebond, jouerRire, jouerSerie } from '../../ui/bruitages'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import { ballon } from './decor'
import type { Plage } from './plage'
import { BALLON, CRABES } from './plan'

/* Le grand ballon de plage avec Maman, et les crabes des rochers. */

const PI = Math.PI

// ---------- Le ballon ----------
/** Là où l'on touche le ballon : juste au-dessus des mains. */
const HAUT = { enfant: 1.28, maman: 1.5 }
/** Le ballon est si léger que l'enfant a tout son temps. Raté, il tombe, on rit et on recommence. */
export class Ballon implements Partie {
  readonly degage = true
  private m: Plage
  private o: Mesh
  private etape: 'aller' | 'retour' | 'tombe' | 'attend' = 'attend'
  private t = 0
  private passes = 0
  private essais = 0
  private vx = 0
  private vy = 0
  constructor(m: Plage) {
    this.m = m
    this.o = m.objet(ballon(), 0, 0, 0, true)
    m.maman.etat = 'mene'
    m.maman.allure = 0
    m.maman.corps.faire('viser')
    m.joueur.faire('viser')
  }
  cadre = (): Cadre => ({ x: BALLON.x, y: 1.55, z: BALLON.z, haut: 4.6, large: 5, pente: 0.2 })
  compte = () => this.passes
  private get gauche() {
    return BALLON.x - BALLON.ecart + 0.74
  }
  private get droite() {
    return BALLON.x + BALLON.ecart - 0.8
  }
  /** Le temps d'une passe : un peu plus vif au fil du jeu. */
  private get duree() {
    return Math.max(1.05, 1.75 - this.passes * 0.025)
  }
  private passer(e: Ballon['etape']) {
    this.etape = e
    this.t = 0
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    if (this.etape === 'attend') return this.frapper()
    // Le ballon redescend vers l'enfant : c'est le moment, un peu en avance ou en retard.
    if (this.etape === 'retour' && this.t > this.duree * 0.62) this.frapper()
  }
  private frapper() {
    const { m } = this
    this.essais++
    if (this.etape === 'retour') {
      this.passes++
      jouerSerie((this.passes - 1) % 10)
      if (this.passes >= 3) m.reussir('ballon')
      if (this.passes % 5 === 0) {
        jouerBravo()
        m.feter({ x: BALLON.x, z: BALLON.z }, 10, 2)
      }
    }
    jouerRebond()
    m.joueur.faire('')
    m.joueur.faire('frapperBalle')
    this.passer('aller')
  }
  image(dt: number) {
    const { m, o } = this
    this.t += dt
    m.glisser(BALLON.x - BALLON.ecart, 0, BALLON.z, PI / 2 - 0.45, dt)
    const g = m.maman.corps.groupe
    g.position.set(BALLON.x + BALLON.ecart, 0, BALLON.z)
    g.rotation.y = -PI / 2 + 0.45
    const arc = (de: number, a: number, h0: number, h1: number) => {
      const k = this.t / this.duree
      o.position.set(de + (a - de) * k, h0 + (h1 - h0) * k + 4 * 1.15 * k * (1 - k), BALLON.z + 0.12)
    }
    if (this.etape === 'attend') {
      o.position.set(this.gauche - 0.02, 0.74 + Math.sin(m.temps * 2.4) * 0.03, BALLON.z + 0.12)
      return
    }
    o.rotation.z += dt * (this.etape === 'aller' ? -2.4 : 2.4)
    if (this.etape === 'aller') {
      arc(this.gauche, this.droite, HAUT.enfant, HAUT.maman)
      if (this.t >= this.duree) {
        m.maman.corps.faire('')
        m.maman.corps.faire('frapperBalle')
        jouerRebond()
        this.passer('retour')
      }
    } else if (this.etape === 'retour') {
      arc(this.droite, this.gauche, HAUT.maman, HAUT.enfant)
      if (this.t > this.duree * 1.14) {
        // Il tombe devant lui et rebondit dans le sable.
        this.vx = 0.8
        this.vy = 1.4
        this.passes = 0
        jouerBonk()
        jouerRire(1.45)
        m.joueur.faire('rire')
        m.maman.corps.faire('rire')
        this.passer('tombe')
      }
    } else {
      this.vy -= 5 * dt
      o.position.x += this.vx * dt
      o.position.y += this.vy * dt
      if (o.position.y < 0.3) {
        o.position.y = 0.3
        this.vy = Math.abs(this.vy) * 0.55
        if (this.vy > 0.6) jouerRebond()
      }
      if (this.t > 2) {
        m.joueur.faire('viser')
        m.maman.corps.faire('viser')
        this.passer('attend')
      }
    }
  }
  indice(): Indice | null {
    const p = this.o.position
    if (this.etape === 'attend' && this.essais < 2) return { de: [p.x, p.y, p.z] }
    return this.etape === 'retour' && this.passes < 2 && this.t > this.duree * 0.62 ? { de: [p.x, p.y, p.z] } : null
  }
  finir() {
    this.o.removeFromParent()
    const { maman } = this.m
    if (maman.poste) maman.aller(maman.poste, true)
    this.m.placer(BALLON.x - BALLON.ecart, BALLON.z + 0.3)
  }
}

// ---------- Les crabes ----------
/** Où ils sortent la tête, entre les rochers. */
const TROUS: [number, number, number][] = [[-1.05, 0.02, 1.05], [0.05, 0.02, 0.95], [1.15, 0.02, 1.05], [-0.5, 0.02, 1.85], [0.65, 0.02, 1.85]]
/** Coucou ! Un crabe sort du sable ; on le touche, il danse en claquant des pinces, puis se cache. */
export class Crabes implements Partie {
  readonly degage = true
  private m: Plage
  private la: { i: number; trou: number; t: number; duree: number; ri: boolean }[] = []
  private attente = 0.6
  private vus = 0
  constructor(m: Plage) {
    this.m = m
    m.crabes.forEach((c) => (c.o.visible = false))
    m.joueur.faire('encourager')
  }
  cadre = (): Cadre => ({ x: CRABES.x + 0.45, y: 0.55, z: CRABES.z + 1.2, haut: 3.6, large: 4.4, pente: 0.52 })
  compte = () => this.vus
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m } = this
    const c = this.la.find((q) => !q.ri && m.pres(d.ecran, CRABES.x + TROUS[q.trou][0], 0.3, CRABES.z + TROUS[q.trou][2], 0.55))
    if (!c) return
    c.ri = true
    c.t = 0
    this.vus++
    const [x, , z] = TROUS[c.trou]
    jouerPop()
    jouerSerie((this.vus - 1) % 10)
    m.feter({ x: CRABES.x + x, z: CRABES.z + z }, 5, 0.6)
    if (this.vus >= 4) m.reussir('crabes')
    if (this.vus % 8 === 0) {
      jouerBravo()
      jouerRire(1.45)
    }
  }
  image(dt: number) {
    const { m } = this
    m.glisser(CRABES.x + 2.35, 0, CRABES.z + 1.75, -0.85, dt)
    // De plus en plus vifs, sans jamais aller trop vite.
    const duree = Math.max(1.6, 3 - this.vus * 0.05)
    if ((this.attente -= dt) <= 0 && this.la.length < (this.vus > 12 ? 3 : this.vus > 4 ? 2 : 1)) {
      const libre = (n: number, pris: (q: Crabes['la'][number]) => number) => [0, 1, 2, 3, 4].filter((i) => !this.la.some((q) => pris(q) === i))[Math.floor(Math.random() * n)]
      const [i, trou] = [libre(5 - this.la.length, (q) => q.i), libre(5 - this.la.length, (q) => q.trou)]
      this.la.push({ i, trou, t: 0, duree, ri: false })
      this.attente = 0.5 + Math.random() * 0.5
      m.volerSable(CRABES.x + TROUS[trou][0], 0.05, CRABES.z + TROUS[trou][2], 8, 0.6)
    }
    for (const c of this.la) {
      c.t += dt
      const { o } = m.crabes[c.i]
      const [x, y, z] = TROUS[c.trou]
      o.visible = true
      o.scale.setScalar(1.25)
      const sort = c.ri ? 1 - Math.max(0, c.t - 1) / 0.25 : Math.min(1, c.t / 0.25, (c.duree - c.t) / 0.25)
      // Content, il danse de côté.
      o.position.set(CRABES.x + x + (c.ri ? Math.sin(c.t * 13) * 0.12 : 0), y - 0.62 * (1 - Math.max(0, Math.min(1, sort))) + (c.ri ? Math.abs(Math.sin(c.t * 13)) * 0.12 : 0), CRABES.z + z)
      o.rotation.set(0, c.ri ? Math.sin(c.t * 13) * 0.35 : 0, 0)
    }
    this.la = this.la.filter((c) => {
      const reste = c.ri ? c.t < 1.25 : c.t < c.duree
      if (!reste) m.crabes[c.i].o.visible = false
      return reste
    })
  }
  indice(): Indice | null {
    const c = this.la.find((q) => !q.ri && q.t > 0.3)
    if (!c || this.vus > 1) return null
    const [x, , z] = TROUS[c.trou]
    return { de: [CRABES.x + x, 0.3, CRABES.z + z] }
  }
  finir() {
    this.m.crabes.forEach((c) => (c.o.visible = false))
    this.m.placer(CRABES.x + 2.5, CRABES.z + 1.7)
  }
}
