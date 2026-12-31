import { Vector3 } from 'three'
import { Pantin } from '../appartement/famille/pantin'
import { Passant, vers, type Echange } from '../mondes/base/gens'
import type { MondeLibre } from '../mondes/base/monde'
import { jouerCri, jouerCroquettes, jouerRebond, jouerSursaut } from '../ui/bruitages'
import { Bete } from './bete'
import { EFFRAYANTS } from './effrayants'
import { changerAnimal, type Animal } from './etat'

/*
 * L'animal qui suit l'enfant dehors : il trotte derrière lui, s'assoit quand il s'arrête, et attend pendant les activités.
 * De temps en temps, quelqu'un qui passe le caresse ; un serpent ou un crocodile, lui, fait parfois peur, pour rire.
 */

/** Plus loin que cela, ou sans chemin, il rejoint l'enfant d'un coup. */
const LOIN = 8.5

export class Compagnon extends Passant {
  readonly bete: Bete
  private m: MondeLibre
  private sol: (x: number, z: number) => number
  private repos = 0
  private refaire = 0
  private but = { x: 0, z: 0 }
  private tenue = ''
  private prochain = 7 + Math.random() * 6
  private ami: { p: Passant; peur: boolean; t: number } | null = null
  /** On le renvoie à la maison. */
  private part = -1

  constructor(m: MondeLibre, a: Animal, sol: (x: number, z: number) => number) {
    const bete = new Bete(a.id, a.teinte, a.collier)
    super({ id: 'compagnon', nom: a.nom, corps: bete, terrain: m.terrain, hauteur: 1.6, recul: 0.85, ombre: [0.75, 0.75], vitesse: 3.4, echanges: () => this.jeux() }, m.scene)
    this.bete = bete
    this.m = m
    this.sol = sol
    this.place = 0.62
    this.poser()
  }

  private jeux(): Echange[] {
    const { id } = this.bete
    const cri = () => jouerCri(id)
    return [
      { id: 'caresser', image: 'caresse', nom: 'Le caresser', duree: 4, distance: 0.72, eux: 'ronronner', enfant: 'caresser', signe: 'coeur', son: cri, rythme: 2 },
      { id: 'jouer', image: 'balle', nom: 'Jouer avec lui', duree: 5, distance: 1.05, eux: 'attraper', enfant: 'lancer', objetsEnfant: ['balle'], signe: 'etoile', son: () => jouerRebond(), rythme: 1 },
      { id: 'friandise', image: 'friandise', nom: 'Lui donner une friandise', duree: 4, distance: 0.8, eux: 'manger', enfant: 'servir', signe: 'miette', son: () => jouerCroquettes(), rythme: 1.2 },
      { id: 'rester', image: 'rester', nom: "L'envoyer à la maison", duree: 0, distance: 1, eux: '', enfant: '', ouvrir: () => this.rentrer() },
    ]
  }
  /** Il rentre tout seul à la maison : quelques étoiles, et il y est. */
  private rentrer() {
    this.part = 0
    this.corps.faire('content')
    jouerCri(this.bete.id)
  }

