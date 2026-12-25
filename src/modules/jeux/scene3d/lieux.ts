import { CapsuleGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Decor } from '../course3d/decors'
import { piece, souder, type Place } from '../course3d/outils'

/*
 * Des lieux en plus pour le grand saut : les dinosaures, le désert et la lune.
 * Mêmes tailles que dans decors.ts (une maison fait environ 4 de large), posés sur y = 0, de face vers +z.
 */

export const LIEUX: Record<'dinos' | 'desert' | 'lune', Decor> = {
  dinos: {
    cielHaut: '#3fa7d6', cielBas: '#fff0c4', sol: '#5fb04a', collines: '#5da583', nuages: '#fff8e6', soleil: '#fff0a6',
    lumiere: '#ffeec4', force: 2.1, ambiance: '#d3f0dc', forceAmbiance: 1.1, montagnes: 1.3, immeubles: 0, neige: 0, nuit: 0,
    pres: ['fougere', 'fougere', 'oeufs', 'arbreGeant', 'fougere'],
    loin: ['longcou', 'longcou', 'tyrannosaure', 'stegosaure', 'arbreGeant', 'arbreGeant', 'arbreGeant', 'fougere'],
  },
  desert: {
    cielHaut: '#3b9be6', cielBas: '#ffe3b0', sol: '#eec27a', collines: '#dd9a5e', nuages: '#fffaf0', soleil: '#fff4b8',
    lumiere: '#ffe9bf', force: 2.25, ambiance: '#ffe6c4', forceAmbiance: 1.05, montagnes: 0.8, immeubles: 0, neige: 0, nuit: 0,
    pres: ['cruches', 'rocheRouge', 'palmier', 'cruches'],
    loin: ['pyramide', 'pyramide', 'chameau', 'chameau', 'palmier', 'palmier', 'rocheRouge', 'tenteDesert'],
  },
  lune: {
    cielHaut: '#0c0d2e', cielBas: '#3a3a78', sol: '#c3c6d8', collines: '#7a7da3', nuages: '#4b4d86', soleil: '#cfe4ff',
    lumiere: '#eef2ff', force: 2, ambiance: '#a9b0e6', forceAmbiance: 1.2, montagnes: 0.9, immeubles: 0, neige: 0, nuit: 1,
    pres: ['drapeau', 'astronaute', 'antenne', 'antenne'],
    loin: ['fuseePosee', 'dome', 'dome', 'soucoupePosee', 'astronaute', 'caillouLune', 'caillouLune'],
  },
}

const bille = new SphereGeometry(1, 20, 14)
const tube = (haut: number, bas: number, h: number, cotes = 14) => new CylinderGeometry(haut, bas, h, cotes)
const cone = (r: number, h: number, cotes = 14) => new ConeGeometry(r, h, cotes)
const ronde = (l: number, h: number, p: number, r = 0.08) => new RoundedBoxGeometry(l, h, p, 2, r)
const gelule = (r: number, h: number) => new CapsuleGeometry(r, h, 5, 14)
const rond = (c: string, x: number, y: number, z: number, t: Place['t'], rz = 0) => piece(bille, c, { x, y, z, t, rz })
const oeil = (x: number, y: number, z: number, t = 0.13) => [rond('#ffffff', x, y, z, t), rond('#22201f', x - t * 0.3, y, z + t * 0.62, t * 0.6), rond('#ffffff', x - t * 0.1, y + t * 0.35, z + t * 1.08, t * 0.2)]

function caillou(bosses: number): BufferGeometry {
  const g = new IcosahedronGeometry(1, 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const f = 1 + bosses * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 - y * 4)
    p.setXYZ(i, x * f, y * f, z * f)
  }
  g.computeVertexNormals()
  return g
}

