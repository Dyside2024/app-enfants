import { melanger, type Niveau } from './jeux'

/*
 * Les questions du jeu des ballons : que montre la pancarte, et quels nombres portent les ballons.
 */

export const NB_QUESTIONS = 10
/** Un seul fruit par dessin (pas de 🍒 : on y voit deux cerises, donc on compte mal). */
const FRUITS = ['🍎', '🍓', '🍌', '🍐', '🍊', '🍋']
/** Niveau 2 : jamais plus de 6 fruits à compter. */
const MAX_FRUITS = 6
/** À ces questions-là, on éclate toute une suite de nombres dans l'ordre. */
const SUITES = [3, 7]

export interface Question {
  sorte: 'nombre' | 'fruits' | 'calcul' | 'suite'
  /** Ce qui est montré en haut (un nombre, un fruit à répéter ou un calcul). */
  montre: string
  /** Ce que la voix demande quand on touche le haut-parleur (rien pour une suite). */
  dit: string
  /** Le ou les ballons à éclater, dans l'ordre. */
  reponses: number[]
  /** Les nombres écrits sur les ballons (les réponses comprises). */
  ballons: number[]
  /** Niveau 1 : les ballons montrent des points au lieu de chiffres. */
  points: boolean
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

function creerSuite(niveau: Niveau): Question {
  const longueur = niveau === 1 ? 4 : 5
  const debut = hasard(1, [5, MAX_FRUITS, 10][niveau - 1] - longueur + 1)
  const reponses = Array.from({ length: longueur }, (_, i) => debut + i)
  return { sorte: 'suite', montre: '', dit: '', reponses, ballons: melanger(reponses), points: niveau === 1 }
}

function creerQuestion(niveau: Niveau): Question {
  if (niveau === 1) {
    const n = hasard(1, 5)
    return { sorte: 'nombre', montre: String(n), dit: `Éclate le ballon avec ${n} point${n > 1 ? 's' : ''}.`, reponses: [n], ballons: proposer(n, 1, 5), points: true }
  }
  if (niveau === 2) {
    const n = hasard(1, MAX_FRUITS)
    return { sorte: 'fruits', montre: FRUITS[hasard(0, FRUITS.length - 1)], dit: 'Combien y en a-t-il ? Éclate le bon ballon.', reponses: [n], ballons: proposer(n, 1, MAX_FRUITS), points: false }
  }
  const a = hasard(1, 9)
  const b = hasard(1, 10 - a)
  return { sorte: 'calcul', montre: `${a} + ${b}`, dit: `${a} plus ${b}, ça fait combien ?`, reponses: [a + b], ballons: proposer(a + b, 2, 10), points: false }
}

export function creerPartie(niveau: Niveau): Question[] {
  const questions: Question[] = []
  while (questions.length < NB_QUESTIONS) {
    const q = SUITES.includes(questions.length) ? creerSuite(niveau) : creerQuestion(niveau)
    // Jamais deux fois de suite la même réponse.
    if (q.sorte === 'suite' || q.reponses[0] !== questions.at(-1)?.reponses[0]) questions.push(q)
  }
  return questions
}
