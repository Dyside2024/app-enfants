import { useEffect, useRef, useState } from 'react'
import { imageEnfant } from '../../personnage/scenes'
import { tenueDe } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { jouerNote } from '../../ui/bruitages'
import { Fermer } from '../minijeux/MiniJeu'
import { COULEURS_XYLO } from './formes'

/* Les deux objets que l'on regarde de tout près : le miroir et le xylophone. */

export function Miroir({ profil, onFermer }: { profil: Profil; onFermer: () => void }) {
  return (
    <div className="ap-panneau" onClick={onFermer}>
      <div className="ap-miroir"><img src={imageEnfant(profil, tenueDe(profil), 'tout')} alt={profil.prenom} /></div>
      <Fermer onFermer={onFermer} />
    </div>
  )
}

const NOTES = [523, 587, 659, 698, 784, 880]
const NOMS = ['do', 'ré', 'mi', 'fa', 'sol', 'la']

export function Xylophone({ onFermer }: { onFermer: () => void }) {
  const [frappe, setFrappe] = useState<{ i: number; n: number } | null>(null)
  const derniere = useRef(-1)
  useEffect(() => {
    if (!frappe) return
    const t = setTimeout(() => setFrappe(null), 220)
    return () => clearTimeout(t)
  }, [frappe])
  const jouer = (i: number) => {
    derniere.current = i
    jouerNote(NOTES[i])
    setFrappe((f) => ({ i, n: (f?.n ?? 0) + 1 }))
  }
  // Le doigt peut aussi glisser d'une lame à l'autre.
  const glisser = (e: React.PointerEvent) => {
    if (!e.buttons) return
    const lame = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-lame]')
    const i = lame ? Number(lame.dataset.lame) : -1
    if (i >= 0 && i !== derniere.current) jouer(i)
    derniere.current = i
  }
  return (
    <div className="ap-panneau">
      <div className="ap-xylo" onPointerMove={glisser}>
        {COULEURS_XYLO.map((c, i) => (
          <button
            key={c}
            data-lame={i}
            data-muet
            className={frappe?.i === i ? 'frappe' : ''}
            style={{ '--couleur': c, height: `${100 - i * 9}%` } as React.CSSProperties}
            aria-label={NOMS[i]}
            onPointerDown={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
              jouer(i)
            }}
          />
        ))}
      </div>
      <Fermer onFermer={onFermer} />
    </div>
  )
}
