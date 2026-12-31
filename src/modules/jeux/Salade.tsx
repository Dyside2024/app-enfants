import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { useQuitter } from './quitter'
import { demarrerBoucle, emoji } from './dessin'
import { PREMIER_COEUR_PERDU, coupsGeant, creerLancer, estGeant, fruitAuHasard, lancePluie, type Lance } from './lancers'
import { GEANTS, infosFruit, type SorteFruit } from './scene3d/fruits'
import { DUREE_LAME, SceneVerger, type FruitVolant, type PointLame } from './scene3d/verger'
import { jouerArrivee, jouerCasse, jouerBonk, jouerBoss, jouerEtoiles, jouerGel, jouerLame, jouerSerie, jouerSuper, jouerTranche } from './sons'

/*
 * Salade de fruits : des fruits sautent en l'air, on les tranche en glissant le doigt dessus (ou plusieurs doigts :
 * on peut jouer à deux). Le fruit se coupe vraiment là où le doigt est passé (scene3d/fruits.ts).
 * Trancher des fruits coup sur coup fait un enchaînement : les notes montent et « x3 », « x4 »… s'affiche.
 * Il ne faut pas toucher les bombes. On a 3 cœurs : on en perd un sur une bombe, ou quand un fruit retombe
 * (un seul par lancer, et jamais dans les premiers lancers).
 * Fruits magiques : l'étoile (pluie de fruits, sans rien à perdre), le glaçon (tout ralentit), le cœur (rend un cœur).
 * Tous les 5 lancers, un fruit géant à trancher plein de fois avant qu'il éclate.
 * Le record, ce sont les fruits tranchés. Aucune consigne parlée : une main montre le geste sur le premier fruit.
 * Le petit côté de l'écran fait 100 unités ; x = 0 au milieu, y = 0 en bas. Tout ce qu'on voit est en 3D
 * (scene3d/verger.ts) ; les textes sont dessinés ici, par-dessus. La difficulté se règle dans lancers.ts.
 */

const COEURS = 3
const MARGE = 2.5 // on tranche un peu autour du fruit (le jeu pardonne)
const MARGE_BOMBE = -2.5 // mais il faut vraiment toucher la bombe
const RAYON_BOMBE = 9.5
const RAYON_GEANT = 25
const DUREE_GEANT = 8
const DUREE_PLUIE = 6
const DUREE_GEL = 5
const ENCHAINER = 0.45 // secondes au plus entre deux fruits d'un enchaînement

interface Fruit extends FruitVolant {
  g: number
  /** Le tout premier fruit attend, suspendu en l'air. */
  attend?: boolean
  /** Il peut retomber sans rien coûter (pluie de fruits, morceaux du géant, fruits magiques). */
  libre: boolean
}
interface Doigt {
  /** Dernière place connue, et la trace de la lame. */
  x: number
  y: number
  trace: PointLame[]
  /** Le chemin fait depuis la dernière image. */
  chemin: { x: number; y: number }[]
  leve: boolean
}
interface Props {
  profil: Profil
  jeu: Jeu
  onRetour: () => void
}

