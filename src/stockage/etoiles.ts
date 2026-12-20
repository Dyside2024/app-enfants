import type { Profil } from './db'
import { resultatsDe } from './devoirs'

/** Étoiles données par un défi 1 minute terminé (le score n'est pas une note). */
const ETOILES_PAR_DEFI = 2

/** Toutes les étoiles gagnées en faisant les devoirs. */
export async function etoilesGagnees(profilId: string): Promise<number> {
  const resultats = await resultatsDe(profilId)
  return resultats.reduce((n, r) => n + (r.exercice.startsWith('fluence-') ? ETOILES_PAR_DEFI : r.reussis), 0)
}

/** Les étoiles qu'il reste à dépenser. */
export async function soldeEtoiles(profil: Profil): Promise<number> {
  return Math.max(0, (await etoilesGagnees(profil.id)) - (profil.etoilesDepensees ?? 0))
}

/** Le verrouillage par étoiles est-il actif pour cet enfant ? (par défaut : oui en CP) */
export function verrouillageActif(profil: Profil): boolean {
  return profil.verrouillage ?? profil.niveau === 'cp'
}

/**
 * Est-ce que l'enfant a accès à cette chose ?
 * `cle` : par exemple « histoire:volcan », « jeu:ballons », « dessin:paillettes ».
 */
export function estDebloque(profil: Profil, cle: string, prix: number): boolean {
  return prix <= 0 || !verrouillageActif(profil) || (profil.debloques ?? []).includes(cle)
}

/** Renvoie le profil après l'achat, ou null s'il n'y a pas assez d'étoiles. Le profil n'est pas encore enregistré. */
export async function debloquer(profil: Profil, cle: string, prix: number): Promise<Profil | null> {
  if (estDebloque(profil, cle, prix)) return profil
  if ((await soldeEtoiles(profil)) < prix) return null
  return {
    ...profil,
    debloques: [...(profil.debloques ?? []), cle],
    etoilesDepensees: (profil.etoilesDepensees ?? 0) + prix,
  }
}
