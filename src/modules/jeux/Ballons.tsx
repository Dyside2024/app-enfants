import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler, taire } from '../../ui/parler'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { demarrerBoucle, emoji } from './dessin'
import { NB_QUESTIONS, creerPartie, type Question } from './questionsBallons'
import { COULEURS_BALLON, DEMI_HAUTEUR, SceneBallons, type BallonVu, type FormeBallon } from './scene3d/ballons'
import { jouerDegonfle, jouerEtoiles, jouerFlamme, jouerJuste, jouerPop, jouerSerie, jouerSuper } from './sons'

/*
 * Les ballons à compter : l'enfant voyage en montgolfière, de la prairie jusqu'à la lune. À chaque question, il éclate
 * le ballon qui porte la bonne réponse et la montgolfière monte. Un mauvais ballon n'éclate pas : il se dégonfle et
 * s'en va, il reste donc moins de choix. Deux fois par partie, il faut éclater toute une suite de nombres dans l'ordre.
 * Au milieu et à la fin : une pluie de ballons à éclater en glissant le doigt, juste pour le plaisir (rien n'est compté).
 * Ce fichier contient les règles ; les questions sont dans questionsBallons.ts et tout ce qu'on voit est en 3D
 * (scene3d/ballons.ts). Les places sont en unités de la scène : l'écran fait 20 unités de haut.
 */

const CONSIGNES: Record<Niveau, string> = {
  1: 'Regarde le chiffre en haut, et éclate le ballon qui a le même nombre de points.',
  2: 'Compte les fruits en haut, et éclate le ballon avec le bon nombre.',
  3: 'Calcule, et éclate le ballon avec le bon résultat.',
}

/** Après ces questions-là (comptées à partir de 1), une pluie de ballons, et sa durée en secondes. */
const PLUIES: Record<number, number> = { 5: 7, [NB_QUESTIONS]: 10 }
/** Altitude gagnée pendant une pluie de ballons (une question = 1). */
const MONTEE_PLUIE = 1.5
const MAX_PLUIE = 26
/** Les ballons échangent leurs places à partir de cette question, toutes les tant de secondes. */
const ECHANGES: Record<Niveau, { des: number; toutes: number }> = { 1: { des: 7, toutes: 5 }, 2: { des: 5, toutes: 4 }, 3: { des: 3, toutes: 3.2 } }
const DUREE_GONFLE = 0.07 // un ballon touché gonfle un instant avant d'éclater

const hasard = (min: number, max: number) => min + Math.random() * (max - min)

interface Zone {
  gauche: number
  droite: number
  haut: number
  bas: number
}

/** Où mettre la montgolfière et les ballons, selon la forme de l'écran. `plafond` : le bas de la pancarte. */
function disposer(demiL: number, plafond: number): { heros: { x: number; y: number; t: number }; zone: Zone } {
  if (demiL > DEMI_HAUTEUR * 1.05) {
    const t = Math.min(1.3, (demiL * 2 * 0.29) / 6.2)
    const large = 3.4 * t
    return { heros: { x: -demiL + large + 0.8, y: -9, t }, zone: { gauche: -demiL + large * 2 + 1, droite: demiL - 0.4, haut: plafond, bas: -9 } }
  }
  const t = 0.62
  return { heros: { x: 0, y: -9.3, t }, zone: { gauche: -demiL + 0.2, droite: demiL - 0.2, haut: plafond, bas: -9.3 + 10.4 * t } }
}

/** La place de chacun des `n` ballons : la disposition qui permet les plus gros ballons, un peu en zigzag. */
function placer(n: number, z: Zone): { r: number; places: [number, number][] } {
  const [l, h] = [z.droite - z.gauche, z.haut - z.bas]
  let mieux = { r: 0, colonnes: 1 }
  for (let colonnes = 1; colonnes <= n; colonnes++) {
    const r = Math.min((l / colonnes) * 0.42, (h / Math.ceil(n / colonnes)) * 0.36, 2.7)
    if (r > mieux.r + 0.05) mieux = { r, colonnes }
  }
  const { r, colonnes } = mieux
  const lignes = Math.ceil(n / colonnes)
  const places = Array.from({ length: n }, (_, i): [number, number] => {
    const ligne = Math.floor(i / colonnes)
    const dans = ligne === lignes - 1 ? n - ligne * colonnes : colonnes
    const jeu = Math.max(0, h / lignes - r * 2.7) * 0.32
    return [
      z.gauche + (l * ((i % colonnes) + 0.5)) / dans,
      z.haut - (h * (ligne + 0.5)) / lignes + (i % 2 ? -jeu : jeu),
    ]
  })
  return { r, places }
}

