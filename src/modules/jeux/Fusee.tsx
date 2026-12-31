import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { useQuitter } from './quitter'
import { demarrerBoucle, emoji } from './dessin'
import { attaqueBoss, creerBoss, creerVague, estBoss, reglageDeBase, reglagesVague, type Boss, type Monstre } from './vagues'
import { SceneEspace, type BonusVu } from './scene3d/espace'
import { jouerArrivee, jouerBonk, jouerBoss, jouerClic, jouerEtoiles, jouerMissile, jouerPop, jouerSerie, jouerSuper, jouerTurbo } from './sons'

/*
 * La fusée : elle suit le doigt de gauche à droite et tire des missiles vers le haut tant qu'on touche l'écran.
 * Des monstres de l'espace avancent en groupe et descendent peu à peu ; quand un groupe est fini, un autre
 * arrive, plus nombreux et plus rapide. Une soucoupe passe parfois tout en haut : la toucher donne trois
 * missiles à la fois pendant quelques secondes.
 * Des rochers tombent : les missiles ne les cassent pas, il faut les éviter. Toutes les 5 vagues, un boss
 * avec une grande barre de vie lance des boules de feu ; le battre rend un cœur.
 * Des monstres laissent tomber un bonus à attraper : trois missiles, tir rapide, ou une bulle qui protège d'un choc.
 * Toucher des monstres coup sur coup fait un enchaînement : les notes montent et « x3 », « x4 »… s'affiche.
 * On a 3 cœurs : on en perd un si une boule ou un rocher touche la fusée, ou si les monstres arrivent en bas.
 * Le record, ce sont les monstres touchés.
 * Le terrain fait toujours 100 unités de large ; sa hauteur dépend de l'écran.
 * Ce fichier contient les règles ; tout ce qu'on voit est en 3D (scene3d/espace.ts, monstres et boss dans
 * scene3d/monstres.ts). La barre de vie du boss et les textes sont dessinés ici, par-dessus.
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
const DUREE_RAPIDE = 7
const CADENCE_RAPIDE = 0.17
const CHANCE_BONUS = 0.14 // par monstre touché
const ENTRE_BONUS = 6 // secondes au moins entre deux bonus
const ENCHAINER = 1.3 // secondes au plus entre deux monstres d'un enchaînement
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
interface Props {
  profil: Profil
  jeu: Jeu
  onRetour: () => void
}

export function Fusee({ profil, jeu, onRetour }: Props) {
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
    let fusee = 50
    let temps = 0
    let enRoute = false
    let vague = 1
    let r = reglageDeBase(vague)
    let reglage = reglagesVague(r, vague)
    let monstres: Monstre[] = [] // le premier groupe est créé à la première image
    let sens = 1
    let prete = false
    let vitesseDescente = 0 // en moyenne ; le groupe descend d'un coup à chaque demi-tour
    let depuisDemiTour = 0
    let descente = 0 // ce qu'il reste à descendre (unités)
    let limiteAvant = 0 // pour voir que l'écran a tourné
    let entree = true // le groupe est en train d'arriver par le haut
    let missiles: Missile[] = []
    let boss: Boss | null = null
    let boules: Boule[] = []
    let rochers: Rocher[] = []
    let prochainRocher = r.rochers * 0.6
    let soucoupe: { x: number; sens: number } | null = null
    let prochaineSoucoupe = 12
    let triple = 0 // secondes de triple missile restantes
    let rapide = 0 // secondes de tir rapide restantes
    let protege = false // la bulle est autour de la fusée
    let bonus: BonusVu[] = []
    let depuisBonus = 0
    let premierBonus = true
    let serie = 0
    let depuisTouche = 9
    let bulles: { x: number; y: number; texte: string; age: number }[] = [] // « x3 », « x4 »…
    let ralenti = 0 // la fin d'un boss se joue au ralenti
    let recharge = 0
    let prochaineBoule = reglage.tirs
    let pause = 0 // entre deux vagues
    let annonce = 0 // « Vague 2 » affiché un instant
    let touchesTotal = 0
    let vies = COEURS
    let clignote = 0
    let perduA = -1
    let tire = false // un missile vient de partir

    // L'espace en 3D remplit tout l'écran, derrière la barre du haut et le terrain de jeu.
    const ecran = canvas.closest('main')!
    const scene = new SceneEspace(profil.avatar, jeu.couleur)
    ecran.prepend(scene.toile)

    /** Pixels entre le haut de l'écran et le terrain (la barre du haut). */
    const sousLaBarre = () => canvas.getBoundingClientRect().top - ecran.getBoundingClientRect().top
    /** Le groupe attend tout à fait en dehors de l'écran, plus haut que la barre. */
    const nouvelleVague = (haut: number, u: number) => creerVague(r, vague, haut).map((m) => ({ ...m, y: m.y - sousLaBarre() / u }))

    /** Un monstre touché : la note monte si on enchaîne, et il laisse parfois un bonus. */
    const compter = (x: number, y: number) => {
      serie = depuisTouche < ENCHAINER ? serie + 1 : 1
      depuisTouche = 0
      jouerSerie(serie - 1)
      if (serie >= 3) bulles.push({ x, y, texte: 'x' + serie, age: 0 })
      // Le tout premier bonus vient vite, pour le découvrir.
      if (depuisBonus > ENTRE_BONUS && (Math.random() < CHANCE_BONUS || (premierBonus && touchesTotal >= 4))) {
        const choix = (['triple', 'rapide', 'bouclier'] as const).filter((e) => e !== 'bouclier' || !protege)
        bonus.push({ x, y, e: choix[Math.floor(Math.random() * choix.length)] })
        depuisBonus = 0
        premierBonus = false
      }
    }

    const perdreCoeur = () => {
      vies--
      setCoeurs(vies)
      jouerBonk()
      scene.fuseeTouchee()
      boules = []
      if (vies <= 0) {
        perduA = temps
        jouerArrivee()
      } else clignote = 1.8
    }

    const arreter = demarrerBoucle(canvas, (dtReel, ctx, W, H) => {
      ralenti = Math.max(0, ralenti - dtReel)
      const dt = dtReel * (ralenti > 0 ? 0.35 : 1)
      temps += dt
      const u = Math.min(W, H * 1.3) / 100 // une unité, en pixels
      const x0 = (W - 100 * u) / 2
      const haut = H / u // hauteur du terrain, en unités
      const yFusee = haut - HAUT_FUSEE * 0.72
      const limite = yFusee - HAUT_FUSEE * 0.75 // les monstres ne doivent pas arriver là
      if (!prete) {
        prete = true
        monstres = nouvelleVague(haut, u)
      }
      if (limiteAvant && Math.abs(limite - limiteAvant) > 1) {
        // L'écran a tourné : le groupe garde sa part de chemin déjà faite, et ce qui tombait s'en va.
        const part = (limite - Y_GROUPE) / (limiteAvant - Y_GROUPE)
        vitesseDescente *= part
        descente *= part
        if (!entree && monstres.length > 0) {
          const bas = Math.max(...monstres.map((m) => m.y))
          const dy = limite - (limiteAvant - bas) * part - bas
          for (const m of monstres) m.y += dy
        }
        boules = []
        rochers = []
      }
      limiteAvant = limite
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
      rapide = Math.max(0, rapide - dt)
      depuisTouche += dt
      if (enJeu) depuisBonus += dt
      annonce = Math.max(0, annonce - dt)
      recharge -= dt
      tire = false
      if (enJeu && actif && recharge <= 0 && pause <= 0) {
        recharge = rapide > 0 ? CADENCE_RAPIDE : CADENCE
        const y = yFusee - HAUT_FUSEE * 0.5
        for (const vx of triple > 0 ? [-22, 0, 22] : [0]) missiles.push({ x: fusee, y, vx })
        tire = true
        jouerMissile()
      }

      // --- Les monstres ---
      if (enJeu && monstres.length > 0) {
        if (entree) {
          // Le groupe descend du haut de l'écran jusqu'à sa place.
          // (Si la première rangée est déjà touchée, la suivante est peut-être plus bas : on ne remonte jamais.)
          const premiere = Math.min(...monstres.map((m) => m.y))
          const dy = Math.max(0, Math.min(40 * dt, Y_GROUPE - premiere))
          for (const m of monstres) m.y += dy
          if (premiere + dy >= Y_GROUPE - 0.01) {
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
        // Arrivés en bas : un cœur en moins (sauf si la fusée clignote encore), et le groupe remonte.
        if (monstres.some((m) => m.y > limite)) {
          if (clignote <= 0) perdreCoeur()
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
            vx: vague > 12 ? (Math.random() - 0.5) * 10 : 0,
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
          scene.soucoupeTouchee(soucoupe.x, Y_SOUCOUPE)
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
            scene.bouclierCasse(monstres[i].x, monstres[i].y)
            return false
          }
          scene.monstreTouche(monstres[i], TAILLE)
          monstres.splice(i, 1)
          jouerPop()
          touchesTotal++
          setScore(touchesTotal)
          compter(t.x, t.y)
          return false
        }
        if (boss && boss.y >= Y_BOSS && perduA < 0 && Math.hypot(boss.x - t.x, boss.y - t.y) < TAILLE_BOSS * 0.42) {
          boss.vie--
          boss.eclair = 0.12
          if (boss.vie > 0) {
            scene.impact(t.x, t.y)
            jouerClic()
          } else {
            scene.bossBattu(boss)
            ralenti = 0.9
            boss = null
            touchesTotal++
            setScore(touchesTotal)
            jouerPop()
            jouerEtoiles(6, 0.1)
            // Bravo : un cœur de retour.
            if (vies < COEURS) {
              vies++
              setCoeurs(vies)
              scene.coeurGagne(fusee, yFusee - HAUT_FUSEE)
            }
          }
          return false
        }
        // Les rochers arrêtent les missiles, mais ne cassent pas.
        const rocher = rochers.find((o) => Math.hypot(o.x - t.x, o.y - t.y) < o.taille * 0.45)
        if (rocher) {
          scene.impact(t.x, t.y)
          return false
        }
        return t.y > -5
      })
      if (enJeu && monstres.length === 0 && !boss) {
        if (pause <= 0) {
          vague++
          r = reglageDeBase(vague)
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
            else monstres = nouvelleVague(haut, u)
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
          scene.rocherCasse(rocher.x, rocher.y, rocher.taille)
          rochers = rochers.filter((o) => o !== rocher)
        }
        if ((boule || rocher) && protege) {
          // La bulle éclate à la place d'un cœur.
          protege = false
          clignote = 1
          boules = boules.filter((b) => Math.abs(b.x - fusee) > 14 || Math.abs(b.y - yFusee) > 16)
          scene.bouclierCasse(fusee, yFusee)
          scene.fuseeTouchee()
          jouerPop()
        } else if (boule || rocher) {
          ralenti = 0.25
          perdreCoeur()
        }
      }
      // Les bonus tombent doucement, et glissent vers la fusée quand elle est proche.
      for (const b of bonus) {
        b.y += 19 * chute * dt
        if (Math.abs(b.x - fusee) < 18 && b.y > yFusee - 34) b.x += (fusee - b.x) * Math.min(1, dt * 4)
      }
      if (perduA < 0) {
        const pris = bonus.find((b) => Math.abs(b.x - fusee) < 9 && Math.abs(b.y - yFusee) < HAUT_FUSEE * 0.6)
        if (pris) {
          bonus = bonus.filter((b) => b !== pris)
          scene.bonusPris(pris)
          jouerSuper()
          if (pris.e === 'triple') triple = DUREE_TRIPLE
          else if (pris.e === 'rapide') rapide = DUREE_RAPIDE
          else protege = true
        }
      }
      bonus = bonus.filter((b) => b.y < haut + 8)
      boules = boules.filter((b) => b.y < haut + 4)
      rochers = rochers.filter((o) => o.y < haut + o.taille)
      if (perduA >= 0 && temps - perduA > 1.5) {
        perduA = Infinity // une seule fois
        setFini(true)
      }

      // --- Dessin ---
      const px = (x: number) => x0 + x * u
      scene.dessiner({
        dt, temps, u, haut, vague, monstres, boss, missiles, boules, rochers, bonus, protege, tire, clignote,
        rapide: rapide > 0,
        hyper: pause > 0,
        decalageY: sousLaBarre(),
        fusee: { x: fusee, y: yFusee },
        hautFusee: HAUT_FUSEE,
        triple: triple > 0,
        perdu: perduA < 0 ? -1 : perduA === Infinity ? 9 : temps - perduA,
        tailleMonstre: TAILLE,
        tailleBoss: TAILLE_BOSS,
        soucoupe: soucoupe && { x: soucoupe.x, y: Y_SOUCOUPE },
        vitesseMissile: VITESSE_MISSILE,
      }, ecran.clientWidth, ecran.clientHeight)
      ctx.clearRect(0, 0, W, H)
      if (boss) {
        // Sa grande barre de vie, tout en haut : verte, puis orange, puis rouge.
        const part = boss.vie / boss.vieMax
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
      for (const b of bulles) {
        // Le nombre jaillit, puis monte en s'effaçant.
        b.age += dt
        const s = b.age < 0.12 ? 0.5 + b.age * 6 : 1.22 - Math.min(0.22, (b.age - 0.12) * 1.5)
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, (0.8 - b.age) * 4))
        ctx.translate(Math.max(px(8), Math.min(px(92), px(b.x))), (b.y - b.age * 9) * u)
        ctx.scale(s, s)
        const n = Number(b.texte.slice(1))
        ctx.font = '900 ' + Math.round(Math.min(11, 6 + n * 0.45) * u) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        ctx.lineWidth = 1.6 * u
        ctx.strokeStyle = '#241d38'
        ctx.strokeText(b.texte, 0, 0)
        ctx.fillStyle = ['#ffe45c', '#ffb02e', '#ff7ab8', '#7fe6ff'][Math.min(3, Math.floor((n - 3) / 2))]
        ctx.fillText(b.texte, 0, 0)
        ctx.restore()
      }
      bulles = bulles.filter((b) => b.age < 0.8)
      if (annonce > 0 && perduA < 0) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, annonce * 2)
        ctx.font = '900 ' + Math.round(13 * u) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = 2.4 * u
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#241d38'
        ctx.strokeText(estBoss(vague) ? '⚠️ BOSS ⚠️' : 'Vague ' + vague, W / 2, H * 0.4)
        ctx.fillStyle = estBoss(vague) ? '#ff6b6b' : '#ffe45c'
        ctx.fillText(estBoss(vague) ? '⚠️ BOSS ⚠️' : 'Vague ' + vague, W / 2, H * 0.4)
        ctx.restore()
      }
      // Avant le départ : une main qui glisse de gauche à droite, pour montrer le geste.
      if (!enRoute) emoji(ctx, '👆', px(50 + Math.sin(temps * 2.5) * 22), H * 0.55, 16 * u)
    }, () => scene.enPlace)
    return () => {
      arreter()
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, profil.avatar])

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

  const quitter = useQuitter(profil, jeu, null, score, fini, onRetour)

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
      <BarreJeu jeu={jeu} onRetour={quitter}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> 👾 {score}
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={null}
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
