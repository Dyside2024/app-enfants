import { useState } from 'react'
import type { Dessin as FicheDessin, Profil } from '../../stockage/db'
import { estDebloque } from '../../stockage/etoiles'
import { Debloquer } from '../../ui/Debloquer'
import { parler } from '../../ui/parler'
import { Atelier } from './Atelier'
import { COLORIAGES, trouverColoriage, type Coloriage } from './coloriages'
import { Galerie } from './Galerie'
import type { Achat } from './outils'
import './dessin.css'

interface Props {
  profil: Profil
  onRetour: () => void
  /** Le profil change quand l'enfant débloque un outil avec ses étoiles. */
  onModifierProfil: (profil: Profil) => void
}

type Ecran =
  | { nom: 'choix' }
  | { nom: 'galerie' }
  | { nom: 'atelier'; coloriage?: Coloriage; dessin?: FicheDessin; cle: number }

/** Espace Dessin : choisir une page blanche ou un coloriage, ou ouvrir sa galerie. */
export function Dessin({ profil, onRetour, onModifierProfil }: Props) {
  const [ecran, setEcran] = useState<Ecran>({ nom: 'choix' })
  // Outil ou coloriage que l'enfant veut débloquer (fenêtre ouverte par-dessus l'écran).
  const [achat, setAchat] = useState<Achat | null>(null)
  const ouvert = (a: Achat) => a.prix === 0 || estDebloque(profil, `dessin:${a.id}`, a.prix)

  const fenetre = achat && (
    <Debloquer
      profil={profil}
      cle={`dessin:${achat.id}`}
      prix={achat.prix}
      icone={achat.icone}
      nom={achat.nom.charAt(0).toLowerCase() + achat.nom.slice(1)}
      onDebloque={(p: Profil) => {
        onModifierProfil(p)
        setAchat(null)
      }}
      onAnnuler={() => setAchat(null)}
    />
  )

  if (ecran.nom === 'atelier') {
    return (
      <>
        <Atelier
          key={ecran.cle}
          profil={profil}
          coloriage={ecran.coloriage}
          dessin={ecran.dessin}
          onFini={() => setEcran({ nom: 'galerie' })}
          estDebloque={ouvert}
          onDemanderDeblocage={setAchat}
        />
        {fenetre}
      </>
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
    <>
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
            setEcran({ nom: 'atelier', cle: Date.now() })
          }}
        >
          <span aria-hidden>🖍️</span>
        </button>
        {COLORIAGES.map((c) => {
          // Un coloriage payant est un « achat » comme les pinceaux, avec la clé dessin:coloriage-<id>.
          const a: Achat = { id: `coloriage-${c.id}`, nom: c.nom, icone: '🖍️', prix: c.prix }
          const libre = ouvert(a)
          return (
            <button
              key={c.id}
              className={'case-coloriage' + (libre ? '' : ' verrouille')}
              aria-label={libre ? c.nom : `${c.nom}, ${c.prix} étoiles`}
              onClick={() => (libre ? setEcran({ nom: 'atelier', coloriage: c, cle: Date.now() }) : setAchat(a))}
            >
              <img src={c.url} alt="" draggable={false} />
              {!libre && <span className="cadenas">🔒 {c.prix} ⭐</span>}
            </button>
          )
        })}
      </div>
    </main>
    {fenetre}
    </>
  )
}
