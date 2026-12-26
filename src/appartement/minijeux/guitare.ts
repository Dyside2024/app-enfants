import { Vector3 } from 'three'
import { jouerApplaudir, jouerCorde } from '../../ui/bruitages'
import { dire } from '../famille/paroles'
import type { Partie, Table, Vue } from './partie'

/* Papa joue un petit air de 2 à 5 notes, une couleur par note, et l'enfant le refait. Une erreur ? Papa le rejoue, c'est tout. */

const COULEURS = ['#e8483f', '#ffb52e', '#2fb380', '#3a8ee6', '#8e6cef']
const NOTES = [262, 330, 392, 440, 523]
const PLUS_LONG = 5

export class Guitare implements Partie {
  surPlace = true
  private t: Table
  private vue: Vue
  private air: number[] = []
  private place = 0
  private etape: 'ecoute' | 'joue' | 'bravo' = 'ecoute'
  private temps = -1.2
  private lumiere = 0
  private ratees = 0
  private attente = 0

  constructor(t: Table) {
    this.t = t
    const nombre = t.niveau === 'cp' ? 5 : 4
    this.vue = { jeu: 'guitare', boutons: COULEURS.slice(0, nombre).map((couleur) => ({ couleur })), allume: null, aide: null, aMoi: false, fait: 0, total: PLUS_LONG - 1 }
    this.allonger()
    this.allonger()
    this.montrer({})
  }

  private montrer(v: Partial<Vue>) {
    this.t.montrer((this.vue = { ...this.vue, ...v }))
  }

  /** Une note de plus, jamais la même deux fois de suite. */
  private allonger() {
    const n = this.vue.boutons.length
    let i = Math.floor(Math.random() * n)
    if (i === this.air.at(-1)) i = (i + 1) % n
    this.air.push(i)
  }

  private sonner(i: number, duree: number) {
    jouerCorde(NOTES[i])
    this.lumiere = duree
    this.montrer({ allume: i, aide: null })
    const { h, joueur, signes } = this.t
    const qui = this.etape === 'ecoute' ? h : joueur
    signes.lancer('note', new Vector3(qui.x, this.etape === 'ecoute' ? 1.75 : 1.4, qui.z), 0.32)
  }

  private rejouer(dans: number) {
    this.etape = 'ecoute'
    this.place = 0
    this.temps = -dans
    this.montrer({ aMoi: false, aide: null })
  }

  toucherBouton(i: number) {
    if (this.etape !== 'joue') return
    this.attente = 0
    this.sonner(i, 0.3)
    this.t.pantin.faire('danser')
    if (i !== this.air[this.place]) {
      this.ratees++
      return this.rejouer(1)
    }
    this.place++
    if (this.place < this.air.length) return
    // Tout l'air est juste !
    this.ratees = 0
    this.montrer({ fait: this.vue.fait + 1 })
    for (let k = 0; k < 5; k++) this.t.signes.lancer('etoile', new Vector3(this.t.joueur.x, 1.3 + Math.random() * 0.4, this.t.joueur.z), 0.34)
    if (this.air.length < PLUS_LONG) {
      this.allonger()
      return this.rejouer(1.5)
    }
    this.etape = 'bravo'
    this.temps = 0
    this.montrer({ aMoi: false })
    jouerApplaudir()
    this.t.h.corps.faire('danser')
    this.t.pantin.faire('danser')
  }

  image(dt: number) {
    this.temps += dt
    if (this.lumiere > 0 && (this.lumiere -= dt) <= 0) this.montrer({ allume: null })
    if (this.etape === 'bravo') {
      if (this.temps > 1.3 && this.temps - dt <= 1.3) dire(this.t.h, 'bravo')
      return this.temps < 4.5
    }
    if (this.etape === 'ecoute') {
      if (this.temps < 0) return true
      // Une note toutes les 0,7 seconde, puis c'est à l'enfant.
      if (this.place < this.air.length) {
        if (this.temps >= this.place * 0.7) this.sonner(this.air[this.place++], 0.45)
      } else if (this.temps > this.air.length * 0.7) {
        this.etape = 'joue'
        this.place = 0
        this.attente = 0
        this.t.pantin.faire('ecouter')
        this.montrer({ aMoi: true })
      }
      return true
    }
    this.attente += dt
    // Après deux essais, la bonne couleur bouge doucement.
    if ((this.ratees > 1 || this.attente > 5) && this.lumiere <= 0 && this.vue.aide !== this.air[this.place]) this.montrer({ aide: this.air[this.place] })
    return this.attente < 60
  }
}
