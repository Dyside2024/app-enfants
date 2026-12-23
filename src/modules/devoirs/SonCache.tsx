import { useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { auHasard, ecrit, entendDans, MOTS, SONS, type MotImage, type Son } from './contenu'
import { Seance, useConsigne, Verdict } from './Seance'

interface Question {
  son: Son
  mot: MotImage
  oui: boolean
}

function creer(vus: Set<string>): Question[] {
  const sons = SONS.filter((s) => s.consigne && vus.has(s.id))
  if (sons.length === 0) return []
  const questions: Question[] = []
  for (let i = 0; i < 6; i++) {
    const son = auHasard(sons)
    const avec = MOTS.filter((m) => entendDans(m.syl).has(son.id))
    const sans = MOTS.filter((m) => !entendDans(m.syl).has(son.id))
    let oui = Math.random() < 0.5
    if (avec.length === 0) oui = false
    const mot = auHasard(oui ? avec : sans)
    questions.push({ son, mot, oui })
  }
  return questions
}

function UneQuestion({ q, terminer }: { q: Question; terminer: (ok: boolean) => void }) {
  const [repondu, setRepondu] = useState<boolean | null>(null)
  const mot = ecrit(q.mot.syl)
  const consigne = `Est-ce que tu entends ${q.son.consigne} dans le mot ${mot} ?`

  // Ensuite, juste le mot : le son à chercher est écrit dans la bulle.
  useConsigne(() => parler(consigne), () => parler(mot))

  const repondre = (oui: boolean) => {
    if (repondu !== null) return
    const bon = oui === q.oui
    setRepondu(bon)
    const explication = q.oui ? `Oui, on entend ${q.son.id} dans ${mot}.` : `Non, on n'entend pas ${q.son.id} dans ${mot}.`
    parler((bon ? 'Bravo ! ' : '') + explication)
    terminer(bon)
  }

  return (
    <div className="dv-son-cache">
      <button className="dv-bulle-son" onClick={() => parler(consigne)} aria-label="Réécouter la consigne">
        {q.son.id}
        <span className="dv-haut-parleur" aria-hidden>🔊</span>
      </button>
      <button className="dv-grande-image" onClick={() => parler(mot)} aria-label={mot}>
        {q.mot.image}
      </button>
      <div className="dv-oui-non">
        <button className="dv-gros-bouton vert" onClick={() => repondre(true)} disabled={repondu !== null}>👂 Oui</button>
        <button className="dv-gros-bouton rouge" onClick={() => repondre(false)} disabled={repondu !== null}>🙉 Non</button>
      </div>
      <Verdict bon={repondu} />
    </div>
  )
}

export function SonCache({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  return (
    <Seance
      profil={profil}
      exercice="son-cache"
      titre="Le son caché"
      icone="👂"
      creerQuestions={() => creer(vus)}
      rendre={(q, terminer) => <UneQuestion q={q} terminer={terminer} />}
      onRetour={onRetour}
    />
  )
}
