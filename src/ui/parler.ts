import { arreterEnregistree, fichiersPour, jouerEnregistree, voixEnregistreeActive } from './voixEnregistrees'

let voixActive = true

// Voix choisie par les parents (identifiant de la voix de l'appareil), gardée sur l'appareil.
const CLE_VOIX = 'app-enfants-voix'
let voixChoisie: string | null = (() => {
  try { return localStorage.getItem(CLE_VOIX) } catch { return null }
})()

/** Les voix françaises installées sur l'appareil. */
export function voixFrancaises(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return []
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('fr'))
}

/** Appelle `fn` maintenant et quand l'appareil a chargé sa liste de voix (Safari la charge en retard). */
export function quandVoixPretes(fn: () => void): () => void {
  if (!('speechSynthesis' in window)) return () => {}
  fn()
  const s = window.speechSynthesis
  s.addEventListener('voiceschanged', fn)
  const t = setTimeout(fn, 800)
  return () => { s.removeEventListener('voiceschanged', fn); clearTimeout(t) }
}

export function voixChoisieId() { return voixChoisie }

/** Choisit la voix (null = voix française par défaut de l'appareil). */
export function choisirVoix(id: string | null) {
  voixChoisie = id
  try {
    if (id) localStorage.setItem(CLE_VOIX, id)
    else localStorage.removeItem(CLE_VOIX)
  } catch { /* stockage indisponible : la voix vaut pour cette visite */ }
}

/** Vitesse de lecture : plus lente que la voix normale (1), pour des enfants qui apprennent à lire. */
export const VITESSE = 0.78

/**
 * Corrige les mots que la voix de synthèse lit mal :
 * « y » tout seul est lu « i grec », « but » est lu « bu ».
 */
export function pourLaVoix(texte: string) {
  return texte
    .replace(/(^|[^\p{L}’'])y(?=$|[^\p{L}])/gu, '$1i')
    .replace(/(^|[^\p{L}’'])Y(?=$|[^\p{L}])/gu, '$1I')
    .replace(/(^|[^\p{L}’'])([Bb])ut(?=$|[^\p{L}])/gu, '$1$2utte')
}

function preparer(phrase: SpeechSynthesisUtterance) {
  phrase.lang = 'fr-FR'
  if (voixChoisie) {
    const v = voixFrancaises().find((x) => x.voiceURI === voixChoisie)
    if (v) phrase.voice = v
  }
}

/** Fait entendre une voix précise, même si la lecture est coupée (pour l'essayer). */
export function essayerVoix(texte: string, voix: SpeechSynthesisVoice | null) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const phrase = new SpeechSynthesisUtterance(pourLaVoix(texte))
  phrase.lang = 'fr-FR'
  if (voix) phrase.voice = voix
  phrase.rate = VITESSE
  window.speechSynthesis.speak(phrase)
}

/** Active ou coupe la voix (réglage de l'espace parent). */
export function reglerVoix(active: boolean) {
  voixActive = active
  if (!active) taire()
}

/** Lit un texte avec la voix de synthèse de l'appareil. */
function parlerAppareil(texte: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const phrase = new SpeechSynthesisUtterance(pourLaVoix(texte))
  preparer(phrase)
  phrase.rate = VITESSE
  window.speechSynthesis.speak(phrase)
}

/** Les fichiers enregistrés pour ce texte, si les parents ont gardé la voix enregistrée. */
function enregistres(texte: string) {
  return voixEnregistreeActive() ? fichiersPour(texte) : null
}

/**
 * Lit un texte à voix haute en français : voix enregistrée s'il y en a une,
 * sinon voix de synthèse de l'appareil.
 */
export function parler(texte: string) {
  if (!voixActive) return
  taire()
  const urls = enregistres(texte)
  if (urls) jouerEnregistree(urls, { echec: () => parlerAppareil(texte) })
  else parlerAppareil(texte)
}

/** La voix est-elle disponible et activée par les parents ? */
export function voixDisponible() {
  return voixActive && 'speechSynthesis' in window
}

// Garde une référence à la phrase en cours : sinon Safari peut l'oublier
// et ne jamais prévenir de la fin.
let phraseEnCours: SpeechSynthesisUtterance | null = null

/**
 * Lit un texte, puis appelle `fin` quand la voix a terminé.
 * Renvoie une fonction qui annule (la voix se tait et `fin` n'est pas appelée).
 * Si la voix est coupée, `fin` est appelée après un temps de lecture estimé.
 */
export function parlerPuis(texte: string, fin: () => void): () => void {
  let fini = false
  const terminer = () => {
    if (fini) return
    fini = true
    clearTimeout(secours)
    fin()
  }
  // Filet de sécurité si l'appareil ne signale pas la fin de la phrase.
  let secours = setTimeout(terminer, 2500 + texte.length * 110)
  let annulerAppareil = () => {}
  const direAppareil = () => {
    if (!voixDisponible()) return () => {}
    window.speechSynthesis.cancel()
    const phrase = new SpeechSynthesisUtterance(pourLaVoix(texte))
    preparer(phrase)
    phrase.rate = VITESSE
    phrase.onend = terminer
    phrase.onerror = terminer
    phraseEnCours = phrase
    window.speechSynthesis.speak(phrase)
    return () => {
      if (phraseEnCours && 'speechSynthesis' in window) window.speechSynthesis.cancel()
      phraseEnCours = null
    }
  }
  const urls = voixActive ? enregistres(texte) : null
  if (urls) {
    taire()
    jouerEnregistree(urls, {
      // Le son se charge : on recale le filet de sécurité sur sa vraie durée.
      debut: (duree) => {
        clearTimeout(secours)
        secours = setTimeout(terminer, duree * 1000 + 1500)
      },
      fin: terminer,
      echec: () => {
        if (!fini) annulerAppareil = direAppareil()
      },
    })
    return () => {
      fini = true
      clearTimeout(secours)
      arreterEnregistree()
      annulerAppareil()
    }
  }
  annulerAppareil = direAppareil()
  return () => {
    fini = true
    clearTimeout(secours)
    annulerAppareil()
  }
}

/** Fait taire la voix. */
export function taire() {
  arreterEnregistree()
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
