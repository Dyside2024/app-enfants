import { bille } from '../../appartement/decor/formes'
import { fabriquerAdulte, type Adulte } from '../../appartement/famille/adultes'
import type { Personnage } from '../../appartement/famille/pantin'
import { fabriquerPapa } from '../../appartement/famille/papa'
import { anneau, boule, calotte, capsule, deux, perle, serie, type Pieces } from '../../appartement/personnages/formes'
import { lunettes } from '../../appartement/personnages/chapeaux'
import { en } from '../../appartement/personnages/soin'
import type { ImageId } from '../images'
import { casquePompier } from './objets'
import type { LieuId } from './plan'

/* Ceux qui travaillent dans la rue. Des personnages inventés, un par lieu, plus Papa dans le hall de la maison. */

const PI = Math.PI
/** Un tablier par-dessus les habits. */
const tablier = (c: string, bord = '#ffffff'): Pieces => [boule(c, 0, -0.08, 0.075, [0.3, 0.36, 0.285]), anneau(bord, 0.345, 0.02, { y: -0.08, rx: PI / 2, t: [1, 0.88, 1] }), ...deux((s) => [capsule(c, 0.022, 0.3, { x: s * 0.13, y: 0.24, z: 0.24, rx: 0.5 })])]
const meches = (c: string, k = 0.35): Pieces => deux((s) => [boule(c, s * 0.27, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * k }), boule(c, s * 0.51, 0.03, 0.02, [0.09, 0.2, 0.18])])
const court = (c: string): Pieces => [calotte(c, [0.57, 0.6, 0.565], 1.5, 0.5), ...deux((s) => [boule(c, s * 0.53, 0.02, 0.02, [0.06, 0.16, 0.14])])]

