/**
 * Voix enregistrées d'avance (content/voix/*.mp3), bien plus naturelles que la voix de l'appareil.
 * Fabriquées par scripts/voix/generer.py avec la voix libre Kyutai Pocket TTS.
 *
 * Chaque fichier porte l'empreinte de son texte (fonction `cle`, même règle que dans le script).
 * Un texte est joué s'il a son fichier, ou s'il se découpe en phrases qui en ont toutes un
 * (« Le chat dort. Bravo ! » = « Le chat dort. » + « Bravo ! »), sinon il est dit par morceaux enregistrés.
 * La voix de synthèse de l'appareil n'est jamais utilisée.
 */

// « no-inline » : chaque son reste un fichier à part (sinon les petits sons gonfleraient le code de l'app).
const fichiers = import.meta.glob('../../content/voix/*.mp3', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>

const SONS = new Map<string, string>()
for (const [chemin, url] of Object.entries(fichiers)) {
  SONS.set(chemin.split('/').pop()!.replace(/\.mp3$/, ''), url)
}

function normaliser(texte: string) {
  return texte.normalize('NFC').replace(/'/g, '’').replace(/\s+/g, ' ').trim()
}

/** Empreinte FNV-1a 32 bits du texte normalisé (8 caractères hexadécimaux). */
export function cle(texte: string): string {
  let h = 0x811c9dc5
  for (const octet of new TextEncoder().encode(normaliser(texte))) {
    h ^= octet
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

// Ponctuation et signes qu'on peut enlever au bord d'un morceau pour lui trouver un son.
const BORDS = /^[\s,;:.!?…«»"“”()—–-]+|[\s,;:.!?…«»"“”()—–-]+$/gu

/** Le son de ce morceau de texte, en essayant aussi sans la ponctuation du bord et sans la majuscule. */
function sonDe(morceau: string): string | undefined {
  const exact = SONS.get(cle(morceau))
  if (exact) return exact
  const nu = morceau.replace(BORDS, '')
  if (!nu) return undefined
  const autres = [nu, nu.charAt(0).toLowerCase() + nu.slice(1), nu.charAt(0).toUpperCase() + nu.slice(1)]
  for (const t of new Set(autres)) {
    for (const fin of ['', '.', ' !', ' ?']) {
      const url = SONS.get(cle(t + fin))
      if (url) return url
    }
  }
  return undefined
}

/**
 * Une phrase sans son à elle : on la dit par morceaux enregistrés (le plus long morceau
 * possible à chaque fois, par exemple « Bravo » + « Chloé » + « Tu as gagné » + « 3 » + « étoiles »).
 * Un mot sans enregistrement est sauté.
 */
function parMorceaux(phrase: string, urls: string[]) {
  const mots = phrase.split(' ')
  let i = 0
  while (i < mots.length) {
    let pris = 1
    for (let j = mots.length; j > i; j--) {
      const url = sonDe(mots.slice(i, j).join(' '))
      if (url) {
        urls.push(url)
        pris = j - i
        break
      }
    }
    i += pris
  }
}

/** Les fichiers à jouer pour dire ce texte, ou null s'il n'y a rien d'enregistré. */
export function fichiersPour(texte: string): string[] | null {
  const phrases = normaliser(texte).replace(/([.!?…])\s+/g, '$1\u0000').split('\u0000').filter(Boolean)
  const urls: string[] = []
  let i = 0
  while (i < phrases.length) {
    // On prend le plus long groupe de phrases qui a son fichier.
    let trouve = false
    for (let j = phrases.length; j > i; j--) {
      const url = SONS.get(cle(phrases.slice(i, j).join(' ')))
      if (url) {
        urls.push(url)
        i = j
        trouve = true
        break
      }
    }
    if (!trouve) {
      parMorceaux(phrases[i], urls)
      i++
    }
  }
  return urls.length ? urls : null
}

// ---------- Lecture (Web Audio : fonctionne aussi hors d'un toucher sur iPad) ----------

let contexte: AudioContext | null = null

function ctx(): AudioContext | null {
  if (contexte) return contexte
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!C) return null
  const c = new C()
  contexte = c
  // Un appel, Siri, une autre app qui prend le son : même s'il dit repartir, le lecteur peut rester muet. On en ouvrira un neuf.
  c.addEventListener('statechange', () => {
    if (contexte === c && (c.state as string) === 'interrupted') aRefaire = true
  })
  return contexte
}

/** Le lecteur a pu être coupé par l'appareil : un neuf sera ouvert au prochain toucher, le seul moment où iOS l'accepte à coup sûr. */
let aRefaire = false
let remplace = -1e6
const surNeuf = new Set<() => void>()
/** Prévenu quand le lecteur vient d'être remplacé : ce qui jouait dans l'ancien est à relancer. */
export function suivreLecteur(f: () => void) {
  surNeuf.add(f)
}
/** Oublie ce lecteur et en ouvre un neuf. */
function remplacer(c: AudioContext) {
  if (contexte !== c) return
  contexte = null
  aRefaire = false
  remplace = performance.now()
  ctx()
  // Fermé un peu plus tard : des sons sont peut-être encore en train de s'y préparer.
  setTimeout(() => void c.close().catch(() => {}), 10_000)
  surNeuf.forEach((f) => f())
  // La phrase en cours s'est perdue dans l'ancien : on la redit.
  if (voixParle && enLecture) jouerEnregistree(...enLecture)
}

/** L'heure du dernier toucher, pour ne pas empiler des bruits dans un lecteur encore fermé. */
let touche = 0
/** Un bruitage demandé maintenant s'entendra-t-il tout de suite ? */
export const sonPret = (c: AudioContext) => c.state === 'running' || performance.now() - touche < 1000

// Sur iPhone/iPad, le son ne peut démarrer qu'après un premier toucher : on « débloque » à ce moment-là.
// On demande aussi à jouer même quand l'iPhone est en mode silencieux.
if (typeof window !== 'undefined') {
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  const demanderSon = () => {
    if (!session) return
    try { session.type = 'playback' } catch { /* pas grave */ }
  }
  demanderSon()
  let verif: ReturnType<typeof setTimeout> | undefined
  const debloquer = (e: Event) => {
    touche = performance.now()
    let c = ctx()
    if (!c) return
    if (aRefaire) {
      demanderSon()
      remplacer(c)
      c = ctx()!
    }
    if (c.state !== 'running') void c.resume().catch(() => {})
    const vide = c.createBufferSource()
    vide.buffer = c.createBuffer(1, 1, 22050)
    vide.connect(c.destination)
    vide.start()
    // Le doigt s'est levé et le lecteur n'avance toujours pas : il est figé, on le remplace (le toucher suivant débloquera le neuf).
    if (e.type === 'pointerdown' || verif !== undefined || performance.now() - remplace < 4000) return
    const [lui, heure] = [c, c.currentTime]
    verif = setTimeout(() => {
      verif = undefined
      if (document.visibilityState === 'visible' && contexte === lui && lui.currentTime === heure) remplacer(lui)
    }, 900)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && contexte) aRefaire = true
  })
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, debloquer, { capture: true, passive: true })
}

