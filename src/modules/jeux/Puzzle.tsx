import { useEffect, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { parler } from '../../ui/parler'
import { HISTOIRES } from '../histoires/histoires'
import { melanger, type Jeu, type Niveau } from './jeux'
import { BarreJeu, FinPartie } from './FinPartie'
import { jouerClic, jouerEchange, jouerTic } from './sons'

const COTES: Record<Niveau, number> = { 1: 2, 2: 3, 3: 4 }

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
  const [debut, setDebut] = useState(() => Date.now())
  const [secondes, setSecondes] = useState(0)
  const depart = useRef<number | null>(null)

  const fini = ordre.every((p, i) => p === i)

  useEffect(() => {
    if (fini) return
    const t = setInterval(() => setSecondes(Math.floor((Date.now() - debut) / 1000)), 500)
    return () => clearInterval(t)
  }, [debut, fini])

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
    if (ordre[pos] === pos) return
    depart.current = pos
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
  }

  const relache = (e: React.PointerEvent) => {
    const de = depart.current
    depart.current = null
    const vers = position(e)
    if (de === null || vers === null) return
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
    setDebut(Date.now())
    setSecondes(0)
  }

  return (
    <main className="ecran jeux" style={{ '--couleur': jeu.couleur } as React.CSSProperties}>
      <BarreJeu jeu={jeu} onRetour={onRetour}>⏱️ {secondes} s</BarreJeu>
      {fini ? (
        <>
          <img className="jx-puzzle-fini" src={image.url} alt="" draggable={false} />
          <FinPartie
            key={debut}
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
          <div className="jx-puzzle" style={{ '--cote': cote } as React.CSSProperties} onPointerUp={relache}>
            {ordre.map((piece, pos) => {
              const x = (piece % cote) / (cote - 1)
              const y = Math.floor(piece / cote) / (cote - 1)
              return (
                <div
                  key={piece}
                  data-pos={pos}
                  className={'jx-piece' + (piece === pos ? ' placee' : '') + (choisie === pos ? ' choisie' : '')}
                  style={{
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
