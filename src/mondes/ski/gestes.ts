import { ACCESSOIRES, type Accessoire } from '../../appartement/famille/accessoires'
import { GESTES, type Geste, type Pose } from '../../appartement/famille/gestes'
import type { Pantin } from '../../appartement/famille/pantin'
import { boite, cone } from '../../appartement/decor/formes'
import { anneau, boule, capsule, perle, rouleau, serie, type Pieces } from '../../appartement/personnages/formes'
import { chapeau } from '../../appartement/personnages/chapeaux'
import { contraste } from '../../personnage/dessin'
import { souderMatieres } from '../../rendu/matieres'
import { Mesh, MeshStandardMaterial } from 'three'
import '../gestes'

/* Les gestes de la neige, et de quoi avoir chaud : moufles, écharpes et bonnets. */

const { sin, cos, abs, max, PI } = Math
const DEBOUT = PI / 2
const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
const ASSIS: Partial<Pose> = { jd: -1.42, jg: -1.42, jz: 0.1 }

const gestes: Record<string, Geste> = {
  skier: (t, p) => mettre(p, { y: -0.03, jd: -0.32, jg: -0.32, jz: 0.02, bx: 0.36 + sin(t * 5) * 0.03, dx: -0.75, dz: 0.42, gx: -0.75, gz: 0.42, tx: -0.35, ty: 0 }),
  skierSaut: (_, p) => mettre(p, { jd: -0.75, jg: -0.75, jz: 0.04, bx: 0.3, dx: -0.3, dz: 1.75, gx: -0.3, gz: 1.75, tx: -0.3, ty: 0 }),
  surfer: (t, p) => mettre(p, { y: -0.04, jd: -0.1, jg: -0.1, jz: 0.32, bx: 0.16, bz: sin(t * 3) * 0.06, dx: -0.1, dz: 1.35 + sin(t * 3) * 0.1, gx: -0.1, gz: 1.35 - sin(t * 3) * 0.1, tx: -0.1, ty: -0.95 }),
  luger: (t, p) => mettre(p, { ...ASSIS, jz: 0.14, bx: -0.14, dx: -0.75, dz: 0.3, gx: -0.75, gz: 0.3, tx: -0.12 + sin(t * 7) * 0.04, ty: 0 }),
  lugerBras: (t, p) => mettre(p, { ...ASSIS, jz: 0.14, bx: -0.18, dx: -0.2, dz: 2.2 + sin(t * 10) * 0.15, gx: -0.2, gz: 2.2 - sin(t * 10) * 0.15, tx: -0.25, ty: 0 }),
  lugerDerriere: (t, p) => mettre(p, { ...ASSIS, jz: 0.42, bx: 0.05, dx: -0.95, dz: 0.12, gx: -0.95, gz: 0.12, tx: -0.1 + sin(t * 6) * 0.03, ty: 0.25 }),
  tirerLuge: (t, p) => mettre(p, { bx: 0.3, dx: 0.55 + sin(t * 5) * 0.06, dz: 0.1, gx: 0.55 + sin(t * 5) * 0.06, gz: 0.1, tx: -0.2, ty: 0 }),
  telesiege: (t, p) => mettre(p, { ...ASSIS, jd: -1.3 + sin(t * 2.6) * 0.14, jg: -1.3 - sin(t * 2.6) * 0.14, dx: -0.85, dz: 0.15, gx: -0.85, gz: 0.15, tx: -0.05, ty: sin(t * 0.9) * 0.5 }),
  roulerBoule: (t, p) => mettre(p, { bx: 0.5, dx: -1.2 + sin(t * 9) * 0.12, dz: -0.05, gx: -1.2 - sin(t * 9) * 0.12, gz: -0.05, tx: -0.35, ty: 0 }),
  viserBoule: (t, p) => mettre(p, { dx: -2.55 + sin(t * 3) * 0.06, dz: 0.45, gx: -1.1, gz: 0.1, by: -0.25, tx: -0.2, ty: 0.15 }),
  lancerBoule: (t, p) => { const k = Math.min(1, t / 0.16); mettre(p, { dx: -2.7 + k * 1.75, dz: 0.4 - k * 0.3, gx: -0.6, gz: 0.3, by: -0.25 + k * 0.5, bx: k * 0.25, tx: -0.2, ty: 0 }) },
  /** Il en a reçu une : il secoue la tête et il rit. */
  recevoirBoule: (t, p) => { const k = max(0, 1 - t / 1.2); mettre(p, { dx: -0.5, dz: 1.1 * k + 0.3, gx: -0.5, gz: 1.1 * k + 0.3, bx: -0.2 * k, tz: sin(t * 16) * 0.22 * k, ty: 0, y: abs(sin(t * 10)) * 0.04 }) },
  patiner: (t, p) => mettre(p, { bx: 0.28, jd: sin(t * 4.4) * 0.5, jg: -sin(t * 4.4) * 0.5, jz: 0.1 + abs(sin(t * 4.4)) * 0.08, dx: -sin(t * 4.4) * 0.6, dz: 0.55, gx: sin(t * 4.4) * 0.6, gz: 0.55, bz: sin(t * 4.4) * 0.08, tx: -0.3, ty: 0 }),
  glisserPied: (t, p) => mettre(p, { bx: 0.1, jd: 0.06, jg: -0.06, jz: 0.06, dx: -0.15, dz: 1.15 + sin(t * 2) * 0.12, gx: -0.15, gz: 1.15 - sin(t * 2) * 0.12, tx: -0.2, ty: sin(t) * 0.2 }),
  pirouette: (_, p) => mettre(p, { dx: -0.2, dz: 2.75, gx: -0.2, gz: 2.75, jg: 0.35, jd: 0, tx: -0.3, ty: 0 }),
  boireChaud: (t, p) => { const k = max(0, sin(t * 1.5)); mettre(p, { dx: -1.35 - k * 0.32, dz: -0.3, gx: -1.35 - k * 0.32, gz: -0.3, tx: 0.02 - k * 0.12, ty: 0 }) },
  ange: (_, p) => mettre(p, { y: 0, dx: 0, dz: 1.2, gx: 0, gz: 1.2, jz: 0.16, jd: 0, jg: 0, tx: -0.1, ty: 0 }),
  angeBalaie: (t, p) => mettre(p, { y: 0, dx: 0, dz: 1.35 + sin(t * 8) * 0.75, gx: 0, gz: 1.35 + sin(t * 8) * 0.75, jz: 0.3 + sin(t * 8) * 0.24, jd: 0, jg: 0, tx: -0.1, ty: 0 }),
}
Object.assign(GESTES, gestes)

