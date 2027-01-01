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

/** Le profil tel qu'il était au dernier échange, relu dans son empreinte. */
function profilPartage(partage: string | null | undefined): Partial<Profil> | null {
  try {
    return partage ? Object.fromEntries(JSON.parse(partage) as [string, unknown][]) : null
  } catch {
    return null
  }
}

/**
 * Réunit deux versions différentes. `ici` : cet appareil ; `recu` : la version en ligne ;
 * `partage` : l'empreinte de la dernière version commune aux deux, pour savoir qui a changé quoi.
 */
export function fusionner(sorte: Sorte, ici: unknown, recu: unknown, partage?: string | null): unknown {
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
  // Chaque champ vient de l'appareil qui l'a changé : une empreinte gagnée sur l'iPhone ne remet pas l'ancienne tenue de l'iPad.
  // Sinon le plus récent l'emporte : un envoi croisé, parti avant que l'autre arrive, n'efface rien.
  if (sorte === 'profils') {
    const [a, b] = [ici as Profil, recu as Profil]
    // Un cadeau gagné sur l'un ou l'autre appareil n'est jamais perdu.
    const cadeaux = [...new Set([...(b.cadeaux ?? []), ...(a.cadeaux ?? [])])]
    const avant = profilPartage(partage)
    const pareil = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y)
    const recent = (a.modifie ?? 0) > (b.modifie ?? 0)
    const champs: Record<string, unknown> = {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Profil>) {
      const garderIci = b[k] === undefined || (avant && pareil(b[k], avant[k]) ? !pareil(a[k], avant[k]) : recent)
      champs[k] = garderIci && a[k] !== undefined ? a[k] : b[k]
    }
    const modifie = Math.max(a.modifie ?? 0, b.modifie ?? 0)
    return { ...champs, ...(modifie && { modifie }), ...(cadeaux.length ? { cadeaux } : {}), ...reunir(a, b) }
  }
  return recu
}
