import { useCallback, useEffect, useRef, useState } from 'react'
import { ConfirmerPoubelle } from '../../ui/Confirmer'
import type { Dessin, Profil } from '../../stockage/db'
import { enregistrerDessin, nouvelIdDessin } from '../../stockage/dessins'
import type { Coloriage } from './coloriages'
import {
  ANNULATIONS_MAX,
  COULEURS_DESSIN,
  EPAISSEURS,
  OUTILS,
  PACKS_TAMPONS,
  PINCEAUX,
  TAILLE_FEUILLE,
  type Choix,
  type Outil,
  type Pinceau,
} from './outils'
import { couleurRvb, remplir } from './remplissage'
import { retenir, retrouver, type Souvenir } from './souvenir'

interface Props {
  profil: Profil
  /** Dessin de la galerie à continuer, ou rien pour un nouveau dessin. */
  dessin?: Dessin
  coloriage?: Coloriage
  onFini: () => void
}

interface Point {
  x: number
  y: number
}

interface Zoom {
  echelle: number
  x: number
  y: number
}

const SANS_ZOOM: Zoom = { echelle: 1, x: 0, y: 0 }
const ZOOM_MAX = 5
/** L'enregistrement fige l'écran un instant : on attend que l'enfant lève la main (ms). */
const PAUSE_ENREGISTRER = 2500
/** Dans la bande des couleurs, au-delà de ce glissement (px), l'enfant fait défiler : il ne choisit pas. */
const DEFILE = 26