  /** Juste derrière l'enfant, tout de suite. */
  poser() {
    const { x, z, angle } = this.m.marcheur
    const q = this.derriere(x, z, angle)
    this.marcheur.arreter()
    Object.assign(this.marcheur, { x: q.x, z: q.z, angle })
    this.corps.groupe.position.set(q.x, this.sol(q.x, q.z), q.z)
    this.corps.groupe.rotation.y = angle
  }
  private derriere(x: number, z: number, angle: number, d = 0.95) {
    for (const e of [0.55, -0.55, 0, 1.2, -1.2, 1.9, -1.9, 2.6]) {
      const a = angle + Math.PI + e
      const q = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }
      if (this.terrain.estLibre(q.x, q.z, 0.22) && this.terrain.toutDroit({ x, z }, q)) return q
    }
    return { x, z }
  }

  override image(dt: number, temps: number) {
    const { m, marcheur: moi } = this
    const j = m.joueur.groupe.position
    this.hausse = this.sol(moi.x, moi.z)
    const avec = m.rencontre?.p === this
    const libre = !m.partie || !!m.partie.marche
    if (this.part >= 0) this.partir(dt)
    else if (!avec && this.etat === 'poste') {
      const d = Math.hypot(moi.x - j.x, moi.z - j.z)
      if (libre && !this.ami) this.suivre(dt, d)
      else if (moi.elan < 0.1) this.sAsseoir(this.bete.id === 'perroquet' ? 'laver' : 'assise')
      if (libre && this.ami) this.rester(dt, d)
      else if (this.ami) this.finirAmi()
      if (libre && !this.ami && (this.prochain -= dt) <= 0) this.chercherAmi()
    }
    super.image(dt, temps, j)
    this.ombre.position.y = this.hausse + 0.03
  }

  private sAsseoir(geste: string) {
    if (geste === this.tenue) return
    this.tenue = geste
    this.corps.faire(geste)
  }
  private suivre(dt: number, d: number) {
    const { m, marcheur: moi } = this
    const { x, z, angle, elan } = m.marcheur
    const j = m.joueur.groupe.position
    // Sur le dos d'un poney ou ailleurs : c'est l'enfant qu'on voit qui compte.
    const [cx, cz] = m.partie ? [j.x, j.z] : [x, z]
    if (d > LOIN) {
      this.poser()
      this.etoiles(4)
      return
    }
    const bouge = elan > 0.15 || d > 1.75
    this.vitesse = Math.max(1.3, Math.min(1.35, 0.55 + d * 0.32)) * m.vitesse * (d < 1.15 ? 0.7 : 1)
    this.refaire -= dt
    if (bouge && this.refaire <= 0) {
      this.refaire = 0.25
      const q = this.derriere(cx, cz, angle)
      if (Math.hypot(q.x - this.but.x, q.z - this.but.z) > 0.3 || moi.arrive) {
        this.but = q
        if (Math.hypot(q.x - moi.x, q.z - moi.z) > 0.35) moi.aller(q, true)
        // Aucun chemin jusqu'à lui : il le rejoint d'un coup.
        if (moi.arrive && d > 3) this.poser()
      }
    }
    if (moi.elan > 0.12) {
      this.repos = 0
      this.sAsseoir('')
      return
    }
    // Arrêté : il regarde l'enfant, s'assoit, puis s'occupe tout seul.
    this.repos += dt
    if (this.repos > 0.4) moi.angle = vers(moi.angle, Math.atan2(cx - moi.x, cz - moi.z) * 0.6, dt * 3)
    const t = this.repos % 26
    this.sAsseoir(this.repos < 1 ? '' : t < 11 ? 'assise' : t < 16 ? 'laver' : t < 20 ? 'sentir' : 'jouer')
  }

  // ---------- Les passants ----------
  private chercherAmi() {
    this.prochain = 12 + Math.random() * 8
    const { m, marcheur: moi } = this
    if (m.rencontre) return
    const p = m.passants.filter((q) => q.corps instanceof Pantin && q.etat === 'poste' && !q.muet && !q.poste?.siege && q.corps.groupe.visible && Math.hypot(q.x - moi.x, q.z - moi.z) < 3.6).sort((a, b) => Math.hypot(a.x - moi.x, a.z - moi.z) - Math.hypot(b.x - moi.x, b.z - moi.z))[0]
    if (!p) return void (this.prochain = 3)
    const peur = EFFRAYANTS.includes(this.bete.id) && Math.random() < 0.65
    this.ami = { p, peur, t: 0 }
    p.marcheur.arreter()
    p.etat = 'face'
    if (peur) {
      p.corps.faire('peur')
      jouerSursaut(p.hauteur)
      const [dx, dz] = [p.x - moi.x, p.z - moi.z]
      const l = Math.hypot(dx, dz) || 1
      const loin = this.terrain.jusquAuMur(p.marcheur, { x: p.x + (dx / l) * 1.1, z: p.z + (dz / l) * 1.1 })
      p.marcheur.aller(loin, true)
      this.sAsseoir('assise')
    } else {
      // Il va se faire caresser.
      const [dx, dz] = [moi.x - p.x, moi.z - p.z]
      const l = Math.hypot(dx, dz) || 1
      const q = { x: p.x + (dx / l) * 0.8, z: p.z + (dz / l) * 0.8 }
      this.vitesse = 2.4
      if (l > 1 && this.terrain.estLibre(q.x, q.z, 0.2)) moi.aller(q, true)
      this.sAsseoir('')
    }
  }
  private rester(dt: number, d: number) {
    const a = this.ami!
    const { m, marcheur: moi } = this
    const { p } = a
    a.t += dt
    // L'enfant s'en va, ou veut lui parler : on n'attend pas.
    if (d > 5 || a.t > (a.peur ? 3.4 : 6) || m.rencontre?.p === p || p.etat !== 'face') return this.finirAmi()
    const angle = Math.atan2(moi.x - p.x, moi.z - p.z)
    if (a.peur) {
      if (p.marcheur.arrive) p.marcheur.angle = vers(p.marcheur.angle, angle, dt * 6)
      if (Math.random() < dt * 2.5) m.signes.lancer('goutte', new Vector3(p.x + 0.25, p.y + p.corps.hauteur, p.z + 0.1), 0.26)
      return
    }
    p.marcheur.angle = vers(p.marcheur.angle, angle, dt * 6)
    if (!moi.arrive) return
    moi.angle = vers(moi.angle, angle + Math.PI, dt * 6)
    if (this.tenue !== 'ronronner') {
      this.sAsseoir('ronronner')
      p.corps.faire('caresser')
      jouerCri(this.bete.id)
    }
    if (Math.random() < dt * 2.6) m.signes.lancer('coeur', new Vector3(this.x + (Math.random() - 0.5) * 0.3, this.y + this.corps.hauteur + 0.1, this.z + 0.1), 0.3)
  }
  private finirAmi() {
    const { p } = this.ami!
    this.ami = null
    this.tenue = '?'
    if (p.etat === 'face' && this.m.rencontre?.p !== p) p.reprendre()
  }

  // ---------- S'en aller ----------
  private partir(dt: number) {
    this.part += dt
    if (this.part < 1.1) return
    this.etoiles(7)
    changerAnimal(this.m.profil.id, { suit: false })
  }
  private etoiles(n: number) {
    for (let i = 0; i < n; i++) this.m.signes.lancer('etoile', new Vector3(this.x + (Math.random() - 0.5) * 0.7, this.y + 0.2 + Math.random() * 0.6, this.z + 0.1), 0.3)
  }
  override reprendre() {
    super.reprendre()
    this.tenue = '?'
    this.repos = 0
  }
  /** On le retire du monde. */
  oter() {
    if (this.ami) this.finirAmi()
    this.bete.liberer()
    this.ombre.removeFromParent()
  }
}
