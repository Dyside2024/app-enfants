import type { Profil } from '../stockage/db'
import { imagePortrait } from './scenes'
import './tete.css'

/** Le visage de l'enfant, habillé comme il l'a choisi, dans un rond. Sa taille suit celle du texte. */
export function Tete({ profil }: { profil: Profil }) {
  return <img className="tete" style={{ '--fond': profil.couleur } as React.CSSProperties} src={imagePortrait(profil)} alt="" draggable={false} />
}
