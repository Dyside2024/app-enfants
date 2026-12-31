import { clair, contraste, fonce } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { anneau, boule, calotte, capsule, coeur, cone, deux, etoile, perle, rouleau, serie, surface, type Pieces } from './formes'
import { en } from './soin'

/* Chapeaux et lunettes en 3D, posés sur une tête centrée en 0. */

const OR = '#f2c14e'
export const NUIT = '#2d2a3e'
export const TETE: [number, number, number] = [0.54, 0.56, 0.51]
const dome = (c: string, r = 1, ouverture = 1.3) => calotte(c, [0.64 * r, 0.67 * r, 0.62 * r], ouverture, 0.24, 0.03)
/** Le bord d'un chapeau, penché comme lui. */
const bord = (c: string, r: number, e: number, y = 0.21): Pieces => [anneau(c, r, e, { y, z: -0.045, rx: Math.PI / 2 - 0.24, t: [1, 0.97, 1] })]
export const fleur = (c: string, x: number, y: number, z: number, r: number): Pieces => [
  ...serie(5, (i) => perle(c, x + Math.sin(i * 1.257) * r, y + Math.cos(i * 1.257) * r * 0.75, z + Math.cos(i * 1.257) * r * 0.4, r * 0.68)), perle(OR, x, y + 0.01, z + r * 0.5, r * 0.55),
]
export const couronne = (c: string, y: number): Pieces => [
  rouleau(c, 0.35, 0.31, 0.14, { y: y + 0.05 }), anneau(fonce(c, 0.18), 0.32, 0.03, { y: y - 0.01, rx: Math.PI / 2 }),
  ...serie(7, (i) => [Math.sin(i * 0.8976), Math.cos(i * 0.8976), i] as const).flatMap(([x, z, i]) => [cone(c, 0.095, 0.25, { x: x * 0.335, y: y + 0.23, z: z * 0.335, rx: z * 0.12, rz: -x * 0.12 }), perle(i % 2 ? '#7cc7ee' : '#e85d9e', x * 0.35, y + 0.36, z * 0.35, 0.045), perle(i % 2 ? '#e85d9e' : '#7cc7ee', x * 0.35, y + 0.07, z * 0.35, 0.036)]),
]
export const guirlande = (c: string, volume: boolean): Pieces =>
  serie(11, (i) => i * 0.5712).flatMap((a, i) => fleur(i % 2 ? clair(c, 0.6) : c, Math.sin(a) * (volume ? 0.6 : 0.5), (volume ? 0.44 : 0.36) - Math.cos(a) * 0.04, Math.cos(a) * (volume ? 0.56 : 0.48), 0.078))

/** La hauteur des cheveux là où repose une couronne (à 0,3 du sommet), selon la coiffure. */
const APPUIS: Record<string, number> = { boucles: 0.6, bouclettes: 0.6, afro: 0.63, miniafro: 0.66, houppe: 0.62, locks: 0.62, brosse: 0.63, epis: 0.63, raie: 0.55, courts: 0.55, rase: 0.49 }
export const appui = (coiffure: string) => APPUIS[coiffure] ?? 0.52
const EPAIS = ['bouclettes', 'brosse', 'epis', 'miniafro', 'houppe', 'locks']
/** Des cheveux qui prennent de la place tout autour de la tête. */
const volumineux = (coiffure: string) => coiffure === 'boucles' || coiffure === 'afro'
/** L'arceau d'un casque à musique ou d'un serre-tête : son rayon, et sa place d'avant en arrière. */
export const arceau = (forme: string, coiffure: string): [r: number, z: number] | null =>
  forme === 'casque' ? [volumineux(coiffure) || coiffure === 'miniafro' ? 0.71 : EPAIS.includes(coiffure) ? 0.67 : 0.62, 0] : forme === 'oreilles' ? [volumineux(coiffure) ? 0.68 : 0.6, 0.06] : null

/** Les deux côtés d'un grand bord remontent. */
function relever(g: Pieces[number]) {
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getX(i) / 0.98) ** 4 * 0.27)
  g.computeVertexNormals()
  return g
}

