import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji, nuage } from './dessin'
import { jouerArrivee, jouerBip, jouerBonk, jouerSaut } from './sons'

/*
 * Le grand saut : l'animal de l'enfant court tout seul, il suffit de toucher l'écran pour sauter.
 * La course ne s'arrête pas : elle va de plus en plus vite. On a 3 cœurs ; chaque obstacle touché
 * en coûte un. Quand il n'y a plus de cœur, la partie s'arrête et on compte les mètres parcourus
 * (le record à battre). Le niveau choisi règle la vitesse du départ.
 * Toutes les distances sont comptées en « hauteurs d'écran » (H), pour que le jeu soit pareil
 * sur iPad et sur iPhone, en portrait comme en paysage.
 */

interface Reglage {
  /** Vitesse au départ (H par seconde). */
  depart: number
  /** Gain de vitesse pour chaque H parcouru. */
  acceleration: number
  /** Vitesse la plus grande (H par seconde). */
  max: number
  /** Écart de base entre deux obstacles (H), plus un petit hasard. */
  ecart: [number, number]
  /** Chance qu'un obstacle soit large (deux à la suite). */
  doubles: number
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { depart: 0.5, acceleration: 0.007, max: 1.5, ecart: [1.6, 0.8], doubles: 0 },
  2: { depart: 0.66, acceleration: 0.009, max: 1.8, ecart: [1.25, 0.75], doubles: 0.15 },
  3: { depart: 0.82, acceleration: 0.011, max: 2.1, ecart: [1.0, 0.7], doubles: 0.3 },
}

/** Mètres comptés pour une hauteur d'écran parcourue. */
const METRES_PAR_H = 3
const COEURS = 3
const PALIER = 50 // un petit « bip » tous les 50 mètres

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
const EN_L_AIR = (2 * IMPULSION) / GRAVITE

interface Obstacle {
  x: number // position sur le parcours (H)
  e: string
  taille: number
  largeur: number // 1 ou 2 emojis côte à côte
  touche: boolean
  passe: boolean
}

/** Pose l'obstacle suivant, assez loin pour que l'enfant ait le temps de retomber et de ressauter. */
function obstacleSuivant(r: Reglage, x: number, premier: boolean): Obstacle {
  const o = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]
  const largeur = !premier && Math.random() < r.doubles ? 2 : 1
  return { x, e: o.e, taille: o.taille, largeur, touche: false, passe: false }
}

function ecartApres(r: Reglage, o: Obstacle, vitesse: number): number {
  // Temps en l'air + un temps pour réagir, à la vitesse du moment.
  const minimum = Math.max(r.ecart[0], vitesse * (EN_L_AIR + 0.55) + 0.25)
  return minimum + Math.random() * r.ecart[1] + (o.largeur - 1) * o.taille
}