const moufle = (c: string): Pieces => [boule(c, 0, 0.0, 0.01, [0.122, 0.135, 0.122]), boule(c, 0, 0.03, 0.105, [0.055, 0.075, 0.055], { rx: 0.35 }), rouleau('#fff8ec', 0.125, 0.125, 0.06, { y: 0.115 })]
const echarpe = (c: string): Pieces => [anneau(c, 0.215, 0.085, { y: 0.345, z: 0.02, rx: DEBOUT - 0.12 }), boite(0.13, 0.36, 0.05, c, 0.13, -0.05, 0.345, { rx: -0.14, rz: 0.08 }, 0.02), ...[0.02, 0.12].map((y) => boite(0.137, 0.045, 0.056, contraste(c), 0.133, y - 0.02, 0.345 - y * 0.12, { rx: -0.14, rz: 0.08 }, 0.015))]
const baton = (s: number): Accessoire => ({ ou: s > 0 ? 'gauche' : 'droite', forme: () => [rouleau('#33405c', 0.016, 0.013, 0.95, { y: -0.4, z: -0.12, rx: 0.32 }), rouleau('#e8483f', 0.03, 0.03, 0.16, { y: 0, z: 0.012, rx: 0.32 }), anneau('#33405c', 0.05, 0.012, { y: -0.76, z: -0.24, rx: DEBOUT + 0.32 })] })
export const COULEURS = ['#e8483f', '#3a8ee6', '#1fb3a6', '#ffc531', '#e85d9e', '#8e6cef']
const objets: Record<string, Accessoire> = {
  ...Object.fromEntries(COULEURS.flatMap((c, i) => [['moufleD' + i, { ou: 'droite', forme: () => moufle(c) }], ['moufleG' + i, { ou: 'gauche', forme: () => moufle(c) }], ['echarpe' + i, { ou: 'torse', forme: () => echarpe(c) }]] as [string, Accessoire][])),
  batonD: baton(-1), batonG: baton(1),
  bouleMain: { ou: 'droite', forme: () => [boule('#f4f8fd', 0, -0.17, 0.03, 0.12)] },
  masqueSki: { ou: 'tete', forme: () => [boule('#23262b', 0, 0.03, 0.395, [0.4, 0.17, 0.17]), boule('#ffb52e', 0, 0.03, 0.43, [0.35, 0.125, 0.155]), perle('#fff3c4', -0.13, 0.08, 0.565, [0.09, 0.022, 0.02], { rz: 0.25 }), anneau('#e8483f', 0.565, 0.04, { y: 0.04, rx: DEBOUT, t: [1, 0.94, 1] })] },
  moustacheChocolat: { ou: 'tete', forme: () => [-1, 1].map((s) => boule('#fff4e4', s * 0.075, -0.205, 0.488, [0.095, 0.04, 0.045], { rz: s * -0.25 })) },
  chocolatMains: { ou: 'torse', forme: () => [...tasseChaude(1.15).map((g) => g.translate(0, 0.02, 0.6))] },
}
Object.assign(ACCESSOIRES, objets)

