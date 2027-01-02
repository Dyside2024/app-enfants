import { useEffect, useRef, useState } from 'react'
import { Dessin as DessinAnimal } from '../animaux/Dessin'
import { ouvrirEcran } from '../animaux/ecrans'
import { HABITANT } from './famille/coinsAnimaux'
import { aCarnet, nombre, plein, TOTAL } from '../animaux/etat'
import { useMoment } from '../app/moment'
import { ESPACES, type Espace } from '../modules/espaces'
import { Cadeau, Verrou } from '../personnage/Cadeau'
import { aMontrer, ajouterNeuf, neufs, servi } from '../personnage/neufs'
import { souhait, souhaiter } from '../personnage/souhait'
import { avecCadeau, garderPortes, prochainCadeau, vetementDe, type Moyen } from '../personnage/verrous'
import { allure } from '../personnage/tenue'
import type { Profil } from '../stockage/db'
import { Rythme } from '../rendu/rythme'
import { jouerPop } from '../ui/bruitages'
import { Dessus } from '../ui/dessus'
import { toucherServi } from '../ui/toucherSur'
import { Etiquette, poserRencontre } from '../ui/Etiquette'
import { NOMS as PROCHES, type ProcheId } from '../mondes/personnages/proches'
import { BulleParler, Choix, Dessin } from './Bulles'
import { GESTES_BALLES } from './coins'
import type { Rencontre } from './famille/famille'
import { Icone } from './icones'
import type { Tenu } from './jouets/jouets'
import { Miroir, Xylophone } from './jouets/Panneaux'
import { garderPlace, placeDe } from './memoire'
import { MiniJeu } from './minijeux/MiniJeu'
import type { Vue } from './minijeux/partie'
import { Appartement3D, type Panneau } from './monde'
import { ACCES, coinsDe, type Acces, type AccesId, type Coin, type CoinId } from './plan'
import { CarteQuete } from './quetes/Quete'
import type { Quete } from './quetes/catalogue'
import type { VueQuete } from './quetes/quetes'
import { surveiller } from '../rendu/reprise'
import './appartement.css'

interface Props {
  profil: Profil
  /** Les autres enfants de la maison : ils sont là aussi. */
  autres: Profil[]
  onOuvrir: (espace: Espace) => void
  onHabiller: () => void
  /** Jouer sur la guitare de Papa. */
  onConcert: () => void
  /** Un cadeau gagné, ou un vêtement gagné mis tout de suite. */
  onModifier: (profil: Profil) => void
  /** L'enfant ouvre la porte d'entrée pour sortir. */
  onSortir: () => void
  onChangerProfil: () => void
  /** La 3D ne démarre pas sur cet appareil : on montre l'ancien menu. */
  onSecours: () => void
}

type BulleId = AccesId | CoinId
const NOMS: Record<BulleId, string> = {
  table: 'Me mettre à table', sauter: 'Sauter sur le lit', dents: 'Me laver les dents', bain: 'Prendre mon bain', balles: 'Sauter dans la piscine à balles', lit: 'Me coucher dans mon lit', fenetre: 'Regarder par la fenêtre', guitare: 'Jouer de la guitare', animaux: 'Choisir mon animal',
  histoires: 'Histoires', jeux: 'Jeux', dessin: 'Dessin', devoirs: 'Devoirs', habiller: "M'habiller", sortir: 'Sortir',
}
const GENS: Record<string, string> = { papa: 'Papa', maman: 'Maman', alma: 'Alma' }
/** Un petit toucher, et non une marche : durée (ms) et écart (px) au plus. Un enfant appuie longtemps, et son doigt glisse. */
const TOUCHER = { duree: 900, ecart: 26 }
/** En dessous, un doigt qui tremble ne change pas la marche (px). */
const TREMBLE = 14

/** Un cadeau gagné mais pas encore ouvert : il attend, même si l'on est sorti entre-temps. */
const aOuvrir = new Map<string, string>()
/** Tous les tant de cadeaux, une pluie de balles en plus. */
const PLUIE = 5

/**
 * Chez nous : l'enfant se promène dans l'appartement et ouvre ses espaces en allant vers les vrais objets.
 * Doigt gardé appuyé : il marche vers le doigt. Tout se comprend sans lire.
 */
