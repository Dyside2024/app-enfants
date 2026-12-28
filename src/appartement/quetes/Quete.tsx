import { Tete } from '../../personnage/Tete'
import type { Profil } from '../../stockage/db'
import { Dessin } from '../Bulles'
import type { ImageId } from '../famille/images'
import { Icone } from '../icones'
import type { VueQuete } from './quetes'

/* La carte de la quête (l'objet, une flèche, pour qui) : sans rien à lire. */

export function CarteQuete({ vue, autres, onGuider }: { vue: VueQuete; autres: Profil[]; onGuider: () => void }) {
  const visage = (id: string) => {
    const enfant = autres.find((p) => p.id === id)
    return enfant ? <Tete profil={enfant} /> : <Dessin id={id as ImageId} />
  }
  const fleche = <svg className="ap-quete-fleche" viewBox="0 0 32 32" aria-hidden><path d="M5 16h20M17 7l9 9-9 9" stroke="#f0803c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
  return (
    <button key={vue.id} className={'ap-quete' + (vue.porte ? ' porte' : '') + (vue.de ? ' trois' : '')} data-muet aria-label="Montrer le chemin de la quête" onAnimationEnd={(e) => void (e.target === e.currentTarget && (e.currentTarget.dataset.pose = 'true'))} onClick={onGuider}>
      {vue.de && <span className="ap-quete-rond de">{visage(vue.de)}</span>}
      <span className="ap-quete-rond objet">{vue.image ? <Dessin id={vue.image} /> : <Icone id={vue.coin!} />}</span>
      {vue.vers ? <>{fleche}<span className="ap-quete-rond vers">{visage(vue.vers)}</span></> : <span className="ap-quete-rond doigt"><Dessin id="doigt" /></span>}
      {vue.total > 0 && <span className="ap-quete-points" aria-hidden>{Array.from({ length: vue.total }, (_, i) => <i key={i} className={i < vue.fait ? 'fait' : ''} />)}</span>}
    </button>
  )
}
