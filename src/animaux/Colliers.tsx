import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { Profil } from '../stockage/db'
import { jouerBonk, jouerCri, jouerPop } from '../ui/bruitages'
import { A_GAGNER, changerAnimal, LIBRES, resteAvant } from './etat'
import { COLLIERS } from './dessinsColliers'
import { Croix } from './Dessin'
import { Dessin as DessinMaison } from '../appartement/Bulles'
import { imageCollier } from './images'
import { usePanneau } from './usePanneau'

/** Changer le collier : les six premiers sont offerts, les autres se gagnent avec des quêtes. */
export function Colliers({ profil, onFermer }: { profil: Profil; onFermer: () => void }) {
  const { commencer, vrai } = usePanneau()
  /** Un collier pas encore gagné, touché : on montre combien de quêtes il manque. */
  const [voulu, setVoulu] = useState<string | null>(null)
  const { id, collier, nom } = profil.animal!
  return createPortal(
    <div className="an-panneau bas" onPointerDownCapture={commencer} onClick={(e) => e.target === e.currentTarget && vrai(onFermer)(e)}>
      <div className="an-colliers">
        <h2>{nom}</h2>
        <div>
          {[...LIBRES, ...A_GAGNER.map(([c]) => c)].map((c) => {
            const reste = resteAvant(profil, c)
            return (
              <button
                key={c}
                data-muet
                className={(c === collier ? 'choisi' : '') + (reste ? ' ferme' : '') + (c === voulu ? ' voulu' : '')}
                aria-label={COLLIERS[c].nom + (reste ? `, encore ${reste} quêtes` : '')}
                onClick={vrai(() => {
                  setVoulu(reste ? c : null)
                  if (reste) return jouerBonk()
                  changerAnimal(profil.id, { collier: c })
                  jouerPop()
                  jouerCri(id)
                })}
              >
                <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: imageCollier(c) }} />
                {reste > 0 && <span className="an-reste"><DessinMaison id="quete" />{reste}</span>}
              </button>
            )
          })}
        </div>
        <button className="an-fermer" aria-label="Fermer" onClick={vrai(onFermer)}><Croix /></button>
      </div>
    </div>,
    document.body,
  )
}
