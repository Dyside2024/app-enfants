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

  return (
    <main className="ecran devoirs" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="dv-titre-exercice"><span aria-hidden>✏️</span> Devoirs</span>
        <span />
      </header>

      {profil.niveau === 'maternelle' ? (
        <div className="dv-grille">
          {EXERCICES_GS_VISIBLES.map((e) => (
            <button
              key={e.id}
              className="dv-tuile"
              onClick={() => {
                parler(e.nom)
                setExerciceGs(e.id)
              }}
            >
              <span className="dv-tuile-icone" aria-hidden>{e.icone}</span>
              <span className="dv-tuile-nom">{e.nom}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <h2 className="dv-section">📖 Lecture</h2>
          <div className="dv-grille">
            {LECTURE_VISIBLES.map((e) => (
              <button
                key={e.id}
                className="dv-tuile"
                onClick={() => {
                  parler(e.dit)
                  setExercice(e.id)
                }}
              >
                <span className="dv-tuile-icone" aria-hidden>{e.icone}</span>
                <span className="dv-tuile-nom">{e.nom}</span>
              </button>
            ))}
          </div>
          <h2 className="dv-section">🔢 Maths</h2>
          <div className="dv-grille">
            {EXERCICES_MATHS_VISIBLES.map((e) => (
              <button
                key={e.id}
                className="dv-tuile"
                onClick={() => {
                  parler(e.nom)
                  setExerciceMaths(e.id)
                }}
              >
                <span className="dv-tuile-icone" aria-hidden>{e.icone}</span>
                <span className="dv-tuile-nom">{e.nom}</span>
              </button>
            ))}
          </div>
          <h2 className="dv-section">Bientôt</h2>
          <div className="dv-grille">
            {BIENTOT.map((e) => (
              <button key={e.nom} className="dv-tuile" disabled>
                <span className="dv-tuile-icone" aria-hidden>{e.icone}</span>
                <span className="dv-tuile-nom">{e.nom}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  )
}
