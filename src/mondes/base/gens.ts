import type { Mesh, Scene } from 'three'
import { Marcheur, type Point, type Terrain } from '../../appartement/deplacement'
import type { Personnage } from '../../appartement/famille/pantin'
import type { Signe } from '../../appartement/famille/signes'
import { ombreContact } from '../../modules/jeux/scene3d/textures'
import type { ImageId } from '../images'

/*
 * Ceux que l'on croise dans les mondes. Un groupe (les inséparables marchent ensemble) va d'un poste à l'autre ;
 * quand l'enfant touche quelqu'un, il s'arrête et le regarde. C'est rencontre.ts qui s'occupe de la suite.
 */

export interface Poste {
  ou: [x: number, z: number]
  /** Vers où il regarde (0 = vers nous). */
  angle: number
  geste?: string
  objets?: readonly string[]
  signe?: Signe
  /** Assis : la place et la hauteur du siège. */
  siege?: { x: number; y: number; z: number }
}

/** Ce que l'enfant peut faire avec quelqu'un : une image, puis une petite scène. */
export interface Echange {
  id: string
  image: ImageId
  nom: string
  duree: number
  distance: number
  eux: string
  objetsEux?: readonly string[]
  enfant: string
  objetsEnfant?: readonly string[]
  signe?: Signe
  /** Reçoit la hauteur de voix de la personne. */
  son?: (hauteur: number) => void
  rythme?: number
  /** L'enfant est soulevé à cette hauteur. */
  porte?: number
  /** Au lieu d'une petite scène : autre chose (une activité). */
  ouvrir?: () => void
}

export const vers = (de: number, a: number, part: number) => de + Math.atan2(Math.sin(a - de), Math.cos(a - de)) * Math.min(1, part)

export class Passant {
  readonly id: string
  readonly nom: string
  readonly corps: Personnage
  readonly marcheur: Marcheur
  protected terrain: Terrain
  readonly echanges: () => Echange[]
  /** Sa voix : grave (0,6) ou aiguë (1,5). */
  readonly hauteur: number
  /** `mene` : une activité le déplace. */
  etat: 'route' | 'poste' | 'face' | 'mene' = 'poste'
  poste: Poste | null = null
  vitesse = 1.5
  hausse = 0
  /** On ne lui parle pas pour l'instant. */
  muet = false
  pas = 0
  /** Quand une activité le déplace : à quel point il marche (plus de 1 = au galop). */
  allure = 0
  private assis = 0
  /** À quelle distance l'enfant s'arrête pour lui parler. */
  readonly recul: number
  protected ombre: Mesh
  /** À quelle distance de l'enfant il se pousse. */
  protected place = 0.95
  private ecart: Point = { x: 0, z: 0 }

  constructor(o: { id: string; nom: string; corps: Personnage; terrain: Terrain; echanges?: () => Echange[]; hauteur?: number; ombre?: [number, number]; vitesse?: number; recul?: number }, scene: Scene) {
    this.id = o.id
    this.nom = o.nom
    this.corps = o.corps
    this.echanges = o.echanges ?? (() => [])
    this.hauteur = o.hauteur ?? 1
    this.vitesse = o.vitesse ?? 1.5
    this.recul = o.recul ?? 1.1
    this.terrain = o.terrain
    this.marcheur = new Marcheur({ x: 0, z: 0 }, 0, o.terrain)
    const [l, p] = o.ombre ?? [1, 0.9]
    this.ombre = ombreContact(l, p, 0.45)
    scene.add(o.corps.groupe, this.ombre)
  }

  get x() {
    return this.corps.groupe.position.x
  }
  get y() {
    return this.corps.groupe.position.y
  }
  get z() {
    return this.corps.groupe.position.z
  }

  /** Va à un poste. `direct` : il y est déjà. */
  aller(p: Poste, direct = false) {
    this.poste = p
    this.corps.faire()
    this.marcheur.arreter()
    if (direct) {
      ;[this.marcheur.x, this.marcheur.z] = p.ou
      this.marcheur.angle = p.angle
      this.assis = p.siege ? 1 : 0
      this.sInstaller()
    } else {
      this.etat = 'route'
      this.marcheur.aller({ x: p.ou[0], z: p.ou[1] }, true)
    }
  }

