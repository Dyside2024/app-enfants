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
  type Achat,
  type Outil,
  type Pinceau,
} from './outils'
import { couleurRvb, remplir } from './remplissage'

interface Props {
  profil: Profil
  /** Dessin de la galerie à continuer, ou rien pour un nouveau dessin. */
  dessin?: Dessin
  coloriage?: Coloriage
  onFini: () => void
  /** Vrai si l'enfant possède cet outil (pinceau magique, pack de tampons). Tout est ouvert par défaut. */
  estDebloque?: (achat: Achat) => boolean
  /** L'enfant touche un outil fermé par un cadenas : proposer de le débloquer avec ses étoiles. */
  onDemanderDeblocage?: (achat: Achat) => void
}

const OUVERT = () => true

interface Point {
  x: number
  y: number
}

/** L'atelier : une feuille carrée, des outils et des couleurs, tout au doigt ou à l'Apple Pencil. */
export function Atelier({ profil, dessin, coloriage, onFini, estDebloque = OUVERT, onDemanderDeblocage }: Props) {
  const [outil, setOutil] = useState<Outil>(coloriage ? 'pot' : 'crayon')
  const [couleur, setCouleur] = useState(COULEURS_DESSIN[0].valeur)
  // Image du dessin montrée dans la question « Tout jeter ? » (null = pas de question).
  const [apercuPoubelle, setApercuPoubelle] = useState<string | null>(null)
  const [epaisseur, setEpaisseur] = useState(EPAISSEURS[1].valeur)
  const [pinceau, setPinceau] = useState<Pinceau>(PINCEAUX[0].id)
  const [packId, setPackId] = useState(PACKS_TAMPONS[0].id)
  const [tampon, setTampon] = useState(PACKS_TAMPONS[0].tampons[0].emoji)
  const [nbAnnulations, setNbAnnulations] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const traits = useRef<Uint8Array | null>(null)
  const annulations = useRef<ImageData[]>([])
  const trace = useRef<{ id: number; dernier: Point; avant: Point; teinte: number } | null>(null)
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
    minuterie.current = window.setTimeout(enregistrer, 800)
  }

  // Chargement : dessin à continuer et traits du coloriage (pour le pot de peinture).
  useEffect(() => {
    if (dessin) {
      const img = new Image()
      img.onload = () => contexte().drawImage(img, 0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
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

  const memoriser = () => {
    const pile = annulations.current
    pile.push(contexte().getImageData(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE))
    if (pile.length > ANNULATIONS_MAX) pile.shift()
    setNbAnnulations(pile.length)
  }

  const annuler = () => {
    const image = annulations.current.pop()
    setNbAnnulations(annulations.current.length)
    if (!image) return
    contexte().putImageData(image, 0, 0)
    geste()
  }

  const toutEffacer = () => {
    memoriser()
    contexte().clearRect(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
    geste()
  }

  const position = (e: PointerEvent | React.PointerEvent): Point => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * TAILLE_FEUILLE, y: ((e.clientY - r.top) / r.height) * TAILLE_FEUILLE }
  }

  const largeur = (e: PointerEvent | React.PointerEvent) => {
    const base = outil === 'gomme' ? epaisseur * 1.6 : epaisseur
    // Apple Pencil : appuyer plus fort fait un trait plus épais.
    return e.pointerType === 'pen' && e.pressure > 0 ? base * (0.45 + e.pressure * 1.1) : base
  }

  const segment = (de: Point, a: Point, l: number) => {
    const cx = contexte()
    cx.globalCompositeOperation = outil === 'gomme' ? 'destination-out' : 'source-over'
    cx.lineCap = cx.lineJoin = 'round'
    const t = trace.current
    if (outil === 'magie' && t && estDebloque(PINCEAUX.find((x) => x.id === pinceau)!)) {
      // Chaque pinceau magique change de couleur ou de forme le long du trait.
      t.teinte = (t.teinte + Math.hypot(a.x - de.x, a.y - de.y) * 0.35) % 360
      if (pinceau === 'arcenciel') {
        trait(cx, de, a, l, `hsl(${t.teinte} 90% 55%)`)
      } else if (pinceau === 'paillettes') {
        paillettes(cx, a, l, couleur)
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

  const appui = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'pen') crayonVu.current = true
    // Avec l'Apple Pencil, la main posée sur l'écran est ignorée.
    if (e.pointerType === 'touch' && crayonVu.current) return
    // Un seul doigt à la fois.
    if (trace.current) return
    const p = position(e)

    if (outil === 'pot') {
      const cx = contexte()
      const image = cx.getImageData(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE)
      const avant = new ImageData(new Uint8ClampedArray(image.data), TAILLE_FEUILLE, TAILLE_FEUILLE)
      if (remplir(image, traits.current, p.x, p.y, couleurRvb(couleur))) {
        annulations.current.push(avant)
        if (annulations.current.length > ANNULATIONS_MAX) annulations.current.shift()
        setNbAnnulations(annulations.current.length)
        cx.putImageData(image, 0, 0)
        geste()
      }
      return
    }

    memoriser()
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
    trace.current = { id: e.pointerId, dernier: p, avant: p, teinte: Math.random() * 360 }
    segment(p, p, largeur(e))
  }

  const mouvement = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
    if (trace.current?.id !== e.pointerId) return
    trace.current = null
    geste()
  }

  const choisirOutil = (o: (typeof OUTILS)[number]) => {
    setOutil(o.id)
  }

  return (
    <main className="atelier" style={{ '--couleur': profil.couleur, '--encre': couleur } as React.CSSProperties}>
      <nav className="atelier-outils">
        <button
          className="bouton-atelier"
          aria-label="Ranger le dessin dans ma galerie"
          onClick={() => {
            enregistrer()
            onFini()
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
            onClick={() => choisirOutil(o)}
          >
            <span aria-hidden>
              {o.id === 'tampon' ? tampon : o.id === 'magie' ? PINCEAUX.find((x) => x.id === pinceau)!.icone : o.icone}
            </span>
          </button>
        ))}
      </nav>

      <div className="atelier-zone">
        <div className="feuille">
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
      </div>

      <div className="atelier-palette">
        {EPAISSEURS.map((ep) => (
          <button
            key={ep.valeur}
            className={'bouton-atelier epaisseur' + (ep.valeur === epaisseur ? ' choisi' : '')}
            aria-label={ep.nom}
            aria-pressed={ep.valeur === epaisseur}
            onClick={() => {
              setEpaisseur(ep.valeur)
            }}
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
              <BoutonAchat key={x.id} achat={x} choisi={x.id === pinceau} ouvert={estDebloque(x)}
                onChoisir={() => setPinceau(x.id)} onDemander={onDemanderDeblocage} />
            ))}
          </div>
        )}
        {outil === 'tampon' && (
          <div className="sous-rangee">
            {PACKS_TAMPONS.map((x) => (
              <BoutonAchat key={x.id} achat={x} choisi={x.id === packId} ouvert={estDebloque(x)}
                onChoisir={() => {
                  setPackId(x.id)
                  setTampon(x.tampons[0].emoji)
                }}
                onDemander={onDemanderDeblocage} />
            ))}
          </div>
        )}
        {outil === 'tampon'
          ? PACKS_TAMPONS.find((x) => x.id === packId)!.tampons.map((t) => (
              <button
                key={t.emoji}
                className={'bouton-atelier tampon' + (t.emoji === tampon ? ' choisi' : '')}
                aria-label={t.nom}
                aria-pressed={t.emoji === tampon}
                onClick={() => setTampon(t.emoji)}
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
                onClick={() => {
                  setCouleur(c.valeur)
                  if (outil === 'gomme') setOutil('crayon')
                }}
              />
            ))}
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

interface BoutonAchatProps {
  achat: Achat
  choisi: boolean
  ouvert: boolean
  onChoisir: () => void
  onDemander?: (achat: Achat) => void
}

/** Un pinceau ou un pack de tampons, avec un cadenas tant qu'il n'est pas débloqué. */
function BoutonAchat({ achat, choisi, ouvert, onChoisir, onDemander }: BoutonAchatProps) {
  return (
    <button
      className={'bouton-atelier achat' + (choisi && ouvert ? ' choisi' : '') + (ouvert ? '' : ' ferme')}
      aria-label={ouvert ? achat.nom : `${achat.nom}, fermé`}
      aria-pressed={choisi && ouvert}
      onClick={() => (ouvert ? onChoisir() : onDemander?.(achat))}
    >
      <span aria-hidden>{achat.icone}</span>
      {!ouvert && <span className="cadenas-dessin" aria-hidden>🔒</span>}
    </button>
  )
}
