import { boite as pave, bille, cone, tube } from '../../appartement/decor/formes'
import { ACCESSOIRES, type Accessoire } from '../../appartement/famille/accessoires'
import { GESTES, type Geste, type Pose } from '../../appartement/famille/gestes'
import { anneau, boule, capsule, rouleau, serie, type Pieces } from '../../appartement/personnages/formes'
import { FORMES } from '../../appartement/quetes/formes'
import type { ImageId } from '../images'
import '../gestes'

/* Les objets de la rue : le pain, les courses, les outils… Les mêmes formes servent sur les étagères et dans les mains. */

const { sin, cos, abs, max, PI } = Math
const DEBOUT = PI / 2

export const baguette = (l = 0.8, c = '#d9954a'): Pieces => [capsule(c, 0.075, l - 0.15, { rz: DEBOUT, y: 0.07 }), ...serie(4, (i) => boule('#f4d398', -l * 0.3 + i * l * 0.2, 0.135, 0, [0.055, 0.02, 0.022], { ry: 0.7 }))]
export const croissant = (t = 1): Pieces => serie(7, (i) => { const [a, r] = [-1.15 + i * 0.383, 0.05 + 0.055 * cos((i - 3) * 0.42)]; return boule(i % 2 ? '#d9954a' : '#c67f38', sin(a) * 0.17 * t, 0.075 * t, (cos(a) - 0.7) * 0.17 * t, [r * t * 0.95, r * t, r * t * 1.15], { ry: a }) })
export const tarte = (t = 1): Pieces => [tube(0.2 * t, 0.16 * t, 0.08 * t, '#d9954a'), tube(0.175 * t, 0.175 * t, 0.02 * t, '#f7e3a8', 0, 0.075 * t), ...serie(7, (i) => bille('#e8343f', i ? sin(i * 1.047) * 0.115 * t : 0, 0.115 * t, i ? cos(i * 1.047) * 0.115 * t : 0, 0.045 * t))]
export const patisserie = (t = 1): Pieces => [tube(0.13 * t, 0.13 * t, 0.17 * t, '#f8b8cc'), tube(0.135 * t, 0.135 * t, 0.045 * t, '#fff8ec', 0, 0.15 * t), bille('#e8343f', 0, 0.245 * t, 0, 0.055 * t)]
export const brioche = (t = 1): Pieces => [tube(0.15 * t, 0.1 * t, 0.12 * t, '#c67f38'), bille('#e0a04e', 0, 0.15 * t, 0, [0.16 * t, 0.1 * t, 0.16 * t]), bille('#d9954a', 0, 0.26 * t, 0, 0.075 * t)]
export const grosGateau = (t = 1): Pieces => [tube(0.22 * t, 0.22 * t, 0.17 * t, '#6b3f28'), tube(0.225 * t, 0.225 * t, 0.05 * t, '#fff3dc', 0, 0.15 * t), ...serie(6, (i) => bille('#fff8ec', sin(i * 1.047) * 0.16 * t, 0.22 * t, cos(i * 1.047) * 0.16 * t, 0.04 * t)), bille('#e8343f', 0, 0.24 * t, 0, 0.055 * t)]

