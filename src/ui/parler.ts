/** Lit un texte à voix haute en français (voix de synthèse de l'appareil). */
export function parler(texte: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const phrase = new SpeechSynthesisUtterance(texte)
  phrase.lang = 'fr-FR'
  phrase.rate = 0.95
  window.speechSynthesis.speak(phrase)
}
