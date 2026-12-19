import { useState } from 'react'
import type { Dessin as FicheDessin, Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { Atelier } from './Atelier'
import { COLORIAGES, trouverColoriage, type Coloriage } from './coloriages'
import { Galerie } from './Galerie'
import './dessin.css'

interface Props {
  profil: Profil
  onRetour: () => void
}

type Ecran =
  | { nom: 'choix' }
  | { nom: 'galerie' }
  | { nom: 'atelier'; coloriage?: Coloriage; dessin?: FicheDessin; cle: number }

/** Espace Dessin : choisir une page blanche ou un coloriage, ou ouvrir sa galerie. */
export function Dessin({ profil, onRetour }: Props) {
  const [ecran, setEcran] = useState<Ecran>({ nom: 'choix' })

  if (ecran.nom === 'atelier') {
    return (
      <Atelier
        key={ecran.cle}
        profil={profil}
        coloriage={ecran.coloriage}
        dessin={ecran.dessin}
        onFini={() => setEcran({ nom: 'galerie' })}
      />
    )
  }
  if (ecran.nom === 'galerie') {
    return (
      <Galerie
        profil={profil}
        onRetour={() => setEcran({ nom: 'choix' })}
        onContinuer={(d) =>
          setEcran({ nom: 'atelier', dessin: d, coloriage: trouverColoriage(d.coloriage), cle: Date.now() })
        }
      />
    )
  }

  return (
    <main className="ecran choix-dessin" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" aria-label="Retour" onClick={onRetour}>⬅️</button>
        <button
          className="titre-parle petit"
          onClick={() => parler('Choisis une page blanche ou un coloriage. Ta galerie est en haut à droite.')}
        >
          🔊
        </button>
        <button
          className="bouton-retour"
          aria-label="Ma galerie"
          onClick={() => {
            parler('Ma galerie')
            setEcran({ nom: 'galerie' })
          }}
        >
          🖼️
        </button>
      </header>
      <div className="grille-coloriages">
        <button
          className="case-coloriage page-blanche"
          aria-label="Page blanche"
          onClick={() => {
            parler('Une page blanche, à toi de dessiner !')
            setEcran({ nom: 'atelier', cle: Date.now() })
          }}
        >
          <span aria-hidden>🖍️</span>
        </button>
        {COLORIAGES.map((c) => (
          <button
            key={c.id}
            className="case-coloriage"
            aria-label={c.nom}
            onClick={() => {
              parler(c.nom)
              setEcran({ nom: 'atelier', coloriage: c, cle: Date.now() })
            }}
          >
            <img src={c.url} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </main>
  )
}
