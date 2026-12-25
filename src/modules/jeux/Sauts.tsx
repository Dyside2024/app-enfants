import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { SceneSaut, type FruitVu, type ObstacleVu, type SorteObstacleSaut, type TrampolineVu } from './scene3d/saut'
import { meilleurDe, recordsDe } from '../../stockage/jeux'
import { jouerArrivee, jouerBip, jouerBonk, jouerCasse, jouerEtoiles, jouerRebond, jouerSaut, jouerSerie, jouerSuper } from './sons'

/*
 * Le grand saut : l'animal de l'enfant court tout seul, il suffit de toucher l'écran pour sauter.
 * La course ne s'arrête pas : elle va de plus en plus vite. On a 3 cœurs ; chaque obstacle touché
 * en coûte un. Quand il n'y a plus de cœur, la partie s'arrête et on compte les mètres parcourus
 * (le record à battre). Pas de niveaux : le départ est lent et facile pour tout le monde.
 * Des fruits dessinent dans l'air le chemin du bon saut. Quand la jauge est pleine, c'est le mode super : on fonce,
 * on ne craint rien et les obstacles volent en éclats. On peut sauter une deuxième fois en l'air, et les
 * trampolines envoient très haut. Les fruits ne servent qu'à cela : ils ne sont ni comptés ni gardés.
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
const IMPULSION_DOUBLE = 1.4 // le deuxième saut, en l'air
const IMPULSION_TRAMPOLINE = 2.3

const JAUGE = 15 // fruits pour déclencher le mode super
const DUREE_SUPER = 5
const VITESSE_SUPER = 1.45
const PORTEE = 0.13 // un fruit s'attrape d'un peu loin (H)
const SORTES_FRUITS = 4
const MILIEU_HEROS = 0.09 // hauteur du ventre de l'animal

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

/** Des fruits posés le long d'un saut qui part en `x`, avec cet élan : les suivre, c'est bien sauter. */
function fruitsDuSaut(x: number, elan: number, nombre: number, e: number): FruitVu[] {
  const v = vitesseA(x)
  const duree = (2 * elan) / GRAVITE
  return Array.from({ length: nombre }, (_, i) => {
    const t = duree * (0.2 + (0.6 * i) / Math.max(1, nombre - 1))
    return { x: x + v * t, y: elan * t - (GRAVITE * t * t) / 2 + MILIEU_HEROS, e, pris: false }
  })
}

function metres(distance: number): number {
  return Math.floor(distance * METRES_PAR_H)
}

interface Props {
  profil: Profil
  jeu: Jeu
  onRetour: () => void
}

