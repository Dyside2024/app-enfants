import { useEffect, useState } from 'react'
import type { Profil, RecordJeu } from '../../stockage/db'
import { recordsDe } from '../../stockage/jeux'
import { parler } from '../../ui/parler'
import { useMusique } from '../../ui/musique'
import { JEUX, NIVEAUX, niveauConseille, type Jeu, type Niveau } from './jeux'
import { Paires } from './Paires'
import { Ballons } from './Ballons'
import { Puzzle } from './Puzzle'
import { Sauts } from './Sauts'
import { Course } from './Course'
import { Blocs } from './Blocs'
import { Fusee } from './Fusee'
import './jeux.css'

interface Props {
  profil: Profil
  onRetour: () => void
}

const NOMS_NIVEAUX: Record<Niveau, { icone: string; dit: string }> = {
  1: { icone: '🐣', dit: 'Facile' },
  2: { icone: '🐥', dit: 'Moyen' },
  3: { icone: '🦅', dit: 'Difficile' },
}

/** L'espace Jeux : choix du jeu, puis du niveau, puis la partie. */
export function Jeux({ profil, onRetour }: Props) {
  const [jeu, setJeu] = useState<Jeu | null>(null)
  const [niveau, setNiveau] = useState<Niveau | null>(null)
  const [records, setRecords] = useState<RecordJeu[]>([])

  // Les jeux de vitesse ont une musique plus entraînante (la fusée reprend celle de la course).
  const enPartie = niveau ? jeu?.id : undefined
  useMusique(enPartie === 'course' || enPartie === 'fusee' ? 'course' : enPartie === 'sauts' ? 'saut' : undefined, 1)

  useEffect(() => {
    if (niveau) return
    void recordsDe(profil.id).then(setRecords)
  }, [profil.id, niveau])

  const style = { '--couleur': jeu?.couleur ?? '#2fb380' } as React.CSSProperties

  if (jeu && niveau) {
    // Retour depuis une partie : directement à la liste des jeux (un seul toucher).
    const retourAuxJeux = () => {
      setNiveau(null)
      setJeu(null)
    }
    const props = { profil, jeu, niveau, onRetour: retourAuxJeux }
    if (jeu.id === 'paires') return <Paires {...props} />
    if (jeu.id === 'ballons') return <Ballons {...props} />
    if (jeu.id === 'sauts') return <Sauts {...props} />
    if (jeu.id === 'course') return <Course {...props} />
    if (jeu.id === 'blocs') return <Blocs {...props} />
    if (jeu.id === 'fusee') return <Fusee {...props} />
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
            className="jx-tuile"
            style={{ '--couleur': j.couleur } as React.CSSProperties}
            onClick={() => {
              parler(j.dit)
              setJeu(j)
            }}
          >
            <span className="jx-tuile-icone" aria-hidden>{j.icone}</span>
            <span className="jx-tuile-nom">{j.nom}</span>
          </button>
        ))}
      </div>
    </main>
  )
}
