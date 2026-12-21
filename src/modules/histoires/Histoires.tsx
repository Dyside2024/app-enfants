import { useState } from 'react'
import type React from 'react'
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
  // Le dossier des histoires déjà lues (ouvert ou fermé).
  const [dossierOuvert, setDossierOuvert] = useState(false)

  if (histoire) {
    return (
      <Lecteur
        histoire={histoire}
        onFermer={() => setHistoire(null)}
        onFinie={() => setLues(marquerLue(profil.id, histoire.id))}
        avecHautParleur={profil.id === 'liam'}
      />
    )
  }
  // Les histoires de l'étagère (sorties du vendredi respectées), dans l'ordre de sortie.
  const visibles = HISTOIRES.map((h) => ({ h, etat: etatSortie(h.id, (profil.debloques ?? []).includes(`histoire:${h.id}`)) }))
    .filter(({ etat }) => etat !== 'cachee')
    .sort((a, b) => rangSortie(a.h.id) - rangSortie(b.h.id))
  const estLue = (id: string) => lues.has(id)
  const dejaLues = visibles.filter(({ h, etat }) => etat === 'visible' && estLue(h.id))
  // Devant : les nouvelles. Dans le dossier : celles déjà lues.
  const etagere = dossierOuvert ? dejaLues : visibles.filter((v) => !dejaLues.includes(v))

  return (
    <main className="ecran histoires">
      <header className="barre">
        <button
          className="bouton-retour"
          onClick={() => (dossierOuvert ? setDossierOuvert(false) : onRetour())}
          aria-label="Retour"
        >⬅️</button>
      </header>
      <h1 className="histoires-titre">{dossierOuvert ? '📚 ✓' : '📖 Histoires'}</h1>
      <div className="etagere">
        {etagere.map(({ h, etat }) => etat === 'bientot' ? (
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
        {!dossierOuvert && dejaLues.length > 0 && (
          <button className="livre dossier" onClick={() => setDossierOuvert(true)} aria-label="Histoires déjà lues">
            <div className="dossier-pile">
              {dejaLues.slice(-3).map(({ h }, i) => (
                <img key={h.id} src={h.images[h.couverture]} alt="" style={{ '--i': i } as React.CSSProperties} />
              ))}
            </div>
            <span>📁 Déjà lues</span>
            <b className="deja-lu dossier-compte">{dejaLues.length}</b>
          </button>
        )}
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
