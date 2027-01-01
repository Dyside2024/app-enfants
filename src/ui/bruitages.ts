/**
 * Bruitages de toute l'app (boutons, pages, cartes, étoiles…), fabriqués par le
 * synthétiseur du navigateur : aucun fichier son, aucune voix.
 * Ils passent par le même lecteur que les voix enregistrées, déjà « débloqué »
 * au premier toucher sur iPad/iPhone.
 */
import { contexteAudio, sonPret } from './voixEnregistrees'

/** Volume général des bruitages : discret, la voix reste au premier plan. */
const VOLUME = 0.55

let sortie: GainNode | null = null

function contexte(): AudioContext | null {
  const c = contexteAudio()
  if (!c) return null
  if (c.state !== 'running') void c.resume().catch(() => {})
  // Lecteur fermé et personne n'a touché l'écran : ces bruits partiraient tous ensemble, bien plus tard.
  return sonPret(c) ? c : null
}

function vers(c: AudioContext): AudioNode {
  if (!sortie || sortie.context !== c) {
    sortie = c.createGain()
    sortie.gain.value = VOLUME
    sortie.connect(c.destination)
  }
  return sortie
}

/** Une note (oscillateur) qui peut glisser d'une hauteur à une autre. */
function note(type: OscillatorType, de: number, a: number, duree: number, volume = 0.35, retard = 0) {
  const c = contexte()
  if (!c) return
  const t0 = c.currentTime + 0.01 + retard
  const osc = c.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(de, t0)
  if (a !== de) osc.frequency.exponentialRampToValueAtTime(a, t0 + duree)
  const vol = c.createGain()
  vol.gain.setValueAtTime(0.0001, t0)
  vol.gain.exponentialRampToValueAtTime(volume, t0 + 0.008)
  vol.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
  osc.connect(vol).connect(vers(c))
  osc.start(t0)
  osc.stop(t0 + duree + 0.02)
}

/** Le bruit brut est gardé : une vague de trois secondes, ce sont plus de cent mille nombres à tirer au sort. */
const souffles = new Map<string, AudioBuffer>()
function souffleDe(c: AudioContext, duree: number, forme: 'sec' | 'bosse'): AudioBuffer {
  const cle = duree + forme + c.sampleRate
  let tampon = souffles.get(cle)
  if (tampon) return tampon
  const taille = Math.max(1, Math.floor(c.sampleRate * duree))
  tampon = c.createBuffer(1, taille, c.sampleRate)
  const d = tampon.getChannelData(0)
  for (let i = 0; i < taille; i++) {
    const x = i / taille
    const enveloppe = forme === 'bosse' ? Math.sin(Math.PI * x) * (1 - x * 0.4) : Math.pow(1 - x, 3)
    d[i] = (Math.random() * 2 - 1) * enveloppe
  }
  souffles.set(cle, tampon)
  return tampon
}

/** Un souffle de bruit filtré (papier, carte, claquement…). */
function souffle(opts: {
  duree: number
  volume: number
  type: BiquadFilterType
  de: number
  a?: number
  q?: number
  retard?: number
  /** Forme du volume : 'sec' = attaque nette, 'bosse' = monte puis descend. */
  forme?: 'sec' | 'bosse'
}) {
  const c = contexte()
  if (!c) return
  const { duree, volume, type, de, a = de, q = 1, retard = 0, forme = 'sec' } = opts
  const t0 = c.currentTime + 0.01 + retard
  const bruit = c.createBufferSource()
  bruit.buffer = souffleDe(c, duree, forme)
  const filtre = c.createBiquadFilter()
  filtre.type = type
  filtre.Q.value = q
  filtre.frequency.setValueAtTime(de, t0)
  if (a !== de) filtre.frequency.exponentialRampToValueAtTime(a, t0 + duree)
  const vol = c.createGain()
  vol.gain.value = volume
  bruit.connect(filtre).connect(vol).connect(vers(c))
  bruit.start(t0)
  bruit.stop(t0 + duree + 0.02)
}

