/** Le garage du jeu de course : la voiture et la couleur choisies par chaque enfant (gardées sur l'appareil). */

import { nomLocal } from './essai'
import { aPartager } from './synchro'

export interface ChoixVoiture {
  type: string
  couleur: string
}

const cle = (profilId: string) => nomLocal(`garage:${profilId}`)

export function voitureChoisie(profilId: string): ChoixVoiture | null {
  try {
    const brut = localStorage.getItem(cle(profilId))
    if (!brut) return null
    const v = JSON.parse(brut) as Partial<ChoixVoiture>
    return typeof v.type === 'string' && typeof v.couleur === 'string' ? { type: v.type, couleur: v.couleur } : null
  } catch {
    return null
  }
}

export function choisirVoiture(profilId: string, choix: ChoixVoiture): void {
  try {
    localStorage.setItem(cle(profilId), JSON.stringify(choix))
    aPartager()
  } catch {
    // Stockage plein ou interdit : le choix ne sera simplement pas gardé.
  }
}
