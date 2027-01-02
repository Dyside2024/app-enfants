import { createPortal } from 'react-dom'
import type { Profil } from '../stockage/db'
import { jouerCri } from '../ui/bruitages'
import { ANIMAUX } from './animaux'
import { Croix } from './Dessin'
import { choisiDe, compagnonDe, prendre } from './etat'
import { empreinte } from './images'
import { usePanneau } from './usePanneau'
import { vignette } from './vignettes'

/** Tous ses animaux. Toucher l'un d'eux : il prend la place de l'autre et suit l'enfant. Ceux qui manquent sont des ombres. */
export default function Amis({ profil, onFermer }: { profil: Profil; onFermer: () => void }) {
  const { commencer, vrai } = usePanneau()
  const choisi = choisiDe(profil.id)?.id
  return createPortal(
    <div className="an-panneau" onPointerDownCapture={commencer} onClick={(e) => e.target === e.currentTarget && vrai(onFermer)(e)}>
      <div className="an-amis">
        <div className="an-grille dix">
          {Object.keys(ANIMAUX).map((id) => {
            const a = profil.animaux?.find((q) => q.id === id)
            if (!a) return <span key={id} className="absent"><img src={vignette(id, 0)} alt="" /></span>
            return (
              <button key={id} data-muet className={id === choisi ? 'choisi' : ''} aria-pressed={id === choisi} aria-label={`Prendre ${a.nom}`} onClick={vrai(() => {
                if (compagnonDe(profil.id)?.id !== id) prendre(profil.id, id)
                jouerCri(id)
                onFermer()
              })}>
                <img src={vignette(id, a.teinte)} alt="" />
                <b>{a.nom}</b>
                {id === choisi && <i aria-hidden><svg viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: empreinte('#fff') }} /></i>}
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
