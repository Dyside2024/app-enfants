import { reunir } from '../animaux/etat'
import { JEUX } from '../modules/jeux/jeux'
import { PROFILS_DE_DEPART, type Dessin, type Profil, type RecordJeu } from './db'

/*
 * Que garder quand la même donnée a changé sur deux appareils ?
 * Principe : ne jamais perdre un dessin, un record ou une histoire lue.
 */

/** Une donnée synchronisée : ligne d'une table, ou petite liste gardée dans localStorage. */
export type Sorte = 'profils' | 'dessins' | 'devoirs' | 'jeux' | 'lues' | 'garage'

/** Texte toujours identique pour des données identiques, quel que soit l'ordre des champs. */
export function empreinte(sorte: Sorte, valeur: unknown): string {
  // Un dessin est lourd : sa date de modification suffit.
  if (sorte === 'dessins') return String((valeur as Dessin).modifie)
  if (sorte === 'lues') return JSON.stringify([...(valeur as string[])].sort())
  const v = valeur as Record<string, unknown>
  return JSON.stringify(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, v[k]]))
}

export function estProfilDeDepart(valeur: unknown): boolean {
  const e = empreinte('profils', valeur)
  return PROFILS_DE_DEPART.some((p) => empreinte('profils', p) === e)
}

/** Réunit deux versions différentes. `ici` : cet appareil ; `recu` : la version en ligne. */
export function fusionner(sorte: Sorte, ici: unknown, recu: unknown): unknown {
  if (sorte === 'lues') return [...new Set([...(recu as string[]), ...(ici as string[])])]
  if (sorte === 'jeux') {
    const a = ici as RecordJeu
    const b = recu as RecordJeu
    const petit = JEUX.find((j) => j.id === a.jeu)?.plusPetitEstMieux ?? false
    return {
      ...b,
      meilleur: petit ? Math.min(a.meilleur, b.meilleur) : Math.max(a.meilleur, b.meilleur),
      parties: Math.max(a.parties, b.parties),
      date: Math.max(a.date, b.date),
    }
  }
  // Le profil en ligne l'emporte, en gardant ce que lui n'a pas (ex. les sons vus à l'école).
  if (sorte === 'profils') {
    const [a, b] = [ici as Profil, recu as Profil]
    // Un cadeau gagné sur l'un ou l'autre appareil n'est jamais perdu.
    const cadeaux = [...new Set([...(b.cadeaux ?? []), ...(a.cadeaux ?? [])])]
    return { ...a, ...b, ...(cadeaux.length ? { cadeaux } : {}), ...reunir(a, b) }
  }
  return recu
}
