import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { useQuitter } from './quitter'
import { demarrerBoucle, emoji } from './dessin'
import {
  arrivee, creerGrille, creerPiece, deplacer, enleverLignes, lignesPleines, poser, tient, tourner,
  type NomPiece, type Piece,
} from './grilleBlocs'
import { jouerBonk, jouerCarte, jouerClic, jouerEtoiles, jouerPaire } from './sons'

/*
 * Les blocs : des pièces tombent, on les range pour remplir des lignes entières, qui disparaissent.
 * Deux façons de jouer, au choix : les gros boutons, ou le doigt sur la grille (glisser = déplacer,
 * toucher = tourner, glisser vite vers le bas = lâcher). La partie commence au premier geste.
 * On a 3 cœurs : quand la pile touche le haut, on en perd un et la grille se vide.
 * Le record, ce sont les lignes. Le niveau règle la taille de la grille, les pièces et la vitesse.
 */

interface Reglage {
  colonnes: number
  lignes: number
  pieces: NomPiece[]
  /** Secondes pour descendre d'une case : au départ, et au plus rapide. */
  depart: number
  min: number
}

const REGLAGES: Record<Niveau, Reglage> = {
  1: { colonnes: 6, lignes: 10, pieces: ['un', 'deux', 'deux', 'trois', 'coin', 'carre'], depart: 1, min: 0.55 },
  2: { colonnes: 8, lignes: 14, pieces: ['deux', 'trois', 'coin', 'carre', 'barre', 't', 'l', 'j'], depart: 0.8, min: 0.3 },
  3: { colonnes: 10, lignes: 18, pieces: ['carre', 'barre', 't', 'l', 'j', 's', 'z'], depart: 0.6, min: 0.13 },
}

const COEURS = 3
const ACCELERATION = 0.97 // le temps par case est multiplié par ce nombre à chaque ligne
const DUREE_ECLAT = 0.4 // les lignes pleines brillent avant de disparaître (s)
const DUREE_VIDAGE = 0.9 // la grille se vide quand on perd un cœur (s)
const POSE_MIN = 0.4 // temps minimum pour ajuster une pièce déjà posée (s)
const DUREE_TRAINEE = 0.28 // la traînée d'une pièce lâchée, et la petite secousse de la grille (s)
const PAUSE_LACHER = 0.3 // après une nouvelle pièce, on ignore « lâcher » un instant (double toucher)

interface Actions {
  bouger: (dx: number) => void
  tourner: () => void
  lacher: () => void
}

function lignesEnMots(n: number): string {
  return n > 1 ? `Tu as fait ${n} lignes.` : n === 1 ? 'Tu as fait 1 ligne.' : 'Bien joué !'
}

/** Un bloc arrondi, avec un reflet en haut et une ombre en bas. */
function bloc(ctx: CanvasRenderingContext2D, x: number, y: number, c: number, couleur: string) {
  const b = Math.max(1, c * 0.05)
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.roundRect(x + b, y + b, c - 2 * b, c - 2 * b, c * 0.2)
  ctx.fill()
  ctx.fillStyle = '#0002'
  ctx.beginPath()
  ctx.roundRect(x + b, y + c * 0.76, c - 2 * b, c * 0.24 - b, [0, 0, c * 0.2, c * 0.2])
  ctx.fill()
  ctx.fillStyle = '#fff6'
  ctx.beginPath()
  ctx.roundRect(x + c * 0.2, y + c * 0.16, c * 0.6, c * 0.14, c * 0.07)
  ctx.fill()
}

