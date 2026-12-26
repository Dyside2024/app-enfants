import { nomLocal } from '../../stockage/essai'
// Les histoires « nouvelles » : apparues depuis la dernière ouverture de l'app, pour chaque enfant.
// On garde sur l'appareil la liste des histoires déjà vues sur l'étagère.
const cle = (profilId: string) => nomLocal(`app-enfants-histoires-connues-${profilId}`)

// Les 5 histoires de l'étagère avant que toutes deviennent libres (21/12/2026) :
// la première fois, toutes les autres sont donc « nouvelles ».
const DEJA_LA = ['ou-est-alma', 'rosyla', 'dent', 'foot', 'pyjama']

// Calculé une seule fois par ouverture de l'app (et par enfant) : la marque reste jusqu'à la prochaine ouverture.
const nouvellesDeCetteVisite = new Map<string, Set<string>>()

function lire(profilId: string): string[] | null {
  try {
    const brut = localStorage.getItem(cle(profilId))
    return brut === null ? null : (JSON.parse(brut) as string[])
  } catch {
    return null
  }
}

/**
 * Les histoires nouvelles pour cet enfant.
 * `toutes` : les histoires de l'app. `lues` : déjà lues (jamais nouvelles).
 */
export function histoiresNouvelles(profilId: string, toutes: string[], lues: Set<string>): Set<string> {
  let nouvelles = nouvellesDeCetteVisite.get(profilId)
  if (!nouvelles) {
    const connues = lire(profilId)
    const vues = new Set([...(connues ?? DEJA_LA), ...lues])
    nouvelles = new Set(toutes.filter((id) => !vues.has(id)))
    nouvellesDeCetteVisite.set(profilId, nouvelles)
    try {
      localStorage.setItem(cle(profilId), JSON.stringify(toutes))
    } catch { /* stockage indisponible : pas de marque la prochaine fois */ }
  }
  return new Set([...nouvelles].filter((id) => !lues.has(id)))
}

/** L'enfant a ouvert l'histoire : elle n'est plus marquée nouvelle. */
export function histoireOuverte(profilId: string, histoireId: string): void {
  nouvellesDeCetteVisite.get(profilId)?.delete(histoireId)
}
