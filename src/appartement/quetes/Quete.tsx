import { useState } from 'react'
import { imageEnfant } from '../../personnage/scenes'
import { Tete } from '../../personnage/Tete'
import { habiller, rayonsDe, tenueDe, type Tenue } from '../../personnage/tenue'
import { vetementDe } from '../../personnage/verrous'
import type { Profil } from '../../stockage/db'
import { jouerBravo, jouerPop } from '../../ui/bruitages'
import { PAQUET } from '../../ui/paquet'
import { Dessin } from '../Bulles'
import { image, type ImageId } from '../famille/images'
import type { VueQuete } from './quetes'

/* La carte de la quête (l'objet, une flèche, pour qui) et le paquet cadeau que l'on ouvre à la fin. Sans rien à lire. */

export function CarteQuete({ vue, autres, onGuider }: { vue: VueQuete; autres: Profil[]; onGuider: () => void }) {
  const enfant = autres.find((p) => p.id === vue.vers)
  return (
    <button key={vue.id} className={'ap-quete' + (vue.porte ? ' porte' : '')} data-muet aria-label="Montrer le chemin de la quête" onClick={onGuider}>
      <span className="ap-quete-rond objet"><Dessin id={vue.image} /></span>
      <svg className="ap-quete-fleche" viewBox="0 0 32 32" aria-hidden><path d="M5 16h20M17 7l9 9-9 9" stroke="#f0803c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
      <span className="ap-quete-rond vers">{enfant ? <Tete profil={enfant} /> : <Dessin id={vue.vers as ImageId} />}</span>
      {vue.total > 0 && <span className="ap-quete-points" aria-hidden>{Array.from({ length: vue.total }, (_, i) => <i key={i} className={i < vue.fait ? 'fait' : ''} />)}</span>}
    </button>
  )
}

/** L'image d'un cadeau qui n'est pas un vêtement. */
const IMAGES: Record<string, ImageId> = {
  'geste:musique': 'guitare', 'geste:lumiere': 'lumiere', 'geste:sport': 'haltere', 'geste:sauter': 'sauterLit',
  'jouet:bulles': 'savon', 'jouet:dino': 'dino', 'jouet:avionPapier': 'avionPapier', 'jouet:train': 'train', 'jouet:toupie': 'toupie', 'jouet:robot': 'robot',
  'deco:posterFusee': 'posterFusee', 'deco:posterLicorne': 'posterLicorne', 'deco:lampeLune': 'lampeLune', 'collier:grelot': 'collierGrelot', 'collier:etoile': 'collierEtoile',
}
/** Avec qui l'on s'en sert : son visage est montré à côté. */
const AVEC: Record<string, ImageId> = { 'geste:musique': 'papa', 'geste:sport': 'maman', 'geste:lumiere': 'alma', 'collier:grelot': 'alma', 'collier:etoile': 'alma' }

/** L'enfant avec son nouveau vêtement. */
function tenueAvec(profil: Profil, cadeau: string): Tenue | null {
  const v = vetementDe(cadeau)
  if (!v) return null
  const tenue = tenueDe(profil)
  const forme = rayonsDe(profil).find((r) => r.id === v.rayon)?.formes.find((f) => f.id === v.forme)
  return forme ? habiller(tenue, v.rayon, { forme: forme.id, couleur: forme.couleur ?? tenue[v.rayon].couleur }) : null
}

export function Cadeau({ profil, cadeau, onPorter, onFermer }: { profil: Profil; cadeau: string; onPorter: (t: Tenue) => void; onFermer: () => void }) {
  const [ouvert, setOuvert] = useState(false)
  const tenue = tenueAvec(profil, cadeau)
  if (!ouvert)
    return (
      <div className="ap-panneau">
        <button
          className="ap-paquet"
          data-muet
          aria-label="Ouvrir le cadeau"
          onClick={() => {
            jouerPop()
            jouerBravo()
            setOuvert(true)
          }}
        >
          <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: PAQUET }} />
        </button>
      </div>
    )
  return (
    <div className="ap-panneau">
      <div className="ap-cadeau">
        <span className="ap-rayons" aria-hidden />
        {tenue ? <img src={imageEnfant(profil, tenue, 'tout')} alt="" /> : <span className="ap-cadeau-image"><svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: image(IMAGES[cadeau]) }} /></span>}
        {AVEC[cadeau] && <span className="ap-cadeau-avec"><Dessin id={AVEC[cadeau]} /></span>}
      </div>
      <div className="ap-cadeau-boutons">
        {tenue && <button className="non" aria-label="Plus tard" onClick={onFermer}><svg viewBox="0 0 64 64" aria-hidden><path d="M17 17l30 30M47 17L17 47" stroke="#fff" strokeWidth="10" strokeLinecap="round" /></svg></button>}
        <button className="oui" aria-label={tenue ? 'Le mettre' : 'Super'} onClick={() => (tenue ? onPorter(tenue) : onFermer())}><svg viewBox="0 0 64 64" aria-hidden><path d="M13 34l13 13 26-30" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg></button>
      </div>
    </div>
  )
}
