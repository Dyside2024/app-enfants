import { useEffect, useRef, useState } from 'react'
import { useMoment } from '../app/moment'
import { Image } from '../mondes/Image'
import type { MondeId } from '../mondes/base/types'
import type { Profil } from '../stockage/db'
import { Etiquette, poserRencontre } from '../ui/Etiquette'
import { Balade as Monde } from './trajet'
import { DESSINS } from './images'
import type { But } from './sections'
import '../mondes/mondes.css'
import { surveiller } from '../rendu/reprise'
import { Rythme } from '../rendu/rythme'
import './velo.css'

const LIEUX: { id: But; nom: string; couleur: string }[] = [
  { id: 'ecole', nom: "L'école", couleur: '#e8685a' },
  { id: 'parc', nom: 'Le parc', couleur: '#2fb380' },
  { id: 'poneys', nom: 'Les poneys', couleur: '#c98d52' },
  { id: 'rue', nom: 'La rue', couleur: '#e0a030' },
  { id: 'plage', nom: "La plage d'Antibes", couleur: '#2f9fd0' },
  { id: 'dieppe', nom: 'Dieppe', couleur: '#3f6f9f' },
  { id: 'ski', nom: 'Les vacances au ski', couleur: '#4f8fe0' },
  { id: 'tour', nom: 'La tour Eiffel', couleur: '#8e6cef' },
]
const Dessin = ({ id }: { id: keyof typeof DESSINS }) => <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: DESSINS[id] }} />
const ImageBut = ({ id }: { id: But }) => (id === 'tour' ? <Dessin id="tour" /> : <Image id={id} />)
const couleur = (c: string) => ({ '--couleur': c }) as React.CSSProperties

interface Props {
  profil: Profil
  autres: Profil[]
  onAller: (id: MondeId) => void
  onRentrer: () => void
  /** La 3D ne démarre pas : on choisit où aller sans la balade. */
  onSecours: () => void
}

