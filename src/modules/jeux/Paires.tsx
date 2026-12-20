import { useEffect, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'

const ANIMAUX = [
  { e: '🐶', nom: 'le chien' },
  { e: '🐱', nom: 'le chat' },
  { e: '🐰', nom: 'le lapin' },
  { e: '🦊', nom: 'le renard' },
  { e: '🐻', nom: "l'ours" },
  { e: '🐼', nom: 'le panda' },
  { e: '🐸', nom: 'la grenouille' },
  { e: '🐵', nom: 'le singe' },
  { e: '🐷', nom: 'le cochon' },
  { e: '🐮', nom: 'la vache' },
  { e: '🐯', nom: 'le tigre' },
  { e: '🐔', nom: 'la poule' },
  { e: '🦉', nom: 'la chouette' },
  { e: '🐢', nom: 'la tortue' },
  { e: '🐘', nom: "l'éléphant" },
  { e: '🦒', nom: 'la girafe' },
]

/** Nombre de paires et de colonnes selon le niveau. */
const TAILLES: Record<Niveau, { paires: number; colonnes: number }> = {
  1: { paires: 3, colonnes: 3 },
  2: { paires: 6, colonnes: 4 },
  3: { paires: 8, colonnes: 4 },
}

interface Carte {
  cle: number
  animal: (typeof ANIMAUX)[number]
}

function distribuer(niveau: Niveau): Carte[] {
  const choisis = melanger(ANIMAUX).slice(0, TAILLES[niveau].paires)
  return melanger([...choisis, ...choisis]).map((animal, cle) => ({ cle, animal }))
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Jeu de mémoire : retourner deux cartes, garder les paires d'animaux identiques. */
export function Paires({ profil, jeu, niveau, onRetour }: Props) {
  const [cartes, setCartes] = useState(() => distribuer(niveau))
  const [retournees, setRetournees] = useState<number[]>([])
  const [trouvees, setTrouvees] = useState<Set<string>>(new Set())
  const [coups, setCoups] = useState(0)

  useEffect(() => {
    parler('Retourne deux cartes pour trouver les animaux pareils.')
  }, [])

  // Deux cartes différentes : on les laisse visibles un moment, puis on les recache.
  useEffect(() => {
    if (retournees.length !== 2) return
    const t = setTimeout(() => setRetournees([]), 1100)
    return () => clearTimeout(t)
  }, [retournees])

  const toucher = (i: number) => {
    if (retournees.length >= 2 || retournees.includes(i) || trouvees.has(cartes[i].animal.e)) return
    if (retournees.length === 0) {
      setRetournees([i])
      parler(cartes[i].animal.nom)
      return
    }
    setCoups((c) => c + 1)
    if (cartes[retournees[0]].animal.e === cartes[i].animal.e) {
      setTrouvees((t) => new Set(t).add(cartes[i].animal.e))
      setRetournees([])
      parler(`Bravo ! Deux fois ${cartes[i].animal.nom} !`)
    } else {
      setRetournees([...retournees, i])
      parler(cartes[i].animal.nom)
    }
  }

  const recommencer = () => {
    setCartes(distribuer(niveau))
    setRetournees([])
    setTrouvees(new Set())
    setCoups(0)
  }

  const fini = trouvees.size === TAILLES[niveau].paires
  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>👆 {coups}</BarreJeu>
      {fini ? (
        <FinPartie
          key={cartes[0].cle + '-' + coups}
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={coups}
          message={`Tu as trouvé toutes les paires en ${coups} coups.`}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div className="jx-paires" style={{ '--colonnes': TAILLES[niveau].colonnes, '--lignes': Math.ceil((TAILLES[niveau].paires * 2) / TAILLES[niveau].colonnes) } as React.CSSProperties}>
          {cartes.map((c, i) => {
            const visible = retournees.includes(i) || trouvees.has(c.animal.e)
            return (
              <button
                key={c.cle}
                className={'jx-carte' + (visible ? ' visible' : '') + (trouvees.has(c.animal.e) ? ' trouvee' : '')}
                onClick={() => toucher(i)}
                aria-label={visible ? c.animal.nom : 'Carte cachée'}
              >
                <span className="jx-carte-dos" aria-hidden>⭐</span>
                <span className="jx-carte-face" aria-hidden>{c.animal.e}</span>
              </button>
            )
          })}
        </div>
      )}
    </main>
  )
}