// Pour ne pas empiler deux fois le même son au même instant (double toucher…).
const derniers = new Map<string, number>()
function pasTropSouvent(nom: string, ms: number): boolean {
  const t = performance.now()
  if (t - (derniers.get(nom) ?? -1e9) < ms) return false
  derniers.set(nom, t)
  return true
}

/** Tout petit « tic » doux quand on touche un bouton. */
export function jouerTic() {
  if (!pasTropSouvent('tic', 60)) return
  note('sine', 1100, 700, 0.05, 0.16)
}

/** Une page qui se tourne : froissement de papier qui balaie. */
export function jouerPage() {
  if (!pasTropSouvent('page', 150)) return
  souffle({ duree: 0.32, volume: 0.9, type: 'bandpass', de: 900, a: 3800, q: 0.9, forme: 'bosse' })
  souffle({ duree: 0.06, volume: 0.35, type: 'highpass', de: 3000, retard: 0.27 })
}

/** Une carte qu'on retourne : petit « flip » de carton. */
export function jouerCarte() {
  souffle({ duree: 0.09, volume: 0.9, type: 'bandpass', de: 2600, a: 1200, q: 1.4, forme: 'bosse' })
  souffle({ duree: 0.04, volume: 0.5, type: 'lowpass', de: 900, retard: 0.07 })
}

/** Deux cartes pareilles : petit « ding-ding » joyeux. */
export function jouerPaire() {
  note('triangle', 880, 880, 0.18, 0.3)
  note('triangle', 1319, 1319, 0.35, 0.3, 0.1)
  note('sine', 2637, 2637, 0.3, 0.06, 0.1)
}

/** Bonne réponse : « ding » clair qui monte. */
export function jouerJuste() {
  note('triangle', 784, 784, 0.14, 0.3)
  note('triangle', 1175, 1175, 0.32, 0.3, 0.09)
}

/** Mauvaise réponse : « bwoum » grave et doux, pas grondeur. */
export function jouerFaux() {
  note('sine', 330, 250, 0.16, 0.3)
  note('sine', 250, 185, 0.26, 0.3, 0.13)
}

/** Étoiles qui scintillent (une note par étoile, de plus en plus aiguë). */
export function jouerEtoiles(nombre = 3, ecart = 0.15) {
  const gamme = [1047, 1175, 1319, 1568, 1760, 2093]
  for (let i = 0; i < Math.min(nombre, 12); i++) {
    const f = gamme[i % gamme.length] * (i >= gamme.length ? 2 : 1)
    note('sine', f, f, 0.25, 0.18, i * ecart)
    note('triangle', f * 2, f * 2, 0.12, 0.05, i * ecart + 0.02)
  }
}

/** Fin de partie réussie : petit arpège + scintillement. */
export function jouerBravo() {
  note('triangle', 523, 523, 0.14, 0.3, 0)
  note('triangle', 659, 659, 0.14, 0.3, 0.12)
  note('triangle', 784, 784, 0.14, 0.3, 0.24)
  note('triangle', 1047, 1047, 0.45, 0.3, 0.36)
  jouerEtoiles(4, 0.08)
}

/** Deux morceaux de puzzle qui s'échangent : petit glissement. */
export function jouerEchange() {
  souffle({ duree: 0.12, volume: 0.6, type: 'bandpass', de: 700, a: 1600, q: 1.2, forme: 'bosse' })
}

/** Un morceau qui tombe à sa place : « clic » mat. */
export function jouerClic() {
  note('sine', 600, 300, 0.07, 0.3)
  souffle({ duree: 0.03, volume: 0.4, type: 'lowpass', de: 1500 })
}

/** Le « pop » d'un ballon qui éclate. */
export function jouerPop() {
  souffle({ duree: 0.12, volume: 1.2, type: 'bandpass', de: 1800, q: 0.7 })
  note('sine', 420, 70, 0.1, 0.9)
}