/** L'atelier : une feuille carrée, des outils et des couleurs, tout au doigt ou à l'Apple Pencil. */
export function Atelier({ profil, dessin, coloriage, onFini }: Props) {
  const [outil, setOutil] = useState<Outil>(coloriage ? 'pot' : 'crayon')
  const [couleur, setCouleur] = useState(COULEURS_DESSIN[0].valeur)
  // Image du dessin montrée dans la question « Tout jeter ? » (null = pas de question).
  const [apercuPoubelle, setApercuPoubelle] = useState<string | null>(null)
  const [epaisseur, setEpaisseur] = useState(EPAISSEURS[1].valeur)
  const [pinceau, setPinceau] = useState<Pinceau>(PINCEAUX[0].id)
  const [packId, setPackId] = useState(PACKS_TAMPONS[0].id)
  const [tampon, setTampon] = useState(PACKS_TAMPONS[0].tampons[0].emoji)
  const [nbAnnulations, setNbAnnulations] = useState(0)
  // Zoom de la feuille (deux doigts) : échelle et décalage en pixels de l'écran.
  const [zoom, setZoomEtat] = useState<Zoom>(SANS_ZOOM)
  const zoomRef = useRef<Zoom>(SANS_ZOOM)
  const setZoom = (z: Zoom) => {
    zoomRef.current = z
    setZoomEtat(z)
  }
  // Les doigts posés sur la feuille, et le pincement en cours.
  const doigts = useRef(new Map<number, Point>())
  const pincement = useRef<{ distance: number; milieu: Point; zoom: Zoom } | null>(null)
  // Le doigt qui vient de dessiner ou tamponner : si un 2e doigt arrive juste après, c'était un zoom, on efface ce geste.
  const premierDoigt = useRef<{ id: number; annulable: boolean; quand: number } | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const traits = useRef<Uint8Array | null>(null)
  const annulations = useRef<Souvenir[]>([])
  /** Le dessin à continuer est affiché : avant, un trait serait recouvert. */
  const charge = useRef(!dessin)
  // `reste` : chemin parcouru depuis le dernier cœur, pois ou bulle posé (pour les espacer).
  const trace = useRef<{ id: number; dernier: Point; avant: Point; teinte: number; reste: number } | null>(null)
  const crayonVu = useRef(false)

  // Enregistrement automatique dans la galerie, un instant après chaque geste.
  const fiche = useRef<Dessin | null>(dessin ?? null)
  const aEnregistrer = useRef(false)
  const minuterie = useRef<number | undefined>(undefined)

  const contexte = () => canvasRef.current!.getContext('2d', { willReadFrequently: true })!

  const enregistrer = useCallback(() => {
    window.clearTimeout(minuterie.current)
    if (!aEnregistrer.current || !canvasRef.current) return
    aEnregistrer.current = false
    const maintenant = Date.now()
    const f: Dessin = {
      id: fiche.current?.id ?? nouvelIdDessin(),
      profilId: profil.id,
      coloriage: coloriage?.id,
      peinture: canvasRef.current.toDataURL('image/png'),
      cree: fiche.current?.cree ?? maintenant,
      modifie: maintenant,
    }
    fiche.current = f
    void enregistrerDessin(f)
  }, [profil.id, coloriage?.id])

  const geste = () => {
    aEnregistrer.current = true
    window.clearTimeout(minuterie.current)
    minuterie.current = window.setTimeout(enregistrer, PAUSE_ENREGISTRER)
  }
  /** L'enfant touche encore l'écran : l'enregistrement attend la prochaine pause. */
  const repousser = () => {
    if (aEnregistrer.current) geste()
  }

  // Chargement : dessin à continuer et traits du coloriage (pour le pot de peinture).
  useEffect(() => {
    if (dessin) {
      const img = new Image()
      img.onload = () => {
        if (!canvasRef.current || charge.current) return
        contexte().drawImage(img, 0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
        charge.current = true
      }
      // Illisible : on dessine sur une feuille neuve, sans toucher à l'ancien dessin.
      img.onerror = () => {
        fiche.current = null
        charge.current = true
      }
      img.src = dessin.peinture
    }
    if (coloriage) {
      const img = new Image()
      img.onload = () => {
        const c = document.createElement('canvas')
        c.width = c.height = TAILLE_FEUILLE
        const cx = c.getContext('2d', { willReadFrequently: true })!
        cx.drawImage(img, 0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
        const pixels = cx.getImageData(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE).data
        const masque = new Uint8Array(TAILLE_FEUILLE * TAILLE_FEUILLE)
        for (let i = 0; i < masque.length; i++) masque[i] = pixels[i * 4 + 3]
        traits.current = masque
      }
      img.src = coloriage.url
    }
    return () => enregistrer()
  }, [dessin, coloriage, enregistrer])

  // L'app passe en arrière-plan (bouton principal, autre app) : on enregistre tout de suite.
  useEffect(() => {
    const cache = () => document.visibilityState === 'hidden' && enregistrer()
    document.addEventListener('visibilitychange', cache)
    return () => document.removeEventListener('visibilitychange', cache)
  }, [enregistrer])

  const memoriser = (avant = contexte().getImageData(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)) => {
    const pile = annulations.current
    pile.push(retenir(avant))
    if (pile.length > ANNULATIONS_MAX) pile.shift()
    setNbAnnulations(pile.length)
  }

  const annuler = () => {
    const image = annulations.current.pop()
    setNbAnnulations(annulations.current.length)
    if (!image) return
    contexte().putImageData(retrouver(image), 0, 0)
    geste()
  }

  const toutEffacer = () => {
    memoriser()
    charge.current = true // l'ancien dessin ne revient pas par-dessus
    contexte().clearRect(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
    geste()
  }

  const position = (e: PointerEvent | React.PointerEvent): Point => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * TAILLE_FEUILLE, y: ((e.clientY - r.top) / r.height) * TAILLE_FEUILLE }
  }

  const largeur = (e: PointerEvent | React.PointerEvent) => {
    // Quand on a zoomé, le trait est plus fin pour les détails.
    const base = (outil === 'gomme' ? epaisseur * 1.6 : epaisseur) / zoomRef.current.echelle
    // Apple Pencil : appuyer plus fort fait un trait plus épais.
    return e.pointerType === 'pen' && e.pressure > 0 ? base * (0.45 + e.pressure * 1.1) : base
  }

  const segment = (de: Point, a: Point, l: number) => {
    const cx = contexte()
    cx.globalCompositeOperation = outil === 'gomme' ? 'destination-out' : 'source-over'
    cx.lineCap = cx.lineJoin = 'round'
    const t = trace.current
    if (outil === 'magie' && t) {
      // Chaque pinceau magique change de couleur ou de forme le long du trait.
      const d = Math.hypot(a.x - de.x, a.y - de.y)
      t.teinte = (t.teinte + d * 0.35) % 360
      // Pose un motif tous les `pas` pixels de trait (et tout de suite au premier toucher).
      const semer = (pas: number, poser: () => void) => {
        t.reste += d
        if (t.reste >= pas) {
          t.reste = 0
          poser()
        }
      }
      if (pinceau === 'arcenciel') {
        trait(cx, de, a, l, `hsl(${t.teinte} 90% 55%)`)
      } else if (pinceau === 'paillettes') {
        paillettes(cx, a, l, couleur)
      } else if (pinceau === 'bombe') {
        bombe(cx, a, l, couleur)
      } else if (pinceau === 'bulles') {
        semer(l * 0.9 + 14, () => bulle(cx, a, l, couleur))
      } else if (pinceau === 'coeurs') {
        semer(l * 1.5 + 24, () => coeur(cx, a, l * 0.8 + 14, couleur))
      } else if (pinceau === 'pois') {
        semer(l * 1.6 + 10, () => trait(cx, a, a, l, couleur))
      } else if (pinceau === 'confettis') {
        semer(l * 0.35 + 8, () => confetti(cx, a, l))
      } else if (pinceau === 'miroir') {
        // Le même trait, retourné de l'autre côté de la feuille, comme les ailes d'un papillon.
        const m = (p: Point) => ({ x: TAILLE_FEUILLE - p.x, y: p.y })
        trait(cx, de, a, l, couleur)
        trait(cx, m(de), m(a), l, couleur)
      } else {
        cx.shadowColor = couleur
        cx.shadowBlur = l * 0.9
        trait(cx, de, a, l * 0.8, couleur)
        cx.shadowBlur = 0
        // Le cœur blanc reprend aussi le morceau précédent, sinon il paraît en pointillés.
        trait(cx, t.avant, de, l * 0.3, '#ffffff')
        trait(cx, de, a, l * 0.3, '#ffffff')
      }
      return
    }
    trait(cx, de, a, l, couleur)
    cx.globalCompositeOperation = 'source-over'
  }

  const feuilleRef = useRef<HTMLDivElement>(null)

  /** Deux doigts : agrandir, rétrécir et déplacer la feuille. */
  const suivrePincement = () => {
    const pi = pincement.current
    const feuille = feuilleRef.current
    if (!pi || !feuille || doigts.current.size < 2) return
    const [a, b] = [...doigts.current.values()]
    const distance = Math.hypot(a.x - b.x, a.y - b.y)
    const milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const echelle = Math.min(ZOOM_MAX, Math.max(1, (pi.zoom.echelle * distance) / pi.distance))
    // Le coin de la feuille sans zoom, à l'écran (offsetLeft/offsetTop ne tiennent pas compte du zoom).
    const zone = feuille.offsetParent!.getBoundingClientRect()
    const coin = { x: zone.left + feuille.offsetLeft, y: zone.top + feuille.offsetTop }
    const largeurFeuille = feuille.offsetWidth
    // Le point de la feuille qui était sous les doigts au départ reste sous les doigts.
    const fx = (pi.milieu.x - coin.x - pi.zoom.x) / pi.zoom.echelle
    const fy = (pi.milieu.y - coin.y - pi.zoom.y) / pi.zoom.echelle
    const borne = (v: number) => Math.min(0, Math.max(largeurFeuille * (1 - echelle), v))
    setZoom({ echelle, x: borne(milieu.x - coin.x - fx * echelle), y: borne(milieu.y - coin.y - fy * echelle) })
  }

  const appui = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      e.currentTarget.setPointerCapture(e.pointerId)
      if (doigts.current.size === 2) {
        // Un 2e doigt : c'est un zoom. Le trait ou le tampon du 1er doigt est retiré.
        const premier = premierDoigt.current
        if (premier?.annulable && doigts.current.has(premier.id) && performance.now() - premier.quand < 600) annuler()
        premierDoigt.current = null
        trace.current = null
        const [a, b] = [...doigts.current.values()]
        pincement.current = {
          distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
          milieu: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
          zoom: zoomRef.current,
        }
        return
      }
      if (doigts.current.size > 2 || pincement.current) return
    }
    if (e.pointerType === 'pen') crayonVu.current = true
    // Avec l'Apple Pencil, la main posée sur l'écran est ignorée.
    if (e.pointerType === 'touch' && crayonVu.current) return
    // Un seul doigt à la fois, et jamais avant que la feuille soit prête (l'ancien dessin, les traits du coloriage).
    if (trace.current || !charge.current || (outil === 'pot' && coloriage && !traits.current)) return
    const p = position(e)

    if (outil === 'pot') {
      const cx = contexte()
      const image = cx.getImageData(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
      const avant = new ImageData(new Uint8ClampedArray(image.data), TAILLE_FEUILLE, TAILLE_FEUILLE)
      if (remplir(image, traits.current, p.x, p.y, couleurRvb(couleur))) {
        premierDoigt.current = { id: e.pointerId, annulable: e.pointerType === 'touch', quand: performance.now() }
        memoriser(avant)
        cx.putImageData(image, 0, 0)
        geste()
      }
      return
    }

    memoriser()
    premierDoigt.current = { id: e.pointerId, annulable: e.pointerType === 'touch', quand: performance.now() }
    if (outil === 'tampon') {
      const cx = contexte()
      const taille = epaisseur * 2.4 + 70
      cx.font = `${taille}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
      cx.textAlign = 'center'
      cx.textBaseline = 'middle'
      cx.fillText(tampon, p.x, p.y)
      geste()
      return
    }

    e.currentTarget.setPointerCapture(e.pointerId)
    trace.current = { id: e.pointerId, dernier: p, avant: p, teinte: Math.random() * 360, reste: Infinity }
    segment(p, p, largeur(e))
  }

  const mouvement = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (doigts.current.has(e.pointerId)) {
      doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pincement.current) return suivrePincement()
    }
    const t = trace.current
    if (!t || t.id !== e.pointerId) return
    // Les points intermédiaires rendent le trait bien lisse, surtout au crayon.
    const evenements = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const ev of evenements.length ? evenements : [e.nativeEvent]) {
      const p = position(ev)
      segment(t.dernier, p, largeur(ev))
      t.avant = t.dernier
      t.dernier = p
    }
  }

  const relache = (e: React.PointerEvent<HTMLCanvasElement>) => {
    doigts.current.delete(e.pointerId)
    // Le zoom se termine quand tous les doigts sont levés (le doigt qui reste ne dessine pas).
    if (pincement.current && doigts.current.size === 0) pincement.current = null
    if (premierDoigt.current?.id === e.pointerId) premierDoigt.current = null
    if (trace.current?.id !== e.pointerId) return
    trace.current = null
    geste()
  }

  // Bande qui défile : le choix est fait dès que le doigt se pose, et rendu si le doigt fait défiler.
  // (iOS annule l'appui au moindre glissement de côté : attendre le clic ne marche pas ici.)
  const essai = useRef<{ x: number; defile: number; rendre: () => void } | null>(null)
  const rubanRef = useRef<HTMLDivElement>(null)
  const essayer = (choisir: () => void) => ({
    onClick: choisir,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') return
      essai.current = {
        x: e.clientX,
        defile: rubanRef.current!.scrollLeft,
        rendre: () => {
          setCouleur(couleur)
          setTampon(tampon)
          setOutil(outil)
        },
      }
      choisir()
    },
  })
  const finEssai = (rendre: boolean) => {
    if (rendre) essai.current?.rendre()
    essai.current = null
  }

  return (
    <main className="atelier" style={{ '--couleur': profil.couleur, '--encre': couleur } as React.CSSProperties} onPointerDownCapture={repousser}>
      <nav className="atelier-outils">
        <button
          className="bouton-atelier"
          data-retour
          aria-label="Ranger le dessin dans ma galerie"
          onClick={() => {
            // On sort toujours, même si l'enregistrement échoue (appareil plein…).
            try {
              enregistrer()
            } finally {
              onFini()
            }
          }}
        >
          ⬅️
        </button>
        <button className="bouton-atelier" aria-label="Annuler" disabled={nbAnnulations === 0} onClick={annuler}>
          ↩️
        </button>
        {OUTILS.map((o) => (
          <button
            key={o.id}
            className={'bouton-atelier outil' + (o.id === outil ? ' choisi' : '')}
            aria-label={o.nom}
            aria-pressed={o.id === outil}
            {...desAppui(() => setOutil(o.id))}
          >
            <span aria-hidden>
              {o.id === 'tampon' ? tampon : o.id === 'magie' ? PINCEAUX.find((x) => x.id === pinceau)!.icone : o.icone}
            </span>
          </button>
        ))}
      </nav>

      <div className="atelier-zone">
        <div
          ref={feuilleRef}
          className="feuille"
          style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.echelle})` }}
        >
          <canvas
            ref={canvasRef}
            width={TAILLE_FEUILLE}
            height={TAILLE_FEUILLE}
            onPointerDown={appui}
            onPointerMove={mouvement}
            onPointerUp={relache}
            onPointerCancel={relache}
            onLostPointerCapture={relache}
          />
          {coloriage && <img className="feuille-traits" src={coloriage.url} alt="" draggable={false} />}
        </div>
        {zoom.echelle > 1 && (
          <button className="bouton-atelier zoom-normal" aria-label="Revenir à la taille normale" onClick={() => setZoom(SANS_ZOOM)}>
            🔍
          </button>
        )}
      </div>

      <div className="atelier-palette">
        {EPAISSEURS.map((ep) => (
          <button
            key={ep.valeur}
            className={'bouton-atelier epaisseur' + (ep.valeur === epaisseur ? ' choisi' : '')}
            aria-label={ep.nom}
            aria-pressed={ep.valeur === epaisseur}
            {...desAppui(() => setEpaisseur(ep.valeur))}
          >
            <span className="point" style={{ '--t': (0.15 + ep.valeur / 130).toFixed(2) } as React.CSSProperties} />
          </button>
        ))}
        <button className="bouton-atelier" aria-label="Tout effacer" onClick={() => setApercuPoubelle(canvasRef.current!.toDataURL())}>
          🗑️
        </button>
        {outil === 'magie' && (
          <div className="sous-rangee">
            {PINCEAUX.map((x) => (
              <BoutonChoix key={x.id} choix={x} choisi={x.id === pinceau} onChoisir={() => setPinceau(x.id)} />
            ))}
          </div>
        )}
        {outil === 'tampon' && (
          <div className="sous-rangee">
            {PACKS_TAMPONS.map((x) => (
              <BoutonChoix key={x.id} choix={x} choisi={x.id === packId}
                onChoisir={() => {
                  setPackId(x.id)
                  setTampon(x.tampons[0].emoji)
                }} />
            ))}
          </div>
        )}
        <div
          className="ruban"
          ref={rubanRef}
          onScroll={(e) => {
            const a = essai.current
            if (a && Math.abs(e.currentTarget.scrollLeft - a.defile) > DEFILE) finEssai(true)
          }}
          onTouchEnd={(e) => {
            const a = essai.current
            if (a) finEssai(Math.abs(e.changedTouches[0].clientX - a.x) > DEFILE)
          }}
          onTouchCancel={() => finEssai(false)}
        >
        {outil === 'tampon'
          ? PACKS_TAMPONS.find((x) => x.id === packId)!.tampons.map((t) => (
              <button
                key={t.emoji}
                className={'bouton-atelier tampon' + (t.emoji === tampon ? ' choisi' : '')}
                aria-label={t.nom}
                aria-pressed={t.emoji === tampon}
                {...essayer(() => setTampon(t.emoji))}
              >
                {t.emoji}
              </button>
            ))
          : COULEURS_DESSIN.map((c) => (
              <button
                key={c.valeur}
                className={'bouton-atelier couleur' + (c.valeur === couleur ? ' choisi' : '')}
                style={{ background: c.valeur }}
                aria-label={c.nom}
                aria-pressed={c.valeur === couleur}
                {...essayer(() => {
                  setCouleur(c.valeur)
                  if (outil === 'gomme') setOutil('crayon')
                })}
              />
            ))}
        </div>
      </div>
      {apercuPoubelle && (
        <ConfirmerPoubelle
          question="Tout effacer ?"
          apercu={
            <div className="apercu-poubelle">
              <img src={apercuPoubelle} alt="" />
              {coloriage && <img src={coloriage.url} alt="" />}
            </div>
          }
          onOui={() => {
            toutEffacer()
            setApercuPoubelle(null)
          }}
          onNon={() => setApercuPoubelle(null)}
        />
      )}
    </main>
  )
}

