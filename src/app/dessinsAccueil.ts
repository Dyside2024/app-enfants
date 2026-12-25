import type { Profil } from '../stockage/db'
import type { EspaceId } from '../modules/espaces'
import { imageScene } from '../personnage/scenes'

/**
 * Les décors et Alma, le chat, sont des fichiers (content/accueil/). Les enfants, eux,
 * sont dessinés par le code (src/personnage/), habillés comme ils l'ont choisi.
 */
const fichiers = import.meta.glob(['../../content/accueil/accueil-alma-bonjour.svg', '../../content/accueil/accueil-fond-*.svg'], {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

const adresse = (nom: string): string | undefined => fichiers[`../../content/accueil/accueil-${nom}.svg`]

export type Scene = EspaceId | 'bonjour'

/** L'image de l'enfant dans une scène : il fait coucou, il lit, il conduit… */
export const personnage = (profil: Profil, scene: Scene): string => imageScene(profil, scene)

export const alma = adresse('alma-bonjour')

export const decor = (espace: EspaceId) => adresse(`fond-${espace}`)

/** Le décor pour un cadre plus haut que large, s'il en existe un exprès. */
export const decorHaut = (espace: EspaceId) => adresse(`fond-${espace}-haut`) ?? decor(espace)

/** Charge les dessins du menu à l'avance, pour qu'il s'affiche d'un coup. */
export function preparerMenu(profils: Profil[], espaces: EspaceId[]) {
  for (const e of espaces) {
    for (const url of [decor(e), decorHaut(e), ...profils.map((p) => personnage(p, e))]) {
      if (url) new Image().src = url
    }
  }
}
