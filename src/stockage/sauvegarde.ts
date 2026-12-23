import { db } from './db'

const FORMAT = 'app-enfants-sauvegarde'

/** Tout sauf la synchronisation : le code famille est secret et propre à l'appareil. */
const tablesSauvegardees = () => db.tables.filter((t) => t !== db.synchro && t !== db.etatSynchro)

/**
 * Copie de toutes les données de l'app dans un fichier JSON.
 * Chaque table de la base est incluse : les futurs modules (dessins, scores…)
 * seront sauvegardés automatiquement.
 */
export async function creerSauvegarde(): Promise<Blob> {
  const tables: Record<string, unknown[]> = {}
  for (const table of tablesSauvegardees()) {
    tables[table.name] = await table.toArray()
  }
  const contenu = { format: FORMAT, version: db.verno, date: new Date().toISOString(), tables }
  return new Blob([JSON.stringify(contenu)], { type: 'application/json' })
}

/** Remplace toutes les données par celles d'un fichier de sauvegarde. */
export async function restaurerSauvegarde(fichier: Blob): Promise<void> {
  let contenu: { format?: string; tables?: Record<string, unknown[]> }
  try {
    contenu = JSON.parse(await fichier.text())
  } catch {
    throw new Error("Ce fichier n'est pas une sauvegarde de l'app.")
  }
  if (contenu.format !== FORMAT || !contenu.tables) {
    throw new Error("Ce fichier n'est pas une sauvegarde de l'app.")
  }
  const tables = contenu.tables
  await db.transaction('rw', db.tables, async () => {
    for (const table of tablesSauvegardees()) {
      const lignes = tables[table.name]
      if (!Array.isArray(lignes)) continue
      await table.clear()
      await table.bulkPut(lignes)
    }
  })
}
