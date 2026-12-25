import { useEffect, useState } from 'react'
import { Tete } from '../personnage/Tete'
import type { Profil } from '../stockage/db'
import './changer-enfant.css'

interface Props {
  profils: Profil[]
  profil: Profil
  onChoisir: (p: Profil) => void
}

/**
 * Petit bouton rond toujours visible en haut à droite (sauf sur l'accueil et le menu) :
 * il montre le visage de l'enfant qui joue. Un toucher ouvre la liste des enfants,
 * un second toucher sur un autre enfant l'amène directement à son menu.
 */
export function ChangerEnfant({ profils, profil, onChoisir }: Props) {
  const [ouvert, setOuvert] = useState(false)

  // Décale le contenu à droite des barres du haut pour laisser la place au bouton.
  useEffect(() => {
    document.body.classList.add('avec-changer-enfant')
    return () => document.body.classList.remove('avec-changer-enfant')
  }, [])

  if (profils.length < 2) return null

  return (
    <>
      <button
        className="changer-enfant"
        style={{ '--couleur': profil.couleur } as React.CSSProperties}
        onClick={() => setOuvert(true)}
        aria-label="Changer d'enfant"
      >
        <Tete profil={profil} />
        <span className="changer-enfant-fleches" aria-hidden>🔄</span>
      </button>
      {ouvert && (
        <div className="changer-enfant-fond" onClick={() => setOuvert(false)}>
          <div className="changer-enfant-fenetre" onClick={(e) => e.stopPropagation()}>
            <div className="changer-enfant-liste">
              {profils.map((p) => (
                <button
                  key={p.id}
                  className={'changer-enfant-choix' + (p.id === profil.id ? ' actuel' : '')}
                  style={{ '--couleur': p.couleur } as React.CSSProperties}
                  onClick={() => {
                    setOuvert(false)
                    if (p.id !== profil.id) onChoisir(p)
                  }}
                >
                  <span className="changer-enfant-avatar"><Tete profil={p} /></span>
                  <span className="changer-enfant-prenom">{p.prenom}</span>
                </button>
              ))}
            </div>
            <button className="changer-enfant-fermer" onClick={() => setOuvert(false)} aria-label="Fermer">
              ✖️
            </button>
          </div>
        </div>
      )}
    </>
  )
}