/** Un choix (outil, taille, pinceau) répond dès que le doigt se pose, sans attendre le clic qu'iOS oublie parfois. */
function desAppui(choisir: () => void) {
  return {
    onClick: choisir,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') choisir()
    },
  }
}

function trait(cx: CanvasRenderingContext2D, de: Point, a: Point, l: number, couleur: string) {
  cx.strokeStyle = cx.fillStyle = couleur
  cx.lineWidth = l
  cx.beginPath()
  if (de.x === a.x && de.y === a.y) {
    cx.arc(a.x, a.y, l / 2, 0, Math.PI * 2)
    cx.fill()
  } else {
    cx.moveTo(de.x, de.y)
    cx.lineTo(a.x, a.y)
    cx.stroke()
  }
}

/** Petites étoiles scintillantes semées autour du doigt. */
function paillettes(cx: CanvasRenderingContext2D, p: Point, l: number, couleur: string) {
  const nb = 2 + Math.round(l / 20)
  for (let i = 0; i < nb; i++) {
    const angle = Math.random() * Math.PI * 2
    const r = Math.random() * l * 1.2
    const x = p.x + Math.cos(angle) * r
    const y = p.y + Math.sin(angle) * r
    const t = 3 + Math.random() * (l / 5 + 4)
    cx.fillStyle = Math.random() < 0.5 ? couleur : `hsl(${Math.random() * 360} 95% 65%)`
    cx.beginPath()
    cx.moveTo(x, y - t)
    cx.quadraticCurveTo(x, y, x + t, y)
    cx.quadraticCurveTo(x, y, x, y + t)
    cx.quadraticCurveTo(x, y, x - t, y)
    cx.quadraticCurveTo(x, y, x, y - t)
    cx.fill()
  }
}