export function chapeau({ forme, couleur: c }: Choix, coiffure: string): { pieces: Pieces; couvre: boolean } {
  const volume = volumineux(coiffure)
  const haut = appui(coiffure) + 0.06
  const pose = (pieces: Pieces, couvre = false) => ({ pieces, couvre })
  switch (forme) {
    case 'barrette':
      return pose([etoile(c, 0.125, { x: 0.34, y: volume ? 0.44 : 0.4, z: volume || coiffure === 'longs' || coiffure === 'carre' ? 0.47 : 0.27, rx: -0.5, ry: 0.55, rz: -0.2 })])
    case 'noeud':
      return pose([...deux((s) => [boule(c, s * 0.19, haut + 0.05, 0.12, [0.19, 0.15, 0.09], { rz: s * 0.25 }), boule(fonce(c, 0.14), s * 0.14, haut + 0.05, 0.18, [0.09, 0.05, 0.05], { rz: s * 0.25 })]), boule(fonce(c, 0.15), 0, haut + 0.04, 0.15, 0.085)])
    case 'fleurs':
      return pose(guirlande(c, volume))
    case 'oreilles':
      return pose([anneau(c, arceau(forme, coiffure)![0], 0.038, { z: 0.06 }, Math.PI), ...deux((s) => [cone(c, 0.19, 0.38, { x: s * 0.36, y: haut + 0.06, z: 0.06, rz: -s * 0.42, t: [1, 1, 0.6] }), cone('#f6b3cd', 0.12, 0.26, { x: s * 0.355, y: haut + 0.03, z: 0.13, rz: -s * 0.42, t: [1, 1, 0.6] })])])
    case 'casquette':
      return pose([dome(c), ...bord(fonce(c, 0.18), 0.61, 0.022), boule(fonce(c, 0.2), 0, 0.26, 0.6, [0.4, 0.045, 0.34], { rx: 0.18 }), perle(fonce(c, 0.2), 0, 0.68, -0.13, 0.06), etoile(contraste(c), 0.12, { y: 0.45, z: 0.48, rx: -0.55 })], true)
    case 'envers':
      return pose([dome(c), ...bord(fonce(c, 0.18), 0.61, 0.03), boule(fonce(c, 0.2), 0, 0.07, -0.76, [0.42, 0.05, 0.38], { rx: -0.3 }), perle(fonce(c, 0.2), 0, 0.68, -0.13, 0.06), etoile(contraste(c), 0.12, { y: 0.45, z: 0.48, rx: -0.55 })], true)
    case 'police':
      return pose([dome(c, 0.97), rouleau(c, 0.74, 0.62, 0.17, { y: 0.52, z: -0.1, rx: -0.2 }), boule(c, 0, 0.6, -0.12, [0.73, 0.13, 0.72], { rx: -0.2 }), ...bord(fonce(c, 0.35), 0.605, 0.075, 0.27), boule(NUIT, 0, 0.24, 0.5, [0.42, 0.05, 0.3], { rx: 0.35 }), etoile(OR, 0.12, { y: 0.52, z: 0.6, rx: -0.15 })], true)
    case 'cowboy':
      return pose([
        relever(rouleau(fonce(c, 0.12), 0.98, 0.95, 0.05, { y: 0.24, z: -0.06, rx: -0.2, t: [1, 1, 0.86] })),
        dome(c, 0.93), ...deux((s) => [boule(c, s * 0.12, 0.6, -0.13, [0.34, 0.25, 0.42], { rx: -0.2, rz: s * 0.12 })]), ...bord(contraste(c), 0.555, 0.05, 0.37), etoile(OR, 0.1, { y: 0.47, z: 0.57, rx: -0.3 }),
      ], true)
    case 'bonnet':
      return pose([dome(c, 1.02), ...[0.44, 0.58].map((y) => anneau(contraste(c), Math.sqrt(1 - (y / 0.7) ** 2) * 0.63, 0.035, { y: y - 0.02, z: -0.1, rx: Math.PI / 2 - 0.24 })), ...bord(fonce(c, 0.15), 0.6, 0.085, 0.22), boule(contraste(c), 0, 0.8, -0.16, 0.16), ...serie(12, (i) => perle(contraste(c), Math.sin(i * 2.4) * 0.12, 0.8 + Math.cos(i * 1.7) * 0.1, -0.16 + Math.cos(i * 2.4) * 0.12, 0.06))], true)
    case 'paille':
      return pose([rouleau('#ecca82', 0.98, 1, 0.035, { y: 0.24, z: -0.06, rx: -0.2 }), rouleau('#f3d797', 0.86, 0.86, 0.04, { y: 0.245, z: -0.06, rx: -0.2 }), dome('#f3d797', 0.94), ...bord(c, 0.585, 0.06, 0.29), ...fleur(clair(c, 0.55), 0.34, 0.36, 0.44, 0.09)], true)
    case 'couronne':
      return pose(couronne(c, appui(coiffure) + 0.02))
    case 'casque':
      return pose([anneau(c, arceau(forme, coiffure)![0], 0.045, {}, Math.PI), ...deux((s) => [boule(c, s * (volume ? 0.72 : 0.61), -0.02, 0, [0.1, 0.2, 0.19]), boule(NUIT, s * (volume ? 0.65 : 0.54), -0.02, 0, [0.08, 0.17, 0.16])])])
    case 'fete':
      return pose([cone(c, 0.27, 0.62, { y: haut + 0.24 }), ...serie(9, (i) => perle(i % 2 ? OR : contraste(c), Math.sin(i * 2.2) * (0.24 - i * 0.02), haut + 0.02 + i * 0.05, Math.cos(i * 2.2) * (0.24 - i * 0.02), 0.042)), perle(OR, 0, haut + 0.58, 0, 0.09)])
  }
  return pose([])
}

