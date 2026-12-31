import { useEffect, useRef, useState } from 'react'
import { Image } from '../mondes/Image'
import { Tete } from '../personnage/Tete'
import type { Profil } from '../stockage/db'
import { jouerRire, jouerTchou } from '../ui/bruitages'
import { CIELS, LOIN, MILIEU, TGV } from './dessinsTrain'
import { LOIN_SKI, MILIEU_SKI } from './dessinsTrainSki'
import { LOIN_DIEPPE, MILIEU_DIEPPE } from './dessinsTrainDieppe'
import type { Moment } from './moment'
import './train.css'

/** Là où l'on va en train. */
export type EnTrain = 'plage' | 'ski' | 'dieppe'
/** Le paysage de chaque voyage : la bande du fond (4000 sur 600) et celle du milieu (7000 sur 600). */
const PAYSAGES: Record<EnTrain, [loin: string, milieu: string]> = {
  plage: [LOIN, MILIEU],
  ski: [LOIN_SKI, MILIEU_SKI],
  dieppe: [LOIN_DIEPPE, MILIEU_DIEPPE],
}

interface Props {
  vers: EnTrain
  /** Ceux qui voyagent, l'enfant qui joue en premier. */
  profils: Profil[]
  moment: Moment
  onArriver: () => void
  onRentrer: () => void
}

/** La durée du voyage, en millisecondes. La même que dans train.css. */
const VOYAGE = 10000

/** Le train qui part de Paris. On touche l'écran pour klaxonner, ou la barre du trajet pour arriver tout de suite. */
export function Train({ vers, profils, moment, onArriver, onRentrer }: Props) {
  const [sauts, setSauts] = useState(0)
  const arriver = useRef(onArriver)
  useEffect(() => {
    arriver.current = onArriver
  })
  useEffect(() => {
    jouerTchou()
    // Le monde se prépare pendant le voyage.
    void import('../mondes/Monde')
    const fin = setTimeout(() => arriver.current(), VOYAGE)
    return () => clearTimeout(fin)
  }, [])
  const [loin, milieu] = PAYSAGES[vers]
  const klaxonner = () => {
    setSauts(sauts + 1)
    jouerTchou()
    setTimeout(() => jouerRire(1.45), 500)
  }
  return (
    <main className="train" data-moment={moment} style={{ background: CIELS[moment] }}>
      <div className="tr-scene" onPointerDown={klaxonner}>
        <svg className="tr-loin" viewBox="0 0 4000 600" aria-hidden dangerouslySetInnerHTML={{ __html: loin }} />
        <svg className="tr-milieu" viewBox="0 0 7000 600" aria-hidden dangerouslySetInnerHTML={{ __html: milieu }} />
        <div className="tr-nuit" />
        <div className="tr-voie" />
        <div className="tr-train">
          <div key={sauts} className={sauts ? 'tr-caisse saute' : 'tr-caisse'}>
            <svg viewBox="0 0 1400 260" aria-hidden dangerouslySetInnerHTML={{ __html: TGV }} />
            {profils.slice(0, 3).map((p, i) => (
              <span key={p.id} className="tr-tete" style={{ '--place': [1, 0, 2][i] } as React.CSSProperties}><Tete profil={p} /></span>
            ))}
            {profils.length < 3 && <span className="tr-tete" style={{ '--place': 2 } as React.CSSProperties}><Image id={vers === 'ski' ? 'bonhomme' : 'ballonPlage'} /></span>}
          </div>
        </div>
      </div>
      <button className="tr-trajet" aria-label="Arriver tout de suite" onClick={onArriver}>
        <span className="tr-route"><i /></span>
        <span className="tr-petit"><svg viewBox="0 0 64 64" aria-hidden><path d="M4 18h34q16 4 22 24v6H4z" fill="#eef1f5" /><path d="M4 40h55l1 8H4z" fill="#b5305c" /><path d="M42 23q10 5 14 15H44z" fill="#33405c" /><path d="M9 24h11v11H9zM25 24h11v11H25z" fill="#ffdf9f" stroke="#33405c" strokeWidth="2.5" /><circle cx="15" cy="51" r="5" fill="#4b5468" /><circle cx="47" cy="51" r="5" fill="#4b5468" /></svg></span>
        <span className="tr-but"><Image id={vers} /></span>
      </button>
      <header className="barre tr-barre">
        <button className="bouton-retour" aria-label="Retour à la maison" onClick={onRentrer}>⬅️</button>
      </header>
    </main>
  )
}
