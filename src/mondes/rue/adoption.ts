import { Vector3 } from 'three'
import { Bete, presser } from '../../animaux/bete'
import { ouvrirEcran, type Choix } from '../../animaux/ecrans'
import { adopter, animauxDe } from '../../animaux/etat'
import { jouerBravo, jouerCri, jouerRire } from '../../ui/bruitages'
import type { Cadre, Partie } from '../base/types'
import { milieu } from './plan'
import type { Rue } from './rue'

/** Le carnet est plein : l'enfant choisit son animal. L'écran (animaux/Adoption.tsx) prend une moitié, l'animal se montre dans l'autre. */
export class Adopter implements Partie {
  private m: Rue
  private choix: Choix | null = null
  private bete: Bete | null = null
  private cle = ''
  private t = 0
  /** Il est adopté : la fête, puis ils repartent ensemble. */
  private fete = -1
  private x = milieu('animalerie') + 0.75
  private z = 3.5

  constructor(m: Rue) {
    this.m = m
    m.sansCompagnon = true
    m.joueur.faire('')
    ouvrirEcran({ sorte: 'adoption', deja: animauxDe(m.profil.id), montrer: (c) => (this.choix = c), adopter: (c, nom) => this.adopter(c, nom) })
  }

  cadre(): Cadre {
    const { aspect } = this.m.camera
    const fini = this.fete >= 0
    const x = this.x - 0.42
    // La moitié libre de l'écran : en haut quand il est debout, à gauche quand il est couché.
    if (aspect < 1) return { x, y: fini ? 0.8 : -0.35, z: this.z, haut: fini ? 3.6 : 4.4, large: 2.1, pente: 0.42 }
    const haut = 3.1
    return { x: fini ? x : x + haut * aspect * 0.25, y: 0.75, z: this.z, haut, pente: 0.42 }
  }

  image(dt: number) {
    const { m } = this
    this.t += dt
    m.glisser(this.x - 1, 0, this.z + 0.1, 0.45, dt)
    const c = this.choix
    const attend = c && this.cle !== `${c.id} ${c.teinte}`
    const pret = attend && presser(c.id, c.teinte, 14)
    if (attend) {
      if (Math.random() < dt * 5) m.signes.lancer('etoile', new Vector3(this.x, 0.2 + Math.random() * 0.4, this.z), 0.26)
    }
    if (pret) {
      this.cle = `${c.id} ${c.teinte}`
      this.bete?.liberer()
      this.bete = new Bete(c.id, c.teinte, c.collier)
      this.bete.groupe.position.set(this.x, 0, this.z)
      this.bete.groupe.rotation.y = -0.15
      m.scene.add(this.bete.groupe)
      this.bete.faire('content')
      this.t = 0
    }
    if (this.bete && c) {
      this.bete.porter(c.collier)
      if (this.fete < 0 && this.t > 1.2) this.bete.faire(this.t % 9 < 5 ? 'assise' : '')
      this.bete.animer(dt, m.temps, 0, 0)
    }
    if (this.fete < 0) return
    this.fete += dt
    if (Math.random() < dt * 5) m.coeur(this.x - 0.3, 0.9, this.z + 0.3)
    if (this.fete > 3.6) m.arreterPartie()
  }

  private adopter(c: Choix, nom: string) {
    if (this.fete >= 0) return
    const { m } = this
    adopter(m.profil.id, { ...c, nom })
    ouvrirEcran(null)
    this.fete = 0
    this.bete?.faire('content')
    m.joueur.faire('danser')
    m.gens.get('animaliere')?.corps.faire('encourager')
    m.feter({ x: this.x - 0.4, z: this.z }, 16, 1)
    jouerBravo()
    jouerCri(c.id)
    setTimeout(() => jouerRire(1.45), 700)
  }

  vivants() {
    return this.bete ? [this.bete.groupe] : []
  }

  finir() {
    ouvrirEcran(null)
    this.bete?.liberer()
    this.m.sansCompagnon = false
    this.m.gens.get('animaliere')?.corps.faire('choisir')
  }
}
