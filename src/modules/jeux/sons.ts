/** Petits bruitages des jeux, fabriqués par le synthétiseur du navigateur (sans fichier son). */

let ctx: AudioContext | null = null

function contexte(): AudioContext | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx ??= new AC()
  // Sur iPad, le son ne part qu'après un toucher : on relance le contexte à chaque fois.
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Le « pop » d'un ballon qui éclate. */
export function jouerPop() {
  const c = contexte()
  if (!c) return
  const t0 = c.currentTime + 0.01

  // Claquement : un souffle de bruit très court, aigu.
  const taille = Math.floor(c.sampleRate * 0.12)
  const tampon = c.createBuffer(1, taille, c.sampleRate)
  const d = tampon.getChannelData(0)
  for (let i = 0; i < taille; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / taille, 4)
  const bruit = c.createBufferSource()
  bruit.buffer = tampon
  const filtre = c.createBiquadFilter()
  filtre.type = 'bandpass'
  filtre.frequency.value = 1800
  filtre.Q.value = 0.7
  const volBruit = c.createGain()
  volBruit.gain.setValueAtTime(1.2, t0)
  volBruit.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12)
  bruit.connect(filtre).connect(volBruit).connect(c.destination)

  // « Boum » grave qui descend très vite, pour donner du corps au pop.
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(420, t0)
  osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.09)
  const volOsc = c.createGain()
  volOsc.gain.setValueAtTime(0.9, t0)
  volOsc.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1)
  osc.connect(volOsc).connect(c.destination)

  bruit.start(t0)
  osc.start(t0)
  bruit.stop(t0 + 0.13)
  osc.stop(t0 + 0.11)
}
