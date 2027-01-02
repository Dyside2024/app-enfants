import type { Animal } from './etat'

/* Les écrans de l'animal, posés par-dessus tout le reste (Annonces.tsx) : on les ouvre depuis la 3D comme depuis un bouton. */

export type Choix = Pick<Animal, 'id' | 'teinte' | 'collier'>
export type EcranAnimal =
  | { sorte: 'carnet' }
  /** À l'emplacement de l'animal, à la maison : tous ceux qu'il a, pour choisir lequel prendre. */
  | { sorte: 'amis' }
  /** `animal` : l'un d'eux, ou tous, chacun à son tour (au comptoir de l'animalerie). */
  | { sorte: 'colliers'; animal?: string }
  /** À l'animalerie : l'écran demande, la 3D montre (mondes/rue/adoption.ts). */
  | { sorte: 'adoption'; deja: Animal[]; montrer: (c: Choix | null) => void; adopter: (c: Choix, nom: string) => void }

let montrer: (e: EcranAnimal | null) => void = () => {}
export const ouvrirEcran = (e: EcranAnimal | null) => montrer(e)
export function suivreEcrans(f: (e: EcranAnimal | null) => void) {
  montrer = f
  return () => void (montrer = () => {})
}
