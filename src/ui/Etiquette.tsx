import type { Ref } from 'react'
import './etiquette.css'

/** Le nom de quelqu'un, au-dessus de sa tête pendant une rencontre. Un plus pour l'œil : rien n'en dépend, Liam ne lit pas. */
export function Etiquette({ ref, nom }: { ref: Ref<HTMLDivElement>; nom: string }) {
  return (
    <div ref={ref} className="etiquette" aria-hidden>
      <span key={nom}>{nom}</span>
    </div>
  )
}

const poser = (el: HTMLElement, x: number, y: number) => {
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
}
const entre = (min: number, v: number, max: number) => Math.max(min, Math.min(max, v))

/**
 * Place le nom juste au-dessus de la tête, et les images à toucher au-dessus du nom (ou sous les pieds, sans la place).
 * `tete` : le haut de sa tête ; `y` : le haut des deux têtes ; `bas` : ses pieds. L'écran fait `l` × `h`.
 */
export function poserRencontre(etiquette: HTMLElement | null, choix: HTMLElement | null, p: { x: number; y: number; tete: number; bas: number }, l: number, h: number) {
  const nom = etiquette?.offsetHeight ?? 0
  const haut = Math.max(78, p.tete - nom - 4)
  if (etiquette) {
    const demi = etiquette.offsetWidth / 2
    poser(etiquette, entre(demi + 8, p.x, l - demi - 8) - demi, haut)
  }
  if (!choix) return
  const { offsetWidth: cl, offsetHeight: ch } = choix
  const y = Math.min(p.y, nom ? haut : p.y) - ch - 12
  poser(choix, entre(cl / 2 + 8, p.x, l - cl / 2 - 8) - cl / 2, y > 84 ? y : Math.min(h - ch - 14, p.bas + 14))
}
