import { contexteAudio } from '../../ui/voixEnregistrees'

/** Fabrique un ron-ron de chat (sans fichier son) avec le synthétiseur du navigateur. */
export function jouerRonron(duree = 3): Promise<void> {
  const ctx = contexteAudio()
  if (!ctx) return Promise.resolve()
  const t0 = ctx.currentTime + 0.05

  // Bruit grave (bruit « brun ») qui sert de matière au ron-ron.
  const taille = Math.floor(ctx.sampleRate * duree)
  const tampon = ctx.createBuffer(1, taille, ctx.sampleRate)
  const d = tampon.getChannelData(0)
  let dernier = 0
  for (let i = 0; i < taille; i++) {
    dernier = (dernier + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = dernier * 3.5
  }
  const bruit = ctx.createBufferSource()
  bruit.buffer = tampon

  const filtre = ctx.createBiquadFilter()
  filtre.type = 'lowpass'
  filtre.frequency.value = 380

  // Vibration rapide (environ 26 fois par seconde), comme la gorge du chat.
  const vibration = ctx.createGain()
  vibration.gain.value = 0.5
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 26
  const profondeur = ctx.createGain()
  profondeur.gain.value = 0.5
  lfo.connect(profondeur).connect(vibration.gain)

  // Respiration : on inspire, on expire, environ toutes les 1,4 secondes.
  const souffle = ctx.createGain()
  souffle.gain.setValueAtTime(0, t0)
  for (let t = 0; t < duree; t += 1.4) {
    souffle.gain.linearRampToValueAtTime(0.9, t0 + t + 0.3)
    souffle.gain.linearRampToValueAtTime(0.55, t0 + t + 0.75)
    souffle.gain.linearRampToValueAtTime(1, t0 + t + 1.0)
    souffle.gain.linearRampToValueAtTime(0.1, t0 + t + 1.4)
  }
  souffle.gain.linearRampToValueAtTime(0, t0 + duree)

  bruit.connect(filtre).connect(vibration).connect(souffle).connect(ctx.destination)
  bruit.start(t0)
  lfo.start(t0)
  bruit.stop(t0 + duree)
  lfo.stop(t0 + duree)

  return new Promise((ok) => {
    bruit.onended = () => ok()
    // Si le son ne part pas, l'histoire continue quand même.
    setTimeout(ok, duree * 1000 + 800)
  })
}
