import type { Profil } from '../stockage/db'
import { ESPACES, type Espace } from '../modules/espaces'
import { parler } from '../ui/parler'

interface Props {
  profil: Profil
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
  onChoisirAvatar: () => void
}

/** Menu de l'enfant : 4 grandes tuiles, utilisables sans savoir lire. */
export function Menu({ profil, onOuvrir, onChangerProfil, onChoisirAvatar }: Props) {
  return (
    <main className="ecran menu" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre">
        <button
          className="bouton-retour"
          onClick={() => {
            parler('Qui joue ?')
            onChangerProfil()
          }}
          aria-label="Changer de joueur"
        >
          ⬅️ <span aria-hidden>👫</span>
        </button>
        <button
          className="bouton-profil"
          onClick={() => {
            parler('Choisis ton animal')
            onChoisirAvatar()
          }}
          aria-label="Changer mon animal"
        >
          <span aria-hidden>{profil.avatar}</span> {profil.prenom} <span className="crayon" aria-hidden>✏️</span>
        </button>
      </header>
      <div className="tuiles">
        {ESPACES.map((e) => (
          <button
            key={e.id}
            className="tuile"
            style={{ '--couleur': e.couleur } as React.CSSProperties}
            onClick={() => {
              parler(e.nom)
              onOuvrir(e)
            }}
          >
            <span className="tuile-icone" aria-hidden>{e.icone}</span>
            <span className="tuile-nom">{e.nom}</span>
          </button>
        ))}
      </div>
    </main>
  )
}