/** Un ballon qui se dégonfle en zigzaguant : « pfrrrt », de plus en plus grave. */
export function jouerDegonfle() {
  for (let i = 0; i < 9; i++) note('sawtooth', 520 - i * 38, 380 - i * 32, 0.075, 0.1 - i * 0.006, i * 0.08)
  souffle({ duree: 0.8, volume: 0.35, type: 'bandpass', de: 2400, a: 700, q: 1.2, forme: 'bosse' })
}

/** Le brûleur de la montgolfière : un grand souffle chaud. */
export function jouerFlamme() {
  souffle({ duree: 1.1, volume: 0.7, type: 'lowpass', de: 500, a: 1100, forme: 'bosse' })
}

/** « Hop ! » : le son d'un saut, qui monte. */
export function jouerSaut() {
  note('triangle', 300, 820, 0.18, 0.4)
}

/** « Bonk ! » : on a touché un obstacle. */
export function jouerBonk() {
  note('square', 220, 70, 0.22, 0.25)
}

/** Bip du compte à rebours (aigu = départ). */
export function jouerBip(aigu = false) {
  note('sine', aigu ? 1320 : 660, aigu ? 1320 : 660, aigu ? 0.45 : 0.2, 0.35)
}

/** Le turbo de la voiture : un « zioum » qui monte. */
export function jouerTurbo() {
  note('sawtooth', 180, 900, 0.35, 0.18)
}

/** Une petite note qui monte à chaque prise d'affilée (fruits attrapés, monstres touchés) : 0, 1, 2… */
export function jouerSerie(rang: number) {
  const gamme = [523, 587, 659, 784, 880]
  const n = Math.min(rang, 14)
  const f = gamme[n % 5] * 2 ** Math.floor(n / 5)
  note('triangle', f, f, 0.16, 0.24)
  note('sine', f * 2, f * 2, 0.1, 0.08, 0.03)
}

/** Le rebond sur un trampoline : « boïng ». */
export function jouerRebond() {
  note('sine', 160, 720, 0.3, 0.45)
  note('triangle', 320, 980, 0.22, 0.14, 0.05)
}

/** Plouf dans l'eau. */
export function jouerPlouf() {
  souffle({ duree: 0.4, volume: 1.1, type: 'lowpass', de: 1800, a: 350 })
  note('sine', 420, 110, 0.22, 0.4)
}

/** Le mode super démarre : un arpège rapide qui grimpe. */
export function jouerSuper() {
  ;[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => note('triangle', f, f, 0.2, 0.26, i * 0.06))
  note('sawtooth', 220, 1100, 0.45, 0.1)
}

/** Quelque chose de gros vole en éclats. */
export function jouerCasse() {
  souffle({ duree: 0.28, volume: 1.1, type: 'lowpass', de: 2600, a: 300 })
  note('sine', 170, 45, 0.22, 0.6)
}

/** Un missile qui part : petit « piou » très doux, car il revient souvent. */
export function jouerMissile() {
  note('triangle', 980, 360, 0.11, 0.09)
}

/** Une lame qui fend l'air. `leger` : un fruit qui s'élance. */
export function jouerLame(leger = false) {
  if (!pasTropSouvent(leger ? 'elan' : 'lame', leger ? 70 : 190)) return
  if (leger) souffle({ duree: 0.16, volume: 0.22, type: 'bandpass', de: 320, a: 900, q: 1, forme: 'bosse' })
  else souffle({ duree: 0.15, volume: 0.4, type: 'bandpass', de: 1500, a: 4200, q: 1.3, forme: 'bosse' })
}

/** Un fruit tranché : un « tchac » net et juteux. */
export function jouerTranche() {
  if (!pasTropSouvent('tranche', 35)) return
  souffle({ duree: 0.05, volume: 0.8, type: 'highpass', de: 3600 })
  souffle({ duree: 0.17, volume: 0.95, type: 'bandpass', de: 1500, a: 420, q: 1.6, retard: 0.015 })
  note('sine', 260, 110, 0.09, 0.4, 0.01)
}