interface Ballon extends BallonVu {
  /** Sa place parmi les places de la question (-1 : il monte librement, pendant une pluie). */
  place: number
  vitesse: number
  /** Il passe devant ou derrière pendant un échange (secondes restantes). */
  echange: number
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

export function Ballons({ profil, jeu, niveau, onRetour }: Props) {
  const [questions, setQuestions] = useState(() => creerPartie(niveau))
  const [index, setIndex] = useState(0)
  const [reussis, setReussis] = useState(0)
  /** Combien de ballons de la question sont déjà éclatés (toute la suite, ou le seul bon ballon). */
  const [faits, setFaits] = useState(0)
  const [pluie, setPluie] = useState(false)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pancarte = useRef<HTMLDivElement>(null)
  /** Ce que les doigts ont fait depuis la dernière image, en pixels. */
  const touchers = useRef<{ x: number; y: number; glisse: boolean }[]>([])

  // La consigne n'est dite qu'une fois, au début de la partie.
  // Le bouton 🔊 permet de réentendre la question en cours.
  useEffect(() => {
    parler(CONSIGNES[niveau])
  }, [questions, niveau])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const scene = new SceneBallons(profil.avatar, profil.couleur)
    canvas.before(scene.toile)

    let ballons: Ballon[] = []
    let numero = 0
    let temps = 0
    let id = 0
    let suivants = 0 // combien de ballons de la réponse sont déjà éclatés
    let erreur = false
    let serie = 0 // bonnes réponses d'affilée, du premier coup
    let joie = 0
    let altitude = 0
    let but = 0
    let attente = 0.3 // avant l'arrivée des prochains ballons
    let phase: 'arrive' | 'jeu' | 'gagne' | 'pluie' | 'fin' = 'arrive'
    let resteEchange = 4
    let restePluie = 0
    let dureePluie = 1
    let prochaineGoutte = 0
    let eclatesPluie = 0
    let depuisPop = 9
    let feux = 0
    let plafond = 4.5

    const nouveau = (o: Partial<Ballon>): Ballon => ({
      id: id++, forme: 'ballon', couleur: COULEURS_BALLON[0], n: null, points: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, r: 2,
      phase: Math.random() * 6, etat: 'vole', depuis: 0, non: 0, tour: 0, place: -1, vitesse: 0, echange: 0, ...o,
    })

    const lancerQuestion = (zone: Zone) => {
      const q = questions[numero]
      const { r, places } = placer(q.ballons.length, zone)
      const couleurs = melanger(COULEURS_BALLON)
      ballons = [
        // Ceux de la pluie finissent de monter tout seuls.
        ...ballons.filter((b) => b.etat !== 'vole' || b.place < 0),
        ...q.ballons.map((n, i) => nouveau({ n, points: q.points, couleur: couleurs[i % couleurs.length], r, place: i, x: places[i][0] + hasard(-1, 1), y: -DEMI_HAUTEUR - 4 - i * 1.6 })),
      ]
      suivants = 0
      erreur = false
      resteEchange = ECHANGES[niveau].toutes
      phase = 'jeu'
    }

    const lancerPluie = () => {
      phase = 'pluie'
      restePluie = dureePluie = PLUIES[numero]
      prochaineGoutte = 0
      eclatesPluie = 0
      but += MONTEE_PLUIE
      setPluie(true)
      jouerSuper()
    }

    /** La question est réussie : on monte, et la suite arrive. */
    const gagner = () => {
      phase = 'gagne'
      attente = 1.5
      if (erreur) serie = 0
      else {
        serie++
        setReussis((r) => r + 1)
      }
      joie = serie >= 3 ? 1.9 : 1.3
      but++
      jouerFlamme()
      if (serie >= 3) jouerEtoiles(5, 0.08)
      else jouerJuste()
      // Les autres ballons restent en bas pendant qu'on s'élève.
      for (const b of ballons) if (b.etat === 'vole' && b.place >= 0) b.etat = 'part'
    }

    const toucherBallon = (b: Ballon) => {
      if (phase === 'pluie') {
        b.etat = 'gonfle'
        b.depuis = 0
        return
      }
      const q = questions[numero]
      if (suivants >= q.reponses.length) return // le bon ballon gonfle déjà : la question est réussie
      if (b.n === q.reponses[suivants]) {
        b.etat = 'gonfle'
        b.depuis = 0
        suivants++
        setFaits(suivants)
        taire()
        return
      }
      if (b.non > 0) return
      erreur = true
      scene.nier()
      jouerDegonfle()
      parler(q.points ? `Celui-là a ${b.n} point${b.n! > 1 ? 's' : ''}.` : `Celui-là, c'est ${b.n}.`)
      if (q.sorte === 'suite') b.non = 0.8 // on en aura besoin plus tard : il fait seulement « non »
      else {
        b.etat = 'degonfle'
        b.depuis = 0
      }
    }

    /** Le ballon éclate pour de bon. */
    const eclater = (b: Ballon) => {
      const q = questions[numero]
      jouerPop()
      if (b.place < 0) {
        eclatesPluie = depuisPop < 0.7 ? eclatesPluie + 1 : 0
        depuisPop = 0
        jouerSerie(eclatesPluie)
        scene.eclater(b, b.forme === 'etoile')
        // Une étoile emporte ses voisins, l'un après l'autre.
        if (b.forme === 'etoile') {
          for (const v of ballons) {
            const loin = Math.hypot(v.x - b.x, v.y - b.y)
            if (v.etat === 'vole' && v.place < 0 && loin < 6.5) {
              v.etat = 'gonfle'
              v.depuis = -loin * 0.05
            }
          }
        }
        return
      }
      const dernier = phase === 'jeu' && suivants >= q.reponses.length
      scene.eclater(b, dernier)
      if (dernier) gagner()
      else {
        jouerSerie(suivants - 1)
        joie = Math.max(joie, 0.5)
      }
      // Le souffle bouscule les voisins.
      for (const v of ballons) {
        const [dx, dy] = [v.x - b.x, v.y - b.y]
        const loin = Math.hypot(dx, dy) || 1
        if (v !== b && loin < 12) {
          v.vx += (dx / loin) * (60 / (loin + 2))
          v.vy += (dy / loin) * (60 / (loin + 2))
        }
      }
    }

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      depuisPop += dt
      joie = Math.max(0, joie - dt)
      const demiL = (DEMI_HAUTEUR * W) / H
      // Les ballons restent sous la pancarte, quelle que soit sa taille.
      if (pancarte.current) {
        const bas = pancarte.current.offsetTop + pancarte.current.offsetHeight + 14
        plafond = DEMI_HAUTEUR - (bas / H) * 2 * DEMI_HAUTEUR
      }
      const { heros, zone } = disposer(demiL, plafond)

      // --- Où en est-on ? ---
      attente -= dt
      if (phase === 'arrive' && attente <= 0) lancerQuestion(zone)
      if (phase === 'gagne' && attente <= 0) {
        numero++
        if (PLUIES[numero]) lancerPluie()
        else {
          setFaits(0)
          setIndex(numero)
          phase = 'arrive'
          attente = 0
        }
      }
      if (phase === 'pluie') {
        restePluie -= dt
        prochaineGoutte -= dt
        if (prochaineGoutte <= 0 && restePluie > 0.8 && ballons.length < MAX_PLUIE) {
          prochaineGoutte = hasard(0.1, 0.24)
          const r = hasard(1, 1.75) * Math.min(1, 0.6 + demiL / 25)
          const forme: FormeBallon = Math.random() < 0.13 ? 'etoile' : Math.random() < 0.3 ? 'coeur' : 'ballon'
          const couleur = forme === 'etoile' ? '#ffb400' : COULEURS_BALLON[Math.floor(Math.random() * COULEURS_BALLON.length)]
          ballons.push(nouveau({ forme, couleur, r, x: hasard(-demiL + r, demiL - r), y: -DEMI_HAUTEUR - 2.5, z: hasard(-2, 2.5), vitesse: hasard(5.5, 9) }))
        }
        if (restePluie <= 0) {
          if (numero >= NB_QUESTIONS) {
            phase = 'fin'
            attente = 2.2
            joie = 2.2
            jouerEtoiles(6, 0.1)
          } else {
            setPluie(false)
            setFaits(0)
            setIndex(numero)
            phase = 'arrive'
            attente = 0.4
          }
          for (const b of ballons) b.vitesse *= 2.2 // les derniers filent vers le haut
        }
      }
      if (phase === 'fin') {
        feux -= dt
        if (feux <= 0 && attente > 0.5) {
          feux = 0.32
          scene.feuArtifice(hasard(-demiL * 0.8, demiL * 0.8), hasard(-1, 7))
          jouerPop()
        }
        if (attente <= 0) {
          attente = Infinity // une seule fois
          setFini(true)
        }
      }

      // --- Les doigts ---
      for (const t of touchers.current) {
        if (t.glisse && phase !== 'pluie') continue // glisser ne sert que pendant la pluie de ballons
        const [x, y] = [(t.x / W) * 2 * demiL - demiL, DEMI_HAUTEUR - (t.y / H) * 2 * DEMI_HAUTEUR]
        if (phase === 'pluie') scene.briller(x, y)
        if (phase !== 'pluie' && phase !== 'jeu') continue
        const marge = (26 / H) * 2 * DEMI_HAUTEUR // un doigt d'enfant vise un peu à côté
        let vise: Ballon | null = null
        let mieux = 1
        for (const b of ballons) {
          if (b.etat !== 'vole' || b.place < 0 !== (phase === 'pluie')) continue
          const loin = Math.hypot(x - b.x, (y - b.y) / 1.12) / (b.r + marge * (t.glisse ? 0.4 : 1))
          if (loin < mieux) [mieux, vise] = [loin, b]
        }
        if (vise) toucherBallon(vise)
      }
      touchers.current.length = 0

      // --- Les ballons ---
      const q = questions[numero]
      const places = q ? placer(q.ballons.length, zone) : null
      const { des, toutes } = ECHANGES[niveau]
      if (phase === 'jeu' && numero >= des) {
        resteEchange -= dt
        const libres = ballons.filter((b) => b.etat === 'vole' && b.place >= 0)
        if (resteEchange <= 0 && libres.length > 1) {
          resteEchange = toutes
          const [a, b] = melanger(libres)
          ;[a.place, b.place] = [b.place, a.place]
          a.echange = 1.1
          b.echange = -1.1
        }
      }
      for (const b of ballons) {
        b.depuis += dt
        b.non = Math.max(0, b.non - dt)
        b.echange -= Math.sign(b.echange) * Math.min(dt, Math.abs(b.echange))
        if (b.etat === 'gonfle') {
          if (b.depuis >= DUREE_GONFLE) eclater(b)
          continue
        }
        if (b.etat === 'degonfle') {
          // Il file en zigzag dans tous les sens.
          b.tour += dt * (9 + Math.sin(b.depuis * 13 + b.phase) * 16)
          b.vx = -Math.sin(b.tour) * 19
          b.vy = Math.cos(b.tour) * 19 + 5
          b.z = 3
          if (Math.random() < dt * 60) scene.souffler(b)
        } else if (b.etat === 'part') b.vy -= 34 * dt
        else if (b.place >= 0 && places) {
          // Un ressort ramène chaque ballon à sa place, qui flotte doucement ; de plus en plus vite au fil des questions.
          const vivacite = 0.7 + (numero / NB_QUESTIONS) * (0.5 + niveau * 0.35)
          const [px, py] = places.places[b.place]
          const cx = px + Math.sin(temps * 0.7 * vivacite + b.phase) * b.r * 0.22
          const cy = py + Math.sin(temps * 1.15 * vivacite + b.phase * 2) * b.r * 0.2
          const raide = b.echange !== 0 ? 9 : 17
          b.r += (places.r - b.r) * Math.min(1, dt * 6)
          b.vx += ((cx - b.x) * raide - b.vx * 5) * dt
          b.vy += ((cy - b.y) * raide - b.vy * 5) * dt
          b.z = Math.sin((Math.abs(b.echange) / 1.1) * Math.PI) * 2.8 * Math.sign(b.echange)
        } else {
          b.vy += (b.vitesse - b.vy) * Math.min(1, dt * 3)
          b.vx += (Math.sin(temps * 1.7 + b.phase) * 1.6 - b.vx) * Math.min(1, dt * 3)
        }
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
      ballons = ballons.filter((b) => !(b.etat === 'gonfle' && b.depuis >= DUREE_GONFLE) && !(b.etat === 'degonfle' && b.depuis > 1.1) && b.y > -DEMI_HAUTEUR - 14 && b.y < DEMI_HAUTEUR + 5)

      // --- La montgolfière monte ---
      const vise = phase === 'pluie' ? but - MONTEE_PLUIE * Math.max(0, restePluie / dureePluie) : but
      const avant = altitude
      altitude += (vise - altitude) * (1 - Math.exp(-dt * 2.4))
      const montee = dt > 0 ? (altitude - avant) / dt : 0

      // --- Dessin ---
      scene.dessiner({ dt, temps, altitude, montee, ballons, joie, serie, heros }, W, H)
      ctx.clearRect(0, 0, W, H)
      if (phase === 'pluie' && restePluie > 0) {
        // Une main montre qu'on peut glisser le doigt.
        if (dureePluie - restePluie < 2.2 && eclatesPluie === 0) emoji(ctx, '👆', W / 2 + Math.sin(temps * 4.5) * Math.min(W * 0.3, 220), H * 0.5, Math.min(W, H) * 0.17)
        // Le temps qui reste.
        const l = Math.min(W * 0.55, 340)
        ctx.fillStyle = '#ffffffe6'
        ctx.beginPath()
        ctx.roundRect(W / 2 - l / 2 - 5, H * 0.955 - 13, l + 10, 26, 13)
        ctx.fill()
        ctx.fillStyle = jeu.couleur
        ctx.beginPath()
        ctx.roundRect(W / 2 - l / 2, H * 0.955 - 8, Math.max(16, (l * restePluie) / dureePluie), 16, 8)
        ctx.fill()
      }
    }, () => scene.enPlace)
    return () => {
      arreter()
      scene.liberer()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, fini])

  const toucher = (e: React.PointerEvent<HTMLDivElement>) => {
    const glisse = e.type === 'pointermove'
    if (glisse && e.pointerType === 'mouse' && e.buttons === 0) return
    const c = e.currentTarget.getBoundingClientRect()
    // Un doigt rapide saute des pixels : on garde tous les points intermédiaires connus du navigateur.
    const points = glisse ? (e.nativeEvent.getCoalescedEvents?.() ?? []) : []
    for (const p of points.length > 0 ? points : [e.nativeEvent]) touchers.current.push({ x: p.clientX - c.left, y: p.clientY - c.top, glisse })
  }

  const recommencer = () => {
    touchers.current = []
    setQuestions(creerPartie(niveau))
    setIndex(0)
    setReussis(0)
    setFaits(0)
    setPluie(false)
    setFini(false)
  }

  return (
    <main className={'ecran jeux jx-ciel' + (fini ? '' : ' jx-plein')} style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>🎈 {Math.min(index + 1, NB_QUESTIONS)} / {NB_QUESTIONS}</BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={reussis}
          message={`Tu as trouvé ${reussis} ballon${reussis > 1 ? 's' : ''} du premier coup.`}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <>
          {!pluie && <Pancarte key={index} q={questions[index]} faits={faits} place={pancarte} />}
          <div className="jx-scene" onPointerDown={toucher} onPointerMove={toucher}>
            <canvas ref={canvasRef} className="jx-canvas" />
          </div>
        </>
      )}
    </main>
  )
}