/** Un dinosaure au long cou, tourné vers la gauche. */
function longcou(c: string, ventre: string): BufferGeometry {
  const p = [rond(c, 0, 2.6, 0, [2, 1.3, 1.15]), rond(ventre, -0.1, 2.2, 0.12, [1.7, 1, 1.08])]
  for (let i = 0; i < 12; i++) {
    const k = i / 11
    p.push(rond(c, -1.5 - Math.sin(k * 1.5) * 1.5, 3 + k * 3.6, 0, 0.72 - k * 0.32))
  }
  for (let i = 0; i < 10; i++) {
    const k = i / 9
    p.push(rond(c, 1.6 + k * 3, 2.5 - k * 1.9 + k * k * 0.5, 0, 0.75 * (1 - k) + 0.1))
  }
  p.push(rond(c, -3.35, 6.75, 0, [0.72, 0.5, 0.5]), rond(ventre, -3.7, 6.62, 0, [0.45, 0.32, 0.42]), ...oeil(-3.3, 6.95, 0.42, 0.14), rond('#ff9aa8', -3.3, 6.62, 0.45, [0.13, 0.08, 0.05]))
  for (const x of [-1.05, 1.05]) for (const z of [-0.6, 0.6]) p.push(piece(tube(0.42, 0.46, 2), c, { x, y: 1, z }), rond(ventre, x - 0.1, 0.12, z, [0.5, 0.16, 0.48]))
  for (let i = 0; i < 7; i++) p.push(rond(ventre, -1.1 + i * 0.4, 3.55 - Math.abs(i - 3) * 0.1, 0.7, [0.15, 0.13, 0.14]))
  return souder(p)
}

/** Un tyrannosaure rigolo, tourné vers la gauche. */
function tyrannosaure(): BufferGeometry {
  const [c, ventre] = ['#e58a3c', '#ffd9a0']
  const p = [rond(c, 0, 2.3, 0, [1.15, 1.35, 0.95], 0.35), rond(ventre, -0.35, 2.2, 0.12, [0.95, 1.1, 0.88], 0.35), rond(c, -0.9, 4.1, 0, [1.15, 0.85, 0.8]), rond(c, -1.75, 3.85, 0, [0.85, 0.52, 0.68]), rond(ventre, -1.55, 3.5, 0, [0.85, 0.3, 0.6])]
  for (let i = 0; i < 9; i++) {
    const k = i / 8
    p.push(rond(c, 0.8 + k * 2.4, 1.9 - k * 1 + k * k * 0.5, 0, 0.72 * (1 - k) + 0.1))
  }
  for (let i = 0; i < 6; i++) p.push(piece(cone(0.075, 0.2, 6), '#ffffff', { x: -2.4 + i * 0.24, y: 3.55, z: 0.44 + i * 0.03, rx: Math.PI }))
  p.push(...oeil(-1.05, 4.5, 0.66, 0.2), rond('#a85a1f', -2.45, 4.1, 0.25, 0.06))
  for (const z of [-0.6, 0.6]) p.push(rond(c, 0.25, 1.4, z, [0.62, 0.85, 0.42]), piece(tube(0.24, 0.28, 0.9), c, { x: 0.2, y: 0.55, z }), rond(c, -0.08, 0.14, z, [0.6, 0.18, 0.36]), piece(gelule(0.13, 0.5), c, { x: -1.1, y: 2.7, z: z * 1.1, rz: 1.1 }))
  for (let i = 0; i < 7; i++) p.push(piece(cone(0.17, 0.42, 8), '#b8541d', { x: -0.3 + i * 0.42, y: 4.75 - i * 0.48 + (i > 3 ? (i - 3) * 0.16 : 0), rz: -0.8 }))
  return souder(p)
}