/** Le temps gèle : des notes de cristal qui descendent. */
export function jouerGel() {
  ;[2093, 1760, 1397, 1047].forEach((f, i) => note('sine', f, f, 0.5, 0.16, i * 0.09))
  souffle({ duree: 0.5, volume: 0.3, type: 'highpass', de: 5000, a: 2500 })
}

/** Un boss arrive : trois coups graves, comme de gros pas. */
export function jouerBoss() {
  for (const retard of [0, 0.35, 0.7]) note('sawtooth', 130, 60, 0.3, 0.22, retard)
}

/** Petite fanfare d'arrivée (trois notes). */
export function jouerArrivee() {
  note('triangle', 523, 523, 0.15, 0.35, 0)
  note('triangle', 659, 659, 0.15, 0.35, 0.15)
  note('triangle', 784, 784, 0.4, 0.35, 0.3)
}

/** Alma ronronne : un grondement tout doux, qui va et vient. */
export function jouerRonron() {
  for (let i = 0; i < 30; i++) {
    const force = Math.sin(((i % 15) / 15) * Math.PI)
    if (force > 0.1) note('triangle', i < 15 ? 58 : 50, i < 15 ? 52 : 45, 0.045, 0.32 * force, i * 0.052)
  }
}

/** Un petit miaulement. */
export function jouerMiaou() {
  if (!pasTropSouvent('miaou', 1500)) return
  note('sawtooth', 620, 940, 0.14, 0.05)
  note('sawtooth', 940, 520, 0.34, 0.06, 0.13)
  note('sine', 930, 520, 0.34, 0.16, 0.13)
}

/** Le cri de l'animal de compagnie : doux, jamais effrayant, même pour le crocodile. */
export function jouerCri(animal: string) {
  if (animal === 'chat') return jouerMiaou()
  if (!pasTropSouvent('cri', 900)) return
  if (animal === 'chien') for (const r of [0, 0.2]) { note('sawtooth', 420, 230, 0.1, 0.09, r); note('triangle', 380, 190, 0.12, 0.3, r) }
  else if (animal === 'renard') for (const r of [0, 0.15, 0.3]) note('triangle', 760, 520, 0.09, 0.2, r)
  else if (animal === 'cochon') for (const r of [0, 0.17, 0.34]) note('sine', 900, 1700, 0.13, 0.18, r)
  else if (animal === 'lapin') for (const r of [0, 0.12, 0.24]) souffle({ duree: 0.07, volume: 0.25, type: 'bandpass', de: 1800, a: 900, q: 2, retard: r })
  else if (animal === 'herisson') for (const r of [0, 0.13, 0.26, 0.39]) souffle({ duree: 0.09, volume: 0.22, type: 'bandpass', de: 1100, a: 700, q: 4, retard: r, forme: 'bosse' })
  else if (animal === 'tortue') { note('sine', 300, 420, 0.22, 0.25); note('sine', 420, 340, 0.25, 0.2, 0.22) }
  else if (animal === 'perroquet') { note('sawtooth', 1100, 1900, 0.1, 0.05); note('sawtooth', 1700, 900, 0.22, 0.06, 0.12); note('triangle', 1500, 1000, 0.2, 0.14, 0.12) }
  else if (animal === 'serpent') souffle({ duree: 0.6, volume: 0.16, type: 'highpass', de: 4200, a: 5600, forme: 'bosse' })
  else if (animal === 'crocodile') { souffle({ duree: 0.05, volume: 0.5, type: 'lowpass', de: 1500, a: 500 }); souffle({ duree: 0.05, volume: 0.5, type: 'lowpass', de: 1500, a: 500, retard: 0.17 }) }
}
/** « Oh ! » : quelqu'un sursaute, pour de rire. */
export function jouerSursaut(hauteur = 1) {
  if (!pasTropSouvent('sursaut', 1200)) return
  note('triangle', 420 * hauteur, 820 * hauteur, 0.16, 0.26)
  note('triangle', 800 * hauteur, 560 * hauteur, 0.2, 0.2, 0.16)
}

