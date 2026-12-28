import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { ajouterResultat, resultatsDe } from '../../stockage/devoirs'
import { parler } from '../../ui/parler'
import { TexteSyllabes } from '../histoires/TexteSyllabes'
import { ecrit, PETITES_HISTOIRES, phraseLisible, type PetiteHistoire } from './contenu'
import { FinSeance, Verdict } from './Seance'

/** Petites histoires à lire seule, puis quelques questions en images. */
export function PetitesHistoires({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  const [histoire, setHistoire] = useState<PetiteHistoire | null>(null)
  const [etoiles, setEtoiles] = useState<Record<string, number>>({})

  useEffect(() => {
    if (histoire) return
    void resultatsDe(profil.id).then((r) => {
      const meilleurs: Record<string, number> = {}
      for (const x of r) if (x.exercice.startsWith('histoire:')) meilleurs[x.exercice.slice(9)] = Math.max(meilleurs[x.exercice.slice(9)] ?? 0, x.reussis)
      setEtoiles(meilleurs)
    })
  }, [profil.id, histoire])

  useEffect(() => {
    // Une seule fois, en arrivant (pas à chaque retour d'une histoire).
    parler('Choisis une petite histoire à lire toute seule.')
  }, [])

  if (histoire) return <Lecture profil={profil} histoire={histoire} onRetour={() => setHistoire(null)} />

  return (
    <main className="ecran devoirs" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="dv-titre-exercice pancarte"><span aria-hidden>📗</span> Petites histoires</span>
      </header>
      <div className="dv-grille">
        {PETITES_HISTOIRES.map((h) => {
          const ouverte = h.phrases.every((p) => phraseLisible(p, vus))
          return (
            <button key={h.id} className="dv-tuile" disabled={!ouverte} onClick={() => setHistoire(h)}>
              <span className="dv-tuile-icone" aria-hidden>{ouverte ? h.image : '🔒'}</span>
              <span className="dv-tuile-nom">{ecrit(h.titre)}</span>
              {etoiles[h.id] !== undefined && <span className="dv-tuile-etoiles">{'⭐'.repeat(etoiles[h.id])}</span>}
            </button>
          )
        })}
      </div>
    </main>
  )
}

function Lecture({ profil, histoire, onRetour }: { profil: Profil; histoire: PetiteHistoire; onRetour: () => void }) {
  const [etape, setEtape] = useState<'lire' | number | 'fin'>('lire')
  const [reussies, setReussies] = useState(0)
  /** La question où reprendre après avoir relu l'histoire. */
  const [prochaine, setProchaine] = useState(0)
  const [rates, setRates] = useState<number[]>([])
  const [verdict, setVerdict] = useState<boolean | null>(null)

  const question = typeof etape === 'number' ? histoire.questions[etape] : null

  // Chaque question est lue une seule fois, même si l'enfant repart relire l'histoire ou recommence.
  const dejaLues = useRef(new Set<string>())
  useEffect(() => {
    if (!question || dejaLues.current.has(question.question)) return
    dejaLues.current.add(question.question)
    parler(question.question)
  }, [question])

  // Sorti pendant le « Bravo » : rien ne doit se passer après.
  const suite = useRef(0)
  useEffect(() => () => clearTimeout(suite.current), [])

  const repondre = (i: number) => {
    if (!question || typeof etape !== 'number' || verdict === true) return
    if (i === question.bonne) {
      const total = reussies + (rates.length === 0 ? 1 : 0)
      setReussies(total)
      setVerdict(true)
      parler(`Oui, ${question.choix[i].texte} ! Bravo !`)
      suite.current = window.setTimeout(() => {
        setVerdict(null)
        setRates([])
        if (etape + 1 < histoire.questions.length) {
          setEtape(etape + 1)
          setProchaine(etape + 1)
        } else {
          void ajouterResultat({ profilId: profil.id, exercice: `histoire:${histoire.id}`, reussis: total, total: histoire.questions.length })
          setEtape('fin')
        }
      }, 1400)
    } else {
      setRates([...rates, i])
      parler('Non. Essaie encore, ou relis l’histoire.')
    }
  }

  return (
    <main className="ecran devoirs" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="dv-titre-exercice pancarte"><span aria-hidden>{histoire.image}</span> {ecrit(histoire.titre)}</span>
      </header>

      {etape === 'lire' && (
        <div className="dv-lecture">
          <h1 className="dv-titre-histoire"><TexteSyllabes syllabes={histoire.titre} texte={ecrit(histoire.titre)} /></h1>
          <div className="dv-texte">
            {histoire.phrases.map((p, i) => (
              <p key={i}><TexteSyllabes syllabes={p} texte={ecrit(p)} onMot={parler} /></p>
            ))}
          </div>
          <button className="dv-gros-bouton vert" onClick={() => setEtape(prochaine)}>✅ J’ai lu !</button>
        </div>
      )}

      {question && (
        <div className="dv-questions">
          <button className="dv-question-texte" onClick={() => parler(question.question)}>🔊 {question.question.replace(' ?', '\u00a0?')}</button>
          <div className="dv-images">
            {question.choix.map((c, i) => (
              <button key={i} className="dv-image-choix avec-texte" disabled={rates.includes(i)} onClick={() => repondre(i)}>
                <span>{c.image}</span>
                <small>{c.texte}</small>
              </button>
            ))}
          </div>
          <button className="lien" onClick={() => setEtape('lire')}>📖 Relire l’histoire</button>
          <Verdict bon={verdict} />
        </div>
      )}

      {etape === 'fin' && (
        <FinSeance
          prenom={profil.prenom}
          etoiles={reussies}
          total={histoire.questions.length}
          onEncore={() => {
            setReussies(0)
            setProchaine(0)
            setEtape('lire')
          }}
          onRetour={onRetour}
        />
      )}
    </main>
  )
}
