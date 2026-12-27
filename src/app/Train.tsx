import { useEffect, useRef, useState } from 'react'
import { Image } from '../mondes/Image'
import { Tete } from '../personnage/Tete'
import type { Profil } from '../stockage/db'
import { jouerRire, jouerTchou } from '../ui/bruitages'
import { CIELS, LOIN, MILIEU, TGV } from './dessinsTrain'
import type { Moment } from './moment'
import './train.css'

interface Props {
  /** Ceux qui voyagent, l'enfant qui joue en premier. */
  profils: Profil[]
  moment: Moment
  onArriver: () => void
  onRentrer: () => void
}

/** La durée du voyage, en millisecondes. La même que dans train.css. */
const VOYAGE = 10000

/** Le TGV de Paris à Antibes. On touche l'écran pour klaxonner, ou l'image de la plage pour arriver tout de suite. */
export function Train({ profils, moment, onArriver, onRentrer }: Props) {
  const [sauts, setSauts] = useState(0)
  const arriver = useRef(onArriver)
  useEffect(() => {
    arriver.current = onArriver
  })
  useEffect(() => {
    jouerTchou()
    // La plage se prépare pendant le voyage.
    void import('../mondes/Monde')
    const fin = setTimeout(() => arriver.current(), VOYAGE)
    return () => clearTimeout(fin)
  }, [])
  const klaxonner = () => {
    setSauts(sauts + 1)
    jouerTchou()
    setTimeout(() => jouerRire(1.45), 500)
  }
  return (
    <main className="train" data-moment={moment} style={{ background: CIELS[moment] }}>
      <div className="tr-scene" onPointerDown={klaxonner}>
        <svg className="tr-loin" viewBox="0 0 4000 600" aria-hidden dangerouslySetInnerHTML={{ __html: LOIN }} />
        <svg className="tr-milieu" viewBox="0 0 7000 600" aria-hidden dangerouslySetInnerHTML={{ __html: MILIEU }} />
        <div className="tr-nuit" />
        <div className="tr-voie" />
        <div className="tr-train">
          <div key={sauts} className={sauts ? 'tr-caisse saute' : 'tr-caisse'}>
            <svg viewBox="0 0 1400 260" aria-hidden dangerouslySetInnerHTML={{ __html: TGV }} />
            {profils.slice(0, 3).map((p, i) => (
              <span key={p.id} className="tr-tete" style={{ '--place': [1, 0, 2][i] } as React.CSSProperties}><Tete profil={p} /></span>
            ))}
            {profils.length < 3 && <span className="tr-tete" style={{ '--place': 2 } as React.CSSProperties}><Image id="ballonPlage" /></span>}
          </div>
        </div>
      </div>
      <button className="tr-trajet" aria-label="Arriver tout de suite" onClick={onArriver}>
        <span className="tr-route"><i /></span>
        <span className="tr-petit"><svg viewBox="0 0 64 64" aria-hidden><path d="M4 18h34q16 4 22 24v6H4z" fill="#eef1f5" /><path d="M4 40h55l1 8H4z" fill="#b5305c" /><path d="M42 23q10 5 14 15H44z" fill="#33405c" /><path d="M9 24h11v11H9zM25 24h11v11H25z" fill="#ffdf9f" stroke="#33405c" strokeWidth="2.5" /><circle cx="15" cy="51" r="5" fill="#4b5468" /><circle cx="47" cy="51" r="5" fill="#4b5468" /></svg></span>
        <span className="tr-but"><Image id="plage" /></span>
      </button>
      <header className="barre tr-barre">
        <button className="bouton-retour" aria-label="Retour à la maison" onClick={onRentrer}>⬅️</button>
      </header>
    </main>
  )
}