/** La question, en haut de l'écran. Une fois trouvée, elle devient verte et montre la réponse. */
function Pancarte({ q, faits, place }: { q: Question; faits: number; place: React.Ref<HTMLDivElement> }) {
  const [comptes, setComptes] = useState<number[]>([])
  const trouve = faits >= q.reponses.length

  const compter = (i: number) => {
    // Tout est compté : le toucher suivant recommence.
    const suite = comptes.length >= q.reponses[0] ? [] : comptes
    if (suite.includes(i)) return
    setComptes([...suite, i])
    jouerSerie(suite.length)
  }

  return (
    <div ref={place} className={'jx-question' + (trouve ? ' trouve' : '')}>
      {q.sorte === 'suite' ? (
        <span className="jx-suite">
          {q.reponses.map((n, i) => (
            <span key={n} className={i < faits ? 'fait' : i === faits ? 'suivant' : ''}>{n}</span>
          ))}
        </span>
      ) : (
        <>
          {q.sorte === 'fruits' ? (
            <span className="jx-fruits">
              {Array.from({ length: q.reponses[0] }, (_, i) => (
                <button key={i} data-muet className={'jx-fruit' + (comptes.includes(i) ? ' compte' : '')} onPointerDown={() => compter(i)} aria-label="fruit">{q.montre}</button>
              ))}
            </span>
          ) : (
            <span className={'jx-' + q.sorte}>{q.montre}</span>
          )}
          {trouve && q.sorte !== 'nombre' ? (
            <span className="jx-egal">= {q.reponses[0]}</span>
          ) : (
            <button className="jx-reecouter" onClick={() => parler(q.dit)} aria-label={q.dit}>🔊</button>
          )}
        </>
      )}
    </div>
  )
}
