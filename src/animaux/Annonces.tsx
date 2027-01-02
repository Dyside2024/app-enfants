import { lazy, Suspense, useEffect, useState } from 'react'
import type { Moyen } from '../personnage/verrous'
import type { Profil } from '../stockage/db'
import { jouerDing, jouerEtoiles } from '../ui/bruitages'
import { Carnet, Pages } from './Carnet'
import { COLLIERS } from './dessinsColliers'
import { suivreEcrans, type EcranAnimal } from './ecrans'
import { plein, suivreAnnonces, type Annonce } from './etat'
import { imageCollier } from './images'
import { Dessin } from './Dessin'
import './animaux.css'

// Les photos des animaux sont lourdes : chargées seulement quand on ouvre ces écrans.
const Adoption = lazy(() => import('./Adoption'))
const Amis = lazy(() => import('./Amis'))
const Colliers = lazy(() => import('./Colliers'))
/** Combien de temps la petite carte reste (ms). */
const DUREE = 3800

/** Tout ce que l'animal montre par-dessus l'app : une empreinte de plus, un collier gagné, le carnet, le choix de l'animal. */
export function Annonces({ profil, onAller }: { profil: Profil; onAller: (m: Moyen) => void }) {
  const [ecran, setEcran] = useState<EcranAnimal | null>(null)
  const [annonces, setAnnonces] = useState<Annonce[]>([])
  const annonce = annonces.find((a) => a.profilId === profil.id)
  useEffect(() => suivreEcrans(setEcran), [])
  useEffect(() => suivreAnnonces((a) => setAnnonces((l) => [...l, a])), [])
  const cle = annonce?.cle
  const collier = annonce?.sorte === 'collier'
  useEffect(() => {
    if (!cle) return
    // Après les étoiles de la quête, pour qu'on l'entende.
    const son = setTimeout(() => (collier ? jouerEtoiles(3) : jouerDing()), 700)
    const fin = setTimeout(() => setAnnonces((l) => l.filter((x) => x.cle !== cle)), DUREE)
    return () => {
      clearTimeout(son)
      clearTimeout(fin)
    }
  }, [cle, collier])
  const fermer = () => setEcran(null)
  return (
    <>
      {annonce && !ecran && (
        <div key={cle} className="an-annonce" role="status">
          {annonce.sorte === 'empreinte' ? (
            <>
              <Pages etat={profil} neuve={cle} />
              {plein(profil) && <span className="an-annonce-suite"><Dessin id="animalerie" /></span>}
            </>
          ) : (
            <>
              <span className="an-annonce-collier"><svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: imageCollier(annonce.collier) }} /></span>
              <b>{COLLIERS[annonce.collier].nom}</b>
            </>
          )}
        </div>
      )}
      {ecran?.sorte === 'carnet' && <Carnet etat={profil} onFermer={fermer} onAller={(m) => {
        fermer()
        onAller(m)
      }} />}
      {ecran?.sorte === 'colliers' && !!profil.animaux?.length && <Suspense><Colliers profil={profil} seul={ecran.animal} onFermer={fermer} /></Suspense>}
      {ecran?.sorte === 'amis' && <Suspense><Amis profil={profil} onFermer={fermer} /></Suspense>}
      {ecran?.sorte === 'adoption' && <Suspense><Adoption vue={ecran} /></Suspense>}
    </>
  )
}