const pomme = (): Pieces => [bille('#e8343f', 0, 0.12, 0, [0.125, 0.115, 0.125]), tube(0.01, 0.012, 0.07, '#6b4226', 0, 0.21, 0), bille('#4f9d5b', 0.05, 0.25, 0, [0.05, 0.015, 0.03])]
const banane = (): Pieces => [-0.05, 0.05].flatMap((z) => serie(6, (i) => { const a = -0.95 + i * 0.38; return boule(i === 0 || i === 5 ? '#8a6a2a' : '#ffd13d', sin(a) * 0.2, 0.26 - cos(a) * 0.2, z, [0.052, i === 0 || i === 5 ? 0.03 : 0.05, 0.045], { rz: a }) }))
const lait = (): Pieces => [pave(0.17, 0.27, 0.17, '#ffffff', 0, 0, 0, {}, 0.015), pave(0.175, 0.11, 0.175, '#3a8ee6', 0, 0.06, 0, {}, 0.01), pave(0.17, 0.09, 0.05, '#ffffff', 0, 0.26, 0, {}, 0.01)]
const fromage = (): Pieces => [tube(0.17, 0.17, 0.13, '#ffc531', 0, 0, 0, {}, 3), ...[[0.03, 0.05], [-0.06, 0.02], [0.02, -0.06]].map(([x, z]) => bille('#e0a020', x, 0.13, z, [0.03, 0.008, 0.03]))]
const oeufs = (): Pieces => [pave(0.36, 0.09, 0.24, '#b9a48a', 0, 0, 0, {}, 0.03), ...serie(6, (i) => bille(i % 2 ? '#fff3dc' : '#eccaa0', -0.11 + (i % 3) * 0.11, 0.12, i < 3 ? -0.055 : 0.055, [0.048, 0.062, 0.048]))]
const carotte = (): Pieces => [-0.07, 0, 0.07].flatMap((x) => [cone(0.045, 0.27, '#f0803c', x, 0, 0, { rz: PI }), ...[-1, 1].map((s) => capsule('#4f9d5b', 0.011, 0.11, { x: x + s * 0.018, y: 0.33, rz: -s * 0.25 }))])
const poisson = (): Pieces => [bille('#f0803c', 0, 0.1, 0, [0.2, 0.09, 0.05]), cone(0.08, 0.1, '#d9622a', -0.24, 0.05, 0, { rz: -DEBOUT, t: [1, 1, 0.4] }), bille('#ffffff', 0.12, 0.12, 0.04, 0.02), bille('#22232a', 0.125, 0.12, 0.055, 0.01)]
const bonbons = (): Pieces => [tube(0.1, 0.1, 0.22, '#eaf6fb', 0, 0, 0), tube(0.09, 0.1, 0.05, '#8e6cef', 0, 0.24, 0), ...serie(21, (i) => bille(['#3a8ee6', '#ffc531', '#e85d9e', '#f0803c', '#2fb37c'][(i * 3) % 5], sin((i % 7) * 0.898 + (i > 6 && i < 14 ? 0.45 : 0)) * 0.092, 0.045 + Math.floor(i / 7) * 0.07, cos((i % 7) * 0.898 + (i > 6 && i < 14 ? 0.45 : 0)) * 0.092, 0.041))]
/** Ce que l'on trouve dans les rayons du magasin. */
export const PRODUITS: { image: ImageId; forme: () => Pieces }[] = [
  { image: 'pomme', forme: pomme }, { image: 'banane', forme: banane }, { image: 'carotte', forme: carotte }, { image: 'lait', forme: lait },
  { image: 'fromage', forme: fromage }, { image: 'oeufs', forme: oeufs }, { image: 'poisson', forme: poisson }, { image: 'bonbons', forme: bonbons },
]
/** Ce que vend la boulangère. */
export const VITRINE: { image: ImageId; forme: () => Pieces }[] = [
  { image: 'baguette', forme: () => baguette(0.62) }, { image: 'croissant', forme: () => croissant(1.15) }, { image: 'tarte', forme: () => tarte(1.05) }, { image: 'patisserie', forme: () => patisserie(1.15) }, { image: 'gateau', forme: () => grosGateau(0.95) },
]

