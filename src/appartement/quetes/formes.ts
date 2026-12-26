import type { BufferGeometry } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import { boite } from '../decor/formes'
import { anneau, boule, capsule, cone, deux, perle, rouleau, serie, type Pieces } from '../personnages/formes'

/* Les objets des quêtes, centrés sur leur milieu et tournés vers les z positifs. Plus gros qu'en vrai : ils doivent se repérer. */

const COUCHE = Math.PI / 2

const FORMES: Record<string, () => Pieces> = {
  // Le médiator de Papa : une petite goutte rouge, avec une note dessus.
  mediator: () => [boule('#e8483f', 0, 0.05, 0, [0.17, 0.14, 0.035]), cone('#e8483f', 0.15, 0.24, { y: -0.1, rx: Math.PI, t: [1, 1, 0.23] }), capsule('#ffffff', 0.012, 0.13, { x: 0.035, y: 0.05, z: 0.036 }), boule('#ffffff', 0.0, -0.02, 0.036, [0.04, 0.03, 0.01])],
  gourde: () => [
    rouleau('#2fb380', 0.095, 0.095, 0.28, { y: -0.04 }), boule('#2fb380', 0, 0.1, 0, [0.095, 0.06, 0.095]), rouleau('#ffffff', 0.098, 0.098, 0.07, { y: -0.05 }),
    rouleau('#f2c14e', 0.05, 0.055, 0.07, { y: 0.18 }), anneau('#f2c14e', 0.045, 0.014, { y: 0.24 }),
  ],
  pelote: () => [
    boule('#e85d9e', 0, 0, 0, 0.16), ...serie(5, (i) => anneau(i % 2 ? '#f59cc4' : '#c93f80', 0.158, 0.014, { rx: i * 0.7, ry: i * 1.1 })),
    capsule('#e85d9e', 0.014, 0.16, { x: 0.19, y: -0.15, z: 0.04, rz: COUCHE }), capsule('#e85d9e', 0.014, 0.12, { x: 0.32, y: -0.15, z: 0, rz: COUCHE, ry: 0.7 }),
  ],
  nounours: () => [
    boule('#c98d52', 0, -0.1, 0, [0.13, 0.14, 0.11]), boule('#d9a066', 0, 0.1, 0.02, [0.14, 0.125, 0.12]), boule('#f3dcb5', 0, -0.1, 0.07, [0.08, 0.09, 0.05]), boule('#f3dcb5', 0, 0.065, 0.115, [0.06, 0.045, 0.045]), perle('#3a2418', 0, 0.085, 0.158, [0.02, 0.014, 0.012]),
    ...deux((s) => [boule('#d9a066', s * 0.105, 0.2, 0, [0.05, 0.05, 0.03]), boule('#c98d52', s * 0.15, -0.05, 0.04, [0.045, 0.085, 0.045], { rz: s * 0.7 }), boule('#c98d52', s * 0.085, -0.2, 0.08, [0.055, 0.05, 0.08]), perle('#23232b', s * 0.05, 0.12, 0.128, 0.016)]),
    boule('#3a8ee6', 0, 0.0, 0.1, [0.025, 0.025, 0.02]), ...deux((s) => [cone('#3a8ee6', 0.04, 0.08, { x: s * 0.05, z: 0.1, rz: s * COUCHE, t: [1, 1, 0.5] })]),
  ],
  tasse: () => [rouleau('#f07a62', 0.13, 0.11, 0.2, {}), rouleau('#5a3320', 0.11, 0.11, 0.01, { y: 0.1 }), anneau('#f07a62', 0.065, 0.02, { x: 0.15 }), boule('#ffffff', 0, -0.01, 0.122, [0.04, 0.036, 0.01])],
  telephone: () => [boite(0.2, 0.36, 0.035, '#2b2c35', 0, -0.18, 0, {}, 0.017), boite(0.17, 0.29, 0.012, '#8fd3f4', 0, -0.13, 0.016, {}, 0.004), boule('#f3c9a4', 0, 0.02, 0.024, [0.05, 0.05, 0.008]), boule('#d8d8dd', 0, 0.055, 0.026, [0.055, 0.03, 0.008]), perle('#ffffff', 0, -0.155, 0.02, 0.012)],
  // Les cinq jouets à ranger.
  canard: () => [boule('#ffd23f', 0, -0.05, -0.02, [0.12, 0.09, 0.15]), boule('#ffd23f', 0, 0.09, 0.07, 0.085), cone('#f0803c', 0.035, 0.08, { y: 0.08, z: 0.17, rx: COUCHE, t: [1.3, 1, 0.6] }), ...deux((s) => [perle('#23232b', s * 0.045, 0.115, 0.135, 0.014), boule('#f2b926', s * 0.11, -0.04, -0.03, [0.03, 0.055, 0.09])]), cone('#ffd23f', 0.05, 0.09, { y: 0.0, z: -0.17, rx: -1 })],
  anneaux: () => [rouleau('#f7ead2', 0.13, 0.13, 0.03, { y: -0.14 }), rouleau('#f7ead2', 0.02, 0.02, 0.3, {}), ...['#e8483f', '#f2c14e', '#2fb380', '#3a8ee6'].map((c, i) => anneau(c, 0.1 - i * 0.018, 0.034, { y: -0.09 + i * 0.06, rx: COUCHE })), boule('#e85d9e', 0, 0.16, 0, 0.035)],
  fusee: () => [capsule('#ffffff', 0.075, 0.16, {}), cone('#e8483f', 0.078, 0.13, { y: 0.17 }), boule('#3a8ee6', 0, 0.04, 0.068, [0.036, 0.036, 0.015]), ...serie(3, (i) => boite(0.02, 0.12, 0.1, '#e8483f', Math.sin(i * 2.1) * 0.09, -0.17, Math.cos(i * 2.1) * 0.09, { ry: i * 2.1 }, 0.008))],
  cubeA: () => [boite(0.21, 0.21, 0.21, '#2fb380', 0, -0.105, 0, {}, 0.03), ...[0, 1, 2, 3].map((i) => boule('#ffffff', Math.sin(i * COUCHE) * 0.105, 0, Math.cos(i * COUCHE) * 0.105, [i % 2 ? 0.01 : 0.055, 0.055, i % 2 ? 0.055 : 0.01]))],
  ballePois: () => [boule('#8e6cef', 0, 0, 0, 0.13), ...serie(10, (i) => {
    const [y, a] = [1 - (i + 0.5) / 5, i * 2.4]
    const r = Math.sqrt(1 - y * y)
    return boule('#fff3b0', Math.sin(a) * r * 0.113, y * 0.113, Math.cos(a) * r * 0.113, 0.028)
  })],
}
export const A_RANGER = ['canard', 'anneaux', 'fusee', 'cubeA', 'ballePois']

const faites = new Map<string, BufferGeometry>()
export function formeQuete(id: string): BufferGeometry {
  let g = faites.get(id)
  if (!g) faites.set(id, (g = souder(FORMES[id]())))
  return g
}
