import { useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { HISTOIRES } from './histoires'
import type { Histoire } from './histoires'
import { Lecteur } from './Lecteur'
import './histoires.css'

interface Props {
  profil: Profil
  onRetour: () => void
}

/** L'espace Histoires : l'étagère des histoires, puis le lecteur. */
export function Histoires({ onRetour }: Props) {
  const [histoire, setHistoire] = useState<Histoire | null>(null)

  if (histoire) {
    return <Lecteur histoire={histoire} onFermer={() => setHistoire(null)} />
  }
  return (
    <main className="ecran histoires">
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
      </header>
      <h1 className="histoires-titre">📖 Histoires</h1>
      <div className="etagere">
        {HISTOIRES.map((h) => (
          <button
            key={h.id}
            className="livre"
            onClick={() => {
              parler(h.titre)
              setHistoire(h)
            }}
          >
            <img src={h.images[h.couverture]} alt="" />
            <span>{h.titre}</span>
          </button>
        ))}
      </div>
    </main>
  )
}
