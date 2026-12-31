import { Mesh, type Scene } from 'three'
import { ombreContact } from '../../modules/jeux/scene3d/textures'
import { estLibre, Marcheur, pointAuHasard, type Point } from '../deplacement'
import type { Activite } from './activites'
import { estPetit, type Genre, type Jeu } from './jeux'
import { LIEUX, type Lieu, type LieuId } from './lieux'
import type { Personnage } from './pantin'

/*
 * Un membre de la famille : il marche jusqu'à un endroit, s'y installe, fait son activité, puis en change.
 * C'est famille.ts qui choisit pour lui ; ici, on ne fait que bouger.
 */

/** `route` : il marche ; `monte` et `descend` : il s'assoit ou se relève ; `fait` : il est à son activité ; `face` : il est avec l'enfant ; `mene` : une scène le déplace. */
export type Etat = 'route' | 'monte' | 'fait' | 'descend' | 'face' | 'mene'

const tourner = (de: number, vers: number, part: number) => de + Math.atan2(Math.sin(vers - de), Math.cos(vers - de)) * part

export class Habitant {
  readonly id: string
  readonly genre: Genre
  readonly corps: Personnage
  readonly activites: Activite[]
  readonly marcheur: Marcheur
  activite: Activite | null = null
  lieu: LieuId | null = null
  etat: Etat = 'fait'
  /** Secondes avant de changer d'activité. */
  reste = 0
  /** Un visiteur : ce que l'on peut faire avec lui. */
  jeux: Jeu[] | null = null
  /** L'animal de l'enfant : ce que l'on peut faire avec lui, et son cri. */
  proposer: (() => Jeu[]) | null = null
  crier: (() => void) | null = null
  /** Hauteur ajoutée par une scène. */
  hausse = 0
  /** Il court : tant de fois plus vite que d'habitude. */
  allure = 1
  /** Ce qu'il attend avant de repartir, quand il se promène. */
  private pause = 0
  private installe = 0
  private pas = 0
  private ecart: Point = { x: 0, z: 0 }
  private ombre: Mesh
  private vitesse: number
  private suite: (() => void) | null = null
  private enRoute = 0

  constructor(id: string, genre: Genre, corps: Personnage, activites: Activite[], scene: Scene) {
    this.id = id
    this.genre = genre
    this.corps = corps
    this.activites = activites
    this.marcheur = new Marcheur({ x: 4.4, z: 9 })
    this.vitesse = estPetit(this) ? 1.7 : genre === 'enfant' ? 1.9 : 1.6
    this.ombre = estPetit(this) ? ombreContact(0.5, 0.75, 0.42) : ombreContact(genre === 'enfant' ? 0.95 : 1.05, 0.9, 0.5)
    scene.add(corps.groupe, this.ombre)
  }

  private get place(): Lieu | null {
    return this.lieu ? LIEUX[this.lieu] : null
  }
  get x() {
    return this.corps.groupe.position.x
  }
  get z() {
    return this.corps.groupe.position.z
  }
  get y() {
    return this.corps.groupe.position.y
  }
  get dort() {
    return !!this.activite?.dort && this.etat === 'fait'
  }

  /** Une nouvelle activité. `direct` : il y est déjà (à l'ouverture de l'appartement). */
  commencer(a: Activite, lieu: LieuId | null, reste: number, direct = false) {
    const partir = () => {
      this.activite = a
      this.lieu = lieu
      this.reste = reste
      this.pause = 0
      this.enRoute = 0
      this.allure = 1
      this.hausse = 0
      this.corps.faire()
      this.corps.coucher(false)
      const p = this.place
      if (!p) {
        this.etat = 'fait'
        return
      }
      if (direct) {
        this.marcheur.x = p.ou[0]
        this.marcheur.z = p.ou[1]
        this.marcheur.angle = p.angle
        this.installe = p.pose ? 1 : 0
        this.sInstaller()
        return
      }
      this.etat = 'route'
      this.marcheur.arreter()
      this.marcheur.aller({ x: p.ou[0], z: p.ou[1] }, true)
    }
    if (direct) partir()
    else this.seLever(partir)
  }