/** Peinture en bombe : une pluie de petits points autour du doigt. */
function bombe(cx: CanvasRenderingContext2D, p: Point, l: number, couleur: string) {
  const rayon = l * 0.9 + 12
  cx.fillStyle = couleur
  for (let i = 0; i < 10 + l / 2; i++) {
    const angle = Math.random() * Math.PI * 2
    // Plus de points au centre qu'au bord.
    const r = rayon * Math.sqrt(Math.random()) * Math.random() ** 0.3
    cx.beginPath()
    cx.arc(p.x + Math.cos(angle) * r, p.y + Math.sin(angle) * r, 1 + Math.random() * 1.8, 0, Math.PI * 2)
    cx.fill()
  }
}

/** Une bulle de savon : un rond transparent avec un reflet. */
function bulle(cx: CanvasRenderingContext2D, p: Point, l: number, couleur: string) {
  const r = (l * 0.5 + 10) * (0.7 + Math.random() * 0.6)
  const x = p.x + (Math.random() - 0.5) * l
  const y = p.y + (Math.random() - 0.5) * l
  cx.save()
  cx.globalAlpha = 0.25
  cx.fillStyle = couleur
  cx.beginPath()
  cx.arc(x, y, r, 0, Math.PI * 2)
  cx.fill()
  cx.globalAlpha = 1
  cx.strokeStyle = couleur
  cx.lineWidth = Math.max(2, r / 7)
  cx.stroke()
  cx.fillStyle = '#ffffff'
  cx.beginPath()
  cx.ellipse(x - r * 0.4, y - r * 0.4, r * 0.22, r * 0.13, -Math.PI / 4, 0, Math.PI * 2)
  cx.fill()
  cx.restore()
}

