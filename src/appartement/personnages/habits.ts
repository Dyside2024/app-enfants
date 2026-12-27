import { clair, contraste, fonce, luminosite, melange } from '../../personnage/dessin'
import type { Choix, Tenue } from '../../personnage/tenue'
import { souple } from '../famille/etoffes'
import type { Contraintes } from './cheveux'
import { appui, arceau, chapeau, couronne, guirlande, NUIT, TETE } from './chapeaux'
import { anneau, boule, calotte, capsule, coeur, cone, deux, etoile, pan, perle, rouleau, serie, surface, type Pieces } from './formes'
import { en } from './soin'

/*
 * Les habits en 3D : toutes les formes de la garde-robe (src/personnage/tenue.ts). Une forme ajoutée là-bas
 * doit être ajoutée ici ; sans cela, l'enfant porte un vêtement uni de la bonne couleur.
 * Le corps est un œuf centré en 0, de rayons BUSTE ; le cou est vers y = 0,38.
 */

export const BUSTE: [number, number, number] = [0.37, 0.43, 0.31]
const OR = '#f2c14e'
const CREME = '#fbf6ec'

export interface Habits {
  haut: Choix
  bas: Choix
  pieds: Choix
  /** Sur le corps : motifs, ceinture, cape, ailes, sac… */
  corps: Pieces
  /** Sur la tête : chapeau, oreilles, masque. */
  tete: Pieces
  couvre: boolean
  /** Capuche fermée autour du visage. */
  capuche: boolean
  /** Bulle de verre de l'astronaute. */
  vitre: boolean
  /** Quelque chose dans le dos (sac, ailes, capuche) : les cheveux longs s'arrêtent aux épaules. */
  dos: boolean
  /** Les déguisements ont leur propre col. */
  sansCol: boolean
}

/** Un anneau qui fait le tour du corps à la hauteur `y`. */
const tour = (c: string, y: number, e: number, plus = 0): Pieces => {
  const r = BUSTE[0] * Math.sqrt(Math.max(0.05, 1 - (y / BUSTE[1]) ** 2)) + plus
  return [anneau(c, r, e, { y, rx: Math.PI / 2, t: [1, BUSTE[2] / BUSTE[0], 1] })]
}
const devant = (x: number, y: number) => surface(BUSTE, x, y)
const ventre = (c: string): Pieces => [boule(c, 0, -0.06, 0.09, [0.25, 0.33, 0.25])]
const collier = (c: string, e: number): Pieces => [anneau(c, 0.2, e, { y: 0.35, z: 0.02, rx: Math.PI / 2 - 0.12 })]
const ceinture = (c: string, boucle: string, y = -0.2): Pieces => [...tour(c, y, 0.045, 0.01), boule(boucle, 0, y, devant(0, y) + 0.035, [0.075, 0.06, 0.035])]

function cape(c: string): Pieces {
  return souple('cape', [pan(c, 0.24, 0.58, 0.98, { y: -0.12, z: -0.06, t: [1, 1, 0.82] })].map((g) => {
    // On ne garde que le dos : l'avant du cône est ramené contre le dos.
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > -0.12) pos.setZ(i, -0.12 - Math.abs(pos.getX(i)) * 0.05)
    g.computeVertexNormals()
    return g
  })).concat(collier(c, 0.05), [perle(OR, 0, 0.28, 0.25, 0.05)])
}
const ailes = (c: string): Pieces => deux((s) => [
  boule(c, s * 0.46, 0.3, -0.41, [0.44, 0.31, 0.035], { rz: s * 0.45, ry: s * 0.25 }), boule(clair(c, 0.35), s * 0.36, -0.14, -0.41, [0.3, 0.23, 0.035], { rz: -s * 0.4, ry: s * 0.25 }),
  boule(clair(c, 0.6), s * 0.58, 0.38, -0.43, [0.17, 0.13, 0.07], { ry: s * 0.25 }), boule(fonce(c, 0.12), s * 0.44, -0.18, -0.43, [0.1, 0.08, 0.06], { ry: s * 0.25 }),
])
const pois = (c: string, y0: number, y1: number): Pieces => {
  const g: Pieces = []
  for (let j = 0, y = y1; y > y0; j++, y -= 0.15) {
    const r = Math.sqrt(Math.max(0.05, 1 - (y / BUSTE[1]) ** 2))
    const n = 9
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2) / n) * Math.PI * 2
      g.push(perle(c, Math.sin(a) * r * BUSTE[0] * 0.965, y, Math.cos(a) * r * BUSTE[2] * 0.965, 0.045))
    }
  }
  return g
}

