import { useEffect, useState } from 'react'
import type { Dessin as FicheDessin, Profil } from '../../stockage/db'
import { listerDessins } from '../../stockage/dessins'
import { personnage } from '../../app/dessinsAccueil'
import { Atelier } from './Atelier'
import { COLORIAGES, trouverColoriage, type Coloriage } from './coloriages'
import { Galerie } from './Galerie'
import { Vignette } from './Vignette'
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

  // Les derniers dessins, montrés sur le bouton de la galerie.
  const [derniers, setDerniers] = useState<FicheDessin[]>([])
  useEffect(() => {
    if (ecran.nom !== 'choix') return
    let actif = true
    void listerDessins(profil.id).then((d) => actif && setDerniers(d.slice(0, 3)))
    return () => {
      actif = false
    }
  }, [profil.id, ecran.nom])

  const pageBlanche = () => setEcran({ nom: 'atelier', cle: Date.now() })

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
        onDessiner={pageBlanche}
        onContinuer={(d) =>
          setEcran({ nom: 'atelier', dessin: d, coloriage: trouverColoriage(d.coloriage), cle: Date.now() })
        }
      />
    )
  }

  return (
    <main className="ecran choix-dessin" style={{ '--couleur': '#f0803c' } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" aria-label="Retour" onClick={onRetour}>⬅️</button>
        <h1 className="pancarte"><span aria-hidden>🎨</span> Dessin</h1>
      </header>
      <div className="dessin-entree">
        <img className="dessin-moi" src={personnage(profil, 'dessin')} alt="" draggable={false} />
        <button className="dessin-porte" onClick={pageBlanche}>
          <span className="dessin-porte-image feuille-blanche" aria-hidden>🖍️</span>
          <span className="dessin-porte-nom">Page blanche</span>
        </button>
        <button className="dessin-porte galerie-porte" onClick={() => setEcran({ nom: 'galerie' })}>
          <span className="dessin-porte-image" aria-hidden>
            {derniers.length === 0 ? '🖼️' : derniers.map((d) => <span key={d.id} className="mini-cadre"><Vignette dessin={d} /></span>)}
          </span>
          <span className="dessin-porte-nom">Ma galerie</span>
        </button>
      </div>
      <h2 className="pancarte petite">Coloriages</h2>
      <div className="grille-coloriages">
        {COLORIAGES.map((c) => (
          <button
            key={c.id}
            className="case-coloriage"
            aria-label={c.nom}
            onClick={() => setEcran({ nom: 'atelier', coloriage: c, cle: Date.now() })}
          >
            <img src={c.url} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </main>
  )
}
