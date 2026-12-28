import type { BufferGeometry } from 'three'
import { fonce } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { YEUX } from '../personnages/chapeaux'
import { visage, yeux } from '../personnages/enfant'
import { bras, corps, habitsDe } from '../personnages/habits'
import { anneau, boule, capsule, rouleau, type Pieces } from '../personnages/formes'
import { coiffer, en, vetir } from '../personnages/soin'
import { souderMatieres as souder } from '../../rendu/matieres'
import { separer } from './etoffes'
import { Pantin, volumeDe } from './pantin'
import { chacune, dUnCoup, Moule, Travail, uneFois, viderReserve } from './reserve'

/* Ce que Papa et Maman ont en commun : un corps plus grand que celui des enfants, et leurs vêtements. */

export interface Adulte {
  echelle: number
  peau: string
  cheveux: Choix
  cils: boolean
  haut: Choix
  bas: string
  chaussures: string
  /** En été : un short et des sandales. */
  short?: boolean
  /** De hautes bottes, de la couleur des chaussures. */
  bottes?: boolean
  /** Ce qui s'ajoute au visage : coiffure, barbe, bijoux. */
  tete: Pieces
  /** Ce qui s'ajoute aux vêtements. */
  corps?: Pieces
  /** La couleur du col, si elle n'est pas celle du haut. */
  col?: string
  /** Un visage et des yeux faits exprès, à la place de `tete`. */
  portrait?: () => { tete: BufferGeometry; yeux: BufferGeometry }
  /** Largeur du corps. */
  carrure: number
}

const HANCHE = 0.78
const etirer = (g: Pieces, x: number, y: number): Pieces => g.map((p) => p.scale(x, y, 1))

function jambe(a: Adulte, cote: number): Pieces {
  if (a.short) {
    const x = cote * 0.005
    return [
      boule(a.bas, x, -0.04, 0, [0.168, 0.19, 0.175]), rouleau(a.bas, 0.166, 0.172, 0.3, { y: -0.19, x }), anneau(fonce(a.bas, 0.14), 0.168, 0.016, { y: -0.34, x, rx: Math.PI / 2 }),
      ...en('peau', [capsule(a.peau, 0.108, 0.34, { y: -0.47, x }), boule(a.peau, 0, -0.69, 0.07, [0.12, 0.08, 0.2])]),
      ...en('cuir', [boule(a.chaussures, 0, -0.75, 0.07, [0.145, 0.035, 0.225]), anneau(a.chaussures, 0.108, 0.026, { y: -0.69, z: 0.12, rx: 0.2, t: [1.1, 0.8, 1] }, Math.PI)]),
    ]
  }
  return [
    // La cuisse, plus large en haut : elle prolonge les hanches.
    boule(a.bas, cote * 0.005, -0.04, 0, [0.168, 0.19, 0.175]), rouleau(a.bas, 0.166, 0.13, 0.56, { y: -0.33, x: cote * 0.005 }),
    ...(a.bottes ? [] : [anneau(fonce(a.bas, 0.14), 0.13, 0.018, { y: -0.6, x: cote * 0.005, rx: Math.PI / 2 })]),
    ...en('cuir', [boule(a.chaussures, 0, -0.69, 0.07, [0.14, 0.1, 0.22]), boule(fonce(a.chaussures, 0.18), 0, -0.745, 0.07, [0.145, 0.035, 0.225]), ...(a.bottes ? [capsule(a.chaussures, 0.158, 0.2, { y: -0.52, x: cote * 0.01 })] : [])]),
  ]
}

function mouler(fiche: () => Adulte): Moule {
  const a = uneFois(fiche)
  const portrait = uneFois(() => a().portrait?.())
  const habits = new Travail(() => habiller(a))
  return new Moule({
    *corps() {
      const { fixes } = yield* habits.suite()
      yield
      return souder(fixes)
    },
    *souple() {
      const { souples } = yield* habits.suite()
      return souples.length ? souder(souples) : null
    },
    *tete() {
      const fait = portrait()?.tete
      if (fait) return fait
      const v = visage(a(), a().cils)
      yield
      const c = yield* chacune(a().tete, coiffer)
      return souder([...v, ...c])
    },
    yeux: dUnCoup(() => portrait()?.yeux ?? souder(yeux())),
    *bras() {
      return souder(etirer(bras((yield* habits.suite()).h, a().peau), 0.95, 1.3), 'habit')
    },
    gauche: dUnCoup(() => souder(jambe(a(), -1), 'habit')),
    droite: dUnCoup(() => souder(jambe(a(), 1), 'habit')),
  })
}
function* habiller(fiche: () => Adulte) {
  const a = fiche()
  yield
  const rien = { forme: 'rien', couleur: '#ffffff' }
  const h = habitsDe({ peau: a.peau, cheveux: a.cheveux, haut: a.haut, bas: { forme: 'pantalon', couleur: a.bas }, pieds: rien, tete: rien, yeux: rien, plus: rien, deguisement: rien })
  h.sansCol = true
  const pieces = [...(['capuche', 'veste'].includes(a.haut.forme) ? [] : [anneau(a.col ?? fonce(a.haut.couleur, 0.14), 0.19, 0.045, { y: 0.35, z: 0.02, rx: Math.PI / 2 - 0.12 })]), ...corps(h, a.peau), ...(a.corps ?? [])]
  yield
  const vetues = yield* chacune(pieces, vetir)
  return { h, ...separer(etirer(vetues, a.carrure, 1.24)) }
}

/** Ceux qui vont bientôt arriver. Chacun ne sert qu'une fois : rien ne s'accumule en mémoire. */
const attendus = new Map<string, Moule>()
/** Quelqu'un va arriver : ses formes se préparent petit à petit. `cle` : la même que pour `fabriquerAdulte`. */
export function prevoirAdulte(cle: string, fiche: () => Adulte) {
  if (attendus.has(cle)) return
  const moule = mouler(fiche)
  attendus.set(cle, moule)
  moule.prevoir(volumeDe)
}
/** On quitte ce lieu : plus personne n'est attendu. */
export function oublierAttendus() {
  attendus.clear()
  viderReserve()
}

export function fabriquerAdulte(a: Adulte | (() => Adulte), cle = ''): Pantin {
  const fiche = uneFois(typeof a === 'function' ? a : () => a)
  const { formes } = attendus.get(cle) ?? mouler(fiche)
  attendus.delete(cle)
  const { echelle, carrure } = fiche()
  return new Pantin(formes, { echelle, hanche: HANCHE, buste: 1.18, tete: 1.03, tailleTete: 0.88, epaule: [0.35 * carrure, 0.3], bras: 0.48, yeux: YEUX.y })
}

