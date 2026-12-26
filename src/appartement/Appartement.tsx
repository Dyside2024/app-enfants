import { useEffect, useRef, useState } from 'react'
import { useMoment } from '../app/moment'
import { ESPACES, type Espace } from '../modules/espaces'
import type { Profil } from '../stockage/db'
import { jouerPop } from '../ui/bruitages'
import { BulleParler, Choix } from './Bulles'
import type { Rencontre } from './famille/famille'
import { Icone } from './icones'
import { garderPlace, placeDe } from './memoire'
import { Appartement3D } from './monde'
import { ACCES, COINS, type Acces, type AccesId, type Coin, type CoinId } from './plan'
import './appartement.css'

interface Props {
  profil: Profil
  /** Les autres enfants de la maison : ils sont là aussi. */
  autres: Profil[]
  onOuvrir: (espace: Espace) => void
  onHabiller: () => void
  /** L'enfant ouvre la porte d'entrée pour sortir. */
  onSortir: () => void
  onChangerProfil: () => void
  /** La 3D ne démarre pas sur cet appareil : on montre l'ancien menu. */
  onSecours: () => void
}

type BulleId = AccesId | CoinId
const NOMS: Record<BulleId, string> = {
  sauter: 'Sauter sur le lit', dents: 'Me laver les dents', bain: 'Prendre mon bain',
  histoires: 'Histoires', jeux: 'Jeux', dessin: 'Dessin', devoirs: 'Devoirs', habiller: "M'habiller", sortir: 'Sortir',
}
/** Un petit toucher, et non une marche : durée (ms) et mouvement (px) au plus. */
const TOUCHER = { duree: 280, bouge: 14 }

/**
 * Chez nous : l'enfant se promène dans l'appartement et ouvre ses espaces en allant vers les vrais objets.
 * Doigt gardé appuyé : il marche vers le doigt. Tout se comprend sans lire.
 */