const FICHES: Record<string, () => Adulte> = {
  boulangere: () => ({
    echelle: 0.72, peau: '#f3cdb2', cheveux: { forme: 'chignon', couleur: '#8a4b2a' }, cils: true, carrure: 1.05, haut: { forme: 'pull', couleur: '#e58a6a' }, col: '#ffffff', bas: '#8d9bb0', chaussures: '#7c2f3a',
    tete: [calotte('#8a4b2a', [0.58, 0.61, 0.57], 1.62, 0.55), ...meches('#9a5a36'), ...en('habit', [anneau('#ffffff', 0.5, 0.075, { y: 0.4, z: -0.05, rx: PI / 2 - 0.2 }), boule('#ffffff', 0, 0.62, -0.1, [0.52, 0.27, 0.48]), ...serie(7, (i) => boule('#fbf6ec', Math.sin(i * 0.9) * 0.34, 0.72, -0.1 + Math.cos(i * 0.9) * 0.3, [0.2, 0.17, 0.2]))])],
    corps: tablier('#ffffff', '#e8d9c0'),
  }),
  epiciere: () => ({
    echelle: 0.73, peau: '#c68a5e', cheveux: { forme: 'longs', couleur: '#1d1b22' }, cils: true, carrure: 0.95, haut: { forme: 'pull', couleur: '#f0b23c' }, bas: '#3f5f8f', chaussures: '#ffffff',
    tete: [calotte('#1d1b22', [0.585, 0.615, 0.575], 1.64, 0.58), ...meches('#2a2730', 0.45), boule('#1d1b22', 0.34, 0.42, -0.44, 0.2), ...serie(4, (i) => boule('#1d1b22', 0.46 + i * 0.03, 0.2 - i * 0.2, -0.48, [0.13 - i * 0.015, 0.16, 0.13])), anneau('#e8483f', 0.1, 0.035, { x: 0.34, y: 0.38, z: -0.4, ry: 0.6 }), ...en('or', deux((s) => [perle('#f0c04a', s * 0.555, -0.2, 0.08, 0.05)]))],
    corps: tablier('#4f9d4a', '#ffffff'),
  }),
  gardienne: () => ({
    echelle: 0.69, peau: '#f0c8a8', cheveux: { forme: 'chignon', couleur: '#b9b4b0' }, cils: true, carrure: 1.12, haut: { forme: 'pull', couleur: '#7a6bb8' }, col: '#ffffff', bas: '#5a6a80', chaussures: '#8f3a4a',
    tete: [calotte('#b9b4b0', [0.58, 0.61, 0.57], 1.62, 0.55), ...meches('#cfcac6'), boule('#b9b4b0', 0, 0.68, -0.18, 0.22), ...lunettes({ forme: 'rondes', couleur: '#8f3a4a' }), ...en('or', deux((s) => [perle('#ffffff', s * 0.555, -0.2, 0.08, 0.042)]))],
    corps: [...serie(16, (i) => perle(['#ffffff', '#f3b8cc'][i % 2], Math.sin(i * 2.4) * 0.32, 0.2 - (i / 16) * 0.45, 0.17 + Math.abs(Math.cos(i * 2.4)) * 0.12, 0.028)), ...deux((s) => [boule('#5f5298', s * 0.21, -0.03, 0.015, [0.2, 0.41, 0.32])])],
  }),
  quincaillier: () => ({
    echelle: 0.75, peau: '#e9bd94', cheveux: { forme: 'courts', couleur: '#5a3a26' }, cils: false, carrure: 1.18, haut: { forme: 'rayures', couleur: '#d9553f' }, bas: '#3a5f8f', chaussures: '#6b4226',
    tete: [...court('#5a3a26'), boule('#5a3a26', 0, -0.17, 0.5, [0.17, 0.055, 0.06]), ...deux((s) => [boule('#5a3a26', s * 0.16, -0.19, 0.46, [0.08, 0.045, 0.05], { rz: s * 0.4 })]), capsule('#ffc531', 0.028, 0.34, { x: 0.57, y: 0.06, z: 0.12, rx: PI / 2 })],
    corps: tablier('#3a7fd0', '#24507f'),
  }),
  pharmacienne: () => ({
    echelle: 0.73, peau: '#a86a42', cheveux: { forme: 'longs', couleur: '#241712' }, cils: true, carrure: 0.96, haut: { forme: 'pull', couleur: '#ffffff' }, col: '#bfe3cb', bas: '#4fae74', chaussures: '#ffffff',
    tete: [calotte('#241712', [0.6, 0.63, 0.59], 1.6, 0.52), ...serie(22, (i) => { const a = 1.9 + (i / 21) * 2.5; return boule(i % 2 ? '#2f1f18' : '#241712', Math.sin(a) * 0.52, 0.12 - (i % 3) * 0.2, Math.cos(a) * 0.5, 0.18) }), ...deux((s) => [boule('#2f1f18', s * 0.26, 0.42, 0.28, [0.3, 0.14, 0.18], { rz: -s * 0.35 })]), ...lunettes({ forme: 'rondes', couleur: '#2fb35f' })],
    corps: [...deux((s) => [boule('#f4f8f6', s * 0.2, -0.06, 0.02, [0.21, 0.43, 0.33])]), boule('#2fb35f', 0.17, 0.08, 0.305, [0.06, 0.018, 0.02]), boule('#2fb35f', 0.17, 0.08, 0.305, [0.018, 0.06, 0.02])],
  }),
  animaliere: () => ({
    echelle: 0.73, peau: '#f0c8a8', cheveux: { forme: 'longs', couleur: '#b5532a' }, cils: true, carrure: 0.98, haut: { forme: 'rayures', couleur: '#2fa39a' }, col: '#ffffff', bas: '#3f5f8f', chaussures: '#8a5a36',
    tete: [calotte('#b5532a', [0.585, 0.615, 0.575], 1.62, 0.55), ...meches('#c4622f', 0.4), ...deux((s) => serie(4, (i) => boule(i % 2 ? '#c4622f' : '#b5532a', s * (0.53 + i * 0.012), -0.12 - i * 0.17, 0.02, [0.12 - i * 0.012, 0.12, 0.12]))), ...deux((s) => [anneau('#ffc531', 0.075, 0.03, { x: s * 0.57, y: -0.7, z: 0.02, rx: PI / 2 })])],
    corps: [...tablier('#e8743a', '#ffffff'), boule('#fff6e2', 0, -0.1, 0.345, [0.062, 0.05, 0.02]), ...[-0.075, -0.027, 0.027, 0.075].map((x) => boule('#fff6e2', x, -0.02 + (Math.abs(x) < 0.05 ? 0.018 : -0.012), 0.35, [0.021, 0.028, 0.02]))],
  }),
  pompier: () => ({
    echelle: 0.77, peau: '#e9bd94', cheveux: { forme: 'courts', couleur: '#3a2a20' }, cils: false, carrure: 1.2, haut: { forme: 'pull', couleur: '#24365a' }, col: '#e0352b', bas: '#24365a', chaussures: '#22232a', bottes: true,
    tete: casquePompier().map((q) => q.scale(0.98, 0.98, 0.98)), corps: tenue(),
  }),
  pompiere: () => ({
    echelle: 0.72, peau: '#7d4a2f', cheveux: { forme: 'courts', couleur: '#2a1a14' }, cils: true, carrure: 1.05, haut: { forme: 'pull', couleur: '#24365a' }, col: '#e0352b', bas: '#24365a', chaussures: '#22232a', bottes: true,
    tete: [...casquePompier().map((q) => q.scale(0.98, 0.98, 0.98)), boule('#2a1a14', 0, -0.12, -0.5, [0.17, 0.2, 0.14])], corps: tenue(),
  }),
}
function tenue(): Pieces {
  return [...[0.1, -0.12].flatMap((y, i) => { const r = 0.378 * Math.sqrt(1 - (y / 0.46) ** 2); return [anneau(i ? '#e8f06a' : '#dfe3ea', r, 0.026, { y, rx: PI / 2, t: [1, 0.86, 1] })] }), bille('#f0c04a', 0.15, 0.2, 0.27, [0.045, 0.045, 0.02])]
}

