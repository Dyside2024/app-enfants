import { nomLocal } from '../../stockage/essai'
import { aPartager } from '../../stockage/synchro'
// Les histoires déjà lues jusqu'au bout, pour chaque enfant (gardées sur l'appareil).
const cle = (profilId: string) => nomLocal(`app-enfants-histoires-lues-${profilId}`)

export function histoiresLues(profilId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(cle(profilId)) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}

/** Note l'histoire comme lue et renvoie la nouvelle liste. */
export function marquerLue(profilId: string, histoireId: string): Set<string> {
  const lues = histoiresLues(profilId)
  lues.add(histoireId)
  try {
    localStorage.setItem(cle(profilId), JSON.stringify([...lues]))
    aPartager()
  } catch { /* stockage indisponible : la marque vaut pour cette visite */ }
  return lues
}
