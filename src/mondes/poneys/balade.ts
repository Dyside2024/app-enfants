import type { Mesh } from 'three'
import { jouerApplaudir, jouerBravo, jouerCloche, jouerHennir, jouerSabot, jouerSaut, jouerSerie } from '../../ui/bruitages'
import type { Passant } from '../base/gens'
import type { Bouton, Indice, Partie } from '../base/types'
import { DOS, type Poney } from '../personnages/poney'
import type { Centre } from './centre'
import { BARRES, CARRIERE } from './plan'

/* À poney ! L'enfant se promène avec le doigt, comme à pied. Le poney saute les barres tout seul et galope quand on va loin. */

export class Balade implements Partie {
  readonly marche = true
  readonly boutons: Bouton[] = [{ id: 'descendre', nom: 'Descendre du poney', image: 'descendre' }]
  protected m: Centre
  protected p: Passant
  private poney: Poney
  private route = 0
  private saut = 0
  private sabot = 0
  private angle: number

  constructor(m: Centre, p: Passant) {
    this.m = m
    this.p = p
    this.poney = p.corps as Poney
    p.etat = 'mene'
    p.muet = true
    this.poney.faire()
    this.poney.seller(true)
    m.joueur.faire('aCheval', ['bombe'])
    m.marcheur.sur(m.terrainPoney)
    const libre = m.placeLibre(p.x, p.z, m.terrainPoney)
    m.placer(libre.x, libre.z)
    this.angle = p.corps.groupe.rotation.y
    jouerHennir()
  }
  choisir() {
    this.m.arreterPartie()
  }
  image(dt: number) {
    const { m, p } = this
    const w = m.marcheur
    this.route = w.arrive ? 0 : this.route + dt
    // Au trot, puis au galop quand on va loin.
    const galop = Math.min(1, Math.max(0, this.route - 1.1) / 0.8)
    m.vitesse = 4.2 + galop * 2.4
    // Le poney tourne moins vite qu'un enfant.
    this.angle += Math.atan2(Math.sin(w.angle - this.angle), Math.cos(w.angle - this.angle)) * Math.min(1, dt * 6)
    if (this.saut === 0 && w.elan > 0.4)
      for (const b of BARRES) {
        const [dx, dz] = [b.x - w.x, b.z - w.z]
        const [avance, cote] = b.debout ? [dx, dz] : [dz, dx]
        const vers = b.debout ? Math.sin(w.angle) : Math.cos(w.angle)
        if (Math.abs(cote) < 1 && avance * vers > 0 && Math.abs(avance) < 1.25 && Math.abs(vers) > 0.45) {
          this.saut = 0.001
          jouerSaut()
        }
      }
    if (this.saut > 0) {
      this.saut += dt / 0.62
      if (this.saut >= 1) {
        this.saut = 0
        jouerSabot()
        jouerSerie(3)
        m.feter(w, 6, 1.4)
        m.reussir('balade')
      }
    }
    const y = this.saut > 0 ? 4 * this.saut * (1 - this.saut) * 0.95 : 0
    const g = p.corps.groupe
    p.marcheur.x = w.x
    p.marcheur.z = w.z
    p.marcheur.angle = this.angle
    g.position.set(w.x, y, w.z)
    g.rotation.set(this.saut > 0 ? -Math.cos(this.saut * Math.PI) * 0.32 : 0, this.angle, 0)
    p.allure = w.elan * (1 + galop)
    p.pas += dt * p.allure * (7.5 + galop * 2)
    const bond = w.elan * (1 - galop) * Math.abs(Math.sin(p.pas)) * 0.07 + galop * (0.5 + 0.5 * Math.sin(p.pas + 0.6)) * 0.13
    m.hausse = 0
    m.joueur.groupe.position.set(w.x, y + DOS - m.joueur.assise + bond, w.z)
    m.joueur.groupe.rotation.set(g.rotation.x, this.angle, 0)
    m.elan = 0
    this.sabot -= dt * p.allure
    if (this.sabot < 0 && w.elan > 0.3 && this.saut === 0) {
      this.sabot = 0.3
      jouerSabot(dansLaCarriere(w.x, w.z))
    }
  }
  indice(): Indice | null {
    return null
  }
  finir() {
    const { m, p } = this
    m.vitesse = 3.6
    m.marcheur.sur(m.terrain)
    const q = m.placeLibre(p.marcheur.x, p.marcheur.z, m.terrain, 0.95)
    m.placer(q.x, q.z)
    p.corps.groupe.rotation.set(0, this.angle, 0)
    p.allure = 0
    p.muet = false
    this.poney.seller(false)
    m.rentrer(p)
  }
}
const dansLaCarriere = (x: number, z: number) => x > CARRIERE.x0 && x < CARRIERE.x1 && z > CARRIERE.z0 && z < CARRIERE.z1

