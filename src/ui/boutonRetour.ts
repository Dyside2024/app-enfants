/*
 * Boutons « retour » plus fiables sur iPad et iPhone.
 *
 * Sur iOS, un toucher qui bouge un tout petit peu (doigt d'enfant, appui appuyé)
 * ne déclenche parfois pas le « clic » du bouton : surtout que l'app bloque le
 * glissement de l'écran (verrouDefilement.ts). Le bouton retour semblait alors ne
 * rien faire, et il fallait toucher deux ou trois fois.
 *
 * Ici, pour chaque bouton retour (classe « bouton-retour », ou attribut « data-retour » pour
 * celui de l'atelier de dessin qui a une autre allure), le retour se fait dès
 * que le doigt se lève sur le bouton (ou tout près), même s'il a un peu glissé.
 * En CSS, « touch-action: none » sur ces boutons est indispensable : sinon, sur un écran qui
 * défile, un petit glissement lance le défilement et le retour est annulé.
 * Le clic normal qui peut suivre est ignoré, pour ne jamais reculer de deux écrans.
 */

const SELECTEUR = '.bouton-retour, [data-retour]'
const MARGE = 24 // px : le doigt peut se lever un peu à côté du bouton

/** Deux touchers plus rapprochés que cela (ms) sont un seul retour : un doigt d'enfant tape souvent deux fois. */
const DOUBLE = 350

let appui: { bouton: HTMLElement; id: number } | null = null
let declencheA = -Infinity
/** Un nouveau doigt s'est posé depuis le retour : son clic est un vrai, sur l'écran d'après. */
let nouveau = true

function boutonSous(cible: EventTarget | null): HTMLElement | null {
  const el = cible instanceof Element ? cible.closest(SELECTEUR) : null
  return el instanceof HTMLElement && !(el as HTMLButtonElement).disabled ? el : null
}

export function activerBoutonsRetour(): void {
  window.addEventListener(
    'pointerdown',
    (e) => {
      const bouton = boutonSous(e.target)
      // Une main posée ailleurs n'annule pas un doigt déjà sur le bouton.
      if (bouton && e.pointerType !== 'mouse') appui = { bouton, id: e.pointerId }
      nouveau = true
    },
    { capture: true, passive: true },
  )

  window.addEventListener(
    'pointerup',
    (e) => {
      const a = appui
      if (!a || a.id !== e.pointerId) return
      appui = null
      if (!a.bouton.isConnected) return
      const r = a.bouton.getBoundingClientRect()
      const dedans =
        e.clientX > r.left - MARGE && e.clientX < r.right + MARGE && e.clientY > r.top - MARGE && e.clientY < r.bottom + MARGE
      if (!dedans) return
      const avant = declencheA
      declencheA = performance.now()
      nouveau = false
      if (declencheA - avant > DOUBLE) a.bouton.click()
    },
    { capture: true },
  )

  window.addEventListener('pointercancel', (e) => void (appui?.id === e.pointerId && (appui = null)), { capture: true })

  // Le vrai clic qui arrive juste après (quand iOS l'envoie quand même), ou un clic « fantôme »
  // sur ce qui se trouve maintenant sous le doigt : ignoré.
  window.addEventListener(
    'click',
    (e) => {
      if (nouveau || !e.isTrusted || performance.now() - declencheA > 700) return
      e.stopPropagation()
      e.preventDefault()
    },
    { capture: true },
  )
}
