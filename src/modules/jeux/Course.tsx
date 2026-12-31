import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { useQuitter } from './quitter'
import { demarrerBoucle, emoji } from './dessin'
import { Garage } from './Garage'
import { COULEURS_VOITURE, MODELES, type TypeVoiture } from './voitures'
import { HAUTEUR_TREMPLIN, LONGUEUR_TREMPLIN, SceneCourse, type ObjetPiste } from './course3d/scene'
import { SORTES_OBSTACLES } from './course3d/decors'
import { imagePilote } from '../../personnage/scenes'
import { choisirVoiture, voitureChoisie } from '../../stockage/garage'
import { jouerArrivee, jouerBip, jouerBonk, jouerClic, jouerSaut, jouerTurbo } from './sons'

/*
 * Course de voitures, sans fin : avant de partir, on passe au garage choisir sa voiture et sa couleur
 * (garage.ts garde le choix de chaque enfant). La voiture (avec l'animal de l'enfant au volant) roule
 * toute seule sur une route à 3 files, de plus en plus vite. Ce fichier contient les règles du jeu ; tout ce
 * qu'on voit de la route est en 3D (course3d/scene.ts), les textes par-dessus sont dessinés ici. On touche la file où l'on veut aller pour
 * éviter les obstacles et attraper les éclairs (turbo : on fonce et on ne craint rien).
 * On a 3 cœurs ; chaque obstacle touché en coûte un, sauf pendant qu'on repart d'un choc. Le record, ce sont les mètres parcourus.
 * Des tremplins font sauter la voiture toute seule, par-dessus un obstacle ou par-dessus une rivière.
 * Pas de niveaux : le départ est lent et facile pour tout le monde. Distances en « hauteurs d'écran » (H).
 */

/** Vitesse au départ, gain pour chaque H parcouru, et vitesse la plus grande (H par seconde). */
const VITESSE = { depart: 0.9, acceleration: 0.008, max: 3.2 }

const DEVANT = 13 // la route est prête aussi loin devant (H) : on voit loin en 3D
const DUREE_TURBO = 1.6
const RALENTI = 1.3 // secondes pour repartir après un choc
const COEURS = 3
const METRES_PAR_H = 1.5
const PALIER = 50 // tous les 50 mètres : un petit « bip », une arche et un nouveau paysage

// Les sauts. Les hauteurs sont en unités du monde 3D (environ des mètres).
const ELAN = { petit: 6.2, grand: 8 } // vitesse vers le haut en quittant le tremplin
const GRAVITE = 14.5
const HAUTEUR_SURE = 1.1 // au-dessus, la voiture passe par-dessus les obstacles
const PREMIER_TREMPLIN = 8 // on voit un premier saut très vite (H)
const PREMIERE_RIVIERE = 17
const ENTRE_RIVIERES = 24

function vitesseA(x: number): number {
  return Math.min(VITESSE.max, VITESSE.depart + VITESSE.acceleration * x)
}

/** Durée d'un saut (s), du bout du tremplin jusqu'aux roues au sol. */
function dureeSaut(elan: number): number {
  return (elan + Math.sqrt(elan * elan + 2 * GRAVITE * HAUTEUR_TREMPLIN)) / GRAVITE
}

/** Ce qui a déjà été posé, pour bien répartir les sauts. */
interface Parcours {
  x: number // où poser la suite
  tremplin: number // place du prochain tremplin possible
  riviere: number // place de la prochaine rivière
}

