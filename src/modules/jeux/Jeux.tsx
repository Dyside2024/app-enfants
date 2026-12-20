import { useEffect, useState } from 'react'
import type { Profil, RecordJeu } from '../../stockage/db'
import { recordsDe } from '../../stockage/jeux'
import { parler } from '../../ui/parler'
import { JEUX, NIVEAUX, niveauConseille, type Jeu, type Niveau } from './jeux'
import { Paires } from './Paires'
import { Ballons } from './Ballons'
import { Puzzle } from './Puzzle'
import { Sauts } from './Sauts'
import { Course } from './Course'
import { estDebloque } from '../../stockage/etoiles'
import { Debloquer } from '../../ui/Debloquer'
import './jeux.css'

interface Props {
  profil: Profil
  onModifierProfil: (profil: Profil) => void
  onRetour: () => void
}

const NOMS_NIVEAUX: Record<Niveau, { icone: string; dit: string }> = {
  1: { icone: '🐣', dit: 'Facile' },
  2: { icone: '🐥', dit: 'Moyen' },
  3: { icone: '🦅', dit: 'Difficile' },
}

/** L'espace Jeux : choix du jeu, puis du niveau, puis la partie. */
export function Jeux({ profil, onModifierProfil, onRetour }: Props) {
  const [jeu, setJeu] = useState<Jeu | null>(null)
  const [aDebloquer, setADebloquer] = useState<Jeu | null>(null)
  const ouvert = (j: Jeu) => estDebloque(profil, `jeu:${j.id}`, j.prixEtoiles ?? 0)
  const [niveau, setNiveau] = useState<Niveau | null>(null)
  const [records, setRecords] = useState<RecordJeu[]>([])

  useEffect(() => {
    if (niveau) return
    void recordsDe(profil.id).then(setRecords)
  }, [profil.id, niveau])

  const style = { '--couleur': jeu?.couleur ?? '#2fb380' } as React.CSSProperties

  if (jeu && niveau) {
    const props = { profil, jeu, niveau, onRetour: () => setNiveau(null) }
    if (jeu.id === 'paires') return <Paires {...props} />
    if (jeu.id === 'ballons') return <Ballons {...props} />
    if (jeu.id === 'sauts') return <Sauts {...props} />
    if (jeu.id === 'course') return <Course {...props} />
    return <Puzzle {...props} />
  }

  if (jeu) {
    const conseille = niveauConseille(profil)
    return (
      <main className="ecran jeux" style={style}>
        <header className="barre jx-barre">
          <button className="bouton-retour" onClick={() => setJeu(null)} aria-label="Retour">⬅️</button>
          <span className="jx-titre"><span aria-hidden>{jeu.icone}</span> {jeu.nom}</span>
          <span />
        </header>
        <div className="jx-niveaux">
          {NIVEAUX.map((n) => {
            const r = records.find((x) => x.jeu === jeu.id && x.niveau === n)
            return (
              <button
                key={n}
                className={'jx-niveau' + (n === conseille ? ' conseille' : '')}
                onClick={() => {
                  parler(NOMS_NIVEAUX[n].dit)
                  setNiveau(n)
                }}
              >
                <span className="jx-niveau-icone" aria-hidden>{NOMS_NIVEAUX[n].icone}</span>
                <span className="jx-niveau-points" aria-label={NOMS_NIVEAUX[n].dit}>{'●'.repeat(n)}</span>
                {r && <span className="jx-record">🏆 {jeu.unite(r.meilleur)}</span>}
              </button>
            )
          })}
        </div>
      </main>
    )
  }

  return (
    <main className="ecran jeux" style={style}>
      <header className="barre jx-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="jx-titre"><span aria-hidden>🎮</span> Jeux</span>
        <span />
      </header>
      <div className="jx-grille">
        {JEUX.map((j) => (
          <button
            key={j.id}
            className={'jx-tuile' + (ouvert(j) ? '' : ' verrouille')}
            style={{ '--couleur': j.couleur } as React.CSSProperties}
            onClick={() => {
              if (!ouvert(j)) return setADebloquer(j)
              parler(j.dit)
              setJeu(j)
            }}
          >
            <span className="jx-tuile-icone" aria-hidden>{j.icone}</span>
            <span className="jx-tuile-nom">{j.nom}</span>
            {!ouvert(j) && <b className="cadenas">🔒 {j.prixEtoiles} ⭐</b>}
          </button>
        ))}
      </div>
      {aDebloquer && (
        <Debloquer
          profil={profil}
          cle={`jeu:${aDebloquer.id}`}
          prix={aDebloquer.prixEtoiles ?? 0}
          icone={aDebloquer.icone}
          nom="ce jeu"
          onAnnuler={() => setADebloquer(null)}
          onDebloque={(p) => {
            onModifierProfil(p)
            setADebloquer(null)
            setJeu(aDebloquer)
          }}
        />
      )}
    </main>
  )
}
