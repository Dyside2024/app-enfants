import type { Personnage } from '../../appartement/famille/pantin'
import { fabriquerAdulte, prevoirAdulte, type Adulte } from '../../appartement/famille/adultes'
import { souple } from '../../appartement/famille/etoffes'
import { lunettes } from '../../appartement/personnages/chapeaux'
import { anneau, boule, calotte, capsule, cone, deux, perle, serie, type Pieces } from '../../appartement/personnages/formes'
import { en } from '../../appartement/personnages/soin'
import { fonce, melange } from '../../personnage/dessin'

/*
 * Les personnages des histoires, d'après leurs portraits : les mamies, les papis, Tonton Tristan, Fanny et Maylis,
 * plus la maîtresse de l'école. Papa et Maman sont dans l'appartement (famille/papa.ts, maman.ts).
 */

export type ProcheId = 'corinne' | 'sabine' | 'tristan' | 'papiGuitare' | 'fany' | 'cathy' | 'guy' | 'maylis' | 'maitresse'

const OR = '#f0c04a'
const [CLAIRE, NOIRE] = ['#f0c8a8', '#7d4a2f']

/** Des cheveux très courts, bien nets. */
const ras = (c: string, peau: string): Pieces => [calotte(melange(c, peau, 0.35), [0.553, 0.573, 0.545], 1.7, 0.66), calotte(c, [0.565, 0.592, 0.562], 1.34, 0.42)]
const barbe = (c: string): Pieces => [boule(c, 0, -0.3, 0.12, [0.43, 0.29, 0.38]), ...deux((s) => [boule(c, s * 0.4, -0.1, 0.08, [0.13, 0.24, 0.26])]), boule(c, 0, -0.18, 0.43, [0.17, 0.05, 0.08]), ...en('peau', [boule('#a8483c', 0, -0.245, 0.49, [0.085, 0.032, 0.03])])]
const lunette = (forme: 'rondes' | 'carrees', couleur: string) => lunettes({ forme, couleur })
/** Un foulard autour du cou, avec un pan qui tombe. */
const foulard = (c: string): Pieces => [anneau(c, 0.2, 0.075, { y: 0.32, z: 0.02, rx: Math.PI / 2 - 0.1 }), boule(fonce(c, 0.1), 0.1, 0.12, 0.29, [0.07, 0.2, 0.04], { rz: 0.15, rx: -0.12 })]
const boucles = (c: string, t = 0.045): Pieces => en('or', deux((s) => [perle(c, s * 0.555, -0.21, 0.08, [t, t * 1.5, t])]))
const rides = (peau: string): Pieces => en('peau', deux((s) => [capsule(fonce(peau, 0.16), 0.008, 0.06, { x: s * 0.2, y: -0.24, z: 0.45, rz: s * 0.35 })]))