  private sInstaller() {
    this.etat = 'fait'
    this.corps.coucher(!!this.place?.pose?.couche || (estPetit(this) && !!this.activite?.dort))
    this.corps.faire(this.activite!.geste, this.activite!.objets)
  }

  /** Descend de son siège, puis fait la suite. */
  seLever(suite: () => void) {
    this.corps.coucher(false)
    if (this.installe > 0 && this.place?.pose) {
      this.corps.faire()
      this.etat = 'descend'
      this.suite = suite
    } else suite()
  }

  /** Il s'arrête et se tourne vers l'enfant. */
  faireFace() {
    this.seLever(() => {
      this.marcheur.arreter()
      this.etat = 'face'
      this.corps.faire(estPetit(this) ? 'assise' : 'saluer')
    })
  }

  /** Il retourne à sa place (pour qu'on l'aide). */
  seRasseoir() {
    if (this.place) this.etat = this.place.pose ? 'monte' : 'fait'
    this.corps.faire(this.activite?.geste, this.activite?.objets)
  }

  /** Il reprend ce qu'il faisait. */
  reprendre() {
    if (!this.activite) return
    if (this.etat === 'descend') {
      this.suite = () => {
        this.etat = 'fait'
        this.reprendre()
      }
      return
    }
    if (this.place) {
      const [x, z] = this.place.ou
      if (Math.hypot(this.marcheur.x - x, this.marcheur.z - z) > 0.3) {
        this.corps.faire()
        this.etat = 'route'
        this.enRoute = 0
        this.marcheur.aller({ x, z }, true)
      } else this.seRasseoir()
    } else {
      this.corps.faire()
      this.etat = 'fait'
    }
    this.reste = Math.max(this.reste, 15)
  }

  /** Le repose par terre (après une promenade sur les épaules). */
  poser(p: Point) {
    this.marcheur.x = p.x
    this.marcheur.z = p.z
    this.installe = 0
    this.lieu = null
    this.etat = 'fait'
    this.corps.faire()
  }

  /** Le visiteur est reparti. */
  quitterLaScene() {
    this.corps.groupe.removeFromParent()
    this.ombre.removeFromParent()
  }

  regarderVers(p: Point, dt: number) {
    this.marcheur.angle = tourner(this.marcheur.angle, Math.atan2(p.x - this.x, p.z - this.z) * (this.etat === 'face' ? 0.6 : 1), Math.min(1, dt * 7))
  }

  /** `joueur` : l'enfant qui joue. `balle` : là où court Alma. `autres` : tous les habitants. */
  image(dt: number, temps: number, joueur: Point, balle: Point | null, autres: readonly Habitant[] = []) {
    const m = this.marcheur
    const [ax, az] = [m.x, m.z]
    this.reste -= dt
    const a = this.activite
    if (this.etat === 'route') {
      this.enRoute += dt
      m.avancer(dt, this.vitesse)
      const p = this.place!
      if (m.arrive) {
        // Trop loin de sa place : le passage était fermé, il s'installe tout de même (hors de vue, cela ne se remarque pas).
        if (Math.hypot(m.x - p.ou[0], m.z - p.ou[1]) > 0.6 && this.enRoute < 1) m.aller({ x: p.ou[0], z: p.ou[1] }, true)
        else if (p.pose) this.etat = 'monte'
        else this.sInstaller()
      }
    } else if (this.etat === 'monte') {
      this.installe = Math.min(1, this.installe + dt / 0.6)
      m.avancer(dt, 0)
      if (this.installe >= 1) this.sInstaller()
    } else if (this.etat === 'descend') {
      this.installe = Math.max(0, this.installe - dt / 0.5)
      m.avancer(dt, 0)
      if (this.installe <= 0) {
        const suite = this.suite
        this.suite = null
        suite?.()
      }
    } else if (this.etat === 'fait' && a?.bouge) this.seBalader(dt, joueur, balle)
    else {
      // Debout à sa place : il se tourne vers ce qu'il fait.
      if (this.etat === 'fait' && this.place && !this.place.pose) m.angle = tourner(m.angle, this.place.angle, Math.min(1, dt * 7))
      m.avancer(dt, this.vitesse * this.allure)
    }

    this.pas += Math.hypot(m.x - ax, m.z - az) * (estPetit(this) ? 9 : this.genre === 'enfant' ? 4.6 : 3.7)
    const g = this.corps.groupe
    const p = this.place?.pose
    if (this.etat !== 'mene') {
      const k = p ? this.installe * this.installe * (3 - 2 * this.installe) : 0
      this.sEcarter(dt, joueur, k, autres)
      g.position.set(m.x + this.ecart.x, this.hausse, m.z + this.ecart.z)
      g.rotation.y = m.angle
      if (p && k > 0) {
        const y = p.couche ? p.y : p.y - this.corps.assise * (this.lieu === 'piscine' ? 0 : 1)
        // Un petit saut pour monter ; Alma bondit plus haut.
        const saut = Math.sin(this.installe * Math.PI) * (estPetit(this) ? 0.35 : 0.12)
        g.position.set(m.x + (p.x - m.x) * k, y * k + saut, m.z + (p.z - m.z) * k)
        g.rotation.y = tourner(m.angle, p.angle, k)
      }
    }
    this.ombre.visible = this.installe < 0.5 && this.etat !== 'mene'
    this.ombre.position.set(g.position.x, 0.048, g.position.z)
    this.corps.animer(dt, temps, this.pas, m.elan)
  }