/** Un petit rire : « hi hi hi ». `hauteur` : grave pour Papa, aigu pour un enfant. */
export function jouerRire(hauteur = 1) {
  for (let i = 0; i < 4; i++) note('triangle', (430 - i * 18) * hauteur, (330 - i * 16) * hauteur, 0.09, 0.2, i * 0.13)
}

/** Quelqu'un parle, sans vrais mots : quelques notes douces. */
export function jouerMots(hauteur = 1) {
  const n = 3 + Math.floor(Math.random() * 3)
  for (let i = 0; i < n; i++) {
    const f = (240 + Math.random() * 130) * hauteur
    note('triangle', f, f * (0.85 + Math.random() * 0.3), 0.13, 0.16, i * 0.16)
  }
}

/** Trois ou quatre notes de guitare, toujours justes entre elles. */
let accord = 0
export function jouerGuitare() {
  if (!pasTropSouvent('guitare', 700)) return
  const accords = [[196, 247, 294, 392], [165, 196, 247, 330], [131, 196, 262, 330], [147, 220, 294, 370]]
  const a = accords[Math.floor(accord++ / 2) % accords.length]
  for (let i = 0; i < 4; i++) {
    const f = a[(i * 3 + accord) % 4]
    note('triangle', f, f * 0.998, 0.7, 0.2, i * 0.17)
    note('sine', f * 2, f * 2, 0.3, 0.05, i * 0.17)
  }
}

/** Une corde de guitare pincée. */
export function jouerCorde(f: number) {
  note('triangle', f, f * 0.998, 0.9, 0.34)
  note('sawtooth', f, f, 0.16, 0.05)
  note('sine', f * 2, f * 2, 0.5, 0.08)
}

/** Le petit dinosaure rugit : grave, mais pas effrayant. */
export function jouerRugir() {
  if (!pasTropSouvent('rugir', 700)) return
  note('sawtooth', 210, 95, 0.75, 0.16)
  note('square', 150, 70, 0.7, 0.07, 0.04)
  souffle({ duree: 0.7, volume: 0.4, type: 'lowpass', de: 900, a: 250, forme: 'bosse' })
}

/** La petite voiture démarre. */
export function jouerVroum() {
  if (!pasTropSouvent('vroum', 400)) return
  note('sawtooth', 90, 230, 0.7, 0.13)
  note('square', 180, 460, 0.55, 0.03)
}

/** « Tchou tchou ! » */
export function jouerTchou() {
  if (!pasTropSouvent('tchou', 900)) return
  for (const r of [0, 0.38]) for (const f of [587, 740]) note('triangle', f, f * 0.985, r ? 0.55 : 0.28, 0.15, r)
}

/** Un petit « clic » d'interrupteur. */
export function jouerInterrupteur() {
  note('square', 1500, 900, 0.025, 0.1)
  note('sine', 420, 300, 0.05, 0.2, 0.02)
}

/** Une tour de cubes qui s'écroule. */
export function jouerEcroule() {
  for (let i = 0; i < 6; i++) note('triangle', 260 + Math.random() * 220, 140, 0.08, 0.26, 0.12 + i * 0.075 + Math.random() * 0.04)
}

/** Des croquettes qui tombent dans la gamelle. */
export function jouerCroquettes() {
  for (let i = 0; i < 6; i++) souffle({ duree: 0.035, volume: 0.5, type: 'bandpass', de: 1900 + Math.random() * 1500, q: 3, retard: i * 0.07 + Math.random() * 0.03 })
}

/** Deux mains qui se tapent. */
export function jouerTape() {
  souffle({ duree: 0.09, volume: 1, type: 'bandpass', de: 1500, a: 900, q: 0.8, retard: 0.28 })
}

