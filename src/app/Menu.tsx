import type { Profil } from '../stockage/db'
import { ESPACES, type Espace } from '../modules/espaces'
import { parler } from '../ui/parler'

interface Props {
  profil: Profil
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
}

/** Menu de l'enfant : 4 grandes tuiles, utilisables sans savoir lire. */
export function Menu({ profil, onOuvrir, onChangerProfil }: Props) {
  return (
    <main className="ecran menu">
      <header className="barre">
        <button className="bouton-profil" onClick={onChangerProfil} aria-label="Changer de joueur">
          <span aria-hidden>{profil.avatar}</span> {profil.prenom}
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
