import { souder } from '../../modules/jeux/course3d/outils'
import { fonce, melange } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { YEUX } from '../personnages/chapeaux'
import { visage, yeux } from '../personnages/enfant'
import { bras, corps, habitsDe } from '../personnages/habits'
import { boule, capsule, type Pieces } from '../personnages/formes'
import { Pantin, type Corps } from './pantin'

/* Ce que Papa et Maman ont en commun : un corps plus grand que celui des enfants, et leurs vêtements. */

export interface Adulte {
  echelle: number
  peau: string
  cheveux: Choix
  cils: boolean
  haut: Choix
  bas: string
  chaussures: string
  /** De hautes bottes, de la couleur des chaussures. */
  bottes?: boolean
  /** Ce qui s'ajoute au visage : coiffure, barbe, bijoux. */
  tete: Pieces
  /** Ce qui s'ajoute aux vêtements. */
  corps?: Pieces
  /** Largeur du corps. */
  carrure: number
}

const HANCHE = 0.78
const etirer = (g: Pieces, x: number, y: number): Pieces => g.map((p) => p.scale(x, y, 1))

function jambe(a: Adulte, cote: number): Pieces {
  return [
    capsule(a.bas, 0.135, 0.46, { y: -0.32, x: cote * 0.01 }), boule(a.chaussures, 0, -0.69, 0.07, [0.14, 0.1, 0.22]), boule(fonce(a.chaussures, 0.18), 0, -0.745, 0.07, [0.145, 0.035, 0.225]),
    ...(a.bottes ? [capsule(a.chaussures, 0.145, 0.2, { y: -0.52, x: cote * 0.01 })] : []),
  ]
}

export function fabriquerAdulte(a: Adulte): Pantin {
  const rien = { forme: 'rien', couleur: '#ffffff' }
  const h = habitsDe({ peau: a.peau, cheveux: a.cheveux, haut: a.haut, bas: { forme: 'pantalon', couleur: a.bas }, pieds: rien, tete: rien, yeux: rien, plus: rien, deguisement: rien })
  const formes: Corps = {
    corps: souder(etirer([...corps(h, a.peau), ...(a.corps ?? [])], a.carrure, 1.24)),
    tete: souder([...visage(a, a.cils), ...a.tete]),
    yeux: souder(yeux()),
    bras: souder(etirer(bras(h, a.peau), 0.95, 1.3)),
    gauche: souder(jambe(a, -1)),
    droite: souder(jambe(a, 1)),
  }
  return new Pantin(formes, { echelle: a.echelle, hanche: HANCHE, buste: 1.18, tete: 1.03, tailleTete: 0.88, epaule: [0.35 * a.carrure, 0.3], bras: 0.48, yeux: YEUX.y })
}

/** Une barbe d'une semaine : la peau à peine assombrie, sur la mâchoire. */
export const barbeCourte = (peau: string, poil: string): Pieces => {
  const c = melange(peau, poil, 0.42)
  return [boule(c, 0, -0.27, 0.13, [0.4, 0.27, 0.35]), boule(melange(peau, poil, 0.3), 0, -0.15, 0.1, [0.475, 0.2, 0.33])]
}
