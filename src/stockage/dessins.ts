import { db, type Dessin } from './db'

/** Les dessins d'un enfant, du plus récent au plus ancien. */
export async function listerDessins(profilId: string): Promise<Dessin[]> {
  const dessins = await db.dessins.where('profilId').equals(profilId).toArray()
  return dessins.sort((a, b) => b.modifie - a.modifie)
}

/** Crée ou met à jour un dessin. */
export async function enregistrerDessin(dessin: Dessin): Promise<void> {
  await db.dessins.put(dessin)
}

export async function supprimerDessin(id: string): Promise<void> {
  await db.dessins.delete(id)
}

export function nouvelIdDessin(): string {
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}
