import type { MondeLibre } from './monde'
import type { Cadre, Doigt, Indice, Partie } from './types'

/*
 * Les activités qui se font pas à pas : on tape, on frotte, et l'objet avance. La main animée montre toujours la suite.
 * Une activité = une liste d'étapes ; `Etapes` s'occupe du doigt, du temps et de la fête à la fin.
 */

export type Trois = [x: number, y: number, z: number]
export type Place = [x: number, y: number, z: number, angle: number]
export interface Etape {
  /** Où toucher, et à quelle distance cela compte encore. */
  ou: Trois
  rayon?: number
  sorte: 'tape' | 'frotte'
  /** Le nombre de touchers, ou la longueur à frotter. */
  combien: number
  /** Vers où la main animée glisse. */
  vers?: Trois
  geste?: string
  objets?: readonly string[]
  place?: Place
  debut?: () => void
  /** L'avancée, de 0 à 1, à chaque image. */
  pendant?: (k: number, dt: number) => void
  coup?: (n: number) => void
  fin?: () => void
  /** Le temps avant l'étape suivante. */
  pause?: number
}

/** Le monde qui accueille l'activité : il fête la réussite. */
type Hote = MondeLibre & { reussir(id: string, x: number, z: number): void }

export class Etapes implements Partie {
  private m: Hote
  private id: string
  private etapes: Etape[]
  private place: Place
  private n = 0
  private fait = 0
  private k = 0
  private pause = 0
  private repos = 0
  private reste = 0
  private avant: { x: number; y: number } | null = null
  private depuis = 0
  private ranger: () => void
  private vue: Cadre
  constructor(m: Hote, id: string, vue: Cadre, place: Place, etapes: Etape[], ranger: () => void = () => {}) {
    this.m = m
    this.id = id
    this.vue = vue
    this.place = place
    this.etapes = etapes
    this.ranger = ranger
    this.commencer()
  }
  cadre = () => this.vue
  private get e(): Etape | undefined {
    return this.etapes[this.n]
  }
  private commencer() {
    const { e } = this
    if (!e) return
    this.fait = this.k = 0
    this.repos = 0
    this.avant = null
    if (e.place) this.place = e.place
    this.m.joueur.faire(e.geste, e.objets)
    e.debut?.()
  }
  toucher(d: Doigt) {
    const { e, m } = this
    if (!e || this.pause > 0) return
    if (d.sorte === 'leve') {
      this.avant = null
      return
    }
    const dedans = m.pres(d.ecran, ...e.ou, e.rayon ?? 0.6)
    const pas = this.avant ? Math.hypot(d.ecran.x - this.avant.x, d.ecran.y - this.avant.y) : 0
    this.avant = { x: d.ecran.x, y: d.ecran.y }
    if (!dedans) return
    if (e.sorte === 'tape') {
      if (d.sorte !== 'pose') return
      this.fait++
      e.coup?.(this.fait)
    } else {
      const n = Math.floor(this.fait / 0.22)
      // Un simple toucher avance un peu aussi : un petit doigt n'arrive pas toujours à glisser.
      this.fait += d.sorte === 'pose' ? e.combien * 0.09 : Math.min(0.25, pas)
      if (d.sorte === 'pose' || Math.floor(this.fait / 0.22) !== n) e.coup?.(Math.floor(this.fait / 0.22))
    }
    this.repos = 0
    this.depuis++
  }
  image(dt: number) {
    const { m, e } = this
    m.glisser(...this.place, dt)
    this.repos += dt
    if (!e) {
      if ((this.reste -= dt) <= 0) m.arreterPartie()
      return
    }
    const but = Math.min(1, this.fait / e.combien)
    this.k += (but - this.k) * Math.min(1, dt * 12)
    e.pendant?.(this.k, dt)
    if (this.pause > 0) {
      if ((this.pause -= dt) > 0) return
      this.n++
      if (this.e) this.commencer()
      else {
        this.reste = 2.6
        const { x, z } = m.joueur.groupe.position
        m.reussir(this.id, x, z)
      }
    } else if (but >= 1) {
      e.pendant?.(1, dt)
      e.fin?.()
      this.pause = e.pause ?? 0.6
    }
  }
  indice(): Indice | null {
    const { e } = this
    return e && this.pause <= 0 && this.repos > (this.depuis ? 1.4 : 0.3) ? { de: e.ou, vers: e.vers } : null
  }
  finir() {
    this.ranger()
    const [x, , z] = this.place
    this.m.placer(x, z)
  }
}
