import { fabriquerAdulte } from '../../appartement/famille/adultes'
import type { Pantin } from '../../appartement/famille/pantin'
import { anneau, boule, calotte, capsule, deux, serie, type Pieces } from '../../appartement/personnages/formes'
import { bille } from '../../appartement/decor/formes'

/* Ceux qui travaillent à la montagne : des personnages inventés. */

const PI = Math.PI
const meches = (c: string, k = 0.35): Pieces => deux((s) => [boule(c, s * 0.27, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * k }), boule(c, s * 0.51, 0.03, 0.02, [0.09, 0.2, 0.18])])

/** Le moniteur de ski : combinaison rouge, bande blanche et médaille en forme de flocon. */
export const fabriquerMoniteur = () => fabriquerAdulte({
  echelle: 0.76, peau: '#d9a27a', cheveux: { forme: 'courts', couleur: '#3a2a20' }, cils: false, carrure: 1.14, haut: { forme: 'pull', couleur: '#d8342c' }, col: '#ffffff', bas: '#d8342c', chaussures: '#33405c', bottes: true,
  tete: [calotte('#3a2a20', [0.57, 0.6, 0.565], 1.5, 0.5), ...deux((s) => [boule('#3a2a20', s * 0.53, 0.02, 0.02, [0.06, 0.16, 0.14])]), boule('#3a2a20', 0, -0.17, 0.5, [0.17, 0.05, 0.06])],
  corps: [anneau('#ffffff', 0.365, 0.03, { y: 0.02, rx: PI / 2, t: [1, 0.87, 1] }), bille('#ffc531', 0.15, 0.17, 0.29, [0.05, 0.05, 0.02])],
}) as Pantin
/** Celle qui prépare les chocolats chauds. */
export const fabriquerHotesse = () => fabriquerAdulte({
  echelle: 0.71, peau: '#f0c8a8', cheveux: { forme: 'longs', couleur: '#c9783a' }, cils: true, carrure: 1, haut: { forme: 'pull', couleur: '#2a8c8f' }, col: '#ffffff', bas: '#5a4a6a', chaussures: '#7c4a2f', bottes: true,
  tete: [calotte('#c9783a', [0.58, 0.61, 0.57], 1.62, 0.55), ...meches('#d98a4a'), ...deux((s) => [...serie(4, (i) => boule('#c9783a', s * (0.47 + i * 0.012), -0.12 - i * 0.16, 0.16, [0.105 - i * 0.012, 0.1, 0.1])), capsule('#e8483f', 0.03, 0.08, { x: s * 0.51, y: -0.68, z: 0.16 })])],
  corps: [boule('#fff8ec', 0, -0.08, 0.075, [0.3, 0.36, 0.285]), anneau('#e8483f', 0.345, 0.02, { y: -0.08, rx: PI / 2, t: [1, 0.88, 1] })],
}) as Pantin
