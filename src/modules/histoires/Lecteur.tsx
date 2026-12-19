import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parler, parlerPuis, taire } from '../../ui/parler'
import type { Choix, Histoire } from './histoires'
import { jouerRonron } from './ronron'
import { TexteSyllabes } from './TexteSyllabes'

interface Props {
  histoire: Histoire
  onFermer: () => void
}

/** Délai avant que le bouton « Lis-moi la page » apparaisse : l'enfant essaie d'abord seul. */
const DELAI_AIDE = 5000
/** Distance (en pixels) à glisser pour tourner la page. */
const SEUIL_GLISSE = 70

const pct = (v: number, total: number) => `${(v / total) * 100}%`

/**
 * Le lecteur d'histoire. Rien n'est lu automatiquement (seul un mot touché est lu) :
 * l'enfant lit, puis glisse le doigt pour tourner la page. Au bout de 5 secondes,
 * un bouton 🔊 apparaît pour faire lire la page.
 */
export function Lecteur({ histoire, onFermer }: Props) {
  const pages = useMemo(() => new Map(histoire.pages.map((p) => [p.id, p])), [histoire])
  const [pageId, setPageId] = useState(histoire.debut)
  const [historique, setHistorique] = useState<string[]>([])
  const [fini, setFini] = useState(false)
  const [aideVisible, setAideVisible] = useState<string | null>(null)
  const [lecture, setLecture] = useState(false)
  const [secoue, setSecoue] = useState<number | null>(null)
  const [ronronne, setRonronne] = useState(false)
  const [sens, setSens] = useState<'avant' | 'arriere'>('avant')
  const [glisse, setGlisse] = useState(0)
  const [aDejaGlisse, setADejaGlisse] = useState(false)
  const debutGlisse = useRef<{ x: number; y: number } | null>(null)
  const aGlisse = useRef(false)
  const annulerRef = useRef<() => void>(() => {})
  const page = pages.get(pageId)!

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

  // Le bouton d'aide apparaît 5 secondes après l'arrivée sur la page.
  useEffect(() => {
    if (fini) return
    const minuterie = setTimeout(() => setAideVisible(pageId), DELAI_AIDE)
    return () => clearTimeout(minuterie)
  }, [pageId, fini])

  // On coupe la voix en quittant le lecteur.
  useEffect(() => () => annulerRef.current(), [])

  // Prépare les dessins des pages suivantes pour qu'ils s'affichent tout de suite.
  useEffect(() => {
    const suivantes = [page.suite, ...(page.choix ?? []).map((c) => c.aller)].filter(Boolean) as string[]
    for (const id of suivantes) {
      const p = pages.get(id)
      if (p) new Image().src = histoire.images[p.image]
    }
  }, [page, pages, histoire])

  const lirePage = () => {
    stopper()
    setLecture(true)
    const texte = page.voix ?? page.texte
    annulerRef.current = parlerPuis(page.toucher ? `${texte} ${page.toucher.consigne}` : texte, () =>
      setLecture(false),
    )
  }

  // Toucher un mot le fait lire.
  const toucherMot = (mot: string) => {
    if (aGlisse.current) return
    stopper()
    const propre = mot.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    if (propre) parler(propre)
  }

  const choisir = (c: Choix, i: number) => {
    if (aGlisse.current) return
    stopper()
    if (c.aller) {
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
    if (aGlisse.current || ronronne || !page.toucher) return
    stopper()
    setRonronne(true)
    const suite = page.suite
    void jouerRonron(3).then(() => {
      setRonronne(false)
      if (suite) aller(suite)
    })
  }

  const suivante = () => {
    if (page.fin) {
      stopper()
      setFini(true)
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
    if (!aGlisse.current && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - d.y)) aGlisse.current = true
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
    if (dx <= -SEUIL_GLISSE && peutAvancer) {
      setADejaGlisse(true)
      suivante()
    } else if (dx >= SEUIL_GLISSE && peutReculer) {
      precedente()
    }
    // Laisse passer le « clic » qui suit le glisser sans rien déclencher.
    setTimeout(() => (aGlisse.current = false), 50)
  }

  return (
    <main className="ecran lecteur">
      <header className="barre">
        <button className="bouton-retour" onClick={fermer} aria-label="Retour">⬅️</button>
        {aideVisible === pageId && !fini && (
          <button className={'bouton-aide' + (lecture ? ' actif' : '')} onClick={lirePage} aria-label="Lis-moi la page">
            🔊
          </button>
        )}
      </header>

      <div
        className="livre-ouvert"
        onPointerDown={surAppui}
        onPointerMove={surDeplacement}
        onPointerUp={surRelache}
        onPointerCancel={surRelache}
      >
        <div
          className={'feuille ' + sens + (glisse ? ' en-glisse' : '')}
          key={pageId}
          style={{ transform: glisse ? `translateX(${glisse}px) rotate(${glisse / 80}deg)` : undefined }}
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
          <p className="texte-page">
            <TexteSyllabes syllabes={page.syllabes} texte={page.texte} onMot={toucherMot} />
          </p>
        </div>
      </div>
    </main>
  )
}
