import { bille, boite, tube } from '../../appartement/decor/formes'
import { GESTES, type Pose } from '../../appartement/famille/gestes'
import { anneau, type Pieces } from '../../appartement/personnages/formes'
import type { ImageId } from '../images'
import { ballon, crabe, pince, TROUVAILLES } from '../plage/decor'
import { ajouterPorte } from '../rue/objets'
import { serie } from '../decor/nature'
import { poissonPlat } from './decor'

/* Les objets que l'on porte à Dieppe pour les quêtes, et les gestes des jeux. */

const PI = Math.PI
export const crabeEntier = (): Pieces => [...crabe(), ...pince(-1).map((g) => g.translate(-0.24, 0.2, 0.08)), ...pince(1).map((g) => g.translate(0.24, 0.2, 0.08))]
/** Une coquille Saint-Jacques, debout. */
export const coquilleSaintJacques = (t = 1): Pieces => [...serie(9, (i) => { const a = (i - 4) * 0.27; return bille(i % 2 ? '#ffe3dc' : '#f29bb0', Math.sin(a) * 0.15, 0.09 + Math.cos(a) * 0.15, 0, [0.042, 0.15, 0.055], { rz: -a }) }), boite(0.2, 0.07, 0.06, '#f29bb0', 0, 0.02, 0, {}, 0.02)].map((g) => g.scale(t, t, t))
const bonnetMarin = (): Pieces => [tube(0.19, 0.24, 0.2, '#2458a6', 0, 0.08, 0), bille('#2458a6', 0, 0.28, 0, [0.19, 0.12, 0.19]), tube(0.255, 0.255, 0.11, '#1d4785', 0, 0, 0), bille('#e0342c', 0, 0.42, 0, 0.065)]
const crepesPliees = (): Pieces => [tube(0.27, 0.17, 0.03, '#ffffff', 0, 0, 0), tube(0.275, 0.275, 0.012, '#2f6fae', 0, 0.025, 0), ...serie(6, (i) => tube(0.21 - (i % 2) * 0.012, 0.21 - (i % 2) * 0.012, 0.022, i % 2 ? '#e6b25a' : '#f0c777', 0, 0.035 + i * 0.022, 0)), ...serie(3, (i) => bille('#e8343f', Math.sin(i * 2.1) * 0.07, 0.2, Math.cos(i * 2.1) * 0.07, 0.045))]
const FORMES: Partial<Record<ImageId, () => Pieces>> = {
  poisson: () => poissonPlat('#e88a3c').map((g) => g.scale(1.6, 1.6, 1.6).rotateX(0.9).translate(0, 0.15, 0)),
  crabe: crabeEntier,
  etoileMer: () => TROUVAILLES.find((t) => t.id === 'etoile')!.forme(),
  coquillage: () => coquilleSaintJacques(1.35),
  ballonPlage: () => ballon().map((g) => g.scale(0.75, 0.75, 0.75).translate(0, 0.24, 0)),
  crepe: crepesPliees,
  bonnet: bonnetMarin,
  bouee: () => [anneau('#ffffff', 0.21, 0.065, { y: 0.27 }), ...serie(4, (i) => anneau('#e0342c', 0.21, 0.068, { y: 0.27, rz: (i * PI) / 2 }, 0.65))],
  longueVue: () => [tube(0.05, 0.075, 0.24, '#d9b25a', 0, 0.12, 0.1, { rx: PI / 2 }), tube(0.04, 0.05, 0.22, '#6b4226', 0, 0.12, -0.12, { rx: PI / 2 }), tube(0.08, 0.08, 0.03, '#f0c04a', 0, 0.225, 0.22, { rx: PI / 2 })],
}
for (const id of Object.keys(FORMES) as ImageId[]) ajouterPorte(id, FORMES[id]!)


const { sin, abs } = Math
const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
Object.assign(GESTES, {
  pecherAssis: (t: number, p: Pose) => mettre(p, { jd: -1.42, jg: -1.42, jz: 0.1, dx: -1.2, dz: -0.12, gx: -1.05, gz: -0.18, tx: -0.05, ty: sin(t * 0.6) * 0.12 }),
  pecherTire: (_: number, p: Pose) => mettre(p, { jd: -1.42, jg: -1.42, jz: 0.1, dx: -1.75, dz: -0.1, gx: -1.6, gz: -0.15, bx: -0.12, tx: -0.35, ty: 0 }),
  viserEau: (t: number, p: Pose) => mettre(p, { dx: 0.35 + sin(t * 2.4) * 0.12, dz: 0.45, gx: -0.5, gz: 0.4, jd: 0.12, jg: -0.12, bx: 0.1, tx: -0.2, ty: 0 }),
  tenirCerf: (t: number, p: Pose) => mettre(p, { dx: -1.5 + sin(t * 2) * 0.1, dz: -0.15, gx: -1.3 - sin(t * 2) * 0.1, gz: -0.15, bx: -0.08, tx: -0.45, ty: 0 }),
  applaudirDebout: (t: number, p: Pose) => mettre(p, { dx: -1.35, dz: -0.1 + abs(sin(t * 9)) * 0.3, gx: -1.35, gz: -0.1 + abs(sin(t * 9)) * 0.3, tx: -0.2, ty: 0, y: abs(sin(t * 4.5)) * 0.03 }),
})