export default function Appartement({ profil, autres, onOuvrir, onHabiller, onConcert, onModifier, onSortir, onChangerProfil, onSecours }: Props) {
  const moment = useMoment()
  const cadre = useRef<HTMLDivElement>(null)
  const monde = useRef<Appartement3D | null>(null)
  const bulles = useRef(new Map<BulleId, HTMLButtonElement>())
  const doigt = useRef<{ id: number; x: number; y: number; depart: [number, number]; debut: number; bouge: boolean; cible: (() => void) | null } | null>(null)
  const [proche, setProche] = useState<BulleId | null>(null)
  /** Augmente quand iOS nous a repris la surface 3D : on la refait. */
  const [essai, setEssai] = useState(0)
  /** Celui avec qui l'enfant est : son nom s'affiche. */
  const [avec, setAvec] = useState<string | null>(null)
  const [rencontre, setRencontre] = useState<Rencontre | null>(null)
  /** Le coin où l'enfant est occupé (lit, lavabo, baignoire). */
  const [coin, setCoin] = useState<CoinId | null>(null)
  /** Le jouet qu'il tient, le petit jeu en cours, et l'objet regardé de près. */
  const [tenu, setTenu] = useState<Tenu | null>(null)
  const [mini, setMini] = useState<Vue | null>(null)
  const [panneau, setPanneau] = useState<Panneau | null>(null)
  const [voisin, setVoisin] = useState<string | null>(null)
  const [quete, setQuete] = useState<VueQuete | null>(null)
  const [cadeau, setCadeau] = useState(() => aOuvrir.get(profil.id) ?? null)
  /** Un cadeau verrouillé, touché : on montre comment l'ouvrir. */
  const [verrou, setVerrou] = useState<string | null>(null)
  /** Quelqu'un sonne à la porte. */
  const [sonne, setSonne] = useState(false)
  const choix = useRef<HTMLDivElement>(null)
  const parler = useRef<HTMLButtonElement>(null)
  const nomAnimal = (qui: string) => profil.animaux?.find((a) => HABITANT + a.id === qui)?.nom
  const etiquette = useRef<HTMLDivElement>(null)
  const secours = useRef(onSecours)
  const concert = useRef(onConcert)
  const famille = useRef(autres)
  const premierMoment = useRef(moment)
  const moi = useRef(profil)
  const modifier = useRef(onModifier)
  /** Un cadeau de plus, une empreinte ou un collier ne refont pas l'appartement ; une nouvelle tenue, si. */
  const apparence = JSON.stringify({ ...profil, cadeaux: undefined, animal: undefined, animaux: undefined, suiveur: undefined, empreintes: undefined, quetesAnimal: undefined, modifie: undefined })
  /** Son frère ou sa sœur s'est changé sur un autre appareil : on le voit dès que l'enfant n'est occupé à rien. */
  const freres = allure(autres)
  const [freresVus, setFreresVus] = useState(freres)
  if (freres !== freresVus && !rencontre && !coin && !mini && !tenu && !panneau && !cadeau) setFreresVus(freres)
  useEffect(() => {
    secours.current = onSecours
    concert.current = onConcert
    famille.current = autres
    premierMoment.current = moment
    moi.current = profil
    modifier.current = onModifier
  })

  useEffect(() => {
    const boite = cadre.current!
    const profil = moi.current
    let attente = 0
    // Le cadeau est gardé tout de suite ; le paquet arrive après les étoiles.
    const gagne = (q: Quete, donne: boolean) => {
      const suivant = souhait(moi.current, 'quete') ?? (donne ? prochainCadeau(moi.current, 'quete', q.cadeau) : null)
      if (!suivant) {
        monde.current?.pluie()
        return
      }
      aOuvrir.set(profil.id, suivant)
      moi.current = avecCadeau(moi.current, suivant)
      ajouterNeuf(moi.current, suivant)
      modifier.current(moi.current)
      attente = window.setTimeout(() => setCadeau(suivant), 1300)
    }
    let m: Appartement3D
    try {
      m = new Appartement3D(profil, famille.current, premierMoment.current, placeDe(profil.id), { rencontre: setRencontre, coin: setCoin, tenu: setTenu, mini: setMini, panneau: setPanneau, concert: () => concert.current(), quete: setQuete, gagne })
    } catch (panne) {
      console.warn('Appartement en 3D impossible, retour au menu', panne)
      secours.current()
      return
    }
    monde.current = m
    m.aMontrer = aMontrer.get(profil.id) ?? null
    aMontrer.delete(profil.id)
    boite.append(m.toile)
    if (import.meta.env.VITE_ROBOT) Object.assign(window, { appartement: m })
    const lacher = surveiller(m.toile, () => setEssai((n) => n + 1), () => secours.current())

    let image = 0
    let avant = performance.now()
    let dernier: BulleId | null = null
    let dernierVoisin: string | null = null
    let dernierAvec: string | null = null
    let sonnait = false
    const dessus = new Dessus()
    const rythme = new Rythme()
    const boucle = (t: number) => {
      image = requestAnimationFrame(boucle)
      if (!rythme.passe(t, m.rythme())) return
      const dt = Math.min(0.05, (t - avant) / 1000)
      avant = t
      const [l, h] = [boite.clientWidth, boite.clientHeight]
      if (!l || !h) return
      m.image(m.enPlace ? dt : 0, l, h)
      let pres: BulleId | null = null
      for (const r of m.reperes()) {
        const b = bulles.current.get(r.acces.id)
        if (!b) continue
        // Hors de l'écran, pas de bulle : elle ne servirait à rien.
        // Sous un autre bouton non plus : on toucherait l'autre.
        const visible = r.visible && (r.proche || !dessus.cache(r.x, r.y, 20))
        b.dataset.visible = String(visible)
        if (!visible) continue
        const [x, y] = r.proche ? [Math.max(66, Math.min(l - 66, r.x)), Math.max(66, Math.min(h - 74, r.y))] : [r.x, r.y]
        b.style.transform = `translate(${x.toFixed(1)}px, ${(r.proche ? dessus.sous(x, y, true) : y).toFixed(1)}px)`
        if (r.proche) pres = r.acces.id
      }
      // Les images d'une rencontre au-dessus de la tête, ou dessous s'il n'y a pas la place.
      const p = m.reperePersonne()
      const qui = p && !p.avec ? p.h.id : null
      if (qui !== dernierVoisin) setVoisin((dernierVoisin = qui))
      if (p && !p.avec && parler.current) parler.current.style.transform = `translate(${Math.max(40, Math.min(l - 40, p.x)).toFixed(1)}px, ${Math.max(118, p.y - 26).toFixed(1)}px)`
      const avecQui = p?.ensemble ? p.h.id : null
      if (avecQui !== dernierAvec) setAvec((dernierAvec = avecQui))
      if (p?.avec) poserRencontre(etiquette.current, choix.current, p, l, h)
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
      clearTimeout(attente)
      setCadeau(aOuvrir.get(profil.id) ?? null)
      const { x, z, angle } = m.marcheur
      garderPlace(profil.id, { x, z, angle })
      lacher()
      m.liberer()
      monde.current = null
      setRencontre(null)
      setAvec(null)
      setCoin(null)
      setTenu(null)
      setMini(null)
      setPanneau(null)
      setVoisin(null)
      setSonne(false)
      setQuete(null)
      setVerrou(null)
      doigt.current = null
    }
    // Le profil entier : une nouvelle tenue doit se voir tout de suite.
  }, [apparence, freresVus, essai])

  useEffect(() => monde.current?.quetes.attendre(!!cadeau), [cadeau, apparence, freresVus, essai])

  useEffect(() => monde.current?.changerMoment(moment), [moment])

  /** `y` : l'enfant y va tout de suite. */
  const rangerCadeau = (y = false) => {
    const recu = cadeau!
    aOuvrir.delete(profil.id)
    setCadeau(null)
    monde.current?.recevoir(profil, recu)
    if (y) monde.current?.montrerCadeau(recu)
    if ((profil.cadeaux?.length ?? 0) % PLUIE === 0) setTimeout(() => monde.current?.pluie(), 900)
  }

  const ouvrir = (a: Acces | Coin) => {
    if ('piece' in a) {
      if (a.id !== 'guitare' && a.id !== 'animaux') return monde.current?.faireCoin(a)
      return monde.current?.allerOuvrir(a, () => {
        if (a.id === 'animaux') return ouvrirEcran({ sorte: 'amis' })
        monde.current?.placerDevant(a)
        onConcert()
      })
    }
    if (monde.current && !monde.current.estPres(a)) return monde.current.allerOuvrir(a, () => ouvrirIci(a))
    ouvrirIci(a)
  }
  const ouvrirIci = (a: Acces) => {
    monde.current?.placerDevant(a)
    if (a.id === 'sortir') {
      if (!monde.current?.famille.visites.ouvrir()) onSortir()
      // Il recule pour laisser entrer les invités.
      else monde.current.marcheur.aller({ x: 4.55, z: 10 }, true)
    } else if (a.id === 'habiller') onHabiller()
    else onOuvrir(ESPACES.find((e) => e.id === a.id)!)
  }

  const montrerVerrou = (id: string) => {
    jouerPop()
    souhaiter(profil, id)
    setVerrou(id)
  }
  const suivreVerrou = (m: Moyen) => {
    setVerrou(null)
    if (m === 'quete') monde.current?.quetes.montrerMaintenant()
    else onOuvrir(ESPACES.find((e) => e.id === (m === 'histoire' ? 'histoires' : 'devoirs'))!)
  }

  /** Ce qu'il y a sous le doigt : l'objet lui-même s'ouvre aussi, comme sa bulle. */
  const chercher = (e: React.PointerEvent): (() => void) | null => {
    const m = monde.current
    if (!m || m.famille.partie) return null
    const r = cadre.current!.getBoundingClientRect()
    const [x, y] = [e.clientX - r.left, e.clientY - r.top]
    const neuf = m.toucheNeuf(x, y)
    if (neuf) return () => m.montrerCadeau(neuf)
    const a = m.toucheObjet(x, y)
    const h = m.touchePersonne(x, y)
    const c = m.toucheChose(x, y)
    if (c && m.quetes.estCherchee(c)) return () => m.allerFaire(c)
    const table = m.toucheTable(x, y, h)
    if (table) return () => m.faireCoin(table)
    if (h) return () => m.famille.aborder(h)
    if (a) return () => ouvrir(a)
    const { verrou } = c ?? {}
    if (verrou) return () => montrerVerrou(verrou)
    return c && (() => m.allerFaire(c))
  }
  const viser = (e: React.PointerEvent, pose = false) => {
    const r = cadre.current!.getBoundingClientRect()
    monde.current?.toucher({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }, pose)
  }
  const lever = (e: React.PointerEvent) => {
    const d = doigt.current
    if (d?.id !== e.pointerId) return
    doigt.current = null
    monde.current?.toucher(null)
    if (e.type !== 'pointerup' || performance.now() - d.debut > TOUCHER.duree) return
    if (Math.hypot(e.clientX - d.depart[0], e.clientY - d.depart[1]) < TOUCHER.ecart && !monde.current?.famille.partie && d.cible) {
      toucherServi()
      d.cible()
    }
  }
  /** Un bouton est touché : le doigt resté sur le sol ne commande plus rien. */
  const surBouton = (e: React.PointerEvent) => {
    if (!doigt.current || !(e.target as Element).closest('button')) return
    doigt.current = null
    monde.current?.toucher(null)
  }

  // Ce qui est tout neuf : les bulles et les jeux à montrer, et la garde-robe s'il y a un vêtement.
  const lesNeufs = neufs(profil)
  const nouveaux: string[] = [...lesNeufs.filter((id) => id.startsWith('geste:')).map((id) => id.slice(6)), ...(lesNeufs.some((id) => vetementDe(id)) ? ['habiller'] : [])]

  return (
    <main onPointerDownCapture={surBouton} className={'appartement' + (rencontre || coin ? ' avec' : '')} data-moment={moment} style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <div
        ref={cadre}
        className="ap-scene"
        onPointerDown={(e) => {
          // Un seul doigt commande : le dernier posé (une paume peut rester sur l'écran).
          e.currentTarget.setPointerCapture(e.pointerId)
          const [x, y] = [e.clientX, e.clientY]
          // La cible se choisit tout de suite : ensuite l'enfant marche et l'image avance.
          doigt.current = { id: e.pointerId, x, y, depart: [x, y], debut: performance.now(), bouge: false, cible: chercher(e) }
          viser(e, true)
        }}
        onPointerMove={(e) => {
          const d = doigt.current
          if (d?.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.bouge ? 5 : TREMBLE)) return
          Object.assign(d, { x: e.clientX, y: e.clientY, bouge: true })
          viser(e)
        }}
        onPointerUp={lever}
        onPointerCancel={lever}
        onLostPointerCapture={lever}
      />
      <div className="ap-bulles">
        {[...ACCES, ...coinsDe(profil.niveau)].map((a) => (
          <button
            key={a.id}
            ref={(el) => void (el ? bulles.current.set(a.id, el) : bulles.current.delete(a.id))}
            className={`ap-repere ${a.bulle}` + (nouveaux.includes(a.id) ? ' neuf' : '') + (proche === a.id ? ' proche' : '') + (sonne && a.id === 'sortir' ? ' sonne' : '')}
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
        <BulleParler ref={parler} nom={voisin === 'alma' ? 'Alma' : nomAnimal(voisin)} onToucher={() => {
          const f = monde.current?.famille
          const h = f?.habitants.find((q) => q.id === voisin)
          if (h) f!.aborder(h)
        }} />
      )}
      {avec && !mini && <Etiquette ref={etiquette} nom={nomAnimal(avec) ?? GENS[avec] ?? PROCHES[avec as ProcheId] ?? autres.find((p) => p.id === avec)?.prenom ?? ''} />}
      {rencontre && !mini && <Choix ref={choix} rencontre={rencontre} demande={quete?.vers === rencontre.qui ? quete.jeu : undefined} neufs={nouveaux} onChoisir={(j) => {
        monde.current?.servi('geste:' + j.id)
        monde.current?.famille.choisir(j)
      }} onVerrou={(j) => {
        monde.current?.famille.quitter()
        montrerVerrou('geste:' + j.id)
      }} />}
      {coin === 'balles' && !rencontre && (
        <div className="ap-gestes">
          {GESTES_BALLES.map((g) => (
            <button key={g.id} data-muet aria-label={g.nom} onClick={() => monde.current?.coins.agir(g.id)}><Dessin id={g.image} /></button>
          ))}
        </div>
      )}
      {tenu && !rencontre && !coin && (
        <div className="ap-gestes">
          <button data-muet aria-label={tenu.nom} onClick={() => monde.current?.jouets.jouer()}><Dessin id={tenu.image} /></button>
          <button data-muet className="petit" aria-label="Poser le jouet" onClick={() => monde.current?.jouets.poser()}><Dessin id="poser" /></button>
        </div>
      )}
      {mini && <MiniJeu vue={mini} onToucher={(i) => monde.current?.famille.partie?.toucherBouton?.(i)} onFermer={() => monde.current?.famille.quitter()} />}
      {quete && !mini && !panneau && !cadeau && <CarteQuete vue={quete} autres={autres} onGuider={() => monde.current?.quetes.guider()} />}
      {cadeau && !mini && (
        <Cadeau
          key={cadeau}
          profil={profil}
          cadeau={cadeau}
          onFermer={() => rangerCadeau()}
          onAller={() => rangerCadeau(true)}
          onPorter={(tenue) => {
            servi(profil, cadeau)
            rangerCadeau()
            onModifier({ ...garderPortes(profil), tenue })
          }}
        />
      )}
      {verrou && !cadeau && <Verrou profil={profil} cadeau={verrou} onAller={suivreVerrou} onFermer={() => setVerrou(null)} />}
      {panneau === 'miroir' && <Miroir profil={profil} onFermer={() => setPanneau(null)} />}
      {panneau === 'xylo' && <Xylophone onFermer={() => setPanneau(null)} />}
      <header className="barre ap-barre">
        <button className="bouton-retour" onClick={onChangerProfil} aria-label="Retour : changer de joueur">⬅️</button>
        <nav className="ap-raccourcis">
          {(['histoires', 'devoirs'] as const).map((id) => (
            <button key={id} style={{ '--couleur': ACCES.find((a) => a.id === id)!.couleur } as React.CSSProperties} aria-label={NOMS[id]} onClick={() => onOuvrir(ESPACES.find((e) => e.id === id)!)}>
              <Icone id={id} />
            </button>
          ))}
          {aCarnet(profil) && (
            <button className="ap-carnet" style={{ '--couleur': '#8a5a36' } as React.CSSProperties} aria-label={`Mon carnet : ${nombre(profil)} empreintes sur ${TOTAL}`} onClick={() => ouvrirEcran({ sorte: 'carnet' })}>
              <Dessin id="carnet" />
              <b>{plein(profil) ? <DessinAnimal id="animalerie" /> : nombre(profil)}</b>
            </button>
          )}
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
