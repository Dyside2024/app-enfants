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

/** Un petit son simple (oscillateur) qui glisse d'une note à une autre. */
function note(type: OscillatorType, de: number, a: number, duree: number, volume = 0.35, retard = 0) {
  const c = contexte()
  if (!c) return
  const t0 = c.currentTime + 0.01 + retard
  const osc = c.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(de, t0)
  osc.frequency.exponentialRampToValueAtTime(a, t0 + duree)
  const vol = c.createGain()
  vol.gain.setValueAtTime(volume, t0)
  vol.gain.exponentialRampToValueAtTime(0.001, t0 + duree)
  osc.connect(vol).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + duree + 0.02)
}

/** « Hop ! » : le son d'un saut, qui monte. */
export function jouerSaut() {
  note('triangle', 300, 820, 0.18, 0.4)
}

/** « Bonk ! » : on a touché un obstacle. */
export function jouerBonk() {
  note('square', 220, 70, 0.22, 0.25)
}

/** Bip du compte à rebours (aigu = « partez »). */
export function jouerBip(aigu = false) {
  note('sine', aigu ? 1320 : 660, aigu ? 1320 : 660, aigu ? 0.45 : 0.2, 0.35)
}

/** Le turbo de la voiture : un « zioum » qui monte. */
export function jouerTurbo() {
  note('sawtooth', 180, 900, 0.35, 0.18)
}

/** Petite fanfare d'arrivée (trois notes). */
export function jouerArrivee() {
  note('triangle', 523, 523, 0.15, 0.35, 0)
  note('triangle', 659, 659, 0.15, 0.35, 0.15)
  note('triangle', 784, 784, 0.4, 0.35, 0.3)
}
