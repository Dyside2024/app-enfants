import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMoment, type Moment } from '../app/moment'
import type { Point } from '../appartement/deplacement'
import { allure } from '../personnage/tenue'
import type { Profil } from '../stockage/db'
import { jouerPop } from '../ui/bruitages'
import { Dessus } from '../ui/dessus'
import { toucherServi } from '../ui/toucherSur'
import { Etiquette, poserRencontre } from '../ui/Etiquette'
import type { Ecran, MondeLibre } from './base/monde'
import type { Coin, MondeId, VueQuete } from './base/types'
import { Epreuve } from '../modules/devoirs/Epreuve'
import { Dieppe } from './dieppe/dieppe'
import { Ecole } from './ecole/ecole'
import { Parc } from './parc/parc'
import { Centre } from './poneys/centre'
import { Plage } from './plage/plage'
import { Rue } from './rue/rue'
import { Station } from './ski/ski'
import { Image } from './Image'
import { surveiller } from '../rendu/reprise'
import { Rythme } from '../rendu/rythme'
import './mondes.css'

type Place = Point & { angle: number }
type Fabrique = new (profil: Profil, autres: Profil[], moment: Moment, depart: Place | null, prevenir: (e: Ecran) => void) => MondeLibre
/** Un monde pas encore prêt n'est ni ici, ni dans les listes de `Balade.tsx` et `Destinations.tsx`. */
const MONDES: Partial<Record<MondeId, Fabrique>> = {
  ecole: Ecole,
  parc: Parc,
  poneys: Centre,
  plage: Plage,
  rue: Rue,
  dieppe: Dieppe,
  ski: Station,
}

interface Props {
  id: MondeId
  profil: Profil
  autres: Profil[]
  onDevoirs: () => void
  onRentrer: () => void
  /** La 3D ne démarre pas : on rentre à la maison. */
  onSecours: () => void
}

/** Un petit toucher, et non une marche : durée (ms) et écart (px) au plus. Un enfant appuie longtemps, et son doigt glisse. */
const TOUCHER = { duree: 900, ecart: 26 }
/** En dessous, un doigt qui tremble ne change pas la marche (px). */
const TREMBLE = 14
/** Pendant une activité, un doigt immobile depuis ce temps (ms) ne joue pas : c'est le pouce qui tient l'appareil. Le suivant commande. */
const POUCE = 500
const RIEN: Ecran = { partie: false, boutons: [], actif: null, compteur: false, echanges: null, avec: false }
/** En revenant des devoirs, l'enfant est toujours à son pupitre. */
let retour: { cle: string; place: Place } | null = null

const placer = (el: HTMLElement | null | undefined, x: number, y: number) => {
  if (el) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
}

