/*
 * iOS reprend parfois la surface 3D : mémoire pleine, app restée en arrière-plan. On la refait, sans jamais priver
 * l'enfant de la 3D pour le reste de la journée à cause d'une panne passagère.
 */

/** Plus de pertes que cela en une minute : l'appareil n'y arrive vraiment pas. */
const TROP = 3
const PERIODE = 60_000
/** Quand l'app revient à l'écran, iOS a besoin d'un instant avant de rendre une surface. */
const PAUSE = 250

/** Prévient l'écran des jeux que la surface 3D du jeu ne reviendra pas. */
export const JEU_PERDU = 'jeu3d-perdu'

let marche = false
/** Une scène 3D est arrivée jusqu'à l'écran : cet appareil sait le faire. */
export const aMarche = () => void (marche = true)
/** La 3D a-t-elle déjà marché depuis l'ouverture de l'app ? Sinon, inutile de réessayer à chaque retour. */
export const dejaMarche = () => marche

/** Appelle `faire` quand l'app est restée visible `delai` ms. Renvoie de quoi annuler. */
export function quandVisible(faire: () => void, delai: number): () => void {
  let n = 0
  const voir = () => {
    clearTimeout(n)
    if (document.visibilityState === 'visible') n = window.setTimeout(finir, delai)
  }
  const annuler = () => {
    clearTimeout(n)
    document.removeEventListener('visibilitychange', voir)
  }
  const finir = () => {
    annuler()
    faire()
  }
  document.addEventListener('visibilitychange', voir)
  voir()
  return annuler
}

let pertes: number[] = []

/** Surveille une surface : `refaire` la fabrique de nouveau, `abandonner` si elle se perd sans arrêt. Renvoie de quoi arrêter. */
export function surveiller(toile: HTMLCanvasElement, refaire: () => void, abandonner: () => void): () => void {
  let annuler = () => {}
  const perdue = (e: Event) => {
    e.preventDefault()
    const t = performance.now()
    pertes = [...pertes.filter((p) => t - p < PERIODE), t]
    annuler()
    annuler = quandVisible(pertes.length > TROP ? abandonner : refaire, PAUSE)
  }
  toile.addEventListener('webglcontextlost', perdue)
  return () => {
    annuler()
    toile.removeEventListener('webglcontextlost', perdue)
  }
}
