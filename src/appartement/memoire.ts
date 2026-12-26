import type { Place } from './monde'
import { DEPART } from './plan'

/** Où chaque enfant s'est arrêté : il y revient en sortant d'un espace. Oublié quand l'app se ferme. */
const places = new Map<string, Place>()

export const placeDe = (profilId: string): Place => places.get(profilId) ?? { x: DEPART[0], z: DEPART[1], angle: 0 }
export const garderPlace = (profilId: string, place: Place) => void places.set(profilId, place)
