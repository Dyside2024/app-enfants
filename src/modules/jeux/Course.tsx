import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { jouerArrivee, jouerBip, jouerBonk, jouerTurbo } from './sons'

/*
 * Course de voitures : la voiture de l'enfant (à sa couleur, avec son animal au volant) roule toute seule
 * sur une route à 3 files. On touche la file où l'on veut aller pour éviter les obstacles et attraper
 * les éclairs (turbo). Trois copains font la course en même temps : leur avance est montrée en haut.
 * Distances en « hauteurs d'écran » (H).
 */

interface Reglage {
  vitesse: number // H par seconde
  longueur: number // longueur de la course (H)
  ecart: number // distance entre deux rangées d'obstacles (H)
  deuxObstacles: number // chance qu'une rangée bouche deux files
  rivaux: [number, number, number] // vitesse des copains (fraction de la vitesse normale)
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { vitesse: 0.9, longueur: 26, ecart: 2.6, deuxObstacles: 0, rivaux: [0.9, 0.82, 0.74] },
  2: { vitesse: 1.15, longueur: 40, ecart: 2.0, deuxObstacles: 0.3, rivaux: [0.93, 0.86, 0.78] },
  3: { vitesse: 1.4, longueur: 56, ecart: 1.6, deuxObstacles: 0.55, rivaux: [0.96, 0.9, 0.82] },
}

const RIVAUX = [
  { e: '🐢', couleur: '#2fb380' },
  { e: '🐰', couleur: '#8e6cef' },
  { e: '🦊', couleur: '#f0803c' },
]

const OBSTACLES = ['🚧', '🪨', '🛢️', '📦']
const FILES = 3
const HAUT_ROUTE = 0.2 // haut de la route (fraction de H)
const BAS_ROUTE = 0.95
const DUREE_TURBO = 1.6
const RALENTI = 1.3 // secondes pour repartir après un choc

const PLACES = ['Première place !', 'Deuxième place !', 'Troisième place !', 'Quatrième place !']
const MEDAILLES = ['🥇', '🥈', '🥉', '4ᵉ']

interface Chose {
  x: number // position sur la course (H)
  file: number
  sorte: 'obstacle' | 'turbo'
  e: string
  prise: boolean
  envol: number // animation après un choc (s)
}

function creerCourse(niveau: Niveau): Chose[] {
  const r = REGLAGES[niveau]
  const choses: Chose[] = []
  for (let x = 4; x < r.longueur - 2; x += r.ecart * (0.8 + Math.random() * 0.4)) {
    const files = [0, 1, 2].sort(() => Math.random() - 0.5)
    const nb = Math.random() < r.deuxObstacles ? 2 : 1
    for (let i = 0; i < nb; i++) {
      choses.push({ x, file: files[i], sorte: 'obstacle', e: OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)], prise: false, envol: 0 })
    }
    // Un éclair de temps en temps, dans une file libre, un peu plus loin.
    if (Math.random() < 0.35) choses.push({ x: x + r.ecart * 0.5, file: files[2], sorte: 'turbo', e: '⚡', prise: false, envol: 0 })
  }
  return choses
}

