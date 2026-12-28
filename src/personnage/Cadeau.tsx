import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Dessin } from '../appartement/Bulles'
import type { ImageId } from '../appartement/famille/images'
import { Icone } from '../appartement/icones'
import type { Profil } from '../stockage/db'
import { jouerBravo, jouerPop } from '../ui/bruitages'
import { PAQUET } from '../ui/paquet'
import { ficheCadeau, GARDE_ROBE } from './neufs'
import { imageEnfant } from './scenes'
import { habiller, rayonsDe, tenueDe, type Tenue } from './tenue'
import { moyenDe, vetementDe, type Moyen } from './verrous'
import './cadeau.css'

/* Le paquet cadeau que l'on ouvre, et ce que montre un cadeau encore verrouillé : quoi faire pour l'ouvrir. */

/** L'enfant avec son nouveau vêtement. */
function tenueAvec(profil: Profil, cadeau: string): Tenue | null {
  const v = vetementDe(cadeau)
  if (!v) return null
  const tenue = tenueDe(profil)
  const forme = rayonsDe(profil).find((r) => r.id === v.rayon)?.formes.find((f) => f.id === v.forme)
  return forme ? habiller(tenue, v.rayon, { forme: forme.id, couleur: forme.couleur ?? tenue[v.rayon].couleur }) : null
}

/** Où le trouver : le visage de la personne, l'endroit, un jouet à toucher, ou la garde-robe. */
function Ou({ profil, cadeau }: { profil: Profil; cadeau: string }) {
  const f = ficheCadeau(cadeau)
  const v = vetementDe(cadeau)
  const nom = f?.nom ?? rayonsDe(profil).find((r) => r.id === v?.rayon)?.formes.find((x) => x.id === v?.forme)?.nom
  return (
    <div className="ap-ou">
      <svg viewBox="0 0 32 32" aria-hidden><path d="M5 16h20M17 7l9 9-9 9" stroke="#f0803c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
      <span className="ap-ou-rond">{!f ? <Icone id={GARDE_ROBE} /> : f.ou === 'lit' ? <Icone id="lit" /> : <Dessin id={f.ou} />}</span>
      <p><b>{nom}</b>{f?.mots ?? 'Dans ta garde-robe'}</p>
    </div>
  )
}

function ImageCadeau({ profil, cadeau }: { profil: Profil; cadeau: string }) {
  const tenue = tenueAvec(profil, cadeau)
  return (
    <>
      {tenue ? <img src={imageEnfant(profil, tenue, 'tout')} alt="" /> : <span className="ap-cadeau-image"><Dessin id={ficheCadeau(cadeau)!.image} /></span>}
    </>
  )
}

/** L'image de chaque moyen, et ses quelques mots. */
export const MOYENS: Record<Moyen, { image: ImageId; mots: string }> = {
  quete: { image: 'quete', mots: 'Réussis une quête' },
  histoire: { image: 'livre', mots: 'Lis une histoire' },
  devoirs: { image: 'cartable', mots: 'Fais un devoir' },
}

/** Un cadeau verrouillé, touché : ce qu'il faut faire, une flèche, et le cadeau avec son cadenas. Toucher y va tout de suite. */
export function Verrou({ profil, cadeau, onAller, onFermer }: { profil: Profil; cadeau: string; onAller: (m: Moyen) => void; onFermer: () => void }) {
  const moyen = moyenDe(cadeau)
  // Le toucher qui l'a ouvert finit parfois sur lui : seul compte un toucher commencé ici (ou le clavier).
  const commence = useRef(false)
  const vrai = (f: () => void) => (e: React.MouseEvent) => void ((commence.current || e.detail === 0) && f())
  return createPortal(
    <div className="ap-panneau vr-panneau" onPointerDownCapture={() => void (commence.current = true)} onClick={(e) => e.target === e.currentTarget && vrai(onFermer)(e)}>
      <div className="vr-carte">
        <button className="vr-moyen" onClick={vrai(() => onAller(moyen))}>
          <span className={'vr-rond par-' + moyen}><Dessin id={MOYENS[moyen].image} /></span>
          <b>{MOYENS[moyen].mots}</b>
        </button>
        <svg className="vr-fleche" viewBox="0 0 32 32" aria-hidden><path d="M5 16h20M17 7l9 9-9 9" stroke="#f0803c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
        <div className="vr-cadeau">
          <ImageCadeau profil={profil} cadeau={cadeau} />
          <span className="vr-cadenas"><Dessin id="cadenas" /></span>
        </div>
        <button className="vr-fermer" aria-label="Fermer" onClick={vrai(onFermer)}><svg viewBox="0 0 64 64" aria-hidden><path d="M17 17l30 30M47 17L17 47" stroke="#fff" strokeWidth="10" strokeLinecap="round" /></svg></button>
      </div>
    </div>,
    document.body,
  )
}

export function Cadeau({ profil, cadeau, onPorter, onAller, onFermer, tard }: { profil: Profil; cadeau: string; onPorter: (t: Tenue) => void; /** Aller s'en servir. */ onAller: () => void; onFermer: () => void; /** Laisse d'abord voir la fin de l'histoire ou du devoir. */ tard?: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  const tenue = tenueAvec(profil, cadeau)
  // Le doigt était peut-être déjà posé quand le paquet est tombé : seul compte un toucher commencé ici (ou le clavier).
  const commence = useRef(false)
  const prendre = () => (tenue ? onPorter(tenue) : onAller())
  /** Toucher ce qu'on a reçu, c'est le prendre ; mais pas en tapotant encore le paquet. */
  const ouvertA = useRef(0)
  if (!ouvert)
    // Le paquet bouge : toucher à côté l'ouvre aussi.
    return (
      <div
        className={'ap-panneau' + (tard ? ' tard' : '')}
        data-touche
        onPointerDownCapture={() => void (commence.current = true)}
        onClick={(e) => {
          if (!commence.current && e.detail) return
          jouerPop()
          jouerBravo()
          ouvertA.current = performance.now()
          setOuvert(true)
        }}
      >
        <button className="ap-paquet" data-muet aria-label="Ouvrir le cadeau">
          <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: PAQUET }} />
        </button>
      </div>
    )
  return (
    <div className="ap-panneau">
      <div className="ap-cadeau" data-touche onClick={() => performance.now() - ouvertA.current > 1500 && prendre()}>
        <span className="ap-rayons" aria-hidden />
        <ImageCadeau profil={profil} cadeau={cadeau} />
        <Ou profil={profil} cadeau={cadeau} />
      </div>
      <div className="ap-cadeau-boutons">
        <button className="non" aria-label="Plus tard" onClick={onFermer}><svg viewBox="0 0 64 64" aria-hidden><path d="M17 17l30 30M47 17L17 47" stroke="#fff" strokeWidth="10" strokeLinecap="round" /></svg></button>
        <button className="oui" aria-label={tenue ? 'Le mettre' : 'Y aller'} onClick={prendre}><svg viewBox="0 0 64 64" aria-hidden><path d="M13 34l13 13 26-30" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg></button>
      </div>
    </div>
  )
}
