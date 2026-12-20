import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji, nuage } from './dessin'
import { jouerArrivee, jouerBonk, jouerSaut } from './sons'

/*
 * Le grand saut : l'animal de l'enfant court tout seul, il suffit de toucher l'écran pour sauter.
 * Toutes les distances sont comptées en « hauteurs d'écran » (H), pour que le jeu soit pareil
 * sur iPad et sur iPhone, en portrait comme en paysage.
 */

interface Reglage {
  /** Vitesse de course (H par seconde). */
  vitesse: number
  /** Nombre d'obstacles jusqu'au drapeau. */
  obstacles: number
  /** Écart entre deux obstacles (H), au hasard entre ces deux valeurs. */
  ecart: [number, number]
  /** Chance qu'un obstacle soit large (deux à la suite). */
  doubles: number
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { vitesse: 0.5, obstacles: 8, ecart: [1.7, 2.5], doubles: 0 },
  2: { vitesse: 0.66, obstacles: 12, ecart: [1.25, 2.0], doubles: 0.15 },
  3: { vitesse: 0.82, obstacles: 16, ecart: [1.0, 1.7], doubles: 0.3 },
}

const OBSTACLES = [
  { e: '🪨', taille: 0.11 },
  { e: '🌵', taille: 0.13 },
  { e: '🪵', taille: 0.1 },
  { e: '🍄', taille: 0.1 },
  { e: '🦔', taille: 0.1 },
  { e: '📦', taille: 0.11 },
]

const SOL = 0.8 // hauteur du sol (fraction de H, depuis le haut)
const HEROS = 0.16 // taille de l'animal
const IMPULSION = 1.65 // vitesse de départ d'un saut (H/s) : saut d'environ 0,32 H
const GRAVITE = 4.2 // (H/s²) : environ 0,8 s en l'air

interface Obstacle {
  x: number // position sur le parcours (H)
  e: string
  taille: number
  largeur: number // 1 ou 2 emojis côte à côte
  touche: boolean
  passe: boolean
}

