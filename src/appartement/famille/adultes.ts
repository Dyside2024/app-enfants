import { fonce, melange } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { YEUX } from '../personnages/chapeaux'
import { visage, yeux } from '../personnages/enfant'
import { bras, corps, habitsDe } from '../personnages/habits'
import { anneau, boule, capsule, rouleau, type Pieces } from '../personnages/formes'
import { coiffer, en, vetir } from '../personnages/soin'
import { souderMatieres as souder } from '../../rendu/matieres'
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
  /** La couleur du col, si elle n'est pas celle du haut. */
  col?: string
  /** Largeur du corps. */
  carrure: number
}

const HANCHE = 0.78
const etirer = (g: Pieces, x: number, y: number): Pieces => g.map((p) => p.scale(x, y, 1))

function jambe(a: Adulte, cote: number): Pieces {
  return [
    // La cuisse, plus large en haut : elle prolonge les hanches.
    boule(a.bas, cote * 0.005, -0.04, 0, [0.168, 0.19, 0.175]), rouleau(a.bas, 0.166, 0.13, 0.56, { y: -0.33, x: cote * 0.005 }),
    ...(a.bottes ? [] : [anneau(fonce(a.bas, 0.14), 0.13, 0.018, { y: -0.6, x: cote * 0.005, rx: Math.PI / 2 })]),
    ...en('cuir', [boule(a.chaussures, 0, -0.69, 0.07, [0.14, 0.1, 0.22]), boule(fonce(a.chaussures, 0.18), 0, -0.745, 0.07, [0.145, 0.035, 0.225]), ...(a.bottes ? [capsule(a.chaussures, 0.158, 0.2, { y: -0.52, x: cote * 0.01 })] : [])]),
  ]
}

export function fabriquerAdulte(a: Adulte): Pantin {
  const rien = { forme: 'rien', couleur: '#ffffff' }
  const h = habitsDe({ peau: a.peau, cheveux: a.cheveux, haut: a.haut, bas: { forme: 'pantalon', couleur: a.bas }, pieds: rien, tete: rien, yeux: rien, plus: rien, deguisement: rien })
  h.sansCol = true
  const formes: Corps = {
    corps: souder(etirer(vetir([...(['capuche', 'veste'].includes(a.haut.forme) ? [] : [anneau(a.col ?? fonce(a.haut.couleur, 0.14), 0.19, 0.045, { y: 0.35, z: 0.02, rx: Math.PI / 2 - 0.12 })]), ...corps(h, a.peau), ...(a.corps ?? [])]), a.carrure, 1.24)),
    tete: souder([...visage(a, a.cils), ...coiffer(a.tete)]),
    yeux: souder(yeux()),
    bras: souder(etirer(bras(h, a.peau), 0.95, 1.3), 'habit'),
    gauche: souder(jambe(a, -1), 'habit'),
    droite: souder(jambe(a, 1), 'habit'),
  }
  return new Pantin(formes, { echelle: a.echelle, hanche: HANCHE, buste: 1.18, tete: 1.03, tailleTete: 0.88, epaule: [0.35 * a.carrure, 0.3], bras: 0.48, yeux: YEUX.y })
}

/** Une barbe d'une semaine : la peau à peine assombrie, sur la mâchoire. */
export const barbeCourte = (peau: string, poil: string): Pieces => {
  const c = melange(peau, poil, 0.42)
  return en('peau', [boule(c, 0, -0.27, 0.13, [0.4, 0.27, 0.35]), boule(melange(peau, poil, 0.3), 0, -0.15, 0.1, [0.475, 0.2, 0.33])])
}
