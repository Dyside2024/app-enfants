import { useEffect, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { chargerProfils } from '../../stockage/profils'
import { Tete } from '../../personnage/Tete'
import { parler } from '../../ui/parler'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { jouerCarte, jouerPaire } from './sons'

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

/** Partie à deux : chacun son tour, un point par paire trouvée. */
interface Duo {
  joueurs: [Profil, Profil]
  tour: 0 | 1
  points: [number, number]
}

/** Choix solo / à deux, puis la partie. */
export function Paires(props: Props) {
  const { profil, jeu, onRetour } = props
  const [mode, setMode] = useState<'choix' | 'solo' | 'partenaire' | [Profil, Profil]>('choix')
  const [autres, setAutres] = useState<Profil[]>([])

  useEffect(() => {
    void chargerProfils().then((liste) => setAutres(liste.filter((p) => p.id !== profil.id)))
    parler('Tu joues tout seul, ou à deux ?')
  }, [profil.id])

  if (mode === 'solo') return <PartiePaires {...props} />
  if (Array.isArray(mode)) return <PartiePaires {...props} joueurs={mode} />

  const choisirDuo = () => {
    if (autres.length === 1) {
      setMode([profil, autres[0]])
    } else {
      parler('Avec qui ?')
      setMode('partenaire')
    }
  }

  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={mode === 'partenaire' ? () => setMode('choix') : onRetour} />
      <div className="jx-niveaux">
        {mode === 'choix' ? (
          <>
            <button
              className="jx-niveau"
              onClick={() => {
                parler('Tout seul')
                setMode('solo')
              }}
            >
              <span className="jx-niveau-icone"><Tete profil={profil} /></span>
              <span className="jx-tuile-nom">Tout seul</span>
            </button>
            {autres.length > 0 && (
              <button
                className="jx-niveau"
                onClick={() => {
                  parler('À deux')
                  choisirDuo()
                }}
              >
                <span className="jx-niveau-icone"><Tete profil={profil} />{autres.length === 1 ? <Tete profil={autres[0]} /> : '👫'}</span>
                <span className="jx-tuile-nom">À deux</span>
              </button>
            )}
          </>
        ) : (
          autres.map((a) => (
            <button
              key={a.id}
              className="jx-niveau"
              style={{ '--couleur': a.couleur } as React.CSSProperties}
              onClick={() => {
                parler(a.prenom)
                setMode([profil, a])
              }}
            >
              <span className="jx-niveau-icone"><Tete profil={a} /></span>
              <span className="jx-tuile-nom">{a.prenom}</span>
            </button>
          ))
        )}
      </div>
    </main>
  )
}

