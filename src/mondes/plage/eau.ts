import type { Mesh } from 'three'
import { jouerBravo, jouerClapotis, jouerPlouf, jouerRire, jouerSaut, jouerSerie } from '../../ui/bruitages'
import { vers } from '../base/gens'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie } from '../decor/nature'
import { bouee, etoileFlottante } from './decor'
import type { Plage } from './plage'
import { NAGE, PONTON } from './plan'

/* Les jeux dans l'eau : nager avec sa bouée, et plonger du ponton. */

const PI = Math.PI
/** De combien l'enfant est enfoncé dans l'eau : elle lui arrive à la taille. */
const FOND = 0.42

// ---------- La baignade ----------
/** L'enfant suit le doigt et attrape les étoiles qui flottent ; un petit toucher sur lui, et il éclabousse. */
export class Baignade implements Partie {
  readonly boutons: Bouton[] = [{ id: 'canard', nom: 'La bouée canard', image: 'canard' }, { id: 'flamant', nom: 'La bouée flamant rose', image: 'flamant' }, { id: 'licorne', nom: 'La bouée licorne', image: 'licorne' }, { id: 'requin', nom: 'La bouée requin', image: 'requin' }]
  readonly degage = true
  readonly suivi = true
  private m: Plage
  private bouee!: Mesh
  private etoiles: { o: Mesh; vue: number }[]
  private but: { x: number; z: number } | null = null
  private x = 17
  private z = 4.6
  private vx = 0
  private vz = 0
  private angle = 0
  private pris = 0
  private eclat = 0
  private onde = 0
  private vu = { x: 17, z: 4.6 }

  constructor(m: Plage) {
    this.m = m
    this.choisir('canard')
    this.etoiles = serie(4, (i) => ({ o: m.objet(etoileFlottante(['#e85d9e', '#3a8ee6', '#2fb380', '#8e6cef'][i])), vue: 0 }))
    this.etoiles.forEach((e, i) => e.o.position.set([14.4, 19.8, 16.2, 21.5][i], 0, [4.4, 4.9, 1.6, 1.2][i]))
    m.joueur.faire('flotter')
    m.eclabousser(this.x, this.z, 16, 1)
    jouerPlouf()
  }
  // De trois quarts, pour voir la vieille ville derrière.
  cadre = (): Cadre => ({ x: this.vu.x, y: 1.2, z: this.vu.z, haut: 5.4, large: 4.8, pente: 0.165, tour: 0.3 })
  compte = () => this.pris

