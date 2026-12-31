import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import type { Jeu } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { useQuitter } from './quitter'
import { demarrerBoucle, emoji } from './dessin'
import { GRAVITE, IMPULSION, IMPULSION_TRAMPOLINE, MILIEU_HEROS, Parcours, VITESSE, dessus, vitesseA, type Plateforme } from './parcoursSaut'
import { TENUE_FRAGILE } from './scene3d/plateformes'
import { SceneSaut } from './scene3d/saut'
import { meilleurDe, recordsDe } from '../../stockage/jeux'
import { jouerArrivee, jouerBip, jouerBonk, jouerCasse, jouerEtoiles, jouerRebond, jouerPlouf, jouerSaut, jouerSerie, jouerSuper } from './sons'

/*
 * Le grand saut : l'animal de l'enfant court tout seul, il suffit de toucher l'écran pour sauter.
 * La course ne s'arrête pas : elle va de plus en plus vite. On a 3 cœurs ; chaque obstacle touché
 * en coûte un. Quand il n'y a plus de cœur, la partie s'arrête et on compte les mètres parcourus
 * (le record à battre). Pas de niveaux : le départ est lent et facile pour tout le monde.
 * Des fruits dessinent dans l'air le chemin du bon saut. Quand la jauge est pleine, c'est le mode super : on fonce,
 * on ne craint rien et les obstacles volent en éclats. On peut sauter une deuxième fois en l'air, et les
 * trampolines envoient très haut. Les fruits ne servent qu'à cela : ils ne sont ni comptés ni gardés.
 * Des plateformes permettent de prendre de la hauteur : elles se traversent par en dessous et on se pose dessus.
 * Certaines montent et descendent, d'autres tombent quand on a marché dessus. Tout en haut : un cœur, une étoile
 * (mode super tout de suite), un toboggan qui accélère. Garder le doigt posé ouvre une ombrelle : on descend doucement.
 * On rebondit sur les champignons et sur les gluants si on leur tombe dessus. Les rivières se sautent.
 * Toutes les distances sont comptées en « hauteurs d'écran » (H), pour que le jeu soit pareil
 * sur iPad et sur iPhone, en portrait comme en paysage.
 * Ce fichier contient les règles, et parcoursSaut.ts fabrique le parcours ; tout ce qu'on voit est en 3D (scene3d/saut.ts, animaux dans scene3d/animaux.ts),
 * les textes par-dessus sont dessinés ici.
 */

/** Mètres comptés pour une hauteur d'écran parcourue. */
const METRES_PAR_H = 3
const COEURS = 3
const PALIER = 50 // tous les 50 mètres : un petit « bip », un panneau et un nouveau paysage

const HEROS = 0.16 // taille de l'animal
const IMPULSION_DOUBLE = 1.4 // le deuxième saut, en l'air
const IMPULSION_CHAMPIGNON = 2.05
const DESCENTE_OMBRELLE = 0.36 // (H/s)
const APRES_LE_BORD = 0.12 // on peut encore sauter juste après avoir quitté une plateforme (s)
const VITESSE_TOBOGGAN = 1.35

