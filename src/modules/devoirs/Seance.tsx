import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Profil } from '../../stockage/db'
import { ajouterResultat, noterResultat } from '../../stockage/devoirs'
import { EnQuete } from './epreuves'
import { parler } from '../../ui/parler'
import { jouerEtoiles, jouerFaux, jouerJuste } from '../../ui/bruitages'

interface Props<Q> {
  profil: Profil
  /** Nom de l'exercice dans les résultats. */
  exercice: string
  titre: string
  icone: string
  creerQuestions: () => Q[]
  /** Affiche une question. `terminer(true)` = réussie du premier coup. */
  rendre: (question: Q, terminer: (reussie: boolean) => void) => ReactNode
  onRetour: () => void
}

/** Vrai seulement pour la toute première question de l'exercice. */
const PremiereQuestion = createContext(true)

/**
 * Dit la consigne UNE seule fois, à la première question (jamais répétée ensuite, même après « Encore »).
 * Aux questions suivantes, on dit seulement `suite` : le mot ou la lettre à trouver,
 * quand l'enfant ne peut pas le deviner à l'écran. Sans `suite`, silence.
 */
export function useConsigne(direConsigne: () => void | (() => void), direSuite?: () => void | (() => void)) {
  const premiere = useContext(PremiereQuestion)
  useEffect(() => {
    return premiere ? direConsigne() : direSuite?.()
    // Une question = un composant neuf (voir `key` dans Seance) : on ne parle qu'à son arrivée.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/**
 * Une séance d'exercice : quelques questions à la suite, une étoile
 * par question réussie du premier coup, puis l'écran « Bravo ».
 */
export function Seance<Q>({ profil, exercice, titre, icone, creerQuestions, rendre, onRetour }: Props<Q>) {
  const quete = useContext(EnQuete)
  const [questions, setQuestions] = useState<Q[]>(() => creerQuestions().slice(0, quete?.nombre))
  /** Combien de questions il faut réussir. */
  const [nombre] = useState(questions.length)
  const [index, setIndex] = useState(0)
  const [resultats, setResultats] = useState<boolean[]>([])
  /** L'enfant a touché « Encore » : il connaît déjà la consigne. */
  const [rejoue, setRejoue] = useState(false)
  // Après chaque réponse, on laisse le temps de voir ✅ / ❌ puis on passe à la suite.
  useEffect(() => {
    if (resultats.length !== index + 1) return
    const t = setTimeout(() => {
      if (quete && !resultats[index]) {
        setQuestions([...questions, questions[index]])
        setIndex(index + 1)
      } else if (index + 1 < questions.length) {
        setIndex(index + 1)
      } else if (quete) {
        // C'est une quête : ni étoiles, ni cadeau de devoir.
        void noterResultat({ profilId: profil.id, exercice, reussis: resultats.slice(0, nombre).filter(Boolean).length, total: nombre })
        quete.reussir()
      } else {
        const etoiles = resultats.filter(Boolean).length
        void ajouterResultat({ profilId: profil.id, exercice, reussis: etoiles, total: questions.length })
        setIndex(questions.length)
      }
    }, 1400)
    return () => clearTimeout(t)
  }, [resultats, index, questions, nombre, quete, profil.id, exercice])

  const terminer = (reussie: boolean) => {
    setResultats((r) => (r.length === index ? [...r, reussie] : r))
  }

  const recommencer = () => {
    setRejoue(true)
    setQuestions(creerQuestions())
    setResultats([])
    setIndex(0)
  }

  const fini = index >= questions.length
  const reussies = resultats.filter(Boolean).length
  return (
    <main className="ecran devoirs" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="dv-titre-exercice pancarte"><span aria-hidden>{icone}</span> {titre}</span>
        {quete && <span className="dv-demandeur" aria-hidden>{quete.image}</span>}
        <div className="dv-points" aria-hidden>
          {quete ? Array.from({ length: nombre }, (_, i) => <span key={i} className={'dv-point' + (i < reussies ? ' reussi' : '')} />) : questions.map((_, i) => (
            <span key={i} className={'dv-point' + (i < resultats.length ? (resultats[i] ? ' reussi' : ' rate') : '') + (i === index ? ' actuel' : '')} />
          ))}
        </div>
      </header>
      {questions.length === 0 ? (
        <PasAssezDeSons />
      ) : fini ? (
        <FinSeance prenom={profil.prenom} etoiles={resultats.filter(Boolean).length} total={questions.length} onEncore={recommencer} onRetour={onRetour} />
      ) : (
        <div className="dv-question" key={index}>
          <PremiereQuestion.Provider value={index === 0 && !rejoue}>
            {rendre(questions[index], terminer)}
          </PremiereQuestion.Provider>
        </div>
      )}
    </main>
  )
}

export function FinSeance({ prenom, etoiles, total, onEncore, onRetour }: { prenom: string; etoiles: number; total: number; onEncore: () => void; onRetour: () => void }) {
  useEffect(() => {
    // Une petite note par étoile, au rythme de leur apparition.
    if (etoiles > 0) jouerEtoiles(etoiles, 0.15)
  }, [etoiles])
  useEffect(() => {
    parler(etoiles === total ? `Bravo ${prenom} ! Tout est juste !` : `Bravo ${prenom} ! Tu as gagné ${etoiles} étoile${etoiles > 1 ? 's' : ''}.`)
  }, [prenom, etoiles, total])
  return (
    <div className="dv-fin">
      <h1>Bravo {prenom} !</h1>
      <div className="dv-etoiles" aria-label={`${etoiles} étoiles sur ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < etoiles ? 'gagnee' : 'vide'} style={{ animationDelay: `${i * 0.15}s` }}>⭐</span>
        ))}
      </div>
      <div className="dv-fin-boutons">
        <button className="dv-gros-bouton vert" onClick={onEncore}>🔁 Encore</button>
        <button className="dv-gros-bouton" onClick={onRetour}>🏠 Retour</button>
      </div>
    </div>
  )
}

export function PasAssezDeSons() {
  return (
    <div className="dv-vide">
      <span aria-hidden>🔒</span>
      <p>Pas encore assez de sons pour cet exercice.</p>
      <p className="dv-petit">Les parents peuvent cocher les sons vus à l'école dans l'espace parent.</p>
    </div>
  )
}

/** Gros signe ✅ / ❌ qui apparaît après une réponse. */
export function Verdict({ bon }: { bon: boolean | null }) {
  useEffect(() => {
    if (bon === true) jouerJuste()
    else if (bon === false) jouerFaux()
  }, [bon])
  if (bon === null) return null
  return <div className={'dv-verdict' + (bon ? ' bon' : ' faux')} aria-hidden>{bon ? '✅' : '❌'}</div>
}