function accessoire({ forme, couleur: c }: Choix): Pieces {
  switch (forme) {
    case 'echarpe':
      return [anneau(c, 0.21, 0.095, { y: 0.35, rx: Math.PI / 2 - 0.1 }), boule(fonce(c, 0.12), 0.13, 0.12, 0.31, [0.085, 0.24, 0.045], { rz: 0.12, rx: -0.12 }), ...[0.02, -0.06].map((y) => boule(contraste(c), 0.14, y, 0.335, [0.082, 0.02, 0.035]))]
    case 'cape':
      return cape(c)
    case 'sac':
      return [boule(c, 0, 0.04, -0.4, [0.33, 0.38, 0.2]), boule(fonce(c), 0, -0.1, -0.55, [0.22, 0.17, 0.09]), ...deux((s) => [anneau(fonce(c), 0.21, 0.034, { x: s * 0.2, y: 0.1, z: 0.0, ry: Math.PI / 2, t: [1.45, 1.15, 1] })])]
    case 'ailes':
      return ailes(c)
    case 'fusees':
      return [
        boule('#8d95a8', 0, 0.06, -0.36, [0.26, 0.14, 0.1]), ...tour(fonce(c, 0.35), -0.05, 0.035, 0.005), boule(OR, 0, -0.05, devant(0, -0.05) + 0.03, [0.06, 0.06, 0.035]),
        ...deux((s) => [
          anneau(fonce(c, 0.35), 0.21, 0.03, { x: s * 0.2, y: 0.1, ry: Math.PI / 2, t: [1.45, 1.15, 1] }),
          rouleau(c, 0.14, 0.14, 0.46, { x: s * 0.2, y: 0.05, z: -0.48 }), rouleau(contraste(c), 0.146, 0.146, 0.06, { x: s * 0.2, y: 0.17, z: -0.48 }), cone(OR, 0.145, 0.24, { x: s * 0.2, y: 0.4, z: -0.48 }),
          rouleau('#8d95a8', 0.1, 0.15, 0.1, { x: s * 0.2, y: -0.22, z: -0.48 }), cone('#f0803c', 0.115, 0.3, { x: s * 0.2, y: -0.41, z: -0.48, rx: Math.PI }), cone('#ffe08a', 0.125, 0.13, { x: s * 0.2, y: -0.325, z: -0.48, rx: Math.PI }),
        ]),
      ]
    case 'papillon':
      return [...deux((s) => [cone(c, 0.1, 0.16, { x: s * 0.09, y: 0.27, z: 0.29, rz: s * Math.PI / 2, t: [1, 1, 0.6] })]), perle(fonce(c), 0, 0.27, 0.31, 0.05)]
    case 'collier':
      return serie(16, (i) => {
        const a = (i / 16) * Math.PI * 2
        return perle(i % 2 ? clair(c, 0.55) : c, Math.sin(a) * 0.24, 0.3 - Math.cos(a) * 0.06, Math.cos(a) * 0.23, 0.045)
      })
    case 'medaille':
      return [...deux((s) => [capsule(c, 0.024, 0.24, { x: s * 0.085, y: 0.2, z: 0.285, rz: -s * 0.5, rx: -0.35 })]), rouleau('#e0a52e', 0.11, 0.11, 0.045, { y: 0.04, z: 0.325, rx: Math.PI / 2 }), etoile(CREME, 0.055, { y: 0.04, z: 0.345 })]
  }
  return []
}

/** Une capuche tout autour de la tête, ouverte sur le visage. */
const capuchon = (c: string): Pieces => [calotte(c, [0.64, 0.66, 0.62], 2.1, 0.98, 0.02, -0.03), anneau(c, 0.5, 0.075, { y: 0.02, z: 0.24, t: [1.08, 1.1, 1] })]

