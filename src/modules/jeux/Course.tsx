import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { Garage } from './Garage'
import { COULEURS_VOITURE, MODELES, type TypeVoiture } from './voitures'
import { SceneCourse, type ObjetPiste } from './course3d/scene'
import { SORTES_OBSTACLES } from './course3d/decors'
import { choisirVoiture, voitureChoisie } from '../../stockage/garage'
import { jouerArrivee, jouerBip, jouerBonk, jouerTurbo } from './sons'

/*
 * Course de voitures, sans fin : avant de partir, on passe au garage choisir sa voiture et sa couleur
 * (garage.ts garde le choix de chaque enfant). La voiture (avec l'animal de l'enfant au volant) roule
 * toute seule sur une route à 3 files, de plus en plus vite. Ce fichier contient les règles du jeu ; tout ce
 * qu'on voit de la route est en 3D (course3d/scene.ts), les textes par-dessus sont dessinés ici. On touche la file où l'on veut aller pour
 * éviter les obstacles et attraper les éclairs (turbo : on fonce et on ne craint rien).
 * On a 3 cœurs ; chaque obstacle touché en coûte un. Le record, ce sont les mètres parcourus.
 * Le niveau choisi règle la vitesse du départ. Distances en « hauteurs d'écran » (H).
 */

interface Reglage {
  depart: number // vitesse au départ (H par seconde)
  acceleration: number // gain de vitesse pour chaque H parcouru
  max: number // vitesse la plus grande
  deuxObstacles: number // chance qu'une rangée bouche deux files (au départ)
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { depart: 0.9, acceleration: 0.006, max: 2.4, deuxObstacles: 0 },
  2: { depart: 1.15, acceleration: 0.008, max: 2.8, deuxObstacles: 0.25 },
  3: { depart: 1.4, acceleration: 0.01, max: 3.2, deuxObstacles: 0.45 },
}

const DEVANT = 13 // la route est prête aussi loin devant (H) : on voit loin en 3D
const DUREE_TURBO = 1.6
const RALENTI = 1.3 // secondes pour repartir après un choc
const COEURS = 3
const METRES_PAR_H = 1.5
const PALIER = 50 // tous les 50 mètres : un petit « bip », une arche et un nouveau paysage

function vitesseA(r: Reglage, x: number): number {
  return Math.min(r.max, r.depart + r.acceleration * x)
}

