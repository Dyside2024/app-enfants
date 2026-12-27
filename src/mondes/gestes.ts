import { ACCESSOIRES, type Accessoire } from '../appartement/famille/accessoires'
import { GESTES, type Geste, type Pose } from '../appartement/famille/gestes'
import { boite } from '../appartement/decor/formes'
import { anneau, boule, capsule, cone, perle, rouleau, serie, type Pieces } from '../appartement/personnages/formes'

/* Les gestes et les objets des mondes, ajoutés à ceux de la famille (mêmes règles : voir famille/gestes.ts et accessoires.ts). */

const { sin, cos, abs, max, PI } = Math
const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
const ASSIS: Partial<Pose> = { jd: -1.42, jg: -1.42, jz: 0.1 }

const nouveaux: Record<string, Geste> = {
  assis: (t, p) => mettre(p, { ...ASSIS, dx: -0.55, dz: 0.05, gx: -0.55, gz: 0.05, ty: sin(t * 0.5) * 0.4 }),
  assisClasse: (t, p) => mettre(p, { ...ASSIS, dx: -1.15 + max(0, sin(t * 0.6 + 2)) * 0.1, dz: -0.15, gx: -1.15, gz: -0.15, tx: -0.2 + sin(t * 0.8) * 0.12, ty: sin(t * 0.45) * 0.3 }),
  leverDoigt: (t, p) => mettre(p, { ...ASSIS, dx: -2.95 + sin(t * 7) * 0.08, dz: 0.05, gx: -1.1, gz: -0.1, tx: -0.4 }),
  montrerTableau: (t, p) => mettre(p, { dx: -1.2, dz: 1.1 + sin(t * 1.4) * 0.25, gx: -0.5 + sin(t * 1.9) * 0.2, gz: 0.25, ty: -0.3 + sin(t * 0.9) * 0.35, tx: -0.2 }),
  tournerCorde: (t, p) => mettre(p, { dx: -1.62 + cos(t * 3.4) * 0.2, dz: 0.1 + sin(t * 3.4) * 0.2, gx: -0.2, gz: 0.35, by: sin(t * 3.4) * 0.05, ty: 0 }),
  sauter: (_, p) => mettre(p, { dz: 1.1, gz: 1.1, dx: -0.5, gx: -0.5, jd: -0.35, jg: -0.35, tx: -0.3, ty: 0 }),
  sauterHaut: (t, p) => mettre(p, { dz: 2.3 + sin(t * 9) * 0.2, gz: 2.3 - sin(t * 9) * 0.2, dx: -0.2, gx: -0.2, jz: 0.45, tx: -0.35, ty: 0 }),
  clochePied: (_, p) => mettre(p, { dz: 1.35, gz: 1.35, dx: -0.1, gx: -0.1, jg: 0.9, tx: -0.15, ty: 0 }),
  sonner: (t, p) => mettre(p, { dx: -2.7 + sin(t * 9) * 0.35, dz: 0, gx: -0.2, tx: -0.45, ty: 0, y: abs(sin(t * 9)) * 0.03 }),
  craie: (t, p) => mettre(p, { dx: -1.7 + sin(t * 3) * 0.12, dz: -0.05 + cos(t * 3) * 0.12, gx: -0.2, tx: -0.3, ty: 0 }),
  mailloche: (_, p) => mettre(p, { dx: -1.15, dz: -0.1, gx: -0.9, gz: 0.1, bx: 0.1, tx: 0, ty: 0 }),
  accroupi: (t, p) => mettre(p, { y: -0.24, bx: 0.45, jd: -1.2, jg: -0.95, jz: 0.15, dx: -1.2, dz: -0.05, gx: -0.7, gz: 0.1, tx: -0.2 + sin(t) * 0.04, ty: 0 }),
  // Le ballon est tenu à deux mains devant la poitrine : la tête reste libre.
  viser: (t, p) => mettre(p, { dx: -1.5, dz: -0.1, gx: -1.5, gz: -0.1, tx: -0.38, ty: 0, y: abs(sin(t * 2.4)) * 0.02 }),
  tirer: (_, p) => mettre(p, { dx: -2.3, dz: 0.35, gx: -2.3, gz: 0.35, tx: -0.4, ty: 0, y: 0.05 }),
  courir: (t, p) => mettre(p, { dx: sin(t * 11) * 1, gx: -sin(t * 11) * 1, dz: 0.4, gz: 0.4, bx: 0.16, tx: -0.35, ty: 0 }),
  grimper: (t, p) => mettre(p, { dx: -2.2 + sin(t * 8) * 0.5, dz: 0.05, gx: -2.2 - sin(t * 8) * 0.5, gz: 0.05, jd: -0.5 + sin(t * 8) * 0.5, jg: -0.5 - sin(t * 8) * 0.5, tx: -0.45, ty: 0 }),
  glisse: (t, p) => mettre(p, { ...ASSIS, dz: 2.2 + sin(t * 10) * 0.15, gz: 2.2 - sin(t * 10) * 0.15, bx: -0.22, tx: -0.3, ty: 0 }),
  balance: (_, p) => mettre(p, { ...ASSIS, dx: -1.9, dz: 0.28, gx: -1.9, gz: 0.28, ty: 0 }),
  aCheval: (t, p) => mettre(p, { jd: -0.95, jg: -0.95, jz: 0.62, dx: -1, dz: -0.15, gx: -1, gz: -0.15, y: sin(t * 5) * 0.012, tx: -0.22, ty: 0 }),
  aChevalAttrape: (_, p) => mettre(p, { jd: -0.95, jg: -0.95, jz: 0.62, dx: -0.4, dz: 1.75, gx: -1, gz: -0.15, tx: -0.25, ty: -0.45 }),
  pousser: (t, p) => mettre(p, { dx: -1.4 + sin(t * 3) * 0.15, dz: 0, gx: -1.4 + sin(t * 3) * 0.15, gz: 0, bx: 0.3, tx: -0.2, ty: 0 }),
  lancerGraines: (t, p) => {
    const k = max(0, sin(t * 7))
    mettre(p, { dx: -0.7 - k * 0.9, dz: 0.1 + k * 0.2, gx: -0.8, gz: -0.1, tx: -0.05, ty: 0 })
  },
  applaudir: (t, p) => mettre(p, { ...ASSIS, dx: -1.35, dz: -0.1 + abs(sin(t * 9)) * 0.3, gx: -1.35, gz: -0.1 + abs(sin(t * 9)) * 0.3, tx: -0.3, ty: 0 }),
  lecher: (t, p) => mettre(p, { dx: -1.52 + sin(t * 3) * 0.06, dz: -0.3, gx: -0.4, gz: 0.2, tx: -0.1 + sin(t * 3) * 0.08, ty: 0 }),
  brosserPoney: (t, p) => mettre(p, { dx: -1.55 + sin(t * 4) * 0.35, dz: 0.05, gx: -1.2, gz: 0.1, tx: -0.2, ty: 0, by: sin(t * 4) * 0.08 }),
  donner: (t, p) => mettre(p, { dx: -1.45 + sin(t * 2) * 0.05, dz: 0, gx: -0.3, tx: -0.25, ty: 0, bx: 0.08 }),
  pelleter: (t, p) => mettre(p, { dx: -1 + sin(t * 5) * 0.3, dz: -0.1, gx: -1.3 + sin(t * 5) * 0.3, gz: -0.2, bx: 0.35 + sin(t * 5) * 0.15, tx: -0.1, ty: 0 }),
  chanter: (t, p) => mettre(p, { dx: -1.75, dz: -0.25, gx: -0.9 + sin(t * 1.6) * 0.5, gz: 0.9 + sin(t * 1.1) * 0.4, tx: -0.38, tz: sin(t * 1.8) * 0.16, ty: sin(t * 0.7) * 0.25, bz: sin(t * 1.8) * 0.07 }),
  guitareDebout: (t, p) => mettre(p, { gx: -1.25 + sin(t * 0.8) * 0.05, gz: 0.35 + sin(t * 0.8) * 0.1, dx: -0.72 + sin(t * 7) * 0.16, dz: -0.28, tx: -0.08 + sin(t * 3.5) * 0.07, tz: 0.1, bz: sin(t * 1.75) * 0.05, y: abs(sin(t * 3.5)) * 0.025 }),
  /** Un grand entoure l'enfant sans baisser la tête dans la sienne. */
  calinDebout: (t, p) => mettre(p, { dx: -0.95, dz: -0.12, gx: -0.95, gz: -0.12, bx: 0.1, bz: sin(t * 2) * 0.06, ty: 0.2, tx: 0.1 }),
  commander: (t, p) => mettre(p, { dx: -1.3 + sin(t * 2.6) * 0.08, dz: -0.12, gx: -1.3 - sin(t * 2.6) * 0.08, gz: -0.12, tx: -0.15, ty: 0 }),
  photo: (t, p) => mettre(p, { dx: -1.85, dz: -0.25, gx: -1.85, gz: -0.25, tx: -0.1, ty: 0, bx: sin(t) * 0.04 }),
  brasCroises: (t, p) => mettre(p, { dx: -1.05, dz: -0.45, gx: -1.05, gz: -0.45, ty: sin(t * 0.5) * 0.4 }),
  // ---------- La plage ----------
  /** Debout dans sa bouée, l'eau à la taille : les bras rament devant, les jambes battent. */
  nager: (t, p) => mettre(p, { dx: -1.15 + sin(t * 5) * 0.4, dz: 0.75, gx: -1.15 - sin(t * 5) * 0.4, gz: 0.75, jd: sin(t * 9) * 0.5, jg: -sin(t * 9) * 0.5, bx: 0.1, bz: sin(t * 2.5) * 0.06, tx: -0.3, ty: 0 }),
  flotter: (t, p) => mettre(p, { dx: -0.55 + sin(t * 1.6) * 0.12, dz: 1.15, gx: -0.55 - sin(t * 1.6) * 0.12, gz: 1.15, jd: sin(t * 3) * 0.2, jg: -sin(t * 3) * 0.2, bz: sin(t * 1.3) * 0.07, tx: -0.28, ty: sin(t * 0.7) * 0.4 }),
  eclabousser: (t, p) => mettre(p, { dx: -1.4 + sin(t * 16) * 0.55, dz: 0.55, gx: -1.4 - sin(t * 16) * 0.55, gz: 0.55, jd: sin(t * 14) * 0.5, jg: -sin(t * 14) * 0.5, tx: -0.35, ty: 0, y: abs(sin(t * 8)) * 0.06 }),
  sElancer: (t, p) => mettre(p, { dx: 0.5 + sin(t * 3) * 0.25, dz: 0.3, gx: 0.5 + sin(t * 3) * 0.25, gz: 0.3, bx: 0.16, y: -abs(sin(t * 3)) * 0.035, tx: -0.3, ty: 0 }),
  enBoule: (_, p) => mettre(p, { jd: -1.95, jg: -1.95, jz: 0.05, dx: -1.15, dz: 0.12, gx: -1.15, gz: 0.12, bx: 0.3, tx: -0.2, ty: 0 }),
  enEtoile: (_, p) => mettre(p, { dx: 0, dz: 2.05, gx: 0, gz: 2.05, jz: 0.75, tx: -0.3, ty: 0 }),
  droit: (_, p) => mettre(p, { dx: -0.4, dz: -0.1, gx: -0.4, gz: -0.1, tx: -0.2, ty: 0 }),
  baton: (t, p) => mettre(p, { dx: -1.05 + sin(t * 3) * 0.1, dz: 0.1 + sin(t * 2.1) * 0.12, gx: -0.3, bx: 0.3, tx: -0.1, ty: 0 }),
  creuser: (t, p) => mettre(p, { y: -0.16, jd: -0.85, jg: -0.7, jz: 0.15, bx: 0.42 + sin(t * 9) * 0.1, dx: -1.15 + sin(t * 9) * 0.5, dz: -0.05, gx: -1.1 + sin(t * 9) * 0.45, gz: -0.05, tx: -0.25, ty: 0 }),
  /** Couché dans le sable, les bras le long du corps. */
  enfoui: (t, p) => mettre(p, { dx: 0, dz: 0.12, gx: 0, gz: 0.12, tx: -0.12 + sin(t * 0.9) * 0.04, ty: sin(t * 0.6) * 0.3, tz: 0 }),
  enfouiRit: (t, p) => mettre(p, { dx: 0, dz: 0.12, gx: 0, gz: 0.12, tx: -0.18 + sin(t * 12) * 0.08, ty: sin(t * 5) * 0.25, tz: sin(t * 7) * 0.1, jd: sin(t * 12) * 0.05, jg: -sin(t * 12) * 0.05 }),
  frapperBalle: (t, p) => { const k = max(0, 1 - t / 0.45); mettre(p, { dx: -1.35 - sin(k * PI) * 0.95, dz: 0, gx: -1.35 - sin(k * PI) * 0.95, gz: 0, y: sin(k * PI) * 0.12, tx: -0.42, ty: 0 }) },
  encourager: (t, p) => mettre(p, { dx: -2.8 + sin(t * 8) * 0.25, dz: 0.4, gx: -2.8 - sin(t * 8) * 0.25, gz: 0.4, y: abs(sin(t * 4)) * 0.06, tx: -0.35, ty: 0 }),
}
Object.assign(GESTES, nouveaux)