  choisir(id: string) {
    this.bouee?.removeFromParent()
    this.bouee = this.m.objet(bouee(id))
    this.m.actif = id
  }
  toucher(d: Doigt) {
    // Une étoile juste derrière lui se touche aussi : c'est elle que l'on veut.
    const surEtoile = this.etoiles.some((e) => e.vue === 1 && this.m.pres(d.ecran, e.o.position.x, 0.1, e.o.position.z, 0.4))
    if (d.sorte === 'pose' && !surEtoile && this.m.pres(d.ecran, this.x, 0.7, this.z, 0.65)) {
      this.eclat = 1.1
      this.but = null
      this.m.joueur.faire('eclabousser')
      jouerRire(1.45)
      return
    }
    // Il va jusqu'à l'endroit touché, même si le doigt se lève.
    if (d.sorte !== 'leve' && this.eclat <= 0) this.but = { x: Math.max(NAGE.x0, Math.min(NAGE.x1, d.sol.x)), z: Math.max(NAGE.z0, Math.min(NAGE.z1, d.sol.z)) }
  }
  image(dt: number) {
    const { m } = this
    if (this.but) {
      const [dx, dz] = [this.but.x - this.x, this.but.z - this.z]
      const d = Math.hypot(dx, dz)
      if (d < 0.18) this.but = null
      else {
        const f = 6.5 * Math.min(1, d / 0.7)
        this.vx += (dx / d) * f * dt
        this.vz += (dz / d) * f * dt
      }
    }
    const frein = Math.exp(-dt * 2.3)
    this.vx *= frein
    this.vz *= frein
    this.x = Math.max(NAGE.x0, Math.min(NAGE.x1, this.x + this.vx * dt))
    this.z = Math.max(NAGE.z0, Math.min(NAGE.z1, this.z + this.vz * dt))
    const v = Math.hypot(this.vx, this.vz)
    // Arrêté, il se tourne vers nous.
    this.angle = vers(this.angle, v > 0.35 ? Math.atan2(this.vx, this.vz) : 0.3, dt * (v > 0.35 ? 5 : 2))
    if (this.eclat > 0) {
      this.eclat -= dt
      if (Math.floor(this.eclat / 0.12) !== Math.floor((this.eclat + dt) / 0.12)) m.eclabousser(this.x + Math.sin(this.angle) * 0.6, this.z + Math.cos(this.angle) * 0.6, 7, 1)
    } else m.joueur.faire(v > 0.5 ? 'nager' : 'flotter')
    if ((this.onde -= dt) < 0) {
      this.onde = v > 0.5 ? 0.35 : 1.1
      m.mer.rond(this.x, this.z, v > 0.5 ? 0.9 : 1.1, 1.3)
      if (v > 0.5) {
        m.eclabousser(this.x - this.vx * 0.2, this.z - this.vz * 0.2, 4, 0.5)
        jouerClapotis()
      }
    }
    const g = m.joueur.groupe
    const y = m.mer.houle(this.x, this.z)
    g.position.set(this.x, y - FOND, this.z)
    g.rotation.set(0, this.angle, 0)
    this.bouee.position.set(this.x, y + 0.07, this.z)
    this.bouee.rotation.set(Math.sin(m.temps * 2) * 0.04 - v * 0.04, this.angle, Math.sin(m.temps * 1.6) * 0.05, 'YXZ')
    const k = Math.min(1, dt * 3)
    this.vu.x += (this.x - this.vu.x) * k
    this.vu.z += (this.z - this.vu.z) * k

    for (const e of this.etoiles) {
      e.vue = Math.min(1, e.vue + dt * 2.5)
      const p = e.o.position
      p.y = m.mer.houle(p.x, p.z) + 0.03
      e.o.scale.setScalar(e.vue)
      e.o.rotation.y = Math.sin(m.temps * 1.4 + p.x) * 0.5 + 0.3
      if (e.vue < 1 || Math.hypot(p.x - this.x, p.z - this.z) > 0.85) continue
      this.pris++
      jouerSerie((this.pris - 1) % 10)
      m.eclabousser(p.x, p.z, 10, 0.9)
      m.feter(p, 6, 0.9)
      e.vue = 0
      // La suivante flotte un peu plus loin.
      let essais = 0
      do {
        p.x = Math.max(NAGE.x0 + 0.4, Math.min(NAGE.x1 - 0.4, this.x + (Math.random() - 0.5) * 9))
        p.z = NAGE.z0 + 1 + Math.random() * (NAGE.z1 - NAGE.z0 - 1.2)
      } while (++essais < 30 && (Math.hypot(p.x - this.x, p.z - this.z) < 2 || this.etoiles.some((q) => q !== e && Math.hypot(q.o.position.x - p.x, q.o.position.z - p.z) < 1.4)))
      if (this.pris >= 3) m.reussir('baignade')
      if (this.pris % 5 === 0) {
        jouerBravo()
        m.sauterDauphin(this.x - 1.2, this.z - 4.2)
      }
    }
  }
  indice(): Indice | null {
    if (this.pris > 1 || this.but) return null
    const o = [...this.etoiles].sort((a, b) => Math.hypot(a.o.position.x - this.x, a.o.position.z - this.z) - Math.hypot(b.o.position.x - this.x, b.o.position.z - this.z))[0].o.position
    return { de: [this.x, 0.5, this.z], vers: [o.x, 0.3, o.z] }
  }
  finir() {
    this.bouee.removeFromParent()
    this.etoiles.forEach((e) => e.o.removeFromParent())
    this.m.actif = null
    this.m.placer(17, 8.5)
  }
}

// ---------- Le plongeon ----------
const FIGURES: Record<string, string> = { bombe: 'enBoule', etoileSaut: 'enEtoile', vrille: 'droit', salto: 'enBoule' }
/** D'où il saute, et où il tombe. */
const [DEPART, CHUTE] = [PONTON.z0 + 0.35, -1.75]
const VOL = 1.25
/** Le milieu du corps, autour duquel il tourne. */
const MILIEU = 0.62

