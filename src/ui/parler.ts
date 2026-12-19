let voixActive = true

/** Active ou coupe la voix (réglage de l'espace parent). */
export function reglerVoix(active: boolean) {
  voixActive = active
  if (!active && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

/** Lit un texte à voix haute en français (voix de synthèse de l'appareil). */
export function parler(texte: string) {
  if (!voixActive || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const phrase = new SpeechSynthesisUtterance(texte)
  phrase.lang = 'fr-FR'
  phrase.rate = 0.95
  window.speechSynthesis.speak(phrase)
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
  const secours = setTimeout(terminer, 2500 + texte.length * 110)
  if (voixDisponible()) {
    window.speechSynthesis.cancel()
    const phrase = new SpeechSynthesisUtterance(texte)
    phrase.lang = 'fr-FR'
    phrase.rate = 0.9
    phrase.onend = terminer
    phrase.onerror = terminer
    phraseEnCours = phrase
    window.speechSynthesis.speak(phrase)
  }
  return () => {
    fini = true
    clearTimeout(secours)
    if (phraseEnCours && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    phraseEnCours = null
  }
}

/** Fait taire la voix. */
export function taire() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
