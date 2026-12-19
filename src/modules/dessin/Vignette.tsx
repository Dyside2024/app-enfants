import type { Dessin } from '../../stockage/db'
import { trouverColoriage } from './coloriages'

/** Aperçu d'un dessin : la peinture de l'enfant, avec les traits du coloriage par-dessus. */
export function Vignette({ dessin }: { dessin: Dessin }) {
  const coloriage = trouverColoriage(dessin.coloriage)
  return (
    <span className="vignette">
      <img src={dessin.peinture} alt="" draggable={false} />
      {coloriage && <img src={coloriage.url} alt="" draggable={false} />}
    </span>
  )
}