  /** Debout par terre : il prend de la place. */
  private get debout() {
    return !estPetit(this) && this.installe === 0 && this.etat !== 'mene'
  }

  /** L'enfant passe toujours : celui qui est debout sur son chemin se pousse un peu. Deux adultes debout ne se superposent pas non plus. */
  private sEcarter(dt: number, joueur: Point, assis: number, autres: readonly Habitant[]) {
    const m = this.marcheur
    const [dx, dz] = [m.x - joueur.x, m.z - joueur.z]
    const d = Math.hypot(dx, dz) || 1
    const force = this.etat === 'face' || assis > 0 ? 0 : Math.max(0, 0.62 - d)
    let [x, z] = [(dx / d) * force, (dz / d) * force]
    if (this.debout && this.etat !== 'face')
      for (const o of autres) {
        if (o === this || !o.debout) continue
        const [ox, oz] = [m.x - o.marcheur.x, m.z - o.marcheur.z]
        const l = Math.hypot(ox, oz)
        // Chacun fait la moitié du chemin ; tout, si l'autre parle avec l'enfant.
        const pousse = Math.max(0, 0.85 - l) * (o.etat === 'face' ? 1 : 0.5)
        if (!pousse) continue
        // Exactement au même endroit : l'un va à gauche, l'autre à droite.
        x += (l > 0.05 ? ox / l : this.id < o.id ? -1 : 1) * pousse
        z += (l > 0.05 ? oz / l : 0) * pousse
      }
    if ((x || z) && !estLibre(m.x + x, m.z + z, 0.2)) [x, z] = [0, 0]
    const k = Math.min(1, dt * 8)
    this.ecart.x += (x - this.ecart.x) * k
    this.ecart.z += (z - this.ecart.z) * k
  }

  private seBalader(dt: number, joueur: Point, balle: Point | null) {
    const m = this.marcheur
    const a = this.activite!
    const vite = a.bouge === 'balle' ? 2 : a.bouge === 'suivre' && this.genre === 'animal' ? 1.7 : 1
    m.avancer(dt, this.vitesse * vite)
    this.pause -= dt
    if (a.bouge === 'promenade') {
      if (!m.arrive) return
      if (this.pause > -100 && this.pause <= 0) {
        this.corps.faire(a.geste, a.objets)
        m.aller(pointAuHasard(m, 4), true)
        this.pause = -200
      } else if (this.pause <= -200) {
        this.pause = 1 + Math.random() * 3
        if (estPetit(this)) this.corps.faire(Math.random() < 0.5 ? 'assise' : '')
      }
      return
    }
    const but = a.bouge === 'suivre' ? joueur : (balle ?? joueur)
    const d = Math.hypot(but.x - m.x, but.z - m.z)
    const pres = a.bouge === 'suivre' ? 1 : 0.35
    if (d > pres + 0.25) {
      if (this.pause <= 0) {
        this.pause = 0.35
        this.corps.faire()
        m.aller(but, true)
      }
    } else {
      if (!m.arrive) m.arreter()
      this.corps.faire(a.geste)
      this.regarderVers(but, dt)
    }
  }
}
