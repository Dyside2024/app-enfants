import Dexie, { type Table } from 'dexie'

/** Niveau scolaire, utilisé pour filtrer jeux, fiches et histoires. */
export type Niveau = 'maternelle' | 'cp'

export interface Profil {
  id: string
  prenom: string
  avatar: string
  couleur: string
  niveau: Niveau
}

/**
 * Base de données locale (IndexedDB) de l'app.
 * Règle : les modules ne lisent et n'écrivent jamais ici directement,
 * ils passent par les fonctions de src/stockage/.
 */
class BaseApp extends Dexie {
  profils!: Table<Profil, string>

  constructor() {
    super('app-enfants')
    this.version(1).stores({
      profils: 'id',
    })
  }
}

export const db = new BaseApp()

/** Demande à iOS de ne pas effacer les données de l'app. */
export async function demanderStockagePersistant(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
