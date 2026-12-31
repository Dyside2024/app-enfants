import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { HISTOIRES } from '../histoires/histoires'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { jouerClic, jouerEchange, jouerTic } from './sons'

const COTES: Record<Niveau, number> = { 1: 2, 2: 3, 3: 4 }

/** En dessous (px), le doigt n'a pas glissé : c'est un toucher. */
const BOUGE = 10

/** Les images du puzzle : la couverture de chaque histoire. */
const IMAGES = HISTOIRES.map((h) => ({ id: h.id, titre: h.titre, url: h.images[h.couverture] })).filter((i) => i.url)

function melangerPieces(nb: number): number[] {
  let ordre = Array.from({ length: nb }, (_, i) => i)
  // Au moins la moitié des morceaux mal placés au départ.
  while (ordre.filter((p, i) => p === i).length > nb / 2) ordre = melanger(ordre)
  return ordre
}

interface Props {
  profil: Profil
  jeu: Jeu
  niveau: Niveau
  onRetour: () => void
}

/** Choix d'une image, puis le puzzle. */
export function Puzzle({ profil, jeu, niveau, onRetour }: Props) {
  const [image, setImage] = useState<(typeof IMAGES)[number] | null>(null)

  useEffect(() => {
    if (!image) parler('Choisis une image.')
  }, [image])

  if (image) {
    return <PartiePuzzle key={image.id} profil={profil} jeu={jeu} niveau={niveau} image={image} onRetour={() => setImage(null)} onQuitter={onRetour} />
  }
  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour} />
      <div className="jx-images">
        {IMAGES.map((i) => (
          <button
            key={i.id}
            className="jx-image"
            onClick={() => {
              parler(i.titre)
              setImage(i)
            }}
            aria-label={i.titre}
          >
            <img src={i.url} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </main>
  )
}

interface PartieProps extends Props {
  image: (typeof IMAGES)[number]
  onQuitter: () => void
}

function PartiePuzzle({ profil, jeu, niveau, image, onRetour, onQuitter }: PartieProps) {
  const cote = COTES[niveau]
  const nb = cote * cote
  const [ordre, setOrdre] = useState(() => melangerPieces(nb))
  const [choisie, setChoisie] = useState<number | null>(null)
  const [partie, setPartie] = useState(0)
  const [secondes, setSecondes] = useState(0)
  /** Le temps de jeu (ms) : il s'arrête quand l'app est en arrière-plan. */
  const passe = useRef(0)
  /** Le morceau tenu par le doigt, et le chemin fait depuis qu'on l'a pris. */
  const [tenu, setTenu] = useState<{ pos: number; id: number; x: number; y: number; dx: number; dy: number } | null>(null)

  const fini = ordre.every((p, i) => p === i)

  useEffect(() => {
    if (fini) return
    let avant = Date.now()
    const t = setInterval(() => {
      const maintenant = Date.now()
      if (document.visibilityState === 'visible') passe.current += Math.min(1500, maintenant - avant)
      avant = maintenant
      setSecondes(Math.floor(passe.current / 1000))
    }, 500)
    return () => clearInterval(t)
  }, [partie, fini])

  useEffect(() => {
    parler('Remets les morceaux à leur place. Touche deux morceaux pour les échanger.')
  }, [])

  const echanger = (a: number, b: number) => {
    if (a === b || ordre[a] === a || ordre[b] === b) return
    const suivant = [...ordre]
    ;[suivant[a], suivant[b]] = [suivant[b], suivant[a]]
    setOrdre(suivant)
    setChoisie(null)
    const bienPlace = suivant[a] === a || suivant[b] === b
    if (bienPlace) jouerClic()
    else jouerEchange()
    if (bienPlace && !suivant.every((p, i) => p === i)) parler('Oui !')
  }

  const position = (e: React.PointerEvent): number | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-pos]')
    return el ? Number(el.getAttribute('data-pos')) : null
  }

  const appui = (pos: number) => (e: React.PointerEvent) => {
    if (ordre[pos] === pos || tenu) return
    // Le puzzle suit le doigt, même s'il sort du cadre.
    e.currentTarget.parentElement?.setPointerCapture(e.pointerId)
    setTenu({ pos, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
  }
  const deplace = (e: React.PointerEvent) => {
    if (tenu?.id === e.pointerId) setTenu({ ...tenu, dx: e.clientX - tenu.x, dy: e.clientY - tenu.y })
  }

  const relache = (e: React.PointerEvent) => {
    if (tenu?.id !== e.pointerId) return
    const de = tenu.pos
    setTenu(null)
    if (e.type !== 'pointerup') return
    // Sans bouger, c'est un simple toucher. (Le morceau tenu laisse voir ce qu'il y a dessous.)
    const touche = Math.hypot(e.clientX - tenu.x, e.clientY - tenu.y) < BOUGE
    const vers = touche ? de : position(e)
    if (vers === null) return
    if (vers !== de) {
      echanger(de, vers)
    } else if (choisie === null || choisie === de) {
      setChoisie(choisie === de ? null : de)
      jouerTic()
    } else {
      echanger(choisie, de)
    }
  }

  const recommencer = () => {
    setOrdre(melangerPieces(nb))
    setChoisie(null)
    setTenu(null)
    passe.current = 0
    setPartie(partie + 1)
    setSecondes(0)
  }

  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>⏱️ {secondes} s</BarreJeu>
      {fini ? (
        <>
          <img className="jx-puzzle-fini" src={image.url} alt="" draggable={false} />
          <FinPartie
            key={partie}
            profil={profil}
            jeu={jeu}
            niveau={niveau}
            score={Math.max(1, secondes)}
            message={`Tu as fini le puzzle en ${secondes} secondes.`}
            onEncore={recommencer}
            onRetour={onQuitter}
          />
        </>
      ) : (
        <div className="jx-puzzle-zone">
          <div className="jx-puzzle" style={{ '--cote': cote } as React.CSSProperties} onPointerMove={deplace} onPointerUp={relache} onPointerCancel={relache}>
            {ordre.map((piece, pos) => {
              const x = (piece % cote) / (cote - 1)
              const y = Math.floor(piece / cote) / (cote - 1)
              return (
                <div
                  key={piece}
                  data-pos={pos}
                  className={'jx-piece' + (piece === pos ? ' placee' : '') + (choisie === pos ? ' choisie' : '') + (tenu?.pos === pos ? ' tenue' : '')}
                  style={{
                    transform: tenu?.pos === pos ? `translate(${tenu.dx}px, ${tenu.dy}px) scale(1.06)` : undefined,
                    backgroundImage: `url(${image.url})`,
                    backgroundSize: `${cote * 100}% ${cote * 100}%`,
                    backgroundPosition: `${x * 100}% ${y * 100}%`,
                  }}
                  onPointerDown={appui(pos)}
                />
              )
            })}
          </div>
          <img className="jx-modele" src={image.url} alt="Modèle" draggable={false} />
        </div>
      )}
    </main>
  )
}