const JAUGE = 30 // fruits pour déclencher le mode super
const DUREE_SUPER = 5
const VITESSE_SUPER = 1.45
const PORTEE = 0.13 // un fruit s'attrape d'un peu loin (H)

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
  const [palierFete, setPalierFete] = useState(0) // le compteur devient doré un instant
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Le toucher de l'écran est lu par la boucle d'animation.
  const demandeSaut = useRef(false)
  /** Les doigts posés (et le clavier) : l'ombrelle se ferme quand le dernier se lève. */
  const poses = useRef(new Set<number | string>())

  useEffect(() => {
    parler("Touche l'écran pour sauter par-dessus les obstacles ! Ça va de plus en plus vite !")
  }, [partie])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const parcours = new Parcours()
    let support: Plateforme | null = null // la plateforme sous les pieds (null = le sol)
    let bord = 0 // temps qu'il reste pour sauter après avoir quitté un bord
    let plane = false
    let distance = 0 // chemin parcouru par l'animal (H)
    let vitesse = VITESSE.depart
    let hauteurSaut = 0 // au-dessus du sol (H)
    let vy = 0
    let auSol = true
    let clignote = 0 // secondes d'invincibilité après un choc
    let clignoteDoux = 0 // et, sans que cela se voie, après un rebond
    let temps = 0
    let enRoute = false
    let vies = COEURS
    let perduA = -1 // moment où le dernier cœur est perdu
    let dernierScore = 0
    let palier = 0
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

    const perdreCoeur = () => {
      vies--
      setCoeurs(vies)
      if (vies <= 0) {
        perduA = temps
        jouerArrivee()
      } else clignote = 1.2
    }

    /** Hauteur de ce qu'il y a sous l'animal : une plateforme, ou le sol. */
    const solSous = (x: number, h: number) => {
      let y = 0
      for (const p of parcours.plateformes) {
        if (x < p.x || x > p.x + p.l || (p.sorte === 'fragile' && p.depuis > TENUE_FRAGILE)) continue
        const d = dessus(p, x)
        if (d <= h + 0.02 && d > y) y = d
      }
      return y
    }

    const arreter = demarrerBoucle(canvas, (dtReel, ctx, W, H) => {
      // Un choc fige l'image un court instant, la fin se joue au ralenti.
      gel = Math.max(0, gel - dtReel)
      const dt = dtReel * (gel > 0 ? 0.06 : perduA >= 0 && perduA !== Infinity && temps - perduA < 0.35 ? 0.45 : 1)
      temps += dt
      const distanceAvant = distance
      const enJeu = enRoute && perduA < 0

      // --- Mouvements ---
      if (demandeSaut.current) {
        if (!enRoute) {
          enRoute = true
          demandeSaut.current = false
        } else if ((auSol || bord > 0) && perduA < 0) {
          vy = IMPULSION
          auSol = false
          support = null
          bord = 0
          sautsEnLAir = 1
          demandeSaut.current = false
          jouerSaut()
          scene.sauter(hauteurSaut)
        } else if (sautsEnLAir > 0 && perduA < 0 && !(vy < 0 && hauteurSaut - solSous(distance, hauteurSaut) < 0.07)) {
          // Un deuxième saut, en l'air. (Tout près du sol ou d'une plateforme, on attend plutôt l'atterrissage pour ressauter.)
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
        const cible = vitesseA(distance) * (superbe > 0 ? VITESSE_SUPER : support?.sorte === 'toboggan' ? VITESSE_TOBOGGAN : 1) * elan
        vitesse += (cible - vitesse) * Math.min(1, dt * 8)
        distance += vitesse * dt
      }
      bord = Math.max(0, bord - dt)
      const hauteurAvant = hauteurSaut
      for (const p of parcours.plateformes) {
        p.yAvant = p.y
        if (p.sorte === 'mobile') p.y = p.hauteur + Math.sin(temps * 1.9 + p.x * 3) * 0.05
        if (p.depuis >= 0) p.depuis += dt
      }
      const tient = (p: Plateforme) => p.sorte !== 'fragile' || p.depuis < TENUE_FRAGILE
      if (support) {
        const ici: Plateforme = support
        if (distance > ici.x + ici.l || !tient(ici)) {
          // Le bout de la plateforme : la suite est peut-être juste là (un toboggan), sinon on tombe.
          support = parcours.plateformes.find((p) => p !== ici && tient(p) && distance >= p.x && distance <= p.x + p.l && Math.abs(dessus(p, distance) - hauteurSaut) < 0.06) ?? null
          if (!support && hauteurSaut > 0.03) {
            auSol = false
            vy = 0
            sautsEnLAir = 1
            bord = APRES_LE_BORD
          }
        }
        if (auSol) hauteurSaut = support ? dessus(support, distance) : 0
      }
      if (!auSol) {
        vy -= GRAVITE * dt
        // Le doigt reste posé : l'ombrelle s'ouvre.
        plane = enJeu && poses.current.size > 0 && vy < -DESCENTE_OMBRELLE && hauteurSaut > 0.05
        if (plane) vy = -DESCENTE_OMBRELLE
        hauteurSaut += vy * dt
        if (vy <= 0) {
          // On se pose sur une plateforme si on vient d'au-dessus ; par en dessous, on la traverse.
          for (const p of parcours.plateformes) {
            if (!tient(p) || distance < p.x - 0.05 || distance > p.x + p.l + 0.03) continue
            const h = dessus(p, distance)
            if (hauteurAvant >= dessus(p, distanceAvant, p.yAvant) - 0.012 && hauteurSaut <= h && (!support || h > dessus(support, distance))) support = p
          }
          if (support || hauteurSaut <= 0) {
            hauteurSaut = support ? dessus(support, distance) : 0
            if (support && support.depuis < 0) support.depuis = 0
            vy = 0
            auSol = true
            scene.atterrir(hauteurSaut)
          }
        }
      }
      if (auSol) plane = false
      clignote = Math.max(0, clignote - dt)
      clignoteDoux = Math.max(0, clignoteDoux - dt)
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
      parcours.avancer(distance, distance + scene.devant(W, H))
      const { obstacles, fruits, trampolines, rivieres, tresors } = parcours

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
        else if (enJeu && !support && Math.abs(t.x - distance) < 0.1 && hauteurSaut < 0.07 && vy <= 0) {
          t.depuis = 0
          vy = IMPULSION_TRAMPOLINE
          auSol = false
          sautsEnLAir = 1
          demandeSaut.current = false
          jouerRebond()
          scene.sauter()
        }
      }
      // --- Les trésors, tout en haut ---
      for (const t of tresors) {
        if (t.pris || !enJeu || Math.hypot(t.x - distance, t.y - hauteurSaut - MILIEU_HEROS) > PORTEE * 1.25) continue
        t.pris = true
        scene.prendreTresor(t, distance)
        if (t.e === 'coeur' && vies < COEURS) {
          vies++
          setCoeurs(vies)
          jouerEtoiles(4, 0.08)
        } else if (t.e === 'coeur') {
          // Déjà tous ses cœurs : la jauge monte d'un coup.
          if (superbe <= 0) jauge = Math.min(JAUGE - 1, jauge + 8)
          bond = 1
          jouerEtoiles(4, 0.08)
        } else {
          superbe = DUREE_SUPER
          jouerSuper()
          scene.feter(2)
        }
      }
      // --- Les rivières : en mode super, on court sur l'eau ---
      for (const o of rivieres) {
        if (!enJeu || !auSol || support || distance < o.x + 0.03 || distance > o.x + o.l - 0.03) continue
        if (superbe > 0 || clignote > 0) {
          scene.eclabousser(false)
          continue
        }
        // Plouf ! On ressort d'un bond, avec un cœur en moins.
        jouerPlouf()
        scene.eclabousser(true)
        serie = 0
        elan = 0.6
        perdreCoeur()
        if (vies > 0) {
          vy = IMPULSION_TRAMPOLINE * 0.85
          auSol = false
          sautsEnLAir = 1
        }
      }

      // --- Mètres ---
      const m = metres(distance)
      if (m !== dernierScore) {
        dernierScore = m
        setScore(m)
        if (Math.floor(m / PALIER) > palier) {
          palier = Math.floor(m / PALIER)
          setPalierFete(palier * PALIER)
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
      for (const o of obstacles) {
        if (o.depuis >= 0) o.depuis += dt
        if (o.e === 'gluant' && !o.touche && o.depuis < 0) o.x = o.depart + Math.sin(temps * 1.3 + o.depart) * 0.1
      }
      const herosG = distance - HEROS * 0.28
      const herosD = distance + HEROS * 0.28
      for (const o of obstacles) {
        const g = o.x - o.taille * 0.38
        const d = o.x + o.taille * (o.largeur - 1) + o.taille * 0.38
        const mou = o.e === 'gluant' || o.e === 'champignon'
        if (enJeu && mou && !o.touche && superbe <= 0 && vy < 0 && !auSol && herosD > g && herosG < d && hauteurAvant > o.taille * 0.45 && hauteurSaut < o.taille * 0.95) {
          // Il lui tombe dessus : boïng !
          o.depuis = 0
          vy = o.e === 'champignon' ? IMPULSION_CHAMPIGNON : IMPULSION
          hauteurSaut = Math.max(hauteurSaut, o.taille * 0.8)
          sautsEnLAir = 1
          clignoteDoux = 0.25
          demandeSaut.current = false
          jouerRebond()
          scene.rebondir(o, distance)
          if (o.e === 'gluant') {
            o.passe = true
            jouerCasse()
            if (superbe <= 0) {
              jauge = Math.min(JAUGE - 1, jauge + 3)
              bond = 1
            }
          }
          continue
        }
        if (enJeu && !o.passe && !o.touche && clignote <= 0 && clignoteDoux <= 0 && herosD > g && herosG < d && hauteurSaut < o.taille * 0.75) {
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
          perdreCoeur()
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
      scene.dessiner({
        dt, temps, distance, vitesse, vy, auSol, clignote, perdu, superbe, plane, obstacles, fruits, trampolines, rivieres, tresors,
        plateformes: parcours.plateformes,
        hauteur: hauteurSaut,
        sol: solSous(distance, hauteurSaut),
        pente: support?.pente ?? 0,
        enJeu: enRoute && perduA < 0,
      }, W, H)
      ctx.clearRect(0, 0, W, H)
      if (enRoute && perduA < 0) dessinerJauge(ctx, W, H, jauge / JAUGE, superbe, bond, temps)
      // Avant le départ : une main qui montre où toucher.
      if (!enRoute) {
        const s = 1 + Math.sin(temps * 5) * 0.1
        emoji(ctx, '👆', W / 2, H * 0.45, H * 0.16 * s)
      }
    }, () => scene.enPlace)
    return () => {
      arrete = true
      arreter()
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, profil.avatar])

  // Un palier de 50 mètres se fête dans le compteur, sans rien afficher sur le parcours (comme dans la course).
  useEffect(() => {
    if (palierFete === 0) return
    const fin = setTimeout(() => setPalierFete(0), 1600)
    return () => clearTimeout(fin)
  }, [palierFete])

  const sauter = (e: React.PointerEvent) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    demandeSaut.current = true
    poses.current.add(e.pointerId)
  }
  const lacher = (e: React.PointerEvent) => {
    poses.current.delete(e.pointerId)
  }

  // Clavier (sur l'ordinateur) : espace ou flèche du haut.
  useEffect(() => {
    const tenus = poses.current
    const touche = (e: KeyboardEvent) => {
      if (![' ', 'ArrowUp'].includes(e.key) || !canvasRef.current) return
      e.preventDefault()
      if (e.type === 'keyup') tenus.delete('clavier')
      else if (!e.repeat) {
        demandeSaut.current = true
        tenus.add('clavier')
      }
    }
    const oublier = () => tenus.clear()
    window.addEventListener('keydown', touche)
    window.addEventListener('keyup', touche)
    window.addEventListener('blur', oublier)
    return () => {
      window.removeEventListener('keydown', touche)
      window.removeEventListener('keyup', touche)
      window.removeEventListener('blur', oublier)
    }
  }, [])

  const quitter = useQuitter(profil, jeu, null, score, fini, onRetour)

  const recommencer = () => {
    // Un toucher de la partie d'avant ne fait pas démarrer celle-ci.
    demandeSaut.current = false
    poses.current.clear()
    setPalierFete(0)
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className="ecran jeux jx-plein jx-ciel" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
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
        />
      ) : (
        <div className="jx-scene" onPointerDown={sauter} onPointerUp={lacher} onPointerCancel={lacher}>
          <canvas ref={canvasRef} className="jx-canvas" />
        </div>
      )}
    </main>
  )
}
