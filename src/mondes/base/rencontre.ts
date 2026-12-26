import { Vector3 } from 'three'
import { vers, type Echange, type Passant } from './gens'
import type { MondeLibre } from './monde'
import { jouerPop } from '../../ui/bruitages'

/** L'enfant est avec quelqu'un : il s'approche, choisit une grosse image, puis ils font quelque chose tous les deux. */
export class Rencontre {
  readonly p: Passant
  echanges: Echange[] | null = null
  private monde: MondeLibre
  private etape: 'approche' | 'menu' | 'jeu' = 'approche'
  private t = 0
  private jeu: Echange | null = null
  private place: { x: number; z: number }
  private dernier = -9

  constructor(monde: MondeLibre, p: Passant) {
    this.monde = monde
    this.p = p
    p.faireFace()
    this.place = this.autour(1)
    monde.marcheur.aller(this.place, true)
  }

  private autour(d: number) {
    const { p, monde: m } = this
    const cote = m.marcheur.x < p.x ? -1 : 1
    const seul = (q: { x: number; z: number }) => m.passants.every((o) => o === p || Math.hypot(o.x - q.x, o.z - q.z) > 0.65)
    for (const ecart of [0, 0.35, 0.7, 1.1, 1.5, 2.2, 2.8])
      for (const c of [cote, -cote]) {
        const a = c * (Math.PI / 2 - ecart)
        const q = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }
        if (m.terrain.estLibre(q.x, q.z, 0.2) && seul(q)) return q
      }
    return { x: m.marcheur.x, z: m.marcheur.z }
  }

  choisir(e: Echange) {
    if (this.etape !== 'menu') return
    this.echanges = null
    if (e.ouvrir) {
      this.monde.quitterRencontre()
      e.ouvrir()
      return
    }
    this.etape = 'jeu'
    this.jeu = e
    this.t = 0
    this.dernier = -9
    this.place = this.autour(e.distance)
    this.p.corps.faire(e.eux, e.objetsEux)
    this.monde.joueur.faire(e.enfant, e.objetsEnfant)
  }

  /** Faux quand c'est fini. */
  image(dt: number): boolean {
    const { p, monde: m } = this
    const j = m.marcheur
    this.t += dt
    const angle = Math.atan2(p.x - j.x, p.z - j.z)
    const face = (a: number) => vers(0, a, 0.62)
    if (this.etape === 'approche') {
      p.marcheur.angle = vers(p.marcheur.angle, face(angle + Math.PI), dt * 7)
      if (j.arrive || this.t > 8) {
        this.etape = 'menu'
        this.t = 0
        this.echanges = p.echanges()
        jouerPop()
        if (!this.echanges.length) return false
      }
      return true
    }
    j.angle = vers(j.angle, face(angle), dt * 8)
    if (!this.jeu?.porte) p.marcheur.angle = vers(p.marcheur.angle, face(angle + Math.PI), dt * 7)
    if (this.etape === 'menu') {
      if (this.t > 1.6) p.corps.faire()
      return this.t < 25
    }
    const e = this.jeu!
    const k = Math.min(1, dt * 7)
    j.x += (this.place.x - j.x) * k
    j.z += (this.place.z - j.z) * k
    if (e.porte) {
      p.marcheur.angle += dt * 0.9
      m.hausse = e.porte * Math.min(1, this.t * 2, Math.max(0, e.duree - this.t) * 2.5)
      j.x = p.x + Math.sin(p.marcheur.angle) * 0.22
      j.z = p.z + Math.cos(p.marcheur.angle) * 0.22
      j.angle = p.marcheur.angle + Math.sin(this.t * 1.2) * 0.3
    }
    if (e.son && this.t - this.dernier > (e.rythme ?? 99)) {
      this.dernier = this.t
      e.son(p.hauteur)
    }
    if (e.signe && Math.random() < dt * 3) m.signes.lancer(e.signe, new Vector3((p.x + j.x) / 2, p.corps.hauteur + 0.05 + m.hausse * 0.5, (p.z + j.z) / 2 + 0.1))
    if (this.t < e.duree) return true
    if (e.porte) {
      m.hausse = 0
      const q = this.autour(0.7)
      j.x = q.x
      j.z = q.z
    }
    return false
  }

  finir() {
    this.echanges = null
    this.monde.hausse = 0
    this.monde.joueur.faire()
    this.p.reprendre()
  }
}
