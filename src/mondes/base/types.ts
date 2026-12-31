import type { Vector2 } from 'three'
import type { Point } from '../../appartement/deplacement'
import type { ImageId } from '../images'
import type { ExerciceDeQuete } from '../../modules/devoirs/epreuves'

/* Le vocabulaire commun à l'école, au parc et au poney-club. */

export type MondeId = 'ecole' | 'parc' | 'poneys' | 'plage' | 'rue' | 'ski' | 'dieppe'

/** Ce que la caméra doit montrer : le point visé, la hauteur et la largeur minimales visibles. */
export interface Cadre {
  x: number
  y: number
  z: number
  haut: number
  large?: number
  /** Inclinaison en radians : 0 = à hauteur d'enfant, 1,5 = vue du ciel. */
  pente?: number
  /** Tourne autour du point visé (0 = la caméra est au sud). */
  tour?: number
}

/** Un doigt pendant une partie. */
export interface Doigt {
  sorte: 'pose' | 'bouge' | 'leve'
  /** De -1 à 1, pour viser un objet en 3D. */
  ecran: Vector2
  /** Le point du sol sous le doigt. */
  sol: Point
}

export interface Bouton {
  id: string
  nom: string
  /** Une image, ou une simple pastille de couleur. */
  image?: ImageId
  couleur?: string
}

/** La main animée qui montre quoi faire, sans un mot : un point de la 3D, et vers où glisser. */
export interface Indice {
  de: [x: number, y: number, z: number]
  vers?: [x: number, y: number, z: number]
}

/**
 * Une activité en cours. Personne ne perd jamais : on recommence, ou l'on part quand on veut avec la flèche.
 * Chaque activité est une petite classe, dans le dossier de son monde.
 */
export interface Partie {
  /** Rien : la caméra suit l'enfant comme d'habitude. */
  cadre?(): Cadre
  image(dt: number): void
  toucher?(d: Doigt): void
  boutons?: Bouton[]
  choisir?(id: string): void
  indice?(): Indice | null
  /** Un nombre montré en grand (sauts, billes…). */
  compte?(): number
  /** L'enfant marche avec le doigt pendant l'activité (jouer à chat, monter à poney). */
  marche?: boolean
  /** Aucun arbre pendant ce jeu : on a besoin de voir loin. */
  degage?: boolean
  /** Un doigt posé sans bouger continue de guider : la caméra avance, et le point sous le doigt aussi. */
  suivi?: boolean
  /** Remet tout en ordre quand on part. */
  finir(): void
}

/** Un endroit où il se passe quelque chose : l'enfant s'approche, la bulle grossit, il la touche. */
export interface Coin {
  id: string
  nom: string
  image: ImageId
  couleur: string
  /** Le point au-dessus duquel la bulle flotte. */
  objet: [x: number, y: number, z: number]
  /** Ce que l'on peut toucher en plus de la bulle : une façade droite (gauche, bas, droite, haut, profondeur). */
  zone?: [x0: number, y0: number, x1: number, y1: number, z: number]
  /** Où l'enfant se tient. */
  devant: [x: number, z: number]
  /** Commence une activité, ou demande autre chose à l'app. */
  ouvrir: () => Partie | 'devoirs' | 'sortir' | void
  /** L'enfant approche : préparer petit à petit ceux que l'activité fera venir. */
  prevoir?: () => void
  /** Caché pour l'instant. */
  cache?: () => boolean
}

/** Une quête montrée seulement par des images : où aller, quoi y prendre ou y faire, et pour qui. */
export interface VueQuete {
  id: string
  /** Où se trouve l'objet, ou l'activité à faire ; rien pour un exercice : c'est chez celui qui demande. */
  lieu: ImageId | null
  objet: ImageId
  pour: ImageId
  /** L'enfant a l'objet en main : il reste à le donner. */
  porte: boolean
  /** L'exercice à réussir, et le nom dans le monde de celui qui le propose. */
  exercice?: ExerciceDeQuete
  qui?: string
}