const DEBOUT = Math.PI / 2
const droite = (forme: () => Pieces): Accessoire => ({ ou: 'droite', forme })
/** Un cornet de glace, dans la main droite. `boules` = les parfums, de bas en haut. */
export const cornet = (boules: string[]): Pieces => [
  cone('#e0a75e', 0.1, 0.3, { y: -0.1, z: 0.02, rx: -DEBOUT }), ...boules.map((c, i) => boule(c, 0, -0.1, 0.22 + i * 0.14, 0.105)), ...(boules.length ? [perle('#e8483f', 0, -0.1, 0.24 + boules.length * 0.14, 0.035)] : []),
]
const objets: Record<string, Accessoire> = {
  micro: droite(() => [rouleau('#2b2c35', 0.028, 0.022, 0.2, { y: -0.1, z: 0.02, rx: DEBOUT }), boule('#9aa1b0', 0, -0.1, 0.15, 0.055)]),
  guitareSeche: { ou: 'torse', forme: () => {
    const g: Pieces = [boule('#d98a3c', -0.17, 0, 0.02, [0.23, 0.21, 0.07]), boule('#d98a3c', 0.08, 0, 0.02, [0.17, 0.16, 0.065]), rouleau('#3a2417', 0.065, 0.065, 0.02, { x: 0.0, z: 0.085, rx: DEBOUT }), boite(0.6, 0.06, 0.04, '#6b4226', 0.45, -0.03, 0.06, {}, 0.01), boite(0.14, 0.1, 0.04, '#6b4226', 0.8, -0.05, 0.055, {}, 0.02), boite(0.05, 0.12, 0.03, '#6b4226', -0.24, -0.06, 0.085, {}, 0.01), ...serie(3, (i) => boite(0.98, 0.006, 0.006, '#fff6e0', 0.27, -0.015 + i * 0.013, 0.097, {}, 0.002))]
    return g.map((q) => q.rotateZ(0.22).translate(0.05, -0.14, 0.36))
  } },
  craieBlanche: droite(() => [rouleau('#ffffff', 0.02, 0.02, 0.13, { y: -0.12, z: 0.02, rx: DEBOUT })]),
  mailloche: droite(() => [rouleau('#8a5a36', 0.014, 0.014, 0.42, { y: -0.2, z: -0.05, rx: 0.5 }), boule('#e85d9e', 0, -0.38, -0.15, 0.055)]),
  ballon: droite(() => [boule('#f0803c', 0.08, -0.17, 0, 0.17), anneau('#7a3a1c', 0.17, 0.008, { x: 0.08, y: -0.17 }), anneau('#7a3a1c', 0.17, 0.008, { x: 0.08, y: -0.17, ry: DEBOUT })]),
  graines: { ou: 'gauche', forme: () => [rouleau('#d9a866', 0.12, 0.09, 0.2, { x: -0.06, y: -0.1, z: 0.04, rx: DEBOUT }), ...serie(7, (i) => perle('#ffd97a', -0.06 + sin(i * 2) * 0.06, -0.1 + cos(i * 2) * 0.06, 0.15, 0.028))] },
  carotte: droite(() => [cone('#f0803c', 0.055, 0.34, { y: -0.16, z: 0, rx: Math.PI }), ...serie(3, (i) => capsule('#4f9d5b', 0.012, 0.11, { x: (i - 1) * 0.035, y: 0.06, rz: -(i - 1) * 0.4 }))]),
  fourche: droite(() => [rouleau('#8a5a36', 0.022, 0.022, 0.85, { y: -0.46, z: 0.04, rx: 0.5 }), rouleau('#8d95a8', 0.018, 0.018, 0.28, { y: -0.83, z: -0.16, rz: DEBOUT }), ...serie(4, (i) => rouleau('#8d95a8', 0.013, 0.008, 0.3, { x: -0.12 + i * 0.08, y: -0.95, z: -0.22, rx: 0.5 }))]),
  appareil: { ou: 'tete', forme: () => [boite(0.34, 0.2, 0.12, '#2b2c35', 0, -0.12, 0.62, {}, 0.03), rouleau('#8d95a8', 0.085, 0.085, 0.1, { y: -0.02, z: 0.72, rx: DEBOUT }), rouleau('#7cc7ee', 0.06, 0.06, 0.11, { y: -0.02, z: 0.725, rx: DEBOUT })] },
  biscuit: droite(() => [rouleau('#d9a05a', 0.085, 0.085, 0.03, { y: -0.12, z: 0.03 }), ...serie(4, (i) => perle('#5a3320', sin(i * 1.6) * 0.045, -0.1, 0.03 + cos(i * 1.6) * 0.045, 0.014))]),
  batonBois: droite(() => [rouleau('#8a5a36', 0.022, 0.018, 0.75, { y: -0.3, z: -0.1, rx: 0.5 })]),
  pelleMain: droite(() => [rouleau('#ffc531', 0.02, 0.02, 0.36, { y: -0.2, z: -0.02, rx: 0.25 }), boule('#3a8ee6', 0, -0.45, -0.1, [0.09, 0.14, 0.03], { rx: 0.25 })]),
  bateauMain: droite(() => [boule('#e8483f', 0, -0.12, 0, [0.09, 0.06, 0.2]), rouleau('#8a5a36', 0.01, 0.01, 0.3, { y: 0.04 }), cone('#ffffff', 0.12, 0.26, { y: 0.06, z: 0.03, t: [0.15, 1, 1] })]),
  glace: droite(() => cornet(['#f58fae', '#fbe3a0'])),
  sacADos: { ou: 'torse', forme: () => [boule('#3a8ee6', 0, 0.02, -0.4, [0.29, 0.34, 0.17]), boule('#ffd84d', 0, -0.1, -0.54, [0.19, 0.13, 0.07])] },
  bombe: { ou: 'tete', forme: () => bombe('#2d2a3e') },
}
/** Le casque d'équitation, posé par-dessus la coiffure. */
export function bombe(c: string): Pieces {
  return [boule(c, 0, 0.26, -0.03, [0.63, 0.46, 0.62]), boule('#1d1b29', 0, 0.2, 0.5, [0.38, 0.04, 0.26], { rx: 0.2 }), perle('#ffffff', 0, 0.72, -0.03, 0.045), anneau('#1d1b29', 0.615, 0.03, { y: 0.16, z: -0.03, rx: DEBOUT })]
}
Object.assign(ACCESSOIRES, objets)
