import type { Espace } from '../modules/espaces'

interface Props {
  espace: Espace
  onRetour: () => void
}

/** Écran provisoire, remplacé par chaque module au fil des phases. */
export function EspaceBientot({ espace, onRetour }: Props) {
  return (
    <main className="ecran bientot" style={{ '--couleur': espace.couleur } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
      </header>
      <div className="bientot-contenu">
        <span className="tuile-icone" aria-hidden>{espace.icone}</span>
        <h1>{espace.nom}</h1>
        <p>Bientôt ici !</p>
      </div>
    </main>
  )
}
