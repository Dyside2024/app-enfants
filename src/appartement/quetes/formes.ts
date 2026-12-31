import type { BufferGeometry } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import { boite } from '../decor/formes'
import { anneau, boule, capsule, coeur, cone, deux, etoile, perle, rouleau, serie, type Pieces } from '../personnages/formes'

/* Les objets des quêtes, centrés sur leur milieu et tournés vers les z positifs. Plus gros qu'en vrai : ils doivent se repérer. */

const COUCHE = Math.PI / 2

/** Une chaussette : la jambe, le pied, et deux rayures. */
const chaussette = (c: string, r: string) => (): Pieces => [capsule(c, 0.075, 0.16, { x: -0.05, y: 0.06 }), capsule(c, 0.075, 0.12, { x: 0.03, y: -0.09, rz: COUCHE - 0.25 }), boule(r, 0.11, -0.075, 0, [0.055, 0.076, 0.077]), rouleau(r, 0.082, 0.082, 0.045, { x: -0.05, y: 0.15 }), rouleau(r, 0.079, 0.079, 0.025, { x: -0.05, y: 0.06 })]
const balle = (c: string) => (): Pieces => [boule(c, 0, 0, 0, 0.12)]

export const FORMES: Record<string, () => Pieces> = {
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
  livre: () => [boite(0.3, 0.36, 0.09, '#8e6cef', 0, -0.18, 0, {}, 0.015), boite(0.27, 0.33, 0.065, '#fffdf6', 0.022, -0.165, 0, {}, 0.004), etoile('#ffd23f', 0.075, { x: -0.01, y: 0.02, z: 0.045 })],
  arrosoir: () => [rouleau('#2fb380', 0.12, 0.135, 0.22, { y: -0.03 }), rouleau('#22926a', 0.105, 0.105, 0.012, { y: 0.08 }), capsule('#2fb380', 0.022, 0.24, { x: 0.2, y: 0.02, rz: -0.75 }), rouleau('#f2c14e', 0.055, 0.025, 0.05, { x: 0.3, y: 0.12, rz: -0.75 }), anneau('#f2c14e', 0.085, 0.018, { x: -0.13, y: 0 }), anneau('#f2c14e', 0.085, 0.016, { y: 0.1 }, Math.PI)],
  rouge: () => [rouleau('#23232b', 0.07, 0.07, 0.15, { y: -0.11 }), rouleau('#ffc531', 0.06, 0.06, 0.08, { y: 0.0 }), rouleau('#e0304f', 0.048, 0.048, 0.12, { y: 0.09 }), boule('#e0304f', 0, 0.15, 0, [0.048, 0.045, 0.048])],
  casque: () => [anneau('#e85d9e', 0.16, 0.025, { y: 0.0 }, Math.PI), ...deux((s) => [rouleau('#e85d9e', 0.08, 0.08, 0.07, { x: s * 0.165, y: -0.05, rz: COUCHE }), rouleau('#3a2a4a', 0.065, 0.065, 0.03, { x: s * 0.12, y: -0.05, rz: COUCHE })])],
  cles: () => [anneau('#c3c8d0', 0.08, 0.014, { y: 0.13 }), ...[[-0.32, '#ffc531'], [0.32, '#5aa9e6']].flatMap(([a, c]) => [rouleau(c as string, 0.065, 0.065, 0.025, { x: Math.sin(a as number) * 0.06, y: 0.0, rx: COUCHE }), boite(0.03, 0.17, 0.02, c as string, Math.sin(a as number) * 0.32, -0.22, 0, { rz: a as number }, 0.006), boite(0.06, 0.025, 0.02, c as string, Math.sin(a as number) * 0.42, -0.2, 0, { rz: a as number }, 0.005)]), coeur('#e8483f', 0.05, { y: -0.03, z: 0.035 })],
  souris: () => [boule('#a9b4c4', 0, -0.03, -0.02, [0.1, 0.085, 0.15]), boule('#a9b4c4', 0, 0.0, 0.12, [0.07, 0.065, 0.08]), perle('#f08c94', 0, 0.0, 0.2, 0.018), ...deux((s) => [boule('#a9b4c4', s * 0.065, 0.075, 0.08, [0.05, 0.05, 0.018]), boule('#f6b8c0', s * 0.065, 0.075, 0.096, [0.033, 0.033, 0.01]), perle('#23232b', s * 0.035, 0.03, 0.18, 0.012)]), capsule('#f08c94', 0.012, 0.2, { x: 0.05, y: -0.05, z: -0.25, rx: COUCHE, ry: 0.5 })],
  crayon: () => [rouleau('#f2c14e', 0.05, 0.05, 0.3, { rz: 0.5 }), cone('#f7dcb0', 0.05, 0.09, { x: 0.092, y: -0.17, rz: 0.5 + Math.PI }), cone('#e8483f', 0.02, 0.04, { x: 0.107, y: -0.197, rz: 0.5 + Math.PI }), rouleau('#e85d9e', 0.052, 0.052, 0.05, { x: -0.082, y: 0.15, rz: 0.5 })],
  bouquet: () => [cone('#fff3d6', 0.13, 0.26, { y: -0.12, rx: Math.PI }), ...serie(4, (i) => boule('#5fb364', Math.sin(i * 1.6) * 0.1, 0.03, Math.cos(i * 1.6) * 0.1, [0.06, 0.05, 0.06])), ...[[0, 0.13, 0.05, '#e85d9e'], [-0.12, 0.07, 0.04, '#ffd23f'], [0.12, 0.07, 0.04, '#e8483f'], [0, 0.05, 0.12, '#a78be8'], [0.02, 0.1, -0.09, '#ffffff']].flatMap(([x, y, z, c]) => [...serie(5, (i) => boule(c as string, (x as number) + Math.sin(i * 1.257) * 0.042, (y as number) + Math.cos(i * 1.257) * 0.042, z as number, [0.032, 0.032, 0.022])), boule(c === '#ffd23f' ? '#f0803c' : '#ffc531', x as number, y as number, (z as number) + 0.02, 0.026)]), anneau('#e85d9e', 0.055, 0.014, { y: -0.12, rx: COUCHE })],
  biscuit: () => [rouleau('#d99b52', 0.16, 0.16, 0.05, { rx: COUCHE }), ...serie(7, (i) => boule('#5a3320', Math.sin(i * 2.4) * (0.03 + i * 0.015), Math.cos(i * 2.4) * (0.03 + i * 0.015), 0.027, [0.02, 0.02, 0.012]))],
  dessin: () => [boite(0.34, 0.27, 0.015, '#ffffff', 0, -0.135, 0, {}, 0.004), rouleau('#ffc531', 0.04, 0.04, 0.008, { x: 0.1, y: 0.07, z: 0.01, rx: COUCHE }), boite(0.32, 0.05, 0.008, '#8fcf6a', 0, -0.125, 0.009, {}, 0.003), coeur('#e8483f', 0.065, { x: -0.04, y: 0.01, z: 0.008, t: 0.065 })],
  lettre: () => [boite(0.34, 0.23, 0.03, '#fffdf6', 0, -0.115, 0, {}, 0.008), boite(0.2, 0.012, 0.008, '#d9c9a8', -0.075, 0.03, 0.017, { rz: -0.55 }, 0.003), boite(0.2, 0.012, 0.008, '#d9c9a8', 0.075, 0.03, 0.017, { rz: 0.55 }, 0.003), coeur('#e8483f', 0.05, { y: -0.01, z: 0.018 })],
  chaussetteA: chaussette('#e85d9e', '#fff3b0'), chaussetteB: chaussette('#3a8ee6', '#ffffff'), chaussetteC: chaussette('#ffb52e', '#e8483f'),
  pomme: () => [boule('#e8483f', 0, 0, 0, [0.13, 0.12, 0.13]), capsule('#7a4a2a', 0.01, 0.06, { y: 0.14 }), boule('#6cbf4f', 0.05, 0.15, 0, [0.045, 0.012, 0.022], { rz: 0.4 })],
  banane: () => [...serie(9, (i) => { const a = -1 + i * 0.25; return boule(i === 0 || i === 8 ? '#8a6a2a' : '#ffd23f', Math.sin(a) * 0.19, 0.14 - Math.cos(a) * 0.19, 0, i === 0 || i === 8 ? 0.024 : 0.055 - Math.abs(i - 4) * 0.005) })],
  orange: () => [boule('#f79a2e', 0, 0, 0, 0.125), boule('#6cbf4f', 0, 0.122, 0, [0.03, 0.012, 0.03])],
  poire: () => [boule('#a8cf45', 0, -0.05, 0, [0.12, 0.115, 0.12]), boule('#a8cf45', 0, 0.08, 0, [0.07, 0.09, 0.07]), capsule('#7a4a2a', 0.01, 0.05, { y: 0.18 })],
  balleBlanche: balle('#ffffff'), balleBeige: balle('#d9b48a'),
  etoile: () => [etoile('#ffc531', 0.17, { z: -0.01 })],
  parapluie: () => [
    ...serie(8, (i) => cone(i % 2 ? '#ffd23f' : '#e8483f', 0.1, 0.2, { x: Math.sin(i * 0.785) * 0.115, y: 0.1, z: Math.cos(i * 0.785) * 0.115, t: [1.05, 1, 1.05] })), cone('#e8483f', 0.2, 0.16, { y: 0.16 }), perle('#8a5a36', 0, 0.26, 0, 0.022),
    rouleau('#8a5a36', 0.016, 0.016, 0.4, { y: -0.08 }), anneau('#8a5a36', 0.05, 0.016, { x: 0.05, y: -0.28, rz: Math.PI }, Math.PI),
  ],
  appareil: () => [
    boite(0.36, 0.23, 0.12, '#5d6475', 0, -0.115, 0, {}, 0.025), boite(0.365, 0.1, 0.125, '#e8685a', 0, -0.06, 0, {}, 0.01), boite(0.13, 0.06, 0.09, '#4a4f63', 0, 0.105, 0, {}, 0.015), rouleau('#d5dae1', 0.03, 0.03, 0.03, { x: 0.12, y: 0.125 }),
    rouleau('#ffffff', 0.1, 0.1, 0.05, { z: 0.08, rx: COUCHE }), rouleau('#2b2c35', 0.075, 0.075, 0.05, { z: 0.095, rx: COUCHE }), boule('#5aa9e6', 0, 0, 0.118, [0.05, 0.05, 0.012]), perle('#ffffff', -0.02, 0.022, 0.128, 0.011), boule('#ffe08a', -0.12, 0.08, 0.06, [0.035, 0.022, 0.012]),
  ],
  bracelet: () => serie(12, (i) => boule(['#e85d9e', '#3a8ee6', '#ffc531', '#2fb380', '#8e6cef', '#f0803c'][i % 6], Math.sin(i * 0.5236) * 0.14, Math.cos(i * 0.5236) * 0.14, 0, 0.038)),
  voiture: () => [boite(0.36, 0.11, 0.19, '#e8483f', 0, -0.07, 0, {}, 0.04), boite(0.2, 0.1, 0.16, '#bfe6f5', -0.02, 0.03, 0, {}, 0.03), boite(0.17, 0.02, 0.15, '#e8483f', -0.02, 0.125, 0, {}, 0.008), ...deux((s) => [...[-0.11, 0.11].map((x) => rouleau('#2b2c35', 0.05, 0.05, 0.045, { x, y: -0.07, z: s * 0.085, rx: COUCHE })), perle('#ffe08a', 0.178, -0.01, s * 0.055, 0.02)])],
  sardine: () => [boule('#6fa8d6', -0.02, 0, 0, [0.17, 0.075, 0.05]), boule('#dbeaf5', -0.03, -0.022, 0, [0.14, 0.055, 0.051]), cone('#5b93c4', 0.075, 0.11, { x: 0.18, rz: COUCHE, t: [1, 1, 0.35] }), cone('#5b93c4', 0.04, 0.06, { y: 0.085, t: [1, 1, 0.3] }), ...deux((s) => [perle('#1d1b22', -0.12, 0.018, s * 0.035, 0.015)])],
  gateau: () => [rouleau('#6b3f28', 0.18, 0.18, 0.13, { y: -0.05 }), rouleau('#fff3dc', 0.185, 0.185, 0.045, { y: 0.035 }), ...serie(7, (i) => boule('#fff8ec', Math.sin(i * 0.898) * 0.13, 0.075, Math.cos(i * 0.898) * 0.13, 0.034)), boule('#e8343f', 0, 0.09, 0, 0.05), capsule('#6cbf4f', 0.007, 0.05, { y: 0.15, rz: 0.3 })],
  livreRouge: () => album('#e8483f', '#ffd23f'), livreBleu: () => album('#3a8ee6', '#ffffff'), livreVert: () => album('#2fb380', '#fff3b0'), livreRose: () => album('#e85d9e', '#ffffff'),
  lait: () => [boite(0.17, 0.25, 0.17, '#ffffff', 0, -0.17, 0, {}, 0.015), boite(0.175, 0.1, 0.175, '#3a8ee6', 0, -0.1, 0, {}, 0.01), boite(0.17, 0.08, 0.05, '#ffffff', 0, 0.075, 0, {}, 0.01)],
  fromage: () => [rouleau('#ffc531', 0.18, 0.18, 0.13, {}), ...serie(5, (i) => boule('#e0a020', Math.sin(i * 1.257) * 0.1, 0.066, Math.cos(i * 1.257) * 0.1, [0.03, 0.006, 0.03])), ...serie(6, (i) => boule('#e0a020', Math.sin(i * 1.047) * 0.178, (i % 2) * 0.04 - 0.02, Math.cos(i * 1.047) * 0.178, 0.02))],
  carotte: () => [cone('#f0803c', 0.065, 0.3, { y: -0.04, rx: Math.PI }), ...[-0.4, 0, 0.4].map((a) => capsule('#4f9d5b', 0.014, 0.1, { x: a * 0.08, y: 0.16, rz: -a }))],
  oeuf: () => [boule('#fff3dc', 0, 0, 0, [0.095, 0.125, 0.095])],
}
/** Un album pour enfants, avec une étoile sur la couverture. */
function album(c: string, e: string): Pieces {
  return [boite(0.26, 0.32, 0.075, c, 0, -0.16, 0, {}, 0.013), boite(0.235, 0.29, 0.055, '#fffdf6', 0.02, -0.145, 0, {}, 0.004), etoile(e, 0.065, { y: 0.015, z: 0.038 })]
}

const faites = new Map<string, BufferGeometry>()
export function formeQuete(id: string): BufferGeometry {
  let g = faites.get(id)
  if (!g) faites.set(id, (g = souder(FORMES[id]())))
  return g
}
