import { Dessin } from '../Bulles'
import type { Vue } from './partie'

/* L'écran des petits jeux : de gros boutons en bas, des ronds pour les réussites, et une croix pour arrêter. */

const NOMS_COULEURS = ['Rouge', 'Jaune', 'Vert', 'Bleu', 'Violet']
const NOMS_SPORT = ['Les bras en haut', "S'accroupir", "Sauter en étoile", 'Sur un pied']

export function Fermer({ onFermer }: { onFermer: () => void }) {
  return (
    <button className="ap-fermer" aria-label="Fermer" onClick={onFermer}>
      <svg viewBox="0 0 64 64" aria-hidden><path d="M16 16l32 32M48 16L16 48" stroke="#fff" strokeWidth="10" strokeLinecap="round" /></svg>
    </button>
  )
}

export function MiniJeu({ vue, onToucher, onFermer }: { vue: Vue; onToucher: (i: number) => void; onFermer: () => void }) {
  return (
    <>
      {vue.jeu === 'cache' && <div className={'ap-yeux' + (vue.compte ? ' fermes' : '')} aria-hidden>{!!vue.compte && <b key={vue.compte}>{vue.compte}</b>}</div>}
      <Fermer onFermer={onFermer} />
      <div className="ap-mini">
        {vue.total > 0 && (
          <div className="ap-ronds" aria-hidden>
            {Array.from({ length: vue.total }, (_, i) => <i key={i} className={i < vue.fait ? 'fait' : ''} />)}
          </div>
        )}
        {vue.boutons.length > 0 && (
          <div className={'ap-touches' + (vue.aMoi ? '' : ' attend')}>
            {vue.boutons.map((b, i) => (
              <button
                key={i}
                data-muet
                className={(b.image ? 'image' : '') + (vue.allume === i ? ' allume' : '') + (vue.aide === i ? ' aide' : '')}
                style={{ '--couleur': b.couleur } as React.CSSProperties}
                aria-label={b.image ? NOMS_SPORT[i] : NOMS_COULEURS[i]}
                onPointerDown={() => onToucher(i)}
              >
                {b.image && <Dessin id={b.image} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
