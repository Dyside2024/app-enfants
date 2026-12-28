/**
 * Les lieux en 3D qui se préparent encore. L'écran d'attente (Chargement.tsx) reste jusqu'à ce qu'il n'y en ait plus :
 * l'enfant ne voit jamais un lieu vide dont le décor arrive après.
 */
const enCours = new Set<object>()

export const ouvre = (lieu: object) => void enCours.add(lieu)
/** Le décor est à l'écran, ou le lieu est déjà quitté. */
export const ouvert = (lieu: object) => void enCours.delete(lieu)
/** Un nouvel écran d'attente commence : un lieu tombé en panne avant ne doit pas le retenir. */
export const repartir = () => enCours.clear()
export const toutEstOuvert = () => enCours.size === 0
