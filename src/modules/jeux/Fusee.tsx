import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import type { Jeu, Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { REGLAGES, attaqueBoss, creerBoss, creerVague, estBoss, reglagesVague, type Boss, type Monstre } from './vagues'
import { jouerArrivee, jouerBonk, jouerBoss, jouerClic, jouerEtoiles, jouerMissile, jouerPop, jouerTurbo } from './sons'

/*
 * La fusée : elle suit le doigt de gauche à droite et tire des missiles vers le haut tant qu'on touche l'écran.
 * Des monstres de l'espace avancent en groupe et descendent peu à peu ; quand un groupe est fini, un autre
 * arrive, plus nombreux et plus rapide. Une soucoupe passe parfois tout en haut : la toucher donne trois
 * missiles à la fois pendant quelques secondes.
 * Des rochers tombent : les missiles ne les cassent pas, il faut les éviter. Toutes les 5 vagues, un boss
 * avec une grande barre de vie lance des boules de feu ; le battre rend un cœur.
 * On a 3 cœurs : on en perd un si une boule ou un rocher touche la fusée, ou si les monstres arrivent en bas.
 * Le record, ce sont les monstres touchés.
 * Le terrain fait toujours 100 unités de large ; sa hauteur dépend de l'écran.
 */

const COEURS = 3
const TAILLE = 10 // taille d'un monstre
const Y_SOUCOUPE = 6.5
const Y_GROUPE = 17 // la première rangée, sous le passage de la soucoupe
const RAYON = 6 // un missile touche un peu autour du monstre (le jeu pardonne)
const VITESSE_MISSILE = 95
const CADENCE = 0.36 // secondes entre deux missiles
const HAUT_FUSEE = 17 // hauteur de la fusée
const DUREE_TRIPLE = 7
const TAILLE_BOSS = 30
const Y_BOSS = 25

interface Point {
  x: number
  y: number
}
/** Une boule lancée par un monstre (verte) ou par le boss (orange). */
interface Boule extends Point {
  vx: number
  vy: number
  feu: boolean
}
interface Rocher extends Point {
  vx: number
  vy: number
  taille: number
  tour: number // sens et vitesse de rotation
  angle: number
}
interface Missile extends Point {
  vx: number
}
interface Eclat extends Point {
  age: number
  /** 💥 par défaut ; ❤️ pour le cœur gagné contre un boss. */
  e?: string
  taille?: number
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
    let reglage = reglagesVague(r, vague)
    let monstres: Monstre[] = [] // le premier groupe est créé à la première image
    let sens = 1
    let prete = false
    let vitesseDescente = 0 // en moyenne ; le groupe descend d'un coup à chaque demi-tour
    let depuisDemiTour = 0
    let descente = 0 // ce qu'il reste à descendre (unités)
    let entree = true // le groupe est en train d'arriver par le haut
    let missiles: Missile[] = []
    let boss: Boss | null = null
    let boules: Boule[] = []
    let rochers: Rocher[] = []
    let prochainRocher = r.rochers * 0.6
    let eclats: Eclat[] = []
    let soucoupe: { x: number; sens: number } | null = null
    let prochaineSoucoupe = 12
    let triple = 0 // secondes de triple missile restantes
    let recharge = 0
    let prochaineBoule = reglage.tirs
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
      // Sur un écran couché, il y a moins de chemin à faire : ce qui tombe va moins vite, pour laisser le temps d'éviter.
      const chute = Math.max(0.65, Math.min(1.2, haut / 120))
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
            const coups = monstres.reduce((n, m) => n + m.vie, 0)
            const duree = (r.temps[0] + r.temps[1] * coups) * reglage.delai
            vitesseDescente = (limite - Math.max(...monstres.map((m) => m.y))) / duree
          }
        } else {
          const dx = sens * reglage.vitesse * dt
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
          prochaineBoule = reglage.tirs * (0.7 + Math.random() * 0.6)
          const devant = monstres.filter((m) => !monstres.some((n) => Math.abs(n.x - m.x) < 1 && n.y > m.y))
          const m = devant[Math.floor(Math.random() * devant.length)]
          boules.push({ x: m.x, y: m.y + TAILLE / 2, vx: 0, vy: reglage.vitesseTir * chute, feu: false })
        }
      }

      // --- Le boss : il va et vient en haut, et lance des boules de feu en éventail ---
      if (enJeu && boss) {
        boss.eclair = Math.max(0, boss.eclair - dt)
        if (boss.y < Y_BOSS) boss.y = Math.min(Y_BOSS, boss.y + 28 * dt)
        else {
          boss.phase += dt * Math.min(1.6, reglage.vitesse / 16)
          boss.x = 50 + Math.sin(boss.phase) * 32
          boss.attaque -= dt
          if (boss.attaque <= 0 && clignote <= 0) {
            const { boules: n, attente } = attaqueBoss(r, vague, boss)
            boss.attaque = attente
            // L'éventail part vers la fusée, avec toujours la place de passer entre deux boules.
            const vy = reglage.vitesseTir * chute
            const depart = boss.y + TAILLE_BOSS * 0.35
            const versFusee = ((fusee - boss.x) / Math.max(20, yFusee - depart)) * vy
            for (let i = 0; i < n; i++) {
              const ecart = ((i - (n - 1) / 2) * 26 * vy) / Math.max(20, yFusee - depart)
              boules.push({ x: boss.x, y: depart, vx: versFusee + ecart, vy, feu: true })
            }
          }
        }
      }

      // --- Les rochers à éviter ---
      if (enJeu && pause <= 0) {
        prochainRocher -= dt
        if (prochainRocher <= 0) {
          prochainRocher = reglage.rochers * (0.7 + Math.random() * 0.6)
          const x = Math.random() < r.vise ? fusee : 8 + Math.random() * 84
          rochers.push({
            x, y: -r.tailleRocher,
            vx: niveau === 3 ? (Math.random() - 0.5) * 10 : 0,
            vy: reglage.vitesseRocher * chute,
            taille: r.tailleRocher * (0.85 + Math.random() * 0.3),
            tour: (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random()),
            angle: 0,
          })
        }
      }
      // --- La soucoupe ---
      if (enJeu && !estBoss(vague)) {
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
          if (--monstres[i].vie > 0) {
            jouerClic() // le bouclier est cassé
            return false
          }
          eclats.push({ x: monstres[i].x, y: monstres[i].y, age: 0 })
          monstres.splice(i, 1)
          jouerPop()
          touchesTotal++
          setScore(touchesTotal)
          return false
        }
        if (boss && boss.y >= Y_BOSS && perduA < 0 && Math.hypot(boss.x - t.x, boss.y - t.y) < TAILLE_BOSS * 0.42) {
          boss.vie--
          boss.eclair = 0.12
          if (boss.vie > 0) {
            eclats.push({ x: t.x, y: t.y, age: 0.2, taille: 5 })
            jouerClic()
          } else {
            for (let i = 0; i < 7; i++) {
              eclats.push({ x: boss.x + (Math.random() - 0.5) * 26, y: boss.y + (Math.random() - 0.5) * 22, age: -i * 0.12, taille: 13 })
            }
            boss = null
            touchesTotal++
            setScore(touchesTotal)
            jouerPop()
            jouerEtoiles(6, 0.1)
            // Bravo : un cœur de retour.
            if (vies < COEURS) {
              vies++
              setCoeurs(vies)
              eclats.push({ x: fusee, y: yFusee - HAUT_FUSEE, age: -0.8, e: '❤️' })
            }
          }
          return false
        }
        // Les rochers arrêtent les missiles, mais ne cassent pas.
        const rocher = rochers.find((o) => Math.hypot(o.x - t.x, o.y - t.y) < o.taille * 0.45)
        if (rocher) {
          eclats.push({ x: t.x, y: t.y, age: 0.25, taille: 4 })
          return false
        }
        return t.y > -5
      })
      if (enJeu && monstres.length === 0 && !boss) {
        if (pause <= 0) {
          vague++
          reglage = reglagesVague(r, vague)
          pause = estBoss(vague) ? 2 : 1.3
          annonce = pause + 0.3
          boules = []
          if (estBoss(vague)) {
            soucoupe = null
            rochers = []
            jouerBoss()
          } else jouerArrivee()
        } else {
          pause -= dt
          if (pause <= 0) {
            if (estBoss(vague)) boss = creerBoss(r, vague)
            else monstres = creerVague(r, vague, haut)
            entree = true
            descente = 0
            sens = Math.random() < 0.5 ? 1 : -1
          }
        }
      }

      // --- Ce qui touche la fusée ---
      for (const b of [...boules, ...rochers]) {
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
      for (const o of rochers) o.angle += o.tour * dt
      if (clignote <= 0 && perduA < 0) {
        const boule = boules.some((b) => Math.abs(b.x - fusee) < 5.5 && Math.abs(b.y - yFusee) < HAUT_FUSEE * 0.45)
        const rocher = rochers.find((o) => Math.abs(o.x - fusee) < 3.5 + o.taille * 0.36 && Math.abs(o.y - yFusee) < HAUT_FUSEE * 0.36 + o.taille * 0.36)
        if (rocher) {
          eclats.push({ x: rocher.x, y: rocher.y, age: 0 })
          rochers = rochers.filter((o) => o !== rocher)
        }
        if (boule || rocher) perdreCoeur()
      }
      boules = boules.filter((b) => b.y < haut + 4)
      rochers = rochers.filter((o) => o.y < haut + o.taille)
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
      monstres.forEach((m, i) => {
        const y = (m.y + Math.sin(temps * 5 + i) * 0.6) * u
        emoji(ctx, m.e, px(m.x), y, TAILLE * u)
        if (m.vie < 2) return
        // Son bouclier : une bulle bleue.
        ctx.fillStyle = '#7fd4ff33'
        ctx.strokeStyle = '#7fd4ff'
        ctx.lineWidth = 0.7 * u
        ctx.beginPath()
        ctx.arc(px(m.x), y, 6 * u, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      })
      if (boss) {
        const b = boss
        const s = 1 + Math.sin(temps * 4) * 0.03
        if (b.eclair > 0) {
          ctx.fillStyle = '#ffffff66'
          ctx.beginPath()
          ctx.arc(px(b.x), b.y * u, TAILLE_BOSS * 0.56 * u, 0, Math.PI * 2)
          ctx.fill()
        }
        emoji(ctx, b.e, px(b.x), b.y * u, TAILLE_BOSS * s * u)
        // Sa grande barre de vie, tout en haut : verte, puis orange, puis rouge.
        const part = b.vie / b.vieMax
        ctx.fillStyle = '#0008'
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 0.8 * u
        ctx.beginPath()
        ctx.roundRect(px(8), 1.5 * u, 84 * u, 5.5 * u, 2.75 * u)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = part > 0.5 ? '#4cd964' : part > 0.25 ? '#ff9b2f' : '#ff4757'
        ctx.beginPath()
        ctx.roundRect(px(9), 2.5 * u, Math.max(3.5, 82 * part) * u, 3.5 * u, 1.75 * u)
        ctx.fill()
      }
      // Les dangers se dessinent par-dessus les monstres, pour qu'on les voie toujours.
      for (const e of rochers) {
        ctx.save()
        ctx.translate(px(e.x), e.y * u)
        ctx.rotate(e.angle)
        emoji(ctx, '🪨', 0, 0, e.taille * u)
        ctx.restore()
      }
      for (const b of boules) {
        ctx.fillStyle = b.feu ? '#ff7a2f66' : '#8dff5a55'
        ctx.beginPath()
        ctx.arc(px(b.x), b.y * u, 3 * u, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = b.feu ? '#ffd23f' : '#8dff5a'
        ctx.beginPath()
        ctx.arc(px(b.x), b.y * u, 1.9 * u, 0, Math.PI * 2)
        ctx.fill()
      }
      for (const e of eclats) {
        // Le cœur gagné monte doucement ; une explosion attend son tour (âge négatif), puis grossit.
        if (e.e) emoji(ctx, e.e, px(e.x), (e.y - 6 - e.age * 8) * u, TAILLE * u)
        else if (e.age >= 0) emoji(ctx, '💥', px(e.x), e.y * u, (e.taille ?? TAILLE) * u * (0.8 + e.age * 1.6))
      }
      // La fusée clignote après un choc, et tombe doucement à la fin.
      if (!(clignote > 0 && Math.floor(temps * 10) % 2 === 0)) {
        const tombe = perduA >= 0 ? Math.min(1.5, temps - perduA) : 0
        dessinerFusee(ctx, profil.avatar, px(fusee), (yFusee + tombe * tombe * 12) * u, HAUT_FUSEE * u, triple > 0 ? '#f5b81c' : jeu.couleur, temps)
        if (perduA >= 0) emoji(ctx, '💫', px(fusee), (yFusee - HAUT_FUSEE * 0.6) * u, 9 * u)
      }
      if (annonce > 0 && perduA < 0) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, annonce * 2)
        ctx.font = '900 ' + Math.round(13 * u) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = estBoss(vague) ? '#ff6b6b' : '#ffe45c'
        ctx.fillText(estBoss(vague) ? '⚠️ BOSS ⚠️' : 'Vague ' + vague, W / 2, H * 0.4)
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
