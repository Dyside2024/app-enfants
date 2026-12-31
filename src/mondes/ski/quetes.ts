import { capsule } from '../../appartement/personnages/formes'
import { bille, boite, tube, type Pieces } from '../../appartement/decor/formes'
import { Quetes, type Quete } from '../base/quetes'
import type { Passant } from '../base/gens'
import type { ImageId } from '../images'
import { ajouterPorte } from '../rue/objets'
import { engin, etoile } from './decor'
import { serie } from '../decor/nature'
import { tasseChaude } from './gestes'
import { BANCS, CHALET, LAMPES, PATINOIRE, SAPIN } from './plan'
import type { Station } from './ski'

/* Les quêtes des vacances au ski : apporter quelque chose à quelqu'un, ou jouer pour quelqu'un. Les mêmes pour les deux enfants. */

type Objet = [id: ImageId, forme: () => Pieces, lieu: ImageId, prise: [number, number, number]]
const moufles = (): Pieces => [-1, 1].flatMap((s) => [capsule('#e8483f', 0.095, 0.12, { x: s * 0.15, y: 0.2 }), bille('#e8483f', s * 0.15 - s * 0.11, 0.2, 0.02, [0.05, 0.08, 0.05]), tube(0.105, 0.105, 0.07, '#fff8ec', s * 0.15, 0.02, 0, {}, 16)])
const echarpe = (): Pieces => [...serie(3, (i) => boite(0.44 - i * 0.03, 0.09, 0.3, ['#3a8ee6', '#ffc531', '#3a8ee6'][i], 0, i * 0.085, 0, {}, 0.04)), ...serie(5, (i) => boite(0.03, 0.12, 0.02, '#ffc531', -0.14 + i * 0.07, -0.02, 0.16, {}, 0.008))]
const bonnet = (): Pieces => [tube(0.15, 0.2, 0.18, '#1fb3a6', 0, 0.06, 0, {}, 22), bille('#1fb3a6', 0, 0.24, 0, [0.15, 0.09, 0.15]), tube(0.215, 0.215, 0.08, '#fff8ec', 0, 0, 0, {}, 22), bille('#fff8ec', 0, 0.36, 0, 0.075)]
const buches = (): Pieces => serie(5, (i) => tube(0.075, 0.075, 0.5, i % 2 ? '#8a5a36' : '#a8764a', (i < 3 ? i - 1 : i - 3.5) * 0.155 + 0.25, i < 3 ? 0.08 : 0.21, 0, { rz: Math.PI / 2 }, 12)).map((g, i) => g.translate(-0.25 - (i < 3 ? i - 1 : i - 3.5) * 0.155, 0, (i < 3 ? i - 1 : i - 3.5) * 0.155))
const terrasse = CHALET.z + CHALET.p / 2

const OBJETS: Record<string, Objet> = {
  chaud: ['chocolat', () => tasseChaude(1.15), 'chalet', [CHALET.x + 2.7, 0.35, terrasse + 1.5]],
  moufles: ['moufles', moufles, 'banc', [BANCS[0][0], 0.55, BANCS[0][1] + 0.5]],
  echarpe: ['echarpe', echarpe, 'patinoire', [PATINOIRE.x - PATINOIRE.l / 2 - 1.2, 0.3, PATINOIRE.z - 2.4]],
  bonnet: ['bonnetSki', bonnet, 'sapinNeige', [SAPIN.x + 1.8, 0.3, SAPIN.z + 1.1]],
  skis: ['skis', () => engin('skis').map((g) => g.rotateX(Math.PI / 2).rotateY(Math.PI).scale(0.62, 0.62, 0.62).translate(0, 0.45, 0)), 'chalet', [CHALET.x + CHALET.l / 2 + 1.5, 0.3, terrasse + 0.9]],
  luge: ['luge', () => engin('bois').map((g) => g.scale(0.5, 0.5, 0.5)), 'sapinNeige', [SAPIN.x - 1.9, 0.3, SAPIN.z + 0.9]],
  buches: ['buches', buches, 'lampadaire', [LAMPES[5][0] - 0.8, 0.3, LAMPES[5][1] + 0.6]],
  etoile: ['etoile', () => etoile().map((g) => g.scale(0.75, 0.75, 0.75).translate(0, 0.25, 0)), 'telesiege', [31.2, 0.3, 5.2]],
  bouee: ['boueeSki', () => engin('bouee').map((g) => g.scale(0.55, 0.55, 0.55)), 'pistes', [11, 0.3, 4.4]],
}
const porter = (objet: string, pour: string): Quete => ({ id: `ski-${objet}-${pour}`, pour, objet: OBJETS[objet][0], lieu: OBJETS[objet][2], prise: OBJETS[objet][3] })
const faire = (jeu: string, pour: string): Quete => ({ id: `ski-jeu-${jeu}`, pour, jeu })
export const QUETES_SKI: Quete[] = [
  porter('chaud', 'moniteur'), faire('bonhomme', 'lina'), porter('moufles', 'tom'), faire('luge', 'papa'), porter('bonnet', 'lina'), faire('patin', 'maman'), porter('skis', 'moniteur'), faire('bataille', 'tom'),
  porter('buches', 'hotesse'), faire('ski', 'moniteur'), porter('echarpe', 'maman'), faire('ange', 'lina'), porter('luge', 'papa'), faire('chocolat', 'hotesse'), porter('etoile', 'maman'), porter('bouee', 'tom'),
]
for (const [id, forme] of Object.values(OBJETS)) ajouterPorte(id, forme)

export function quetesDuSki(m: Station): Quetes {
  const gens = new Map<string, { p: Passant; image: ImageId }>([
    ['papa', { p: m.papa, image: 'papa' }], ['maman', { p: m.maman, image: 'maman' }], ['moniteur', { p: m.moniteur, image: 'moniteur' }], ['hotesse', { p: m.hotesse, image: 'hotesse' }],
    ['tom', { p: m.copains[0], image: 'copainTom' }], ['lina', { p: m.copains[1], image: 'copainLina' }],
  ])
  return new Quetes(m, 'ski', { quetes: QUETES_SKI, gens, lieux: { ski: 'pistes', luge: 'pistes', patin: 'patinoire', bonhomme: 'sapinNeige', bataille: 'fortNeige', chocolat: 'chalet', ange: 'banc' } })
}
