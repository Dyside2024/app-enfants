import { db, type RecordJeu } from './db'

/** Tous les records d'un enfant. */
export async function recordsDe(profilId: string): Promise<RecordJeu[]> {
  return db.jeux.where('profilId').equals(profilId).toArray()
}

/** Le meilleur score d'un jeu, tous niveaux réunis (les jeux qui n'ont plus de niveaux gardent ainsi leurs anciens records). */
export function meilleurDe(records: RecordJeu[], jeu: string, plusPetitEstMieux: boolean): number | undefined {
  const scores = records.filter((r) => r.jeu === jeu).map((r) => r.meilleur)
  if (scores.length === 0) return undefined
  return plusPetitEstMieux ? Math.min(...scores) : Math.max(...scores)
}

/**
 * Enregistre une partie terminée.
 * `niveau` : null pour un jeu sans niveaux. Le record à battre est alors le meilleur de tous les anciens niveaux.
 * `plusPetitEstMieux` : vrai quand le score est un nombre de coups ou un temps.
 * Renvoie vrai si c'est un nouveau record.
 */
export async function enregistrerPartie(
  profilId: string,
  jeu: string,
  niveau: number | null,
  score: number,
  plusPetitEstMieux: boolean,
): Promise<{ record: boolean; ancien?: number }> {
  const rang = niveau ?? 1
  const id = `${profilId}:${jeu}:${rang}`
  const avant = await db.jeux.get(id)
  const ancien = niveau === null ? meilleurDe(await recordsDe(profilId), jeu, plusPetitEstMieux) : avant?.meilleur
  const record = ancien === undefined || (plusPetitEstMieux ? score < ancien : score > ancien)
  await db.jeux.put({
    id,
    profilId,
    jeu,
    niveau: rang,
    meilleur: record ? score : ancien,
    parties: (avant?.parties ?? 0) + 1,
    date: Date.now(),
  })
  return { record, ancien }
}
