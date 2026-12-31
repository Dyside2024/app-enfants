import { fabriquerAdulte, type Adulte } from '../../appartement/famille/adultes'
import type { Personnage } from '../../appartement/famille/pantin'
import { lunettes } from '../../appartement/personnages/chapeaux'
import { anneau, boule, calotte, deux, perle, serie, type Pieces } from '../../appartement/personnages/formes'
import { en } from '../../appartement/personnages/soin'

/* Ceux qui travaillent au port de Dieppe. Des personnages inventés. */

const DEBOUT = Math.PI / 2
const meches = (c: string, k = 0.35): Pieces => deux((s) => [boule(c, s * 0.27, 0.36, 0.3, [0.31, 0.12, 0.17], { rz: -s * k }), boule(c, s * 0.51, 0.02, 0.02, [0.09, 0.2, 0.18])])
/** Un bonnet de marin, roulé au-dessus des oreilles. */
const bonnet = (c: string, bord: string): Pieces => en('habit', [calotte(c, [0.6, 0.68, 0.6], 1.45, 0.24, 0.04), anneau(bord, 0.565, 0.085, { y: 0.17, z: -0.03, rx: DEBOUT - 0.2 })])
/** Les rayures blanches d'une marinière. */
const rayures = (c: string): Pieces => [0.22, 0.12, 0.02, -0.08, -0.18].map((y) => anneau(c, 0.372 * Math.sqrt(1 - (y / 0.46) ** 2), 0.02, { y, rx: DEBOUT, t: [1, 0.86, 1] }))

const FICHES: Record<GensId, () => Adulte> = {
  pecheur: () => ({
    echelle: 0.76, peau: '#e0a884', cheveux: { forme: 'courts', couleur: '#f0ece4' }, cils: false, carrure: 1.18, haut: { forme: 'pull', couleur: '#f2c230' }, col: '#d9a520', bas: '#f2c230', chaussures: '#2f5f8f', bottes: true,
    tete: [...bonnet('#2458a6', '#1d4785'), ...deux((s) => [boule('#f4f1ea', s * 0.4, -0.1, 0.08, [0.13, 0.24, 0.26])]), boule('#f4f1ea', 0, -0.31, 0.12, [0.43, 0.28, 0.39]), boule('#ffffff', 0, -0.18, 0.43, [0.18, 0.055, 0.08]), ...en('peau', [boule('#a8483c', 0, -0.25, 0.5, [0.085, 0.032, 0.03])])],
    corps: [...serie(3, (i) => perle('#8a5a1a', 0, 0.12 - i * 0.13, 0.32 - Math.abs(i - 1) * 0.015, 0.028)), anneau('#d9a520', 0.37, 0.022, { y: -0.22, rx: DEBOUT, t: [1, 0.86, 1] })],
  }),
  poissonniere: () => ({
    echelle: 0.73, peau: '#f0c8a8', cheveux: { forme: 'courts', couleur: '#c9553f' }, cils: true, carrure: 1.05, haut: { forme: 'pull', couleur: '#2f5f8f' }, col: '#ffffff', bas: '#4a5568', chaussures: '#fdfaf2', bottes: true,
    tete: [calotte('#c9553f', [0.58, 0.61, 0.57], 1.62, 0.55), ...meches('#d9654c'), ...deux((s) => serie(4, (i) => boule(i % 2 ? '#c9553f' : '#d9654c', s * (0.5 + i * 0.015), -0.12 - i * 0.14, 0.02, 0.11 - i * 0.012))), ...en('habit', [anneau('#ffffff', 0.575, 0.05, { y: 0.25, z: -0.02, rx: DEBOUT - 0.35 })])],
    corps: [...rayures('#ffffff'), ...en('habit', [boule('#ffffff', 0, -0.12, 0.08, [0.3, 0.34, 0.285])]), boule('#2f6fae', 0, -0.02, 0.36, [0.09, 0.045, 0.02])],
  }),
  gardienne: () => ({
    echelle: 0.72, peau: '#8a5636', cheveux: { forme: 'courts', couleur: '#241712' }, cils: true, carrure: 0.98, haut: { forme: 'pull', couleur: '#e0342c' }, col: '#ffffff', bas: '#2b3a55', chaussures: '#6b4226', bottes: true,
    tete: [calotte('#241712', [0.59, 0.61, 0.58], 1.6, 0.5), ...serie(18, (i) => { const a = 1.9 + (i / 17) * 2.5; return boule(i % 2 ? '#2f1f18' : '#241712', Math.sin(a) * 0.5, 0.02 - (i % 2) * 0.2, Math.cos(a) * 0.5, 0.17) }), ...en('habit', [boule('#fdfaf2', 0, 0.45, -0.04, [0.6, 0.2, 0.58]), anneau('#22406b', 0.575, 0.06, { y: 0.3, z: -0.03, rx: DEBOUT - 0.12 }), boule('#22406b', 0, 0.25, 0.52, [0.36, 0.035, 0.2], { rx: 0.2 })]), ...en('or', [perle('#f0c04a', 0, 0.38, 0.56, 0.055)]), ...lunettes({ forme: 'rondes', couleur: '#ffc531' })],
    corps: [...serie(4, (i) => perle('#f0c04a', i % 2 ? 0.1 : -0.1, i < 2 ? 0.1 : -0.06, 0.325, 0.028))],
  }),
}
export type GensId = 'pecheur' | 'poissonniere' | 'gardienne'
export const fabriquerGens = (id: GensId): Personnage => fabriquerAdulte(FICHES[id], 'dieppe ' + id)
