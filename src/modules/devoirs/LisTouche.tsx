import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { TexteSyllabes } from '../histoires/TexteSyllabes'
import { ecrit, melanger, MOTS, motsLisibles, type MotImage } from './contenu'
import { Seance, Verdict } from './Seance'

interface Question {
  mot: MotImage
  choix: MotImage[]
}

function creer(vus: Set<string>): Question[] {
  const lisibles = melanger(motsLisibles(vus))
  if (lisibles.length < 3) return []
  return lisibles.slice(0, 6).map((mot) => {
    const autres = melanger(MOTS.filter((m) => m.image !== mot.image)).slice(0, 2)
    return { mot, choix: melanger([mot, ...autres]) }
  })
}

function UneQuestion({ q, terminer }: { q: Question; terminer: (ok: boolean) => void }) {
  const [rates, setRates] = useState<string[]>([])
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const premierEssai = useRef(true)

  useEffect(() => {
    parler('Lis le mot, puis touche la bonne image.')
  }, [])

  const toucher = (m: MotImage) => {
    if (verdict === true) return
    if (m === q.mot) {
      setVerdict(true)
      parler(`${ecrit(m.syl)} ! Bravo !`)
      terminer(premierEssai.current)
    } else {
      premierEssai.current = false
      setRates([...rates, m.image])
      parler(`Non, ça, c'est : ${ecrit(m.syl)}. Essaie encore.`)
    }
  }

  return (
    <div className="dv-lis-touche">
      <p className="dv-mot-a-lire">
        <TexteSyllabes syllabes={q.mot.syl} texte={ecrit(q.mot.syl)} />
      </p>
      <div className="dv-images">
        {q.choix.map((m) => (
          <button key={m.image} className="dv-image-choix" disabled={rates.includes(m.image)} onClick={() => toucher(m)}>
            {m.image}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

export function LisTouche({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  return (
    <Seance
      profil={profil}
      exercice="lis-touche"
      titre="Lis et touche"
      icone="👆"
      creerQuestions={() => creer(vus)}
      rendre={(q, terminer) => <UneQuestion q={q} terminer={terminer} />}
      onRetour={onRetour}
    />
  )
}