/** L'école, le parc ou le poney-club, avec les bulles et les boutons posés sur la 3D. */
export default function Monde({ id, profil, autres, onDevoirs, onRentrer, onSecours }: Props) {
  const moment = useMoment()
  const cadre = useRef<HTMLDivElement>(null)
  const monde = useRef<MondeLibre | null>(null)
  const doigt = useRef<{ id: number; x: number; y: number; depart: [number, number]; debut: number; bouge: boolean; cible: (() => void) | null; calme: { x: number; y: number; t: number } } | null>(null)
  const bulles = useRef(new Map<string, HTMLButtonElement>())
  const choix = useRef<HTMLDivElement>(null)
  const parler = useRef<HTMLButtonElement>(null)
  const etiquette = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLDivElement>(null)
  const compteur = useRef<HTMLDivElement>(null)
  /** Où il était, si l'on refait la 3D (nouvelle tenue, surface reprise par iOS). */
  const place = useRef<Place | null>(null)
  const [coins, setCoins] = useState<Coin[]>([])
  const [ecran, setEcran] = useState<Ecran>(RIEN)
  const [proche, setProche] = useState<string | null>(null)
  const [voisin, setVoisin] = useState<string | null>(null)
  /** Le nom de celui avec qui l'enfant est. */
  const [nom, setNom] = useState<string | null>(null)
  /** L'exercice d'une quête, par-dessus le monde qui attend. */
  const [epreuve, setEpreuve] = useState<VueQuete | null>(null)
  const attend = useRef(false)
  useEffect(() => void (attend.current = !!epreuve), [epreuve])
  /** Augmente quand iOS nous a repris la surface 3D : on la refait. */
  const [essai, setEssai] = useState(0)
  const dernieres = useRef({ profil, autres, moment, onDevoirs, onRentrer, onSecours })
  useEffect(() => {
    dernieres.current = { profil, autres, moment, onDevoirs, onRentrer, onSecours }
  })

  /** Ce qui se voit de l'enfant : un cadeau gagné en route ne recommence pas le monde. */
  const apparence = JSON.stringify([profil.id, profil.prenom, profil.niveau, profil.tenue])
  /** Son frère ou sa sœur s'est changé sur un autre appareil : on le voit dès que l'enfant n'est occupé à rien. */
  const freres = allure(autres)
  const [freresVus, setFreresVus] = useState(freres)
  if (freres !== freresVus && !ecran.partie && !ecran.avec && !epreuve) setFreresVus(freres)
  useEffect(() => {
    const boite = cadre.current!
    const { profil } = dernieres.current
    const cle = `${id} ${profil.id}`
    let m: MondeLibre
    try {
      m = new MONDES[id]!(profil, dernieres.current.autres, dernieres.current.moment, retour?.cle === cle ? retour.place : place.current, setEcran)
    } catch (panne) {
      console.warn('Monde en 3D impossible, retour à la maison', panne)
      dernieres.current.onSecours()
      return
    }
    retour = null
    m.onDemande = (quoi) => {
      if (quoi === 'sortir') return dernieres.current.onRentrer()
      const { x, z, angle } = m.marcheur
      retour = { cle, place: { x, z, angle } }
      dernieres.current.onDevoirs()
    }
    m.onExercice = setEpreuve
    monde.current = m
    // Les coins viennent du monde en 3D, créé ici (système externe à React).
    // oxlint-disable-next-line react/set-state-in-effect
    setCoins(m.coins)
    boite.append(m.toile)
    if (import.meta.env.VITE_ROBOT) Object.assign(window, { monde: m })
    const lacher = surveiller(m.toile, () => setEssai((n) => n + 1), () => dernieres.current.onSecours())

    let image = 0
    let avant = performance.now()
    let dernierProche: string | null = null
    let dernierVoisin: string | null = null
    let dernierNom: string | null = null
    let nombre = -1
    const dessus = new Dessus()
    const rythme = new Rythme()
    const boucle = (t: number) => {
      image = requestAnimationFrame(boucle)
      if (!rythme.passe(t, m.rythme())) return
      const dt = Math.min(0.05, (t - avant) / 1000)
      avant = t
      if (attend.current) return
      const [l, h] = [boite.clientWidth, boite.clientHeight]
      if (!l || !h) return
      m.image(m.enPlace ? dt : 0, l, h)

      // Une bulle ne se montre que si son objet est à l'écran. Celle de l'enfant tout proche reste entière.
      let pres: string | null = null
      const reperes = m.reperes()
      for (const [id, b] of bulles.current) if (!reperes.some((r) => r.coin.id === id)) b.dataset.cache = 'true'
      for (const r of reperes) {
        const b = bulles.current.get(r.coin.id)
        if (!b) continue
        const vu = r.x > 24 && r.x < l - 24 && r.y > 90 && r.y < h - 12
        b.dataset.cache = String(!vu && !r.proche)
        const [x, y] = r.proche ? [Math.max(66, Math.min(l - 66, r.x)), Math.max(66, Math.min(h - 74, r.y))] : [Math.max(40, Math.min(l - 40, r.x)), Math.max(122, Math.min(h - 48, r.y))]
        // Sous la carte de la quête, on ne pourrait pas la toucher : elle descend juste dessous.
        placer(b, x, dessus.sous(x, y, r.proche))
        if (r.proche) pres = r.coin.id
      }
      if (pres !== dernierProche) {
        setProche((dernierProche = pres))
        if (pres) jouerPop()
      }

      // Les images d'une rencontre au-dessus de la tête, ou dessous s'il n'y a pas la place.
      const p = m.voisin()
      const qui = p && !p.avec ? p.p.id : null
      if (qui !== dernierVoisin) setVoisin((dernierVoisin = qui))
      if (p && !p.avec) placer(parler.current, Math.max(40, Math.min(l - 40, p.x)), Math.max(118, p.y - 26))
      const avecQui = p?.ensemble ? p.p.nom : null
      if (avecQui !== dernierNom) setNom((dernierNom = avecQui))
      if (p?.avec) poserRencontre(etiquette.current, choix.current, p, l, h)

      // La main animée montre quoi faire.
      const i = m.indice()
      if (main.current) {
        main.current.hidden = !i
        if (i) {
          const k = i.vers ? Math.min(1, ((t / 1500) % 1) * 1.35) : 0
          const v = i.vers ?? i.de
          placer(main.current, i.de.x + (v.x - i.de.x) * k, i.de.y + (v.y - i.de.y) * k)
          main.current.dataset.glisse = String(!!i.vers)
        }
      }
      const n = m.partie?.compte?.() ?? 0
      if (n !== nombre && compteur.current) {
        compteur.current.textContent = String(n)
        compteur.current.classList.remove('monte')
        void compteur.current.offsetWidth
        if (n > nombre) compteur.current.classList.add('monte')
        nombre = n
      }
      if (!compteur.current) nombre = -1
    }
    image = requestAnimationFrame((t) => {
      avant = t
      boucle(t)
    })

    return () => {
      cancelAnimationFrame(image)
      lacher()
      const { x, z, angle } = m.marcheur
      place.current = { x, z, angle }
      m.liberer()
      monde.current = null
      setEcran(RIEN)
      setVoisin(null)
      setNom(null)
      setProche(null)
      doigt.current = null
    }
    // Une nouvelle tenue doit se voir tout de suite : l'enfant reste où il était.
  }, [id, apparence, freresVus, essai])

  useEffect(() => monde.current?.changerMoment(moment), [moment])

  const demandeur = useMemo(() => epreuve && <Image id={epreuve.pour} />, [epreuve])
  const reussie = useCallback(() => {
    setEpreuve(null)
    monde.current?.exerciceReussi()
  }, [])

  const ou = (e: React.PointerEvent): [number, number, DOMRect] => {
    const r = cadre.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top, r]
  }
  const envoyer = (sorte: 'pose' | 'bouge' | 'leve', e: React.PointerEvent) => {
    const [x, y, r] = ou(e)
    monde.current?.toucher(sorte, x / r.width, y / r.height)
  }
  const lever = (e: React.PointerEvent) => {
    const d = doigt.current
    if (d?.id !== e.pointerId) return
    doigt.current = null
    envoyer('leve', e)
    if (e.type !== 'pointerup' || performance.now() - d.debut > TOUCHER.duree) return
    if (Math.hypot(e.clientX - d.depart[0], e.clientY - d.depart[1]) < TOUCHER.ecart && !monde.current?.partie && d.cible) {
      toucherServi()
      d.cible()
    }
  }
  /** Un bouton est touché : le doigt resté sur le sol ne commande plus rien. */
  const surBouton = (e: React.PointerEvent) => {
    const d = doigt.current
    if (!d || !(e.target as Element).closest('button')) return
    doigt.current = null
    const r = cadre.current!.getBoundingClientRect()
    monde.current?.toucher('leve', (d.x - r.left) / r.width, (d.y - r.top) / r.height)
  }
  const { partie, boutons, actif, echanges, quete } = ecran

  return (
    <main onPointerDownCapture={surBouton} className={'monde' + (partie ? ' joue' : '') + (ecran.avec ? ' avec' : '')} data-moment={moment}>
      <div
        ref={cadre}
        className="mo-scene"
        onPointerDown={(e) => {
          // Un seul doigt commande : le dernier posé en marchant (une paume peut rester sur l'écran). Dans une activité, le premier,
          // sauf s'il ne bouge plus : sinon le pouce qui tient l'iPhone couché bloquait tout le jeu.
          const avant = doigt.current
          if (avant && partie && !monde.current?.partie?.marche) {
            if (performance.now() - avant.calme.t < POUCE) return
            const r = cadre.current!.getBoundingClientRect()
            monde.current?.toucher('leve', (avant.x - r.left) / r.width, (avant.y - r.top) / r.height)
          }
          e.currentTarget.setPointerCapture(e.pointerId)
          const [x, y] = [e.clientX, e.clientY]
          // La cible se choisit tout de suite : ensuite l'enfant marche et l'image avance.
          const [px, py] = ou(e)
          doigt.current = { id: e.pointerId, x, y, depart: [x, y], debut: performance.now(), bouge: false, cible: monde.current?.sousLeDoigt(px, py) ?? null, calme: { x, y, t: performance.now() } }
          envoyer('pose', e)
        }}
        onPointerMove={(e) => {
          const d = doigt.current
          if (d?.id === e.pointerId && Math.hypot(e.clientX - d.calme.x, e.clientY - d.calme.y) > 8) d.calme = { x: e.clientX, y: e.clientY, t: performance.now() }
          // En marchant, un doigt qui tremble ne compte pas ; en dessinant, tout compte.
          const seuil = partie ? 1 : d?.bouge ? 5 : TREMBLE
          if (d?.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) < seuil) return
          Object.assign(d, { x: e.clientX, y: e.clientY, bouge: true })
          envoyer('bouge', e)
        }}
        onPointerUp={lever}
        onPointerCancel={lever}
        onLostPointerCapture={lever}
      />
      <div className="mo-bulles">
        {coins.map((c) => (
          <button
            key={c.id}
            ref={(el) => void (el ? bulles.current.set(c.id, el) : bulles.current.delete(c.id))}
            className={'mo-repere' + (proche === c.id ? ' proche' : '')}
            style={{ '--couleur': c.couleur } as React.CSSProperties}
            aria-label={c.nom}
            onClick={() => monde.current?.allerVers(c)}
          >
            <span className="mo-bulle"><Image id={c.image} /></span>
          </button>
        ))}
      </div>
      {voisin && !ecran.avec && !partie && !proche && (
        <button
          ref={parler}
          className="mo-parler"
          aria-label="Parler"
          onClick={() => {
            const p = monde.current?.passants.find((q) => q.id === voisin)
            if (p) monde.current!.aborder(p)
          }}
        >
          <span className={quete?.qui === voisin ? 'exercice' : ''}><Image id={quete?.qui === voisin ? quete.objet : 'parler'} /></span>
        </button>
      )}
      {nom && <Etiquette ref={etiquette} nom={nom} />}
      {echanges && (
        <div ref={choix} className="mo-choix">
          {echanges.map((x, i) => (
            <button key={x.id} style={{ animationDelay: `${i * 60}ms` }} aria-label={x.nom} onClick={() => monde.current?.rencontre?.choisir(x)}>
              <Image id={x.image} />
            </button>
          ))}
        </div>
      )}
      {boutons.length > 0 && (
        <div className="mo-boutons">
          {boutons.map((b) => (
            <button
              key={b.id}
              className={(b.image ? '' : 'pastille') + (actif === b.id ? ' actif' : '')}
              style={{ '--couleur': b.couleur } as React.CSSProperties}
              aria-label={b.nom}
              aria-pressed={actif === null || b.image ? undefined : actif === b.id}
              onClick={() => monde.current?.partie?.choisir?.(b.id)}
            >
              {b.image && <Image id={b.image} />}
            </button>
          ))}
        </div>
      )}
      {quete && !partie && (
        <button key={quete.id} className={'mo-quete' + (quete.porte ? ' porte' : '')} data-muet aria-label="Montrer le chemin de la quête" onAnimationEnd={(e) => void (e.target === e.currentTarget && (e.currentTarget.dataset.pose = 'true'))} onClick={() => monde.current?.guider()}>
          {quete.lieu && <span className="lieu"><Image id={quete.lieu} /></span>}
          <span className="objet"><Image id={quete.objet} /></span>
          <svg className="fleche" viewBox="0 0 32 32" aria-hidden><path d="M5 16h20M17 7l9 9-9 9" stroke="#f0803c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
          <span className="pour"><Image id={quete.pour} /></span>
        </button>
      )}
      {ecran.compteur && <div ref={compteur} className="mo-compteur" aria-hidden />}
      <div ref={main} className="mo-main" aria-hidden hidden><span>👆</span></div>
      <header className="barre mo-barre">
        <button className="bouton-retour" aria-label={partie ? 'Retour : arrêter le jeu' : 'Retour à la maison'} onClick={() => {
          const m = monde.current
          if (m?.partie) m.arreterPartie()
          // La flèche répond toujours : si la 3D n'est pas prête, on rentre.
          else if (!m?.enPlace || !m.reculer()) onRentrer()
        }}>⬅️</button>
      </header>
      {epreuve?.exercice && <Epreuve profil={profil} id={epreuve.exercice} image={demandeur} onReussi={reussie} onRetour={() => setEpreuve(null)} />}
    </main>
  )
}