const FLECHES = {
  gauche: 'M20 12H5M11 5l-7 7 7 7',
  droite: 'M4 12h15M13 5l7 7-7 7',
  lacher: 'M12 3v11M6 9l6 6 6-6M5 20h14',
  tourner: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5',
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

export function Blocs({ profil, jeu, niveau, onRetour }: Props) {
  const [partie, setPartie] = useState(0)
  const [score, setScore] = useState(0) // lignes
  const [coeurs, setCoeurs] = useState(COEURS)
  const [fini, setFini] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Les boutons, les gestes et le clavier passent par ici pour commander la partie en cours.
  const actions = useRef<Actions | null>(null)
  const tailleCase = useRef(40)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || fini) return
    const r = REGLAGES[niveau]
    let grille = creerGrille(r.colonnes, r.lignes)
    let sac: NomPiece[] = []
    // On pioche dans un sac mélangé : jamais très longtemps sans voir une pièce.
    const piocher = () => {
      if (sac.length === 0) sac = melanger(r.pieces)
      return creerPiece(sac.pop()!, r.colonnes)
    }
    let piece: Piece | null = piocher()
    let suivante = piocher()
    let enRoute = false
    let temps = 0
    let chute = 0 // temps passé sur la case actuelle (s)
    let age = 0 // âge de la pièce qui tombe (s)
    let lignes = 0
    let vies = COEURS
    let eclat: number[] = [] // lignes en train de disparaître
    let resteEclat = 0
    let resteVidage = 0
    let trainee: { de: number; pose: Piece; reste: number } | null = null

    const nouvellePiece = () => {
      piece = suivante
      suivante = piocher()
      chute = 0
      age = 0
      if (!tient(grille, piece)) perdreCoeur()
    }
    const perdreCoeur = () => {
      piece = null
      vies--
      setCoeurs(vies)
      jouerBonk()
      resteVidage = DUREE_VIDAGE
    }
    const seposer = (p: Piece) => {
      const dedans = poser(grille, p)
      piece = null
      eclat = lignesPleines(grille)
      if (eclat.length > 0) {
        resteEclat = DUREE_ECLAT
        lignes += eclat.length
        setScore(lignes)
        jouerPaire()
        if (eclat.length > 1) jouerEtoiles(eclat.length * 2, 0.08)
      } else if (!dedans) perdreCoeur()
      else {
        jouerClic()
        nouvellePiece()
      }
    }

    actions.current = {
      bouger: (dx) => {
        enRoute = true
        const q = piece && deplacer(grille, piece, dx, 0)
        if (q) piece = q
      },
      tourner: () => {
        enRoute = true
        const q = piece && tourner(grille, piece)
        if (!q) return
        piece = q
        jouerCarte()
      },
      lacher: () => {
        enRoute = true
        if (!piece || age <= PAUSE_LACHER) return
        const pose = arrivee(grille, piece)
        if (pose.y > piece.y) trainee = { de: piece.y, pose, reste: DUREE_TRAINEE }
        seposer(pose)
      },
    }

    const arreter = demarrerBoucle(canvas, (dt, ctx, W, H) => {
      temps += dt
      if (trainee && (trainee.reste -= dt) <= 0) trainee = null

      // --- La partie avance ---
      if (resteEclat > 0) {
        resteEclat -= dt
        if (resteEclat <= 0) {
          grille = enleverLignes(grille, eclat)
          eclat = []
          nouvellePiece()
        }
      } else if (resteVidage > 0) {
        resteVidage -= dt
        if (resteVidage <= 0) {
          if (vies <= 0) {
            setFini(true)
            return
          }
          grille = creerGrille(r.colonnes, r.lignes)
          nouvellePiece()
        }
      } else if (piece) {
        age += dt
        if (enRoute) {
          chute += dt
          const parCase = Math.max(r.min, r.depart * ACCELERATION ** lignes)
          const dessous = deplacer(grille, piece, 0, 1)
          if (dessous && chute >= parCase) {
            piece = dessous
            chute = 0
          } else if (!dessous && chute >= Math.max(parCase, POSE_MIN)) seposer(piece)
        }
      }

      // --- Dessin ---
      // La pièce suivante se met à côté de la grille s'il y a la place, sinon au-dessus.
      const cCote = Math.min(H / r.lignes, W / (r.colonnes + 7))
      const cHaut = Math.min((H - 4) / (r.lignes + 1.9), W / r.colonnes)
      const aCote = cCote >= cHaut
      const c = Math.floor(Math.max(cCote, cHaut))
      tailleCase.current = c
      const x0 = (W - c * r.colonnes) / 2
      const y0 = (aCote ? (H - c * r.lignes) / 2 : (H - c * (r.lignes + 1.9)) / 2 + c * 1.9)
        + (trainee ? Math.sin((trainee.reste / DUREE_TRAINEE) * Math.PI) * c * 0.12 : 0)
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#fffdf8'
      ctx.strokeStyle = jeu.couleur
      ctx.lineWidth = Math.max(4, c * 0.12)
      ctx.beginPath()
      ctx.roundRect(x0 - 2, y0 - 2, c * r.colonnes + 4, c * r.lignes + 4, c * 0.25)
      ctx.stroke()
      ctx.fill()
      // Une colonne sur deux un peu plus foncée : on voit mieux où la pièce va tomber.
      ctx.fillStyle = '#2d2a3e0d'
      for (let x = 1; x < r.colonnes; x += 2) ctx.fillRect(x0 + x * c, y0, c, c * r.lignes)

      const vidage = resteVidage > 0 ? 1 - resteVidage / DUREE_VIDAGE : 0
      grille.forEach((ligne, y) =>
        ligne.forEach((couleur, x) => {
          if (!couleur) return
          // Perdu un cœur : les blocs glissent tous vers le bas en s'effaçant.
          ctx.globalAlpha = 1 - vidage
          bloc(ctx, x0 + x * c, y0 + y * c + vidage * vidage * c * 3, c, couleur)
          ctx.globalAlpha = 1
        }),
      )
      if (trainee) {
        // Une pièce vient d'être lâchée : une traînée de sa couleur montre d'où elle tombe.
        const { de, pose, reste } = trainee
        ctx.fillStyle = pose.couleur
        ctx.globalAlpha = 0.45 * (reste / DUREE_TRAINEE)
        for (const cx of new Set(pose.cases.map(([x]) => x))) {
          const haut = Math.min(...pose.cases.filter(([x]) => x === cx).map(([, y]) => y))
          const y = Math.max(0, de + haut)
          ctx.fillRect(x0 + (pose.x + cx) * c + c * 0.12, y0 + y * c, c * 0.76, Math.max(0, pose.y + haut - y) * c)
        }
        ctx.globalAlpha = 1
      }
      if (eclat.length > 0) {
        const k = 1 - resteEclat / DUREE_ECLAT
        for (const y of eclat) {
          ctx.fillStyle = '#fff'
          ctx.globalAlpha = 0.35 + 0.65 * k
          ctx.fillRect(x0, y0 + y * c, c * r.colonnes, c)
          ctx.globalAlpha = 1
          for (let x = 0; x < r.colonnes; x += 2) {
            emoji(ctx, '✨', x0 + (x + 1) * c, y0 + (y + 0.5) * c - k * c * 0.6, c * (0.6 + 0.6 * k))
          }
        }
      }
      if (piece) {
        // L'ombre montre où la pièce va se poser.
        const bas = arrivee(grille, piece)
        ctx.strokeStyle = piece.couleur
        ctx.fillStyle = piece.couleur
        ctx.lineWidth = Math.max(2, c * 0.07)
        for (const [cx, cy] of bas.cases) {
          if (bas.y + cy < 0) continue
          ctx.beginPath()
          ctx.roundRect(x0 + (bas.x + cx) * c + c * 0.1, y0 + (bas.y + cy) * c + c * 0.1, c * 0.8, c * 0.8, c * 0.16)
          ctx.globalAlpha = 0.18
          ctx.fill()
          ctx.globalAlpha = 0.7
          ctx.stroke()
        }
        ctx.globalAlpha = 1
        for (const [cx, cy] of piece.cases) {
          if (piece.y + cy >= 0) bloc(ctx, x0 + (piece.x + cx) * c, y0 + (piece.y + cy) * c, c, piece.couleur)
        }
      }
      // La pièce suivante, en petit.
      const p = aCote ? c * 0.75 : c * 0.6
      const xs = suivante.cases.map(([x]) => x)
      const ys = suivante.cases.map(([, y]) => y)
      const largeur = (Math.max(...xs) - Math.min(...xs) + 1) * p
      const hauteur = (Math.max(...ys) - Math.min(...ys) + 1) * p
      const xc = aCote ? x0 + c * (r.colonnes + 2) : W / 2
      const yc = aCote ? y0 + c * 1.6 : y0 - c * 0.98
      ctx.fillStyle = '#fffc'
      ctx.beginPath()
      if (aCote) ctx.roundRect(xc - c * 1.6, yc - c * 1.5, c * 3.2, c * 3, c * 0.5)
      else ctx.roundRect(xc - c * 1.7, yc - c * 0.8, c * 3.4, c * 1.6, c * 0.4)
      ctx.fill()
      for (const [cx, cy] of suivante.cases) {
        bloc(ctx, xc - largeur / 2 + (cx - Math.min(...xs)) * p, yc - hauteur / 2 + (cy - Math.min(...ys)) * p, p, suivante.couleur)
      }
      // Avant le départ : une main qui glisse sous la pièce, pour montrer le geste.
      if (!enRoute) emoji(ctx, '👆', W / 2 + Math.sin(temps * 2.5) * c * 1.6, y0 + c * r.lignes * 0.42, Math.max(54, c * 1.6))
    })
    return () => {
      actions.current = null
      arreter()
    }
    // Une nouvelle boucle à chaque partie.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [partie, fini, niveau])

  // Clavier (sur l'ordinateur) : les flèches, et espace pour lâcher.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const a = actions.current
      if (!a) return
      if (e.key === 'ArrowLeft') a.bouger(-1)
      else if (e.key === 'ArrowRight') a.bouger(1)
      else if (e.key === 'ArrowUp' && !e.repeat) a.tourner()
      else if ((e.key === 'ArrowDown' || e.key === ' ') && !e.repeat) a.lacher()
      else if (!['ArrowUp', 'ArrowDown', ' '].includes(e.key)) return
      e.preventDefault()
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [])

  // --- Le doigt sur la grille ---
  const geste = useRef<{ id: number; x: number; y: number; t: number; bouge: boolean; lache: boolean } | null>(null)
  const debutGeste = (e: React.PointerEvent) => {
    e.preventDefault()
    // Le premier doigt commande ; s'il a été levé sans que l'app le sache, le suivant prend sa place.
    if (geste.current && !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    geste.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, bouge: false, lache: false }
  }
  const suiteGeste = (e: React.PointerEvent) => {
    const g = geste.current
    if (!g || g.id !== e.pointerId || g.lache) return
    const pas = Math.max(22, tailleCase.current)
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.bouge && dy > 60 && dy > Math.abs(dx) * 1.5 && e.timeStamp - g.t < 600) {
      g.lache = true
      actions.current?.lacher()
      return
    }
    const cases = Math.trunc(dx / (g.bouge ? pas : pas * 0.6))
    if (cases === 0) return
    for (let i = 0; i < Math.abs(cases); i++) actions.current?.bouger(Math.sign(cases))
    g.x = e.clientX
    g.bouge = true
  }
  const finGeste = (e: React.PointerEvent) => {
    const g = geste.current
    if (!g || g.id !== e.pointerId) return
    geste.current = null
    const immobile = Math.hypot(e.clientX - g.x, e.clientY - g.y) < 24
    if (e.type === 'pointerup' && !g.bouge && !g.lache && immobile) actions.current?.tourner()
  }

  // --- Les gros boutons : gauche et droite se répètent tant qu'on appuie ---
  const repetition = useRef<ReturnType<typeof setTimeout>>(undefined)
  const relacher = () => clearTimeout(repetition.current)
  useEffect(() => relacher, [])
  const appuyer = (nom: keyof typeof FLECHES) => {
    relacher()
    const a = actions.current
    if (nom === 'tourner') a?.tourner()
    else if (nom === 'lacher') a?.lacher()
    else {
      const dx = nom === 'gauche' ? -1 : 1
      const encore = () => {
        actions.current?.bouger(dx)
        repetition.current = setTimeout(encore, 110)
      }
      a?.bouger(dx)
      repetition.current = setTimeout(encore, 320)
    }
  }
  const bouton = (nom: keyof typeof FLECHES, dit: string) => (
    <button
      className={'jx-bloc-bouton ' + nom}
      aria-label={dit}
      onPointerDown={() => appuyer(nom)}
      onPointerUp={relacher}
      onPointerLeave={relacher}
      onPointerCancel={relacher}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg viewBox="0 0 24 24" aria-hidden><path d={FLECHES[nom]} /></svg>
    </button>
  )

  // La fin de la partie enlève les boutons sous le doigt : ils ne préviennent pas qu'on les a lâchés.
  useEffect(() => {
    if (!fini) return
    clearTimeout(repetition.current)
    geste.current = null
  }, [fini])

  const quitter = useQuitter(profil, jeu, niveau, score, fini, onRetour)

  const recommencer = () => {
    setScore(0)
    setCoeurs(COEURS)
    setFini(false)
    setPartie((p) => p + 1)
  }

  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={quitter}>
        <span aria-label={coeurs + ' cœurs'}>{'❤️'.repeat(Math.max(0, coeurs)) + '🤍'.repeat(COEURS - Math.max(0, coeurs))}</span> ✨ {score}
      </BarreJeu>
      {fini ? (
        <FinPartie
          profil={profil}
          jeu={jeu}
          niveau={niveau}
          score={score}
          message={lignesEnMots(score)}
          onEncore={recommencer}
          onRetour={onRetour}
        />
      ) : (
        <div className="jx-blocs">
          <div
            className="jx-scene"
            onPointerDown={debutGeste}
            onPointerMove={suiteGeste}
            onPointerUp={finGeste}
            onPointerCancel={finGeste}
          >
            <canvas ref={canvasRef} className="jx-canvas" />
          </div>
          {bouton('gauche', 'Gauche')}
          {bouton('tourner', 'Tourner')}
          {bouton('lacher', 'Lâcher')}
          {bouton('droite', 'Droite')}
        </div>
      )}
    </main>
  )
}
