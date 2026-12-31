import { createPortal } from 'react-dom'
import { MOYENS } from '../personnage/Cadeau'
import { Dessin as DessinMaison } from '../appartement/Bulles'
import type { Moyen } from '../personnage/verrous'
import { CARNET, comptes, plein, type EtatAnimal } from './etat'
import { Croix, Dessin } from './Dessin'
import { empreinte, ENCRES, PALES } from './images'
import { usePanneau } from './usePanneau'

const LIGNES: Moyen[] = ['quete', 'devoirs', 'histoire']

/** Les douze empreintes, une ligne par sorte d'effort. `neuve` : le jeton de celle qu'on vient de poser. */
export function Pages({ etat, neuve }: { etat: EtatAnimal; neuve?: string }) {
  const n = comptes(etat)
  return (
    <span className="an-pages">
      {LIGNES.map((m) => (
        <span key={m} className="an-ligne">
          {Array.from({ length: CARNET[m] }, (_, i) => (
            <svg key={i} className={neuve?.startsWith(m) && i === n[m] - 1 ? 'neuve' : ''} viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: empreinte(i < n[m] ? ENCRES[m] : PALES[m]) }} />
          ))}
        </span>
      ))}
    </span>
  )
}

/** Le carnet en grand : toucher une ligne emmène là où gagner ses empreintes. */
export function Carnet({ etat, onFermer, onAller }: { etat: EtatAnimal; onFermer: () => void; onAller: (m: Moyen) => void }) {
  const { commencer, vrai } = usePanneau()
  const n = comptes(etat)
  return createPortal(
    <div className="an-panneau" onPointerDownCapture={commencer} onClick={(e) => e.target === e.currentTarget && vrai(onFermer)(e)}>
      <div className="an-carnet">
        {LIGNES.map((m) => (
          <button key={m} className={n[m] >= CARNET[m] ? 'finie' : ''} aria-label={`${MOYENS[m].mots} : ${n[m]} sur ${CARNET[m]}`} onClick={vrai(() => n[m] < CARNET[m] && onAller(m))}>
            <span className={'an-rond par-' + m}><DessinMaison id={MOYENS[m].image} /></span>
            <span className="an-ligne">
              {Array.from({ length: CARNET[m] }, (_, i) => <svg key={i} viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: empreinte(i < n[m] ? ENCRES[m] : PALES[m]) }} />)}
            </span>
          </button>
        ))}
        {plein(etat) && (
          <div className="an-plein">
            <span><Dessin id="animalerie" /></span>
            <p>Bravo ! Va à l’animalerie choisir ton animal.</p>
          </div>
        )}
        <button className="an-fermer" aria-label="Fermer" onClick={vrai(onFermer)}><Croix /></button>
      </div>
    </div>,
    document.body,
  )
}
