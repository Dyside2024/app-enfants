import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { SceneSaut, type ObstacleVu, type SorteObstacleSaut } from './scene3d/saut'
import { jouerArrivee, jouerBip, jouerBonk, jouerSaut } from './sons'

/*
 * Le grand saut : l'animal de l'enfant court tout seul, il suffit de toucher l'écran pour sauter.
 * La course ne s'arrête pas : elle va de plus en plus vite. On a 3 cœurs ; chaque obstacle touché
 * en coûte un. Quand il n'y a plus de cœur, la partie s'arrête et on compte les mètres parcourus
 * (le record à battre). Pas de niveaux : le départ est lent et facile pour tout le monde.
 * Toutes les distances sont comptées en « hauteurs d'écran » (H), pour que le jeu soit pareil
 * sur iPad et sur iPhone, en portrait comme en paysage.
 * Ce fichier contient les règles ; tout ce qu'on voit est en 3D (scene3d/saut.ts, animaux dans scene3d/animaux.ts),
 * les textes par-dessus sont dessinés ici.
 */

/** Vitesse au départ, gain pour chaque H parcouru, et vitesse la plus grande (H par seconde). */
const VITESSE = { depart: 0.5, acceleration: 0.008, max: 2.1 }
/** Au bout de combien de H le parcours est le plus dur (obstacles rapprochés, souvent doubles) : 300 mètres. */
const PLEINE_DIFFICULTE = 100

function vitesseA(x: number): number {
  return Math.min(VITESSE.max, VITESSE.depart + VITESSE.acceleration * x)
}

/** De 0 (départ, facile) à 1 (très loin, difficile). */
function difficulteA(x: number): number {
  return Math.min(1, x / PLEINE_DIFFICULTE)
}

/** Mètres comptés pour une hauteur d'écran parcourue. */
const METRES_PAR_H = 3
const COEURS = 3
const PALIER = 50 // tous les 50 mètres : un petit « bip », un panneau et un nouveau paysage

const OBSTACLES: { e: SorteObstacleSaut; taille: number }[] = [
  { e: 'rocher', taille: 0.11 },
  { e: 'cactus', taille: 0.13 },
  { e: 'buche', taille: 0.1 },
  { e: 'champignon', taille: 0.1 },
  { e: 'herisson', taille: 0.1 },
  { e: 'caisse', taille: 0.11 },
]

const HEROS = 0.16 // taille de l'animal
const IMPULSION = 1.65 // vitesse de départ d'un saut (H/s) : saut d'environ 0,32 H
const GRAVITE = 4.2 // (H/s²) : environ 0,8 s en l'air
const EN_L_AIR = (2 * IMPULSION) / GRAVITE

/** Place sur le parcours et taille en H ; largeur : 1 ou 2 objets côte à côte. */
interface Obstacle extends ObstacleVu {
  passe: boolean
}

/** Pose l'obstacle suivant, assez loin pour que l'enfant ait le temps de retomber et de ressauter. */
function obstacleSuivant(x: number): Obstacle {
  const o = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]
  const largeur = Math.random() < 0.35 * difficulteA(x) - 0.03 ? 2 : 1 // jamais de double au début
  return { x, e: o.e, taille: o.taille, largeur, touche: false, passe: false }
}

function ecartApres(o: Obstacle): number {
  // Temps en l'air + un temps pour réagir, à la vitesse du moment.
  const minimum = Math.max(1.6 - 0.6 * difficulteA(o.x), vitesseA(o.x) * (EN_L_AIR + 0.55) + 0.25)
  return minimum + Math.random() * 0.8 + (o.largeur - 1) * o.taille
}

function metres(distance: number): number {
  return Math.floor(distance * METRES_PAR_H)
}

interface Props {
  profil: Profil
  jeu: Jeu
  onRetour: () => void
}

/** Course sans fin : sauter par-dessus les obstacles, aller le plus loin possible. */
export function Sauts({ profil, jeu, onRetour }: Props) {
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
    const obstacles: Obstacle[] = []
    let prochainX = 2.2 // où poser le prochain obstacle (H)
    let distance = 0 // chemin parcouru par l'animal (H)
    let vitesse = VITESSE.depart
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

    const scene = new SceneSaut(profil.avatar, PALIER / METRES_PAR_H, (k) => k * PALIER + ' m')
    canvas.before(scene.toile)

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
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
          scene.sauter()
        } else {
          // Touché un peu trop tôt (encore en l'air) : on garde le toucher un court instant, puis on l'oublie.
          attente += dt
          if (attente > 0.25) demandeSaut.current = false
        }
        if (!demandeSaut.current) attente = 0
      }
      if (enJeu) {
        vitesse = vitesseA(distance)
        distance += vitesse * dt
      }
      if (!auSol) {
        vy -= GRAVITE * dt
        hauteurSaut += vy * dt
        if (hauteurSaut <= 0) {
          hauteurSaut = 0
          vy = 0
          auSol = true
          scene.atterrir()
        }
      }
      clignote = Math.max(0, clignote - dt)
      bulle = Math.max(0, bulle - dt)

      // --- Le parcours se fabrique au fur et à mesure, devant l'animal ---
      const devant = distance + scene.devant(W, H)
      while (prochainX < devant) {
        const o = obstacleSuivant(prochainX)
        obstacles.push(o)
        prochainX += ecartApres(o)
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
          scene.choquer(hauteurSaut)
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
      const perdu = perduA < 0 ? -1 : perduA === Infinity ? 9 : temps - perduA
      scene.dessiner({ dt, temps, distance, vitesse, hauteur: hauteurSaut, vy, auSol, enJeu: enRoute && perduA < 0, clignote, perdu, obstacles }, W, H)
      ctx.clearRect(0, 0, W, H)
      // Un palier de 50 mètres atteint : le nombre s'affiche en grand un instant.
      if (bulle > 0) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, bulle * 2)
        ctx.font = '900 ' + Math.round(Math.min(H * 0.12, W * 0.2)) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = H * 0.012
        ctx.strokeStyle = '#fff'
        const texte = palier * PALIER + ' m'
        const y = H * (0.3 - (1.4 - bulle) * 0.05)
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
    return () => {
      arreter()
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, profil.avatar])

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
    <main className="ecran jeux jx-plein jx-ciel" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> 📏 {score} m
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={null}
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
