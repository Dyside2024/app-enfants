/**
 * Sortie des histoires : 5 nouvelles histoires chaque vendredi à 18 h (heure de l'iPad).
 * - les histoires des vendredis passés sont visibles ;
 * - celles du prochain vendredi sont grisées (« Vendredi ») ;
 * - les suivantes sont cachées.
 * Une histoire déjà débloquée avec des étoiles reste toujours visible.
 * Pour une nouvelle histoire : l'ajouter dans un vendredi ci-dessous (sinon elle reste cachée).
 */
export interface Sortie {
  /** Date et heure de sortie, heure locale (sans « Z »). null = déjà sortie. */
  date: string | null
  histoires: string[]
}

export const SORTIES: Sortie[] = [
  { date: null, histoires: ['ou-est-alma', 'rosyla', 'dent', 'foot', 'pyjama'] },
  { date: '2026-12-25T18:00:00', histoires: ['volcan', 'beignets', 'chaussures', 'cinema', 'veto'] },
  { date: '2027-01-01T18:00:00', histoires: ['concert', 'noel', 'anniv-chloe', 'anniv-liam', 'concert-metal'] },
  { date: '2027-01-08T18:00:00', histoires: ['genou', 'heure', 'espace', 'veterinaire', 'tir-arc'] },
]

export type EtatSortie = 'visible' | 'bientot' | 'cachee'

/** Numéro du dernier vendredi déjà passé. */
function semaineEnCours(maintenant: Date): number {
  let n = 0
  SORTIES.forEach((s, i) => {
    if (s.date === null || new Date(s.date).getTime() <= maintenant.getTime()) n = i
  })
  return n
}

/** Rang de l'histoire dans l'ordre de sortie (pour trier l'étagère). */
export function rangSortie(id: string): number {
  let r = 0
  for (const s of SORTIES) {
    const k = s.histoires.indexOf(id)
    if (k >= 0) return r + k
    r += s.histoires.length
  }
  return r
}

export function etatSortie(id: string, dejaDebloquee: boolean, maintenant = new Date()): EtatSortie {
  if (dejaDebloquee) return 'visible'
  const i = SORTIES.findIndex((s) => s.histoires.includes(id))
  if (i < 0) return 'cachee'
  const n = semaineEnCours(maintenant)
  if (i <= n) return 'visible'
  if (i === n + 1) return 'bientot'
  return 'cachee'
}