function costume({ forme, couleur: c }: Choix, coiffure: string): (Partial<Habits> & Pick<Habits, 'haut' | 'bas' | 'pieds'>) | null {
  const h = (haut: string, bas: string, pieds: string, ch = c, cb = c, cp = fonce(c)): Pick<Habits, 'haut' | 'bas' | 'pieds'> => ({
    haut: { forme: haut, couleur: ch }, bas: { forme: bas, couleur: cb }, pieds: { forme: pieds, couleur: cp },
  })
  const oreillesRondes = (dehors: string, dedans: string): Pieces => deux((s) => [boule(dehors, s * 0.45, 0.52, 0, [0.17, 0.17, 0.1]), boule(dedans, s * 0.45, 0.52, 0.06, [0.1, 0.1, 0.06])])
  switch (forme) {
    case 'princesse':
      return { ...h('robelongue', 'pantalon', 'ballerines', c, CREME, clair(c, 0.6)), tete: couronne(OR, appui(coiffure) + 0.02), corps: [...ceinture(fonce(c, 0.18), OR, -0.12), boule(clair(c, 0.5), 0, 0.12, 0.13, [0.17, 0.22, 0.19]), ...deux((s) => [boule(clair(c, 0.35), s * 0.33, 0.24, 0, 0.13)])] }
    case 'heros': {
      const vif = luminosite(c) > 0.55 ? '#d8402f' : OR
      const masque = fonce(c, 0.15)
      return {
        ...h('pull', 'pantalon', 'bottes', c, fonce(c, 0.3), vif), corps: [...cape(vif), ...ceinture(vif, CREME), rouleau(vif, 0.15, 0.15, 0.04, { y: 0.06, z: devant(0, 0.06), rx: Math.PI / 2 - 0.1 }), etoile(CREME, 0.085, { y: 0.06, z: devant(0, 0.06) + 0.02 })],
        tete: [...deux((s) => [anneau(masque, 0.135, 0.05, { x: s * 0.205, y: -0.01, z: 0.475, ry: s * 0.38, t: [1.15, 0.95, 0.6] })]), boule(masque, 0, 0.02, 0.51, [0.08, 0.06, 0.04])],
      }
    }
    case 'dino':
      return {
        ...h('pull', 'pantalon', 'bottes'), capuche: true,
        corps: [...ventre(clair(c, 0.6)), ...[0.06, -0.06, -0.18].map((y) => capsule(fonce(c, 0.1), 0.012, 0.28, { y, z: 0.345 - Math.abs(y + 0.06) * 0.1, rz: Math.PI / 2 })), ...souple('queue', serie(6, (i) => boule(fonce(c, 0.08), 0, -0.26 - i * 0.012, -0.28 - i * 0.12, 0.2 - i * 0.027))), ...serie(4, (i) => cone(OR, 0.085, 0.18, { y: 0.24 - i * 0.16, z: -0.34, rx: -1.4 }))],
        tete: [...capuchon(c), ...serie(5, (i) => cone(OR, 0.12, 0.28, { y: Math.cos(0.35 - i * 0.46) * 0.76, z: Math.sin(0.35 - i * 0.46) * 0.74, rx: 0.35 - i * 0.46 })), ...deux((s) => [boule(CREME, s * 0.25, 0.6, 0.27, 0.095), perle(NUIT, s * 0.25, 0.62, 0.35, 0.05)])],
      }
    case 'licorne': {
      const blanc = '#fdfaf4'
      const meche = [c, '#f08ab8', '#7cc7ee', OR, c]
      return {
        ...h('pull', 'pantalon', 'bottes', blanc, blanc, c), capuche: true,
        corps: [...ventre(clair(c, 0.55)), ...souple('queue', serie(5, (i) => boule(meche[i], (i % 2 ? 0.05 : -0.05), -0.18 - i * 0.07, -0.34 - i * 0.07, [0.1, 0.12, 0.1])))],
        tete: [...capuchon(blanc), cone(OR, 0.1, 0.46, { y: 0.8, z: 0.3, rx: 0.3 }), ...serie(3, (i) => anneau('#d99a2b', 0.075 - i * 0.022, 0.013, { y: 0.71 + i * 0.1, z: 0.273 + i * 0.03, rx: Math.PI / 2 + 0.3 })), ...serie(5, (i) => boule(meche[i], 0, Math.cos(0.25 - i * 0.5) * 0.66, Math.sin(0.25 - i * 0.5) * 0.66, [0.16, 0.15, 0.15])), ...deux((s) => [cone(blanc, 0.13, 0.32, { x: s * 0.4, y: 0.62, z: 0.02, rz: -s * 0.35 }), cone('#f6b3cd', 0.08, 0.2, { x: s * 0.4, y: 0.61, z: 0.075, rz: -s * 0.35 })])],
      }
    }
    case 'lion':
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, fonce(c, 0.45)), capuche: true,
        corps: [...ventre(clair(c, 0.6)), ...souple('queue', [...serie(8, (i) => boule(c, 0, -0.26 + (i / 7) ** 2 * 0.4, -0.3 - i * 0.065, 0.055)), boule(fonce(c, 0.45), 0, 0.18, -0.8, 0.12)])],
        tete: [...capuchon(c), ...serie(17, (i) => (i / 17) * Math.PI * 2).map((a, i) => boule(fonce(c, i % 2 ? 0.45 : 0.32), Math.sin(a) * 0.64, Math.cos(a) * 0.63 + 0.02, 0.06, [0.17, 0.17, 0.2])), ...oreillesRondes(c, '#f6b3a0')],
      }
    case 'pirate':
      return {
        ...h('rayures', 'pantalon', 'bottes', c, '#5a4030', NUIT), couvre: true, corps: [...deux((s) => [boule(NUIT, s * 0.2, -0.02, 0.02, [0.2, 0.38, 0.32])]), ...ceinture(fonce(c, 0.2), OR)],
        tete: [calotte(NUIT, [0.62, 0.66, 0.6], 1.3, 0.24, 0.03), boule(NUIT, 0, 0.36, 0.42, [0.72, 0.26, 0.09], { rx: -0.35 }), boule(NUIT, 0, 0.34, -0.45, [0.66, 0.24, 0.09], { rx: 0.35 }), anneau(OR, 0.62, 0.022, { y: 0.22, z: 0.42, rx: -0.3, t: [1.12, 0.52, 1] }, Math.PI), boule(CREME, 0, 0.42, 0.52, [0.11, 0.1, 0.06]), boule(CREME, 0, 0.33, 0.53, [0.065, 0.05, 0.05]), ...deux((s) => [perle(NUIT, s * 0.04, 0.42, 0.575, 0.027), capsule(CREME, 0.018, 0.26, { y: 0.33, z: 0.505, rz: s * 1.15 })])],
      }
    case 'astronaute': {
      const blanc = '#f1f3f8'
      return {
        ...h('pull', 'pantalon', 'bottes', blanc, blanc, c), vitre: true,
        corps: [boule('#b9c0cf', 0, 0.05, -0.36, [0.3, 0.36, 0.17]), boule('#c6ccda', 0, 0.0, 0.27, [0.17, 0.12, 0.08]), ...['#d8402f', OR, '#5fae6f'].map((q, i) => perle(q, (i - 1) * 0.085, 0.03, 0.345, 0.03)), capsule('#5b78b8', 0.014, 0.14, { y: -0.05, z: 0.345, rz: Math.PI / 2 }), ...ceinture(c, CREME, -0.24), anneau(c, 0.3, 0.06, { y: 0.35, rx: Math.PI / 2 })],
        tete: [calotte(blanc, [0.8, 0.8, 0.78], 1.95, 1.2, 0.03, -0.05), anneau(blanc, 0.66, 0.06, { y: 0.02, z: 0.38, t: [1.05, 1.08, 1] }), ...deux((s) => [boule(c, s * 0.78, 0, 0.05, [0.09, 0.14, 0.14])])],
      }
    }
    case 'pompier':
      return {
        ...h('pull', 'pantalon', 'bottes', c, NUIT, '#1d1b29'), couvre: true, corps: [...[0.06, -0.16].flatMap((y) => [...tour('#f6e27a', y, 0.04, 0.005), ...tour('#dfe3ea', y, 0.022, 0.03)]), capsule(fonce(c), 0.012, 0.36, { y: 0.02, z: 0.31 })],
        tete: [calotte(c, [0.66, 0.7, 0.66], 1.32, 0.2, 0.03), rouleau(fonce(c, 0.12), 0.78, 0.82, 0.05, { y: 0.2, z: -0.07, rx: -0.2, t: [1, 1, 1.1] }), ...serie(7, (i) => boule(fonce(c, 0.2), 0, Math.cos(0.75 - i * 0.3) * 0.7 + 0.04, Math.sin(0.75 - i * 0.3) * 0.68, [0.05, 0.07, 0.09])), boule(OR, 0, 0.42, 0.55, [0.14, 0.16, 0.05], { rx: -0.45 }), cone('#d8402f', 0.06, 0.15, { y: 0.44, z: 0.6, rx: -0.45, t: [1, 1, 0.5] })],
      }
    case 'chevalier': {
      const fer = '#b9c0cf'
      return {
        ...h('pull', 'pantalon', 'bottes', fer, fer, '#8d95a8'), capuche: true, corps: [boule(c, 0, -0.03, 0.05, [0.3, 0.4, 0.29]), ...ceinture('#8a5a36', OR), etoile(OR, 0.11, { y: 0.08, z: 0.325 }), ...deux((s) => [boule(fer, s * 0.34, 0.24, 0, [0.16, 0.13, 0.16])])],
        tete: [...capuchon(fer), calotte('#cdd3df', [0.67, 0.7, 0.66], 1.25, 0.2, 0.03), ...bordFer, ...serie(6, (i) => boule(i % 2 ? clair(c, 0.35) : c, 0, 0.78 - i * i * 0.018, 0.12 - i * 0.14, [0.09, 0.14, 0.14]))],
      }
    }
    case 'magicien':
      return {
        ...h('robelongue', 'pantalon', 'bottes', c, fonce(c), fonce(c, 0.4)), couvre: true, corps: [...cape(fonce(c, 0.2)), ...ceinture(OR, fonce(c, 0.3), -0.12), etoile(OR, 0.06, { x: -0.13, y: 0.12, z: devant(0.13, 0.12) }), etoile(OR, 0.045, { x: 0.13, y: 0.03, z: devant(0.13, 0.03) })],
        tete: [rouleau(fonce(c, 0.15), 0.84, 0.86, 0.05, { y: 0.24, z: -0.06, rx: -0.2 }), calotte(c, [0.62, 0.66, 0.6], 1.3, 0.24, 0.02), cone(c, 0.56, 0.72, { y: 0.55, z: -0.14, rx: -0.2 }), boule(c, 0.1, 0.92, -0.24, [0.14, 0.1, 0.1], { rz: -0.4 }), anneau(OR, 0.54, 0.045, { y: 0.27, z: -0.07, rx: Math.PI / 2 - 0.2 }), ...[[-0.15, 0.47, 0.27], [0.16, 0.58, 0.16], [0.02, 0.74, 0.03]].map(([x, y, z], i) => etoile(OR, 0.075 - i * 0.012, { x, y, z, rx: -0.75, rz: i * 0.4 }))],
      }
    case 'fee':
      return { ...h('robe', 'collant', 'ballerines', c, clair(c, 0.6), fonce(c)), tete: guirlande(c, coiffure === 'boucles'), corps: [...ailes(melange(c, '#c9b8ff', 0.55)), ...ceinture(fonce(c, 0.15), OR, -0.12), etoile(CREME, 0.045, { x: -0.12, y: 0.12, z: devant(0.12, 0.12) }), etoile(CREME, 0.05, { x: 0.11, y: 0.06, z: devant(0.11, 0.06) })] }
    case 'robot': {
      const fer = '#c3cad8'
      const gris = '#8d95a8'
      return {
        ...h('pull', 'pantalon', 'bottes', fer, fer, c), capuche: true,
        corps: [
          boule(c, 0, 0.02, 0.2, [0.22, 0.17, 0.15]), boule(NUIT, 0, 0.075, 0.31, [0.13, 0.055, 0.045]), ...[-0.07, 0, 0.07].map((x, i) => capsule('#8fe39a', 0.009, [0.015, 0.045, 0.025][i], { x, y: 0.075, z: 0.355 })),
          ...['#d8402f', OR, '#5fae6f'].map((q, i) => perle(q, (i - 1) * 0.085, -0.04, 0.34, 0.032)), ...ceinture(gris, OR, -0.24), ...deux((s) => [boule(c, s * 0.34, 0.24, 0, [0.15, 0.12, 0.15])]),
        ],
        tete: [
          ...capuchon(fer), ...serie(5, (i) => perle(c, Math.sin((i - 2) * 0.42) * 0.54, 0.02 + Math.cos((i - 2) * 0.42) * 0.55, 0.3, 0.045)),
          ...deux((s) => [rouleau(c, 0.17, 0.17, 0.12, { x: s * 0.64, z: -0.02, rz: Math.PI / 2 }), perle(OR, s * 0.71, 0, -0.02, 0.07), capsule(gris, 0.025, 0.24, { x: s * 0.31, y: 0.73, z: 0, rz: -s * 0.3 }), perle(s < 0 ? '#d8402f' : OR, s * 0.355, 0.89, 0, 0.085)]),
        ],
      }
    }
    case 'noel': {
      const blanc = '#fffdf8'
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, NUIT), couvre: true, corps: [boule(blanc, 0, -0.02, 0.06, [0.07, 0.4, 0.27]), ...tour(blanc, -0.3, 0.075, 0.03), ...ceinture(NUIT, OR, -0.13), ...collier(blanc, 0.075)],
        tete: [calotte(c, [0.62, 0.7, 0.6], 1.32, 0.24, 0.03), cone(c, 0.4, 0.5, { x: 0.12, y: 0.72, z: -0.18, rz: -0.5, rx: -0.2 }), boule(c, 0.36, 0.76, -0.22, [0.2, 0.12, 0.13], { rz: -0.7 }), boule(blanc, 0.55, 0.58, -0.2, 0.13), anneau(blanc, 0.6, 0.095, { y: 0.21, z: -0.045, rx: Math.PI / 2 - 0.24 })],
      }
    }
  }
  return null
}
const bordFer: Pieces = [anneau('#8d95a8', 0.63, 0.035, { y: 0.24, z: -0.045, rx: Math.PI / 2 - 0.2 }), ...deux((s) => [perle(OR, s * 0.64, 0.24, 0, 0.07), capsule('#7b8398', 0.018, 0.12, { x: s * 0.2, y: 0.44, z: 0.52, rz: Math.PI / 2 }), capsule('#7b8398', 0.018, 0.1, { x: s * 0.19, y: 0.52, z: 0.46, rz: Math.PI / 2 })])]

