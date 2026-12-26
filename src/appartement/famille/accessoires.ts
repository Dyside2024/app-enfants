import { capsule, anneau, boule, cone, deux, perle, rouleau, serie, type Pieces } from '../personnages/formes'
import { boite } from '../decor/formes'
import { guitare } from '../decor/meubles'

/*
 * Les objets que les personnages tiennent. Dans une main, le bras est tendu devant : le haut de l'objet est vers les
 * z positifs, et ce qui pend va vers les z négatifs. Sur le torse et la tête, le haut est vers les y positifs.
 */

export interface Accessoire {
  ou: 'droite' | 'gauche' | 'torse' | 'tete' | 'corps'
  forme: () => Pieces
}
const droite = (forme: () => Pieces): Accessoire => ({ ou: 'droite', forme })
const torse = (forme: () => Pieces): Accessoire => ({ ou: 'torse', forme })
const DEBOUT = Math.PI / 2 // un cylindre dressé vers les z
const OR = '#e8c766'
const BOIS = '#c98d52'

const haltere = (): Pieces => [rouleau('#c3c8d0', 0.025, 0.025, 0.3, { y: -0.04, rz: DEBOUT }), ...deux((s) => [rouleau('#e85d9e', 0.095, 0.095, 0.09, { x: s * 0.15, y: -0.04, rz: DEBOUT })])]
const couette = (c: string): Accessoire => ({ ou: 'corps', forme: () => [boule(c, 0, 0.6, 0.08, [0.64, 1.04, 0.44]), boule('#ffffff', 0, 1.36, 0.1, [0.56, 0.16, 0.34])] })

