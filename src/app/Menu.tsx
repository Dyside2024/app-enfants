import type { Profil } from '../stockage/db'
import { ESPACES, type Espace } from '../modules/espaces'
import { useEffect, useState } from 'react'
import { soldeEtoiles, verrouillageActif } from '../stockage/etoiles'

interface Props {
  profil: Profil
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
  onChoisirAvatar: () => void
}

/** Menu de l'enfant : 4 grandes tuiles, utilisables sans savoir lire. */
export function Menu({ profil, onOuvrir, onChangerProfil, onChoisirAvatar }: Props) {
  const [etoiles, setEtoiles] = useState<number | null>(null)
  useEffect(() => {
    void soldeEtoiles(profil).then(setEtoiles)
  }, [profil])
  return (
    <main className="ecran menu" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre">
        <button
          className="bouton-retour"
          onClick={() => {
            onChangerProfil()
          }}
          aria-label="Changer de joueur"
        >
          ⬅️ <span aria-hidden>👫</span>
        </button>
        <button
          className="bouton-profil"
          onClick={() => {
            onChoisirAvatar()
          }}
          aria-label="Changer mon animal"
        >
          <span aria-hidden>{profil.avatar}</span> {profil.prenom} <span className="crayon" aria-hidden>✏️</span>
        </button>
        {verrouillageActif(profil) && etoiles !== null && (
          <span className="compteur-etoiles" aria-label={`${etoiles} étoiles`}>⭐ {etoiles}</span>
        )}
      </header>
      <div className="tuiles">
        {ESPACES.map((e) => (
          <button
            key={e.id}
            className="tuile"
            style={{ '--couleur': e.couleur } as React.CSSProperties}
            onClick={() => {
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
