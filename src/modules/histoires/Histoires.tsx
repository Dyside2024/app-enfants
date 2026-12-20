import { useState } from 'react'
import type { Profil } from '../../stockage/db'
import { HISTOIRES } from './histoires'
import type { Histoire } from './histoires'
import { Lecteur } from './Lecteur'
import { histoiresLues, marquerLue } from './lues'
import { estDebloque } from '../../stockage/etoiles'
import { prixHistoire } from '../prix'
import { etatSortie, rangSortie } from './sorties'
import { Debloquer } from '../../ui/Debloquer'
import './histoires.css'

interface Props {
  profil: Profil
  onModifierProfil: (profil: Profil) => void
  onRetour: () => void
}

/** L'espace Histoires : l'étagère des histoires, puis le lecteur. */
export function Histoires({ profil, onModifierProfil, onRetour }: Props) {
  const [histoire, setHistoire] = useState<Histoire | null>(null)
  const [aDebloquer, setADebloquer] = useState<Histoire | null>(null)
  const [lues, setLues] = useState(() => histoiresLues(profil.id))

  if (histoire) {
    return (
      <Lecteur
        histoire={histoire}
        onFermer={() => setHistoire(null)}
        onFinie={() => setLues(marquerLue(profil.id, histoire.id))}
      />
    )
  }
  return (
    <main className="ecran histoires">
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
      </header>
      <h1 className="histoires-titre">📖 Histoires</h1>
      <div className="etagere">
        {HISTOIRES.map((h) => ({ h, etat: etatSortie(h.id, (profil.debloques ?? []).includes(`histoire:${h.id}`)) }))
          .filter(({ etat }) => etat !== 'cachee')
          .sort((a, b) => rangSortie(a.h.id) - rangSortie(b.h.id))
          .map(({ h, etat }) => etat === 'bientot' ? (
          <button key={h.id} className="livre bientot" disabled aria-label={`${h.titre} : vendredi`}>
            <img src={h.images[h.couverture]} alt="" />
            <span>{h.titre}</span>
            <b className="cadenas">🕕 Vendredi</b>
          </button>
        ) : (
          <button
            key={h.id}
            className={'livre' + (estDebloque(profil, `histoire:${h.id}`, prixHistoire(h.id)) ? '' : ' verrouille')}
            onClick={() => (estDebloque(profil, `histoire:${h.id}`, prixHistoire(h.id)) ? setHistoire(h) : setADebloquer(h))}
          >
            <img src={h.images[h.couverture]} alt="" />
            <span>{h.titre}</span>
            {lues.has(h.id) && <b className="deja-lu" aria-label="Déjà lue">✓</b>}
            {!estDebloque(profil, `histoire:${h.id}`, prixHistoire(h.id)) && <b className="cadenas">🔒 {prixHistoire(h.id)} ⭐</b>}
          </button>
        ))}
      </div>
      {aDebloquer && (
        <Debloquer
          profil={profil}
          cle={`histoire:${aDebloquer.id}`}
          prix={prixHistoire(aDebloquer.id)}
          icone="📖"
          nom="cette histoire"
          onAnnuler={() => setADebloquer(null)}
          onDebloque={(p) => {
            onModifierProfil(p)
            setADebloquer(null)
            setHistoire(aDebloquer)
          }}
        />
      )}
    </main>
  )
}