/** Le ressort du matelas, tout doux. */
export function jouerRessort() {
  note('sine', 170, 330, 0.16, 0.22)
}

/** L'eau du bain qui clapote, et une bulle qui éclate. */
export function jouerClapotis() {
  souffle({ duree: 0.45, volume: 0.3, type: 'bandpass', de: 500, a: 1300, q: 1.2, forme: 'bosse' })
  note('sine', 500, 1100, 0.06, 0.16, 0.5)
  note('sine', 700, 1400, 0.05, 0.12, 0.72)
}

/** Un coup de brosse. */
export function jouerBrosse() {
  souffle({ duree: 0.3, volume: 0.35, type: 'bandpass', de: 2200, a: 3400, q: 0.8, forme: 'bosse' })
}

/** Une lame de xylophone : la note `f`, claire et ronde. */
export function jouerNote(f: number) {
  note('sine', f, f, 0.7, 0.4)
  note('triangle', f * 3, f * 3, 0.16, 0.07)
  note('sine', f * 4, f * 4, 0.08, 0.06)
}

/** La cloche de l'école : trois coups. */
export function jouerCloche() {
  if (!pasTropSouvent('cloche', 900)) return
  for (let i = 0; i < 4; i++)
    for (const [k, v] of [[1, 0.2], [2.4, 0.11], [3.1, 0.06]]) note('sine', 660 * k, 657 * k, 0.8, v, i * 0.32)
}

/** « Ding dong » : quelqu'un sonne à la porte. */
export function jouerSonnette() {
  note('sine', 784, 784, 0.7, 0.35)
  note('triangle', 1568, 1568, 0.3, 0.06)
  note('sine', 622, 622, 1.1, 0.35, 0.42)
  note('triangle', 1244, 1244, 0.4, 0.06, 0.42)
}

/** La sonnette du vélo : « dring dring ». */
export function jouerTimbre() {
  if (!pasTropSouvent('timbre', 260)) return
  for (let i = 0; i < 8; i++) {
    const t = i * 0.055 + (i > 3 ? 0.16 : 0)
    note('sine', 2350, 2340, 0.32, 0.13, t)
    note('sine', 3520, 3500, 0.2, 0.05, t)
  }
}

/** Les roues sur les pavés : de petits chocs. */
export function jouerPaves() {
  if (!pasTropSouvent('paves', 95)) return
  souffle({ duree: 0.05, volume: 0.07, type: 'lowpass', de: 420 + Math.random() * 220, q: 1 })
}

/** L'appareil photo. */
export function jouerPhoto() {
  souffle({ duree: 0.05, volume: 0.3, type: 'highpass', de: 2600, q: 1 })
  souffle({ duree: 0.09, volume: 0.22, type: 'bandpass', de: 1500, q: 1, retard: 0.09 })
}

/** La craie ou la brosse qui frotte. */
export function jouerCraie() {
  if (!pasTropSouvent('craie', 130)) return
  souffle({ duree: 0.1, volume: 0.1, type: 'bandpass', de: 3200 + Math.random() * 900, q: 1.5, forme: 'bosse' })
}

/** Deux billes qui se cognent. `force` de 0 à 1. */
export function jouerBille(force = 1) {
  if (!pasTropSouvent('bille', 25)) return
  note('sine', 2300 + Math.random() * 500, 2100, 0.05, 0.04 + 0.16 * force)
}

/** Le poney hennit. */
export function jouerHennir() {
  if (!pasTropSouvent('hennir', 1200)) return
  for (let i = 0; i < 9; i++) note('sawtooth', 880 - i * 48 + (i % 2) * 90, 820 - i * 52, 0.085, 0.055 - i * 0.003, i * 0.075)
  souffle({ duree: 0.35, volume: 0.35, type: 'lowpass', de: 700, a: 300, retard: 0.68, forme: 'bosse' })
}