/** On choisit une figure, on touche, et plouf. En l'air, chaque toucher ajoute un tour. */
export class Plongeon implements Partie {
  readonly boutons: Bouton[] = [{ id: 'bombe', nom: 'La bombe', image: 'bombe' }, { id: 'etoileSaut', nom: "Le saut de l'étoile", image: 'etoileSaut' }, { id: 'vrille', nom: 'La vrille', image: 'vrille' }, { id: 'salto', nom: 'Le salto', image: 'salto' }]
  readonly degage = true
  private m: Plage
  private figure = 'bombe'
  private etape: 'pret' | 'vol' | 'dessous' | 'nage' | 'grimpe' = 'pret'
  private t = 0
  private tours = 1
  private tourne = 0
  private sauts = 0
  constructor(m: Plage) {
    this.m = m
    m.actif = 'bombe'
    m.joueur.groupe.rotation.order = 'YXZ'
    m.joueur.faire('sElancer')
  }
  cadre = (): Cadre => ({ x: PONTON.x - 0.2, y: 1.5, z: -0.35, haut: 5.6, large: 5.4, pente: 0.17, tour: 1.28 })
  compte = () => this.sauts
  choisir(id: string) {
    if (this.etape === 'vol') return
    this.figure = id
    this.m.actif = id
    if (this.etape === 'pret') this.sauter()
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    if (this.etape === 'pret') this.sauter()
    else if (this.etape === 'vol' && this.t < 0.75 && this.tours < 3) {
      this.tours++
      jouerSaut()
    }
  }
  private passer(e: Plongeon['etape'], geste = '') {
    this.etape = e
    this.t = 0
    this.m.joueur.faire(geste)
  }
  private sauter() {
    this.tours = 1
    this.tourne = 0
    this.passer('vol', FIGURES[this.figure])
    jouerSaut()
  }
  image(dt: number) {
    const { m } = this
    const g = m.joueur.groupe
    this.t += dt
    if (this.etape === 'pret') {
      m.glisser(PONTON.x, PONTON.haut, DEPART, PI * 0.8, dt, 6)
    } else if (this.etape === 'vol') {
      const k = Math.min(1, this.t / VOL)
      this.tourne += ((this.figure === 'bombe' || this.figure === 'etoileSaut' ? this.tours - 1 : this.tours) * k - this.tourne) * Math.min(1, dt * 9)
      const y = PONTON.haut + 4 * 1.15 * k * (1 - k) - k * k * 0.75
      const z = DEPART + (CHUTE - DEPART) * k
      const tour = this.tourne * PI * 2
      if (this.figure === 'vrille' || this.figure === 'etoileSaut') {
        g.position.set(PONTON.x, y, z)
        g.rotation.set(0, PI * 0.8 + tour, 0)
      } else {
        // Il tourne autour de son ventre, vers l'avant.
        g.position.set(PONTON.x, y + MILIEU - Math.cos(tour) * MILIEU, z + Math.sin(tour) * MILIEU)
        g.rotation.set(tour, PI, 0)
      }
      if (k === 1) {
        this.sauts++
        m.grosPlouf(PONTON.x, CHUTE, this.figure === 'bombe' ? 1.5 : 1.1)
        jouerSerie((this.sauts - 1) % 10)
        g.rotation.set(0, 1.1, 0)
        g.position.y = -2.1
        this.passer('dessous', 'flotter')
      }
    } else if (this.etape === 'dessous') {
      // Il disparaît un instant, puis sa tête ressort en riant.
      const k = Math.min(1, Math.max(0, this.t - 0.35) / 0.4)
      g.position.set(PONTON.x, -2.1 + (2.1 - FOND) * k + (k === 1 ? m.mer.houle(PONTON.x, CHUTE) : 0), CHUTE)
      g.rotation.set(0, 1.15, 0)
      if (this.t > 0.6 && this.t - dt <= 0.6) {
        jouerRire(1.45)
        m.eclabousser(PONTON.x, CHUTE, 10, 0.8)
        m.feter({ x: PONTON.x, z: CHUTE }, 4 + this.tours * 3, 1.3)
        if (this.sauts % 5 === 0) jouerBravo()
        m.reussir('plongeon')
      }
      if (this.t > 1.5) this.passer('nage', 'nager')
    } else if (this.etape === 'nage') {
      const [bx, bz] = [PONTON.x + PONTON.large / 2 + 0.55, 2]
      const [dx, dz] = [bx - g.position.x, bz - g.position.z]
      const d = Math.hypot(dx, dz)
      const v = Math.min(d, dt * 3.4)
      if (d > 0.02) {
        // D'abord sur le côté : il ne passe pas sous le ponton.
        const cote = Math.abs(dx) > 0.25 && g.position.z > 0
        const [ux, uz] = cote ? [Math.sign(dx), 0] : [dx / d, dz / d]
        g.position.x += ux * v
        g.position.z += uz * v
        g.rotation.y = vers(g.rotation.y, Math.atan2(ux, uz), dt * 8)
      }
      g.position.y = m.mer.houle(g.position.x, g.position.z) - FOND
      if (Math.floor(this.t / 0.3) !== Math.floor((this.t - dt) / 0.3)) m.eclabousser(g.position.x, g.position.z, 4, 0.5)
      if (d < 0.08) this.passer('grimpe', 'grimper')
    } else {
      // L'échelle, puis il se remet au bout du ponton.
      const k = Math.min(1, this.t / 0.7)
      const w = Math.max(0, Math.min(1, (this.t - 0.6) / 0.6))
      const x0 = PONTON.x + PONTON.large / 2 + 0.55
      g.position.set(x0 + (PONTON.x - x0) * w, -FOND + (PONTON.haut + FOND) * k, 2 + (DEPART - 2) * w)
      g.rotation.y = vers(g.rotation.y, w > 0 ? -PI * 0.8 : -PI / 2, dt * 10)
      if (w === 1) this.passer('pret', 'sElancer')
    }
  }
  indice(): Indice | null {
    return this.etape === 'pret' && (this.sauts < 2 || this.t > 5) ? { de: [PONTON.x, 1, -1.2] } : null
  }
  finir() {
    this.m.joueur.groupe.rotation.order = 'XYZ'
    this.m.actif = null
    this.m.joueur.groupe.rotation.set(0, PI, 0)
    this.m.placer(PONTON.x, 2.6)
  }
}
