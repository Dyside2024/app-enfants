import { useState } from 'react'
import type { Profil } from '../stockage/db'
import { parler } from '../ui/parler'
import { AVATARS, COULEURS } from './avatars'

interface Props {
  profil: Profil
  onValider: (profil: Profil) => void
  onRetour: () => void
}

/** L'enfant choisit son animal et sa couleur, sans avoir besoin de lire. */
export function ChoixAvatar({ profil, onValider, onRetour }: Props) {
  const [avatar, setAvatar] = useState(profil.avatar)
  const [couleur, setCouleur] = useState(profil.couleur)

  return (
    <main className="ecran choix-avatar" style={{ '--couleur': couleur } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <button
          className="titre-parle petit"
          onClick={() => parler('Choisis ton animal et ta couleur, puis appuie sur le bouton vert.')}
        >
          <span aria-hidden>🔊</span>
        </button>
        <button
          className="bouton-valider"
          aria-label="Valider"
          onClick={() => {
            parler('Super !')
            onValider({ ...profil, avatar, couleur })
          }}
        >
          ✅
        </button>
      </header>

      <div className="choix-corps">
      <div className="apercu-avatar" aria-hidden>{avatar}</div>

      <div className="grille-animaux">
        {AVATARS.map((a) => (
          <button
            key={a.emoji}
            className={'case-animal' + (a.emoji === avatar ? ' choisi' : '')}
            aria-label={a.nom}
            onClick={() => {
              parler(a.nom)
              setAvatar(a.emoji)
            }}
          >
            {a.emoji}
          </button>
        ))}
      </div>

      <div className="rangee-couleurs">
        {COULEURS.map((c) => (
          <button
            key={c.valeur}
            className={'pastille' + (c.valeur === couleur ? ' choisi' : '')}
            style={{ background: c.valeur }}
            aria-label={c.nom}
            onClick={() => {
              parler(c.nom)
              setCouleur(c.valeur)
            }}
          />
        ))}
      </div>
      </div>
    </main>
  )
}
