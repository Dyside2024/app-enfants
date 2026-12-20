import { db, PROFILS_DE_DEPART, type Profil } from './db'

/** Renvoie les profils, dans l'ordre de création. */
export async function chargerProfils(): Promise<Profil[]> {
  // Filet de sécurité : si la base a été vidée, on remet les profils de départ.
  if ((await db.profils.count()) === 0) {
    await db.profils.bulkPut(PROFILS_DE_DEPART)
  }
  const profils = await db.profils.toArray()
  const ordre = (p: Profil) => {
    const i = PROFILS_DE_DEPART.findIndex((d) => d.id === p.id)
    return i === -1 ? PROFILS_DE_DEPART.length : i
  }
  return profils.sort((a, b) => ordre(a) - ordre(b) || a.id.localeCompare(b.id))
}

/** Enregistre les changements d'un profil (prénom, avatar, couleur, niveau). */
export async function enregistrerProfil(profil: Profil): Promise<void> {
  await db.profils.put(profil)
}

/** Crée un nouveau profil et le renvoie. */
export async function ajouterProfil(modele: Omit<Profil, 'id'>): Promise<Profil> {
  const profil: Profil = { ...modele, id: `p-${Date.now().toString(36)}` }
  await db.profils.add(profil)
  return profil
}

/** Supprime un profil (on garde toujours au moins un profil). */
export async function supprimerProfil(id: string): Promise<void> {
  if ((await db.profils.count()) <= 1) return
  await db.transaction('rw', [db.profils, db.dessins, db.devoirs, db.jeux], async () => {
    await db.profils.delete(id)
    await db.dessins.where('profilId').equals(id).delete()
    await db.devoirs.where('profilId').equals(id).delete()
    await db.jeux.where('profilId').equals(id).delete()
  })
}