/** Un stégosaure et ses grandes plaques. */
function stegosaure(): BufferGeometry {
  const [c, ventre] = ['#5e8fd6', '#bcd6ff']
  const p = [rond(c, 0, 1.7, 0, [1.9, 1.15, 0.95]), rond(ventre, -0.1, 1.35, 0.1, [1.6, 0.85, 0.9]), rond(c, -2, 1.25, 0, [0.75, 0.5, 0.5]), rond(ventre, -2.4, 1.15, 0, [0.4, 0.32, 0.4]), ...oeil(-2.1, 1.5, 0.4, 0.13)]
  for (let i = 0; i < 7; i++) p.push(rond(c, 1.6 + i * 0.3, 1.5 - i * 0.08, 0, 0.6 - i * 0.075))
  for (let i = 0; i < 7; i++) {
    const h = 0.5 + Math.sin((i / 6) * Math.PI) * 0.55
    p.push(piece(new CylinderGeometry(0.75, 0.75, 0.16, 5), i % 2 ? '#ff8f6b' : '#ffb35c', { x: -1.35 + i * 0.5, y: 2.35 + h * 0.8, z: i % 2 ? 0.18 : -0.18, rx: Math.PI / 2, t: [h * 0.75, 1, h] }))
  }
  for (const s of [-0.5, 0.5]) p.push(piece(cone(0.1, 0.8, 8), '#fff3dc', { x: 3.4, y: 1.4, z: s * 0.4, rz: -0.8, rx: s }))
  for (const x of [-0.95, 0.95]) for (const z of [-0.5, 0.5]) p.push(piece(tube(0.32, 0.36, 1.1), c, { x, y: 0.55, z }))
  return souder(p)
}

function fougere(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698
    for (let k = 0; k < 5; k++) p.push(piece(bille, (i + k) % 2 ? '#3fae52' : '#66c95a', { x: Math.cos(a) * (0.2 + k * 0.3), y: 0.35 + Math.sin(k * 0.62) * 0.95, z: Math.sin(a) * (0.2 + k * 0.3), ry: -a, rz: 0.75 - k * 0.38, t: [0.27, 0.06, 0.25 - k * 0.035] }))
  }
  return souder(p)
}

function arbreGeant(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let k = 0; k < 9; k++) p.push(piece(tube(0.4 - k * 0.018, 0.5 - k * 0.018, 0.85), k % 2 ? '#8a5f3c' : '#7a5232', { y: 0.4 + k * 0.78, x: Math.sin(k * 0.3) * 0.25 }))
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698
    for (let k = 0; k < 4; k++) p.push(piece(bille, i % 2 ? '#3a9c4c' : '#58bd55', { x: 0.2 + Math.cos(a) * (0.5 + k * 0.75), y: 7.5 + Math.sin(k * 0.8) * 0.5 - k * k * 0.12, z: Math.sin(a) * (0.5 + k * 0.75), ry: -a, rz: 0.35 - k * 0.32, t: [0.62, 0.11, 0.42 - k * 0.07] }))
  }
  return souder(p)
}

/** Un nid et ses gros œufs tachetés. */
function oeufs(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let i = 0; i < 16; i++) p.push(piece(gelule(0.1, 0.9), i % 2 ? '#a87b45' : '#c79a5c', { x: Math.cos(i * 0.393) * 0.95, y: 0.16 + (i % 3) * 0.09, z: Math.sin(i * 0.393) * 0.75, ry: -i * 0.393 + 1.4, rz: 1.57 }))
  ;[['#fff3dc', -0.4, 0.05], ['#cfeee0', 0.38, 0.1], ['#ffe0d0', 0, -0.35]].forEach(([c, x, z], i) => {
    p.push(rond(c as string, x as number, 0.68, z as number, [0.36, 0.5, 0.36], (i - 1) * 0.15))
    for (let k = 0; k < 4; k++) p.push(rond('#58b98a', (x as number) + Math.sin(k * 1.9) * 0.2, 0.55 + k * 0.13, (z as number) + 0.28, [0.07, 0.07, 0.05]))
  })
  return souder(p)
}

/** Une pyramide en pierres, avec sa pointe dorée. */
function pyramide(): BufferGeometry {
  const p: BufferGeometry[] = []
  const n = 11
  for (let i = 0; i < n; i++) p.push(piece(ronde(9.6 - i * 0.82, 0.62, 9.6 - i * 0.82, 0.05), ['#e6bc72', '#dcae62', '#efc880'][i % 3], { y: 0.3 + i * 0.6 }))
  p.push(piece(cone(0.8, 1, 4), '#ffd23f', { y: 7.1, ry: Math.PI / 4 }), piece(ronde(1.5, 1.7, 0.5, 0.05), '#c08d47', { y: 0.85, z: 4.75 }), piece(ronde(0.9, 1.25, 0.5, 0.05), '#5a3a1c', { y: 0.65, z: 4.82 }))
  return souder(p)
}