/** Une tasse de chocolat chaud, avec sa montagne de crème. */
export function tasseChaude(t = 1, dessus: readonly string[] = ['chantilly'], plein = 1): Pieces {
  const c = '#f07a62'
  return [
    rouleau(c, 0.13 * t, 0.105 * t, 0.24 * t, { y: 0.12 * t }), anneau(c, 0.075 * t, 0.022 * t, { x: 0.155 * t, y: 0.12 * t }), rouleau('#5a3320', 0.118 * t, 0.112 * t, 0.02 * t, { y: (0.06 + 0.175 * plein) * t }), rouleau('#fff8ec', 0.1215 * t, 0.119 * t, 0.03 * t, { y: 0.1 * t }),
    ...dessus.flatMap((d) => dessusDe(d, t)),
  ]
}
/** Ce que l'on pose sur le chocolat. */
export function dessusDe(d: string, t = 1): Pieces {
  if (d === 'chantilly') return [...serie(3, (i) => boule('#fffaf2', 0, (0.255 + i * 0.05) * t, 0, [(0.115 - i * 0.032) * t, 0.04 * t, (0.115 - i * 0.032) * t])), cone(0.03 * t, 0.06 * t, '#fffaf2', 0, 0.37 * t, 0)]
  if (d === 'guimauves') return serie(5, (i) => rouleau(i % 2 ? '#ffc4d8' : '#ffffff', 0.03 * t, 0.03 * t, 0.045 * t, { x: sin(i * 1.26) * 0.07 * t, y: 0.29 * t + (i % 2) * 0.012 * t, z: cos(i * 1.26) * 0.07 * t, rx: i, rz: i * 0.7 }))
  if (d === 'pepites') return serie(14, (i) => perle(['#5a3320', '#e8483f', '#ffc531', '#3a8ee6'][i % 4], sin(i * 2.4) * 0.09 * t * Math.sqrt((i + 1) / 14), 0.31 * t - (i / 14) * 0.03 * t, cos(i * 2.4) * 0.09 * t * Math.sqrt((i + 1) / 14), 0.014 * t))
  return [capsule('#c67f38', 0.022 * t, 0.2 * t, { x: -0.06 * t, y: 0.35 * t, z: 0.02 * t, rz: 0.35 }), capsule('#e8483f', 0.006 * t, 0.2 * t, { x: -0.06 * t, y: 0.35 * t, z: 0.043 * t, rz: 0.35 })]
}

const matiere = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
/**
 * Moufles, et pour les grands une écharpe et un bonnet, gardés quoi qu'il fasse. `couleur` : une de `COULEURS`.
 * `tete` : 'bonnet', ou rien si la coiffure n'en veut pas.
 */
export function couvrirDeLaine(p: Pantin, couleur: number, grand: boolean, bonnet = grand) {
  const laine = ['moufleD' + couleur, 'moufleG' + couleur, ...(grand ? ['echarpe' + couleur] : [])]
  const faire = p.faire.bind(p)
  let [nom, tenus] = ['', '']
  p.faire = (n = '', objets = []) => {
    if (n === nom && objets.join() === tenus) return
    nom = n
    tenus = objets.join()
    faire(n, [...laine, ...objets])
  }
  faire('', laine)
  if (!bonnet) return
  const b = new Mesh(souderMatieres(chapeau({ forme: 'bonnet', couleur: COULEURS[couleur] }, 'courts').pieces), matiere())
  b.scale.setScalar(p.casquer(b) * 1.04)
}