/** Papa emmène les enfants à l'arrière de son vélo : on choisit où aller, puis on traverse Paris. */
export default function Balade({ profil, autres, onAller, onRentrer, onSecours }: Props) {
  const moment = useMoment()
  const cadre = useRef<HTMLDivElement>(null)
  const monde = useRef<Monde | null>(null)
  const doigt = useRef<number | null>(null)
  const main = useRef<HTMLDivElement>(null)
  const etiquette = useRef<HTMLDivElement>(null)
  const trajet = useRef<HTMLButtonElement>(null)
  const eclair = useRef<HTMLButtonElement>(null)
  const voile = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<Monde['phase']>('depart')
  const [but, setBut] = useState<But | null>(null)
  const [nom, setNom] = useState<string | null>(null)
  /** Le bouton de vitesse bat doucement tant qu'on ne l'a pas essayé. */
  const [lance, setLance] = useState(false)
  const [photo, setPhoto] = useState(false)
  /** Augmente quand iOS nous a repris la surface 3D : on la refait. */
  const [essai, setEssai] = useState(0)
  const dernieres = useRef({ autres, moment, onAller, onRentrer, onSecours })
  useEffect(() => {
    dernieres.current = { autres, moment, onAller, onRentrer, onSecours }
  })

  useEffect(() => {
    const boite = cadre.current!
    let m: Monde
    try {
      m = new Monde(profil, dernieres.current.autres, dernieres.current.moment)
    } catch (panne) {
      console.warn('Balade en 3D impossible', panne)
      dernieres.current.onSecours()
      return
    }
    m.onPhase = setPhase
    m.onFlash = () => setPhoto(true)
    m.onArriver = (ou) => (ou === 'tour' ? dernieres.current.onRentrer() : dernieres.current.onAller(ou))
    monde.current = m
    boite.append(m.toile)
    if (import.meta.env.VITE_ROBOT) Object.assign(window, { monde: m })
    const lacher = surveiller(m.toile, () => setEssai((n) => n + 1), () => dernieres.current.onSecours())

    let image = 0
    let avant = performance.now()
    let dernierNom: string | null = null
    const rythme = new Rythme()
    const boucle = (t: number) => {
      image = requestAnimationFrame(boucle)
      if (!rythme.passe(t, m.rythme())) return
      const dt = Math.min(0.05, (t - avant) / 1000)
      avant = t
      const [l, h] = [boite.clientWidth, boite.clientHeight]
      if (!l || !h) return
      m.image(m.enPlace ? dt : 0, l, h)
      const i = m.indice()
      if (main.current) {
        main.current.hidden = !i
        if (i) main.current.style.transform = `translate(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px)`
      }
      const e = m.etiquette()
      if ((e?.nom ?? null) !== dernierNom) setNom((dernierNom = e?.nom ?? null))
      if (e) poserRencontre(etiquette.current, null, e, l, h)
      trajet.current?.style.setProperty('--part', m.progres().toFixed(3))
      eclair.current?.style.setProperty('--elan', m.force().toFixed(3))
      if (voile.current) voile.current.style.opacity = m.voile().toFixed(2)
    }
    image = requestAnimationFrame((t) => {
      avant = t
      boucle(t)
    })
    return () => {
      cancelAnimationFrame(image)
      lacher()
      m.liberer()
      monde.current = null
      doigt.current = null
      setPhase('depart')
      setBut(null)
      setNom(null)
      setPhoto(false)
    }
  }, [profil, essai])

  const toucher = (e: React.PointerEvent, pose: boolean) => {
    const r = cadre.current!.getBoundingClientRect()
    monde.current?.toucher(e.clientX - r.left, e.clientY - r.top, pose)
  }
  const accelerer = () => {
    setLance(true)
    monde.current?.accelerer()
  }
  const lacher = (e: React.PointerEvent) => {
    if (doigt.current === e.pointerId) doigt.current = null
  }

  return (
    <main className="monde velo" data-moment={moment}>
      <div
        ref={cadre}
        className="mo-scene"
        onPointerDown={(e) => {
          if (doigt.current !== null) return // un seul doigt commande
          e.currentTarget.setPointerCapture(e.pointerId)
          doigt.current = e.pointerId
          toucher(e, true)
        }}
        onPointerMove={(e) => doigt.current === e.pointerId && toucher(e, false)}
        onPointerUp={lacher}
        onPointerCancel={lacher}
        onLostPointerCapture={lacher}
      />
      {phase === 'depart' && (
        <div className="ve-lieux">
          {LIEUX.map((l, i) => (
            <button
              key={l.id}
              aria-label={l.nom}
              style={{ ...couleur(l.couleur), animationDelay: `${0.4 + i * 0.09}s` }}
              onClick={() => {
                setBut(l.id)
                monde.current?.choisir(l.id)
              }}
            >
              <ImageBut id={l.id} />
            </button>
          ))}
        </div>
      )}
      {phase === 'route' && but && (
        <>
          <button ref={trajet} className="ve-trajet" aria-label="Arriver tout de suite" onClick={() => monde.current?.arriver()}>
            <span className="ve-route"><i /></span>
            <span className="ve-velo"><Dessin id="velo" /></span>
            <span className="ve-but"><ImageBut id={but} /></span>
          </button>
          {/* Dès que le doigt se pose, pour suivre les appuis très rapides ; `detail` vaut 0 au clavier. */}
          <button ref={eclair} className="ve-vite" data-neuf={!lance || undefined} aria-label="Aller plus vite" onPointerDown={accelerer} onClick={(e) => e.detail === 0 && accelerer()}>
            <Dessin id="eclair" />
          </button>
          <div className="ve-actions">
            <button aria-label="Chatouiller Papa" style={couleur('#e85d9e')} onClick={() => monde.current?.chatouiller()}><Dessin id="chatouille" /></button>
            <button aria-label="La sonnette" style={couleur('#ffb52e')} onClick={() => monde.current?.sonner()}><Dessin id="sonnette" /></button>
          </div>
        </>
      )}
      {nom && !photo && <Etiquette ref={etiquette} nom={nom} />}
      <div ref={main} className="mo-main" aria-hidden hidden><span>👆</span></div>
      <div ref={voile} className="ve-voile" aria-hidden />
      {photo && (
        <>
          <div className="ve-photo" aria-hidden />
          <button className="ve-maison" aria-label="Rentrer à la maison" onClick={onRentrer}><Image id="maison" /></button>
        </>
      )}
      <header className="barre mo-barre">
        <button className="bouton-retour" aria-label="Retour à la maison" onClick={onRentrer}>⬅️</button>
      </header>
    </main>
  )
}
