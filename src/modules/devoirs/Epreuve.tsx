import { useMemo, type ReactNode } from 'react'
import type { Profil } from '../../stockage/db'
import { useMusique } from '../../ui/musique'
import { motsLisibles, PHRASES, phraseLisible, sonsVusDe } from './contenu'
import { EnQuete, type ExerciceDeQuete } from './epreuves'
import { LisTouche } from './LisTouche'
import { ExerciceGs } from './Maternelle'
import { ExerciceMaths } from './Maths'
import { PhraseDesordre } from './PhraseDesordre'
import './devoirs.css'

interface Props {
  profil: Profil
  id: ExerciceDeQuete
  /** Celui qui demande de l'aide. */
  image: ReactNode
  onReussi: () => void
  onRetour: () => void
}

/** Un exercice des devoirs au milieu d'une quête : la flèche ramène au monde, et la quête attend. */
export function Epreuve({ profil, id, image, onReussi, onRetour }: Props) {
  // La musique du monde laisse la place à celle des devoirs, plus calme.
  useMusique('devoirs', 1)
  const vus = useMemo(() => sonsVusDe(profil), [profil])
  const quete = useMemo(() => ({ nombre: 4, image, reussir: onReussi }), [image, onReussi])
  // Pas encore assez de sons vus à l'école pour lire : ce sera un calcul.
  const lisible = id === 'lis-touche' ? motsLisibles(vus).length >= 4 : id !== 'phrase' || PHRASES.filter((p) => phraseLisible(p, vus)).length >= 4
  const props = { profil, vus, onRetour }
  return (
    <EnQuete.Provider value={quete}>
      <div className="dv-epreuve">
        {!lisible || id.startsWith('cp-') ? <ExerciceMaths id={lisible ? id : 'cp-additions'} {...props} /> : id === 'lis-touche' ? <LisTouche {...props} /> : id === 'phrase' ? <PhraseDesordre {...props} /> : <ExerciceGs id={id} {...props} />}
      </div>
    </EnQuete.Provider>
  )
}