/** Un cœur plein, un peu penché au hasard. */
function coeur(cx: CanvasRenderingContext2D, p: Point, t: number, couleur: string) {
  cx.save()
  cx.translate(p.x, p.y)
  cx.rotate((Math.random() - 0.5) * 0.6)
  cx.scale(t / 2, t / 2)
  cx.fillStyle = couleur
  cx.beginPath()
  cx.moveTo(0, 0.7)
  cx.bezierCurveTo(-1.2, -0.1, -0.6, -1.1, 0, -0.45)
  cx.bezierCurveTo(0.6, -1.1, 1.2, -0.1, 0, 0.7)
  cx.fill()
  cx.restore()
}

/** Des petits rectangles de toutes les couleurs, comme à une fête. */
function confetti(cx: CanvasRenderingContext2D, p: Point, l: number) {
  for (let i = 0; i < 2; i++) {
    cx.save()
    cx.translate(p.x + (Math.random() - 0.5) * l * 1.6, p.y + (Math.random() - 0.5) * l * 1.6)
    cx.rotate(Math.random() * Math.PI)
    cx.fillStyle = `hsl(${Math.floor(Math.random() * 12) * 30} 90% 58%)`
    const t = l / 6 + 6
    cx.fillRect(-t, -t / 2.5, t * 2, t / 1.25)
    cx.restore()
  }
}

interface BoutonChoixProps {
  choix: Choix
  choisi: boolean
  onChoisir: () => void
}

/** Un pinceau magique ou une boîte de tampons. */
function BoutonChoix({ choix, choisi, onChoisir }: BoutonChoixProps) {
  return (
    <button
      className={'bouton-atelier achat' + (choisi ? ' choisi' : '')}
      aria-label={choix.nom}
      aria-pressed={choisi}
      {...desAppui(onChoisir)}
    >
      <span aria-hidden>{choix.icone}</span>
    </button>
  )
}
