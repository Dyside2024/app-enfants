import { useRef, useState } from 'react'
import './CodeParent.css'

interface Props {
  /** Code déjà enregistré, ou undefined s'il faut en créer un. */
  codeActuel?: string
  onReussi: (nouveauCode?: string) => void
  onAnnuler: () => void
}

type Etape = 'verifier' | 'creer' | 'confirmer' | 'oubli'

const LONGUEUR = 4

/** Question de calcul pour les adultes, si le code est oublié. */
function nouvelleQuestion() {
  const a = 6 + Math.floor(Math.random() * 4)
  const b = 6 + Math.floor(Math.random() * 4)
  return { texte: `${a} × ${b}`, reponse: String(a * b) }
}

/** Clavier à chiffres qui protège l'espace parent. */
export function CodeParent({ codeActuel, onReussi, onAnnuler }: Props) {
  const [etape, setEtape] = useState<Etape>(codeActuel ? 'verifier' : 'creer')
  const [saisie, setSaisie] = useState('')
  const [premierCode, setPremierCode] = useState('')
  const [erreur, setErreur] = useState(false)
  const [question, setQuestion] = useState(nouvelleQuestion)
  /** Touche qui vient d'être appuyée, allumée un court instant pour bien la voir. */
  const [touche, setTouche] = useState<string | null>(null)
  const minuteur = useRef<number | undefined>(undefined)

  const allumer = (t: string) => {
    setTouche(t)
    window.clearTimeout(minuteur.current)
    minuteur.current = window.setTimeout(() => setTouche(null), 180)
  }

  const longueurAttendue = etape === 'oubli' ? question.reponse.length : LONGUEUR

  /** Appelé quand tous les chiffres sont tapés. */
  const valider = (code: string) => {
    setSaisie('')
    const echec = () => setErreur(true)
    if (etape === 'verifier') {
      if (code === codeActuel) onReussi()
      else echec()
    } else if (etape === 'creer') {
      setPremierCode(code)
      setEtape('confirmer')
    } else if (etape === 'confirmer') {
      if (code === premierCode) onReussi(code)
      else {
        echec()
        setEtape('creer')
      }
    } else if (code === question.reponse) {
      setEtape('creer')
    } else {
      echec()
      setQuestion(nouvelleQuestion())
    }
  }

  const titres: Record<Etape, string> = {
    verifier: 'Code parent',
    creer: 'Choisissez un code parent à 4 chiffres',
    confirmer: 'Tapez le code une deuxième fois',
    oubli: `Combien font ${question.texte} ?`,
  }

  const taper = (chiffre: string) => {
    allumer(chiffre)
    setErreur(false)
    const suite = saisie + chiffre
    if (suite.length >= longueurAttendue) valider(suite)
    else setSaisie(suite)
  }

  return (
    <main className="ecran code-parent">
      <header className="barre">
        <button className="bouton-retour" onClick={onAnnuler} aria-label="Retour">⬅️</button>
      </header>
      <div className="code-contenu">
        <div className="code-haut">
        <h1>{titres[etape]}</h1>
        {erreur && <p className="code-erreur">{etape === 'creer' ? 'Les deux codes sont différents.' : 'Ce n’est pas ça, réessayez.'}</p>}
        <div className={'points' + (erreur ? ' secoue' : '')} aria-label={`${saisie.length} chiffres tapés`}>
          {Array.from({ length: longueurAttendue }, (_, i) => (
            <span key={i} className={i < saisie.length ? 'point plein' : 'point'} />
          ))}
        </div>
        <p className="code-compte">{saisie.length} / {longueurAttendue}</p>
        </div>
        <div className="clavier">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => (
            <button key={c} className={touche === c ? 'appuye' : ''} onClick={() => taper(c)}>{c}</button>
          ))}
          <span />
          <button className={touche === '0' ? 'appuye' : ''} onClick={() => taper('0')}>0</button>
          <button
            aria-label="Effacer"
            className={touche === 'effacer' ? 'appuye' : ''}
            onClick={() => {
              allumer('effacer')
              setSaisie((s) => s.slice(0, -1))
            }}
          >
            ⌫
          </button>
        </div>
        {etape === 'verifier' && (
          <button className="lien" onClick={() => { setSaisie(''); setErreur(false); setEtape('oubli') }}>
            Code oublié ?
          </button>
        )}
      </div>
    </main>
  )
}
