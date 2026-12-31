import type { Animal } from './etat'

/* Les écrans de l'animal, posés par-dessus tout le reste (Annonces.tsx) : on les ouvre depuis la 3D comme depuis un bouton. */

export type Choix = Pick<Animal, 'id' | 'teinte' | 'collier'>
export type EcranAnimal =
  | { sorte: 'carnet' }
  | { sorte: 'colliers' }
  /** À l'animalerie : l'écran demande, la 3D montre (mondes/rue/adoption.ts). */
  | { sorte: 'adoption'; montrer: (c: Choix | null) => void; adopter: (c: Choix, nom: string) => void }

let montrer: (e: EcranAnimal | null) => void = () => {}
export const ouvrirEcran = (e: EcranAnimal | null) => montrer(e)
export function suivreEcrans(f: (e: EcranAnimal | null) => void) {
  montrer = f
  return () => void (montrer = () => {})
}