/** Le parcours du cours : [x, z, angle de l'arche]. Un petit slalom, puis les barres. */
const PARCOURS: [number, number, number][][] = [
  [[9.5, 18.2, Math.PI / 2], [12.6, 20.6, Math.PI / 2], [15.7, 18.2, Math.PI / 2], [20.6, 17.4, 0], [20.6, 22, 0], [15.2, 22.6, Math.PI / 2], [10, 22.6, Math.PI / 2], [4.4, 22, 0], [4.4, 17.2, 0], [9.2, 15.6, Math.PI / 2]],
  [[16, 15.6, Math.PI / 2], [20.8, 15.6, Math.PI / 2], [20.6, 22, 0], [16.8, 20.8, Math.PI / 2], [12.6, 20.2, Math.PI / 2], [8.4, 20.8, Math.PI / 2], [4.4, 22, 0], [4.4, 17.2, 0], [9.2, 15.6, Math.PI / 2], [12.6, 14, Math.PI / 2]],
]

/** Le cours avec Maylis : on traverse les arches de fleurs l'une après l'autre, et le poney gagne un flot. */
export class Cours extends Balade {
  private rang = 0
  private tour = 0
  private fete = 0
  private arche: Mesh
  constructor(m: Centre, p: Passant) {
    super(m, p)
    this.arche = m.arche
    this.arche.visible = true
    m.enseigner(true)
    m.placer(12.5, 13.6)
    jouerCloche()
    this.poser()
  }
  compte = () => this.rang
  private poser() {
    const [x, z, a] = PARCOURS[this.tour % PARCOURS.length][this.rang]
    this.arche.position.set(x, 0, z)
    this.arche.rotation.y = a
  }
  image(dt: number) {
    super.image(dt)
    const { m } = this
    if (this.fete > 0) {
      this.fete -= dt
      if (this.fete <= 0) {
        this.rang = 0
        this.tour++
        this.arche.visible = true
        this.poser()
      }
      return
    }
    const a = this.arche.position
    this.arche.scale.setScalar(1 + Math.sin(m.temps * 4) * 0.05)
    if (Math.hypot(a.x - m.marcheur.x, a.z - m.marcheur.z) > 1.15) return
    this.rang++
    jouerSerie(this.rang - 1)
    m.feter(a, 9, 1.7)
    if (this.rang < PARCOURS[this.tour % PARCOURS.length].length) return this.poser()
    // Le cours est fini : un flot pour le poney, et tout le monde applaudit.
    this.arche.visible = false
    this.fete = 6
    m.recompenser(this.p)
    jouerBravo()
    jouerApplaudir()
    m.feter(m.marcheur, 18, 2)
    m.reussir('cours')
  }
  indice(): Indice | null {
    const { x, z } = this.m.marcheur
    const a = this.arche.position
    return this.rang < 2 && this.tour === 0 && this.m.marcheur.arrive ? { de: [x, 0.6, z], vers: [a.x, 0.6, a.z] } : null
  }
  finir() {
    this.arche.visible = false
    this.m.enseigner(false)
    super.finir()
  }
}
