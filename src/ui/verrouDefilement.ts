/*
 * Verrouille l'écran de haut en bas (iPad / iPhone).
 *
 * La page elle-même ne défile jamais. Un glissement du doigt n'est laissé
 * passer que s'il part d'une zone qui a vraiment du contenu caché à faire
 * défiler (liste trop longue, espace parent…). Partout ailleurs, l'écran
 * reste immobile : pas de défilement, pas d'effet « élastique ».
 */

function peutDefiler(el: Element): boolean {
  const style = getComputedStyle(el)
  const vertical =
    /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 4
  const horizontal =
    /(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 4
  return vertical || horizontal
}

function zoneDefilante(depart: EventTarget | null): boolean {
  let el = depart instanceof Element ? depart : null
  while (el && el !== document.documentElement) {
    if (peutDefiler(el)) return true
    el = el.parentElement
  }
  return false
}

export function verrouillerDefilement(): void {
  document.addEventListener(
    'touchmove',
    (e) => {
      // Les champs de saisie gardent leur comportement normal.
      const cible = e.target
      if (cible instanceof Element && cible.closest('input, textarea, select')) return
      // Deux doigts (zoom) : toujours bloqué.
      if (e.touches.length > 1 || !zoneDefilante(cible)) e.preventDefault()
    },
    { passive: false },
  )
}