/** La jauge de fruits, en bas de l'écran ; elle devient arc-en-ciel en mode super. */
function dessinerJauge(ctx: CanvasRenderingContext2D, W: number, H: number, part: number, superbe: number, bond: number, temps: number) {
  const l = Math.min(W * 0.55, 340)
  const h = Math.max(20, Math.min(28, l * 0.085))
  ctx.save()
  ctx.translate(W / 2, H * 0.93)
  const s = 1 + bond * 0.08 + (superbe > 0 ? Math.sin(temps * 14) * 0.025 : 0)
  ctx.scale(s, s)
  ctx.fillStyle = '#ffffffe6'
  ctx.beginPath()
  ctx.roundRect(-l / 2 - 5, -h / 2 - 5, l + 10, h + 10, h)
  ctx.fill()
  ctx.fillStyle = '#1d1b2926'
  ctx.beginPath()
  ctx.roundRect(-l / 2, -h / 2, l, h, h)
  ctx.fill()
  if (part > 0.01) {
    const couleurs = ctx.createLinearGradient(-l / 2, 0, l / 2, 0)
    if (superbe > 0) for (let i = 0; i <= 12; i++) couleurs.addColorStop(i / 12, `hsl(${(i * 60 - temps * 400) % 360} 95% 62%)`)
    else {
      couleurs.addColorStop(0, '#ff5c7a')
      couleurs.addColorStop(1, '#ffc93c')
    }
    ctx.fillStyle = couleurs
    ctx.beginPath()
    ctx.roundRect(-l / 2, -h / 2, Math.max(h, l * Math.min(1, part)), h, h)
    ctx.fill()
    ctx.fillStyle = '#ffffff66'
    ctx.beginPath()
    ctx.roundRect(-l / 2 + h * 0.3, -h * 0.34, Math.max(h * 0.4, l * Math.min(1, part) - h * 0.6), h * 0.24, h)
    ctx.fill()
  }
  emoji(ctx, '🍓', -l / 2 - h * 0.1, 0, h * 1.7)
  emoji(ctx, '🌈', l / 2 + h * 0.1, 0, h * 1.7)
  ctx.restore()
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
    const fruits: FruitVu[] = []
    const trampolines: TrampolineVu[] = []
    let jauge = 0
    let superbe = 0 // secondes de mode super restantes
    let serie = 0 // fruits attrapés d'affilée
    let depuisFruit = 9
    let sautsEnLAir = 0 // deuxième saut encore possible
    let gel = 0 // le temps se fige un instant au moment d'un choc
    let elan = 1 // on repart doucement après un choc
    let record = Infinity // mètres à battre
    let bond = 0 // la jauge grossit un peu à chaque fruit
    let attente = 0 // depuis combien de temps un toucher attend (l'animal était encore en l'air)

    const scene = new SceneSaut(profil.avatar, PALIER / METRES_PAR_H, (k) => k * PALIER + ' m')
    canvas.before(scene.toile)
    let arrete = false
    void recordsDe(profil.id).then((liste) => {
      const meilleur = meilleurDe(liste, jeu.id, false)
      if (arrete || !meilleur || meilleur < 20) return
      record = meilleur
      scene.poserRecord(meilleur / METRES_PAR_H)
    })

    const arreter = demarrerBoucle(canvas, (dtReel, ctx, W, H) => {
      // Un choc fige l'image un court instant, la fin se joue au ralenti.
      gel = Math.max(0, gel - dtReel)
      const dt = dtReel * (gel > 0 ? 0.06 : perduA >= 0 && perduA !== Infinity && temps - perduA < 0.35 ? 0.45 : 1)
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
          sautsEnLAir = 1
          demandeSaut.current = false
          jouerSaut()
          scene.sauter()
        } else if (sautsEnLAir > 0 && perduA < 0 && !(vy < 0 && hauteurSaut < 0.07)) {
          // Un deuxième saut, en l'air. (Tout près du sol, on attend plutôt l'atterrissage pour ressauter.)
          sautsEnLAir--
          vy = IMPULSION_DOUBLE
          demandeSaut.current = false
          jouerSaut()
          scene.ressauter(hauteurSaut)
        } else {
          // Touché un peu trop tôt (encore en l'air) : on garde le toucher un court instant, puis on l'oublie.
          attente += dt
          if (attente > 0.25) demandeSaut.current = false
        }
        if (!demandeSaut.current) attente = 0
      }
      if (enJeu) {
        elan = Math.min(1, elan + dt * 0.8)
        const cible = vitesseA(distance) * (superbe > 0 ? VITESSE_SUPER : 1) * elan
        vitesse += (cible - vitesse) * Math.min(1, dt * 8)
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
      bond = Math.max(0, bond - dt * 5)
      depuisFruit += dt
      if (superbe > 0) {
        superbe = Math.max(0, superbe - dt)
        jauge = (superbe / DUREE_SUPER) * JAUGE
        if (superbe === 0) {
          jauge = 0
          clignote = 1.2 // le temps de reprendre ses esprits
        }
      }

      // --- Le parcours se fabrique au fur et à mesure, devant l'animal ---
      const devant = distance + scene.devant(W, H)
      while (prochainX < devant) {
        const e = Math.floor(Math.random() * SORTES_FRUITS)
        const v = vitesseA(prochainX)
        if (prochainX > 7 && Math.random() < 0.16) {
          // Un trampoline, et une grande arche de fruits à attraper en vol.
          trampolines.push({ x: prochainX, depuis: -1 })
          fruits.push(...fruitsDuSaut(prochainX, IMPULSION_TRAMPOLINE, 7, e))
          prochainX += v * ((2 * IMPULSION_TRAMPOLINE) / GRAVITE + 0.6) + 0.35 + Math.random() * 0.5
          continue
        }
        const o = obstacleSuivant(prochainX)
        obstacles.push(o)
        // Les fruits passent juste au-dessus de l'obstacle : ils montrent quand sauter.
        const milieu = o.x + ((o.largeur - 1) * o.taille) / 2
        if (Math.random() < 0.7) fruits.push(...fruitsDuSaut(milieu - (v * EN_L_AIR) / 2, IMPULSION, 3 + Math.floor(Math.random() * 2), e))
        const ecart = ecartApres(o)
        // Parfois une rangée au sol, entre deux obstacles.
        if (Math.random() < 0.3) for (let k = -1; k <= 1; k++) fruits.push({ x: milieu + ecart / 2 + k * 0.14, y: MILIEU_HEROS, e: (e + 1) % SORTES_FRUITS, pris: false })
        prochainX += ecart
      }
      while (obstacles.length > 0 && obstacles[0].x < distance - 2) obstacles.shift()
      while (fruits.length > 0 && fruits[0].x < distance - 1.5) fruits.shift()
      while (trampolines.length > 0 && trampolines[0].x < distance - 2) trampolines.shift()

      // --- Les fruits ---
      if (enJeu) {
        for (const f of fruits) {
          if (f.pris) continue
          const [dx, dy] = [f.x - distance, f.y - hauteurSaut - MILIEU_HEROS]
          const loin = Math.hypot(dx, dy)
          if (loin < PORTEE) {
            f.pris = true
            serie = depuisFruit < 1.2 ? serie + 1 : 0
            depuisFruit = 0
            jouerSerie(serie)
            scene.croquer(f, distance)
            if (superbe <= 0) {
              jauge++
              bond = 1
              if (jauge >= JAUGE) {
                superbe = DUREE_SUPER
                jouerSuper()
                scene.feter(2)
              }
            }
          } else if (loin < (superbe > 0 ? 0.6 : 0.2)) {
            // Tout près, le fruit vient à nous (de bien plus loin en mode super).
            const pas = Math.min(1, dt * (superbe > 0 ? 11 : 7))
            f.x -= dx * pas
            f.y -= dy * pas
          }
        }
      }
      // --- Les trampolines ---
      for (const t of trampolines) {
        if (t.depuis >= 0) t.depuis += dt
        else if (enJeu && Math.abs(t.x - distance) < 0.1 && hauteurSaut < 0.07 && vy <= 0) {
          t.depuis = 0
          vy = IMPULSION_TRAMPOLINE
          auSol = false
          sautsEnLAir = 1
          demandeSaut.current = false
          jouerRebond()
          scene.sauter()
        }
      }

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
        if (m > record) {
          // Record battu : on passe la porte dorée sous un feu d'artifice.
          record = Infinity
          jouerEtoiles(6, 0.09)
          scene.feter(4)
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
          if (superbe > 0) {
            jouerCasse()
            scene.pulveriser(o)
            continue
          }
          gel = 0.09
          elan = 0.45
          serie = 0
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
      scene.dessiner({ dt, temps, distance, vitesse, hauteur: hauteurSaut, vy, auSol, enJeu: enRoute && perduA < 0, clignote, perdu, obstacles, fruits, trampolines, superbe }, W, H)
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
      if (enRoute && perduA < 0) dessinerJauge(ctx, W, H, jauge / JAUGE, superbe, bond, temps)
      // Avant le départ : une main qui montre où toucher.
      if (!enRoute) {
        const s = 1 + Math.sin(temps * 5) * 0.1
        emoji(ctx, '👆', W / 2, H * 0.45, H * 0.16 * s)
      }
    })
    return () => {
      arrete = true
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