function creerParcours(niveau: Niveau): { obstacles: Obstacle[]; arrivee: number } {
  const r = REGLAGES[niveau]
  const obstacles: Obstacle[] = []
  let x = 2.2
  for (let i = 0; i < r.obstacles; i++) {
    const o = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]
    const largeur = i > 1 && Math.random() < r.doubles ? 2 : 1
    obstacles.push({ x, e: o.e, taille: o.taille, largeur, touche: false, passe: false })
    x += r.ecart[0] + Math.random() * (r.ecart[1] - r.ecart[0]) + (largeur - 1) * o.taille
  }
  return { obstacles, arrivee: x + 0.6 }
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Jeu de plateforme : sauter par-dessus les obstacles jusqu'au drapeau. */
export function Sauts({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [reussis, setReussis] = useState(0)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Le toucher de l'écran est lu par la boucle d'animation.
  const demandeSaut = useRef(false)

  const total = REGLAGES[niveau].obstacles

  useEffect(() => {
    parler("Touche l'écran pour sauter par-dessus les obstacles !")
  }, [partie])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const r = REGLAGES[niveau]
    const { obstacles, arrivee } = creerParcours(niveau)
    let distance = 0 // chemin parcouru par l'animal (H)
    let hauteurSaut = 0 // au-dessus du sol (H)
    let vy = 0
    let auSol = true
    let clignote = 0 // secondes d'invincibilité après un choc
    let temps = 0
    let enRoute = false
    let arriveA = -1 // moment de l'arrivée
    let franchis = 0
    let attente = 0 // depuis combien de temps un toucher attend (l'animal était encore en l'air)

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      const xHeros = Math.min(W * 0.22, H * 0.4) // position fixe de l'animal à l'écran (px)

      // --- Mouvements ---
      if (demandeSaut.current) {
        if (!enRoute) {
          enRoute = true
          demandeSaut.current = false
        } else if (auSol) {
          vy = IMPULSION
          auSol = false
          demandeSaut.current = false
          jouerSaut()
        } else {
          // Touché un peu trop tôt (encore en l'air) : on garde le toucher un court instant, puis on l'oublie.
          attente += dt
          if (attente > 0.25) demandeSaut.current = false
        }
        if (!demandeSaut.current) attente = 0
      }
      if (enRoute && arriveA < 0) distance += r.vitesse * dt
      if (!auSol) {
        vy -= GRAVITE * dt
        hauteurSaut += vy * dt
        if (hauteurSaut <= 0) {
          hauteurSaut = 0
          vy = 0
          auSol = true
        }
      }
      clignote = Math.max(0, clignote - dt)

      // --- Chocs : on compare des boîtes un peu plus petites que les dessins (le jeu pardonne) ---
      const herosG = distance - HEROS * 0.28
      const herosD = distance + HEROS * 0.28
      for (const o of obstacles) {
        const g = o.x - o.taille * 0.38
        const d = o.x + o.taille * (o.largeur - 1) + o.taille * 0.38
        if (!o.passe && !o.touche && herosD > g && herosG < d && hauteurSaut < o.taille * 0.75) {
          o.touche = true
          clignote = 0.9
          jouerBonk()
        }
        if (!o.passe && herosG > d) {
          o.passe = true
          if (!o.touche) {
            franchis++
            setReussis(franchis)
          }
        }
      }
      if (arriveA < 0 && distance >= arrivee) {
        arriveA = temps
        jouerArrivee()
      }
      if (arriveA >= 0 && temps - arriveA > 1.2) {
        arriveA = Infinity // une seule fois
        setReussis(franchis)
        setFini(true)
      }

      // --- Dessin ---
      const px = (x: number) => xHeros + (x - distance) * H // parcours → écran
      const ySol = H * SOL
      ctx.clearRect(0, 0, W, H)
      // Nuages et collines qui défilent plus lentement (effet de profondeur).
      for (let i = 0; i < 4; i++) {
        const x = ((i * 0.9 - distance * 0.15) % 3.6 + 3.6) % 3.6
        nuage(ctx, x * H - 0.3 * H, H * (0.12 + (i % 2) * 0.1), H * 0.08)
      }
      ctx.fillStyle = '#9fd88a'
      for (let i = 0; i < 6; i++) {
        const x = ((i * 0.8 - distance * 0.35) % 4.8 + 4.8) % 4.8
        ctx.beginPath()
        ctx.ellipse(x * H - 0.4 * H, ySol, H * 0.45, H * 0.2, 0, Math.PI, 0)
        ctx.fill()
      }
      // Le sol : herbe et terre, avec des petits traits qui défilent.
      ctx.fillStyle = '#c98b52'
      ctx.fillRect(0, ySol, W, H - ySol)
      ctx.fillStyle = '#5cbf4a'
      ctx.fillRect(0, ySol, W, H * 0.04)
      ctx.fillStyle = '#b07440'
      for (let x = -((distance * H) % (H * 0.25)); x < W; x += H * 0.25) {
        ctx.fillRect(x, ySol + H * 0.09, H * 0.08, H * 0.02)
      }
      // Drapeau d'arrivée.
      const xA = px(arrivee)
      if (xA < W + H * 0.2) {
        ctx.fillStyle = '#6b4a2b'
        ctx.fillRect(xA - 3, ySol - H * 0.32, 6, H * 0.32)
        emoji(ctx, '🏁', xA + H * 0.06, ySol - H * 0.28, H * 0.12)
      }
      // Obstacles.
      for (const o of obstacles) {
        const x = px(o.x)
        if (x < -H * 0.3 || x > W + H * 0.3) continue
        ctx.globalAlpha = o.touche ? 0.45 : 1
        for (let k = 0; k < o.largeur; k++) emoji(ctx, o.e, x + k * o.taille * H, ySol - (o.taille * H) / 2 + H * 0.01, o.taille * H)
        ctx.globalAlpha = 1
      }
      // L'animal : il rebondit en courant, se penche pendant le saut, clignote après un choc.
      const rebond = auSol && enRoute && arriveA < 0 ? Math.abs(Math.sin(temps * 12)) * H * 0.015 : 0
      const yHeros = ySol - hauteurSaut * H - (HEROS * H) / 2 - rebond
      // Ombre au sol, plus petite quand il est haut.
      ctx.fillStyle = '#0003'
      ctx.beginPath()
      ctx.ellipse(xHeros, ySol + 4, HEROS * H * 0.4 * (1 - hauteurSaut), HEROS * H * 0.08, 0, 0, Math.PI * 2)
      ctx.fill()
      if (!(clignote > 0 && Math.floor(temps * 10) % 2 === 0)) {
        ctx.save()
        ctx.translate(xHeros, yHeros)
        ctx.rotate(auSol ? 0 : -Math.max(-0.3, Math.min(0.3, vy * 0.18)))
        emoji(ctx, profil.avatar, 0, 0, HEROS * H, true)
        ctx.restore()
      }
      // Avant le départ : une main qui montre où toucher.
      if (!enRoute) {
        const s = 1 + Math.sin(temps * 5) * 0.1
        emoji(ctx, '👆', W / 2, H * 0.45, H * 0.16 * s)
      }
    })
    return arreter
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, niveau, profil.avatar])

  const sauter = (e: React.PointerEvent) => {
    e.preventDefault()
    demandeSaut.current = true
  }

  const recommencer = () => {
    setReussis(0)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className="ecran jeux jx-ciel" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>✅ {reussis} / {total}</BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={reussis}
          message={`Tu as réussi ${reussis} saut${reussis > 1 ? 's' : ''} sur ${total}.`}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div className="jx-scene" onPointerDown={sauter}>
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