export function Salade({ profil, jeu, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [score, setScore] = useState(0)
  const [coeurs, setCoeurs] = useState(COEURS)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const doigts = useRef(new Map<number, Doigt>())

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const scene = new SceneVerger(profil.avatar, profil.couleur)
    canvas.before(scene.toile)

    let temps = 0
    let numero = 1 // le lancer en cours
    let depuisLancer = 0
    let aLancer: Lance[] = []
    let fruits: Fruit[] = []
    let pause = 0
    let pluie = 0 // secondes de pluie de fruits restantes
    let prochaineGoutte = 0
    let gel = 0 // secondes de temps gelé restantes
    let [vueFete, vueGel] = [0, 0]
    let geant: { fruit: Fruit; age: number; dernierCoup: number } | null = null
    let ralenti = 0
    let tranches = 0
    let vies = COEURS
    let perduCeLancer = false
    let sansLame = 0 // après une bombe, la lame s'arrête un instant
    let serie = 0
    let depuisTranche = 9
    let joie = 0
    let regard = { x: 0, y: 50 }
    let perduA = -1
    let annonce = 0
    let bulles: { x: number; y: number; texte: string; age: number }[] = []

    const compter = (f: Fruit) => {
      tranches++
      setScore(tranches)
      serie = depuisTranche < ENCHAINER ? serie + 1 : 1
      depuisTranche = 0
      jouerTranche()
      jouerSerie(serie - 1)
      if (serie >= 3) {
        // Un seul « x… » par enchaînement : il suit le dernier fruit tranché.
        if (serie > 3) bulles = bulles.filter((b) => !b.texte.startsWith('x') || b.age > ENCHAINER)
        bulles.push({ x: f.x, y: f.y + 6, texte: 'x' + serie, age: 0 })
        joie = 0.9
        if (serie === 3) ralenti = Math.max(ralenti, 0.1)
      }
    }

    const perdreCoeur = (x: number, y: number) => {
      vies--
      setCoeurs(vies)
      bulles.push({ x, y, texte: '💔', age: 0 })
      if (vies > 0) return
      perduA = temps
      jouerArrivee()
    }

    const magie = (f: Fruit) => {
      if (f.sorte === 'coeur') {
        if (vies < COEURS) setCoeurs(++vies)
        bulles.push({ x: f.x, y: f.y, texte: '❤️', age: 0 })
        jouerEtoiles(4, 0.08)
      } else if (f.sorte === 'etoile') {
        pluie = DUREE_PLUIE
        prochaineGoutte = 0.25
        jouerSuper()
        // Les bombes s'en vont : pendant la pluie, il n'y a rien à perdre.
        for (const b of fruits) if (b.sorte === 'bombe') scene.effacer(b)
        fruits = fruits.filter((b) => b.sorte !== 'bombe')
        aLancer = aLancer.filter((l) => l.sorte !== 'bombe')
        for (const b of fruits) b.libre = true
      } else if (f.sorte === 'glace') {
        gel = DUREE_GEL
        jouerGel()
      }
      joie = 1.2
    }

    /** Une lame passe de `a` à `b` : tranche tout ce qu'elle croise. */
    const passerLame = (a: { x: number; y: number }, b: { x: number; y: number }, touche: boolean) => {
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const long = Math.hypot(dx, dy)
      // Un simple toucher tranche aussi (pour les petits), avec une coupe un peu penchée.
      const [sx, sy] = long > 0.01 ? [dx / long, dy / long] : [0.94, 0.34]
      const presents = fruits.slice() // une copie : le fruit géant en fait jaillir d'autres pendant la boucle
      for (const f of presents) {
        if (!fruits.includes(f)) continue // l'étoile coupée par ce même geste vient de faire partir cette bombe
        const k = long > 0.01 ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.y - a.y) * dy) / (long * long))) : 0
        const loin = Math.hypot(a.x + dx * k - f.x, a.y + dy * k - f.y)
        if (loin > f.rayon + (f.sorte === 'bombe' ? MARGE_BOMBE : MARGE)) continue
        if (!touche && long < 0.25) continue // le doigt est posé sans bouger
        if (f.sorte === 'bombe') {
          scene.exploser(f)
          jouerCasse()
          jouerBonk()
          for (const autre of fruits) if (autre !== f) scene.effacer(autre)
          fruits = []
          aLancer = []
          gel = 0
          ralenti = 0.5
          sansLame = 0.6
          pause = 1
          serie = 0
          for (const d of doigts.current.values()) d.trace = []
          perdreCoeur(f.x, f.y)
          return
        }
        // Distance (avec son signe) entre la lame et le milieu du fruit, pour couper au bon endroit.
        const ecart = ((a.x - f.x) * -sy + (a.y - f.y) * sx) / f.rayon
        if (f.vie !== undefined && geant) {
          if (temps - geant.dernierCoup < 0.11) continue
          geant.dernierCoup = temps
          f.vie--
          f.rayon += 0.5
          if (f.vie > 0) {
            scene.entailler(f, f.x + (a.x + dx * k - f.x) * 0.6, f.y + (a.y + dy * k - f.y) * 0.6, sx, sy)
            jouerTranche()
            jouerSerie(coupsGeant(numero) - f.vie)
            joie = 0.4
            continue
          }
          scene.eclater(f, sx, sy)
          jouerCasse()
          jouerEtoiles(6, 0.08)
          compter(f)
          ralenti = 0.7
          joie = 2
          // Des petits fruits jaillissent partout.
          for (let i = 0; i < 9; i++) {
            const angle = (i / 9) * Math.PI * 2 + 0.3
            const sorte = fruitAuHasard(9)
            fruits.push({ sorte, x: f.x + Math.cos(angle) * 9, y: f.y + Math.sin(angle) * 9, vx: Math.cos(angle) * 27, vy: 34 + Math.sin(angle) * 26, rayon: infosFruit(sorte).rayon * 0.9, g: 48, libre: true })
          }
          geant = null
        } else {
          scene.couper(f, sx, sy, ecart)
          compter(f)
          magie(f)
        }
        fruits = fruits.filter((x) => x !== f)
      }
    }

    const arreter = demarrerBoucle(canvas, (dtReel, ctx, W, H) => {
      ralenti = Math.max(0, ralenti - dtReel)
      if (pluie <= 0) gel = Math.max(0, gel - dtReel)
      const dt = dtReel * (ralenti > 0 ? 0.3 : gel > 0 ? 0.5 : 1)
      temps += dtReel
      const u = Math.min(W, H) / 100
      const [large, haut] = [W / u, H / u]
      const enJeu = perduA < 0
      // Sur un écran très large, on garde les fruits vers le milieu, à portée de doigt.
      const demi = Math.min(large, haut * 1.5) / 2

      const lancer = (l: Lance, libre: boolean) => {
        const y0 = -13
        // Sous la barre du haut (les cœurs et le score).
        const sommet = Math.min(l.haut * haut, haut - 24)
        const g = (8 * (sommet - y0)) / (l.duree * l.duree)
        const magique = l.sorte === 'etoile' || l.sorte === 'glace' || l.sorte === 'coeur'
        const rayon = l.sorte === 'bombe' ? RAYON_BOMBE : infosFruit(l.sorte).rayon
        const place = Math.max(10, demi - rayon)
        fruits.push({ sorte: l.sorte, x: l.de * place, y: y0, vx: ((l.vers - l.de) * place) / l.duree, vy: (g * l.duree) / 2, rayon, g, libre: libre || magique || numero < PREMIER_COEUR_PERDU })
        jouerLame(true)
      }

      // --- Les lancers ---
      depuisTranche += dt
      joie = Math.max(0, joie - dtReel)
      annonce = Math.max(0, annonce - dtReel)
      if (numero === 1 && fruits.length === 0 && tranches === 0 && enJeu) {
        // Le premier fruit attend qu'on le tranche.
        fruits.push({ sorte: 'pomme', x: 0, y: haut * 0.5, vx: 0, vy: 0, rayon: 14, g: 0, attend: true, libre: true })
      }
      if (enJeu && pluie > 0) {
        pluie -= dtReel
        prochaineGoutte -= dt
        if (prochaineGoutte <= 0 && pluie > 0.4) {
          prochaineGoutte = 0.17
          lancer(lancePluie(numero), true)
        }
      } else if (enJeu) {
        depuisLancer += dt
        aLancer = aLancer.filter((l) => {
          if (l.dans > depuisLancer) return true
          lancer(l, false)
          return false
        })
        if (aLancer.length === 0 && fruits.length === 0 && !geant) {
          pause -= dt
          if (pause <= 0) {
            numero++
            depuisLancer = 0
            perduCeLancer = false
            pause = 0.4
            if (estGeant(numero)) {
              const sorte: SorteFruit = GEANTS[(numero / 5 - 1) % GEANTS.length]
              const fruit: Fruit = { sorte, x: 0, y: -30, vx: 0, vy: 0, rayon: RAYON_GEANT, g: 0, vie: coupsGeant(numero), libre: true }
              fruits.push(fruit)
              geant = { fruit, age: 0, dernierCoup: -1 }
              annonce = 1.6
              jouerBoss()
            } else aLancer = creerLancer(numero, vies < COEURS)
          }
        }
      }

      // --- Les lames ---
      sansLame = Math.max(0, sansLame - dtReel)
      const lames: PointLame[][] = []
      for (const [id, d] of doigts.current) {
        for (const p of d.trace) p.age += dtReel
        for (const p of d.chemin) {
          const [x, y] = [(p.x - W / 2) / u, (H - p.y) / u]
          const nouveau = Number.isNaN(d.x)
          const avant = nouveau ? { x, y } : { x: d.x, y: d.y }
          if (sansLame <= 0 && enJeu) {
            passerLame(avant, { x, y }, nouveau)
            d.trace.push({ x, y, age: 0 })
            if (Math.hypot(x - avant.x, y - avant.y) > 5) jouerLame()
          }
          d.x = x
          d.y = y
          regard = { x, y }
        }
        d.chemin = []
        d.trace = d.trace.filter((p) => p.age < DUREE_LAME)
        if (d.leve && d.trace.length === 0) doigts.current.delete(id)
        else lames.push(d.trace)
      }

      // --- Les fruits volent ---
      if (geant) {
        const { fruit } = geant
        geant.age += dt
        const but = geant.age < DUREE_GEANT ? haut * 0.5 : -60
        fruit.y += (but + Math.sin(temps * 2) * 2 - fruit.y) * Math.min(1, dt * 2.6)
        fruit.x = Math.sin(temps * 1.1) * 4
        if (geant.age > DUREE_GEANT + 1 && fruit.y < -30) {
          fruits = fruits.filter((f) => f !== fruit)
          geant = null
        }
      }
      fruits = fruits.filter((f) => {
        if (f.vie !== undefined) return true
        if (f.attend) {
          f.y = haut * 0.5 + Math.sin(temps * 2.2) * 2
          return true
        }
        f.vy -= f.g * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
        if (f.vy > 0 || f.y > -f.rayon - 2) return true
        if (f.sorte !== 'bombe' && !f.libre && !perduCeLancer && perduA < 0) {
          perduCeLancer = true
          jouerBonk()
          perdreCoeur(Math.max(-large / 2 + 8, Math.min(large / 2 - 8, f.x)), 12)
        }
        return false
      })
      if (perduA >= 0 && temps - perduA > 1.5) {
        perduA = Infinity // une seule fois
        setFini(true)
      }

      // --- Dessin ---
      const vers = (v: number, but: number) => v + (but - v) * Math.min(1, dtReel * 5)
      vueFete = vers(vueFete, pluie > 0 ? 1 : 0)
      vueGel = vers(vueGel, gel > 0 ? 1 : 0)
      scene.dessiner({ dt, dtReel, temps, u, large, haut, numero, fruits, lames, fete: vueFete, gel: vueGel, joie, regard }, W, H)
      ctx.clearRect(0, 0, W, H)
      const ecrire = (texte: string, x: number, y: number, taille: number, couleur: string) => {
        ctx.font = '900 ' + Math.round(taille * u) + 'px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        ctx.lineWidth = taille * 0.17 * u
        ctx.strokeStyle = '#241d38'
        ctx.strokeText(texte, x, y)
        ctx.fillStyle = couleur
        ctx.fillText(texte, x, y)
      }
      for (const b of bulles) {
        // Le nombre jaillit, puis monte en s'effaçant.
        b.age += dtReel
        const s = b.age < 0.12 ? 0.5 + b.age * 6 : 1.22 - Math.min(0.22, (b.age - 0.12) * 1.5)
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, (1 - b.age) * 4))
        const bord = large / 2 - 9
        ctx.translate(W / 2 + Math.max(-bord, Math.min(bord, b.x)) * u, H - Math.min(haut - 26, b.y + b.age * 9) * u)
        ctx.scale(s, s)
        const n = Number(b.texte.slice(1))
        if (b.texte.startsWith('x')) ecrire(b.texte, 0, 0, Math.min(17, 9 + n * 0.7), ['#ffe45c', '#ffb02e', '#ff7ab8', '#7fe6ff'][Math.min(3, Math.floor((n - 3) / 2))])
        else emoji(ctx, b.texte, 0, 0, 13 * u)
        ctx.restore()
      }
      bulles = bulles.filter((b) => b.age < 1)
      if (geant && enJeu) {
        // Les coups qu'il reste à donner : des ronds qui s'éteignent un à un.
        const total = coupsGeant(numero)
        const pas = Math.min(6, 84 / total)
        for (let i = 0; i < total; i++) {
          ctx.beginPath()
          ctx.arc(W / 2 + (i - (total - 1) / 2) * pas * u, H / 2 + 42 * u, pas * 0.36 * u, 0, 7)
          ctx.fillStyle = i < (geant.fruit.vie ?? 0) ? '#ffe45c' : '#0006'
          ctx.fill()
          ctx.lineWidth = 0.5 * u
          ctx.strokeStyle = '#241d38'
          ctx.stroke()
        }
      }
      if (annonce > 0 && enJeu) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, annonce * 2)
        ecrire('Fruit géant', W / 2, H * 0.28, 12, '#ffe45c')
        ctx.restore()
      }
      // Avant le départ : une main qui glisse à travers le fruit, pour montrer le geste.
      if (numero === 1 && tranches === 0) {
        const k = (temps * 0.75) % 1
        const e = k < 0.6 ? k / 0.6 : 1
        ctx.save()
        ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4
        const [x, y] = [W / 2 + (e - 0.5) * 56 * u, H / 2 - (e - 0.5) * 22 * u]
        const g = ctx.createLinearGradient(W / 2 - 28 * u, H / 2 + 11 * u, x, y)
        g.addColorStop(0, '#ffffff00')
        g.addColorStop(1, '#ffffffee')
        ctx.strokeStyle = g
        ctx.lineWidth = 2.2 * u
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(W / 2 - 28 * u, H / 2 + 11 * u)
        ctx.lineTo(x, y)
        ctx.stroke()
        emoji(ctx, '👆', x + 2 * u, y + 8 * u, 17 * u)
        ctx.restore()
      }
    }, () => scene.enPlace)
    return () => {
      arreter()
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, profil.avatar])

  const place = (e: { clientX: number; clientY: number }, zone: Element) => {
    const r = zone.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const poserDoigt = (e: React.PointerEvent) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    doigts.current.set(e.pointerId, { x: NaN, y: NaN, trace: [], chemin: [place(e, e.currentTarget)], leve: false })
  }
  const bougerDoigt = (e: React.PointerEvent) => {
    const d = doigts.current.get(e.pointerId)
    if (!d || d.leve) return
    // L'iPad envoie plusieurs places du doigt par image : on les garde toutes, la lame est plus lisse.
    const tous = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const p of tous.length ? tous : [e.nativeEvent]) d.chemin.push(place(p, e.currentTarget))
  }
  const leverDoigt = (e: React.PointerEvent) => {
    const d = doigts.current.get(e.pointerId)
    if (d) d.leve = true
  }

  const quitter = useQuitter(profil, jeu, null, score, fini, onRetour)

  const recommencer = () => {
    doigts.current.clear()
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className={'ecran jeux jx-plein' + (fini ? '' : ' jx-verger')} style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={quitter}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> 🍉 {score}
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={null}
          score={score}
          message={score > 1 ? `Tu as tranché ${score} fruits.` : score === 1 ? 'Tu as tranché 1 fruit.' : 'Bien joué !'}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div className="jx-scene" onPointerDown={poserDoigt} onPointerMove={bougerDoigt} onPointerUp={leverDoigt} onPointerCancel={leverDoigt}>
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