/** La voiture vue de côté, dessinée à la main, avec l'animal au volant. */
function voiture(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, couleur: string, pilote: string, roues: number) {
  ctx.save()
  ctx.translate(x, y)
  // Ombre
  ctx.fillStyle = '#0003'
  ctx.beginPath()
  ctx.ellipse(0, t * 0.32, t * 0.75, t * 0.08, 0, 0, Math.PI * 2)
  ctx.fill()
  // Pilote (derrière le pare-brise)
  emoji(ctx, pilote, -t * 0.05, -t * 0.22, t * 0.42, true)
  // Carrosserie
  ctx.fillStyle = couleur
  ctx.strokeStyle = '#0005'
  ctx.lineWidth = Math.max(2, t * 0.03)
  ctx.beginPath()
  ctx.moveTo(-t * 0.72, t * 0.2)
  ctx.lineTo(-t * 0.72, -t * 0.02)
  ctx.quadraticCurveTo(-t * 0.7, -t * 0.12, -t * 0.5, -t * 0.12)
  ctx.lineTo(t * 0.15, -t * 0.12)
  ctx.quadraticCurveTo(t * 0.4, -t * 0.1, t * 0.7, t * 0.02)
  ctx.quadraticCurveTo(t * 0.78, t * 0.08, t * 0.75, t * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  // Bande et phare
  ctx.fillStyle = '#ffffffaa'
  ctx.fillRect(-t * 0.6, t * 0.02, t * 1.2, t * 0.05)
  ctx.fillStyle = '#ffe680'
  ctx.beginPath()
  ctx.arc(t * 0.66, t * 0.06, t * 0.05, 0, Math.PI * 2)
  ctx.fill()
  // Roues qui tournent
  for (const rx of [-t * 0.45, t * 0.45]) {
    ctx.fillStyle = '#2b2b2b'
    ctx.beginPath()
    ctx.arc(rx, t * 0.2, t * 0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ddd'
    ctx.lineWidth = Math.max(2, t * 0.025)
    ctx.beginPath()
    for (let k = 0; k < 2; k++) {
      const a = roues + (k * Math.PI) / 2
      ctx.moveTo(rx - Math.cos(a) * t * 0.09, t * 0.2 - Math.sin(a) * t * 0.09)
      ctx.lineTo(rx + Math.cos(a) * t * 0.09, t * 0.2 + Math.sin(a) * t * 0.09)
    }
    ctx.stroke()
  }
  ctx.restore()
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Course de voitures contre trois copains. */
export function Course({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [fin, setFin] = useState<{ rang: number; secondes: number } | null>(null)
  const [place, setPlace] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileVoulue = useRef(1)
  const depart = useRef(false)

  useEffect(() => {
    parler('Touche la route pour changer de file. Évite les obstacles et attrape les éclairs !')
  }, [partie])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fin) return
    const r = REGLAGES[niveau]
    const choses = creerCourse(niveau)
    fileVoulue.current = 1
    depart.current = false
    let file = 1 // position verticale de la voiture (en files, glisse vers fileVoulue)
    let distance = 0
    let vitesse = 0
    let ralenti = 0 // temps restant après un choc
    let turbo = 0
    let temps = 0
    let compte = -1 // compte à rebours (s) ; -1 = pas commencé
    let chrono = -1 // temps de course ; -1 = pas parti
    let arrivee = -1
    let roues = 0
    let tremble = 0
    let dernierePlace = -1
    const bips = new Set<number>()

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      // --- Compte à rebours 3, 2, 1, partez ---
      if (compte < 0 && depart.current) compte = 0
      if (compte >= 0 && chrono < 0) {
        compte += dt
        const n = Math.floor(compte)
        if (!bips.has(n)) {
          bips.add(n)
          if (n < 3) jouerBip()
          else {
            jouerBip(true)
            parler('Partez !')
            chrono = 0
          }
        }
      }
      // --- La voiture ---
      const enCourse = chrono >= 0 && arrivee < 0
      if (chrono >= 0) chrono += enCourse ? dt : 0
      ralenti = Math.max(0, ralenti - dt)
      turbo = Math.max(0, turbo - dt)
      tremble = Math.max(0, tremble - dt)
      let cible = 0
      if (chrono >= 0) cible = r.vitesse * (turbo > 0 ? 1.6 : 1) * (1 - 0.7 * (ralenti / RALENTI))
      if (arrivee >= 0) cible = r.vitesse * 0.5
      vitesse += (cible - vitesse) * Math.min(1, dt * 3)
      distance += vitesse * dt
      roues += vitesse * dt * 25
      file += (fileVoulue.current - file) * Math.min(1, dt * 10)

      // --- Chocs et éclairs ---
      for (const c of choses) {
        if (c.prise) {
          c.envol += dt
          continue
        }
        if (Math.abs(c.x - distance) < 0.17 && Math.abs(c.file - file) < 0.5) {
          c.prise = true
          if (c.sorte === 'turbo') {
            turbo = DUREE_TURBO
            jouerTurbo()
          } else if (turbo <= 0) {
            ralenti = RALENTI
            tremble = 0.4
            jouerBonk()
          }
        }
      }
      if (arrivee < 0 && distance >= r.longueur) {
        arrivee = temps
        jouerArrivee()
      }
      // Les copains : chacun sa vitesse, à partir du « partez ».
      const avanceRivaux = r.rivaux.map((v) => Math.min(r.longueur, Math.max(0, chrono) * r.vitesse * v))
      // Place actuelle (pendant la course) ou finale (à l'arrivée).
      const tempsFinal = arrivee >= 0 ? chrono : 0
      const rang = arrivee >= 0
        ? 1 + r.rivaux.filter((v) => r.longueur / (r.vitesse * v) < tempsFinal).length
        : 1 + avanceRivaux.filter((d) => d > distance).length
      if (rang !== dernierePlace && chrono >= 0) {
        dernierePlace = rang
        setPlace(rang)
      }
      if (arrivee >= 0 && temps - arrivee > 1.5) {
        arrivee = Infinity
        setFin({ rang, secondes: Math.max(1, Math.round(chrono)) })
      }

      // --- Dessin ---
      const hautRoute = H * HAUT_ROUTE
      const basRoute = H * BAS_ROUTE
      const hFile = (basRoute - hautRoute) / FILES
      const xVoiture = Math.min(W * 0.2, H * 0.35)
      const px = (x: number) => xVoiture + (x - distance) * H
      const yFile = (f: number) => hautRoute + hFile * (f + 0.5)
      ctx.clearRect(0, 0, W, H)
      // Herbe et arbres en haut.
      ctx.fillStyle = '#7fcf6a'
      ctx.fillRect(0, H * 0.08, W, hautRoute - H * 0.08)
      for (let x = -((distance * H * 0.9) % (H * 0.5)); x < W + H * 0.5; x += H * 0.5) emoji(ctx, '🌳', x, H * 0.12, H * 0.1)
      ctx.fillStyle = '#7fcf6a'
      ctx.fillRect(0, basRoute, W, H - basRoute)
      // Route et lignes blanches qui défilent.
      ctx.fillStyle = '#555b66'
      ctx.fillRect(0, hautRoute, W, basRoute - hautRoute)
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, hautRoute, W, H * 0.012)
      ctx.fillRect(0, basRoute - H * 0.012, W, H * 0.012)
      ctx.fillStyle = '#ffffffbb'
      for (let f = 1; f < FILES; f++) {
        const y = hautRoute + hFile * f
        for (let x = -((distance * H) % (H * 0.4)); x < W; x += H * 0.4) ctx.fillRect(x, y - 3, H * 0.2, 6)
      }
      // Ligne d'arrivée en damier.
      const xA = px(r.longueur)
      if (xA < W + 50 && xA > -100) {
        const c = hFile / 4
        for (let i = 0; i < FILES * 4; i++) {
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff'
            ctx.fillRect(xA + j * c, hautRoute + i * c, c, c)
          }
        }
      }
      // Ligne de départ.
      const xD = px(0)
      if (xD > -20) {
        ctx.fillStyle = '#fff'
        ctx.fillRect(xD + H * 0.12, hautRoute, 8, basRoute - hautRoute)
      }
      // Obstacles et éclairs.
      for (const c of choses) {
        const x = px(c.x)
        if (x < -H * 0.3 || x > W + H * 0.3) continue
        if (c.prise && c.sorte === 'turbo') continue
        if (c.prise) {
          // L'obstacle touché s'envole en tournant.
          if (c.envol > 1) continue
          ctx.save()
          ctx.globalAlpha = 1 - c.envol
          ctx.translate(x + c.envol * H * 0.3, yFile(c.file) - c.envol * H * 0.4)
          ctx.rotate(c.envol * 8)
          emoji(ctx, c.e, 0, 0, hFile * 0.55)
          ctx.restore()
          continue
        }
        const s = c.sorte === 'turbo' ? 1 + Math.sin(temps * 8) * 0.1 : 1
        emoji(ctx, c.e, x, yFile(c.file), hFile * 0.55 * s)
      }
      // La voiture de l'enfant.
      const secousse = tremble > 0 ? Math.sin(temps * 60) * hFile * 0.05 : 0
      if (turbo > 0) {
        for (let k = 0; k < 3; k++) emoji(ctx, '🔥', xVoiture - hFile * (0.75 + k * 0.22), yFile(file) + hFile * 0.08, hFile * (0.3 - k * 0.06))
      }
      voiture(ctx, xVoiture + secousse, yFile(file), hFile * 0.95, profil.couleur, profil.avatar, roues)
      // L'avance de chacun vers le drapeau, en haut de l'écran.
      const xg = W * 0.08
      const xd = W * 0.9
      ctx.fillStyle = '#ffffffcc'
      ctx.fillRect(xg, H * 0.035, xd - xg, H * 0.01)
      emoji(ctx, '🏁', xd + H * 0.035, H * 0.04, H * 0.05)
      RIVAUX.forEach((riv, i) => emoji(ctx, riv.e, xg + (xd - xg) * (avanceRivaux[i] / r.longueur), H * 0.04, H * 0.045))
      emoji(ctx, profil.avatar, xg + (xd - xg) * Math.min(1, distance / r.longueur), H * 0.04, H * 0.06)
      // Avant le départ et compte à rebours.
      if (!depart.current) {
        const s = 1 + Math.sin(temps * 5) * 0.1
        emoji(ctx, '👆', W / 2, H * 0.55, H * 0.16 * s)
      } else if (chrono < 0 || chrono < 0.8) {
        const texte = chrono < 0 ? String(3 - Math.floor(Math.max(0, compte))) : 'GO'
        ctx.font = '900 ' + Math.round(H * 0.22) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = H * 0.015
        ctx.strokeStyle = '#fff'
        ctx.strokeText(texte, W / 2, H * 0.55)
        ctx.fillStyle = chrono < 0 ? '#e8506a' : '#2fb380'
        ctx.fillText(texte, W / 2, H * 0.55)
      }
    })
    return arreter
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fin, niveau, profil.avatar, profil.couleur])

  const toucher = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!depart.current) {
      depart.current = true
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const y = (e.clientY - r.top) / r.height
    const f = Math.floor(((y - HAUT_ROUTE) / (BAS_ROUTE - HAUT_ROUTE)) * FILES)
    fileVoulue.current = Math.max(0, Math.min(FILES - 1, f))
  }

  const recommencer = () => {
    setPlace(0)
    setFin(null)
    setPartie((p) => p + 1)
  }

  return (
    <main className="ecran jeux jx-route" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>{place > 0 ? MEDAILLES[place - 1] : '🏎️'}</BarreJeu>
      {fin ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={fin.secondes}
          message={`${PLACES[fin.rang - 1]} Tu as fini la course en ${fin.secondes} secondes.`}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div className="jx-scene" onPointerDown={toucher}>
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