  private sInstaller() {
    this.etat = 'poste'
    this.corps.faire(this.poste?.geste, this.poste?.objets)
  }

  faireFace() {
    this.marcheur.arreter()
    this.etat = 'face'
    this.corps.faire('saluer')
  }
  reprendre() {
    this.hausse = 0
    if (this.poste) this.aller(this.poste)
    else {
      this.etat = 'poste'
      this.corps.faire()
    }
  }

  image(dt: number, temps: number, joueur: Point) {
    const m = this.marcheur
    const g = this.corps.groupe
    const [ax, az] = [m.x, m.z]
    if (this.etat !== 'mene') {
      if (this.etat === 'route') {
        if (this.assis < 0.05) m.avancer(dt, this.vitesse)
        if (m.arrive) this.sInstaller()
      } else {
        m.avancer(dt, this.vitesse)
        if (this.etat === 'poste' && this.poste) m.angle = vers(m.angle, this.poste.angle, dt * 7)
      }
      const s = this.poste?.siege
      const but = this.etat === 'poste' && s ? 1 : 0
      this.assis += Math.sign(but - this.assis) * Math.min(Math.abs(but - this.assis), dt / 0.5)
      const k = s ? this.assis * this.assis * (3 - 2 * this.assis) : 0
      // Celui qui est sur le chemin de l'enfant se pousse un peu.
      const [dx, dz] = [m.x - joueur.x, m.z - joueur.z]
      const d = Math.hypot(dx, dz) || 1
      const force = this.etat === 'face' || k > 0 ? 0 : Math.max(0, this.place - d)
      this.ecart.x += ((dx / d) * force - this.ecart.x) * Math.min(1, dt * 16)
      this.ecart.z += ((dz / d) * force - this.ecart.z) * Math.min(1, dt * 16)
      // On se pousse, mais jamais dans une voiture.
      const ici = { x: m.x + this.ecart.x, z: m.z + this.ecart.z }
      const { x, z } = this.terrain.mobiles.length ? this.terrain.ecarter(ici) : ici
      if (s) g.position.set(x + (s.x - x) * k, this.hausse + (s.y - this.corps.assise) * k, z + (s.z - z) * k)
      else g.position.set(x, this.hausse, z)
      g.rotation.y = m.angle
      this.pas += Math.hypot(m.x - ax, m.z - az) * 4
    }
    this.ombre.visible = g.visible
    this.ombre.position.set(g.position.x, 0.03, g.position.z)
    this.corps.animer(dt, temps, this.pas, this.etat === 'mene' ? this.allure : m.elan)
  }
}

/** Des gens qui se promènent ensemble : à chaque arrêt, chacun a son poste. */
export class Groupe {
  readonly membres: Passant[]
  private arrets: Poste[][]
  private reste: number
  /** L'arrêt où ils sont ; deux groupes ne prennent jamais le même. */
  ici: Poste[]

  constructor(membres: Passant[], arrets: Poste[][], pris: Set<Poste[]>) {
    this.membres = membres
    this.arrets = arrets
    this.ici = this.choisir(pris)
    pris.add(this.ici)
    membres.forEach((p, i) => p.aller(this.ici[i] ?? this.ici[0], true))
    this.reste = 15 + Math.random() * 40
  }

  private choisir(pris: Set<Poste[]>): Poste[] {
    const libres = this.arrets.filter((a) => !pris.has(a) && a.length >= this.membres.length)
    return libres[Math.floor(Math.random() * libres.length)] ?? this.ici ?? this.arrets[0]
  }

  image(dt: number, pris: Set<Poste[]>) {
    if (this.membres.some((p) => p.etat !== 'poste')) return
    this.reste -= dt
    if (this.reste > 0) return
    this.reste = 30 + Math.random() * 50
    const la = this.choisir(pris)
    if (la === this.ici) return
    pris.delete(this.ici)
    pris.add(la)
    this.ici = la
    this.membres.forEach((p, i) => p.aller(la[i]))
  }
}