/** Un sabot qui se pose : « cloc ». */
export function jouerSabot(sable = true) {
  if (!pasTropSouvent('sabot', 90)) return
  if (sable) souffle({ duree: 0.07, volume: 0.55, type: 'lowpass', de: 420, a: 160 })
  else note('sine', 520 + Math.random() * 90, 300, 0.05, 0.22)
}

/** « Coin coin ! » */
export function jouerCoin() {
  if (!pasTropSouvent('coin', 350)) return
  for (const r of [0, 0.19]) {
    note('sawtooth', 430, 300, 0.12, 0.09, r)
    note('square', 860, 600, 0.09, 0.025, r)
  }
}

/** « Cot cot » : une poule. */
export function jouerPoule() {
  if (!pasTropSouvent('poule', 400)) return
  for (const [r, f] of [[0, 420], [0.13, 400], [0.27, 620]]) note('sawtooth', f, f * 0.72, 0.09, 0.07, r)
}

/** Une petite musique de manège : quelques notes de limonaire. */
let tourLimonaire = 0
export function jouerLimonaire() {
  const air = [523, 659, 784, 659, 698, 587, 494, 587, 523, 659, 784, 1047, 988, 784, 523, 0]
  const f = air[tourLimonaire++ % air.length]
  if (!f) return
  note('square', f, f, 0.2, 0.035)
  note('triangle', f / 2, f / 2, 0.24, 0.12)
  note('sine', f * 2, f * 2, 0.16, 0.04)
}

/** Des gens qui applaudissent. */
export function jouerApplaudir() {
  for (let i = 0; i < 26; i++) souffle({ duree: 0.05, volume: 0.28, type: 'bandpass', de: 1100 + Math.random() * 900, q: 1, retard: i * 0.045 + Math.random() * 0.04 })
}

/** Un anneau de métal qu'on décroche. */
export function jouerAnneau() {
  note('sine', 1760, 1760, 0.4, 0.2)
  note('sine', 2637, 2637, 0.6, 0.14, 0.05)
}

/** La sirène des pompiers : « pin pon », tout doux. */
export function jouerSirene() {
  if (!pasTropSouvent('sirene', 1000)) return
  for (let i = 0; i < 2; i++) {
    note('triangle', 435, 435, 0.42, 0.2, i * 0.9)
    note('triangle', 580, 580, 0.42, 0.2, i * 0.9 + 0.45)
  }
}

/** Le marteau sur un clou. */
export function jouerMarteau() {
  note('square', 900, 620, 0.05, 0.1)
  souffle({ duree: 0.06, volume: 0.3, type: 'bandpass', de: 1900, q: 2 })
}

/** La scie dans le bois. */
export function jouerScie() {
  if (!pasTropSouvent('scie', 170)) return
  souffle({ duree: 0.17, volume: 0.2, type: 'bandpass', de: 1500 + Math.random() * 500, a: 2300, q: 2.5, forme: 'bosse' })
}

/** L'eau qui coule : arrosoir ou lance. */
export function jouerEau(fort = false) {
  if (!pasTropSouvent('eau', 140)) return
  souffle({ duree: 0.24, volume: fort ? 0.14 : 0.08, type: 'highpass', de: fort ? 1500 : 2600, a: 3200, q: 0.7, forme: 'bosse' })
}

/** L'ascenseur arrive. */
export function jouerDing() {
  note('sine', 1319, 1319, 0.9, 0.22)
  note('sine', 2637, 2637, 0.5, 0.05)
}

/** Le moteur du camion. */
export function jouerMoteur() {
  if (!pasTropSouvent('moteur', 150)) return
  note('sawtooth', 62 + Math.random() * 8, 58, 0.2, 0.05)
}


/**
 * Le « tic » sur tous les boutons de l'app, sauf ceux qui ont déjà leur propre son
 * (cartes, ballons, morceaux de puzzle, zones des histoires) ou marqués data-muet.
 */
