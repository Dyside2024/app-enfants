import { db, REGLAGES_PAR_DEFAUT, type Reglages } from './db'

export async function lireReglages(): Promise<Reglages> {
  return { ...REGLAGES_PAR_DEFAUT, ...(await db.reglages.get('app')) }
}

export async function modifierReglages(changements: Partial<Omit<Reglages, 'id'>>): Promise<Reglages> {
  const nouveaux = { ...(await lireReglages()), ...changements }
  await db.reglages.put(nouveaux)
  return nouveaux
}
