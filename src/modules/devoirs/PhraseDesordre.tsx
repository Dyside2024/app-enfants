import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { TexteSyllabes } from '../histoires/TexteSyllabes'
import { ecrit, melanger, PHRASES, phraseLisible } from './contenu'
import { Seance, useConsigne, Verdict } from './Seance'

interface Mot {
  n: number
  syl: string
}

function creer(vus: Set<string>): string[] {
  return melanger(PHRASES.filter((p) => phraseLisible(p, vus))).slice(0, 4)
}

function melangerMots(mots: Mot[]): Mot[] {
  for (let essai = 0; essai < 10; essai++) {
    const m = melanger(mots)
    if (m.some((x, i) => x.n !== i)) return m
  }
  return [...mots].reverse()
}

function UneQuestion({ phrase, terminer }: { phrase: string; terminer: (ok: boolean) => void }) {
  const [reserve, setReserve] = useState<Mot[]>(() => melangerMots(phrase.split(/\s+/).map((syl, n) => ({ n, syl }))))
  const [reponse, setReponse] = useState<Mot[]>([])
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const premierEssai = useRef(true)
  // Sorti juste après une erreur : rien ne doit se passer après.
  const encore = useRef(0)
  useEffect(() => () => clearTimeout(encore.current), [])
  const texte = ecrit(phrase)

  useConsigne(() => parler('Remets les mots dans l’ordre pour faire une phrase.'))

  const placer = (m: Mot) => {
    if (verdict !== null) return
    const nouvelleReponse = [...reponse, m]
    const nouvelleReserve = reserve.filter((x) => x !== m)
    setReponse(nouvelleReponse)
    setReserve(nouvelleReserve)
    if (nouvelleReserve.length > 0) return
    // Deux mots identiques (« la… la ») peuvent s'échanger : on compare le texte.
    const juste = nouvelleReponse.map((x) => x.syl).join(' ') === phrase
    setVerdict(juste)
    if (juste) {
      parler(`${texte} Bravo !`)
      terminer(premierEssai.current)
    } else {
      premierEssai.current = false
      parler('Presque ! Essaie encore.')
      encore.current = window.setTimeout(() => {
        setReserve(melangerMots(nouvelleReponse))
        setReponse([])
        setVerdict(null)
      }, 1600)
    }
  }

  const enlever = (m: Mot) => {
    if (verdict !== null) return
    setReponse(reponse.filter((x) => x !== m))
    setReserve([...reserve, m])
  }

  return (
    <div className="dv-phrase">
      <div className="dv-ligne-reponse">
        {reponse.map((m) => (
          <button key={m.n} className="dv-etiquette placee" onClick={() => enlever(m)}>
            <TexteSyllabes syllabes={m.syl} texte={ecrit(m.syl)} />
          </button>
        ))}
        {reponse.length === 0 && <span className="dv-indice" aria-hidden>👇</span>}
      </div>
      <div className="dv-reserve">
        {reserve.map((m) => (
          <button key={m.n} className="dv-etiquette" onClick={() => placer(m)}>
            <TexteSyllabes syllabes={m.syl} texte={ecrit(m.syl)} />
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

export function PhraseDesordre({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  return (
    <Seance
      profil={profil}
      exercice="phrase"
      titre="Phrase en désordre"
      icone="🔀"
      creerQuestions={() => creer(vus)}
      rendre={(p, terminer) => <UneQuestion phrase={p} terminer={terminer} />}
      onRetour={onRetour}
    />
  )
}
