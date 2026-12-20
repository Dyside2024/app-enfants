import { db, type RecordJeu } from './db'

/** Tous les records d'un enfant. */
export async function recordsDe(profilId: string): Promise<RecordJeu[]> {
  return db.jeux.where('profilId').equals(profilId).toArray()
}

/**
 * Enregistre une partie terminée.
 * `plusPetitEstMieux` : vrai quand le score est un nombre de coups ou un temps.
 * Renvoie vrai si c'est un nouveau record.
 */
export async function enregistrerPartie(
  profilId: string,
  jeu: string,
  niveau: number,
  score: number,
  plusPetitEstMieux: boolean,
): Promise<{ record: boolean; ancien?: number }> {
  const id = `${profilId}:${jeu}:${niveau}`
  const avant = await db.jeux.get(id)
  const record = !avant || (plusPetitEstMieux ? score < avant.meilleur : score > avant.meilleur)
  await db.jeux.put({
    id,
    profilId,
    jeu,
    niveau,
    meilleur: record ? score : avant!.meilleur,
    parties: (avant?.parties ?? 0) + 1,
    date: Date.now(),
  })
  return { record, ancien: avant?.meilleur }
}
