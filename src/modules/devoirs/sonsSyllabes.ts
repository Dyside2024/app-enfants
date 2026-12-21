/**
 * Sons enregistrés d'avance pour chaque syllabe (content/devoirs/syllabes/*.mp3),
 * plus naturels que la voix de l'appareil, qui lit mal une syllabe toute seule.
 * Fichiers fabriqués avec la voix libre « Piper fr_FR siwis » (licence libre).
 */
import { parlerPuis, taire, voixDisponible } from '../../ui/parler'
import { signalerVoix } from '../../ui/voixEnregistrees'

const fichiers = import.meta.glob('../../../content/devoirs/syllabes/*.mp3', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

const SONS: Record<string, string> = {}
for (const [chemin, url] of Object.entries(fichiers)) {
  const nom = chemin.split('/').pop()!.replace(/\.mp3$/, '')
  SONS[nom] = url
}

/** Noms interdits par Windows (CON, PRN, AUX, NUL, COM1…, LPT1…) : le dépôt ne s'y clonerait plus. */
const RESERVE_WINDOWS = /^(con|prn|aux|nul|com\d|lpt\d)$/i

/**
 * Nom du fichier : « é » devient « e2 » (pé → pe2.mp3),
 * et un nom interdit par Windows prend un « _ » (con → con_.mp3).
 */
const nomFichier = (syllabe: string) => {
  const nom = syllabe.replace(/é/g, 'e2')
  return RESERVE_WINDOWS.test(nom) ? nom + '_' : nom
}

export function aUnSon(syllabe: string): boolean {
  return nomFichier(syllabe) in SONS
}

type Morceau = string | { syllabe: string }

let lecteur: HTMLAudioElement | null = null

/**
 * Dit une suite de morceaux : du texte (voix de l'appareil)
 * ou des syllabes (sons enregistrés). Renvoie une fonction qui arrête tout.
 */
export function dire(morceaux: Morceau[]): () => void {
  let arrete = false
  let annulerVoix: (() => void) | null = null
  const suivant = (i: number) => {
    if (arrete || i >= morceaux.length) return
    const m = morceaux[i]
    if (typeof m === 'string') {
      annulerVoix = parlerPuis(m, () => suivant(i + 1))
      return
    }
    const url = SONS[nomFichier(m.syllabe)]
    if (!url || !voixDisponible()) {
      annulerVoix = parlerPuis(m.syllabe, () => suivant(i + 1))
      return
    }
    lecteur?.pause()
    const audio = new Audio(url)
    lecteur = audio
    let fini = false
    const fin = () => {
      if (fini) return
      fini = true
      signalerVoix(false)
      suivant(i + 1)
    }
    audio.onended = fin
    audio.onerror = fin
    signalerVoix(true)
    audio.play().catch(fin)
  }
  taire()
  lecteur?.pause()
  suivant(0)
  return () => {
    arrete = true
    annulerVoix?.()
    lecteur?.pause()
    signalerVoix(false)
  }
}
