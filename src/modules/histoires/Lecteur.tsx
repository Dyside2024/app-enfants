import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parler, parlerPuis, preparerVoix, taire } from '../../ui/parler'
import type { Choix, Histoire } from './histoires'
import { jouerRonron } from './ronron'
import { jouerBravo, jouerPage } from '../../ui/bruitages'
import { TexteSyllabes } from './TexteSyllabes'

interface Props {
  histoire: Histoire
  onFermer: () => void
  /** Appelé quand l'enfant arrive au bout de l'histoire. */
  onFinie?: () => void
  /** Montre le haut-parleur 🔊 qui lit toute la page (pour Liam, qui ne lit pas encore). */
  avecHautParleur?: boolean
}

/** Distance (en pixels) à glisser pour tourner la page. */
const SEUIL_GLISSE = 70
/** Durée (ms) de l'envol de la page quand on la tourne. */
const DUREE_SORTIE = 260

const pct = (v: number, total: number) => `${(v / total) * 100}%`

/**
 * Le lecteur d'histoire. Rien n'est lu automatiquement (seul un mot touché est lu) :
 * l'enfant lit, puis glisse le doigt pour tourner la page.
 * Avec `avecHautParleur`, un bouton 🔊 fait lire toute la page (voix enregistrées seulement).
 */