export default function Appartement({ profil, autres, onOuvrir, onHabiller, onSortir, onChangerProfil, onSecours }: Props) {
  const moment = useMoment()
  const cadre = useRef<HTMLDivElement>(null)
  const monde = useRef<Appartement3D | null>(null)
  const bulles = useRef(new Map<BulleId, HTMLButtonElement>())
  const doigt = useRef<{ id: number; x: number; y: number; debut: number; bouge: boolean } | null>(null)
  const [proche, setProche] = useState<BulleId | null>(null)
  /** Augmente quand iOS nous a repris la surface 3D : on la refait. */
  const [essai, setEssai] = useState(0)
  const [rencontre, setRencontre] = useState<Rencontre | null>(null)
  /** Le coin où l'enfant est occupé (lit, lavabo, baignoire). */
  const [coin, setCoin] = useState<CoinId | null>(null)
  const [voisin, setVoisin] = useState<string | null>(null)
  /** Quelqu'un sonne à la porte. */
  const [sonne, setSonne] = useState(false)
  const choix = useRef<HTMLDivElement>(null)
  const parler = useRef<HTMLButtonElement>(null)
  const secours = useRef(onSecours)
  const famille = useRef(autres)
  const premierMoment = useRef(moment)
  useEffect(() => {
    secours.current = onSecours
    famille.current = autres
    premierMoment.current = moment
  })

  useEffect(() => {
    const boite = cadre.current!
    let m: Appartement3D
    try {
      m = new Appartement3D(profil, famille.current, premierMoment.current, placeDe(profil.id), setRencontre, setCoin)
    } catch (panne) {
      console.warn('Appartement en 3D impossible, retour au menu', panne)
      secours.current()
      return
    }
    monde.current = m
    boite.append(m.toile)
    if (import.meta.env.VITE_ROBOT) Object.assign(window, { appartement: m })
    const perdue = (e: Event) => {
      e.preventDefault()
      if (essai < 3) setEssai(essai + 1)
      else secours.current()
    }
    m.toile.addEventListener('webglcontextlost', perdue)

    let image = 0
    let avant = performance.now()
    let dernier: BulleId | null = null
    let dernierVoisin: string | null = null
    let sonnait = false
    const boucle = (t: number) => {
      image = requestAnimationFrame(boucle)
      const dt = Math.min(0.05, (t - avant) / 1000)
      avant = t
      const [l, h] = [boite.clientWidth, boite.clientHeight]
      if (!l || !h) return
      m.image(dt, l, h)
      let pres: BulleId | null = null
      for (const r of m.reperes()) {
        const b = bulles.current.get(r.acces.id)
        if (!b) continue
        // Hors de l'écran, pas de bulle : elle ne servirait à rien.
        b.dataset.visible = String(r.visible)
        if (!r.visible) continue
        const [x, y] = r.proche ? [Math.max(66, Math.min(l - 66, r.x)), Math.max(66, Math.min(h - 74, r.y))] : [r.x, r.y]
        b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        if (r.proche) pres = r.acces.id
      }
      // Les images d'une rencontre au-dessus de la tête, ou dessous s'il n'y a pas la place.
      const p = m.reperePersonne()
      const qui = p && !p.avec ? p.h.id : null
      if (qui !== dernierVoisin) setVoisin((dernierVoisin = qui))
      if (p && !p.avec && parler.current) parler.current.style.transform = `translate(${Math.max(40, Math.min(l - 40, p.x)).toFixed(1)}px, ${Math.max(118, p.y - 26).toFixed(1)}px)`
      if (p?.avec && choix.current) {
        const { offsetWidth: cl, offsetHeight: ch } = choix.current
        const x = Math.max(cl / 2 + 8, Math.min(l - cl / 2 - 8, p.x))
        const y = p.y - ch - 14 > 84 ? p.y - ch - 14 : Math.min(h - ch - 14, p.bas + 14)
        choix.current.style.transform = `translate(${(x - cl / 2).toFixed(1)}px, ${y.toFixed(1)}px)`
      }
      if (m.famille.visites.sonne !== sonnait) setSonne((sonnait = !sonnait))
      if (pres !== dernier) {
        dernier = pres
        setProche(pres)
        if (pres) jouerPop()
      }
    }
    image = requestAnimationFrame((t) => {
      avant = t
      boucle(t)
    })

    return () => {
      cancelAnimationFrame(image)
      const { x, z, angle } = m.marcheur
      garderPlace(profil.id, { x, z, angle })
      m.toile.removeEventListener('webglcontextlost', perdue)
      m.liberer()
      monde.current = null
      setRencontre(null)
      setCoin(null)
      setVoisin(null)
      setSonne(false)
      doigt.current = null
    }
    // Le profil entier : une nouvelle tenue doit se voir tout de suite.
  }, [profil, essai])

  useEffect(() => monde.current?.changerMoment(moment), [moment])

  const ouvrir = (a: Acces | Coin) => {
    if ('piece' in a) return monde.current?.faireCoin(a)
    monde.current?.placerDevant(a)
    if (a.id === 'sortir') {
      if (!monde.current?.famille.visites.ouvrir()) onSortir()
      // Il recule pour laisser entrer les invités.
      else monde.current.marcheur.aller({ x: 4.55, z: 10 }, true)
    } else if (a.id === 'habiller') onHabiller()
    else onOuvrir(ESPACES.find((e) => e.id === a.id)!)
  }

  const viser = (e: React.PointerEvent) => {
    const r = cadre.current!.getBoundingClientRect()
    monde.current?.toucher({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
  }
  const lever = (e: React.PointerEvent) => {
    const d = doigt.current
    if (d?.id !== e.pointerId) return
    doigt.current = null
    monde.current?.toucher(null)
    // Un petit toucher sur l'objet lui-même l'ouvre aussi, comme sa bulle.
    if (e.type !== 'pointerup' || d.bouge || performance.now() - d.debut > TOUCHER.duree) return
    const r = cadre.current!.getBoundingClientRect()
    const [x, y] = [e.clientX - r.left, e.clientY - r.top]
    const a = monde.current?.toucheObjet(x, y)
    const h = monde.current?.touchePersonne(x, y)
    if (h) monde.current!.famille.aborder(h)
    else if (a) ouvrir(a)
  }

  return (
    <main className={'appartement' + (rencontre || coin ? ' avec' : '')} data-moment={moment} style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <div
        ref={cadre}
        className="ap-scene"
        onPointerDown={(e) => {
          if (doigt.current) return // un seul doigt commande la marche
          e.currentTarget.setPointerCapture(e.pointerId)
          doigt.current = { id: e.pointerId, x: e.clientX, y: e.clientY, debut: performance.now(), bouge: false }
          viser(e)
        }}
        onPointerMove={(e) => {
          const d = doigt.current
          if (d?.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.bouge ? 5 : TOUCHER.bouge)) return
          Object.assign(d, { x: e.clientX, y: e.clientY, bouge: true })
          viser(e)
        }}
        onPointerUp={lever}
        onPointerCancel={lever}
        onLostPointerCapture={lever}
      />
      <div className="ap-bulles">
        {[...ACCES, ...COINS].map((a) => (
          <button
            key={a.id}
            ref={(el) => void (el ? bulles.current.set(a.id, el) : bulles.current.delete(a.id))}
            className={`ap-repere ${a.bulle}` + (proche === a.id ? ' proche' : '') + (sonne && a.id === 'sortir' ? ' sonne' : '')}
            style={{ '--couleur': a.couleur } as React.CSSProperties}
            aria-label={sonne && a.id === 'sortir' ? 'Ouvrir la porte' : NOMS[a.id]}
            tabIndex={proche === a.id ? 0 : -1}
            onClick={() => ouvrir(a)}
          >
            <span className="ap-bulle"><Icone id={sonne && a.id === 'sortir' ? 'sonnette' : a.id} /></span>
          </button>
        ))}
      </div>
      {voisin && !rencontre && !coin && !proche && (
        <BulleParler ref={parler} chat={voisin === 'alma'} onToucher={() => {
          const f = monde.current?.famille
          const h = f?.habitants.find((q) => q.id === voisin)
          if (h) f!.aborder(h)
        }} />
      )}
      {rencontre && <Choix ref={choix} rencontre={rencontre} onChoisir={(j) => monde.current?.famille.choisir(j)} />}
      <header className="barre ap-barre">
        <button className="bouton-retour" onClick={onChangerProfil} aria-label="Retour : changer de joueur">⬅️</button>
        <nav className="ap-raccourcis">
          {(['histoires', 'devoirs'] as const).map((id) => (
            <button key={id} style={{ '--couleur': ACCES.find((a) => a.id === id)!.couleur } as React.CSSProperties} aria-label={NOMS[id]} onClick={() => onOuvrir(ESPACES.find((e) => e.id === id)!)}>
              <Icone id={id} />
            </button>
          ))}
          {sonne && (
            <button className="ap-porte" aria-label="Aller ouvrir la porte" onClick={() => monde.current?.allerPorte()}>
              <Icone id="sonnette" />
            </button>
          )}
        </nav>
      </header>
    </main>
  )
}
