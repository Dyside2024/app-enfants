import type { Profil } from '../stockage/db'
import { parler } from '../ui/parler'

interface Props {
  profils: Profil[]
  onChoisir: (profil: Profil) => void
  onParent: () => void
}

/** Écran d'accueil : chaque enfant touche son avatar. */
export function QuiJoue({ profils, onChoisir, onParent }: Props) {
  return (
    <main className="ecran quijoue">
      <button className="titre-parle" onClick={() => parler('Qui joue ?')}>
        Qui joue ? <span aria-hidden>🔊</span>
      </button>
      <div className="avatars">
        {profils.map((p) => (
          <button
            key={p.id}
            className="avatar"
            style={{ '--couleur': p.couleur } as React.CSSProperties}
            onClick={() => {
              parler(`Bonjour ${p.prenom} !`)
              onChoisir(p)
            }}
          >
            <span className="avatar-image" aria-hidden>{p.avatar}</span>
            <span className="avatar-nom">{p.prenom}</span>
          </button>
        ))}
      </div>
      <button className="bouton-parent" onClick={onParent} aria-label="Espace parent">
        <span aria-hidden>🔒</span> Parents
      </button>
    </main>
  )
}
