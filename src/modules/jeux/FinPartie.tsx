import { useEffect, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { enregistrerPartie } from '../../stockage/jeux'
import { parler } from '../../ui/parler'
import type { Jeu } from './jeux'
import { jouerBravo, jouerEtoiles } from './sons'

interface Props {
  profil: Profil
  jeu: Jeu
  /** null pour un jeu sans niveaux. */
  niveau: number | null
  score: number
  /** Phrase dite et affichée sous « Bravo » (ex. « Tu as trouvé toutes les paires en 14 coups »). */
  message: string
  onEncore: () => void
  onRetour: () => void
  /** Boutons en plus, à côté de « Encore » (ex. le garage de la course). */
  autresBoutons?: React.ReactNode
}

/** Écran de fin de partie : enregistre le score et fête un nouveau record. */
export function FinPartie({ profil, jeu, niveau, score, message, onEncore, onRetour, autresBoutons }: Props) {
  const [record, setRecord] = useState<boolean | null>(null)

  useEffect(() => {
    let annule = false
    jouerBravo()
    void enregistrerPartie(profil.id, jeu.id, niveau, score, jeu.plusPetitEstMieux).then((r) => {
      if (annule) return
      setRecord(r.record)
      if (r.record) jouerEtoiles(6, 0.1)
      parler(`Bravo ${profil.prenom} ! ${message}${r.record ? ' Nouveau record !' : ''}`)
    })
    return () => {
      annule = true
    }
    // Une seule fois par partie terminée.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="jx-fin">
      <div className="jx-confettis" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.15}s`, background: ['#f5c518', '#e8506a', '#2fb380', '#3a8ee6', '#8e6cef'][i % 5] }} />
        ))}
      </div>
      <h1>Bravo {profil.prenom} !</h1>
      <p className="jx-fin-message">{message}</p>
      {record && <p className="jx-nouveau-record">🏆 Nouveau record !</p>}
      <div className="jx-fin-boutons">
        <button className="jx-gros-bouton vert" onClick={onEncore}>🔁 Encore</button>
        {autresBoutons}
        <button className="jx-gros-bouton" onClick={onRetour}>🏠 Retour</button>
      </div>
    </div>
  )
}

/** Barre du haut commune aux jeux. */
export function BarreJeu({ jeu, onRetour, children }: { jeu: Jeu; onRetour: () => void; children?: React.ReactNode }) {
  return (
    <header className="barre jx-barre">
      <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
      <span className="jx-titre pancarte"><span aria-hidden>{jeu.icone}</span> {jeu.nom}</span>
      <span className="jx-compteur">{children}</span>
    </header>
  )
}
