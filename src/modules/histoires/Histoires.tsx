import { useState } from 'react'
import type React from 'react'
import { effortFini } from '../../personnage/souhait'
import type { Profil } from '../../stockage/db'
import { HISTOIRES } from './histoires'
import type { Histoire } from './histoires'
import { Lecteur } from './Lecteur'
import { histoiresLues, marquerLue } from './lues'
import { personnage } from '../../app/dessinsAccueil'
import { histoireOuverte, histoiresNouvelles } from './nouvelles'
import './histoires.css'

interface Props {
  profil: Profil
  onRetour: () => void
}

/** L'espace Histoires : l'étagère des histoires, puis le lecteur. Toutes les histoires sont libres. */
export function Histoires({ profil, onRetour }: Props) {
  const [histoire, setHistoire] = useState<Histoire | null>(null)
  const [lues, setLues] = useState(() => histoiresLues(profil.id))
  // Le dossier des histoires déjà lues (ouvert ou fermé).
  const [dossierOuvert, setDossierOuvert] = useState(false)

  if (histoire) {
    return (
      <Lecteur
        histoire={histoire}
        onFermer={() => setHistoire(null)}
        onFinie={() => {
          setLues(marquerLue(profil.id, histoire.id))
          effortFini({ profilId: profil.id, moyen: 'histoire' })
        }}
        avecHautParleur={profil.id === 'liam'}
      />
    )
  }
  const nouvelles = histoiresNouvelles(profil.id, HISTOIRES.map((h) => h.id), lues)
  const dejaLues = HISTOIRES.filter((h) => lues.has(h.id))
  // Devant : celles pas encore lues, les nouvelles en premier. Dans le dossier : celles déjà lues.
  const aLire = HISTOIRES.filter((h) => !lues.has(h.id)).sort(
    (a, b) => Number(nouvelles.has(b.id)) - Number(nouvelles.has(a.id)),
  )
  const etagere = dossierOuvert ? dejaLues : aLire
  const ouvrir = (h: Histoire) => {
    histoireOuverte(profil.id, h.id)
    setHistoire(h)
  }

  return (
    <main className="ecran histoires">
      <header className="barre">
        <button
          className="bouton-retour"
          onClick={() => (dossierOuvert ? setDossierOuvert(false) : onRetour())}
          aria-label="Retour"
        >⬅️</button>
        <h1 className="pancarte">{dossierOuvert ? '📁 Déjà lues' : '📖 Histoires'}</h1>
      </header>
      <div className="etagere">
        {!dossierOuvert && (
          <div className="etagere-case" aria-hidden>
            <img className="etagere-enfant" src={personnage(profil, 'histoires')} alt="" draggable={false} />
          </div>
        )}
        {etagere.map((h) => (
          <div key={h.id} className="etagere-case">
            <button className="livre" onClick={() => ouvrir(h)}>
              <img src={h.images[h.couverture]} alt="" draggable={false} />
              <span>{h.titre}</span>
              {lues.has(h.id) && <b className="deja-lu" aria-label="Déjà lue">✓</b>}
              {nouvelles.has(h.id) && <b className="nouveau" aria-label="Nouvelle histoire">✨ Nouveau</b>}
            </button>
          </div>
        ))}
        {!dossierOuvert && dejaLues.length > 0 && (
          <div className="etagere-case">
            <button className="livre dossier" onClick={() => setDossierOuvert(true)} aria-label="Histoires déjà lues">
              <div className="dossier-pile">
                {dejaLues.slice(-3).map((h, i) => (
                  <img key={h.id} src={h.images[h.couverture]} alt="" style={{ '--i': i } as React.CSSProperties} />
                ))}
              </div>
              <span>📁 Déjà lues</span>
              <b className="deja-lu dossier-compte">{dejaLues.length}</b>
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