export const marteau = (): Pieces => [rouleau('#c98d52', 0.026, 0.03, 0.5, { y: 0.25 }), pave(0.3, 0.12, 0.12, '#5d6475', 0.02, 0.47, 0, {}, 0.025), cone(0.05, 0.12, '#8d95a8', -0.19, 0.47, 0, { rz: DEBOUT })]
export const scie = (): Pieces => [pave(0.62, 0.17, 0.015, '#d5dae1', 0, 0.02, 0, { rz: 0.06 }, 0.005), ...serie(14, (i) => cone(0.02, 0.035, '#aab1bd', -0.29 + i * 0.044, -0.015, 0, { rx: PI })), pave(0.16, 0.24, 0.05, '#e8483f', 0.38, 0, 0, {}, 0.03)]
export const ampoule = (t = 1): Pieces => [bille('#ffe27a', 0, 0.27 * t, 0, 0.13 * t), rouleau('#ffe9a8', 0.09 * t, 0.05 * t, 0.1 * t, { y: 0.14 * t }), rouleau('#8d95a8', 0.05 * t, 0.045 * t, 0.1 * t, { y: 0.05 * t })]
export const pot = (c: string): Pieces => [tube(0.13, 0.12, 0.25, '#d5dae1'), tube(0.132, 0.132, 0.1, c, 0, 0.07), tube(0.115, 0.115, 0.02, c, 0, 0.245), anneau('#9aa0aa', 0.12, 0.008, { y: 0.27, z: 0, rx: 0.5 })]
export const colis = (t = 1): Pieces => [pave(0.42 * t, 0.32 * t, 0.36 * t, '#d0a066', 0, 0, 0, {}, 0.015), pave(0.08 * t, 0.325 * t, 0.365 * t, '#e8483f', 0, 0, 0, {}, 0.005), pave(0.425 * t, 0.325 * t, 0.07 * t, '#e8483f', 0, 0, 0, {}, 0.005), ...[-1, 1].map((s) => bille('#ff6a5c', s * 0.07 * t, 0.36 * t, 0, [0.08 * t, 0.045 * t, 0.045 * t], { rz: s * 0.4 }))]
export const trousse = (): Pieces => [pave(0.42, 0.28, 0.18, '#ffffff', 0, 0, 0, {}, 0.05), pave(0.18, 0.06, 0.19, '#2fb35f', 0, 0.11, 0, {}, 0.01), pave(0.06, 0.18, 0.19, '#2fb35f', 0, 0.05, 0, {}, 0.01), anneau('#2fb35f', 0.08, 0.016, { y: 0.28 }, PI)]
export const nichoir = (c = '#e6c08a', toit = '#c98d52'): Pieces => [pave(0.34, 0.36, 0.3, c, 0, 0, 0, {}, 0.02), ...[-1, 1].map((s) => pave(0.32, 0.045, 0.4, toit, s * 0.115, 0.36, 0, { rz: -s * 0.72 }, 0.015)), tube(0.075, 0.075, 0.02, '#3a2417', 0, 0.2, 0.146, { rx: DEBOUT }), rouleau('#8a5a36', 0.014, 0.014, 0.14, { y: 0.1, z: 0.2, rx: DEBOUT })]
export const oiseau = (c = '#3a8ee6'): Pieces => [bille(c, 0, 0.09, 0, [0.085, 0.08, 0.11]), bille('#ffd9b0', 0, 0.075, 0.035, [0.065, 0.06, 0.08]), bille(c, 0, 0.18, 0.055, 0.065), cone(0.02, 0.05, '#f0a03c', 0, 0.15, 0.125, { rx: DEBOUT }), bille(c, 0, 0.1, -0.13, [0.035, 0.015, 0.08], { rx: 0.4 }), ...[-1, 1].flatMap((s) => [bille('#1f5fa8', s * 0.075, 0.1, -0.02, [0.02, 0.05, 0.08]), bille('#22232a', s * 0.03, 0.195, 0.108, 0.011)])]
export const bouquet = (): Pieces => [cone(0.13, 0.32, '#f7ead0', 0, 0, 0, { rx: PI }), ...serie(11, (i) => bille(['#e8483f', '#ffc531', '#e85d9e', '#ffffff', '#8e6cef'][i % 5], sin(i * 2.4) * 0.12 * Math.sqrt(i / 10), 0.4 + cos(i * 1.7) * 0.03, cos(i * 2.4) * 0.12 * Math.sqrt(i / 10), 0.055)), ...serie(6, (i) => bille('#5fae4e', sin(i) * 0.13, 0.32, cos(i) * 0.13, [0.05, 0.025, 0.05]))]
export const lettre = (): Pieces => [pave(0.34, 0.23, 0.02, '#fffdf6', 0, 0, 0, {}, 0.006), ...[-1, 1].map((s) => pave(0.2, 0.012, 0.024, '#d9c9a8', s * 0.08, 0.15, 0, { rz: s * 0.62 }, 0.003)), bille('#e8483f', 0, 0.1, 0.012, [0.03, 0.03, 0.01])]
export const cles = (): Pieces => [anneau('#c9a24a', 0.09, 0.016, { y: 0.28 }), ...[-1, 1].flatMap((s) => [anneau('#e8c766', 0.05, 0.018, { x: s * 0.07, y: 0.17 }), pave(0.026, 0.15, 0.02, '#e8c766', s * 0.07, -0.02, 0, {}, 0.005), pave(0.05, 0.025, 0.02, '#e8c766', s * 0.07 + 0.025, 0, 0, {}, 0.005)])]
export const panierPlein = (): Pieces => [tube(0.24, 0.18, 0.2, '#c98d52', 0, 0, 0, { t: [1.2, 1, 0.9] }), anneau('#8a5a36', 0.23, 0.018, { y: 0.2 }, PI), bille('#e8343f', -0.12, 0.23, 0.02, 0.1), bille('#ffd13d', 0.06, 0.24, 0.05, [0.14, 0.05, 0.05], { rz: 0.3 }), bille('#5fae4e', 0.13, 0.25, -0.05, 0.1), rouleau('#d9954a', 0.04, 0.04, 0.4, { x: -0.02, y: 0.36, z: -0.09, rz: -0.2 })]