export function habitsDe(t: Tenue): Habits {
  const rien = { corps: [], tete: [], couvre: false, capuche: false, vitre: false, dos: false, sansCol: false }
  const deguise = costume(t.deguisement, t.cheveux.forme)
  if (deguise) return { ...rien, ...deguise, dos: ['fee', 'astronaute'].includes(t.deguisement.forme), sansCol: true }
  const { pieces, couvre } = chapeau(t.tete, t.cheveux.forme)
  return { ...rien, haut: t.haut, bas: t.bas, pieds: t.pieds, tete: pieces, couvre, dos: ['sac', 'ailes', 'fusees'].includes(t.plus.forme) || t.haut.forme === 'capuche', corps: accessoire(t.plus) }
}

/** Ce qui est sur la tête et dans le dos, et que les cheveux ne doivent pas traverser. */
export function contraintes(t: Tenue, h: Habits): Contraintes {
  const nu = t.deguisement.forme === 'rien'
  return {
    couvert: h.couvre, capuche: h.capuche, bulle: h.vitre, dos: h.dos,
    sommet: nu ? ['couronne', 'fete', 'noeud', 'oreilles', 'casque'].includes(t.tete.forme) : t.deguisement.forme === 'princesse',
    arceau: nu ? arceau(t.tete.forme, t.cheveux.forme) : null,
  }
}

