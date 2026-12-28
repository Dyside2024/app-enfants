/*
 * Des boutons qui répondent toujours sous un doigt d'enfant.
 *
 * iOS n'envoie pas de « clic » quand le doigt glisse un tout petit peu, ni quand un autre doigt (ou la paume) est
 * déjà posé sur l'écran. Le bouton s'enfonçait alors sans rien faire. Ici, quand le doigt se lève sur un bouton (ou tout
 * près) et qu'aucun clic n'arrive, on l'envoie nous-mêmes. Le vrai clic, s'il arrive après, est ignoré.
 * Un défilement ne compte jamais ; mais dans une liste, un doigt qui a glissé d'un cheveu voulait toucher (`annule`).
 * Un bouton remplacé sous le doigt par le même (une bulle redessinée) répond aussi. Les boutons retour ont leur propre règle (boutonRetour.ts).
 * `data-touche` : la même aide pour ce qui n'est pas un bouton. `data-glisse` : on y tourne les pages du doigt.
 */

const SELECTEUR = 'button, [role=button], [data-touche]'
const RETOUR = '.bouton-retour, [data-retour]'
/** Le doigt peut se lever un peu à côté (px), après avoir un peu glissé (px). */
const MARGE = 20
const GLISSE = { bouton: 48, page: 30, liste: 22 }
/** Le temps laissé au vrai clic, puis celui où il ne compte plus (ms). */
const [ATTENTE, IGNORE] = [80, 700]

interface Appui {
  bouton: HTMLElement
  x: number
  y: number
}
const appuis = new Map<number, Appui>()
/** Le toucher a déjà servi dans la scène en 3D (ms) : le clic que l'appareil prête ensuite au bouton d'à côté ne compte pas. */
let servi = -Infinity
export const toucherServi = () => void (servi = performance.now())
/** L'appui repris par le défilement d'une liste, tant que le doigt n'est pas levé. */
let annule: Appui | null = null
let envoye: { x: number; y: number; t: number } | null = null

function boutonSous(cible: EventTarget | null): HTMLElement | null {
  const el = cible instanceof Element ? cible.closest(SELECTEUR) : null
  return el instanceof HTMLElement && !el.matches(RETOUR) ? el : null
}

/** Le bouton, ou celui qui l'a remplacé au même endroit entre-temps. */
function vivant(bouton: HTMLElement, x: number, y: number): HTMLElement | null {
  if (bouton.isConnected) return bouton
  const autre = boutonSous(document.elementFromPoint(x, y))
  return autre && autre.className === bouton.className && autre.getAttribute('aria-label') === bouton.getAttribute('aria-label') ? autre : null
}

function envoyer(depart: HTMLElement, x: number, y: number): void {
  const bouton = vivant(depart, x, y)
  if (!bouton || (bouton as HTMLButtonElement).disabled) return
  envoye = { x, y, t: performance.now() }
  bouton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y }))
}

export function activerToucherSur(): void {
  const attendus = new Set<HTMLElement>()
  /** Les doigts posés en ce moment. */
  const poses = new Set<number>()
  const oublier = (e: PointerEvent) => {
    appuis.delete(e.pointerId)
    poses.delete(e.pointerId)
  }
  window.addEventListener(
    'pointerdown',
    (e) => {
      envoye = null
      annule = null
      servi = -Infinity
      poses.add(e.pointerId)
      const bouton = boutonSous(e.target)
      if (bouton && e.pointerType !== 'mouse') appuis.set(e.pointerId, { bouton, x: e.clientX, y: e.clientY })
    },
    { capture: true, passive: true },
  )
  window.addEventListener(
    'pointerup',
    (e) => {
      const a = appuis.get(e.pointerId)
      oublier(e)
      if (!a) return
      const { bouton } = a
      const [x, y] = [e.clientX, e.clientY]
      const ecart = Math.hypot(x - a.x, y - a.y)
      if (ecart > (bouton.closest('[data-glisse]') ? GLISSE.page : GLISSE.bouton)) return
      const r = bouton.getBoundingClientRect()
      // Une bulle flotte ou grossit sous le doigt : là où il s'est posé compte aussi.
      const dedans = (px: number, py: number) => px > r.left - MARGE && px < r.right + MARGE && py > r.top - MARGE && py < r.bottom + MARGE
      // Un doigt qui n'a pas bougé compte toujours : c'est la bulle qui est partie, pendant que l'enfant marche.
      if (r.width && ecart > MARGE && !dedans(x, y) && !dedans(a.x, a.y)) return
      attendus.add(bouton)
      // Il a glissé, ou une main est posée ailleurs : le clic ne viendra pas, inutile de l'attendre.
      const seul = e.isPrimary && !poses.size && ecart < 8
      setTimeout(() => {
        if (attendus.delete(bouton)) envoyer(bouton, x, y)
      }, seul ? ATTENTE : 0)
    },
    { capture: true },
  )
  window.addEventListener(
    'pointercancel',
    (e) => {
      annule = appuis.get(e.pointerId) ?? null
      oublier(e)
    },
    { capture: true },
  )
  // La liste a commencé à défiler, mais le doigt se lève presque là où il s'était posé.
  window.addEventListener(
    'touchend',
    (e) => {
      const a = annule
      annule = null
      const t = e.changedTouches[0]
      if (a && !e.touches.length && Math.hypot(t.clientX - a.x, t.clientY - a.y) < GLISSE.liste) envoyer(a.bouton, a.x, a.y)
    },
    { capture: true, passive: true },
  )
  window.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted) return
      if (e.detail && performance.now() - servi < IGNORE) {
        e.stopPropagation()
        e.preventDefault()
        return
      }
      if (envoye && performance.now() - envoye.t < IGNORE && Math.hypot(e.clientX - envoye.x, e.clientY - envoye.y) < 40) {
        envoye = null
        e.stopPropagation()
        e.preventDefault()
        return
      }
      const bouton = boutonSous(e.target)
      if (bouton) attendus.delete(bouton)
    },
    { capture: true },
  )
}
