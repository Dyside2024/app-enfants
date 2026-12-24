import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { jouerArrivee, jouerBonk, jouerMissile, jouerPop, jouerTurbo } from './sons'

/*
 * La fusée : elle suit le doigt de gauche à droite et tire des missiles vers le haut tant qu'on touche l'écran.
 * Des monstres de l'espace avancent en groupe et descendent peu à peu ; quand un groupe est fini, un autre
 * arrive, plus nombreux et plus rapide. Une soucoupe passe parfois tout en haut : la toucher donne trois
 * missiles à la fois pendant quelques secondes.
 * On a 3 cœurs : on en perd un si une boule verte touche la fusée ou si les monstres arrivent en bas.
 * Le record, ce sont les monstres touchés.
 * Le terrain fait toujours 100 unités de large ; sa hauteur dépend de l'écran.
 */

interface Reglage {
  colonnes: number
  rangees: number
  /** Vitesse du groupe (unités par seconde). */
  vitesse: number
  /** Secondes entre deux boules vertes, et leur vitesse. */
  tirs: number
  vitesseTir: number
  /** Temps laissé avant que le groupe n'arrive en bas : une base, plus un peu par monstre (secondes). */
  temps: [number, number]
  /** Vague à partir de laquelle les monstres lancent des boules. */
  premiersTirs: number
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { colonnes: 4, rangees: 2, vitesse: 9, temps: [20, 1.3], tirs: 6, vitesseTir: 17, premiersTirs: 5 },
  2: { colonnes: 5, rangees: 2, vitesse: 13, temps: [15, 1], tirs: 3.2, vitesseTir: 26, premiersTirs: 3 },
  3: { colonnes: 5, rangees: 3, vitesse: 18, temps: [11, 0.8], tirs: 1.6, vitesseTir: 36, premiersTirs: 1 },
}

const COEURS = 3
const MONSTRES = ['👾', '👽', '👻', '🤖', '🐙']
const TAILLE = 10 // taille d'un monstre
const ECART_X = 13
const ECART_Y = 12
const Y_SOUCOUPE = 6.5
const Y_GROUPE = 17 // la première rangée, sous le passage de la soucoupe
const RAYON = 6 // un missile touche un peu autour du monstre (le jeu pardonne)
const VITESSE_MISSILE = 95
const CADENCE = 0.36 // secondes entre deux missiles
const HAUT_FUSEE = 17 // hauteur de la fusée
const DUREE_TRIPLE = 7

interface Point {
  x: number
  y: number
}
interface Monstre extends Point {
  e: string
}
interface Missile extends Point {
  vx: number
}
interface Eclat extends Point {
  age: number
}

/** Un nouveau groupe de monstres, de plus en plus grand (3 rangées au plus sur un écran couché). Il arrive par le haut. */
function creerVague(r: Reglage, vague: number, haut: number): Monstre[] {
  const colonnes = Math.min(6, r.colonnes + Math.floor((vague - 1) / 2))
  const rangees = Math.min(haut < 100 ? 3 : 4, r.rangees + Math.floor(vague / 3))
  const x0 = 50 - ((colonnes - 1) * ECART_X) / 2
  return Array.from({ length: colonnes * rangees }, (_, i) => {
    const rangee = Math.floor(i / colonnes)
    return { x: x0 + (i % colonnes) * ECART_X, y: (rangee - rangees) * ECART_Y, e: MONSTRES[(vague + rangee) % MONSTRES.length] }
  })
}

