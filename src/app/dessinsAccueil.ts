import type { Profil } from '../stockage/db'
import type { EspaceId } from '../modules/espaces'

/**
 * Les dessins de l'accueil (content/accueil/), fabriqués par le même générateur
 * que les histoires (accueil.py). Un enfant qui n'a pas son dessin est
 * représenté par Alma, le chat.
 */
const fichiers = import.meta.glob('../../content/accueil/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

const adresse = (nom: string): string | undefined => fichiers[`../../content/accueil/accueil-${nom}.svg`]

export type Scene = EspaceId | 'bonjour'

export const estDessine = (profil: Profil) => adresse(`${profil.id}-bonjour`) !== undefined

/** L'enfant (ou Alma) dans une scène : il fait coucou, il lit, il conduit… */
export const personnage = (profil: Profil, scene: Scene) => adresse(`${profil.id}-${scene}`) ?? adresse(`alma-${scene}`)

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
