import { useEffect, useRef } from 'react'
import type { Profil } from '../../stockage/db'
import type { ChoixVoiture } from '../../stockage/garage'
import { parler } from '../../ui/parler'
import { demarrerBoucle } from './dessin'
import type { Jeu } from './jeux'
import { COULEURS_VOITURE, MODELES, dessinerVoiture, type TypeVoiture } from './voitures'

/** Petite image d'une voiture (pour les boutons du garage). */
function Vignette({ type, couleur, pilote }: { type: TypeVoiture; couleur: string; pilote: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    // Dessinée une fois (sans animation), à la taille du bouton.
    return demarrerBoucle(canvas, (_dt, ctx, W, H) => {
      ctx.clearRect(0, 0, W, H)
      const t = Math.min(W / 1.9, H / 0.95)
      dessinerVoiture(ctx, type, W / 2, H * 0.52, t, couleur, pilote, 0)
    })
  }, [type, couleur, pilote])
  return <canvas ref={ref} className="jx-garage-vignette" aria-hidden />
}

interface Props {
  profil: Profil
  jeu: Jeu
  choix: ChoixVoiture & { type: TypeVoiture }
  onChoix: (c: ChoixVoiture & { type: TypeVoiture }) => void
  onPartir: () => void
  onRetour: () => void
}

/** Le garage : choisir sa voiture et sa couleur avant la course. */
export function Garage({ profil, jeu, choix, onChoix, onPartir, onRetour }: Props) {
  const grandRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    parler('Bienvenue au garage ! Choisis ta voiture et sa couleur.')
  }, [])

  // La grande voiture tourne ses roues et sautille sur place.
  useEffect(() => {
    const canvas = grandRef.current
    if (!canvas) return
    let temps = 0
    return demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      ctx.clearRect(0, 0, W, H)
      const t = Math.min(W / 2, H / 1.05)
      const saut = Math.abs(Math.sin(temps * 3)) * t * 0.03
      dessinerVoiture(ctx, choix.type, W / 2, H * 0.52 - saut, t, choix.couleur, profil.avatar, temps * 6)
    })
  }, [choix.type, choix.couleur, profil.avatar])

  return (
    <main className="ecran jeux jx-garage" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <header className="barre jx-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="jx-titre"><span aria-hidden>🔧</span> Garage</span>
        <span />
      </header>
      <div className="jx-garage-corps">
        <div className="jx-garage-scene">
          <canvas ref={grandRef} className="jx-canvas" aria-hidden />
        </div>
        <div className="jx-garage-choix">
          <div className="jx-garage-modeles">
            {MODELES.map((m) => (
              <button
                key={m.id}
                className={'jx-garage-modele' + (m.id === choix.type ? ' choisi' : '')}
                aria-label={m.nom}
                onClick={() => {
                  parler(m.dit)
                  onChoix({ ...choix, type: m.id })
                }}
              >
                <Vignette type={m.id} couleur={choix.couleur} pilote={profil.avatar} />
              </button>
            ))}
          </div>
          <div className="jx-garage-couleurs">
            {COULEURS_VOITURE.map((c) => (
              <button
                key={c}
                className={'pastille' + (c === choix.couleur ? ' choisi' : '')}
                style={{ background: c }}
                aria-label="Couleur"
                onClick={() => onChoix({ ...choix, couleur: c })}
              />
            ))}
          </div>
          <button className="jx-gros-bouton vert jx-garage-partir" onClick={onPartir}>🏁 C’est parti !</button>
        </div>
      </div>
    </main>
  )
}