/** Le lecteur audio commun (voix et bruitages). */
export const contexteAudio = ctx

/** Attend que le lecteur soit ouvert et avance vraiment, au plus `delai` ms. */
async function ouvert(c: AudioContext, delai: number): Promise<boolean> {
  const limite = performance.now() + delai
  if (c.state !== 'running') void c.resume().catch(() => {})
  let depart: number | null = null
  for (;;) {
    if (c.state === 'running') {
      depart ??= c.currentTime
      if (c.currentTime > depart) return true
    } else depart = null
    if (performance.now() > limite) return false
    await new Promise((ok) => setTimeout(ok, 20))
  }
}

/**
 * Après un appel, un écran éteint ou une autre app, iOS laisse parfois le lecteur en pause (« interrupted »),
 * ou « running » mais figé : tout restait muet jusqu'à la fermeture de l'app. On l'attend un peu, puis on en
 * ouvre un neuf. S'il ne s'ouvre pas tout de suite, le prochain toucher le débloque.
 */
async function lecteurPret(): Promise<AudioContext | null> {
  const c = ctx()
  if (!c) return null
  if (await ouvert(c, 1200)) return c
  if (document.visibilityState === 'hidden') return null
  remplacer(c)
  const neuf = ctx()
  return neuf && (await ouvert(neuf, 1200)) ? neuf : null
}

