import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import type { ChoixVoiture } from '../../stockage/garage'
import { imagePilote } from '../../personnage/scenes'
import { surveiller } from '../../rendu/reprise'
import { parler } from '../../ui/parler'
import { demarrerBoucle } from './dessin'
import type { Jeu } from './jeux'
import { Vitrine } from './course3d/vitrine'
import { COULEURS_VOITURE, MODELES, type TypeVoiture } from './voitures'

/** Une vignette par image affichée : six voitures d'un coup figeraient le garage un instant. */
const file: (() => void)[] = []
let enRoute = false
function chacuneSonTour(dessiner: () => void) {
  if (!file.includes(dessiner)) file.push(dessiner)
  if (enRoute) return
  enRoute = true
  const suivante = () => {
    file.shift()?.()
    enRoute = file.length > 0
    if (enRoute) requestAnimationFrame(suivante)
  }
  requestAnimationFrame(suivante)
}

/** Petite image d'une voiture (pour les boutons du garage), vue de trois quarts. */
function Vignette({ vitrine, type, couleur }: { vitrine: Vitrine; type: TypeVoiture; couleur: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    // Une image fixe : redessinée seulement quand la taille du bouton change (rotation de l'iPad).
    const dessiner = () => {
      const { width, height } = canvas.getBoundingClientRect()
      if (width === 0 || height === 0) return
      const finesse = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * finesse)
      canvas.height = Math.round(height * finesse)
      const ctx = canvas.getContext('2d')!
      ctx.scale(finesse, finesse)
      vitrine.dessiner(ctx, width, height, type, couleur, -2.3, 0, false)
    }
    const obs = new ResizeObserver(() => chacuneSonTour(dessiner)) // appelé aussi une première fois tout de suite
    obs.observe(canvas)
    return () => {
      obs.disconnect()
      const i = file.indexOf(dessiner)
      if (i >= 0) file.splice(i, 1)
    }
  }, [vitrine, type, couleur])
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
  const [vitrine, setVitrine] = useState<Vitrine | null>(null)
  /** Augmente quand iOS nous a repris la surface 3D : on la refait. */
  const [essai, setEssai] = useState(0)

  useEffect(() => {
    parler('Bienvenue au garage ! Choisis ta voiture et sa couleur.')
  }, [])

  const premier = useRef([choix.type, choix.couleur] as const)
  const pilote = imagePilote(profil)
  useEffect(() => {
    let v: Vitrine | null = null
    let parti = false
    let lacher = () => {}
    const ouvrir = () => {
      if (parti) return
      const neuve = (v = new Vitrine(pilote))
      lacher = surveiller(neuve.toile, () => setEssai((n) => n + 1), () => {})
      const montrer = () => {
        if (!parti) setVitrine(neuve)
      }
      neuve.preparer(...premier.current).then(montrer, montrer)
    }
    // Les petites voitures sont des images fixes : on attend que la tête du pilote soit prête.
    const image = new Image()
    image.onload = ouvrir
    image.onerror = ouvrir
    image.src = pilote
    return () => {
      parti = true
      lacher()
      v?.liberer()
      setVitrine(null)
    }
  }, [pilote, essai])

  // La grande voiture tourne sur son plateau.
  useEffect(() => {
    const canvas = grandRef.current
    if (!canvas || !vitrine) return
    let temps = 0
    return demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      vitrine.dessiner(ctx, W, H, choix.type, choix.couleur, -2.5 + temps * 0.6, temps, true)
    }, undefined, true)
  }, [vitrine, choix.type, choix.couleur])

  return (
    <main className="ecran jeux jx-garage" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <header className="barre jx-barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <span className="jx-titre pancarte"><span aria-hidden>🔧</span> Garage</span>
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
                {vitrine && <Vignette vitrine={vitrine} type={m.id} couleur={choix.couleur} />}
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
