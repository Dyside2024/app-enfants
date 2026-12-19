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
