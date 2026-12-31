import { MathUtils, PlaneGeometry, type BufferGeometry } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'
import { YEUX } from '../personnages/chapeaux'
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
/**
 * Une couette posée sur quelqu'un de couché : elle suit le corps (épaules, ventre, jambes, bout des pieds) et retombe
 * doucement sur le matelas, avec un drap blanc replié en haut. `torse` = hauteur du revers, `hanche` = haut des jambes.
 */
function couette(c: string, torse: number, hanche: number): Accessoire {
  const forme = (): Pieces => {
    const [bas, haut, large, fond] = [-0.36, torse, 0.76, -0.07]
    const doux = (a: number, b: number, v: number) => MathUtils.smoothstep(v, a, b)
    // La hauteur du corps le long de la couette
    const corps = (y: number) => 0.275 + 0.12 * Math.exp(-(((y - 0.02) / 0.16) ** 2)) + 0.11 * Math.exp(-(((y - hanche - 0.12) / 0.26) ** 2)) + 0.17 * doux(hanche - 0.25, torse, y)
    const morceau = (couleur: string, de: number, a: number, plus: number, rangs: number): BufferGeometry => {
      const g = new PlaneGeometry(large * 2, 1, 40, rangs)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        const v = p.getY(i) + 0.5
        const y = de + (a - de) * v
        const cote = 1 - doux(0.3, large, Math.abs(x))
        const pli = 0.012 * Math.sin(x * 9 + y * 5) * cote
        const bout = doux(bas, bas + 0.34, y)
        // Les deux bords du revers sont arrondis vers le bas.
        const bord = plus ? Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 4)) : 1
        p.setXYZ(i, x, y, fond + (corps(y) - fond) * cote * bout + pli + plus * bord)
      }
      g.computeVertexNormals()
      return piece(g, couleur, {})
    }
    return [morceau(c, bas, haut, 0, 36), morceau('#fffaf2', haut - 0.2, haut + 0.05, 0.05, 10)]
  }
  return { ou: 'corps', forme }
}
/** Les yeux fermés de celui qui dort : deux petits arcs. */
const paupieres: Accessoire = { ou: 'tete', forme: () => deux((s) => [anneau('#2a1810', 0.075, 0.016, { x: s * YEUX.x, y: YEUX.y + 0.03, z: 0.5, rz: Math.PI + 0.35, ry: s * 0.35 }, Math.PI - 0.7)]) }


export const ACCESSOIRES: Record<string, Accessoire> = {
  cuillere: droite(() => [rouleau(BOIS, 0.022, 0.022, 0.5, { z: -0.18, rx: DEBOUT }), boule(BOIS, 0, 0, -0.44, [0.06, 0.03, 0.08])]),
  tasse: droite(() => [rouleau('#f07a62', 0.1, 0.085, 0.19, { y: -0.08, z: 0.06, rx: DEBOUT }), rouleau('#5a3320', 0.08, 0.08, 0.02, { y: -0.08, z: 0.15, rx: DEBOUT }), anneau('#f07a62', 0.06, 0.018, { x: -0.11, y: -0.08, z: 0.06, rx: DEBOUT })]),
  guitare: torse(() => guitare('#1d1b22').map((g) => g.rotateZ(-Math.PI / 2 + 0.22).translate(-0.08, -0.07, 0.37))),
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
  voiture: droite(() => [boite(0.17, 0.09, 0.3, '#e8483f', 0, 0, 0, {}, 0.035), boite(0.14, 0.07, 0.15, '#bfe6f5', 0, 0.075, -0.01, {}, 0.03), ...deux((s) => serie(2, (i) => rouleau('#23232b', 0.045, 0.045, 0.04, { x: s * 0.085, y: 0.015, z: -0.09 + i * 0.18, rz: DEBOUT })))].map((g) => g.rotateX(-0.55).translate(0, -0.2, -0.1))),
  plumeau: droite(() => [rouleau(BOIS, 0.018, 0.018, 0.7, { y: -0.3, z: 0.05, rx: -0.2 }), capsule('#fff3dc', 0.007, 0.5, { y: -0.68, z: -0.15, rx: 1.1 }), ...serie(7, (i) => boule(i % 2 ? '#e85d9e' : '#4bb7d8', Math.sin(i * 0.9) * 0.05, -0.76 + Math.cos(i * 0.9) * 0.05, -0.4, [0.03, 0.09, 0.03], { rz: i * 0.9 }))]),
  croquettes: droite(() => [boite(0.22, 0.12, 0.3, '#f0803c', 0, -0.14, 0, {}, 0.03), boule('#fff3dc', 0, -0.21, 0.02, [0.07, 0.02, 0.07]), ...serie(6, (i) => perle('#8a5a36', Math.sin(i * 2) * 0.05, -0.12, -0.2 - i * 0.07, 0.026))]),
  balle: droite(() => [boule('#e8483f', 0, -0.14, 0.02, 0.13), anneau('#ffffff', 0.13, 0.018, { y: -0.14, z: 0.02 })]),
  fourchette: droite(() => [rouleau('#c3c8d0', 0.013, 0.013, 0.24, { y: -0.06, z: 0.04, rx: DEBOUT + 0.4 }), boule('#ef8d6b', 0, -0.1, 0.17, 0.035)]),
  langue: { ou: 'tete', forme: () => [boule('#f0708a', 0, -0.36, 0.44, [0.07, 0.11, 0.035], { rx: 0.3 })] },
  // La brosse est dans la bouche ; la main bouge au bout du manche.
  brosseADents: { ou: 'tete', forme: () => [rouleau('#3a8ee6', 0.022, 0.026, 0.42, { x: -0.2, y: -0.3, z: 0.53, rz: DEBOUT - 0.25 }), boite(0.13, 0.05, 0.05, '#ffffff', 0, -0.27, 0.49, {}, 0.015), ...serie(9, (i) => perle('#ffffff', (i - 4) * 0.035, -0.29 - (i % 3) * 0.022, 0.485, 0.034 + (i % 2) * 0.01))] },
  mousseTete: { ou: 'tete', forme: () => serie(11, (i) => boule(i % 4 ? '#ffffff' : '#e6f5fb', Math.sin(i * 2.4) * 0.2, 0.62 + (i % 3) * 0.05 + (i > 8 ? 0.1 : 0), 0.05 + Math.cos(i * 2.4) * 0.18, 0.12)) },
  appareil: { ou: 'tete', forme: () => [boite(0.34, 0.2, 0.12, '#2b2c35', 0, -0.12, 0.62, {}, 0.03), rouleau('#8d95a8', 0.085, 0.085, 0.1, { y: -0.02, z: 0.72, rx: DEBOUT }), rouleau('#7cc7ee', 0.06, 0.06, 0.11, { y: -0.02, z: 0.725, rx: DEBOUT })] },
  paupieres,
  couetteRouge: couette('#c96f55', 1.2, 0.78),
  couetteRose: couette('#ef8fb4', 0.9, 0.5),
  couetteBleue: couette('#4aa0b5', 0.9, 0.5),
}
