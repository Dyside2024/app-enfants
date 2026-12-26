// Garde les sons et les dessins sur l'appareil pour que l'app marche sans internet.
// Ils sont chargés petit à petit, en arrière-plan, quand l'app est ouverte. Si l'app
// est fermée en route, on reprend là où on s'était arrêté à l'ouverture suivante.

import { nomLocal } from '../stockage/essai'

const CACHE_MEDIAS = nomLocal('medias') // même nom dans vite.config.ts (runtimeCaching)
const DEPART_MS = 8_000 // on laisse d'abord l'app s'ouvrir et se mettre à jour
const PAUSE_ERREUR_MS = 60_000
const EN_MEME_TEMPS = 4

const attendre = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

function quandVisible(): Promise<void> {
  if (document.visibilityState === 'visible') return Promise.resolve()
  return new Promise((ok) => {
    const voir = () => {
      if (document.visibilityState !== 'visible') return
      document.removeEventListener('visibilitychange', voir)
      ok()
    }
    document.addEventListener('visibilitychange', voir)
  })
}

/** Charge ce qui manque. Renvoie true si tout est sur l'appareil. */
async function completer(): Promise<boolean> {
  const base = new URL(import.meta.env.BASE_URL, location.href)
  const reponse = await fetch(new URL('medias.json', base), { cache: 'no-store' })
  if (!reponse.ok) return false
  const voulus = new Set(((await reponse.json()) as string[]).map((nom) => new URL(nom, base).href))

  const cache = await caches.open(CACHE_MEDIAS)
  const presents = new Set<string>()
  for (const { url } of await cache.keys()) {
    if (voulus.has(url)) presents.add(url)
    else await cache.delete(url) // ancien fichier qui ne sert plus
  }

  const manquants = [...voulus].filter((url) => !presents.has(url))
  let erreurs = 0
  const charger = async () => {
    // Après quelques échecs (réseau coupé, appareil plein), on s'arrête et on réessaie plus tard.
    while (manquants.length && erreurs < 5) {
      await quandVisible()
      const url = manquants.pop()
      if (!url) return
      try {
        // Le service worker peut répondre lui-même : cache.add range alors la même copie.
        await cache.add(url)
      } catch {
        erreurs++
      }
    }
  }
  await Promise.all(Array.from({ length: EN_MEME_TEMPS }, charger))
  return erreurs === 0
}

export async function garderMediasHorsLigne() {
  if (!('caches' in window)) return
  await attendre(DEPART_MS)
  for (let essai = 0; essai < 5; essai++) {
    try {
      if (await completer()) return
    } catch { /* pas de réseau : on réessaie plus tard */ }
    await attendre(PAUSE_ERREUR_MS)
  }
}
