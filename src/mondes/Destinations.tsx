import type { MondeId } from './base/types'
import { Image } from './Image'
import './mondes.css'

const LIEUX: { id: MondeId; nom: string; couleur: string }[] = [
  { id: 'ecole', nom: "L'école", couleur: '#e8685a' },
  { id: 'parc', nom: 'Le parc', couleur: '#2fb380' },
  { id: 'poneys', nom: 'Les poneys', couleur: '#c98d52' },
  { id: 'rue', nom: 'La rue', couleur: '#e0a030' },
  { id: 'plage', nom: "La plage d'Antibes", couleur: '#2f9fd0' },
  { id: 'dieppe', nom: 'Dieppe', couleur: '#3f6f9f' },
  { id: 'ski', nom: 'Les vacances au ski', couleur: '#4f8fe0' },
]

/** On ouvre la porte d'entrée : de grandes images pour choisir où aller. */
export function Destinations({ onAller, onRetour }: { onAller: (id: MondeId) => void; onRetour: () => void }) {
  return (
    <div className="sortie" role="dialog" aria-label="Où va-t-on ?">
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour à la maison">⬅️</button>
      </header>
      <div className="so-lieux">
        {LIEUX.map((l) => (
          <button key={l.id} aria-label={l.nom} style={{ '--couleur': l.couleur } as React.CSSProperties} onClick={() => onAller(l.id)}>
            <Image id={l.id} />
          </button>
        ))}
      </div>
    </div>
  )
}
