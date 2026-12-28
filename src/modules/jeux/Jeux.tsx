import { lazy, useEffect, useState } from 'react'
import type { Profil, RecordJeu } from '../../stockage/db'
import { meilleurDe, recordsDe } from '../../stockage/jeux'
import { parler } from '../../ui/parler'
import { useMusique } from '../../ui/musique'
import { JEU_PERDU } from '../../rendu/reprise'
import { Filet } from '../../app/Filet'
import { AvecChargement } from '../../ui/Chargement'
import { JEUX, NIVEAUX, niveauConseille, type Jeu, type Niveau } from './jeux'
import { Paires } from './Paires'
import { Puzzle } from './Puzzle'
import { Blocs } from './Blocs'
import { VignetteJeu } from './VignetteJeu'
import { personnage } from '../../app/dessinsAccueil'
import './jeux.css'

// Ces jeux sont en 3D : leur code, plus lourd, est chargé à part pour que l'app s'ouvre toujours aussi vite.
const chargerCourse = () => import('./Course')
const chargerSauts = () => import('./Sauts')
const chargerFusee = () => import('./Fusee')
const chargerSalade = () => import('./Salade')
const chargerBallons = () => import('./Ballons')
const Course = lazy(() => chargerCourse().then((m) => ({ default: m.Course })))
const Sauts = lazy(() => chargerSauts().then((m) => ({ default: m.Sauts })))
const Fusee = lazy(() => chargerFusee().then((m) => ({ default: m.Fusee })))
const Salade = lazy(() => chargerSalade().then((m) => ({ default: m.Salade })))
const Ballons = lazy(() => chargerBallons().then((m) => ({ default: m.Ballons })))

/** Le fond de l'écran d'attente des jeux en 3D. */
const FONDS = { ballons: 'jx-ciel', sauts: 'jx-ciel', course: 'jx-route', fusee: 'jx-espace', fruits: 'jx-verger' }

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
  /** Augmente quand iOS a repris la surface 3D pour de bon : le jeu se rouvre. */
  const [reprises, setReprises] = useState(0)

  useEffect(() => {
    const rouvrir = () => setReprises((n) => n + 1)
    window.addEventListener(JEU_PERDU, rouvrir)
    return () => window.removeEventListener(JEU_PERDU, rouvrir)
  }, [])

  // Les jeux de vitesse ont une musique plus entraînante (la fusée reprend celle de la course).
  const enPartie = niveau ? jeu?.id : undefined
  useMusique(enPartie === 'course' || enPartie === 'fusee' ? 'course' : enPartie === 'sauts' || enPartie === 'fruits' ? 'saut' : undefined, 1)

  // On prépare les jeux en 3D dès l'ouverture : pas d'attente au moment de jouer.
  useEffect(() => {
    // Hors ligne la toute première fois : on réessaiera en ouvrant le jeu.
    for (const charger of [chargerCourse, chargerSauts, chargerFusee, chargerBallons, chargerSalade]) charger().catch(() => {})
  }, [])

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
    const communs = { profil, jeu, onRetour: retourAuxJeux }
    const props = { ...communs, niveau }
    if (jeu.id === 'paires') return <Paires {...props} />
    if (jeu.id === 'blocs') return <Blocs {...props} />
    if (jeu.id === 'puzzle') return <Puzzle {...props} />
    return (
      // Une panne de la 3D ramène aux jeux, jamais à un écran vide.
      <Filet secours={retourAuxJeux}>
        <AvecChargement key={reprises} profil={profil} fond={FONDS[jeu.id]}>
          {jeu.id === 'ballons' && <Ballons {...props} />}
          {jeu.id === 'sauts' && <Sauts {...communs} />}
          {jeu.id === 'course' && <Course {...communs} />}
          {jeu.id === 'fusee' && <Fusee {...communs} />}
          {jeu.id === 'fruits' && <Salade {...communs} />}
        </AvecChargement>
      </Filet>
    )
  }

  if (jeu) {
    const conseille = niveauConseille(profil)
    return (
      <main className="ecran jeux" style={style}>
        <header className="barre jx-barre">
          <button className="bouton-retour" onClick={() => setJeu(null)} aria-label="Retour">⬅️</button>
          <h1 className="pancarte"><span aria-hidden>{jeu.icone}</span> {jeu.nom}</h1>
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
                <span className="jx-niveau-nom">{NOMS_NIVEAUX[n].dit}</span>
                <span className="jx-niveau-points" aria-hidden>{'●'.repeat(n)}</span>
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
        <h1 className="pancarte"><span aria-hidden>🎮</span> Jeux</h1>
      </header>
      <div className="jx-grille">
        {JEUX.map((j) => {
          const record = j.sansNiveau ? meilleurDe(records, j.id, j.plusPetitEstMieux) : undefined
          return (
            <button
              key={j.id}
              className="jx-tuile"
              style={{ '--couleur': j.couleur } as React.CSSProperties}
              onClick={() => {
                parler(j.dit)
                setJeu(j)
                if (j.sansNiveau) setNiveau(1) // pas de choix : on joue tout de suite
              }}
            >
              <VignetteJeu jeu={j.id} profil={profil} />
              <span className="jx-tuile-nom">{j.nom}</span>
              {record !== undefined && <span className="jx-record">🏆 {j.unite(record)}</span>}
            </button>
          )
        })}
        {/* La dernière place est pour l'enfant, dans sa voiture. */}
        <img className="jx-moi" src={personnage(profil, 'jeux')} alt="" draggable={false} />
      </div>
    </main>
  )
}