export const YEUX = { x: 0.205, y: -0.02 }

export const lunettes = (choix: Choix): Pieces => en('laque', monture(choix))
function monture({ forme, couleur: c }: Choix): Pieces {
  if (forme === 'rien') return []
  const { x, y } = YEUX
  const z = surface(TETE, x, y) + 0.1
  const plus = deux((s) => [capsule(c, 0.018, 0.4, { x: s * 0.455, y: y + 0.03, z: 0.27, rx: Math.PI / 2, rz: s * 0.37 })])
  const pont = capsule(c, 0.02, forme === 'carrees' ? 0.13 : 0.06, { y: y + 0.02, z: z + 0.02, rz: Math.PI / 2 })
  const verre = (s: number, t: number, forme3: 'rond' | 'carre'): Pieces =>
    forme3 === 'rond' ? [anneau(c, t, 0.024, { x: s * x, y, z, ry: s * 0.3 })] : [anneau(c, t * 1.22, 0.026, { x: s * x, y, z, ry: s * 0.3, rz: Math.PI / 4, t: [1, 1, 1] }, Math.PI * 2, 4)]
  const pupille = (s: number): Pieces => [perle('#24170f', s * x, y, z + 0.055, [0.042, 0.055, 0.03]), perle('#ffffff', s * x + 0.018, y + 0.022, z + 0.082, 0.015)]
  switch (forme) {
    case 'carrees':
      return [...plus, pont, ...deux((s) => verre(s, 0.15, 'carre'))]
    case 'soleil':
      return [...plus, pont, ...deux((s) => [boule('#2b2838', s * x, y, z - 0.01, [0.155, 0.135, 0.035], { ry: s * 0.3 }), anneau(c, 0.15, 0.026, { x: s * x, y, z, ry: s * 0.3, t: [1, 0.9, 1] }), perle('#ffffff', s * x - 0.05, y + 0.05, z + 0.03, [0.035, 0.018, 0.01], { rz: 0.6 })])]
    case 'etoiles':
      return [...plus, pont, ...deux((s) => [etoile(c, 0.185, { x: s * x, y, z: z - 0.04, ry: s * 0.24 }), etoile(clair(c, 0.7), 0.11, { x: s * x, y, z, ry: s * 0.24 }), ...pupille(s)])]
    case 'coeurs':
      return [...plus, pont, ...deux((s) => [coeur(c, 0.17, { x: s * x, y, z: z - 0.04, ry: s * 0.24 }), coeur(clair(c, 0.7), 0.105, { x: s * x, y: y + 0.01, z, ry: s * 0.24 }), ...pupille(s)])]
  }
  return [...plus, pont, ...deux((s) => verre(s, 0.15, 'rond'))]
}
