import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parler, parlerPuis, taire } from '../../ui/parler'
import type { Choix, Histoire } from './histoires'
import { jouerRonron } from './ronron'

interface Props {
  histoire: Histoire
  onFermer: () => void
}

/** Délai avant que le bouton « Lis-moi la page » apparaisse : l'enfant essaie d'abord seul. */
const DELAI_AIDE = 5000

const pct = (v: number, total: number) => `${(v / total) * 100}%`

/**
 * Le lecteur d'histoire. Rien n'est lu automatiquement : l'enfant lit,
 * puis tourne la page avec la flèche. Au bout de 5 secondes, un bouton 🔊
 * apparaît pour faire lire la page. Toucher un mot le fait lire.
 */
export function Lecteur({ histoire, onFermer }: Props) {
  const pages = useMemo(() => new Map(histoire.pages.map((p) => [p.id, p])), [histoire])
  const [pageId, setPageId] = useState(histoire.debut)
  const [historique, setHistorique] = useState<string[]>([])
  const [fini, setFini] = useState(false)
  // Numéro de la page pour laquelle le bouton d'aide est visible.
  const [aideVisible, setAideVisible] = useState<string | null>(null)
  const [lecture, setLecture] = useState(false)
  const [secoue, setSecoue] = useState<number | null>(null)
  const [ronronne, setRonronne] = useState(false)
  const annulerRef = useRef<() => void>(() => {})
  const page = pages.get(pageId)!

  const stopper = useCallback(() => {
    annulerRef.current()
    annulerRef.current = () => {}
    taire()
    setLecture(false)
  }, [])

  const aller = useCallback(
    (id: string) => {
      stopper()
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

  const toucherMot = (mot: string) => {
    stopper()
    const propre = mot.replace(/^[«“"'’(–-]+|[.,!?;:…»”")]+$/g, '')
    if (propre) parler(propre)
  }

  const choisir = (c: Choix, i: number) => {
    stopper()
    if (c.aller) {
      const suite = c.aller
      annulerRef.current = parlerPuis(c.dit, () => aller(suite))
      return
    }
    setSecoue(i)
    setTimeout(() => setSecoue(null), 600)
    annulerRef.current = parlerPuis(c.reponse ?? 'Non, pas ici !', () => {
      setRonronne(true)
      void jouerRonron(2).then(() => setRonronne(false))
    })
  }

  const ecouter = () => {
    if (ronronne || !page.toucher) return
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
      parler('Fin ! Bravo !')
    } else if (page.suite) aller(page.suite)
  }

  const precedente = () => {
    stopper()
    const h = [...historique]
    const id = h.pop()
    if (!id) return
    setHistorique(h)
    setPageId(id)
  }

  const recommencer = () => {
    stopper()
    setHistorique([])
    setPageId(histoire.debut)
    setFini(false)
  }

  const fermer = () => {
    stopper()
    onFermer()
  }

  const mots = page.texte.split(/\s+/)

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

      <div className="livre-ouvert">
        <p className="texte-page" key={'t' + pageId}>
          {mots.map((m, i) => (
            <span key={i} className="mot" onClick={() => toucherMot(m)}>
              {m}
            </span>
          ))}
        </p>
        <div className="scene" key={'s' + pageId}>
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

          {historique.length > 0 && !fini && (
            <button className="fleche gauche" onClick={precedente} aria-label="Page précédente">◀</button>
          )}
          {!page.choix && !page.toucher && !fini && (
            <button className="fleche droite" onClick={suivante} aria-label="Page suivante">▶</button>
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
      </div>
    </main>
  )
}