export const MANCHES_COURTES = ['tshirt', 'etoile', 'coeur', 'dinosaure', 'foot', 'robe', 'robepois']
const ROBES = ['robe', 'robepois', 'robelongue']

/** Le corps habillé (sans les bras ni les jambes). */
export function corps(h: Habits, peau: string): Pieces {
  const { forme: f, couleur: c } = h.haut
  const { forme: b, couleur: cb } = h.bas
  const sur = contraste(c)
  const robe = ROBES.includes(f)
  const g: Pieces = [boule(c, 0, 0, 0, BUSTE), boule(robe ? c : cb, 0, -0.27, 0, [0.352, 0.2, 0.3]), ...en('peau', [rouleau(fonce(peau, 0.08), 0.13, 0.15, 0.16, { y: 0.42 })])]
  let col = h.sansCol ? [] : collier(f === 'pull' && c === '#2f8f7a' ? OR : sur, 0.042)

  if (f === 'rayures') g.push(...[0.24, 0.1, -0.04].flatMap((y) => tour(sur, y, 0.03, -0.012)))
  if (f === 'pois' || f === 'robepois') g.push(...pois(sur, -0.16, 0.26))
  if (f === 'etoile') g.push(etoile(luminosite(c) > 0.55 ? CREME : OR, 0.15, { y: 0.04, z: devant(0, 0.04) - 0.012 }))
  if (f === 'coeur') g.push(coeur(c === '#e85d9e' || c === '#d8402f' ? CREME : '#e85d9e', 0.13, { y: 0.05, z: devant(0, 0.05) - 0.01 }))
  if (f === 'dinosaure') {
    const d = luminosite(c) > 0.5 ? '#2f6f4a' : '#a8e07a'
    const pose = (x: number, y: number, l: number, haut: number, plus = 0) => boule(d, x, y, devant(x, y) + plus, [l, haut, 0.03])
    g.push(pose(-0.02, 0, 0.12, 0.085), pose(0.11, 0.12, 0.075, 0.06), pose(0.07, 0.06, 0.04, 0.08), pose(-0.14, 0.03, 0.08, 0.035), pose(-0.06, -0.09, 0.03, 0.06), pose(0.045, -0.09, 0.03, 0.06), ...[-0.08, -0.01, 0.05].map((x) => cone(OR, 0.03, 0.07, { x, y: 0.1, z: devant(x, 0.1) + 0.015 })), perle(CREME, 0.13, 0.135, devant(0.13, 0.135) + 0.03, 0.014))
  }
  if (f === 'foot') g.push(...tour(sur, 0.2, 0.026, -0.006), capsule(sur, 0.026, 0.13, { y: 0.08, z: devant(0, 0.08) + 0.004, rz: Math.PI / 2 }), capsule(sur, 0.026, 0.19, { x: 0.025, y: -0.02, z: devant(0, -0.02) + 0.004, rz: -0.42 }))
  if (f === 'capuche') {
    const q = fonce(c, 0.18)
    g.push(boule(q, 0, -0.13, 0.17, [0.2, 0.12, 0.155]))
    col = [anneau(q, 0.22, 0.085, { y: 0.35, z: -0.03, rx: Math.PI / 2 - 0.25 }), boule(q, 0, 0.27, -0.27, [0.24, 0.17, 0.13]), ...deux((s) => [capsule(sur, 0.012, 0.15, { x: s * 0.06, y: 0.16, z: devant(0.06, 0.16) + 0.012, rx: -0.25 })])]
  }
  if (f === 'veste') {
    g.push(boule(sur, 0, 0, 0.055, [0.1, 0.42, 0.27]), ...deux((s) => [capsule(fonce(c), 0.014, 0.11, { x: s * 0.2, y: -0.14, z: devant(0.2, -0.14) + 0.008, rz: Math.PI / 2 })]), ...[0.16, 0.03, -0.1].map((y) => perle(OR, -0.13, y, devant(0.13, y) + 0.01, 0.022)))
    col = [...collier(fonce(c, 0.18), 0.05), ...deux((s) => [boule(fonce(c, 0.18), s * 0.12, 0.25, 0.25, [0.09, 0.05, 0.035], { rz: s * 0.7 })])]
  }
  if (b === 'jupe' && !robe) g.push(anneau(fonce(cb, 0.16), 0.335, 0.026, { y: -0.21, rx: Math.PI / 2, t: [1, 0.88, 1] }), ...souple('jupe', [pan(cb, 0.33, 0.49, 0.3, { y: -0.35, t: [1, 1, 0.88] }), ...serie(10, (i) => i * 0.628).map((a) => capsule(fonce(cb, 0.12), 0.011, 0.25, { x: Math.sin(a) * 0.418, y: -0.36, z: Math.cos(a) * 0.37, rx: -Math.cos(a) * 0.44, rz: Math.sin(a) * 0.48 }))]))
  if (b === 'salopette' && !robe) g.push(boule(cb, 0, 0.02, 0.09, [0.2, 0.2, 0.275]), boule(clair(cb, 0.2), 0, 0.03, 0.325, [0.095, 0.075, 0.05]), ...tour(cb, -0.15, 0.05, 0), ...deux((s) => [anneau(cb, 0.24, 0.034, { x: s * 0.16, y: 0.1, ry: Math.PI / 2, t: [1.28, 1.13, 1] }), perle(OR, s * 0.15, 0.17, 0.29, 0.034)]))
  if (robe) {
    const longue = f === 'robelongue'
    const [haut, bas] = longue ? [0.58, 0.6] : [0.4, 0.5]
    g.push(...souple('jupe', [pan(c, 0.33, bas, haut, { y: -0.16 - haut / 2, t: [1, 1, 0.88] }), anneau(longue ? clair(c, 0.5) : fonce(c, 0.14), bas, 0.028, { y: -0.16 - haut, rx: Math.PI / 2, t: [1, 0.88, 1] })]))
    if (f === 'robepois') g.push(...souple('jupe', serie(18, (i) => i).map((i) => {
      const [a, k] = [i * 0.698 + (i > 8 ? 0.35 : 0), i > 8 ? 0.72 : 0.35]
      const r = 0.33 + (bas - 0.33) * k
      return perle(sur, Math.sin(a) * r, -0.16 - haut * k, Math.cos(a) * r * 0.88, 0.044)
    })))
  }
  return [...g, ...col, ...h.corps]
}

