import { useEffect, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler, taire } from '../../ui/parler'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { jouerFaux, jouerPop } from './sons'

const NB_QUESTIONS = 10
const COULEURS = ['#e8506a', '#3a8ee6', '#f5c518', '#2fb380', '#8e6cef', '#f0803c']
/** Un seul fruit par dessin (pas de 🍒 : on y voit deux cerises, donc on compte mal). */
const FRUITS = ['🍎', '🍓', '🍌', '🍐', '🍊', '🍋']
/** Niveau 2 : jamais plus de 6 fruits à compter. */
const MAX_FRUITS = 6

interface Question {
  /** Ce qui est montré en haut (un nombre, des fruits ou un calcul). */
  montre: string
  /** Ce que la voix demande. */
  dit: string
  reponse: number
  /** Les nombres écrits sur les ballons (la réponse comprise). */
  ballons: number[]
  /** Niveau 1 : les ballons montrent des points au lieu de chiffres. */
  points: boolean
}

const CONSIGNES: Record<Niveau, string> = {
  1: 'Regarde le chiffre en haut, et éclate le ballon qui a le même nombre de points.',
  2: 'Compte les fruits en haut, et éclate le ballon avec le bon nombre.',
  3: 'Calcule, et éclate le ballon avec le bon résultat.',
}

const hasard = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

function proposer(reponse: number, min: number, max: number): number[] {
  const autres = new Set<number>()
  while (autres.size < 3) {
    const n = hasard(min, max)
    if (n !== reponse) autres.add(n)
  }
  return melanger([reponse, ...autres])
}

function creerQuestion(niveau: Niveau): Question {
  if (niveau === 1) {
    const n = hasard(1, 5)
    return { montre: String(n), dit: `Éclate le ballon avec ${n} point${n > 1 ? 's' : ''}.`, reponse: n, ballons: proposer(n, 1, 5), points: true }
  }
  if (niveau === 2) {
    const n = hasard(1, MAX_FRUITS)
    const fruit = FRUITS[hasard(0, FRUITS.length - 1)]
    return { montre: fruit.repeat(n), dit: 'Combien y en a-t-il ? Éclate le bon ballon.', reponse: n, ballons: proposer(n, 1, MAX_FRUITS), points: false }
  }
  const a = hasard(1, 9)
  const b = hasard(1, 10 - a)
  return { montre: `${a} + ${b}`, dit: `${a} plus ${b}, ça fait combien ?`, reponse: a + b, ballons: proposer(a + b, 2, 10), points: false }
}

function creerPartie(niveau: Niveau): Question[] {
  const questions: Question[] = []
  while (questions.length < NB_QUESTIONS) {
    const q = creerQuestion(niveau)
    // Jamais deux fois de suite la même réponse.
    if (q.reponse !== questions.at(-1)?.reponse) questions.push(q)
  }
  return questions
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Des ballons montent : il faut éclater celui qui porte la bonne réponse. */
export function Ballons({ profil, jeu, niveau, onRetour }: Props) {
  const [questions, setQuestions] = useState(() => creerPartie(niveau))
  const [index, setIndex] = useState(0)
  const [reussis, setReussis] = useState(0)
  const [erreur, setErreur] = useState(false)
  const [eclate, setEclate] = useState<number | null>(null)
  const [secoue, setSecoue] = useState<number | null>(null)

  const fini = index >= questions.length
  const q = questions[index]

  // La consigne n'est dite qu'une fois, au début de la partie.
  // Le bouton 🔊 permet de réentendre la question en cours.
  useEffect(() => {
    parler(CONSIGNES[niveau])
  }, [questions, niveau])

  // Après un bon ballon : on laisse voir l'explosion puis question suivante.
  useEffect(() => {
    if (eclate === null) return
    const t = setTimeout(() => {
      setEclate(null)
      setErreur(false)
      setIndex((i) => i + 1)
    }, 1000)
    return () => clearTimeout(t)
  }, [eclate])

  const toucher = (i: number) => {
    if (eclate !== null) return
    if (q.ballons[i] === q.reponse) {
      setEclate(i)
      if (!erreur) setReussis((r) => r + 1)
      taire()
      jouerPop()
    } else {
      setErreur(true)
      setSecoue(i)
      jouerFaux()
      parler(niveau === 1 ? `Celui-là a ${q.ballons[i]} point${q.ballons[i] > 1 ? 's' : ''}.` : `Celui-là, c'est ${q.ballons[i]}.`)
      setTimeout(() => setSecoue(null), 500)
    }
  }

  const recommencer = () => {
    setQuestions(creerPartie(niveau))
    setIndex(0)
    setReussis(0)
    setErreur(false)
  }

  // Plus lent pour les petits.
  const duree = niveau === 1 ? 11 : 8

  return (
    <main className="ecran jeux jx-ciel" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>🎈 {Math.min(index + 1, NB_QUESTIONS)} / {NB_QUESTIONS}</BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={reussis}
          message={`Tu as trouvé ${reussis} ballon${reussis > 1 ? 's' : ''} du premier coup.`}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <>
          <button className={'jx-question' + (q.montre.length > 12 ? ' longue' : '')} onClick={() => parler(q.dit)} aria-label={q.dit}>
            <span>{q.montre}</span> <span className="jx-reecouter" aria-hidden>🔊</span>
          </button>
          <div className="jx-zone-ballons" key={index}>
            {q.ballons.map((n, i) => (
              <button
                key={i}
                className={'jx-ballon' + (eclate === i ? ' eclate' : '') + (secoue === i ? ' secoue' : '')}
                style={{
                  '--couleur-ballon': COULEURS[(index + i) % COULEURS.length],
                  left: `${4 + i * 24}%`,
                  animationDuration: `${duree + (i % 2) * 1.5}s`,
                  animationDelay: `${-((i * 0.37 + 0.15) % 1) * duree * 0.6}s`,
                } as React.CSSProperties}
                onClick={() => toucher(i)}
                aria-label={String(n)}
              >
                {eclate === i ? <Eclats /> : q.points ? <Points n={n} /> : <span className="jx-ballon-nombre">{n}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  )
}

/** Les morceaux de caoutchouc qui s'envolent quand le ballon éclate. */
function Eclats() {
  return (
    <span className="jx-eclats" aria-hidden>
      <span className="jx-eclair" />
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="jx-eclat" style={{ '--angle': `${i * 36 + (i % 3) * 9}deg`, '--distance': `${9 + (i % 4) * 3}vmin` } as React.CSSProperties} />
      ))}
    </span>
  )
}

/** Les points d'un dé (1 à 5). */
function Points({ n }: { n: number }) {
  const places: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [[30, 30], [70, 70]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[30, 30], [70, 30], [30, 70], [70, 70]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  }
  return (
    <svg className="jx-points" viewBox="0 0 100 100" aria-hidden>
      {places[n].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="11" fill="white" />
      ))}
    </svg>
  )
}
