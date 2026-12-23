/**
 * Maths du CP : nombres, calcul, problèmes.
 * Repères : programme du cycle 2 (2025, annexe maths) et repères annuels de progression.
 * La difficulté suit l'année scolaire (voir plafondDuMoment) : jusqu'à 10 en septembre,
 * jusqu'à 100 en fin d'année.
 */
import { useMemo, type ReactNode } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { melanger } from './contenu'
import { Seance, Verdict } from './Seance'
import { Consigne, useReponse } from './Maternelle'
import { plafondDuMoment } from './exercicesMaths'
import problemesJson from '../../../content/devoirs/problemes.json'
import './maths.css'

type Props = { profil: Profil; onRetour: () => void }
const N = 6

/** Un nombre entier entre min et max (compris). */
const entre = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

/** 4 réponses possibles autour de la bonne, avec les erreurs les plus courantes (±1, ±10, chiffres inversés). */
function choixAutour(bon: number, max: number, exclure: number[] = []): number[] {
  const pieges = [bon - 1, bon + 1, bon - 10, bon + 10]
  const inverse = Number(String(bon).split('').reverse().join(''))
  if (bon >= 12 && bon % 10 !== 0 && inverse !== bon) pieges.push(inverse, inverse)
  const proches = [bon - 2, bon + 2, bon - 3, bon + 3]
  const valides = (l: number[]) => l.filter((n) => n >= 0 && n <= Math.max(max, bon + 3) && n !== bon && !exclure.includes(n))
  const autres = [...new Set([...melanger(valides(pieges)), ...melanger(valides(proches))])].slice(0, 3)
  return melanger([bon, ...autres])
}

/** Les boutons de réponse (des nombres). */
function ChoixNombres({ choix, bon, rates, repondre, direSiJuste }: {
  choix: number[]
  bon: number
  rates: number[]
  repondre: (i: number, juste: boolean, siJuste: string, siFaux: string) => void
  direSiJuste?: string
}) {
  return (
    <div className="dv-images">
      {choix.map((n, i) => (
        <button key={n} className="dv-image-choix gs-chiffre" disabled={rates.includes(i)}
          onClick={() => repondre(i, n === bon, direSiJuste ?? 'Oui, bravo !', 'Non. Essaie encore.')}>
          {n}
        </button>
      ))}
    </div>
  )
}

/** Une opération écrite en grand (« 7 + 5 = ? »), lue quand on la touche. */
function Operation({ texte, dit, reponse }: { texte: string; dit: string; reponse: number | null }) {
  return (
    <button className="m-operation" onClick={() => parler(dit)} aria-label={dit}>
      {texte} = <span className="gs-mystere">{reponse ?? '?'}</span>
    </button>
  )
}

/** Des cubes : barres de 10 (dizaines) et cubes seuls (unités). */
function Cubes({ n }: { n: number }) {
  const dizaines = Math.floor(n / 10)
  const unites = n % 10
  return (
    <div className="m-cubes" aria-hidden>
      {Array.from({ length: dizaines }, (_, d) => (
        <div key={d} className="m-barre">{Array.from({ length: 10 }, (_, i) => <span key={i} />)}</div>
      ))}
      {unites > 0 && (
        <div className="m-unites">{Array.from({ length: unites }, (_, i) => <span key={i} />)}</div>
      )}
    </div>
  )
}

/** La boîte de 10 : n cases pleines, le reste vide. */
function BoiteDe10({ n, objet = '🔴' }: { n: number; objet?: string }) {
  return (
    <div className="m-boite" aria-hidden>
      {Array.from({ length: 10 }, (_, i) => <span key={i}>{i < n ? objet : ''}</span>)}
    </div>
  )
}

function Tas({ n, objet, effaces = 0 }: { n: number; objet: string; effaces?: number }) {
  return (
    <div className="gs-tas m-tas" aria-hidden>
      {Array.from({ length: n }, (_, i) => <span key={i} className={i >= n - effaces ? 'm-efface' : ''}>{objet}</span>)}
    </div>
  )
}

// 1. Combien de cubes ? ---------------------------------------------------------

function Denombrer({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  return (
    <Seance profil={profil} exercice="cp-denombrer" titre="Combien de cubes ?" icone="🧊" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, () => entre(max <= 10 ? 1 : max <= 20 ? 5 : 11, max))}
      rendre={(n, terminer) => <QuestionDenombrer n={n} max={max} terminer={terminer} />}
    />
  )
}

