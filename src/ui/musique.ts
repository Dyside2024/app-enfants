/**
 * Musique d'ambiance : une petite boucle par espace (content/musique/*.mp3),
 * composée par scripts/musique/generer.py, et par mondes.py pour chaque monde en 3D. Jamais de musique dans les histoires.
 *
 * Chaque écran dit ce qu'il veut avec `useMusique` : un nom, `null` (silence)
 * ou `undefined` (rien à dire, on garde la musique de l'écran qui le contient).
 * La musique baisse toute seule quand une voix parle.
 */
import { useEffect } from 'react'
import type { MondeId } from '../mondes/base/types'
import { contexteAudio, decoder, suivreLecteur, suivreVoix } from './voixEnregistrees'

/** Chaque monde en 3D a la sienne ; `velo` : sur le vélo de Papa et dans le train. */
export type NomMusique = MondeId | 'appartement' | 'velo' | 'accueil' | 'jeux' | 'course' | 'saut' | 'devoirs' | 'dessin'

const fichiers = import.meta.glob('../../content/musique/*.mp3', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Les fichiers débordent de MARGE secondes de chaque côté : on boucle à l'intérieur, sans coupure. */
const MARGE = 0.5
/** Durée exacte de chaque boucle en secondes (affichée par generer.py et mondes.py). */
const DUREES: Record<NomMusique, number> = {
  accueil: 38.4,
  jeux: 33.1034,
  course: 38.9189,
  saut: 29.0909,
  devoirs: 40,
  dessin: 64,
  appartement: 65.4545,
  velo: 60.9524,
  ecole: 64,
  parc: 62.6087,
  poneys: 66.2069,
  plage: 68.5714,
  rue: 63.1579,
  ski: 60.9524,
  dieppe: 53.3333,
}
/** Volume de chaque musique : discret partout, encore plus bas pendant les devoirs. */
const VOLUMES: Record<NomMusique, number> = {
  accueil: 0.3,
  jeux: 0.28,
  course: 0.36,
  saut: 0.34,
  devoirs: 0.16,
  dessin: 0.3,
  appartement: 0.26,
  velo: 0.28,
  ecole: 0.26,
  parc: 0.26,
  poneys: 0.26,
  plage: 0.26,
  rue: 0.26,
  ski: 0.26,
  dieppe: 0.26,
}
/** Part du volume gardée pendant qu'une voix parle. */
const SOUS_LA_VOIX = 0.25

interface Lecture {
  nom: NomMusique
  source: AudioBufferSourceNode
  volume: GainNode
}

let active = false
let voixParle = false
let lecture: Lecture | null = null
/** Baisse commune à toutes les musiques quand une voix parle. */
let baisse: GainNode | null = null
let attente: ReturnType<typeof setTimeout> | undefined
let jeton = 0
const demandes = new Map<symbol, { nom: NomMusique | null; priorite: number }>()

// On ne garde en mémoire que la dernière musique décodée (elles sont grosses une fois décodées).
let enMemoire: { nom: NomMusique; son: Promise<AudioBuffer> } | null = null

function charger(c: AudioContext, nom: NomMusique): Promise<AudioBuffer> {
  if (enMemoire?.nom === nom) return enMemoire.son
  const son = fetch(fichiers[`../../content/musique/${nom}.mp3`])
    .then((r) => {
      if (!r.ok) throw new Error('musique introuvable')
      return r.arrayBuffer()
    })
    .then((b) => decoder(c, b))
  enMemoire = { nom, son }
  son.catch(() => {
    if (enMemoire?.son === son) enMemoire = null
  })
  return son
}

function voulue(): NomMusique | null {
  if (!active || document.visibilityState === 'hidden') return null
  let choix: { nom: NomMusique | null; priorite: number } | null = null
  for (const d of demandes.values()) if (!choix || d.priorite >= choix.priorite) choix = d
  return choix?.nom ?? null
}

function arreter(fondu: number) {
  if (!lecture) return
  const { source, volume } = lecture
  lecture = null
  const t = volume.context.currentTime
  volume.gain.cancelScheduledValues(t)
  volume.gain.setTargetAtTime(0, t, fondu / 4)
  source.stop(t + fondu)
}

let contexteSuivi: AudioContext | null = null

function actualiser() {
  // Le lecteur a été remplacé (voir voixEnregistrees.ts) : la musique repart dans le neuf.
  if (lecture && lecture.volume.context !== contexteAudio()) arreter(0.1)
  const nom = voulue()
  if (nom === (lecture?.nom ?? null)) {
    jeton++ // annule un chargement devenu inutile
    return
  }
  arreter(document.visibilityState === 'hidden' ? 0.05 : 0.8)
  const moi = ++jeton
  if (!nom) return
  const c = contexteAudio()
  if (!c) return
  if (contexteSuivi !== c) {
    contexteSuivi = c
    // Sur iPad/iPhone, le son ne s'ouvre qu'au premier toucher : la musique démarre à ce moment-là.
    c.addEventListener('statechange', () => {
      if (c.state === 'running') prevoir()
    })
  }
  if (c.state !== 'running') return
  charger(c, nom)
    .then((son) => {
      if (moi !== jeton || voulue() !== nom) return
      if (!baisse || baisse.context !== c) {
        baisse = c.createGain()
        baisse.gain.value = voixParle ? SOUS_LA_VOIX : 1
        baisse.connect(c.destination)
      }
      const source = c.createBufferSource()
      source.buffer = son
      source.loop = true
      source.loopStart = MARGE
      source.loopEnd = MARGE + DUREES[nom]
      const volume = c.createGain()
      volume.gain.setValueAtTime(0, c.currentTime)
      volume.gain.linearRampToValueAtTime(VOLUMES[nom], c.currentTime + 1.2)
      source.connect(volume).connect(baisse)
      source.start(0, MARGE)
      lecture = { nom, source, volume }
    })
    .catch(() => {
      // Le réseau ou le lecteur a flanché : on réessaie plus tard, l'app marche quand même sans musique.
      if (moi === jeton) setTimeout(() => moi === jeton && prevoir(), 8000)
    })
}

/** Laisse le nouvel écran s'installer avant de choisir (évite un trou entre deux écrans). */
function prevoir() {
  clearTimeout(attente)
  attente = setTimeout(actualiser, 60)
}

/** Active ou coupe la musique (réglage de l'espace parent). */
export function reglerMusique(oui: boolean) {
  active = oui
  prevoir()
}

/** La musique de cet écran. L'écran le plus précis (plus grande priorité) l'emporte. */
export function useMusique(nom: NomMusique | null | undefined, priorite = 0) {
  useEffect(() => {
    if (nom === undefined) return
    const cle = Symbol('musique')
    demandes.set(cle, { nom, priorite })
    prevoir()
    return () => {
      demandes.delete(cle)
      prevoir()
    }
  }, [nom, priorite])
}

suivreLecteur(prevoir)

let voixEnregistree = false
let autreSon = false

/** Baisse la musique pendant un autre son (la guitare de Papa, quelqu'un qui parle dans l'appartement). */
export function baisserMusique(oui: boolean) {
  if (oui === autreSon) return
  autreSon = oui
  regler()
}

suivreVoix((parle) => {
  voixEnregistree = parle
  regler()
})

function regler() {
  const parle = voixEnregistree || autreSon
  if (parle === voixParle) return
  voixParle = parle
  if (!baisse) return
  const t = baisse.context.currentTime
  baisse.gain.cancelScheduledValues(t)
  // Baisse vite quand la voix commence, remonte doucement après.
  baisse.gain.setTargetAtTime(parle ? SOUS_LA_VOIX : 1, parle ? t : t + 0.3, parle ? 0.06 : 0.4)
}

// App en arrière-plan ou écran éteint : silence tout de suite, reprise au retour.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') actualiser()
  else prevoir()
})
