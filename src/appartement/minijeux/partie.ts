import type { Marcheur, Point } from '../deplacement'
import type { Habitant } from '../famille/habitant'
import type { ImageId } from '../famille/images'
import type { MiniId } from '../famille/jeux'
import type { Pantin } from '../famille/pantin'
import type { Signes } from '../famille/signes'

/*
 * Les petits jeux avec la famille : un par personnage, et l'on ne peut jamais perdre.
 * Chaque partie anime la 3D et dit à l'écran quoi montrer (MiniJeu.tsx).
 */

/** Ce que l'écran montre pendant un petit jeu. */
export interface Vue {
  jeu: MiniId
  /** Les gros boutons : des couleurs (guitare) ou des images (sport). */
  boutons: { couleur: string; image?: ImageId }[]
  /** Le bouton allumé, et celui qui aide doucement. */
  allume: number | null
  aide: number | null
  /** C'est à l'enfant de toucher. */
  aMoi: boolean
  /** Les réussites, montrées par des ronds. */
  fait: number
  total: number
  /** Cache-cache : le compte, de 3 à 1, les yeux fermés. */
  compte?: number
}

export interface Table {
  h: Habitant
  joueur: Marcheur
  pantin: Pantin
  signes: Signes
  niveau: string
  montrer: (v: Vue) => void
}

export interface Partie {
  /** Vrai : l'enfant et l'autre restent face à face. Faux : ils se déplacent. */
  surPlace: boolean
  /** Rend faux quand c'est fini. */
  image: (dt: number) => boolean
  toucherBouton?: (i: number) => void
  /** Le doigt sur le sol. */
  viser?: (p: Point) => void
  finir?: () => void
}