const SANS_TIC = ['.jx-carte', '.jx-ballon', '.jx-piece', '.zone-choix', '.zone-toucher', '[data-muet]'].join(',')
export function activerTicBoutons() {
  window.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element | null)?.closest?.(['button', '[role=button]'].join(','))
      if (!el || el.matches(SANS_TIC) || (el as HTMLButtonElement).disabled) return
      jouerTic()
    },
    { capture: true, passive: true },
  )
}

/** Une vague qui arrive sur le sable, puis se retire. */
export function jouerVague(force = 1) {
  souffle({ duree: 1.7, volume: 0.16 * force, type: 'lowpass', de: 500, a: 1500, q: 0.6, forme: 'bosse' })
  souffle({ duree: 1.4, volume: 0.07 * force, type: 'highpass', de: 2600, a: 1700, q: 0.5, forme: 'bosse', retard: 1 })
}

/** Le cri d'une mouette, au loin. */
export function jouerMouette() {
  if (!pasTropSouvent('mouette', 1500)) return
  for (let i = 0; i < 3; i++) {
    note('sawtooth', 1150 - i * 60, 720, 0.24, 0.035, i * 0.3)
    note('triangle', 1700 - i * 80, 1050, 0.22, 0.05, i * 0.3)
  }
}

/** Une pelletée de sable. */
export function jouerSable() {
  souffle({ duree: 0.24, volume: 0.5, type: 'bandpass', de: 2400, a: 1200, q: 0.7, forme: 'bosse' })
}

/** Un énorme plouf. */
export function jouerGrosPlouf() {
  note('sine', 300, 55, 0.35, 0.55)
  souffle({ duree: 0.85, volume: 1.2, type: 'lowpass', de: 2400, a: 260 })
  souffle({ duree: 0.9, volume: 0.25, type: 'highpass', de: 2200, a: 3600, retard: 0.2, forme: 'bosse' })
}

/** Le dauphin : de petits clics, puis un sifflement. */
export function jouerDauphin() {
  for (let i = 0; i < 5; i++) note('square', 2300, 1900, 0.03, 0.05, i * 0.05)
  note('sine', 1500, 2900, 0.28, 0.16, 0.3)
  note('sine', 2900, 1900, 0.2, 0.12, 0.6)
}

/** La corne de brume d'un bateau : un long « pouêt » grave. */
export function jouerCorne() {
  if (!pasTropSouvent('corne', 700)) return
  for (const [f, v] of [[147, 0.2], [196, 0.14], [294, 0.05]]) note('triangle', f, f * 0.985, 0.95, v)
  note('sawtooth', 147, 144, 0.9, 0.035)
}

// ---------- La neige ----------
/** Un pas dans la neige : un petit crissement. */
export function jouerPas() {
  if (!pasTropSouvent('pas', 330)) return
  souffle({ duree: 0.12, volume: 0.09, type: 'bandpass', de: 1500, a: 2300, q: 1.1, forme: 'bosse' })
}
/** Une boule de neige s'écrase. */
export function jouerNeige() {
  if (!pasTropSouvent('neige', 60)) return
  note('sine', 190, 80, 0.12, 0.3)
  souffle({ duree: 0.26, volume: 0.55, type: 'lowpass', de: 2600, a: 500 })
}
/** Le souffle de la glisse ; à redire sans cesse pendant la descente. */
export function jouerGlisse(force = 1) {
  if (!pasTropSouvent('glisse', 330)) return
  souffle({ duree: 0.7, volume: 0.13 * force, type: 'bandpass', de: 900, a: 1500, q: 0.5, forme: 'bosse' })
}
/** Les patins sur la glace. */
export function jouerPatin() {
  if (!pasTropSouvent('patin', 420)) return
  souffle({ duree: 0.3, volume: 0.1, type: 'bandpass', de: 3600, a: 5200, q: 2.2, forme: 'bosse' })
}
/** On boit quelque chose de chaud. */
export function jouerGorgee() {
  for (let i = 0; i < 2; i++) note('sine', 240 + i * 60, 420, 0.11, 0.2, i * 0.17)
}