/** Pose une rangée d'obstacles (et parfois un éclair) en x. Renvoie la place de la rangée suivante. */
function poserRangee(r: Reglage, choses: ObjetPiste[], x: number): number {
  const v = vitesseA(r, x)
  const files = [0, 1, 2].sort(() => Math.random() - 0.5)
  // Plus on va loin, plus il y a de rangées à deux obstacles (une file reste toujours libre).
  const chanceDeux = Math.min(0.6, r.deuxObstacles + x * 0.004)
  const nb = x > 6 && Math.random() < chanceDeux ? 2 : 1
  for (let i = 0; i < nb; i++) {
    choses.push({ x, file: files[i], sorte: 'obstacle', e: SORTES_OBSTACLES[Math.floor(Math.random() * SORTES_OBSTACLES.length)], prise: false, envol: 0 })
  }
  // L'écart suit la vitesse : il faut toujours environ 1,5 seconde pour changer de file.
  const ecart = Math.max(1.6, v * 1.5) * (0.85 + Math.random() * 0.35)
  // Un éclair de temps en temps, dans une file libre, entre deux rangées.
  if (Math.random() < 0.3) choses.push({ x: x + ecart * 0.5, file: files[2], sorte: 'turbo', e: 'eclair', prise: false, envol: 0 })
  return x + ecart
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

/** Course de voitures sans fin : aller le plus loin possible. */
export function Course({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [auGarage, setAuGarage] = useState(true)
  const [maVoiture, setMaVoiture] = useState(() => {
    const garde = voitureChoisie(profil.id)
    const type = MODELES.find((m) => m.id === garde?.type)?.id ?? 'course'
    return { type: type as TypeVoiture, couleur: garde?.couleur ?? profil.couleur ?? COULEURS_VOITURE[0] }
  })
  const [fini, setFini] = useState(false)
  const [score, setScore] = useState(0) // mètres
  const [coeurs, setCoeurs] = useState(COEURS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SceneCourse | null>(null)
  const fileVoulue = useRef(1)
  const depart = useRef(false)

  useEffect(() => {
    if (auGarage) return
    parler('Touche la route pour changer de file. Évite les obstacles et attrape les éclairs ! Ça va de plus en plus vite !')
  }, [partie, auGarage])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini || auGarage) return
    const r = REGLAGES[niveau]
    const choses: ObjetPiste[] = []
    let prochaineRangee = 4
    fileVoulue.current = 1
    depart.current = false
    let file = 1 // place de la voiture sur la route (en files, glisse vers fileVoulue)
    let distance = 0
    let vitesse = 0
    let ralenti = 0 // temps restant après un choc
    let turbo = 0
    let temps = 0
    let compte = -1 // compte à rebours (s) ; -1 = pas commencé
    let chrono = -1 // temps de course ; -1 = pas parti
    let tremble = 0
    let vies = COEURS
    let perduA = -1
    let dernierScore = 0
    let palier = 0
    let bulle = 0
    const bips = new Set<number>()

    const scene = new SceneCourse(maVoiture.type, maVoiture.couleur, profil.avatar, PALIER / METRES_PAR_H, (k) => k * PALIER + ' m')
    scene.toile.className = 'jx-canvas'
    canvas.before(scene.toile)
    sceneRef.current = scene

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
      const enCourse = chrono >= 0 && perduA < 0
      if (chrono >= 0) chrono += dt
      ralenti = Math.max(0, ralenti - dt)
      turbo = Math.max(0, turbo - dt)
      tremble = Math.max(0, tremble - dt)
      bulle = Math.max(0, bulle - dt)
      let cible = 0
      if (enCourse) cible = vitesseA(r, distance) * (turbo > 0 ? 1.5 : 1) * (1 - 0.7 * (ralenti / RALENTI))
      vitesse += (cible - vitesse) * Math.min(1, dt * (perduA >= 0 ? 2 : 3))
      distance += vitesse * dt
      file += (fileVoulue.current - file) * Math.min(1, dt * 10)

      // --- La route se fabrique au fur et à mesure, devant la voiture ---
      while (prochaineRangee < distance + DEVANT) prochaineRangee = poserRangee(r, choses, prochaineRangee)
      while (choses.length > 0 && choses[0].x < distance - 2 && (choses[0].envol > 1 || !choses[0].prise)) choses.shift()

      // --- Chocs et éclairs ---
      for (const c of choses) {
        if (c.prise) {
          c.envol += dt
          continue
        }
        if (perduA < 0 && Math.abs(c.x - distance) < 0.17 && Math.abs(c.file - file) < 0.5) {
          c.prise = true
          scene.eclater(c.file, c.sorte)
          if (c.sorte === 'turbo') {
            turbo = DUREE_TURBO
            jouerTurbo()
          } else if (turbo <= 0) {
            ralenti = RALENTI
            tremble = 0.4
            jouerBonk()
            vies--
            setCoeurs(vies)
            if (vies <= 0) {
              perduA = temps
              jouerArrivee()
            }
          }
        }
      }

      // --- Mètres ---
      const m = metres(distance)
      if (m !== dernierScore && perduA < 0) {
        dernierScore = m
        setScore(m)
        if (Math.floor(m / PALIER) > palier) {
          palier = Math.floor(m / PALIER)
          bulle = 1.4
          jouerBip(true)
        }
      }
      if (perduA >= 0 && temps - perduA > 1.6) {
        perduA = Infinity // une seule fois
        setFini(true)
      }

      // --- Dessin ---
      const feux = chrono >= 0 ? 4 : compte < 0 ? 0 : Math.min(3, Math.floor(compte) + 1)
      scene.dessiner({ dt, temps, distance, vitesse, file, fileVoulue: fileVoulue.current, turbo, tremble, feux, perdu: perduA >= 0, choses }, W, H)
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
        ctx.strokeText(texte, W / 2, H * 0.27)
        ctx.fillStyle = '#3a8ee6'
        ctx.fillText(texte, W / 2, H * 0.27)
        ctx.restore()
      }
      // Avant le départ et compte à rebours.
      if (!depart.current) {
        const s = 1 + Math.sin(temps * 5) * 0.1
        emoji(ctx, '👆', W / 2, H * 0.55, H * 0.16 * s)
      } else if (chrono < 0 || chrono < 0.8) {
        const texte = chrono < 0 ? String(3 - Math.floor(Math.max(0, compte))) : 'GO'
        ctx.font = '900 ' + Math.round(Math.min(H * 0.22, W * 0.3)) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = H * 0.015
        ctx.strokeStyle = '#fff'
        ctx.strokeText(texte, W / 2, H * (W < H ? 0.52 : 0.42))
        ctx.fillStyle = chrono < 0 ? '#e8506a' : '#2fb380'
        ctx.fillText(texte, W / 2, H * (W < H ? 0.52 : 0.42))
      }
    })
    return () => {
      arreter()
      sceneRef.current = null
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, auGarage, niveau, profil.avatar, maVoiture.type, maVoiture.couleur])

  const toucher = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!depart.current) {
      depart.current = true
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    if (sceneRef.current) fileVoulue.current = sceneRef.current.fileTouchee(e.clientX - rect.left, e.clientY - rect.top)
  }

  const recommencer = () => {
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  if (auGarage) {
    return (
      <Garage
        profil={profil}
        jeu={jeu}
        choix={maVoiture}
        onChoix={(c) => {
          setMaVoiture(c)
          choisirVoiture(profil.id, c)
        }}
        onPartir={() => {
          recommencer()
          setAuGarage(false)
        }}
        onRetour={onRetour}
      />
    )
  }

  return (
    <main className="ecran jeux jx-route" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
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
          autresBoutons={<button className="jx-gros-bouton" onClick={() => setAuGarage(true)}>🔧 Garage</button>}
        />
      ) : (
        <div className="jx-scene" onPointerDown={toucher}>
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
