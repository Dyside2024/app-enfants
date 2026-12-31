import { useEffect, useMemo, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { ajouterResultat, resultatsDe } from '../../stockage/devoirs'
import { parler } from '../../ui/parler'
import { TexteSyllabes } from '../histoires/TexteSyllabes'
import { ecrit, melanger, motLisible, motsLisibles, PHRASES, phraseLisible, syllabesPossibles } from './contenu'
import { PasAssezDeSons } from './Seance'

type Mode = 'syllabes' | 'mots'
const DUREE = 60

function liste(mode: Mode, vus: Set<string>): string[] {
  if (mode === 'syllabes') {
    return [...new Set(syllabesPossibles(vus).map((p) => p.consonne.id + p.voyelle.id))]
  }
  const mots = new Map<string, string>()
  for (const m of motsLisibles(vus)) mots.set(ecrit(m.syl), m.syl)
  for (const p of PHRASES.filter((x) => phraseLisible(x, vus))) {
    for (const brut of p.split(/\s+/)) {
      const syl = brut.replace(/[.,!?;:]/g, '')
      if (motLisible(syl, vus)) mots.set(ecrit(syl).toLowerCase(), syl.toLowerCase())
    }
  }
  return [...mots.values()]
}

/**
 * Défi 1 minute (fluence) : l'enfant lit à voix haute,
 * l'adulte touche ✅ si c'est bien lu, ❌ sinon.
 */
export function Fluence({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  const [mode, setMode] = useState<Mode | null>(null)
  const [suite, setSuite] = useState<string[]>([])
  const [index, setIndex] = useState(0)
  const [lus, setLus] = useState(0)
  const [rates, setRates] = useState(0)
  const [reste, setReste] = useState(DUREE)
  const [fini, setFini] = useState(false)
  const [records, setRecords] = useState<Record<string, number>>({})
  /** Le temps passé à lire (ms) : il s'arrête quand l'app est en arrière-plan. */
  const passe = useRef(0)

  const pools = useMemo(() => ({ syllabes: liste('syllabes', vus), mots: liste('mots', vus) }), [vus])

  useEffect(() => {
    void resultatsDe(profil.id).then((r) => {
      const meilleurs: Record<string, number> = {}
      for (const x of r) if (x.exercice.startsWith('fluence-')) meilleurs[x.exercice] = Math.max(meilleurs[x.exercice] ?? 0, x.reussis)
      setRecords(meilleurs)
    })
  }, [profil.id, fini])

  useEffect(() => {
    parler('Défi une minute ! Lis le plus de mots possible à voix haute. Un adulte t’aide à compter.')
  }, [])

  // Le chrono tourne pendant la lecture.
  useEffect(() => {
    if (!mode || fini) return
    let avant = Date.now()
    const t = setInterval(() => {
      const maintenant = Date.now()
      if (document.visibilityState === 'visible') passe.current += Math.min(1500, maintenant - avant)
      avant = maintenant
      const r = Math.max(0, DUREE - Math.floor(passe.current / 1000))
      setReste(r)
      if (r === 0) setFini(true)
    }, 250)
    return () => clearInterval(t)
  }, [mode, fini])

  // Fin du chrono : on garde le score.
  useEffect(() => {
    if (!fini || !mode) return
    void ajouterResultat({ profilId: profil.id, exercice: `fluence-${mode}`, reussis: lus, total: lus + rates })
    parler(`Bravo ${profil.prenom} ! Tu as lu ${lus} ${mode === 'mots' ? 'mots' : 'syllabes'} en une minute !`)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [fini])

  const commencer = (m: Mode) => {
    const pool = pools[m]
    // Assez d'éléments pour une minute, sans répéter deux fois de suite.
    let s: string[] = []
    while (s.length < 120) s = s.concat(melanger(pool))
    setSuite(s)
    setIndex(0)
    setLus(0)
    setRates(0)
    setReste(DUREE)
    setFini(false)
    passe.current = 0
    setMode(m)
  }

  const noter = (bien: boolean) => {
    if (fini) return
    if (bien) setLus(lus + 1)
    else setRates(rates + 1)
    // Au bout de la liste, on reprend au début.
    setIndex((index + 1) % suite.length)
  }

  const nom = (m: Mode) => (m === 'mots' ? 'mots' : 'syllabes')

  return (
    <main className="ecran devoirs" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre dv-barre">
        <button className="bouton-retour" onClick={mode && !fini ? () => setMode(null) : onRetour} aria-label="Retour">⬅️</button>
        <span className="dv-titre-exercice pancarte"><span aria-hidden>⏱️</span> Défi 1 minute</span>
        {mode && !fini && <span className="dv-chrono">{reste} s</span>}
      </header>

      {!mode && (
        <div className="dv-fluence-choix">
          {pools.syllabes.length < 5 && pools.mots.length < 5 ? (
            <PasAssezDeSons />
          ) : (
            <>
              <p className="dv-aide-adulte">
                L’enfant lit à voix haute ce qui s’affiche. Un adulte touche ✅ si c’est bien lu, ❌ sinon. Le chrono dure une minute.
              </p>
              <div className="dv-fin-boutons">
                {(['syllabes', 'mots'] as Mode[]).map((m) => (
                  <button key={m} className="dv-gros-bouton" disabled={pools[m].length < 5} onClick={() => commencer(m)}>
                    {m === 'mots' ? '📝 Des mots' : '🔤 Des syllabes'}
                    {records[`fluence-${m}`] !== undefined && <small>Record : {records[`fluence-${m}`]}</small>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {mode && !fini && (
        <div className="dv-fluence">
          <p className="dv-mot-a-lire geant">
            {mode === 'mots' ? <TexteSyllabes syllabes={suite[index]} texte={ecrit(suite[index])} /> : suite[index]}
          </p>
          <div className="dv-oui-non">
            <button className="dv-gros-bouton vert" onClick={() => noter(true)}>✅</button>
            <button className="dv-gros-bouton rouge" onClick={() => noter(false)}>❌</button>
          </div>
          <p className="dv-petit">Lus : {lus}</p>
        </div>
      )}

      {mode && fini && (
        <div className="dv-fin">
          <h1>Bravo {profil.prenom} !</h1>
          <p className="dv-score">
            <strong>{lus}</strong> {nom(mode)} en 1 minute
          </p>
          {lus > 0 && lus >= (records[`fluence-${mode}`] ?? 0) && <p className="dv-record">🏆 Record !</p>}
          <div className="dv-fin-boutons">
            <button className="dv-gros-bouton vert" onClick={() => commencer(mode)}>🔁 Encore</button>
            <button className="dv-gros-bouton" onClick={onRetour}>🏠 Retour</button>
          </div>
        </div>
      )}
    </main>
  )
}
