import type { ReactNode } from 'react'
import './confirmer.css'

interface Props {
  /** Ce qui va partir à la poubelle (une image du dessin, par exemple). */
  apercu?: ReactNode
  question?: string
  onOui: () => void
  onNon: () => void
}

/**
 * Demande à l'enfant de confirmer avant de jeter, sans avoir besoin de lire :
 * le dessin, une flèche vers la poubelle, puis deux gros boutons
 * vert « 🗑️ Oui » et rouge « ✋ Non ».
 */
export function ConfirmerPoubelle({ apercu, question = 'Tout jeter à la poubelle ?', onOui, onNon }: Props) {
  return (
    <div className="confirmer-fond" role="dialog" aria-modal="true" aria-label={question}>
      <div className="confirmer-carte">
        <div className="confirmer-scene" aria-hidden>
          {apercu && <div className="confirmer-apercu">{apercu}</div>}
          <span className="confirmer-fleche">➜</span>
          <span className="confirmer-poubelle">🗑️</span>
        </div>
        <p className="confirmer-question">{question}</p>
        <div className="confirmer-boutons">
          <button className="confirmer-oui" onClick={onOui} aria-label="Oui, jeter">
            <span aria-hidden>🗑️</span> Oui
          </button>
          <button className="confirmer-non" onClick={onNon} aria-label="Non, garder">
            <span aria-hidden>✋</span> Non
          </button>
        </div>
      </div>
    </div>
  )
}
