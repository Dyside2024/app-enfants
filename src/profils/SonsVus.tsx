import { useEffect, useState } from 'react'
import type { Profil, ResultatDevoir } from '../stockage/db'
import { resultatsDe } from '../stockage/devoirs'
import { SONS, sonsVusDe } from '../modules/devoirs/contenu'
import { EXERCICES_GS } from '../modules/devoirs/exercicesGs'
import { EXERCICES_MATHS } from '../modules/devoirs/exercicesMaths'

interface Props {
  profil: Profil
  onModifier: (profil: Profil) => void
  onFermer: () => void
}

const NOMS: Record<string, string> = {
  'son-cache': 'Le son caché',
  fabrique: 'Fabrique de syllabes',
  'lis-touche': 'Lis et touche',
  phrase: 'Phrase en désordre',
  ...Object.fromEntries(EXERCICES_GS.map((e) => [e.id, e.nom])),
  ...Object.fromEntries(EXERCICES_MATHS.map((e) => [e.id, `Maths : ${e.nom}`])),
}

/** Espace parent : les sons vus à l'école, et les résultats des devoirs. */
export function SonsVus({ profil, onModifier, onFermer }: Props) {
  const vus = sonsVusDe(profil)
  const [resultats, setResultats] = useState<ResultatDevoir[]>([])

  useEffect(() => {
    void resultatsDe(profil.id).then(setResultats)
  }, [profil.id])

  const changer = (ids: Set<string>) => onModifier({ ...profil, sonsVus: SONS.map((s) => s.id).filter((id) => ids.has(id)) })
  const basculer = (id: string) => {
    const n = new Set(vus)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    changer(n)
  }
  const jusqua = (periode: number) => changer(new Set(SONS.filter((s) => s.periode <= periode).map((s) => s.id)))

  // Résumé des résultats par exercice
  const parExercice = new Map<string, { seances: number; reussis: number; total: number; record: number }>()
  for (const r of resultats) {
    const cle = r.exercice.startsWith('histoire:') ? 'histoires' : r.exercice
    const e = parExercice.get(cle) ?? { seances: 0, reussis: 0, total: 0, record: 0 }
    e.seances += 1
    e.reussis += r.reussis
    e.total += r.total
    e.record = Math.max(e.record, r.reussis)
    parExercice.set(cle, e)
  }
  const nom = (cle: string) =>
    NOMS[cle] ?? (cle === 'histoires' ? 'Petites histoires' : cle === 'fluence-mots' ? 'Défi 1 minute (mots)' : cle === 'fluence-syllabes' ? 'Défi 1 minute (syllabes)' : cle)

  return (
    <main className="ecran parent">
      <header className="barre">
        <h1>Devoirs de {profil.prenom}</h1>
        <button className="bouton-retour" onClick={onFermer}>Fermer</button>
      </header>

      {profil.niveau === 'cp' && (
      <section>
        <h2>Sons vus à l’école ({vus.size})</h2>
        <p className="aide">
          Cochez les sons que {profil.prenom} a déjà appris en classe (regardez son cahier ou son manuel). Les exercices
          n’utilisent que des mots que {profil.prenom} peut lire avec ces sons. L’ordre ci-dessous est un ordre type : cochez dans le
          désordre si sa méthode va dans un autre ordre.
        </p>
        <div className="boutons">
          {[1, 2, 3, 4].map((p) => (
            <button key={p} className="bouton-secondaire" onClick={() => jusqua(p)}>Tout jusqu’à la période {p}</button>
          ))}
          <button className="bouton-secondaire" onClick={() => changer(new Set())}>Tout décocher</button>
        </div>
        {[1, 2, 3, 4].map((p) => (
          <div key={p} className="sons-periode">
            <h3>Période {p}</h3>
            <div className="sons-liste">
              {SONS.filter((s) => s.periode === p).map((s) => (
                <button key={s.id} className={'son-puce' + (vus.has(s.id) ? ' coche' : '')} onClick={() => basculer(s.id)} aria-pressed={vus.has(s.id)}>
                  {vus.has(s.id) ? '✓ ' : ''}{s.graphie}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
      )}

      <section>
        <h2>Résultats</h2>
        {parExercice.size === 0 ? (
          <p className="aide">Pas encore de séance.</p>
        ) : (
          <table className="tableau-resultats">
            <thead>
              <tr><th>Exercice</th><th>Séances</th><th>Réussite</th></tr>
            </thead>
            <tbody>
              {[...parExercice.entries()].map(([cle, e]) => (
                <tr key={cle}>
                  <td>{nom(cle)}</td>
                  <td>{e.seances}</td>
                  <td>{cle.startsWith('fluence-') ? `record : ${e.record} en 1 min` : `${Math.round((100 * e.reussis) / Math.max(1, e.total))} %`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