/** La fusée, pointe en haut, avec l'animal de l'enfant au hublot. (x, y) = le milieu ; h = sa hauteur. */
function dessinerFusee(ctx: CanvasRenderingContext2D, avatar: string, x: number, y: number, h: number, couleur: string, temps: number) {
  ctx.save()
  ctx.translate(x, y)
  const l = h * 0.27 // demi-largeur du corps
  // Les flammes, qui dansent.
  const flamme = h * (0.2 + 0.06 * Math.sin(temps * 30))
  for (const [c, k] of [['#ff9b2f', 1], ['#ffe45c', 0.55]] as const) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.moveTo(-l * 0.6 * k, h * 0.4)
    ctx.quadraticCurveTo(0, h * 0.4 + flamme * 2 * k, l * 0.6 * k, h * 0.4)
    ctx.fill()
  }
  // Les ailerons.
  ctx.fillStyle = couleur
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(s * l * 0.8, h * 0.06)
    ctx.quadraticCurveTo(s * l * 1.8, h * 0.2, s * l * 1.7, h * 0.46)
    ctx.lineTo(s * l * 0.6, h * 0.36)
    ctx.fill()
  }
  // Le corps blanc et la pointe de couleur.
  const corps = new Path2D()
  corps.moveTo(0, -h * 0.5)
  corps.bezierCurveTo(l * 1.25, -h * 0.25, l * 1.2, h * 0.15, l * 0.7, h * 0.42)
  corps.lineTo(-l * 0.7, h * 0.42)
  corps.bezierCurveTo(-l * 1.2, h * 0.15, -l * 1.25, -h * 0.25, 0, -h * 0.5)
  ctx.fillStyle = '#fff'
  ctx.fill(corps)
  ctx.save()
  ctx.clip(corps)
  ctx.fillStyle = couleur
  ctx.fillRect(-h, -h * 0.5, h * 2, h * 0.22)
  ctx.fillStyle = '#0000001c'
  ctx.fillRect(l * 0.45, -h, l, h * 2)
  ctx.restore()
  // Le hublot.
  ctx.fillStyle = '#bfe6ff'
  ctx.strokeStyle = '#5b6b85'
  ctx.lineWidth = h * 0.035
  ctx.beginPath()
  ctx.arc(0, h * 0.02, l * 0.72, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  emoji(ctx, avatar, 0, h * 0.02, l * 1.05)
  ctx.restore()
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

export function Fusee({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [score, setScore] = useState(0) // monstres touchés
  const [coeurs, setCoeurs] = useState(COEURS)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Le doigt (place en pixels dans le canvas) et le clavier, lus par la boucle d'animation.
  const doigt = useRef<{ id: number; x: number } | null>(null)
  const touches = useRef(new Set<string>())

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const r = REGLAGES[niveau]
    let fusee = 50
    let temps = 0
    let enRoute = false
    let vague = 1
    let monstres: Monstre[] = [] // le premier groupe est créé à la première image
    let sens = 1
    let prete = false
    let vitesseDescente = 0 // en moyenne ; le groupe descend d'un coup à chaque demi-tour
    let depuisDemiTour = 0
    let descente = 0 // ce qu'il reste à descendre (unités)
    let entree = true // le groupe est en train d'arriver par le haut
    let missiles: Missile[] = []
    let boules: Point[] = []
    let eclats: Eclat[] = []
    let soucoupe: { x: number; sens: number } | null = null
    let prochaineSoucoupe = 12
    let triple = 0 // secondes de triple missile restantes
    let recharge = 0
    let prochaineBoule = r.tirs
    let pause = 0 // entre deux vagues
    let annonce = 0 // « Vague 2 » affiché un instant
    let touchesTotal = 0
    let vies = COEURS
    let clignote = 0
    let perduA = -1
    const etoiles = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), t: 0.5 + Math.random() }))

    const perdreCoeur = () => {
      vies--
      setCoeurs(vies)
      jouerBonk()
      boules = []
      if (vies <= 0) {
        perduA = temps
        jouerArrivee()
      } else clignote = 1.8
    }

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      const u = Math.min(W, H * 1.3) / 100 // une unité, en pixels
      const x0 = (W - 100 * u) / 2
      const haut = H / u // hauteur du terrain, en unités
      const yFusee = haut - HAUT_FUSEE * 0.72
      const limite = yFusee - HAUT_FUSEE * 0.75 // les monstres ne doivent pas arriver là
      if (!prete) {
        prete = true
        monstres = creerVague(r, vague, haut)
      }
      const enJeu = enRoute && perduA < 0
      const clavier = touches.current

      // --- La fusée ---
      const actif = doigt.current !== null || clavier.size > 0
      if (actif) enRoute = true
      if (perduA < 0) {
        if (doigt.current) {
          // Elle rejoint le doigt très vite, mais sans sauter d'un coup.
          const but = (doigt.current.x - x0) / u
          fusee += (but - fusee) * Math.min(1, dt * 16)
        }
        if (clavier.has('ArrowLeft')) fusee -= 75 * dt
        if (clavier.has('ArrowRight')) fusee += 75 * dt
        fusee = Math.max(7, Math.min(93, fusee))
      }
      clignote = Math.max(0, clignote - dt)
      triple = Math.max(0, triple - dt)
      annonce = Math.max(0, annonce - dt)
      recharge -= dt
      if (enJeu && actif && recharge <= 0 && pause <= 0) {
        recharge = CADENCE
        const y = yFusee - HAUT_FUSEE * 0.5
        for (const vx of triple > 0 ? [-22, 0, 22] : [0]) missiles.push({ x: fusee, y, vx })
        jouerMissile()
      }

      // --- Les monstres ---
      if (enJeu && monstres.length > 0) {
        if (entree) {
          // Le groupe descend du haut de l'écran jusqu'à sa place.
          const dy = Math.min(40 * dt, Y_GROUPE - monstres[0].y)
          for (const m of monstres) m.y += dy
          if (monstres[0].y >= Y_GROUPE - 0.01) {
            entree = false
            depuisDemiTour = 0
            // Même durée sur iPad et iPhone, debout ou couché ; un peu moins de temps à chaque vague.
            const duree = (r.temps[0] + r.temps[1] * monstres.length) * Math.max(0.6, 1 - 0.03 * (vague - 1))
            vitesseDescente = (limite - Math.max(...monstres.map((m) => m.y))) / duree
          }
        } else {
          const vitesse = Math.min(45, r.vitesse * (1 + (vague - 1) * 0.12))
          const dx = sens * vitesse * dt
          depuisDemiTour += dt
          const bord = monstres.some((m) => (sens > 0 ? m.x + dx > 94 : m.x + dx < 6))
          if (bord) {
            sens = -sens
            descente += vitesseDescente * depuisDemiTour
            depuisDemiTour = 0
          } else for (const m of monstres) m.x += dx
          const dy = Math.min(descente, 14 * dt)
          descente -= dy
          for (const m of monstres) m.y += dy
        }
        // Arrivés en bas : un cœur en moins, et le groupe remonte.
        if (monstres.some((m) => m.y > limite)) {
          perdreCoeur()
          const remonte = Math.min(...monstres.map((m) => m.y)) - Y_GROUPE
          for (const m of monstres) m.y -= remonte
          descente = 0
        }
        // Un monstre tout en bas de sa colonne lance une boule verte.
        prochaineBoule -= dt
        if (prochaineBoule <= 0 && vague >= r.premiersTirs && !entree && clignote <= 0 && perduA < 0) {
          prochaineBoule = r.tirs * (0.7 + Math.random() * 0.6)
          const devant = monstres.filter((m) => !monstres.some((n) => Math.abs(n.x - m.x) < 1 && n.y > m.y))
          const m = devant[Math.floor(Math.random() * devant.length)]
          boules.push({ x: m.x, y: m.y + TAILLE / 2 })
        }
      }
      // --- La soucoupe ---
      if (enJeu) {
        prochaineSoucoupe -= dt
        if (!soucoupe && prochaineSoucoupe <= 0) {
          const s = Math.random() < 0.5 ? 1 : -1
          soucoupe = { x: s > 0 ? -10 : 110, sens: s }
        }
        if (soucoupe) {
          soucoupe.x += soucoupe.sens * 17 * dt
          if (soucoupe.x < -12 || soucoupe.x > 112) {
            soucoupe = null
            prochaineSoucoupe = 14 + Math.random() * 8
          }
        }
      }

      // --- Les missiles ---
      for (const m of missiles) {
        m.x += m.vx * dt
        m.y -= VITESSE_MISSILE * dt
      }
      missiles = missiles.filter((t) => {
        if (soucoupe && Math.abs(t.y - Y_SOUCOUPE) < 5 && Math.abs(t.x - soucoupe.x) < 8) {
          eclats.push({ x: soucoupe.x, y: Y_SOUCOUPE, age: 0 })
          soucoupe = null
          prochaineSoucoupe = 16 + Math.random() * 8
          triple = DUREE_TRIPLE
          jouerTurbo()
          return false
        }
        const i = monstres.findIndex((m) => Math.hypot(m.x - t.x, m.y - t.y) < RAYON)
        if (i >= 0 && perduA < 0) {
          eclats.push({ x: monstres[i].x, y: monstres[i].y, age: 0 })
          monstres.splice(i, 1)
          jouerPop()
          touchesTotal++
          setScore(touchesTotal)
          return false
        }
        return t.y > -5
      })
      if (enJeu && monstres.length === 0) {
        if (pause <= 0) {
          pause = 1.3
          annonce = 1.6
          vague++
          boules = []
          jouerArrivee()
        } else {
          pause -= dt
          if (pause <= 0) {
            monstres = creerVague(r, vague, haut)
            entree = true
            descente = 0
            sens = Math.random() < 0.5 ? 1 : -1
          }
        }
      }

      // --- Les boules vertes ---
      for (const b of boules) b.y += r.vitesseTir * dt
      const recu = boules.some((b) => Math.abs(b.x - fusee) < 5.5 && Math.abs(b.y - yFusee) < HAUT_FUSEE * 0.45)
      if (recu && clignote <= 0 && perduA < 0) perdreCoeur()
      boules = boules.filter((b) => b.y < haut + 4)
      for (const e of eclats) e.age += dt
      eclats = eclats.filter((e) => e.age < 0.4)
      if (perduA >= 0 && temps - perduA > 1.5) {
        perduA = Infinity // une seule fois
        setFini(true)
      }

      // --- Dessin ---
      const px = (x: number) => x0 + x * u
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#fff'
      for (const e of etoiles) {
        const y = (e.y + temps * 0.03 * e.t) % 1
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(temps * 2 + e.x * 40)
        ctx.beginPath()
        ctx.arc(e.x * W, y * H, e.t * 1.7, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (soucoupe) {
        ctx.fillStyle = '#ffe45c44'
        ctx.beginPath()
        ctx.arc(px(soucoupe.x), Y_SOUCOUPE * u, 6.4 * u, 0, Math.PI * 2)
        ctx.fill()
        emoji(ctx, '🛸', px(soucoupe.x), Y_SOUCOUPE * u, 11 * u)
      }
      for (const t of missiles) {
        ctx.save()
        ctx.translate(px(t.x), t.y * u)
        ctx.rotate(Math.atan2(t.vx, VITESSE_MISSILE))
        ctx.fillStyle = '#ff9b2f'
        ctx.beginPath()
        ctx.ellipse(0, 2.6 * u, 0.8 * u, 2 * u, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = triple > 0 ? '#ffe45c' : '#fff'
        ctx.beginPath()
        ctx.roundRect(-1 * u, -2.6 * u, 2 * u, 5 * u, [u, u, 0.3 * u, 0.3 * u])
        ctx.fill()
        ctx.restore()
      }
      monstres.forEach((m, i) => emoji(ctx, m.e, px(m.x), (m.y + Math.sin(temps * 5 + i) * 0.6) * u, TAILLE * u))
      for (const b of boules) {
        ctx.fillStyle = '#8dff5a55'
        ctx.beginPath()
        ctx.arc(px(b.x), b.y * u, 3 * u, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#8dff5a'
        ctx.beginPath()
        ctx.arc(px(b.x), b.y * u, 1.9 * u, 0, Math.PI * 2)
        ctx.fill()
      }
      for (const e of eclats) emoji(ctx, '💥', px(e.x), e.y * u, TAILLE * u * (0.8 + e.age * 1.6))
      // La fusée clignote après un choc, et tombe doucement à la fin.
      if (!(clignote > 0 && Math.floor(temps * 10) % 2 === 0)) {
        const chute = perduA >= 0 ? Math.min(1.5, temps - perduA) : 0
        dessinerFusee(ctx, profil.avatar, px(fusee), (yFusee + chute * chute * 12) * u, HAUT_FUSEE * u, triple > 0 ? '#f5b81c' : jeu.couleur, temps)
        if (perduA >= 0) emoji(ctx, '💫', px(fusee), (yFusee - HAUT_FUSEE * 0.6) * u, 9 * u)
      }
      if (annonce > 0 && perduA < 0) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, annonce * 2)
        ctx.font = '900 ' + Math.round(13 * u) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#ffe45c'
        ctx.fillText('Vague ' + vague, W / 2, H * 0.4)
        ctx.restore()
      }
      // Avant le départ : une main qui glisse de gauche à droite, pour montrer le geste.
      if (!enRoute) emoji(ctx, '👆', px(50 + Math.sin(temps * 2.5) * 22), H * 0.55, 16 * u)
    })
    return arreter
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, niveau, profil.avatar])

  // Clavier (sur l'ordinateur) : flèches pour bouger, espace pour tirer.
  useEffect(() => {
    const enfoncees = touches.current
    const touche = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', ' '].includes(e.key) || !canvasRef.current) return
      e.preventDefault()
      if (e.type === 'keydown') enfoncees.add(e.key)
      else enfoncees.delete(e.key)
    }
    const oublier = () => enfoncees.clear()
    window.addEventListener('keydown', touche)
    window.addEventListener('keyup', touche)
    window.addEventListener('blur', oublier)
    return () => {
      window.removeEventListener('keydown', touche)
      window.removeEventListener('keyup', touche)
      window.removeEventListener('blur', oublier)
    }
  }, [])

  // Un seul doigt commande la fusée : le dernier posé.
  const poserDoigt = (e: React.PointerEvent) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    doigt.current = { id: e.pointerId, x: e.clientX - e.currentTarget.getBoundingClientRect().left }
  }
  const bougerDoigt = (e: React.PointerEvent) => {
    if (doigt.current?.id !== e.pointerId) return
    doigt.current.x = e.clientX - e.currentTarget.getBoundingClientRect().left
  }
  const leverDoigt = (e: React.PointerEvent) => {
    if (doigt.current?.id === e.pointerId) doigt.current = null
  }

  const recommencer = () => {
    doigt.current = null
    touches.current.clear()
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className={'ecran jeux' + (fini ? '' : ' jx-espace')} style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> 👾 {score}
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={score}
          message={score > 1 ? `Tu as touché ${score} monstres.` : score === 1 ? 'Tu as touché 1 monstre.' : 'Bien joué !'}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div
          className="jx-scene"
          onPointerDown={poserDoigt}
          onPointerMove={bougerDoigt}
          onPointerUp={leverDoigt}
          onPointerCancel={leverDoigt}
        >
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
