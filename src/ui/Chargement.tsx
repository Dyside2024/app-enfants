import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Tete } from '../personnage/Tete'
import type { Profil } from '../stockage/db'
import { repartir, toutEstOuvert } from './ouverture'
import './chargement.css'

/** L'image attend au moins ce temps (ms) : un écran qui clignote est pire qu'une petite attente. */
const MINIMUM = 700
/** Et jamais plus que cela (ms) une fois le lieu monté, même si l'appareil ne répond pas. */
const MAXIMUM = 12000

/** `calcul` = l'image est affichée, on peut fabriquer la 3D dessous ; `sortie` = elle s'efface. */
type Etape = 'image' | 'calcul' | 'sortie' | 'fini'

/** Prévient quand ses voisins du dessus sont en place (ils sont montés avant lui) et que leur décor est dessiné. */
function EnPlace({ onPret }: { onPret: () => void }) {
  const prevenir = useRef(onPret)
  useEffect(() => {
    const limite = performance.now() + MAXIMUM
    let vues = 0
    // Deux images après l'ouverture : la première image 3D, la plus longue, est affichée.
    const voir = () => {
      if (toutEstOuvert() || performance.now() > limite) vues++
      if (vues > 2) prevenir.current()
      else n = requestAnimationFrame(voir)
    }
    let n = requestAnimationFrame(voir)
    return () => cancelAnimationFrame(n)
  }, [])
  return null
}

function Maisonnette() {
  return (
    <svg className="ch-maison" viewBox="0 0 220 170" aria-hidden>
      <rect x="150" y="26" width="22" height="46" rx="4" fill="#d98d64" />
      <rect x="146" y="20" width="30" height="12" rx="5" fill="#c4774f" />
      <rect x="38" y="70" width="144" height="96" rx="10" fill="#fff6e6" />
      <path d="M20 82 104 20q6-5 12 0l84 62q6 6-2 10H22q-8-4-2-10z" fill="#e8745a" />
      <rect className="ch-fenetre" x="54" y="104" width="32" height="32" rx="6" fill="#ffd36b" />
      <path d="M70 104v32M54 120h32" stroke="#fff" strokeWidth="4" />
      <rect className="ch-fenetre deux" x="134" y="104" width="32" height="32" rx="6" fill="#ffd36b" />
      <path d="M150 104v32M134 120h32" stroke="#fff" strokeWidth="4" />
      <path d="M96 166v-42q0-14 14-14t14 14v42z" fill="#5fae9a" />
      <circle cx="117" cy="142" r="3" fill="#ffe08a" />
    </svg>
  )
}

interface Props {
  profil: Profil
  /** Décor de l'attente : la maison, ou le fond du jeu (sa classe). */
  fond: string
  maison?: boolean
  children: ReactNode
}

/**
 * L'écran d'attente d'un lieu en 3D : l'enfant saute sur place pendant que tout se fabrique dessous.
 * Il s'affiche AVANT de commencer le calcul (qui bloque l'écran un instant), puis s'efface en douceur.
 * Ses mouvements ne changent que `transform` et `opacity` : ils continuent même pendant le calcul.
 */
export function AvecChargement({ profil, fond, maison, children }: Props) {
  const [etape, setEtape] = useState<Etape>('image')
  const debut = useRef(0)
  const minuterie = useRef(0)

  useEffect(() => {
    debut.current = performance.now()
    repartir()
    let n = requestAnimationFrame(() => {
      n = requestAnimationFrame(() => setEtape('calcul'))
    })
    return () => {
      cancelAnimationFrame(n)
      clearTimeout(minuterie.current)
    }
  }, [])

  const partir = () => {
    const reste = Math.max(0, MINIMUM - (performance.now() - debut.current))
    minuterie.current = window.setTimeout(() => {
      setEtape('sortie')
      minuterie.current = window.setTimeout(() => setEtape('fini'), 350)
    }, reste)
  }

  return (
    <>
      {etape !== 'image' && (
        <Suspense fallback={null}>
          {children}
          <EnPlace onPret={partir} />
        </Suspense>
      )}
      {etape !== 'fini' && (
        <div className={`chargement ${fond}` + (etape === 'sortie' ? ' part' : '')} role="status" aria-label="Chargement">
          <div className="ch-scene">
            {maison && <Maisonnette />}
            <div className="ch-enfant"><Tete profil={profil} /></div>
            <div className="ch-ombre" />
          </div>
          <div className="ch-points" aria-hidden><i /><i /><i /></div>
        </div>
      )}
    </>
  )
}