const FICHES: Record<ProcheId, () => Adulte> = {
  corinne: () => ({
    echelle: 0.68, peau: CLAIRE, cheveux: { forme: 'courts', couleur: '#d9b865' }, cils: true, carrure: 0.96, haut: { forme: 'pull', couleur: '#e58aa6' }, col: '#fbf7f0', bas: '#8d9bb0', chaussures: '#c4577a',
    tete: [
      calotte('#dcbb68', [0.59, 0.625, 0.58], 1.62, 0.55), ...deux((s) => [boule('#dcbb68', s * 0.5, -0.02, 0.02, [0.13, 0.26, 0.24]), boule('#e8cb80', s * 0.25, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.35 })]), boule('#d3b05a', 0, -0.1, -0.3, [0.5, 0.32, 0.26]),
      ...lunette('rondes', '#c23b5c'), ...boucles('#ffffff', 0.036), ...rides(CLAIRE),
    ],
    corps: [...deux((s) => [boule('#fbf7f0', s * 0.21, -0.03, 0.015, [0.2, 0.41, 0.32])]), ...[0.13, 0, -0.13].map((y) => perle('#ffffff', 0, y, 0.315 - Math.abs(y) * 0.12, 0.024))],
  }),
  sabine: () => ({
    echelle: 0.755, peau: CLAIRE, cheveux: { forme: 'longs', couleur: '#1d1b22' }, cils: true, carrure: 0.92, haut: { forme: 'pull', couleur: '#7b4f93' }, bas: '#3b3a55', chaussures: '#2b2735',
    tete: [
      calotte('#1d1b22', [0.585, 0.615, 0.575], 1.66, 0.62), boule('#1d1b22', 0, -0.38, -0.38, [0.5, 0.8, 0.18]), ...deux((s) => [boule('#1d1b22', s * 0.49, -0.2, -0.1, [0.13, 0.44, 0.2]), boule('#1d1b22', s * 0.27, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.5 })]),  ...lunette('rondes', '#5d3f99'), ...rides(CLAIRE),
    ],
    corps: foulard('#ecbb45'),
  }),
  tristan: () => ({
    echelle: 0.7, peau: '#efc3a0', cheveux: { forme: 'courts', couleur: '#45301f' }, cils: false, carrure: 1.04, haut: { forme: 'capuche', couleur: '#6b8c55' }, bas: '#4a4f63', chaussures: '#f4f1ea',
    tete: [...ras('#45301f', '#efc3a0'), ...barbe('#4d3626'), ...lunette('carrees', '#2b2c35')],
  }),
  papiGuitare: () => ({
    echelle: 0.73, peau: '#edc0a0', cheveux: { forme: 'courts', couleur: '#7d7973' }, cils: false, carrure: 1.08, haut: { forme: 'pull', couleur: '#a83c37' }, bas: '#3f4a66', chaussures: '#6b4226',
    tete: [...ras('#7d7973', '#edc0a0'), boule('#8f8a83', 0, -0.4, 0.33, [0.13, 0.14, 0.13]), ...deux((s) => [capsule('#8f8a83', 0.03, 0.1, { x: s * 0.07, y: -0.185, z: 0.485, rz: Math.PI / 2 + s * 0.3 }), capsule('#8f8a83', 0.026, 0.09, { x: s * 0.14, y: -0.27, z: 0.455, rz: s * 0.2 })]), ...lunette('carrees', '#2b2c35'), ...rides('#edc0a0')],
    // Une chemise à carreaux.
    corps: [
      ...[0.24, 0.12, 0, -0.12].map((y) => { const r = 0.372 * Math.sqrt(1 - (y / 0.43) ** 2); return anneau('#5c2430', r, 0.013, { y, rx: Math.PI / 2, t: [1, 0.84, 1] }) }),
      ...serie(9, (i) => (i / 9) * Math.PI * 2 + 0.2).map((a) => anneau('#5c2430', 0.38, 0.013, { ry: a, t: [0.98, 1.1, 1] }, Math.PI)),
      ...deux((s) => [boule('#7d2c33', s * 0.1, 0.33, 0.2, [0.09, 0.045, 0.06], { rz: s * 0.5 })]),
    ],
  }),
  fany: () => ({
    echelle: 0.72, peau: CLAIRE, cheveux: { forme: 'courts', couleur: '#85604d' }, cils: true, carrure: 0.92, haut: { forme: 'pull', couleur: '#efe0c0' }, bas: '#4b6d7d', chaussures: '#c9553f',
    tete: [calotte('#85604d', [0.578, 0.61, 0.57], 1.6, 0.5), ...deux((s) => [boule('#85604d', s * 0.52, 0.0, 0.05, [0.08, 0.17, 0.16]), boule('#94705c', s * 0.24, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.3 })]), ...lunette('rondes', '#2f6fae'), ...boucles('#2f6fae', 0.034)],
    corps: foulard('#d9553f'),
  }),
  cathy: () => ({
    echelle: 0.735, peau: NOIRE, cheveux: { forme: 'courts', couleur: '#2a1a14' }, cils: true, carrure: 1.08, haut: { forme: 'robe', couleur: '#2f8f78' }, col: '#e07a34', bas: '#2f8f78', chaussures: '#e07a34',
    tete: [
      // Le foulard noué sur la tête
      ...en('habit', [calotte('#e07a2f', [0.6, 0.66, 0.6], 1.5, 0.34, 0.03), boule('#e07a2f', 0, 0.52, -0.1, [0.5, 0.32, 0.46]), boule('#d06a22', 0.1, 0.8, -0.04, [0.28, 0.17, 0.24]), anneau('#2f8f78', 0.585, 0.035, { y: 0.27, z: -0.01, rx: Math.PI / 2 - 0.3 }), anneau('#ecbb45', 0.57, 0.024, { y: 0.35, z: -0.02, rx: Math.PI / 2 - 0.3 }),
      boule('#ecbb45', 0.34, 0.78, 0.08, [0.2, 0.075, 0.09], { rz: 0.6 }), boule('#2f8f78', 0.36, 0.67, 0.12, [0.17, 0.065, 0.08], { rz: -0.3 })]), ...boucles(OR, 0.066), ...en('peau', [boule('#a03a3c', 0, -0.322, 0.4, [0.07, 0.028, 0.022])]), ...rides(NOIRE),
    ],
    corps: serie(26, (i) => i).map((i) => { const [a, y] = [i * 2.39996, 0.24 - (i / 26) * 0.42]; const r = Math.sqrt(1 - (y / 0.43) ** 2); return anneau(i % 2 ? '#ecbb45' : '#e07a2f', 0.042, 0.016, { x: Math.sin(a) * r * 0.375, y, z: Math.cos(a) * r * 0.315, ry: a }) }).concat(souple('jupe', serie(22, (i) => { const [a, k] = [i * 0.571 + (i > 10 ? 0.28 : 0), i > 10 ? 0.75 : 0.32]; const r = 0.335 + 0.17 * k; return anneau(i % 2 ? '#e07a2f' : '#ecbb45', 0.045, 0.016, { x: Math.sin(a) * r, y: -0.16 - 0.4 * k, z: Math.cos(a) * r * 0.88, ry: a, rx: -0.35 * Math.cos(a) }) }))),
  }),
  guy: () => ({
    echelle: 0.745, peau: NOIRE, cheveux: { forme: 'courts', couleur: '#2a1a14' }, cils: false, carrure: 1.28, haut: { forme: 'pull', couleur: '#f6f2ea' }, col: '#ffffff', bas: '#5a4a3e', chaussures: '#3a2a22',
    tete: [...en('peau', [...deux((s) => [boule(NOIRE, s * 0.27, -0.2, 0.17, [0.22, 0.2, 0.25])]), boule(melange(NOIRE, '#ffffff', 0.12), -0.17, 0.44, 0.27, [0.12, 0.05, 0.06], { rz: 0.4, rx: -0.6 })]), ...lunette('carrees', '#cfa13f'), ...rides(NOIRE)],
    // Le petit ventre, et le gilet beige.
    corps: [boule('#c9ab78', 0, -0.1, 0.07, [0.315, 0.31, 0.3]), boule('#f6f2ea', 0, 0.16, 0.2, [0.1, 0.17, 0.12]), ...[0, -0.12, -0.24].map((y) => perle('#7a5c36', 0, y, 0.372 - Math.abs(y + 0.1) * 0.15, 0.024)), ...deux((s) => [cone('#ffffff', 0.075, 0.13, { x: s * 0.09, y: 0.31, z: 0.21, rz: s * 2.3, t: [1, 1, 0.5] })])],
  }),
  maylis: () => ({
    echelle: 0.745, peau: '#f3cdb2', cheveux: { forme: 'longs', couleur: '#dcbb63' }, cils: true, carrure: 0.9, haut: { forme: 'pull', couleur: '#2c5a86' }, col: '#ffffff', bas: '#ebdcc0', chaussures: '#2d2a3e', bottes: true,
    tete: [
      calotte('#dcbb63', [0.585, 0.615, 0.575], 1.62, 0.55), ...deux((s) => [boule('#dcbb63', s * 0.51, 0.02, -0.02, [0.1, 0.24, 0.2]), boule('#e8cd80', s * 0.26, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.45 })]),
      // Sa très longue tresse, ramenée devant l'épaule.
      ...serie(13, (i) => boule(i % 2 ? '#e8cd80' : '#d1ad52', 0.47 - Math.min(i, 5) * 0.05 + (i % 2 ? 0.03 : -0.03), -0.18 - i * 0.115, 0.05 + Math.min(i, 5) * 0.075, [0.1, 0.085, 0.085])), anneau('#2c5a86', 0.055, 0.022, { x: 0.22, y: -1.63, z: 0.42, rx: Math.PI / 2 }), cone('#d1ad52', 0.075, 0.2, { x: 0.22, y: -1.75, z: 0.42 }),
    ],
    corps: [boule('#ffffff', 0, 0.3, 0.2, [0.1, 0.07, 0.07])],
  }),
  maitresse: () => ({
    echelle: 0.74, peau: '#f0c6a6', cheveux: { forme: 'chignon', couleur: '#b5532b' }, cils: true, carrure: 0.93, haut: { forme: 'veste', couleur: '#f0b23c' }, bas: '#3f5f8f', chaussures: '#7c2f3a',
    tete: [calotte('#b5532b', [0.58, 0.61, 0.57], 1.62, 0.55), ...deux((s) => [boule('#c4633a', s * 0.27, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.5 }), boule('#b5532b', s * 0.51, 0.05, 0.02, [0.08, 0.16, 0.16])]), boule('#b5532b', 0, 0.68, -0.18, 0.21), anneau('#2fb380', 0.13, 0.035, { y: 0.55, z: -0.14, rx: Math.PI / 2 - 0.3 }), ...lunette('rondes', '#2fb380')],
  }),
}

