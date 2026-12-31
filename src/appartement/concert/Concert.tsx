import { useEffect, useRef, useState } from 'react'
import { surveiller } from '../../rendu/reprise'
import { Rythme } from '../../rendu/rythme'
import type { Profil } from '../../stockage/db'
import { enregistrerPartie, recordsDe } from '../../stockage/jeux'
import { jouerApplaudir, jouerEtoiles } from '../../ui/bruitages'
import { useMusique } from '../../ui/musique'
import { etoilesDe, MORCEAUX, noterConcert, PALIERS, Partie, type Morceau } from './partie'
import { Concert3D } from './scene'
import { Lecteur } from './son'
import './concert.css'

const pochettes = import.meta.glob('../../../content/guitare/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const Pochette = ({ id }: { id: string }) => <img src={pochettes[`../../../content/guitare/${id}.svg`]} alt="" draggable={false} />

const Flamme = () => (
  <svg viewBox="0 0 40 48" aria-hidden>
    <path d="M20 2q4 10 11 17q8 9 3 19q-4 9-14 9t-14-9q-4-9 4-17q2 5 5 6q-1-14 5-25z" fill="#ff7a1f" />
    <path d="M20 22q9 9 6 17q-2 5-6 5t-6-5q-2-7 6-17z" fill="#ffd84a" />
  </svg>
)
const Etoile = ({ pleine }: { pleine: boolean }) => (
  <svg viewBox="0 0 40 40" className={pleine ? 'pleine' : ''} aria-hidden>
    <path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" />
  </svg>
)
/** Le doigt qui montre le geste : il se pose sur la touche quand la note arrive. */
const Doigt = () => (
  <svg viewBox="0 0 120 700" aria-hidden>
    <defs>
      <linearGradient id="cc-peau">
        <stop offset="0" stopColor="#a86a42" />
        <stop offset=".45" stopColor="#c98a5e" />
        <stop offset="1" stopColor="#8a5230" />
      </linearGradient>
    </defs>
    <path d="M22 700V62Q22 8 60 8T98 62V700Z" fill="url(#cc-peau)" />
    <path d="M38 60Q38 22 60 22T82 60Q82 76 60 76T38 60Z" fill="#f3c9b0" />
    <path d="M34 150q26 10 52 0M36 162q24 8 48 0" stroke="#7a4628" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />
  </svg>
)

/** `charge` : la pochette est choisie, la musique arrive. */
type Ecran = 'pochettes' | 'charge' | 'joue' | 'fin'
/** Le temps entre la dernière note et les confettis (s). */
const APRES = 1.1
/** Le doigt montre les premières notes à qui n'a jamais joué. */
const MONTREES = 3

interface Props {
  profil: Profil
  autres: Profil[]
  onRetour: () => void
  /** La 3D ne démarre pas sur cet appareil. */
  onSecours: () => void
}

/**
 * Le jeu de guitare : on choisit une pochette, puis on pose ses doigts sur les touches quand les notes y arrivent.
 * Tout se comprend sans lire, et l'on ne perd jamais.
 */
export default function Concert({ profil, autres, onRetour, onSecours }: Props) {
  const cadre = useRef<HTMLDivElement>(null)
  const doigt = useRef<HTMLDivElement>(null)
  const monde = useRef<Concert3D | null>(null)
  const partie = useRef<Partie | null>(null)
  const lecteur = useRef<Lecteur | null>(null)
  /** Les doigts posés, et la corde de chacun. */
  const doigts = useRef(new Map<number, number>())
  const demande = useRef(0)
  /** L'heure de la dernière image : un doigt se pose souvent entre deux. */
  const derniere = useRef(0)
  const montrer = useRef(false)
  const [ecran, setEcran] = useState<Ecran>('pochettes')
  const [morceau, setMorceau] = useState<Morceau | null>(null)
  const [vue, setVue] = useState({ serie: 0, part: 0 })
  const [essai, setEssai] = useState(0)
  const ou = useRef<Ecran>('pochettes')
  const famille = useRef(autres)
  const secours = useRef(onSecours)
  const aller = (e: Ecran) => setEcran((ou.current = e))

  useMusique(null, 9)
  useEffect(() => {
    famille.current = autres
    secours.current = onSecours
  })
  useEffect(() => {
    void recordsDe(profil.id).then((liste) => (montrer.current = !liste.some((r) => r.jeu.startsWith('guitare:'))))
  }, [profil.id])

  const finir = () => {
    const p = partie.current!
    setVue({ serie: p.serie, part: p.part })
    aller('fin')
    monde.current?.fete(true)
    jouerApplaudir()
    if (!p.bonnes) return
    montrer.current = false
    noterConcert(profil.id)
    void enregistrerPartie(profil.id, 'guitare:' + morceau!.id, null, Math.round(p.part * 100), false)
  }
  const finirRef = useRef(finir)
  useEffect(() => void (finirRef.current = finir))

  useEffect(() => {
    const boite = cadre.current!
    let m: Concert3D
    try {
      m = new Concert3D(profil, famille.current)
    } catch (panne) {
      console.warn('Concert en 3D impossible', panne)
      secours.current()
      return
    }
    monde.current = m
    boite.append(m.toile)
    if (ou.current === 'fin') m.fete(true)
    let enMarche = false
    const arreter = () => {
      lecteur.current?.pause()
      doigts.current.clear()
      enMarche = false
    }
    if (import.meta.env.VITE_ROBOT) Object.assign(window, { concert: { m, partie, lecteur, ou } })
    const lacher = surveiller(m.toile, () => setEssai((n) => n + 1), () => secours.current())
    const cache = () => document.visibilityState === 'hidden' && arreter()
    document.addEventListener('visibilitychange', cache)

    const rythme = new Rythme()
    let image = 0
    let avant = performance.now()
    let entendu: Lecteur | null = null
    const boucle = (heure: number) => {
      image = requestAnimationFrame(boucle)
      // Sous les pochettes, la scène ne se voit pas : on ne la dessine plus.
      if (m.enPlace && (ou.current === 'pochettes' || ou.current === 'charge')) {
        avant = heure
        return
      }
      if (!rythme.passe(heure, m.rythme())) return
      const ecoule = Math.min(0.25, (heure - avant) / 1000)
      avant = heure
      const [l, h] = [boite.clientWidth, boite.clientHeight]
      if (!l || !h) return
      const [p, s] = [partie.current, lecteur.current]
      if (p && s && m.enPlace) {
        if (s !== entendu) [entendu, enMarche] = [s, false]
        if (ou.current === 'joue' && !enMarche) {
          enMarche = true
          s.jouer()
        }
        s.avancer(ecoule)
        derniere.current = performance.now()
        if (ou.current === 'joue') {
          if (p.avancer(s.temps).length) {
            s.ratee()
            setVue({ serie: p.serie, part: p.part })
          }
          if (p.finie && s.temps > p.notes.at(-1)!.t + p.notes.at(-1)!.longue + APRES) finirRef.current()
        }
      }
      const t = s?.temps ?? 0
      m.image(m.enPlace ? Math.min(0.05, ecoule) : 0, l, h, { t, trajet: p?.trajet ?? 3, notes: p?.notes ?? [], appuis: new Set(doigts.current.values()), ardeur: p?.ardeur ?? 0, joue: ou.current === 'joue' })
      placerDoigt(p, t)
    }
    const placerDoigt = (p: Partie | null, t: number) => {
      const d = doigt.current
      if (!d) return
      const n = p && ou.current === 'joue' && ((montrer.current && p.bonnes < MONTREES) || p.aAider) ? p.prochaine : undefined
      const reste = n ? n.t - t : 9
      const visible = !!n && reste < p!.trajet * 0.8
      d.dataset.visible = String(visible)
      if (!visible) return
      const a = m.touche(n!.voie)
      const leve = Math.min(1, Math.max(0, reste - 0.06) * 3.2)
      d.style.width = `${(a.large * 0.62).toFixed(1)}px`
      d.style.transform = `translate(${a.x.toFixed(1)}px, ${(a.y + a.large * (0.05 + leve * 0.75)).toFixed(1)}px) translate(-50%, -6%)`
    }
    image = requestAnimationFrame((t) => {
      avant = t
      boucle(t)
    })
    return () => {
      cancelAnimationFrame(image)
      document.removeEventListener('visibilitychange', cache)
      arreter()
      lacher()
      m.liberer()
      monde.current = null
    }
    // La scène ne dépend que de l'enfant ; elle se refait si iOS reprend la surface.
  }, [profil, essai])

  const ranger = () => {
    demande.current++
    lecteur.current?.liberer()
    lecteur.current = null
    partie.current = null
    doigts.current.clear()
    monde.current?.fete(false)
  }
  useEffect(() => ranger, [])

  const choisir = async (choix: Morceau) => {
    ranger()
    const moi = demande.current
    setMorceau(choix)
    aller('charge')
    const s = await Lecteur.charger(choix.id)
    if (moi !== demande.current) return s.liberer()
    commencer(choix, s)
  }
  const commencer = (choix: Morceau, s: Lecteur) => {
    partie.current = new Partie(choix, profil.niveau)
    lecteur.current = s
    setVue({ serie: 0, part: 0 })
    aller('joue')
  }
  const retour = () => {
    if (ecran === 'pochettes') return onRetour()
    ranger()
    aller('pochettes')
  }

  const poser = (e: React.PointerEvent) => {
    const [m, p, s] = [monde.current, partie.current, lecteur.current]
    if (!m || !p || !s || ecran !== 'joue') return
    const r = cadre.current!.getBoundingClientRect()
    const voie = m.voieSous(e.clientX - r.left, e.clientY - r.top)
    if (voie === null) return
    doigts.current.set(e.pointerId, voie)
    if (!p.appuyer(voie, s.temps + Math.min(0.1, (performance.now() - derniere.current) / 1000))) {
      m.touchee(voie)
      s.toc()
      return
    }
    s.bonne()
    m.bonne(voie)
    setVue({ serie: p.serie, part: p.part })
  }
  const lever = (e: React.PointerEvent) => {
    const voie = doigts.current.get(e.pointerId)
    if (voie === undefined) return
    doigts.current.delete(e.pointerId)
    if (![...doigts.current.values()].includes(voie)) partie.current?.lacher(voie)
  }

  const etoiles = etoilesDe(vue.part)
  useEffect(() => {
    if (ecran === 'fin') jouerEtoiles(etoiles, 0.45)
  }, [ecran, etoiles])
  const enJeu = ecran === 'joue' || ecran === 'fin'

  return (
    <main className="concert" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <div ref={cadre} className="cc-scene" onPointerDown={poser} onPointerUp={lever} onPointerCancel={lever} onContextMenu={(e) => e.preventDefault()} />
      <div ref={doigt} className="cc-doigt" data-visible="false"><Doigt /></div>
      {ecran === 'joue' && morceau && (
        <>
          <div className="cc-barre" role="progressbar" aria-label="Notes réussies" aria-valuenow={Math.round(vue.part * 100)}>
            <Pochette id={morceau.id} />
            <i>
              <b style={{ transform: `scaleX(${vue.part})` }} />
              {PALIERS.map((p) => <span key={p} style={{ left: `${p * 100}%` }}><Etoile pleine={vue.part >= p} /></span>)}
            </i>
          </div>
          {vue.serie >= 3 && <div key={vue.serie} className="cc-serie" aria-hidden><Flamme />{vue.serie}</div>}
        </>
      )}
      {!enJeu && (
        <div className="cc-choix">
          <div className="cc-grille">
            {MORCEAUX.map((q) => {
              const pris = ecran === 'charge' && morceau?.id === q.id
              return (
                <button key={q.id} className={'cc-pochette' + (pris ? ' prise' : '')} aria-label={q.titre} disabled={ecran === 'charge'} onClick={() => void choisir(q)}>
                  <Pochette id={q.id} />
                  <span>{Array.from({ length: q.flammes }, (_, i) => <Flamme key={i} />)}</span>
                  {pris && <i aria-hidden><svg viewBox="0 0 40 40"><path d="M8 4l28 16L8 36z" fill="#fff" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></svg></i>}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {ecran === 'fin' && morceau && (
        <>
          <div className="cc-etoiles" role="img" aria-label={`${etoiles} étoile${etoiles > 1 ? 's' : ''} sur 3`}>
            {[1, 2, 3].map((n) => <span key={n} style={{ animationDelay: `${0.25 + n * 0.45}s` }}><Etoile pleine={etoiles >= n} /></span>)}
          </div>
          <div className="cc-fin">
            <button style={{ background: '#25c46b' }} aria-label="Rejouer" onClick={() => void choisir(morceau)}>
              <svg viewBox="0 0 40 40" aria-hidden><path d="M32 12A15 15 0 1 0 35 22M33 3v10H23" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button style={{ background: '#8e6cef' }} aria-label="Choisir un autre morceau" onClick={retour}>
              <svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="17" fill="#1c1826" /><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" opacity=".4" /><circle cx="20" cy="20" r="6" fill="#ffc21f" /></svg>
            </button>
          </div>
        </>
      )}
      <header className="barre cc-haut">
        <button className="bouton-retour" onClick={retour} aria-label={ecran === 'pochettes' ? 'Retour à la maison' : 'Retour aux morceaux'}>⬅️</button>
      </header>
    </main>
  )
}