/** Le casque argenté des pompiers. */
export const casquePompier = (): Pieces => [
  boule('#d9dee6', 0, 0.25, -0.03, [0.65, 0.49, 0.66]), anneau('#e0352b', 0.645, 0.035, { y: 0.2, z: -0.03, rx: DEBOUT }), boule('#ffc531', 0, 0.72, -0.05, [0.075, 0.07, 0.5]), boule('#f0c04a', 0, 0.42, 0.55, [0.15, 0.16, 0.05], { rx: -0.35 }), boule('#e0352b', 0, 0.42, 0.595, [0.08, 0.09, 0.03], { rx: -0.35 }), boule('#aeb6c2', 0, 0.2, 0.5, [0.44, 0.035, 0.24], { rx: 0.15 }),
]

/** Un objet porté à deux mains, devant le ventre. */
const devant = (forme: () => Pieces, y = -0.32, z = 0.5): Accessoire => ({ ou: 'torse', forme: () => forme().map((q) => q.translate(0, y, z)) })
/** Dans la main droite, bras tendu devant : l'objet se tient debout. */
const enMain = (forme: () => Pieces, dy = 0): Accessoire => ({ ou: 'droite', forme: () => forme().map((q) => q.translate(0, -0.04 + dy, 0).rotateX(DEBOUT).translate(0, -0.1, 0)) })
const PORTES: Partial<Record<ImageId, () => Pieces>> = {
  baguette: () => baguette(0.8), croissant: () => [...croissant(1.2).map((q) => q.translate(-0.14, 0, 0)), ...croissant(1.2).map((q) => q.translate(0.16, 0, 0.04))], tarte: () => tarte(1.25), gateau: () => grosGateau(1.15), marteau: () => marteau().map((q) => q.rotateZ(1.2).translate(0.2, 0.05, 0)), ampoule: () => ampoule(1.2), potPeinture: () => pot('#e8483f'), pansement: trousse, colis: () => colis(1), bouquet, lettre: () => lettre().map((q) => q.scale(1.3, 1.3, 1.3)), cles: () => cles().map((q) => q.scale(1.3, 1.3, 1.3)), courses: panierPlein, nichoir: () => nichoir('#ffc531', '#e8483f'), nounours: () => nounours(0.62),
  lait: () => lait().map((q) => q.scale(1.4, 1.4, 1.4).translate(0, 0.08, 0)), oeufs: () => oeufs().map((q) => q.scale(1.3, 1.3, 1.3).translate(0, 0.16, 0)), pomme: () => pomme().map((q) => q.scale(1.6, 1.6, 1.6).translate(0, 0.06, 0)),
  livre: () => FORMES.livre().map((q) => q.scale(1.25, 1.25, 1.25).translate(0, 0.27, 0)),
}
export const formePortee = (id: ImageId): (() => Pieces) => PORTES[id] ?? (() => colis(1))
/** Un nounours assis. `propre` : sans ses taches. */
export function nounours(t = 1): Pieces {
  const [a, b] = ['#c08a56', '#ecd2a8']
  return [
    bille(a, 0, 0.26, 0, [0.21, 0.24, 0.18]), bille(b, 0, 0.24, 0.09, [0.14, 0.16, 0.11]), bille(a, 0, 0.62, 0.02, [0.21, 0.19, 0.18]), bille(b, 0, 0.56, 0.16, [0.1, 0.075, 0.07]), bille('#3a2417', 0, 0.6, 0.225, [0.032, 0.024, 0.02]),
    ...[-1, 1].flatMap((s) => [bille(a, s * 0.17, 0.78, 0, 0.075), bille(b, s * 0.17, 0.78, 0.045, [0.045, 0.045, 0.04]), bille('#22160f', s * 0.08, 0.66, 0.185, 0.022), capsule(a, 0.065, 0.17, { x: s * 0.25, y: 0.33, z: 0.05, rz: s * 0.6 }), capsule(a, 0.08, 0.14, { x: s * 0.15, y: 0.09, z: 0.17, rx: DEBOUT, rz: -s * 0.25 }), bille(b, s * 0.17, 0.09, 0.32, [0.055, 0.06, 0.02])]),
  ].map((q) => q.scale(t, t, t))
}