/** Décode un son. Un lecteur coupé ne répond parfois jamais : sans limite, ce son resterait muet jusqu'à la fermeture de l'app. */
export const decoder = (c: AudioContext, b: ArrayBuffer) =>
  new Promise<AudioBuffer>((ok, ko) => {
    setTimeout(() => ko(new Error('son trop long à préparer')), 10_000)
    c.decodeAudioData(b, ok, ko)
  })

const tampons = new Map<string, Promise<AudioBuffer>>()
/** Les sons décodés prennent de la place : on garde les derniers utilisés. */
const TAMPONS_MAX = 60

function charger(c: AudioContext, url: string): Promise<AudioBuffer> {
  let p = tampons.get(url)
  if (!p) {
    const prendre = () =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error('son introuvable')
        return r.arrayBuffer()
      })
    // Le réseau d'un iPhone saute parfois : on redemande une fois.
    p = prendre()
      .catch(() => new Promise((ok) => setTimeout(ok, 400)).then(prendre))
      .then((b) => decoder(c, b))
    p.catch(() => tampons.delete(url))
  }
  // Remis au bout de la liste : les plus anciens partent les premiers.
  tampons.delete(url)
  tampons.set(url, p)
  if (tampons.size > TAMPONS_MAX) tampons.delete(tampons.keys().next().value!)
  return p
}

/** Charge d'avance ce qui sera dit, pour que la voix parte dès qu'on la demande. */
export function preparerEnregistree(urls: string[]) {
  const c = ctx()
  if (c) for (const url of urls) charger(c, url).catch(() => {})
}

// La musique d'ambiance écoute ici pour baisser quand une voix parle.
let ecouteurVoix: ((parle: boolean) => void) | null = null
let voixParle = false

export function suivreVoix(ecouteur: (parle: boolean) => void) {
  ecouteurVoix = ecouteur
}

/** À appeler quand une voix commence ou se termine. */
export function signalerVoix(parle: boolean) {
  if (parle === voixParle) return
  voixParle = parle
  ecouteurVoix?.(parle)
}

let jeton = 0
let sourceEnCours: AudioBufferSourceNode | null = null
let garde: ReturnType<typeof setTimeout> | undefined
interface Suite { debut?: (duree: number) => void; fin?: () => void; echec: () => void }
let enLecture: [string[], Suite] | null = null

/** Arrête la voix enregistrée en cours. */
export function arreterEnregistree() {
  jeton++
  clearTimeout(garde)
  enLecture = null
  signalerVoix(false)
  if (sourceEnCours) {
    sourceEnCours.onended = null
    try { sourceEnCours.stop() } catch { /* déjà fini */ }
    sourceEnCours = null
  }
}

/**
 * Joue les fichiers l'un après l'autre.
 * `debut(duree)` est appelé quand le son démarre (durée totale en secondes),
 * `fin` quand il est terminé, `echec` si on n'a pas pu le jouer.
 */
export function jouerEnregistree(
  urls: string[],
  suite: Suite,
) {
  const { debut, fin, echec } = suite
  arreterEnregistree()
  enLecture = [urls, suite]
  const moi = jeton
  const depart = ctx()
  if (!depart) return echec()
  // Un morceau introuvable est sauté : le reste de la page est lu quand même.
  const morceaux = Promise.all(urls.map((u) => charger(depart, u).catch(() => null)))
  Promise.all([lecteurPret(), morceaux])
    .then(([c, trouves]) => {
      if (moi !== jeton) return
      const sons = trouves.filter((s) => s !== null)
      if (!c || !sons.length) return echec()
      signalerVoix(true)
      const duree = sons.reduce((t, s) => t + s.duration, 0)
      debut?.(duree)
      // Coupée par un appel, une phrase n'annonce jamais sa fin : la musique resterait basse pour toujours.
      garde = setTimeout(() => {
        if (moi !== jeton) return
        arreterEnregistree()
        aRefaire = true
        fin?.()
      }, duree * 1000 + 3000)
      const suivant = (i: number) => {
        if (moi !== jeton) return
        if (i >= sons.length) {
          clearTimeout(garde)
          sourceEnCours = null
          signalerVoix(false)
          fin?.()
          return
        }
        const s = c.createBufferSource()
        s.buffer = sons[i]
        s.connect(c.destination)
        s.onended = () => suivant(i + 1)
        sourceEnCours = s
        s.start()
      }
      suivant(0)
    })
    .catch(() => {
      if (moi === jeton) echec()
    })
}
