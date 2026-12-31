/**
 * Devoirs de grande section (sans lecture) : tout passe par la voix et les images.
 * Repères : programme de l'école maternelle 2025 (conscience phonologique,
 * lettres, nombres jusqu'à 10, formes, suites).
 */
import { useContext, useMemo, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { auHasard, ecrit, melanger, MOTS, rime, sonsEntendus, type MotImage } from './contenu'
import { EnQuete } from './epreuves'
import { Seance, useConsigne, Verdict } from './Seance'
import tambourJson from '../../../content/devoirs/tambour.json'

const MOTS_TAMBOUR: MotImage[] = tambourJson.mots

type Props = { profil: Profil; onRetour: () => void }
const N = 6

/** Une question : une consigne dite, une image à écouter, des réponses à toucher. */
export function useReponse(terminer: (ok: boolean) => void) {
  const [rates, setRates] = useState<number[]>([])
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const premier = useRef(true)
  const repondre = (i: number, juste: boolean, direSiJuste: string, direSiFaux: string) => {
    if (verdict === true) return
    if (juste) {
      setVerdict(true)
      parler(direSiJuste)
      terminer(premier.current)
    } else {
      premier.current = false
      setRates((r) => [...r, i])
      parler(direSiFaux)
    }
  }
  return { rates, verdict, repondre }
}

/**
 * La consigne, dite une seule fois au début de l'exercice ; le bouton 🔊 la redit si l'enfant le demande.
 * `suite` : ce qu'on dit aux questions suivantes (juste le mot ou la lettre), sinon rien.
 */
export function Consigne({ texte, suite }: { texte: string; suite?: string }) {
  useConsigne(() => parler(texte), suite ? () => parler(suite) : undefined)
  return (
    <button className="dv-ecouter" onClick={() => parler(texte)} aria-label="Réécouter">🔊</button>
  )
}

const dit = (m: MotImage) => ecrit(m.syl)

// 1. Le tambour des syllabes ------------------------------------------------

/** 6 mots de 1, 2, 3 et 4 syllabes, mélangés (jamais deux fois le même mot). */
function motsTambour(): MotImage[] {
  const parNombre = [1, 2, 3, 4].map((n) => melanger(MOTS_TAMBOUR.filter((m) => m.syl.split('|').length === n)))
  const nombres = melanger([1, 2, 3, 4, 1 + Math.floor(Math.random() * 4), 1 + Math.floor(Math.random() * 4)])
  return nombres.map((n) => parNombre[n - 1].pop()!).filter(Boolean)
}

function Tambour({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-syllabes" titre="Le tambour" icone="🥁" onRetour={onRetour}
      creerQuestions={motsTambour}
      rendre={(m, terminer) => <QuestionTambour mot={m} terminer={terminer} />}
    />
  )
}

function QuestionTambour({ mot, terminer }: { mot: MotImage; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = mot.syl.split('|').length
  const decoupe = mot.syl.split('|').join(', ')
  return (
    <div className="dv-son-cache">
      <Consigne texte={`${dit(mot)}. Tape dans tes mains : combien de syllabes ?`} suite={dit(mot)} />
      <button className="dv-grande-image" onClick={() => parler(dit(mot))} aria-label={dit(mot)}>{mot.image}</button>
      <div className="dv-images">
        {[1, 2, 3, 4].map((n) => (
          <button key={n} className="dv-image-choix gs-claps" disabled={rates.includes(n)}
            onClick={() => repondre(n, n === bon, `Oui ! ${decoupe}. ${bon} syllabe${bon > 1 ? 's' : ''} !`, `Écoute bien : ${decoupe}.`)}>
            {'👏'.repeat(n)}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// 2 et 3. Les rimes et le premier son ---------------------------------------

interface QuestionMots { modele: MotImage; choix: MotImage[]; bonne: MotImage }

function questionsParSon(cle: (syl: string) => string, accepter: (c: string) => boolean, mots: MotImage[] = MOTS): QuestionMots[] {
  const groupes = new Map<string, MotImage[]>()
  for (const m of mots) {
    const c = cle(m.syl)
    if (!accepter(c)) continue
    groupes.set(c, [...(groupes.get(c) ?? []), m])
  }
  const utiles = [...groupes.entries()].filter(([, l]) => l.length >= 2)
  return melanger(utiles).slice(0, N).map(([c, liste]) => {
    const [modele, bonne] = melanger(liste)
    const autres = melanger(mots.filter((m) => cle(m.syl) !== c && accepter(cle(m.syl)))).slice(0, 2)
    return { modele, bonne, choix: melanger([bonne, ...autres]) }
  })
}

function QuestionSon({ q, consigne, terminer }: { q: QuestionMots; consigne: string; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  return (
    <div className="dv-son-cache">
      <Consigne texte={consigne} suite={dit(q.modele)} />
      <button className="dv-grande-image" onClick={() => parler(dit(q.modele))} aria-label={dit(q.modele)}>{q.modele.image}</button>
      <div className="dv-images">
        {q.choix.map((m, i) => (
          <button key={m.syl} className="dv-image-choix" disabled={rates.includes(i)}
            onClick={() => repondre(i, m === q.bonne, `Oui ! ${dit(q.modele)}, ${dit(m)} !`, `${dit(m)}… non, écoute encore : ${dit(q.modele)}.`)}>
            {m.image}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

function Rimes({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-rimes" titre="Ça rime !" icone="🎵" onRetour={onRetour}
      creerQuestions={() => questionsParSon(rime, () => true)}
      rendre={(q, terminer) => <QuestionSon q={q} consigne={`Quel mot rime avec ${dit(q.modele)} ?`} terminer={terminer} />}
    />
  )
}

/** Tous les mots à image (ceux de la lecture et ceux du tambour), sans doublon. */
const MOTS_IMAGES: MotImage[] = [...MOTS, ...MOTS_TAMBOUR.filter((t) => !MOTS.some((m) => m.image === t.image))]

/** La première syllabe telle qu'on l'entend (ca|deau → « c-a »), vide pour un mot d'une syllabe. */
function premiereSyllabe(syl: string): string {
  const parties = syl.split('|')
  return parties.length < 2 ? '' : sonsEntendus(parties[0]).join('-')
}

function PremierSon({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-premier-son" titre="Ça commence pareil" icone="👂" onRetour={onRetour}
      creerQuestions={() => questionsParSon(premiereSyllabe, (c) => c !== '', MOTS_IMAGES)}
      rendre={(q, terminer) => (
        <QuestionSon
          q={q}
          consigne={`Quel mot commence comme ${dit(q.modele)} ? Écoute le début : ${ecrit(q.modele.syl.split('|')[0])}.`}
          terminer={terminer}
        />
      )}
    />
  )
}

// 4. Les lettres de mon prénom ----------------------------------------------

const ALPHABET = 'ABCDEFGHIJKLMNOPRSTUVZ'.split('')

function Lettres({ profil, onRetour }: Props) {
  const lettresPrenom = [...new Set(profil.prenom.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().split(''))]
  return (
    <Seance profil={profil} exercice="gs-lettres" titre="Mes lettres" icone="🔤" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, (_, i) => {
        // D'abord les lettres du prénom, puis d'autres lettres.
        const cible = i < Math.max(3, lettresPrenom.length) && lettresPrenom.length ? lettresPrenom[i % lettresPrenom.length] : auHasard(ALPHABET)
        const autres = melanger(ALPHABET.filter((l) => l !== cible)).slice(0, 3)
        return { cible, choix: melanger([cible, ...autres]) }
      })}
      rendre={(q, terminer) => <QuestionLettre q={q} prenom={profil.prenom} terminer={terminer} />}
    />
  )
}

function QuestionLettre({ q, prenom, terminer }: { q: { cible: string; choix: string[] }; prenom: string; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const dansPrenom = prenom.toUpperCase().normalize('NFD').includes(q.cible)
  return (
    <div className="dv-son-cache">
      <Consigne texte={`Trouve la lettre ${q.cible}${dansPrenom ? `, comme dans ${prenom}` : ''}.`} suite={q.cible} />
      {dansPrenom && <p className="gs-prenom">{prenom.toUpperCase()}</p>}
      <div className="dv-images">
        {q.choix.map((l, i) => (
          <button key={l} className="dv-image-choix gs-lettre" disabled={rates.includes(i)}
            onClick={() => repondre(i, l === q.cible, `Oui, c'est la lettre ${l} !`, `Ça, c'est la lettre ${l}. Cherche encore.`)}>
            {l}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// 5 et 6. Compter, ajouter -------------------------------------------------

const OBJETS = ['🍎', '🐟', '⭐', '🎈', '🐞', '🍓', '🚗', '🐥', '🌸', '🍪']

function choixNombres(bon: number): number[] {
  const autres = melanger([bon - 2, bon - 1, bon + 1, bon + 2].filter((n) => n >= 1 && n <= 10)).slice(0, 2)
  return melanger([bon, ...autres])
}

function Combien({ profil, onRetour }: Props) {
  // Dans une quête, c'est plus difficile : de 5 à 10.
  const min = useContext(EnQuete) ? 5 : 1
  return (
    <Seance profil={profil} exercice="gs-compter" titre="Combien ?" icone="🔢" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, () => ({ objet: auHasard(OBJETS), a: min + Math.floor(Math.random() * (11 - min)), b: 0 }))}
      rendre={(q, terminer) => <QuestionNombre q={q} terminer={terminer} />}
    />
  )
}

function EnTout({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-ajouter" titre="Combien en tout ?" icone="➕" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, () => {
        const total = 3 + Math.floor(Math.random() * 8)
        const a = 1 + Math.floor(Math.random() * (total - 1))
        return { objet: auHasard(OBJETS), a, b: total - a }
      })}
      rendre={(q, terminer) => <QuestionNombre q={q} terminer={terminer} />}
    />
  )
}

function QuestionNombre({ q, terminer }: { q: { objet: string; a: number; b: number }; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  const bon = q.a + q.b
  const choix = useMemo(() => choixNombres(bon), [bon])
  const tas = (n: number) => <div className="gs-tas">{Array.from({ length: n }, (_, i) => <span key={i}>{q.objet}</span>)}</div>
  return (
    <div className="dv-son-cache">
      <Consigne texte={q.b ? `Il y en a ${q.a} ici, et ${q.b} là. Combien en tout ?` : 'Compte bien. Combien y en a-t-il ?'} />
      <div className="gs-paniers">
        {tas(q.a)}
        {q.b > 0 && <span className="gs-plus">+</span>}
        {q.b > 0 && tas(q.b)}
      </div>
      <div className="dv-images">
        {choix.map((n, i) => (
          <button key={n} className="dv-image-choix gs-chiffre" disabled={rates.includes(i)}
            onClick={() => repondre(i, n === bon, `Oui, ${bon} !`, `Ça, c'est ${n}. Recompte avec ton doigt.`)}>
            {n}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// 7. Les suites ---------------------------------------------------------------

const MOTIFS = [['🔴', '🔵'], ['⭐', '🌙'], ['🍎', '🍌', '🍇'], ['🔺', '🔵', '🔵'], ['🐱', '🐶'], ['🟡', '🟡', '🟢'], ['☀️', '☁️', '🌧️']]

function Suites({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-suites" titre="Les suites" icone="🔁" onRetour={onRetour}
      creerQuestions={() => melanger(MOTIFS).slice(0, N).map((motif) => {
        const longueur = motif.length * 2 + 1 + Math.floor(Math.random() * motif.length)
        const suite = Array.from({ length: longueur + 1 }, (_, i) => motif[i % motif.length])
        const bon = suite.pop()!
        const tous = [...new Set([...motif, ...melanger(['🟣', '🍓', '🐸', '💚', '🎈'])])]
        const choix = melanger([bon, ...melanger(tous.filter((x) => x !== bon)).slice(0, 2)])
        return { suite, bon, choix }
      })}
      rendre={(q, terminer) => <QuestionSuite q={q} terminer={terminer} />}
    />
  )
}

function QuestionSuite({ q, terminer }: { q: { suite: string[]; bon: string; choix: string[] }; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  return (
    <div className="dv-son-cache">
      <Consigne texte="Qu'est-ce qui vient après ?" />
      <div className="gs-suite">
        {q.suite.map((x, i) => <span key={i}>{x}</span>)}
        <span className="gs-mystere">{verdict ? q.bon : '?'}</span>
      </div>
      <div className="dv-images">
        {q.choix.map((x, i) => (
          <button key={x} className="dv-image-choix" disabled={rates.includes(i)}
            onClick={() => repondre(i, x === q.bon, 'Bravo !', 'Non. Regarde bien comment ça se répète.')}>
            {x}
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// 8. Les formes ---------------------------------------------------------------

type Forme = 'rond' | 'carré' | 'triangle' | 'rectangle'
const FORMES: Forme[] = ['rond', 'carré', 'triangle', 'rectangle']
const COULEURS = ['#e85d9e', '#3a8ee6', '#2fb380', '#f0803c', '#8e6cef', '#f5c518']

function DessinForme({ forme, couleur }: { forme: Forme; couleur: string }) {
  return (
    <svg viewBox="0 0 100 100" width="1em" height="1em" aria-hidden>
      {forme === 'rond' && <circle cx="50" cy="50" r="40" fill={couleur} />}
      {forme === 'carré' && <rect x="12" y="12" width="76" height="76" rx="4" fill={couleur} />}
      {forme === 'triangle' && <polygon points="50,10 92,88 8,88" fill={couleur} />}
      {forme === 'rectangle' && <rect x="5" y="28" width="90" height="44" rx="4" fill={couleur} />}
    </svg>
  )
}

function Formes({ profil, onRetour }: Props) {
  return (
    <Seance profil={profil} exercice="gs-formes" titre="Les formes" icone="🔷" onRetour={onRetour}
      creerQuestions={() => Array.from({ length: N }, () => ({
        cible: auHasard(FORMES),
        choix: melanger(FORMES).map((f) => ({ forme: f, couleur: auHasard(COULEURS) })),
      }))}
      rendre={(q, terminer) => <QuestionForme q={q} terminer={terminer} />}
    />
  )
}

function QuestionForme({ q, terminer }: { q: { cible: Forme; choix: { forme: Forme; couleur: string }[] }; terminer: (ok: boolean) => void }) {
  const { rates, verdict, repondre } = useReponse(terminer)
  return (
    <div className="dv-son-cache">
      <Consigne texte={`Touche le ${q.cible}.`} suite={`le ${q.cible}`} />
      <div className="dv-images">
        {q.choix.map((c, i) => (
          <button key={c.forme} className="dv-image-choix gs-forme" disabled={rates.includes(i)}
            onClick={() => repondre(i, c.forme === q.cible, `Oui, c'est le ${c.forme} !`, `Ça, c'est le ${c.forme}.`)}>
            <DessinForme forme={c.forme} couleur={c.couleur} />
          </button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

// La liste --------------------------------------------------------------------

const COMPOSANTS: Record<string, (p: Props) => React.ReactNode> = {
  'gs-syllabes': Tambour,
  'gs-rimes': Rimes,
  'gs-premier-son': PremierSon,
  'gs-lettres': Lettres,
  'gs-compter': Combien,
  'gs-ajouter': EnTout,
  'gs-suites': Suites,
  'gs-formes': Formes,
}

/** Ouvre l'exercice de grande section demandé. */
export function ExerciceGs({ id, profil, onRetour }: Props & { id: string }) {
  const Composant = COMPOSANTS[id]
  return Composant ? <Composant profil={profil} onRetour={onRetour} /> : null
}