const objets: Record<string, Accessoire> = {
  casquePompier: { ou: 'tete', forme: casquePompier },
  ...Object.fromEntries((Object.keys(PORTES) as ImageId[]).map((id) => ['porte-' + id, devant(PORTES[id]!)])),
  marteauMain: enMain(marteau), scieMain: { ou: 'droite', forme: () => scie().map((q) => q.translate(-0.38, -0.1, 0).rotateY(DEBOUT).translate(0, -0.05, 0)) },
  rouleauMain: enMain(() => [rouleau('#8a5a36', 0.02, 0.02, 0.3, { y: 0.1 }), rouleau('#ffffff', 0.06, 0.06, 0.28, { y: 0.3, rz: DEBOUT })]),
  lanceMain: { ou: 'torse', forme: () => [rouleau('#c9a24a', 0.035, 0.06, 0.34, { x: 0.02, y: -0.02, z: 0.62, rx: DEBOUT }), rouleau('#e8c766', 0.05, 0.05, 0.06, { x: 0.02, y: -0.02, z: 0.8, rx: DEBOUT }), ...serie(9, (i) => boule('#d8c09a', 0.02 + sin(i * 0.35) * 0.1, -0.03 - i * i * 0.012, 0.44 - i * 0.03, [0.055, 0.07, 0.065]))] },
  laitMain: enMain(lait),
  baguetteMain: { ou: 'droite', forme: () => baguette(0.55).map((q) => q.rotateZ(DEBOUT).translate(0.06, 0.02, 0).rotateX(DEBOUT).translate(0, -0.12, 0)) },
}
Object.assign(ACCESSOIRES, objets)

const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
const gestes: Record<string, Geste> = {
  porterObjet: (t, p) => mettre(p, { dx: -0.92, dz: -0.18, gx: -0.92, gz: -0.18, tx: -0.2, ty: sin(t * 0.8) * 0.15 }),
  petrir: (t, p) => mettre(p, { dx: -1 + sin(t * 7) * 0.16, dz: -0.18, gx: -1 - sin(t * 7) * 0.16, gz: -0.18, bx: 0.14 + sin(t * 7) * 0.05, tx: -0.02, ty: 0 }),
  taperMarteau: (t, p) => { const k = max(0, sin(t * 12)); mettre(p, { dx: -0.9 - k * 0.7, dz: 0.05, gx: -0.9, gz: -0.1, tx: -0.05, ty: 0 }) },
  scier: (t, p) => mettre(p, { dx: -0.95 + sin(t * 9) * 0.3, dz: 0, gx: -0.9, gz: 0, bx: 0.12, tx: -0.05, ty: 0 }),
  arroserFeu: (t, p) => mettre(p, { dx: -1.15, dz: -0.35, gx: -1.05, gz: -0.4, bx: -0.05, by: sin(t * 2) * 0.03, tx: -0.2, ty: 0, jd: -0.15, jg: 0.15 }),
  conduire: (t, p) => mettre(p, { jd: -1.42, jg: -1.42, jz: 0.1, dx: -1.1 + sin(t * 3) * 0.06, dz: -0.15, gx: -1.1 - sin(t * 3) * 0.06, gz: -0.15, tx: -0.2, ty: 0 }),
  perche: (t, p) => mettre(p, { dx: -1.75, dz: -0.2, gx: -1.55, gz: -0.2, jd: -0.9, jg: -0.7, jz: -0.02, tx: -0.25, ty: sin(t * 3) * 0.1 }),
  souffler: (t, p) => mettre(p, { dx: -0.5, dz: 0.2, gx: -0.5, gz: 0.2, bx: 0.1 + abs(sin(t * 4)) * 0.08, tx: 0, ty: 0 }),
}
Object.assign(GESTES, gestes)

/** Un autre monde ajoute un objet à porter. */
export function ajouterPorte(id: ImageId, forme: () => Pieces) {
  PORTES[id] = forme
  ACCESSOIRES['porte-' + id] = devant(forme)
}