export const NOMS: Record<ProcheId, string> = {
  corinne: 'Mamie Corinne', sabine: 'Mamie Sabine', tristan: 'Tonton Tristan', papiGuitare: 'Papi Guitare', fany: 'Fanny', cathy: 'Mami Cathy', guy: 'Papi Guy', maylis: 'Maylis', maitresse: 'La maîtresse',
}
/** Hauteur des petits sons quand ils parlent : grave ou aigu. */
export const VOIX: Record<ProcheId, number> = { corinne: 1.05, sabine: 0.95, tristan: 0.68, papiGuitare: 0.58, fany: 1.1, cathy: 0.92, guy: 0.52, maylis: 1.12, maitresse: 1.05 }

/** `ete` : manches courtes, short et sandales. */
function fiche(id: ProcheId, ete: boolean): Adulte {
  const f = FICHES[id]()
  if (!ete || f.haut.forme === 'robe') return f
  return { ...f, haut: { ...f.haut, forme: 'tshirt' }, corps: id === 'guy' || id === 'papiGuitare' ? f.corps : [], short: true, bottes: false }
}
export const fabriquerProche = (id: ProcheId, ete = false): Personnage => fabriquerAdulte(() => fiche(id, ete), id + ete)
/** Il arrive bientôt : on le prépare petit à petit. */
export const prevoirProches = (...ids: ProcheId[]) => ids.forEach((id) => prevoirAdulte(id + false, () => fiche(id, false)))