export const ACCESSOIRES: Record<string, Accessoire> = {
  cuillere: droite(() => [rouleau(BOIS, 0.022, 0.022, 0.5, { z: -0.18, rx: DEBOUT }), boule(BOIS, 0, 0, -0.44, [0.06, 0.03, 0.08])]),
  tasse: droite(() => [rouleau('#f07a62', 0.1, 0.085, 0.19, { y: -0.08, z: 0.06, rx: DEBOUT }), rouleau('#5a3320', 0.08, 0.08, 0.02, { y: -0.08, z: 0.15, rx: DEBOUT }), anneau('#f07a62', 0.06, 0.018, { x: -0.11, y: -0.08, z: 0.06, rx: DEBOUT })]),
  guitare: torse(() => guitare('#1d1b22').map((g) => g.rotateZ(-Math.PI / 2 + 0.22).translate(-0.08, -0.12, 0.34))),
  livre: torse(() => deux((s) => [boite(0.27, 0.36, 0.03, '#8e6cef', s * 0.135, -0.16, 0.56, { ry: -s * 0.3, rx: -0.6 }, 0.01), boite(0.24, 0.32, 0.035, '#fffaf0', s * 0.135, -0.135, 0.545, { ry: -s * 0.3, rx: -0.6 }, 0.01)])),
  assiettes: torse(() => serie(4, (i) => rouleau(i % 2 ? '#ffffff' : '#9fd0e6', 0.24, 0.17, 0.035, { y: -0.12 + i * 0.04, z: 0.62 }))),
  arrosoir: droite(() => [rouleau('#4bb7d8', 0.13, 0.14, 0.24, { y: -0.06, z: -0.16, rx: DEBOUT }), anneau('#3a9dbd', 0.1, 0.02, { y: -0.06, z: -0.02, ry: DEBOUT }), rouleau('#3a9dbd', 0.02, 0.035, 0.32, { y: -0.26, z: -0.1, rx: 0.5 }), ...serie(5, (i) => perle('#bfe9f7', (i % 2 ? 0.03 : -0.03), -0.42, -0.1 - i * 0.09, 0.022))]),
  eponge: droite(() => [boite(0.17, 0.12, 0.09, '#f2c14e', 0, -0.12, -0.05, {}, 0.025), ...serie(6, (i) => perle('#ffffff', Math.sin(i * 2) * 0.11, -0.12 + Math.cos(i * 2) * 0.1, -0.08, 0.04))]),
  rouge: droite(() => [rouleau(OR, 0.028, 0.028, 0.1, { y: -0.08, z: 0.05, rx: DEBOUT }), rouleau('#d8304a', 0.022, 0.022, 0.07, { y: -0.08, z: 0.13, rx: DEBOUT })]),
  miroir: { ou: 'gauche', forme: () => [rouleau('#e8a0b4', 0.13, 0.13, 0.025, { y: -0.08, z: 0.22 }), rouleau('#dff1f8', 0.11, 0.11, 0.03, { y: -0.075, z: 0.22 }), rouleau('#e8a0b4', 0.02, 0.02, 0.18, { y: -0.08, z: 0.02, rx: DEBOUT })] },
  telephone: droite(() => [boite(0.11, 0.03, 0.24, '#2b2c35', 0, -0.13, 0.06, {}, 0.015)]),
  robe: torse(() => [capsule(BOIS, 0.018, 0.4, { y: 0.12, z: 0.62, rz: DEBOUT }), rouleau('#b88be0', 0.14, 0.34, 0.62, { y: -0.24, z: 0.62, t: [1, 1, 0.35] }), ...serie(5, (i) => perle('#f6e27a', Math.sin(i * 2.2) * 0.16, -0.1 - i * 0.09, 0.73, 0.03))]),
  saladier: torse(() => [rouleau('#7fd0c0', 0.25, 0.14, 0.2, { y: -0.18, z: 0.58 }), rouleau('#f7dfa0', 0.22, 0.22, 0.02, { y: -0.085, z: 0.58 })]),
  fouet: droite(() => [rouleau('#c3c8d0', 0.018, 0.018, 0.26, { z: -0.08, rx: DEBOUT }), boule('#dfe3ea', 0, 0, -0.25, [0.05, 0.05, 0.1])]),
  casque: { ou: 'tete', forme: () => [anneau('#e85d9e', 0.63, 0.04, { y: 0.02 }, Math.PI), ...deux((s) => [boule('#e85d9e', s * 0.6, -0.04, 0, [0.1, 0.16, 0.15]), boule('#2b2c35', s * 0.67, -0.04, 0, [0.05, 0.1, 0.1])])] },
  haltereD: droite(haltere),
  haltereG: { ou: 'gauche', forme: haltere },
  brosse: droite(() => [boite(0.09, 0.05, 0.2, '#8e6cef', 0, -0.12, -0.12, {}, 0.02), rouleau('#8e6cef', 0.024, 0.024, 0.16, { y: -0.09, z: 0.04, rx: DEBOUT }), ...serie(8, (i) => perle('#fff3dc', (i % 2 ? 0.025 : -0.025), -0.16, -0.05 - Math.floor(i / 2) * 0.04, 0.014))]),
  crayon: droite(() => [rouleau('#3a8ee6', 0.02, 0.02, 0.2, { y: -0.05, z: -0.02, rx: DEBOUT + 0.5 }), cone('#f3d3a5', 0.02, 0.05, { y: -0.105, z: -0.125, rx: -DEBOUT + 0.5 })]),
  voiture: droite(() => [boite(0.17, 0.12, 0.3, '#e8483f', 0, -0.2, -0.1, { rx: -0.6 }, 0.04), ...deux((s) => serie(2, (i) => rouleau('#23232b', 0.05, 0.05, 0.04, { x: s * 0.09, y: -0.25 - i * 0.1, z: -0.06 - i * 0.13, rz: DEBOUT })))]),
  plumeau: droite(() => [rouleau(BOIS, 0.018, 0.018, 0.7, { y: -0.3, z: 0.05, rx: -0.2 }), capsule('#fff3dc', 0.007, 0.5, { y: -0.68, z: -0.15, rx: 1.1 }), ...serie(7, (i) => boule(i % 2 ? '#e85d9e' : '#4bb7d8', Math.sin(i * 0.9) * 0.05, -0.76 + Math.cos(i * 0.9) * 0.05, -0.4, [0.03, 0.09, 0.03], { rz: i * 0.9 }))]),
  croquettes: droite(() => [boite(0.22, 0.12, 0.3, '#f0803c', 0, -0.14, 0, {}, 0.03), boule('#fff3dc', 0, -0.21, 0.02, [0.07, 0.02, 0.07]), ...serie(6, (i) => perle('#8a5a36', Math.sin(i * 2) * 0.05, -0.12, -0.2 - i * 0.07, 0.026))]),
  balle: droite(() => [boule('#e8483f', 0, -0.14, 0.02, 0.13), anneau('#ffffff', 0.13, 0.018, { y: -0.14, z: 0.02 })]),
  fourchette: droite(() => [rouleau('#c3c8d0', 0.013, 0.013, 0.24, { y: -0.06, z: 0.04, rx: DEBOUT + 0.4 }), boule('#ef8d6b', 0, -0.1, 0.17, 0.035)]),
  langue: { ou: 'tete', forme: () => [boule('#f0708a', 0, -0.36, 0.44, [0.07, 0.11, 0.035], { rx: 0.3 })] },
  couetteRouge: couette('#c96f55'),
  couetteRose: couette('#ef8fb4'),
  couetteBleue: couette('#4aa0b5'),
}