/** Un bras, accroché à l'épaule (y = 0) et qui pend. */
export function bras(h: Habits, peau: string): Pieces {
  const { forme, couleur: c } = h.haut
  // La main, avec son petit pouce.
  const main = en('peau', [boule(peau, 0, -0.37, 0.01, [0.1, 0.105, 0.1]), boule(peau, 0, -0.35, 0.095, [0.04, 0.06, 0.04], { rx: 0.35 })])
  if (MANCHES_COURTES.includes(forme)) return [...en('peau', [capsule(peau, 0.08, 0.2, { y: -0.2 })]), anneau(fonce(c, 0.12), 0.106, 0.016, { y: -0.115, rx: Math.PI / 2 }), capsule(c, 0.118, 0.06, { y: -0.06 }), ...main]
  const g = [capsule(c, 0.105, 0.2, { y: -0.14 }), ...main, anneau(forme === 'rayures' || forme === 'pois' ? contraste(c) : fonce(c, 0.12), 0.092, 0.024, { y: -0.285, rx: Math.PI / 2 })]
  if (forme === 'rayures') g.push(...[-0.06, -0.17].map((y) => anneau(contraste(c), 0.092, 0.024, { y, rx: Math.PI / 2 })))
  return g
}

/** Une jambe, accrochée à la hanche (y = 0) ; le sol est à y = -0,5. */
export function jambe(h: Habits, peau: string, cote: number): Pieces {
  const { forme: f, couleur: c } = h.bas
  const nue = f === 'short' || f === 'jupe'
  const g: Pieces = en(nue ? 'peau' : 'habit', [capsule(nue ? peau : c, nue ? 0.098 : 0.122, 0.22, { y: -0.2 })])
  if (f === 'short') g.push(rouleau(c, 0.14, 0.155, 0.2, { y: -0.1 }))
  if (f === 'jogging') g.push(capsule(contraste(c), 0.02, 0.2, { x: cote * 0.115, y: -0.19 }), anneau(fonce(c, 0.2), 0.108, 0.026, { y: -0.32, rx: Math.PI / 2 }))
  if (f === 'salopette') g.push(anneau(clair(c, 0.35), 0.112, 0.03, { y: -0.31, rx: Math.PI / 2 }))
  if (f === 'collant') g.push(...[-0.12, -0.21, -0.3].map((y) => anneau(contraste(c), 0.108, 0.022, { y, rx: Math.PI / 2 })))

  const { forme: p, couleur: k } = h.pieds
  const pied = (x: number, y: number, z: number) => boule(k, 0, -0.41, 0.06, [x, y, z])
  const chausser = (...x: Pieces) => g.push(...en(p === 'lapins' ? 'tissu' : 'cuir', x))
  if (p === 'baskets') chausser(pied(0.15, 0.1, 0.21), boule(contraste(k), 0, -0.465, 0.06, [0.158, 0.04, 0.22]), ...[0.08, 0.14].map((z) => capsule(contraste(k), 0.013, 0.09, { y: -0.31 - (z - 0.08) * 0.35, z: z + 0.02, rz: Math.PI / 2 })))
  else if (p === 'bottes') chausser(pied(0.15, 0.1, 0.205), rouleau(k, 0.142, 0.135, 0.2, { y: -0.32 }), anneau(clair(k, 0.35), 0.138, 0.034, { y: -0.215, rx: Math.PI / 2 }))
  else if (p === 'ballerines') chausser(boule(nue ? peau : c, 0, -0.38, 0.03, [0.1, 0.08, 0.13]), boule(k, 0, -0.435, 0.06, [0.14, 0.065, 0.2]), perle(clair(k, 0.6), 0, -0.375, 0.19, 0.036))
  else if (p === 'lapins') chausser(pied(0.165, 0.11, 0.23), ...deux((s) => [boule(k, s * 0.07, -0.25, 0.1, [0.042, 0.11, 0.03], { rz: -s * 0.25 }), boule('#f6b3cd', s * 0.07, -0.25, 0.125, [0.022, 0.075, 0.016], { rz: -s * 0.25 }), perle(NUIT, s * 0.055, -0.375, 0.26, 0.02)]), perle('#e8687f', 0, -0.41, 0.29, 0.023))
  else chausser(pied(0.147, 0.1, 0.2))
  return g
}

export { TETE }