/** Pose la suite de la route : une rangée d'obstacles (et parfois un éclair), un tremplin ou une rivière. */
function poserSuite(p: Parcours, choses: ObjetPiste[]) {
  const { x } = p
  const v = vitesseA(x)
  const files = [0, 1, 2].sort(() => Math.random() - 0.5)
  const poser = (o: Pick<ObjetPiste, 'x' | 'file' | 'sorte' | 'e' | 'longueur'>) => choses.push({ ...o, prise: false, envol: 0 })
  const obstacle = () => SORTES_OBSTACLES[Math.floor(Math.random() * SORTES_OBSTACLES.length)]
  const bout = x + LONGUEUR_TREMPLIN

  if (x >= p.riviere) {
    // Une rivière coupe toute la route : le tremplin aussi prend les 3 files, tout le monde saute.
    poser({ x, file: 1, sorte: 'tremplin', e: 'grandTremplin' })
    poser({ x: bout + 0.12, file: 1, sorte: 'riviere', e: 'riviere', longueur: v * 0.65 })
    p.riviere = x + ENTRE_RIVIERES * (0.8 + Math.random() * 0.4)
    p.tremplin = Math.max(p.tremplin, x + 8)
    p.x = bout + v * dureeSaut(ELAN.grand) + Math.max(1.2, v * 1.1)
    return
  }
  if (x >= p.tremplin) {
    // Un tremplin dans une file, avec un obstacle juste derrière : on s'envole par-dessus.
    poser({ x, file: files[0], sorte: 'tremplin', e: 'tremplin' })
    poser({ x: bout + 0.45, file: files[0], sorte: 'obstacle', e: obstacle() })
    p.tremplin = x + 8 + Math.random() * 8
    p.x = bout + v * dureeSaut(ELAN.petit) + Math.max(1.2, v * 1.1)
    return
  }
  // Plus on va loin, plus il y a de rangées à deux obstacles (une file reste toujours libre).
  const chanceDeux = Math.max(0, Math.min(0.6, (x - 20) * 0.005))
  const nb = Math.random() < chanceDeux ? 2 : 1
  for (let i = 0; i < nb; i++) poser({ x, file: files[i], sorte: 'obstacle', e: obstacle() })
  // L'écart suit la vitesse : il faut toujours environ 1,5 seconde pour changer de file.
  const ecart = Math.max(1.6, v * 1.5) * (0.85 + Math.random() * 0.35)
  // Un éclair de temps en temps, dans une file libre, entre deux rangées.
  if (Math.random() < 0.3) poser({ x: x + ecart * 0.5, file: files[2], sorte: 'turbo', e: 'eclair' })
  p.x = x + ecart
}

function metres(distance: number): number {
  return Math.floor(distance * METRES_PAR_H)
}

interface Props {
  profil: Profil
  jeu: Jeu
  onRetour: () => void
}