export type GensId = 'papa' | 'epiciere' | 'boulangere' | 'gardienne' | 'quincaillier' | 'pharmacienne' | 'pompier' | 'pompiere' | 'animaliere'
export interface Fiche {
  id: GensId
  nom: string
  image: ImageId
  lieu: LieuId
  /** Sa place : depuis le milieu du lieu, puis vers où il regarde, et ce qu'il fait. */
  ou: [x: number, z: number, angle: number]
  geste: string
  objets?: readonly string[]
  voix: number
}
export const FICHES_GENS: Fiche[] = [
  { id: 'papa', nom: 'Papa', image: 'papa', lieu: 'maison', ou: [0.1, 1.35, 0.2], geste: 'porterObjet', objets: ['porte-lettre'], voix: 0.62 },
  { id: 'epiciere', nom: "L'épicière", image: 'epiciere', lieu: 'courses', ou: [3.65, 2.9, -1.2], geste: 'choisir', voix: 1.1 },
  { id: 'boulangere', nom: 'La boulangère', image: 'boulangere', lieu: 'boulangerie', ou: [-1.1, 1.7, 0], geste: 'choisir', voix: 1.05 },
  { id: 'gardienne', nom: 'La gardienne', image: 'gardienne', lieu: 'immeuble', ou: [3.2, 3.3, 0], geste: 'choisir', voix: 0.95 },
  { id: 'quincaillier', nom: 'Le vendeur de bricolage', image: 'quincaillier', lieu: 'bricolage', ou: [-2.3, 1.7, 0], geste: 'choisir', voix: 0.7 },
  { id: 'pharmacienne', nom: 'La pharmacienne', image: 'pharmacienne', lieu: 'pharmacie', ou: [-1.9, 1.65, 0], geste: 'choisir', voix: 1.1 },
  { id: 'animaliere', nom: "La vendeuse d'animaux", image: 'animaliere', lieu: 'animalerie', ou: [3.72, 3.6, -0.25], geste: 'choisir', voix: 1.15 },
  { id: 'pompier', nom: 'Le pompier', image: 'pompier', lieu: 'caserne', ou: [-0.6, 5.7, 0.5], geste: 'brasCroises', voix: 0.62 },
  { id: 'pompiere', nom: 'La pompière', image: 'pompier', lieu: 'caserne', ou: [-1.5, 2.6, -PI / 2], geste: 'frotter', objets: ['eponge'], voix: 1 },
]
export const fabriquerGens = (id: GensId): Personnage => (id === 'papa' ? fabriquerPapa() : fabriquerAdulte(FICHES[id]()))