function QuestionDenombrer({ n, max, terminer }: { n: number; max: number; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const choix = useMemo(() => choixAutour(n, max), [n, max])
  return (
    <div className="dv-son-cache">
      <Consigne texte={n >= 10 ? 'Combien y a-t-il de cubes ? Une barre, c’est 10 cubes.' : 'Combien y a-t-il de cubes ?'} />
      <Cubes n={n} />
      <ChoixNombres choix={choix} bon={n} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

// 2 et 3. Additions, soustractions --------------------------------------------

interface Calcul { a: number; b: number; signe: '+' | '-' }

function additions(max: number): Calcul[] {
  return Array.from({ length: N }, (_, i) => {
    if (max <= 10) {
      const total = entre(2, 10)
      const a = entre(1, total - 1)
      return { a, b: total - a, signe: '+' as const }
    }
    if (max <= 20 || i < 3) {
      // Jusqu'à 20, souvent en passant par 10 (8 + 5, 10 + 6…).
      const a = entre(2, 10)
      return { a, b: entre(1, Math.min(10, 20 - a)), signe: '+' as const }
    }
    // Plus tard : dizaines et unités, sans retenue (30 + 4, 42 + 5, 20 + 30, 37 + 10).
    const sorte = i % 3
    if (sorte === 0) {
      const d = entre(1, Math.floor(max / 10) - 1) * 10
      return { a: d, b: entre(1, 9), signe: '+' as const }
    }
    if (sorte === 1) {
      const a = entre(1, Math.floor(max / 10) - 1) * 10
      return { a, b: entre(1, Math.floor((max - a) / 10)) * 10, signe: '+' as const }
    }
    const a = entre(11, max - 10)
    return { a, b: 10, signe: '+' as const }
  })
}

function soustractions(max: number): Calcul[] {
  return Array.from({ length: N }, (_, i) => {
    if (max <= 10) {
      const a = entre(2, 10)
      return { a, b: entre(1, a - 1), signe: '-' as const }
    }
    if (max <= 20 || i < 3) {
      const a = entre(5, 20)
      return { a, b: entre(1, Math.min(9, a - 1)), signe: '-' as const }
    }
    // Plus tard : sans retenue (47 - 5, 50 - 20, 36 - 10).
    const sorte = i % 3
    if (sorte === 0) {
      const a = entre(2, Math.floor((max - 1) / 10)) * 10 + entre(1, 9)
      return { a, b: entre(1, a % 10), signe: '-' as const }
    }
    if (sorte === 1) {
      const a = entre(2, Math.floor(max / 10)) * 10
      return { a, b: entre(1, a / 10 - 1) * 10, signe: '-' as const }
    }
    return { a: entre(11, max), b: 10, signe: '-' as const }
  })
}

function QuestionCalcul({ q, max, terminer }: { q: Calcul; max: number; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = q.signe === '+' ? q.a + q.b : q.a - q.b
  const choix = useMemo(() => choixAutour(bon, max), [bon, max])
  const dit = `${q.a} ${q.signe === '+' ? 'plus' : 'moins'} ${q.b}`
  return (
    <div className="dv-son-cache">
      <Consigne texte="Combien ça fait ?" />
      <Operation texte={`${q.a} ${q.signe === '+' ? '+' : '−'} ${q.b}`} dit={dit} reponse={verdict ? bon : null} />
      {/* Pas de boules à compter pour les additions (demande du 21/12). */}
      {q.signe === '-' && q.a <= 10 && (
        <div className="gs-paniers"><Tas n={q.a} objet="🔵" effaces={q.b} /></div>
      )}
      <ChoixNombres choix={choix} bon={bon} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

function Additions({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  return (
    <Seance profil={profil} exercice="cp-additions" titre="Additions" icone="➕" onRetour={onRetour}
      creerQuestions={() => additions(max)}
      rendre={(q, terminer) => <QuestionCalcul q={q} max={max} terminer={terminer} />}
    />
  )
}

function Soustractions({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  return (
    <Seance profil={profil} exercice="cp-soustractions" titre="Soustractions" icone="➖" onRetour={onRetour}
      creerQuestions={() => soustractions(max)}
      rendre={(q, terminer) => <QuestionCalcul q={q} max={max} terminer={terminer} />}
    />
  )
}

// 4. Faire 10 ----------------------------------------------------------------------

function Faire10({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="cp-faire-10" titre="Faire 10" icone="🔟" onRetour={onRetour}
      creerQuestions={() => melanger([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, N)}
      rendre={(n, terminer) => <QuestionFaire10 n={n} terminer={terminer} />}
    />
  )
}

function QuestionFaire10({ n, terminer }: { n: number; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = 10 - n
  const choix = useMemo(() => choixAutour(bon, 10), [bon])
  return (
    <div className="dv-son-cache">
      <Consigne texte="Combien faut-il en ajouter pour faire 10 ?" />
      <BoiteDe10 n={verdict ? 10 : n} />
      <button className="m-operation" onClick={() => parler(`${n} plus combien font 10 ?`)} aria-label={`${n} plus combien font 10 ?`}>
        {n} + <span className="gs-mystere">{verdict ? bon : '?'}</span> = 10
      </button>
      <ChoixNombres choix={choix} bon={bon} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

// 5. Le plus grand ---------------------------------------------------------------------

interface Comparaison { nombres: number[]; plusGrand: boolean }

function Comparer({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  return (
    <Seance profil={profil} exercice="cp-comparer" titre="Le plus grand" icone="⚖️" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, (_, i) => {
        const a = entre(max <= 10 ? 1 : 10, max)
        const inverse = Number(String(a).split('').reverse().join(''))
        // Le piège classique : 34 et 43.
        let b = a >= 12 && inverse !== a && inverse <= max && i % 2 === 0 ? inverse : entre(max <= 10 ? 0 : 10, max)
        while (b === a) b = entre(0, max)
        const nombres = [a, b]
        if (max > 20 && i >= 3) {
          let c = entre(10, max)
          while (nombres.includes(c)) c = entre(10, max)
          nombres.push(c)
        }
        return { nombres: melanger(nombres), plusGrand: i % 2 === 0 }
      })}
      rendre={(q, terminer) => <QuestionComparer q={q} terminer={terminer} />}
    />
  )
}

function QuestionComparer({ q, terminer }: { q: Comparaison; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = q.plusGrand ? Math.max(...q.nombres) : Math.min(...q.nombres)
  return (
    <div className="dv-son-cache">
      <Consigne texte={q.plusGrand ? 'Touche le plus grand nombre.' : 'Touche le plus petit nombre.'} />
      <p className="m-question">{q.plusGrand ? 'Le plus grand ?' : 'Le plus petit ?'}</p>
      <div className="dv-images">
        {q.nombres.map((n, i) => (
          <button key={n} className="dv-image-choix gs-chiffre m-grand-chiffre" disabled={rates.includes(i)}
            onClick={() => repondre(i, n === bon, 'Oui, bravo !', 'Non. Regarde bien les dizaines.')}>
            {n}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// 6. Le nombre caché ---------------------------------------------------------------------

interface Suite { nombres: number[]; cache: number }

function NombreCache({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  return (
    <Seance profil={profil} exercice="cp-suite" titre="Le nombre caché" icone="🔢" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, (_, i) => {
        // On compte de 1 en 1, parfois à l'envers, et de 10 en 10 à partir de 59.
        const pas = max > 20 && i === 5 ? 10 : max > 10 && i === 4 ? -1 : 1
        const longueur = 5
        const etendue = Math.abs(pas) * (longueur - 1)
        let depart = pas === 10 ? entre(0, 9) + 10 * entre(0, Math.floor((max - etendue - 9) / 10)) : entre(0, max - etendue)
        if (pas < 0) depart += etendue
        const nombres = Array.from({ length: longueur }, (_, k) => depart + k * pas)
        return { nombres, cache: entre(1, longueur - 1) }
      })}
      rendre={(q, terminer) => <QuestionSuite q={q} max={max} terminer={terminer} />}
    />
  )
}

function QuestionSuite({ q, max, terminer }: { q: Suite; max: number; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = q.nombres[q.cache]
  const choix = useMemo(() => choixAutour(bon, max, q.nombres), [bon, max, q.nombres])
  return (
    <div className="dv-son-cache">
      <Consigne texte="Quel nombre est caché ?" />
      <div className="m-file">
        {q.nombres.map((n, i) =>
          i === q.cache ? <span key={i} className="gs-mystere">{verdict ? n : '?'}</span> : <span key={i}>{n}</span>,
        )}
      </div>
      <ChoixNombres choix={choix} bon={bon} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

// 7. Doubles et moitiés -------------------------------------------------------------------

interface Double { n: number; moitie: boolean }

function Doubles({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  const plusGrand = max <= 10 ? 5 : 10
  return (
    <Seance profil={profil} exercice="cp-doubles" titre="Doubles et moitiés" icone="👯" onRetour={onRetour}
      creerQuestions={() => melanger(Array.from({ length: plusGrand }, (_, k) => k + 1)).slice(0, N).map((n, i) => ({
        n,
        // Les moitiés viennent après les doubles (à partir de la période 2).
        moitie: max > 10 && i % 2 === 1,
      }))}
      rendre={(q, terminer) => <QuestionDouble q={q} terminer={terminer} />}
    />
  )
}

function QuestionDouble({ q, terminer }: { q: Double; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const total = q.n * 2
  const bon = q.moitie ? q.n : total
  const choix = useMemo(() => choixAutour(bon, 20), [bon])
  return (
    <div className="dv-son-cache">
      <Consigne texte={q.moitie ? `La moitié de ${total}, c’est combien ?` : `Le double de ${q.n}, c’est combien ?`} />
      {q.moitie ? (
        <>
          <p className="m-question">La moitié de {total}</p>
          <div className="gs-paniers">
            {verdict ? <><Tas n={q.n} objet="🍪" /><span className="gs-plus">|</span><Tas n={q.n} objet="🍪" /></> : <Tas n={total} objet="🍪" />}
          </div>
        </>
      ) : (
        <>
          <Operation texte={`${q.n} + ${q.n}`} dit={`${q.n} plus ${q.n}`} reponse={verdict ? total : null} />
          <div className="gs-paniers"><Tas n={q.n} objet="🍪" /><span className="gs-plus">+</span><Tas n={q.n} objet="🍪" /></div>
        </>
      )}
      <ChoixNombres choix={choix} bon={bon} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

// 8. Petits problèmes -------------------------------------------------------------------

interface ModeleProbleme {
  id: string
  type: 'plus' | 'moins' | 'complement'
  decor: string
  objet: string
  objet2?: string
  phrases: string[]
  b1?: string
}

const PROBLEMES = problemesJson.problemes as ModeleProbleme[]

interface Probleme { modele: ModeleProbleme; a: number; b: number }

function phrasesDe({ modele, a, b }: Probleme): string[] {
  return modele.phrases.map((p) => (b === 1 && p.includes('{b}') && modele.b1 ? modele.b1 : p.replace('{a}', String(a)).replace('{b}', String(b))))
}

function Problemes({ profil, onRetour }: Props) {
  const max = plafondDuMoment()
  const plafond = max <= 10 ? 10 : 15
  return (
    <Seance profil={profil} exercice="cp-problemes" titre="Petits problèmes" icone="🧺" onRetour={onRetour}
      creerQuestions={() => melanger(PROBLEMES).slice(0, N).map((modele) => {
        if (modele.type === 'complement') return { modele, a: entre(2, 9), b: 0 }
        if (modele.type === 'plus') {
          const a = entre(2, Math.min(9, plafond - 1))
          return { modele, a, b: entre(1, Math.min(9, plafond - a)) }
        }
        const a = entre(3, plafond)
        return { modele, a, b: entre(1, Math.min(9, a - 1)) }
      })}
      rendre={(q, terminer) => <QuestionProbleme q={q} terminer={terminer} />}
    />
  )
}

function QuestionProbleme({ q, terminer }: { q: Probleme; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const { modele, a, b } = q
  const bon = modele.type === 'plus' ? a + b : modele.type === 'moins' ? a - b : 10 - a
  const choix = useMemo(() => choixAutour(bon, 20), [bon])
  const phrases = phrasesDe(q)
  let image: ReactNode
  if (modele.type === 'plus') {
    image = <div className="gs-paniers"><Tas n={a} objet={modele.objet} /><span className="gs-plus">+</span><Tas n={b} objet={modele.objet2 ?? modele.objet} /></div>
  } else if (modele.type === 'moins') {
    image = <div className="gs-paniers"><Tas n={a} objet={modele.objet} effaces={b} /></div>
  } else {
    image = <BoiteDe10 n={verdict ? 10 : a} objet={modele.objet} />
  }
  return (
    <div className="dv-son-cache">
      {/* L'énoncé change à chaque question : c'est l'exercice lui-même, on le lit une fois. */}
      <Consigne texte={phrases.join(' ')} suite={phrases.join(' ')} />
      <div className="m-enonce">
        <span className="m-decor" aria-hidden>{modele.decor}</span>
        <p>{phrases.map((p, i) => <span key={i}>{p} </span>)}</p>
      </div>
      {image}
      <ChoixNombres choix={choix} bon={bon} rates={rates} repondre={repondre} />
      <Verdict bon={verdict} />
    </div>
  )
}

// La liste -------------------------------------------------------------------------------

const COMPOSANTS: Record<string, (p: Props) => ReactNode> = {
  'cp-denombrer': Denombrer,
  'cp-additions': Additions,
  'cp-soustractions': Soustractions,
  'cp-faire-10': Faire10,
  'cp-comparer': Comparer,
  'cp-suite': NombreCache,
  'cp-doubles': Doubles,
  'cp-problemes': Problemes,
}

/** Ouvre l'exercice de maths demandé. */
export function ExerciceMaths({ id, profil, onRetour }: Props & { id: string }) {
  const Composant = COMPOSANTS[id]
  return Composant ? <Composant profil={profil} onRetour={onRetour} /> : null
}
