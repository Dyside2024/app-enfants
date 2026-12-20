/*
 * Évite l'effet « zoom » au lancement (iPad / iPhone).
 *
 * Quand l'app s'ouvre depuis l'écran d'accueil, iOS donne parfois une
 * mauvaise taille d'écran pendant quelques images, puis la corrige. Comme
 * les avatars sont dimensionnés d'après la taille de l'écran (vmin), ils
 * apparaissent trop grands puis rétrécissent d'un coup.
 *
 * On garde donc l'app invisible tant que la taille de l'écran bouge encore,
 * puis on la fait apparaître en douceur (classe « pret » sur <html>).
 */

const IMAGES_STABLES = 4 // taille identique pendant 4 images d'affilée
const DELAI_MAX = 600 // ms : on affiche quoi qu'il arrive après ce délai

function mesure(): string {
  const vv = window.visualViewport
  return [
    window.innerWidth,
    window.innerHeight,
    vv ? Math.round(vv.width) : 0,
    vv ? Math.round(vv.height) : 0,
    vv ? vv.scale.toFixed(2) : 1,
  ].join('x')
}

export function afficherQuandEcranStable(): void {
  const html = document.documentElement
  let derniere = mesure()
  let stables = 0
  let fini = false

  const afficher = () => {
    if (fini) return
    fini = true
    html.classList.add('pret')
  }

  const verifier = () => {
    if (fini) return
    const actuelle = mesure()
    if (actuelle === derniere) stables++
    else {
      derniere = actuelle
      stables = 0
    }
    if (stables >= IMAGES_STABLES) afficher()
    else requestAnimationFrame(verifier)
  }

  requestAnimationFrame(verifier)
  window.setTimeout(afficher, DELAI_MAX)
}
