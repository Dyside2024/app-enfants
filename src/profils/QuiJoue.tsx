import { useEffect, useState } from 'react'
import type { Profil } from '../stockage/db'
import { ESPACES } from '../modules/espaces'
import { alma, estDessine, personnage, preparerMenu } from '../app/dessinsAccueil'
import { Paysage } from '../app/Paysage'
import { useMoment } from '../app/moment'
import { parler } from '../ui/parler'
import { jouerSaut } from '../ui/bruitages'
import '../app/accueil.css'

interface Props {
  profils: Profil[]
  onChoisir: (profil: Profil) => void
  onParent: () => void
}

/** Écran d'accueil : les enfants font coucou dans leur paysage, chacun touche son personnage. */
export function QuiJoue({ profils, onChoisir, onParent }: Props) {
  const moment = useMoment()
  const [sauts, setSauts] = useState(0)

  useEffect(() => {
    preparerMenu(profils, ESPACES.map((e) => e.id))
  }, [profils])

  return (
    <main className="ecran accueil quijoue" data-moment={moment}>
      <Paysage />
      <button className="titre-parle" onClick={() => parler('Qui joue ?')}>
        Qui joue ?
      </button>
      <div className="enfants" style={{ '--nombre': Math.min(profils.length, 4) } as React.CSSProperties}>
        {profils.map((p) => (
          <button
            key={p.id}
            className="enfant"
            style={{ '--couleur': p.couleur } as React.CSSProperties}
            onClick={() => {
              onChoisir(p)
            }}
          >
            {estDessine(p) ? (
              <img className="enfant-dessin" src={personnage(p, 'bonjour')} alt="" draggable={false} />
            ) : (
              <span className="enfant-dessin enfant-rond" aria-hidden><span>{p.avatar}</span></span>
            )}
            <span className="enfant-pancarte">
              <span aria-hidden>{p.avatar}</span> {p.prenom}
            </span>
          </button>
        ))}
      </div>
      <button
        className="accueil-alma"
        aria-label="Alma"
        data-muet
        onClick={() => {
          jouerSaut()
          setSauts((n) => n + 1)
        }}
      >
        <img key={sauts} className={sauts ? 'saute' : undefined} src={alma} alt="" draggable={false} />
      </button>
      <button className="bouton-parent" onClick={onParent} aria-label="Espace parent">
        <span aria-hidden>🔒</span> Parents
      </button>
    </main>
  )
}
