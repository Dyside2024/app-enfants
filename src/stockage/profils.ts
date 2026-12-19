import { db, type Profil } from './db'

const PROFILS_DE_DEPART: Profil[] = [
  { id: 'chloe', prenom: 'Chloé', avatar: '🦄', couleur: '#e85d9e', niveau: 'cp' },
  { id: 'liam', prenom: 'Liam', avatar: '🦁', couleur: '#f39c12', niveau: 'maternelle' },
]

/** Renvoie les profils, en les créant au premier lancement. */
export async function chargerProfils(): Promise<Profil[]> {
  if ((await db.profils.count()) === 0) {
    await db.profils.bulkAdd(PROFILS_DE_DEPART)
  }
  return db.profils.toArray()
}
