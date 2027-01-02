import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { Profil } from '../stockage/db'
import { jouerBonk, jouerCri, jouerPop } from '../ui/bruitages'
import { A_GAGNER, changerCollier, choisiDe, LIBRES, resteAvant } from './etat'
import { COLLIERS } from './dessinsColliers'
import { Croix } from './Dessin'
import { Dessin as DessinMaison } from '../appartement/Bulles'
import { imageCollier } from './images'
import { MOYENS } from '../personnage/Cadeau'
import { usePanneau } from './usePanneau'
import { vignette } from './vignettes'

const NOMS = { quete: 'quête', devoirs: 'devoir', histoire: 'histoire' }

/** Changer le collier de `seul`, ou de chacun de ses animaux : les six premiers sont offerts, les autres se gagnent avec des devoirs, des histoires ou des quêtes. */
export default function Colliers({ profil, seul, onFermer }: { profil: Profil; seul?: string; onFermer: () => void }) {
  const { commencer, vrai } = usePanneau()
  /** Un collier pas encore gagné, touché : on montre ce qu'il manque. */
  const [voulu, setVoulu] = useState<string | null>(null)
  const animaux = profil.animaux!
  const [qui, setQui] = useState(() => seul ?? choisiDe(profil.id)?.id ?? animaux[0].id)
  const { id, collier, nom } = animaux.find((a) => a.id === qui) ?? animaux[0]
  return createPortal(
    <div className="an-panneau bas" onPointerDownCapture={commencer} onClick={(e) => e.target === e.currentTarget && vrai(onFermer)(e)}>
      <div className="an-colliers">
        <h2>{nom}</h2>
        {!seul && animaux.length > 1 && (
          <nav>
            {animaux.map((a) => (
              <button key={a.id} data-muet className={a.id === id ? 'choisi' : ''} aria-label={a.nom} onClick={vrai(() => {
                setQui(a.id)
                setVoulu(null)
                jouerCri(a.id)
              })}><img src={vignette(a.id, a.teinte)} alt="" /></button>
            ))}
          </nav>
        )}
        <div>
          {[...LIBRES, ...A_GAGNER.map(([c]) => c)].map((c) => {
            const { moyen, reste } = resteAvant(profil, c)
            return (
              <button
                key={c}
                data-muet
                className={(c === collier ? 'choisi' : '') + (reste ? ' ferme' : '') + (c === voulu ? ' voulu' : '')}
                aria-label={COLLIERS[c].nom + (reste ? `, encore ${reste} ${NOMS[moyen]}${reste > 1 ? 's' : ''}` : '')}
                onClick={vrai(() => {
                  setVoulu(reste ? c : null)
                  if (reste) return jouerBonk()
                  changerCollier(profil.id, id, c)
                  jouerPop()
                  jouerCri(id)
                })}
              >
                <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: imageCollier(c) }} />
                {reste > 0 && <span className="an-reste"><DessinMaison id={MOYENS[moyen].image} />{reste}</span>}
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