function chameau(): BufferGeometry {
  const c = '#d9a05b'
  const p = [rond(c, 0, 1.95, 0, [1.25, 0.65, 0.55]), rond(c, -0.42, 2.6, 0, [0.42, 0.5, 0.36]), rond(c, 0.5, 2.6, 0, [0.42, 0.5, 0.36]), piece(ronde(0.6, 0.7, 1.14, 0.15), '#e8506a', { x: 0.04, y: 2.25 }), piece(ronde(0.62, 0.14, 1.16, 0.04), '#ffd23f', { x: 0.04, y: 1.98 })]
  for (let i = 0; i < 6; i++) p.push(rond(c, -1.15 - Math.sin(i * 0.32) * 0.55, 1.95 + i * 0.27, 0, 0.27 - i * 0.012))
  p.push(rond(c, -1.95, 3.4, 0, [0.46, 0.27, 0.26]), rond('#f0c88e', -2.25, 3.3, 0, [0.22, 0.19, 0.23]), ...oeil(-1.9, 3.56, 0.2, 0.09), rond(c, -1.6, 3.7, 0.16, [0.07, 0.15, 0.06]), rond(c, -1.6, 3.7, -0.16, [0.07, 0.15, 0.06]))
  for (const x of [-0.75, 0.8]) for (const z of [-0.3, 0.3]) p.push(piece(tube(0.13, 0.12, 1.6), c, { x, y: 0.8, z }), rond('#a8743a', x, 0.08, z, [0.18, 0.1, 0.17]))
  p.push(piece(tube(0.04, 0.05, 0.8), c, { x: 1.3, y: 1.75, rz: 0.3 }), rond('#8a5a2c', 1.42, 1.35, 0, 0.11))
  return souder(p)
}

function rocheRouge(): BufferGeometry {
  const p: BufferGeometry[] = []
  const g = caillou(0.1)
  for (let i = 0; i < 5; i++) p.push(piece(g, ['#c8683c', '#dc8450', '#b5562f'][i % 3], { x: Math.sin(i) * 0.12, y: 0.35 + i * 0.62, ry: i * 1.3, t: [1.35 - i * 0.13 + (i === 4 ? 0.35 : 0), 0.42, 1.1 - i * 0.1] }))
  p.push(piece(g, '#dc8450', { x: 1.5, y: 0.3, z: 0.5, t: 0.45 }))
  return souder(p)
}

function tente(): BufferGeometry {
  return souder([
    piece(cone(2.3, 1.7, 8), '#fff3dc', { y: 2.75 }, 1, ['#e8506a', 8]), piece(tube(2.1, 2.2, 1.9, 24), '#fff3dc', { y: 0.95 }, 1, ['#e8506a', 16]),
    piece(ronde(0.95, 1.5, 0.3, 0.1), '#7a3a2a', { y: 0.75, z: 2.05 }), piece(tube(0.05, 0.05, 0.9), '#8d5a33', { y: 3.9 }), rond('#ffd23f', 0, 4.4, 0, 0.16),
  ])
}

const cruches = () =>
  souder([['#c9693c', -0.5, 0.55], ['#e39a55', 0.45, 0.42], ['#5aa9a0', 0, 0.35]].flatMap(([c, x, t], i) => {
    const [k, r, z] = [c as string, t as number, i === 2 ? 0.75 : 0]
    return [rond(k, x as number, r * 1.05, z, [r, r * 1.1, r]), piece(tube(r * 0.42, r * 0.5, r * 0.6), k, { x: x as number, y: r * 2.3, z }), piece(new TorusGeometry(r * 0.44, r * 0.12, 8, 18), '#fff3dc', { x: x as number, y: r * 2.6, z, rx: Math.PI / 2 }), piece(new TorusGeometry(r * 0.97, r * 0.06, 6, 24), '#fff3dc', { x: x as number, y: r * 1.2, z, rx: Math.PI / 2 })]
  }))

