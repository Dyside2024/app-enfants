import { useEffect, useState } from 'react'
import { choisirVoix, essayerVoix, quandVoixPretes, voixChoisieId, voixFrancaises } from '../ui/parler'
import { choisirVoixEnregistree, fichiersPour, jouerEnregistree, voixEnregistreeActive } from '../ui/voixEnregistrees'

const ESSAI = 'ma, pi, lo, ru. Le chat de Chloé.'
/** Phrase de l'app déjà enregistrée, pour essayer la voix enregistrée. */
const ESSAI_ENREGISTRE = 'Choisis ton animal et ta couleur, puis appuie sur le bouton vert.'

/** Les voix « améliorées » ou « premium » sont bien meilleures : on les met en tête. */
function qualite(v: SpeechSynthesisVoice) {
  const n = (v.name + ' ' + v.voiceURI).toLowerCase()
  if (n.includes('premium')) return 0
  if (n.includes('enhanced') || n.includes('améliorée') || n.includes('amelioree')) return 1
  return 2
}

/** Choix de la voix qui lit à voix haute (espace parent). */
export function ChoixVoix() {
  const [voix, setVoix] = useState<SpeechSynthesisVoice[]>([])
  const [choisie, setChoisie] = useState<string | null>(voixChoisieId())
  const [enregistree, setEnregistree] = useState(voixEnregistreeActive())

  useEffect(() => quandVoixPretes(() => {
    const liste = [...voixFrancaises()].sort((a, b) => qualite(a) - qualite(b) || a.name.localeCompare(b.name))
    setVoix(liste)
  }), [])

  const choisirEnregistree = () => {
    choisirVoixEnregistree(true)
    setEnregistree(true)
    const urls = fichiersPour(ESSAI_ENREGISTRE)
    if (urls) jouerEnregistree(urls, { echec: () => {} })
  }

  const choisir = (v: SpeechSynthesisVoice | null) => {
    choisirVoixEnregistree(false)
    setEnregistree(false)
    choisirVoix(v ? v.voiceURI : null)
    setChoisie(v ? v.voiceURI : null)
    essayerVoix(ESSAI, v)
  }

  return (
    <div className="champ choix-voix">
      Voix qui lit à voix haute
      <div className="liste-voix">
        <button className={'bouton-voix' + (enregistree ? ' choisi' : '')} onClick={choisirEnregistree}>
          Voix de l’app, enregistrée <span className="etiquette-voix"> recommandée</span>
        </button>
        <button className={'bouton-voix' + (!enregistree && choisie === null ? ' choisi' : '')} onClick={() => choisir(null)}>
          Voix de l’appareil (par défaut)
        </button>
        {voix.map((v) => (
          <button
            key={v.voiceURI}
            className={'bouton-voix' + (!enregistree && choisie === v.voiceURI ? ' choisi' : '')}
            onClick={() => choisir(v)}
          >
            {v.name}
            {qualite(v) < 2 && <span className="etiquette-voix">{qualite(v) === 0 ? ' premium' : ' améliorée'}</span>}
            <span className="langue-voix"> · {v.lang}</span>
          </button>
        ))}
      </div>
      <p className="aide-voix">
        Touchez une voix pour l’écouter et la choisir. La voix de l’app est enregistrée d’avance pour les histoires
        et les consignes ; pour les phrases qui changent (prénoms, scores), c’est la voix de l’appareil choisie ici qui parle.
        Pour avoir une voix plus naturelle, téléchargez-la sur l’iPad :
        Réglages › Accessibilité › Contenu énoncé › Voix › Français, puis une voix « améliorée » ou « premium »
        (par exemple Amélie ou Thomas). Revenez ensuite ici et choisissez-la.
      </p>
    </div>
  )
}