function metres(distance: number): number {
  return Math.floor(distance * METRES_PAR_H)
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Course sans fin : sauter par-dessus les obstacles, aller le plus loin possible. */
export function Sauts({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [score, setScore] = useState(0) // mètres
  const [coeurs, setCoeurs] = useState(COEURS)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Le toucher de l'écran est lu par la boucle d'animation.
  const demandeSaut = useRef(false)

  useEffect(() => {
    parler("Touche l'écran pour sauter par-dessus les obstacles ! Ça va de plus en plus vite !")
  }, [partie])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const r = REGLAGES[niveau]
    const obstacles: Obstacle[] = []
    let prochainX = 2.2 // où poser le prochain obstacle (H)
    let distance = 0 // chemin parcouru par l'animal (H)
    let vitesse = r.depart
    let hauteurSaut = 0 // au-dessus du sol (H)
    let vy = 0
    let auSol = true
    let clignote = 0 // secondes d'invincibilité après un choc
    let temps = 0
    let enRoute = false
    let vies = COEURS
    let perduA = -1 // moment où le dernier cœur est perdu
    let dernierScore = 0
    let palier = 0
    let bulle = 0 // affichage du palier atteint (s)
    let attente = 0 // depuis combien de temps un toucher attend (l'animal était encore en l'air)

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      const xHeros = Math.min(W * 0.22, H * 0.4) // position fixe de l'animal à l'écran (px)
      const enJeu = enRoute && perduA < 0

      // --- Mouvements ---
      if (demandeSaut.current) {
        if (!enRoute) {
          enRoute = true
          demandeSaut.current = false
        } else if (auSol && perduA < 0) {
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
      if (enJeu) {
        vitesse = Math.min(r.max, r.depart + r.acceleration * distance)
        distance += vitesse * dt
      }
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
      bulle = Math.max(0, bulle - dt)

      // --- Le parcours se fabrique au fur et à mesure, devant l'animal ---
      const devant = distance + W / H + 1
      while (prochainX < devant) {
        const o = obstacleSuivant(r, prochainX, obstacles.length < 2)
        obstacles.push(o)
        // On pose plus loin en pensant à la vitesse qu'on aura en arrivant là.
        const vitesseLa = Math.min(r.max, r.depart + r.acceleration * prochainX)
        prochainX += ecartApres(r, o, vitesseLa)
      }
      while (obstacles.length > 0 && obstacles[0].x < distance - 2) obstacles.shift()

      // --- Mètres ---
      const m = metres(distance)
      if (m !== dernierScore) {
        dernierScore = m
        setScore(m)
        if (Math.floor(m / PALIER) > palier) {
          palier = Math.floor(m / PALIER)
          bulle = 1.4
          jouerBip(true)
        }
      }

      // --- Chocs : on compare des boîtes un peu plus petites que les dessins (le jeu pardonne) ---
      const herosG = distance - HEROS * 0.28
      const herosD = distance + HEROS * 0.28
      for (const o of obstacles) {
        const g = o.x - o.taille * 0.38
        const d = o.x + o.taille * (o.largeur - 1) + o.taille * 0.38
        if (enJeu && !o.passe && !o.touche && clignote <= 0 && herosD > g && herosG < d && hauteurSaut < o.taille * 0.75) {
          o.touche = true
          jouerBonk()
          vies--
          setCoeurs(vies)
          if (vies <= 0) {
            perduA = temps
            jouerArrivee()
          } else clignote = 1.2
        }
        if (!o.passe && herosG > d) o.passe = true
      }
      if (perduA >= 0 && temps - perduA > 1.4) {
        perduA = Infinity // une seule fois
        setScore(metres(distance))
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
      // Obstacles.
      for (const o of obstacles) {
        const x = px(o.x)
        if (x < -H * 0.3 || x > W + H * 0.3) continue
        ctx.globalAlpha = o.touche ? 0.45 : 1
        for (let k = 0; k < o.largeur; k++) emoji(ctx, o.e, x + k * o.taille * H, ySol - (o.taille * H) / 2 + H * 0.01, o.taille * H)
        ctx.globalAlpha = 1
      }
      // L'animal : il rebondit en courant, se penche pendant le saut, clignote après un choc, se couche à la fin.
      const rebond = auSol && enJeu ? Math.abs(Math.sin(temps * (8 + vitesse * 8))) * H * 0.015 : 0
      const yHeros = ySol - hauteurSaut * H - (HEROS * H) / 2 - rebond
      // Ombre au sol, plus petite quand il est haut.
      ctx.fillStyle = '#0003'
      ctx.beginPath()
      ctx.ellipse(xHeros, ySol + 4, HEROS * H * 0.4 * (1 - hauteurSaut), HEROS * H * 0.08, 0, 0, Math.PI * 2)
      ctx.fill()
      if (!(clignote > 0 && Math.floor(temps * 10) % 2 === 0)) {
        ctx.save()
        ctx.translate(xHeros, yHeros)
        if (perduA >= 0) ctx.rotate(-Math.PI / 2 * Math.min(1, (temps - perduA) * 4))
        else ctx.rotate(auSol ? 0 : -Math.max(-0.3, Math.min(0.3, vy * 0.18)))
        emoji(ctx, profil.avatar, 0, 0, HEROS * H, true)
        ctx.restore()
      }
      if (perduA >= 0) emoji(ctx, '💫', xHeros, yHeros - HEROS * H * 0.7, H * 0.08)
      // Vitesse : des petits traits derrière l'animal quand ça va vite.
      if (enJeu && vitesse > r.depart * 1.3) {
        ctx.strokeStyle = '#ffffffaa'
        ctx.lineWidth = Math.max(2, H * 0.006)
        const n = Math.min(4, Math.floor((vitesse / r.depart - 1) * 4))
        for (let k = 0; k < n; k++) {
          const y = yHeros - HEROS * H * 0.3 + k * HEROS * H * 0.2
          const l = H * (0.05 + ((temps * 7 + k * 0.37) % 1) * 0.06)
          ctx.beginPath()
          ctx.moveTo(xHeros - HEROS * H * 0.6, y)
          ctx.lineTo(xHeros - HEROS * H * 0.6 - l, y)
          ctx.stroke()
        }
      }
      // Un palier de 50 mètres atteint : le nombre s'affiche en grand un instant.
      if (bulle > 0) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, bulle * 2)
        ctx.font = '900 ' + Math.round(H * 0.12) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = H * 0.012
        ctx.strokeStyle = '#fff'
        const texte = palier * PALIER + ' m'
        const y = H * (0.42 - (1.4 - bulle) * 0.05)
        ctx.strokeText(texte, W / 2, y)
        ctx.fillStyle = '#f0803c'
        ctx.fillText(texte, W / 2, y)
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
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className="ecran jeux jx-ciel" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> 📏 {score} m
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={score}
          message={score > 1 ? `Tu as couru ${score} mètres.` : 'Tu as couru 1 mètre.'}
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
