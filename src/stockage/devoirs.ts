import { effortFini } from '../personnage/souhait'
import { db, type ResultatDevoir } from './db'

/** Enregistre le résultat d'une séance de devoirs. */
export async function ajouterResultat(r: Omit<ResultatDevoir, 'id' | 'date'>): Promise<void> {
  effortFini({ profilId: r.profilId, moyen: 'devoirs' })
  await noterResultat(r)
}
/** Le même, fait pendant une quête : les parents le voient, mais il ne donne pas de cadeau de devoir. */
export async function noterResultat(r: Omit<ResultatDevoir, 'id' | 'date'>): Promise<void> {
  await db.devoirs.add({ ...r, id: `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, date: Date.now() })
}

/** Tous les résultats d'un enfant, du plus ancien au plus récent. */
export async function resultatsDe(profilId: string): Promise<ResultatDevoir[]> {
  const liste = await db.devoirs.where('profilId').equals(profilId).toArray()
  return liste.sort((a, b) => a.date - b.date)
}
