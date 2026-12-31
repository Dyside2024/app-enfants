import { contexteAudio } from '../../ui/voixEnregistrees'
import { dureeDe, type MorceauId } from './partie'

/*
 * La musique du concert : l'accompagnement et la guitare de l'enfant partent ensemble. Une note ratée, et la guitare se
 * tait un instant ; l'accompagnement, lui, ne s'arrête jamais. C'est aussi l'horloge du jeu : les notes suivent ce qu'on entend.
 */

const fichiers = import.meta.glob('../../../content/guitare/*.mp3', { query: '?url&no-inline', import: 'default', eager: true }) as Record<string, string>

const VOLUME = 0.68
/** Combien de temps (s) la guitare se tait après une note ratée. */
const SILENCE = 1.4
/** Un MP3 commence par un petit blanc, que certains appareils gardent. */
const BLANC = 1105 / 44100
/** Sans nouvelle du lecteur pendant ce temps (s), on joue sans le son. */
const PATIENCE = 1.2
/** Après une pause, on reprend un peu avant (s). */
const RECUL = 2

async function charger(c: AudioContext, nom: string): Promise<AudioBuffer> {
  const r = await fetch(fichiers[`../../../content/guitare/${nom}.mp3`])
  if (!r.ok) throw new Error('morceau introuvable')
  const b = await r.arrayBuffer()
  return new Promise((ok, ko) => c.decodeAudioData(b, ok, ko))
}

export class Lecteur {
  private pistes: AudioBuffer[]
  private duree: number
  private c: AudioContext | null = null
  private sources: AudioBufferSourceNode[] = []
  private guitare: GainNode | null = null
  /** L'heure du lecteur au temps 0 du morceau. */
  private origine = 0
  private enMarche = false
  private t = 0
  private muet = 0
  private silence = 0

  private constructor(pistes: AudioBuffer[], duree: number) {
    this.pistes = pistes
    this.duree = duree
  }

  /** Sans son (pas de réseau, appareil muet), le jeu marche quand même. */
  static async charger(id: MorceauId): Promise<Lecteur> {
    const c = contexteAudio()
    let pistes: AudioBuffer[] = []
    if (c) pistes = await Promise.all([charger(c, id + '-accompagnement'), charger(c, id + '-guitare')]).catch(() => [])
    return new Lecteur(pistes, dureeDe(id))
  }

  get temps() {
    return this.t
  }

  jouer() {
    this.enMarche = true
    this.muet = 0
    this.lancer()
  }

  private lancer() {
    this.arreter()
    const c = contexteAudio()
    if (!c || !this.pistes.length || c.state !== 'running' || this.t >= this.duree) return
    this.c = c
    const general = c.createGain()
    // La musique monte en douceur : une reprise au milieu du morceau ne claque pas.
    general.gain.setValueAtTime(0, c.currentTime)
    general.gain.linearRampToValueAtTime(VOLUME, c.currentTime + 0.12)
    general.connect(c.destination)
    this.guitare = c.createGain()
    this.guitare.connect(general)
    const debut = c.currentTime + 0.06
    this.origine = debut - this.t
    this.pistes.forEach((son, i) => {
      const s = c.createBufferSource()
      s.buffer = son
      s.connect(i ? this.guitare! : general)
      s.start(debut, this.t + (son.duration - this.duree > 0.02 ? BLANC : 0))
      this.sources.push(s)
    })
    this.silence = this.muet = 0
  }

  private arreter() {
    for (const s of this.sources) {
      try {
        s.stop()
      } catch {
        /* déjà arrêtée */
      }
      s.disconnect()
    }
    this.sources = []
    this.guitare = null
    this.c = null
  }

  pause() {
    if (!this.enMarche) return
    this.enMarche = false
    this.arreter()
    this.t = Math.max(0, this.t - RECUL)
  }

  /** À chaque image. Entre deux nouvelles du lecteur, le temps avance tout seul : les notes glissent sans à-coups. */
  avancer(dt: number) {
    if (!this.enMarche) return
    const c = this.c
    if (c && c === contexteAudio() && c.state === 'running') {
      // Ce qu'on entend est un peu en retard sur ce que le lecteur prépare, surtout avec un casque sans fil.
      const retard = Math.min(0.35, c.outputLatency || c.baseLatency || 0)
      const vrai = c.currentTime - retard - this.origine
      const ecart = vrai - (this.t + dt)
      const avant = this.t
      // Le lecteur s'est figé (un appel, un autre bruit) : on l'attend un peu, puis on continue sans lui.
      this.muet = c.currentTime === this.heure ? this.muet + dt : 0
      this.heure = c.currentTime
      if (this.muet > PATIENCE) this.arreter()
      this.t = Math.abs(ecart) > 0.12 ? vrai : this.t + dt + ecart * 0.08
      if (this.t < avant && avant - this.t < 0.12) this.t = avant
    } else {
      this.muet += dt
      if (this.muet > PATIENCE || !this.pistes.length) this.t += dt
      // Le son est (re)venu : la musique repart à l'endroit où en est le jeu.
      const ici = contexteAudio()
      if (ici?.state === 'running' && ici.currentTime !== this.heure && this.pistes.length) this.lancer()
      this.heure = ici?.currentTime ?? -1
    }
    if (this.silence > 0 && (this.silence -= dt) <= 0) this.regler(1, 0.12)
  }
  private heure = -1

  private regler(force: number, lent: number) {
    const g = this.guitare?.gain
    if (!g || !this.c) return
    g.cancelScheduledValues(this.c.currentTime)
    g.setTargetAtTime(force, this.c.currentTime, lent)
  }
  bonne() {
    this.silence = 0
    this.regler(1, 0.008)
  }
  ratee() {
    this.silence = SILENCE
    this.regler(0, 0.03)
  }

  /** Une corde touchée sans note : un petit « toc » étouffé. */
  toc() {
    const c = contexteAudio()
    if (c?.state !== 'running') return
    const [o, g] = [c.createOscillator(), c.createGain()]
    o.type = 'triangle'
    o.frequency.setValueAtTime(150, c.currentTime)
    o.frequency.exponentialRampToValueAtTime(70, c.currentTime + 0.07)
    g.gain.setValueAtTime(0.16, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08)
    o.connect(g).connect(c.destination)
    o.start()
    o.stop(c.currentTime + 0.09)
  }

  liberer() {
    this.enMarche = false
    this.arreter()
    this.pistes = []
  }
}
