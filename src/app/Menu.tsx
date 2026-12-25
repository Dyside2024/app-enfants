import type { Profil } from '../stockage/db'
import { ESPACES, type Espace } from '../modules/espaces'
import { decor, decorHaut, personnage } from './dessinsAccueil'
import { Tete } from '../personnage/Tete'
import { Paysage } from './Paysage'
import { useMoment } from './moment'
import './accueil.css'

interface Props {
  profil: Profil
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
  onChoisirAvatar: () => void
}

/** Menu de l'enfant : 4 scènes où il se voit lire, jouer, travailler et dessiner. Utilisable sans savoir lire. */
export function Menu({ profil, onOuvrir, onChangerProfil, onChoisirAvatar }: Props) {
  const moment = useMoment()
  return (
    <main
      className="ecran accueil menu"
      data-moment={moment}
      style={{ '--couleur': profil.couleur } as React.CSSProperties}
    >
      <Paysage />
      <header className="barre">
        <button className="bouton-retour" onClick={onChangerProfil} aria-label="Retour : changer de joueur">
          ⬅️
        </button>
        <button className="bouton-profil" onClick={onChoisirAvatar} aria-label="M'habiller">
          <span className="bouton-profil-tete"><Tete profil={profil} /></span> {profil.prenom}{' '}
          <span className="crayon" aria-hidden>✏️</span>
        </button>
      </header>
      <div className="portes">
        {ESPACES.map((e) => (
          <button
            key={e.id}
            className="porte-espace"
            style={{ '--couleur': e.couleur } as React.CSSProperties}
            onClick={() => {
              onOuvrir(e)
            }}
          >
            <span
              className="porte-image"
              style={{ '--decor': `url("${decor(e.id)}")`, '--decor-haut': `url("${decorHaut(e.id)}")` } as React.CSSProperties}
            >
              <img src={personnage(profil, e.id)} alt="" draggable={false} />
            </span>
            <span className="porte-nom">{e.nom}</span>
          </button>
        ))}
      </div>
    </main>
  )
}
