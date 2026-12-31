/*
 * La bande blanche en paysage (iPhone, app installée).
 *
 * Défaut d'iOS 27 (bugs.webkit.org 336512 et 313800) : ouverte ou reprise téléphone couché, l'app reçoit une page plus
 * courte que l'écran. La place de la barre d'état reste vide, et iOS la peint avec la couleur de fond de <html>. Rien ne
 * peut être dessiné dedans. On donne donc à <html> la couleur du haut de l'écran en cours : la bande s'y fond.
 */

/** Plus petit que cela (px), ce n'est pas une barre d'état. */
const MINI = 12
const CLAIR = /^(transparent|rgba\(.*, 0\))$/

/** Il manque une bande : téléphone couché, app installée, page moins haute que l'écran. */
function bande(): boolean {
  const installee = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  // Sur un iPad, la barre d'état est toujours là : rien d'anormal.
  const cote = Math.min(screen.width, screen.height)
  return installee && cote < 600 && innerWidth > innerHeight && cote - innerHeight > MINI
}

/** La couleur de fond de ce qui est affiché tout en haut. */
function couleurDuHaut(): string {
  for (let el = document.elementFromPoint(innerWidth / 2, 4); el && el !== document.documentElement; el = el.parentElement) {
    const { backgroundColor, backgroundImage } = getComputedStyle(el)
    // Un dégradé : sa première couleur, celle du haut.
    const degrade = backgroundImage.includes('gradient') && /rgba?\([^)]*\)/.exec(backgroundImage)?.[0]
    if (degrade && !CLAIR.test(degrade)) return degrade
    if (!CLAIR.test(backgroundColor)) return backgroundColor
  }
  return ''
}

export function suivreBande(): void {
  let avant = ''
  const voir = () => {
    if (document.visibilityState !== 'visible') return
    const c = bande() ? couleurDuHaut() : ''
    if (c !== avant) document.documentElement.style.backgroundColor = avant = c
  }
  // L'écran change sans prévenir (un jeu s'ouvre, la nuit tombe) : un coup d'œil par seconde ne coûte rien.
  setInterval(voir, 1000)
  addEventListener('resize', voir)
  voir()
}
