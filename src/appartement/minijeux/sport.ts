import { Vector3 } from 'three'
import { jouerApplaudir, jouerRire, jouerSaut, jouerSerie } from '../../ui/bruitages'
import type { ImageId } from '../famille/images'
import { dire } from '../famille/paroles'
import type { Partie, Table, Vue } from './partie'

/* Maman fait un mouvement ; l'enfant touche l'image du même mouvement et le fait avec elle. */

const MOUVEMENTS: { geste: string; image: ImageId; couleur: string }[] = [
  { geste: 'brasHaut', image: 'brasHaut', couleur: '#e85d9e' },
  { geste: 'accroupi', image: 'accroupi', couleur: '#3a8ee6' },
  { geste: 'etoileSaut', image: 'etoileSaut', couleur: '#f0803c' },
  { geste: 'flamant', image: 'flamant', couleur: '#2fb380' },
]
const TOTAL = 5

export class Sport implements Partie {
  surPlace = true
  private t: Table
  private vue: Vue
  private suite: number[] = []
  private etape: 'montre' | 'ensemble' | 'bravo' = 'montre'
  private temps = 0
  private rate = 0

  constructor(t: Table) {
    this.t = t
    this.vue = { jeu: 'sport', boutons: MOUVEMENTS.map(({ couleur, image }) => ({ couleur, image })), allume: null, aide: null, aMoi: true, fait: 0, total: TOTAL }
    let avant = -1
    for (let i = 0; i < TOTAL; i++) {
      do avant = Math.floor(Math.random() * MOUVEMENTS.length)
      while (avant === this.suite.at(-1))
      this.suite.push(avant)
    }
    this.montrer({})
    this.suivant()
  }

  private montrer(v: Partial<Vue>) {
    this.t.montrer((this.vue = { ...this.vue, ...v }))
  }
  private get bon() {
    return this.suite[this.vue.fait]
  }

  private suivant() {
    this.etape = 'montre'
    this.temps = 0
    this.rate = 0
    this.t.pantin.faire('ecouter')
    this.t.h.corps.faire(MOUVEMENTS[this.bon].geste)
    this.montrer({ aMoi: true, allume: null, aide: null })
  }

  toucherBouton(i: number) {
    if (this.etape !== 'montre') return
    const { pantin, signes, joueur, h } = this.t
    pantin.faire(MOUVEMENTS[i].geste)
    if (i !== this.bon) {
      // Un autre mouvement : c'est drôle aussi, et la bonne image se montre.
      jouerRire(1.45)
      this.rate++
      this.temps = 0
      this.montrer({ aide: this.bon })
      return
    }
    this.etape = 'ensemble'
    this.temps = 0
    jouerSerie(this.vue.fait + 1)
    for (let k = 0; k < 4; k++) signes.lancer('etoile', new Vector3((joueur.x + h.x) / 2, 1.5, (joueur.z + h.z) / 2), 0.32)
    this.montrer({ allume: i, aide: null, aMoi: false })
  }

  image(dt: number) {
    const avant = this.temps
    this.temps += dt
    if (this.etape === 'ensemble') {
      if (Math.floor(avant / 0.65) !== Math.floor(this.temps / 0.65)) jouerSaut()
      if (this.temps < 2.6) return true
      this.montrer({ fait: this.vue.fait + 1 })
      if (this.vue.fait < TOTAL) this.suivant()
      else {
        this.etape = 'bravo'
        this.temps = 0
        this.montrer({ allume: null })
        this.t.pantin.faire('danser')
        this.t.h.corps.faire('danser')
        jouerApplaudir()
      }
      return true
    }
    if (this.etape === 'bravo') {
      if (this.temps > 1.3 && avant <= 1.3) dire(this.t.h, 'bravo')
      return this.temps < 4.5
    }
    if (this.temps > 5 && this.vue.aide === null) this.montrer({ aide: this.bon })
    return this.temps < 60
  }
}
