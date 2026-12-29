/*
 * L'appareil peine-t-il vraiment ? Un iPad en mode économie d'énergie n'affiche que 30 images par seconde quoi qu'on fasse :
 * enlever de beaux effets n'y changerait rien. Avant de baisser quoi que ce soit, on fait donc un essai d'une seconde
 * avec une image très légère : si elle ne va pas plus vite, c'est l'appareil qui a choisi son rythme, et tout est remis.
 */

/** Le rythme choisi par l'appareil (millisecondes par image), ou 0. Oublié en quittant l'app. */
let plafond = 0
let jugeLe = 0
/** L'essai le plus léger change la finesse : cela se voit un peu, donc une seule fois, si enlever les effets n'a rien donné. */
let approfondi = false
const VALABLE = 600_000 // puis on revérifie : il n'est peut-être plus en économie d'énergie

const milieu = (t: number[]) => [...t].sort((a, b) => a - b)[t.length >> 1]
const LENT = 25 // millisecondes : moins de 40 images par seconde

export class Cadence {
  private temps: number[] = []
  private avant = 0
  private derniere = 0
  private essai: false | 'effets' | 'finesse' = false
  private repos = 0
  private actions: { essayer: (finesse: boolean) => void; retablir: () => void; baisser: () => void }

  /** `essayer` : l'image la plus légère, pour un instant ; `retablir` : tout revient ; `baisser` : on enlève vraiment quelque chose. */
  constructor(actions: { essayer: (finesse: boolean) => void; retablir: () => void; baisser: () => void }) {
    this.actions = actions
  }

  /** Un essai est en cours : l'image doit aller aussi vite que possible, et l'essai se finir. */
  get enEssai() {
    return !!this.essai
  }

  /** Cette image a été espacée exprès (rythme.ts) : son temps ne dit rien de l'appareil. */
  passer() {
    this.derniere = -Infinity
  }

  /** À appeler à chaque image affichée. */
  image() {
    const t = performance.now()
    const duree = t - this.derniere
    this.derniere = t
    if (duree > 250) return // l'app revient de l'arrière-plan, ou change de lieu
    if (this.repos > 0) return void this.repos--
    this.temps.push(duree)
    if (this.temps.length < (this.essai ? 30 : 60)) return
    const m = milieu(this.temps)
    this.temps = []
    if (this.essai) {
      if (this.essai === 'effets' && m > this.avant * 0.85 && !approfondi) {
        approfondi = true
        this.essai = 'finesse'
        this.repos = 15
        return this.actions.essayer(true)
      }
      this.essai = false
      this.repos = 20
      this.actions.retablir()
      if (m > this.avant * 0.85) [plafond, jugeLe] = [m, t]
      else this.actions.baisser()
      return
    }
    if (m < 20 || t - jugeLe > VALABLE) plafond = 0 // l'appareil est revenu à son rythme normal
    if (m <= Math.max(LENT, plafond * 1.25)) return
    this.avant = m
    this.repos = 15
    if (plafond) return this.actions.baisser() // son rythme est connu, et il est en dessous
    this.essai = 'effets'
    this.actions.essayer(false)
  }
}