export function Lecteur({ histoire, onFermer, onFinie, avecHautParleur }: Props) {
  const pages = useMemo(() => new Map(histoire.pages.map((p) => [p.id, p])), [histoire])
  const [pageId, setPageId] = useState(histoire.debut)
  const [historique, setHistorique] = useState<string[]>([])
  const [fini, setFini] = useState(false)
  const [secoue, setSecoue] = useState<number | null>(null)
  const [ronronne, setRonronne] = useState(false)
  const [lecture, setLecture] = useState(false)
  const [sens, setSens] = useState<'avant' | 'arriere'>('avant')
  const [glisse, setGlisse] = useState(0)
  const [sortie, setSortie] = useState<'gauche' | 'droite' | null>(null)
  const [aDejaGlisse, setADejaGlisse] = useState(false)
  const debutGlisse = useRef<{ x: number; y: number } | null>(null)
  const aGlisse = useRef(false)
  const annulerRef = useRef<() => void>(() => {})
  const page = pages.get(pageId)!
  /** La page est en train de s'envoler : rien d'autre ne se passe jusqu'à la suivante. */
  const envol = useRef<number | undefined>(undefined)
  /** La page que l'enfant regarde ; vide quand il a quitté l'histoire. */
  const ici = useRef('')
  useEffect(() => {
    ici.current = pageId
    return () => {
      ici.current = ''
    }
  }, [pageId])

  const peutAvancer = !page.choix && !page.toucher && !fini
  const peutReculer = historique.length > 0 && !fini

  const stopper = useCallback(() => {
    annulerRef.current()
    annulerRef.current = () => {}
    taire()
    setLecture(false)
  }, [])

  const aller = useCallback(
    (id: string) => {
      stopper()
      setSens('avant')
      setHistorique((h) => [...h, pageId])
      setPageId(id)
    },
    [pageId, stopper],
  )

  // On coupe la voix en quittant le lecteur.
  useEffect(() => () => {
    annulerRef.current()
    clearTimeout(envol.current)
    envol.current = undefined
  }, [])

  // Prépare les dessins des pages suivantes pour qu'ils s'affichent tout de suite.
  useEffect(() => {
    const suivantes = [page.suite, ...(page.choix ?? []).map((c) => c.aller)].filter(Boolean) as string[]
    for (const id of suivantes) {
      const p = pages.get(id)
      if (p) new Image().src = histoire.images[p.image]
    }
  }, [page, pages, histoire])

  const texteVoix = page.toucher ? `${page.voix ?? page.texte} ${page.toucher.consigne}` : (page.voix ?? page.texte)

  // La voix de la page est chargée d'avance : le haut-parleur répond tout de suite.
  useEffect(() => {
    if (avecHautParleur) preparerVoix(texteVoix)
  }, [avecHautParleur, texteVoix])

  // Le haut-parleur lit toute la page.
  const lirePage = () => {
    stopper()
    setLecture(true)
    annulerRef.current = parlerPuis(texteVoix, () => setLecture(false), true)
  }

  // Toucher un mot le fait lire.
  const toucherMot = (mot: string) => {
    // Pendant la lecture de la page, un doigt posé sur le texte ne la coupe pas.
    if (aGlisse.current || lecture) return
    stopper()
    const propre = mot.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    if (propre) parler(propre, true)
  }

  const choisir = (c: Choix, i: number) => {
    if (aGlisse.current || envol.current) return
    stopper()
    if (c.aller) {
      jouerPage()
      aller(c.aller)
      return
    }
    // Mauvaise réponse : l'image tremble et on réentend le ron-ron.
    setSecoue(i)
    setTimeout(() => setSecoue(null), 600)
    setRonronne(true)
    void jouerRonron(2).then(() => setRonronne(false))
  }

  const ecouter = () => {
    if (aGlisse.current || envol.current || ronronne || !page.toucher) return
    stopper()
    setRonronne(true)
    const suite = page.suite
    void jouerRonron(3).then(() => {
      setRonronne(false)
      // Entre-temps, l'enfant a pu changer de page ou fermer le livre.
      if (suite && ici.current === pageId && !envol.current) {
        jouerPage()
        aller(suite)
      }
    })
  }

  const suivante = () => {
    if (page.fin) {
      stopper()
      setFini(true)
      jouerBravo()
      onFinie?.()
    } else if (page.suite) aller(page.suite)
  }

  const precedente = () => {
    stopper()
    const h = [...historique]
    const id = h.pop()
    if (!id) return
    setSens('arriere')
    setHistorique(h)
    setPageId(id)
  }

  const recommencer = () => {
    stopper()
    setSens('avant')
    setHistorique([])
    setPageId(histoire.debut)
    setFini(false)
  }

  const fermer = () => {
    stopper()
    onFermer()
  }

  // Glisser le doigt : vers la gauche = page suivante, vers la droite = page d'avant.
  const surAppui = (e: React.PointerEvent) => {
    debutGlisse.current = { x: e.clientX, y: e.clientY }
    aGlisse.current = false
  }
  const surDeplacement = (e: React.PointerEvent) => {
    const d = debutGlisse.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!aGlisse.current && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
      aGlisse.current = true
      // Le doigt reste suivi même s'il sort du livre.
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if (!aGlisse.current) return
    // La page résiste quand on ne peut pas aller dans ce sens.
    const possible = dx < 0 ? peutAvancer : peutReculer
    setGlisse(possible ? dx : dx * 0.25)
  }
  const surRelache = (e: React.PointerEvent) => {
    const d = debutGlisse.current
    debutGlisse.current = null
    setGlisse(0)
    if (!d || !aGlisse.current) return
    const dx = e.clientX - d.x
    // Un tout petit glissement est un toucher maladroit, pas une page qu'on tourne.
    if (Math.abs(dx) < 30) {
      aGlisse.current = false
      return
    }
    if (envol.current) {
      // La page d'avant s'envole encore : un glissement à la fois.
    } else if (dx <= -SEUIL_GLISSE && peutAvancer) {
      setADejaGlisse(true)
      tourner('gauche', suivante)
    } else if (dx >= SEUIL_GLISSE && peutReculer) {
      tourner('droite', precedente)
    }
    // Laisse passer le « clic » qui suit le glisser sans rien déclencher.
    setTimeout(() => (aGlisse.current = false), 50)
  }

  // La page s'envole sur le côté, puis la suivante arrive.
  const tourner = (cote: 'gauche' | 'droite', ensuite: () => void) => {
    setSortie(cote)
    jouerPage()
    envol.current = window.setTimeout(() => {
      envol.current = undefined
      setSortie(null)
      ensuite()
    }, DUREE_SORTIE)
  }

  return (
    <main className="ecran lecteur">
      <header className="barre">
        <button className="bouton-retour" onClick={fermer} aria-label="Retour">⬅️</button>
        {avecHautParleur && !fini && (
          <button className={'bouton-aide' + (lecture ? ' actif' : '')} onClick={lirePage} aria-label="Lis-moi la page">
            🔊
          </button>
        )}
      </header>

      <div
        className="livre-ouvert"
        data-glisse
        onPointerDown={surAppui}
        onPointerMove={surDeplacement}
        onPointerUp={surRelache}
        onPointerCancel={surRelache}
      >
        <div
          className={'feuille ' + sens + (glisse ? ' en-glisse' : '') + (sortie ? ' sort-' + sortie : '')}
          key={pageId}
          style={{
            transform: glisse ? `translateX(${glisse}px) rotateY(${-glisse / 22}deg) rotate(${glisse / 120}deg)` : undefined,
          }}
        >
          <div className="scene">
            <img src={histoire.images[page.image]} alt="" draggable={false} />

            {page.choix?.map((c, i) => {
              const [x, y, l, h] = c.zone
              return (
                <button
                  key={i}
                  className={'zone-choix invite' + (secoue === i ? ' secoue' : '')}
                  style={{ left: pct(x, 1200), top: pct(y, 800), width: pct(l, 1200), height: pct(h, 800) }}
                  onClick={() => choisir(c, i)}
                  aria-label={c.dit}
                />
              )
            })}

            {page.toucher && (
              <button
                className={'zone-toucher' + (ronronne ? ' actif' : ' invite')}
                style={{
                  left: pct(page.toucher.centre[0] - page.toucher.rayon, 1200),
                  top: pct(page.toucher.centre[1] - page.toucher.rayon, 800),
                  width: pct(page.toucher.rayon * 2, 1200),
                }}
                onClick={ecouter}
                aria-label="Écouter"
              >
                {page.toucher.icone}
              </button>
            )}

            {/* Sur la première page, une petite main montre qu'on glisse le doigt. */}
            {!aDejaGlisse && historique.length === 0 && peutAvancer && (
              <span className="main-glisse" aria-hidden>👆</span>
            )}

            {fini && (
              <div className="fin">
                <p>Fin !</p>
                <div className="fin-boutons">
                  <button className="gros-bouton violet" onClick={recommencer} aria-label="Recommencer">🔁</button>
                  <button className="gros-bouton vert" onClick={fermer} aria-label="Autres histoires">📚</button>
                </div>
              </div>
            )}
          </div>
          <p className={'texte-page' + (page.texte.length > 66 ? ' long' : '')}>
            <TexteSyllabes syllabes={page.syllabes} texte={page.texte} onMot={toucherMot} />
          </p>
        </div>
      </div>
    </main>
  )
}