function fuseePosee(): BufferGeometry {
  const p = [piece(gelule(1.05, 3), '#ffffff', { y: 3.7 }), piece(cone(0.98, 1.6, 24), '#e8506a', { y: 6.5 }), piece(tube(1.07, 1.07, 0.4, 24), '#e8506a', { y: 2.5 }), piece(tube(0.55, 0.85, 0.6, 20), '#5a6484', { y: 1 })]
  p.push(piece(new TorusGeometry(0.5, 0.12, 10, 24), '#ffd23f', { y: 4.6, z: 0.98 }), rond('#8fdcff', 0, 4.6, 0.92, [0.46, 0.46, 0.16]), rond('#ffffff', -0.15, 4.75, 1.07, [0.1, 0.13, 0.03]))
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.52
    p.push(piece(ronde(1.3, 2, 0.2, 0.09), '#e8506a', { x: Math.cos(a) * 1.25, y: 1.4, z: Math.sin(a) * 1.25, ry: -a, rz: 0.35 }))
  }
  return souder(p)
}

/** Une maison de verre pour habiter sur la lune, avec des plantes dedans. */
function dome(): BufferGeometry {
  const p = [piece(new SphereGeometry(2.2, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#9fe3ff', { y: 0.5 }), piece(tube(2.35, 2.5, 0.6, 32), '#ffffff', { y: 0.3 }), piece(ronde(1.3, 1.6, 1.4, 0.3), '#ffffff', { y: 0.8, z: 2.2 }), piece(ronde(0.8, 1.15, 0.2, 0.09), '#5a6484', { y: 0.7, z: 2.86 }), rond('#6cf08a', 0, 1.45, 2.9, 0.09)]
  for (let i = 0; i < 6; i++) p.push(piece(new TorusGeometry(2.22, 0.05, 6, 30, Math.PI), '#ffffff', { y: 0.5, ry: i * 0.524 }))
  for (const x of [-1.6, 1.6]) p.push(rond('#ffe9a8', x, 0.35, 1.95, 0.16))
  p.push(piece(tube(0.04, 0.04, 1.4), '#c9cede', { y: 3.3 }), piece(new SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, 1.2), '#ffffff', { y: 4, rx: 2.4 }), rond('#ff5c7a', 0, 4.1, 0.1, 0.1))
  return souder(p)
}

function soucoupePosee(): BufferGeometry {
  const p = [rond('#b9c2e6', 0, 1.5, 0, [2.4, 0.5, 2.4]), rond('#8d98cc', 0, 1.25, 0, [1.5, 0.4, 1.5]), rond('#8ff0c0', 0, 1.9, 0, [1.05, 0.95, 1.05]), rond('#4fbf6e', 0, 2.1, 0.62, [0.4, 0.45, 0.4]), ...oeil(-0.14, 2.2, 0.98, 0.13), ...oeil(0.18, 2.2, 0.98, 0.13)]
  for (let i = 0; i < 10; i++) p.push(piece(bille, ['#ffe14d', '#ff5cc8', '#5ce1ff'][i % 3], { x: Math.cos(i * 0.628) * 2.1, y: 1.6, z: Math.sin(i * 0.628) * 2.1, t: 0.17 }, 1.6))
  for (let i = 0; i < 3; i++) p.push(piece(tube(0.07, 0.07, 1.3), '#5a6484', { x: Math.cos(i * 2.094 + 0.5) * 1.3, y: 0.6, z: Math.sin(i * 2.094 + 0.5) * 1.3 }), rond('#5a6484', Math.cos(i * 2.094 + 0.5) * 1.3, 0.06, Math.sin(i * 2.094 + 0.5) * 1.3, [0.25, 0.08, 0.25]))
  return souder(p)
}

/** Un astronaute qui fait coucou. */
function astronaute(): BufferGeometry {
  const p = [piece(gelule(0.5, 0.55), '#ffffff', { y: 1.3 }), rond('#ffffff', 0, 2.4, 0, 0.58), rond('#2b3a6e', 0, 2.42, 0.22, [0.45, 0.37, 0.4]), rond('#9fd0ff', -0.16, 2.55, 0.58, [0.1, 0.07, 0.03]), piece(ronde(0.9, 1.05, 0.42, 0.14), '#d5dbec', { y: 1.5, z: -0.5 }), piece(ronde(0.46, 0.32, 0.12, 0.04), '#5cc8ff', { y: 1.45, z: 0.5 }), rond('#ff5c7a', -0.1, 1.45, 0.57, 0.05), rond('#ffe14d', 0.1, 1.45, 0.57, 0.05)]
  for (const x of [-0.26, 0.26]) p.push(piece(gelule(0.21, 0.4), '#ffffff', { x, y: 0.5 }), rond('#e8506a', x, 0.14, 0.06, [0.25, 0.15, 0.33]))
  p.push(piece(gelule(0.17, 0.55), '#ffffff', { x: -0.62, y: 1.35, rz: -0.35 }), rond('#e8506a', -0.8, 0.95, 0, 0.19), piece(gelule(0.17, 0.55), '#ffffff', { x: 0.7, y: 2, rz: -0.6 }), rond('#e8506a', 0.98, 2.42, 0, 0.19))
  return souder(p)
}

const drapeau = () => souder([piece(tube(0.05, 0.05, 3), '#e6e9f5', { y: 1.5 }), piece(ronde(1.5, 0.95, 0.06, 0.03), '#ff5c9a', { x: 0.78, y: 2.45 }), rond('#ffe14d', 0.78, 2.45, 0.04, [0.25, 0.25, 0.04]), rond('#ffffff', 0, 3.05, 0, 0.1)])
/** Une antenne qui clignote de toutes les couleurs. */
const antenne = () => souder([piece(tube(0.07, 0.11, 2.6), '#e6e9f5', { y: 1.3 }), piece(new SphereGeometry(0.8, 24, 8, 0, Math.PI * 2, 0, 1.15), '#ffffff', { x: 0.1, y: 3.25, rx: 2.3, rz: 0.3 }), rond('#ff5cc8', 0.05, 3.2, 0.35, 0.14), piece(ronde(1, 0.7, 0.7, 0.12), '#7f8fd6', { y: 0.35 }), rond('#6cf08a', -0.22, 0.42, 0.36, 0.08), rond('#ffe14d', 0.05, 0.42, 0.36, 0.08), rond('#ff5c7a', 0.32, 0.42, 0.36, 0.08)])
const caillouLune = () => {
  const g = caillou(0.12)
  return souder([piece(g, '#b4b8cd', { y: 0.45, t: [1.15, 0.75, 0.95] }), piece(g, '#9a9fb8', { x: 1.2, y: 0.25, z: 0.4, ry: 2, t: 0.45 }), rond('#8b90ab', -0.2, 1, 0.55, [0.25, 0.17, 0.12]), rond('#8b90ab', 0.35, 0.65, 0.82, [0.16, 0.16, 0.08])])
}

export const FABRIQUES_LIEUX: Record<string, (() => BufferGeometry)[]> = {
  longcou: [() => longcou('#5fb87a', '#c9efc0'), () => longcou('#8b7be0', '#d9d0ff')],
  tyrannosaure: [tyrannosaure], stegosaure: [stegosaure], fougere: [fougere], arbreGeant: [arbreGeant], oeufs: [oeufs],
  pyramide: [pyramide], chameau: [chameau], rocheRouge: [rocheRouge], tenteDesert: [tente], cruches: [cruches],
  fuseePosee: [fuseePosee], dome: [dome], soucoupePosee: [soucoupePosee], astronaute: [astronaute], drapeau: [drapeau], caillouLune: [caillouLune], antenne: [antenne],
}
