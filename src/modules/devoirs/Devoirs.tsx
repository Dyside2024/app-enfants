import { useMemo, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { useMusique } from '../../ui/musique'
import { sonsVusDe } from './contenu'
import { SonCache } from './SonCache'
import { Fabrique } from './Fabrique'
import { LisTouche } from './LisTouche'
import { PhraseDesordre } from './PhraseDesordre'
import { Fluence } from './Fluence'
import { PetitesHistoires } from './PetitesHistoires'
import { ExerciceGs } from './Maternelle'
import { EXERCICES_GS_VISIBLES } from './exercicesGs'
import { ExerciceMaths } from './Maths'
import { EXERCICES_MATHS_VISIBLES } from './exercicesMaths'
import { VignetteExercice } from './VignetteExercice'
import { personnage } from '../../app/dessinsAccueil'
import './devoirs.css'

type ExerciceId = 'son-cache' | 'fabrique' | 'lis-touche' | 'phrase' | 'fluence' | 'histoires'

const LECTURE: { id: ExerciceId; nom: string; icone: string; dit: string }[] = [
  { id: 'son-cache', nom: 'Le son caché', icone: '👂', dit: 'Le son caché' },
  { id: 'fabrique', nom: 'Fabrique de syllabes', icone: '🧩', dit: 'Fabrique de syllabes' },
  { id: 'lis-touche', nom: 'Lis et touche', icone: '👆', dit: 'Lis et touche' },
  { id: 'phrase', nom: 'Phrase en désordre', icone: '🔀', dit: 'Phrase en désordre' },
  { id: 'fluence', nom: 'Défi 1 minute', icone: '⏱️', dit: 'Défi une minute' },
  { id: 'histoires', nom: 'Petites histoires', icone: '📗', dit: 'Petites histoires' },
]

/** Ceux qu'on montre dans le menu : « Le son caché » et « Fabrique de syllabes » sont retirés (demande du 21/12). */
const LECTURE_VISIBLES = LECTURE.filter((e) => e.id !== 'son-cache' && e.id !== 'fabrique')

const BIENTOT = [
  { nom: 'Écriture', icone: '✍️' },
]

interface Props {
  profil: Profil
  onRetour: () => void
}

/** L'espace Devoirs : lecture et maths (CP), exercices de grande section, écriture ensuite. */
export function Devoirs({ profil, onRetour }: Props) {
  const [exercice, setExercice] = useState<ExerciceId | null>(null)
  const [exerciceGs, setExerciceGs] = useState<string | null>(null)
  const [exerciceMaths, setExerciceMaths] = useState<string | null>(null)
  // Pas de musique pendant les petites histoires.
  useMusique(exercice === 'histoires' ? null : undefined, 1)
  const vus = useMemo(() => sonsVusDe(profil), [profil])

  const fermer = () => setExercice(null)
  const props = { profil, vus, onRetour: fermer }
  if (exercice === 'son-cache') return <SonCache {...props} />
  if (exercice === 'fabrique') return <Fabrique {...props} />
  if (exercice === 'lis-touche') return <LisTouche {...props} />
  if (exercice === 'phrase') return <PhraseDesordre {...props} />
  if (exercice === 'fluence') return <Fluence {...props} />
  if (exercice === 'histoires') return <PetitesHistoires {...props} />
  if (exerciceMaths) return <ExerciceMaths id={exerciceMaths} profil={profil} onRetour={() => setExerciceMaths(null)} />
  if (exerciceGs) return <ExerciceGs id={exerciceGs} profil={profil} onRetour={() => setExerciceGs(null)} />

  const lecture = LECTURE_VISIBLES.map((e) => ({ ...e, ouvrir: () => setExercice(e.id) }))
  const maths = EXERCICES_MATHS_VISIBLES.map((e) => ({ ...e, dit: e.nom, ouvrir: () => setExerciceMaths(e.id) }))
  const gs = EXERCICES_GS_VISIBLES.map((e) => ({ ...e, dit: e.nom, ouvrir: () => setExerciceGs(e.id) }))
  const cp = profil.niveau === 'cp'

  return (
    <main className="ecran devoirs dv-classe" style={{ '--couleur': '#3a8ee6' } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <h1 className="pancarte"><span aria-hidden>✏️</span> Devoirs</h1>
      </header>
      <div className="dv-tableaux">
        {cp ? (
          <>
            <Tableau titre="Lecture" fiches={lecture} />
            <Tableau titre="Maths" fiches={maths} />
          </>
        ) : (
          <Tableau fiches={gs} />
        )}
      </div>
      <div className="dv-bureau">
        <img src={personnage(profil, 'devoirs')} alt="" draggable={false} />
        {cp && BIENTOT.map((e) => (
          <p key={e.nom} className="dv-bientot"><span aria-hidden>{e.icone}</span> {e.nom} <small>bientôt</small></p>
        ))}
      </div>
    </main>
  )
}

interface Fiche {
  id: string
  nom: string
  icone: string
  dit: string
  ouvrir: () => void
}

/** Un tableau de la classe, avec une fiche accrochée par exercice. */
function Tableau({ titre, fiches }: { titre?: string; fiches: Fiche[] }) {
  return (
    <section className="dv-tableau" style={{ '--fiches': fiches.length } as React.CSSProperties}>
      {titre && <h2>{titre}</h2>}
      <div className="dv-fiches">
        {fiches.map((f) => (
          <button
            key={f.id}
            className="dv-fiche"
            onClick={() => {
              parler(f.dit)
              f.ouvrir()
            }}
          >
            <VignetteExercice id={f.id} icone={f.icone} />
            <span className="dv-fiche-nom">{f.nom}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