/** Jeu de mémoire : retourner deux cartes, garder les paires d'animaux identiques. */
function PartiePaires({ profil, jeu, niveau, onRetour, joueurs }: Props & { joueurs?: [Profil, Profil] }) {
  const [cartes, setCartes] = useState(() => distribuer(niveau))
  const [retournees, setRetournees] = useState<number[]>([])
  const [trouvees, setTrouvees] = useState<Set<string>>(new Set())
  const [coups, setCoups] = useState(0)
  const [vueFin, setVueFin] = useState(false)
  const [duo, setDuo] = useState<Duo | null>(() => (joueurs ? { joueurs, tour: 0, points: [0, 0] } : null))

  useEffect(() => {
    parler(
      joueurs
        ? `Chacun son tour ! On commence par ${joueurs[0].prenom}.`
        : 'Retourne deux cartes pour trouver les animaux pareils.',
    )
  }, [joueurs])

  // Deux cartes différentes : on les laisse visibles un moment, puis on les recache.
  // À deux, c'est ensuite au tour de l'autre joueur.
  useEffect(() => {
    if (retournees.length !== 2) return
    const t = setTimeout(() => {
      setRetournees([])
      if (duo) {
        const tour = duo.tour === 0 ? 1 : 0
        setDuo({ ...duo, tour })
        parler(`À toi, ${duo.joueurs[tour].prenom} !`)
      }
    }, 1300)
    return () => clearTimeout(t)
  }, [retournees, duo])

  const toucher = (i: number) => {
    if (retournees.includes(i) || trouvees.has(cartes[i].animal.e)) return
    jouerCarte()
    // Pressé : toucher une autre carte recache tout de suite les deux précédentes.
    if (retournees.length >= 2) {
      setRetournees([i])
      if (duo) {
        const tour = duo.tour === 0 ? 1 : 0
        setDuo({ ...duo, tour })
        parler(`À toi, ${duo.joueurs[tour].prenom} !`)
      }
      return
    }
    if (retournees.length === 0) {
      setRetournees([i])
      return
    }
    setCoups((c) => c + 1)
    if (cartes[retournees[0]].animal.e === cartes[i].animal.e) {
      setTrouvees((t) => new Set(t).add(cartes[i].animal.e))
      setRetournees([])
      setTimeout(jouerPaire, 180)
      if (duo) {
        const points: [number, number] = [...duo.points]
        points[duo.tour] += 1
        setDuo({ ...duo, points })
        // Pour la dernière paire, c'est l'écran de fin qui parle.
        if (trouvees.size + 1 < TAILLES[niveau].paires) parler(`Bravo ${duo.joueurs[duo.tour].prenom} ! Un point ! Tu rejoues.`)
      }
    } else {
      setRetournees([...retournees, i])
    }
  }

  const recommencer = () => {
    setCartes(distribuer(niveau))
    setRetournees([])
    setTrouvees(new Set())
    setVueFin(false)
    setCoups(0)
    if (duo) {
      // Celui qui n'a pas commencé commence la revanche.
      const joueursRevanche: [Profil, Profil] = [duo.joueurs[1], duo.joueurs[0]]
      setDuo({ joueurs: joueursRevanche, tour: 0, points: [0, 0] })
      parler(`Revanche ! On commence par ${joueursRevanche[0].prenom}.`)
    }
  }

  const fini = trouvees.size === TAILLES[niveau].paires
  // On voit la dernière paire se retourner avant l'écran de fin.
  useEffect(() => {
    if (!fini) return
    const t = setTimeout(() => setVueFin(true), 1000)
    return () => clearTimeout(t)
  }, [fini])
  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      {duo ? (
        <header className="barre jx-barre">
          <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
          <div className="jx-duo">
            {duo.joueurs.map((j, n) => (
              <span
                key={j.id}
                className={'jx-joueur' + (!fini && duo.tour === n ? ' actif' : '')}
                style={{ '--couleur': j.couleur } as React.CSSProperties}
              >
                <Tete profil={j} /> {j.prenom} <b>{duo.points[n]}</b>
              </span>
            ))}
          </div>
          <span />
        </header>
      ) : (
        <BarreJeu jeu={jeu} onRetour={onRetour}>👆 {coups}</BarreJeu>
      )}
      {vueFin && duo ? (
        <FinDuo duo={duo} onEncore={recommencer} onRetour={onRetour} />
      ) : vueFin ? (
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

/** Fin d'une partie à deux : les points de chacun et le gagnant. */
function FinDuo({ duo, onEncore, onRetour }: { duo: Duo; onEncore: () => void; onRetour: () => void }) {
  const [a, b] = duo.points
  const gagnant = a === b ? null : duo.joueurs[a > b ? 0 : 1]
  useEffect(() => {
    parler(gagnant ? `Bravo ${gagnant.prenom}, tu as gagné ! Bien joué tous les deux !` : 'Égalité ! Bravo à tous les deux !')
  }, [gagnant])
  return (
    <div className="jx-fin">
      <h1>{gagnant ? `🏆 ${gagnant.prenom} gagne !` : '🤝 Égalité !'}</h1>
      <div className="jx-duo-fin">
        {duo.joueurs.map((j, n) => (
          <div key={j.id} className={'jx-duo-score' + (gagnant?.id === j.id ? ' gagnant' : '')} style={{ '--couleur': j.couleur } as React.CSSProperties}>
            <span className="jx-niveau-icone"><Tete profil={j} /></span>
            <span className="jx-tuile-nom">{j.prenom}</span>
            <span className="jx-duo-points">{duo.points[n]} 🐾</span>
          </div>
        ))}
      </div>
      <div className="jx-fin-boutons">
        <button className="jx-gros-bouton vert" onClick={onEncore}>🔁 Revanche</button>
        <button className="jx-gros-bouton" onClick={onRetour}>🏠 Retour</button>
      </div>
    </div>
  )
}
