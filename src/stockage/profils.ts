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

/**
 * N'écrit que ce qui vient de changer : le reste a pu arriver d'un autre appareil entre-temps.
 */
export async function enregistrerChangements(avant: Profil, apres: Profil): Promise<void> {
  const cles = new Set([...Object.keys(avant), ...Object.keys(apres)]) as Set<keyof Profil>
  const change = [...cles].filter((k) => JSON.stringify(avant[k]) !== JSON.stringify(apres[k]))
  if (!change.length) return
  // Un champ à `undefined` est retiré.
  const ecrits = await db.profils.update(apres.id, Object.fromEntries(change.map((k) => [k, apres[k]])) as Partial<Profil>)
  if (!ecrits && !(await db.profils.get(apres.id))) await db.profils.put(apres)
}

/** Ce qui se gagne tout seul ne compte pas comme un choix de l'enfant. */
const GAGNES: (keyof Profil)[] = ['cadeaux', 'animal', 'animaux', 'suiveur', 'empreintes', 'quetesAnimal', 'modifie']
export function dater(avant: Profil, apres: Profil): Profil {
  const choix = (p: Profil) => JSON.stringify(Object.entries(p).filter(([k, v]) => v !== undefined && !GAGNES.includes(k as keyof Profil)).sort(([a], [b]) => (a < b ? -1 : 1)))
  return choix(avant) === choix(apres) ? apres : { ...apres, modifie: Date.now() }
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