/** Course de voitures sans fin : aller le plus loin possible. */
export function Course({ profil, jeu, onRetour }: Props) {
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
  // Tous les 50 mètres, le compteur du haut devient doré un instant. Rien ne s'affiche sur la route : il faut la voir.
  const [palierFete, setPalierFete] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SceneCourse | null>(null)
  const pilote = imagePilote(profil)
  const fileVoulue = useRef(1)
  const depart = useRef(false)

  useEffect(() => {
    if (auGarage) return
    parler('Touche la route pour changer de file. Évite les obstacles et attrape les éclairs ! Ça va de plus en plus vite !')
  }, [partie, auGarage])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini || auGarage) return
    const choses: ObjetPiste[] = []
    const parcours: Parcours = { x: 4, tremplin: PREMIER_TREMPLIN, riviere: PREMIERE_RIVIERE }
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
    let hauteur = 0 // hauteur de la voiture au-dessus de la route
    let vy = 0
    let enVol = false
    let rampe: ObjetPiste | null = null // le tremplin que la voiture est en train de monter
    const bips = new Set<number>()

    const scene = new SceneCourse(maVoiture.type, maVoiture.couleur, pilote, PALIER / METRES_PAR_H, (k) => k * PALIER + ' m')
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
      let cible = 0
      if (enCourse) cible = vitesseA(distance) * (turbo > 0 ? 1.5 : 1) * (1 - 0.7 * (ralenti / RALENTI))
      vitesse += (cible - vitesse) * Math.min(1, dt * (perduA >= 0 ? 2 : 3))
      distance += vitesse * dt
      file += (fileVoulue.current - file) * Math.min(1, dt * 10)

      // --- Les tremplins : on monte, on s'envole, on retombe ---
      if (rampe) {
        if (rampe.e === 'tremplin') fileVoulue.current = rampe.file // on reste bien au milieu du tremplin
        const monte = (distance - rampe.x) / LONGUEUR_TREMPLIN
        hauteur += (HAUTEUR_TREMPLIN * Math.min(1, monte) - hauteur) * Math.min(1, dt * 20)
        if (monte >= 1) {
          hauteur = HAUTEUR_TREMPLIN
          vy = rampe.e === 'grandTremplin' ? ELAN.grand : ELAN.petit
          enVol = true
          rampe = null
          // Toujours assez d'élan pour passer, même juste après un choc.
          ralenti = 0
          vitesse = Math.max(vitesse, vitesseA(distance))
          jouerSaut()
        }
      } else if (enVol) {
        vy -= GRAVITE * dt
        hauteur += vy * dt
        if (hauteur <= 0) {
          hauteur = 0
          vy = 0
          enVol = false
          scene.atterrir(file)
          jouerClic()
        }
      }

      // --- La route se fabrique au fur et à mesure, devant la voiture ---
      while (parcours.x < distance + DEVANT) poserSuite(parcours, choses)
      while (choses.length > 0 && choses[0].x < distance - 3 && (choses[0].envol > 1 || !choses[0].prise)) choses.shift()

      // --- Chocs et éclairs ---
      for (const c of choses) {
        if (c.prise) {
          c.envol += dt
          continue
        }
        if (c.sorte === 'riviere') continue
        if (c.sorte === 'tremplin') {
          const dessus = distance >= c.x && distance < c.x + LONGUEUR_TREMPLIN * 0.6
          if (dessus && !enVol && !rampe && perduA < 0 && (c.e === 'grandTremplin' || Math.abs(c.file - file) < 0.5)) rampe = c
          continue
        }
        if (hauteur > HAUTEUR_SURE) continue
        if (perduA < 0 && Math.abs(c.x - distance) < 0.17 && Math.abs(c.file - file) < 0.5) {
          c.prise = true
          scene.eclater(c.file, c.sorte)
          if (c.sorte === 'turbo') {
            turbo = DUREE_TURBO
            jouerTurbo()
          } else if (turbo > 0) {
            // Rien à craindre : il vole en éclats.
          } else if (ralenti > 0) {
            jouerClic() // on repart d'un choc : un seul cœur à la fois
          } else {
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
          setPalierFete(palier * PALIER)
          jouerBip(true)
        }
      }
      if (perduA >= 0 && temps - perduA > 1.6) {
        perduA = Infinity // une seule fois
        setFini(true)
      }

      // --- Dessin ---
      const feux = chrono >= 0 ? 4 : compte < 0 ? 0 : Math.min(3, Math.floor(compte) + 1)
      scene.dessiner({ dt, temps, distance, vitesse, file, fileVoulue: fileVoulue.current, hauteur, vy, surTremplin: rampe !== null, turbo, tremble, feux, perdu: perduA >= 0, choses }, W, H)
      ctx.clearRect(0, 0, W, H)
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
    }, () => scene.enPlace)
    return () => {
      arreter()
      sceneRef.current = null
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, auGarage, pilote, maVoiture.type, maVoiture.couleur])

  useEffect(() => {
    if (palierFete === 0) return
    const fin = setTimeout(() => setPalierFete(0), 1800)
    return () => clearTimeout(fin)
  }, [palierFete])

  const toucher = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!depart.current) {
      depart.current = true
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    if (sceneRef.current) fileVoulue.current = sceneRef.current.fileTouchee(e.clientX - rect.left, e.clientY - rect.top)
  }

  // Clavier (sur l'ordinateur) : les flèches changent de file, et n'importe laquelle fait partir.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', ' '].includes(e.key) || !canvasRef.current) return
      e.preventDefault()
      if (e.repeat) return
      if (!depart.current) depart.current = true
      else if (e.key !== ' ') fileVoulue.current = Math.max(0, Math.min(2, fileVoulue.current + (e.key === 'ArrowLeft' ? -1 : 1)))
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [])

  const quitter = useQuitter(profil, jeu, null, score, fini, onRetour)

  const recommencer = () => {
    setPalierFete(0)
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
      <BarreJeu jeu={jeu} onRetour={quitter}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span>{' '}
        <span className={palierFete ? 'jx-palier' : undefined}>{palierFete ? `🎉 ${palierFete} m` : `📏 ${score} m`}</span>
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
