import type { Profil } from '../stockage/db'
import { nomLocal } from '../stockage/essai'
import { aCadeau, cadeauxDe, moyenDe, prochainCadeau, type Moyen } from './verrous'

/* Le cadeau verrouillé que l'enfant a touché en dernier, et ce qu'il gagne en lisant ou en travaillant. Gardé sur l'appareil. */

/** Sans souhait, les quatre premières histoires et les quatre premiers devoirs du jour donnent un cadeau. */
const PAR_JOUR = 4

const lire = (cle: string) => {
  try {
    return localStorage.getItem(nomLocal(cle))
  } catch {
    return null
  }
}
const garder = (cle: string, valeur: string) => {
  try {
    localStorage.setItem(nomLocal(cle), valeur)
  } catch { /* stockage indisponible : pas grave */ }
}

export const souhaiter = (profil: Profil, cadeau: string) => garder('souhait-' + profil.id, cadeau)
/** Son souhait, s'il s'ouvre de cette façon et n'est pas encore gagné. */
export function souhait(profil: Profil, moyen: Moyen): string | null {
  const voulu = lire('souhait-' + profil.id)
  return voulu && cadeauxDe(profil).includes(voulu) && moyenDe(voulu) === moyen && !aCadeau(profil, voulu) ? voulu : null
}

/** Une histoire lue jusqu'au bout, ou un devoir fini : le cadeau gagné, ou rien. */
export function cadeauDuTravail(profil: Profil, moyen: 'histoire' | 'devoirs'): string | null {
  const cle = `efforts-${moyen}-${profil.id}`
  const jour = new Date().toDateString()
  const [avant, n] = (lire(cle) ?? '').split('|')
  const nombre = (avant === jour ? Number(n) || 0 : 0) + 1
  garder(cle, `${jour}|${nombre}`)
  return souhait(profil, moyen) ?? (nombre <= PAR_JOUR ? prochainCadeau(profil, moyen) : null)
}

/** Une quête faite dehors, dans la rue : son souhait, ou le cadeau suivant. */
export const cadeauDeQuete = (profil: Profil): string | null => souhait(profil, 'quete') ?? prochainCadeau(profil, 'quete')

/** Les espaces et les mondes préviennent l'app qu'un effort est fini. */
type Effort = { profilId: string; moyen: Moyen }
const ecouteurs = new Set<(e: Effort) => void>()
export const effortFini = (e: Effort) => ecouteurs.forEach((f) => f(e))
export function suivreEfforts(f: (e: Effort) => void) {
  ecouteurs.add(f)
  return () => void ecouteurs.delete(f)
}
