import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { piece, souder } from './outils'

/*
 * Les objets des paysages : champs, pôle Nord, village du Père Noël, volcan, château, pays des bonbons.
 * Tous sont posés sur y = 0 et regardent vers nous (z positif). La liste est en bas du fichier ;
 * decors.ts dit dans quel paysage chacun apparaît.
 */

const boite = (l: number, h: number, p: number) => new BoxGeometry(l, h, p)
const ronde = (l: number, h: number, p: number, r = 0.08) => new RoundedBoxGeometry(l, h, p, 2, r)
const tube = (haut: number, bas: number, h: number, cotes = 12) => new CylinderGeometry(haut, bas, h, cotes)
const cone = (r: number, h: number, cotes = 12) => new ConeGeometry(r, h, cotes)
const anneau = (r: number, e: number) => new TorusGeometry(r, e, 10, 24)
const boule = new IcosahedronGeometry(1, 2)
const caillou = new IcosahedronGeometry(1, 1)
const cristal = new IcosahedronGeometry(1, 0)
const NOIR = '#22201f'

/** Un toit à deux pentes, posé sur y = 0. */
function toit(l: number, h: number, p: number): BufferGeometry {
  const s = new Shape()
  s.moveTo(-l / 2, 0)
  s.lineTo(l / 2, 0)
  s.lineTo(0, h)
  s.closePath()
  const g = new ExtrudeGeometry(s, { depth: p, bevelEnabled: false })
  g.translate(0, 0, -p / 2)
  return g
}

/** Deux yeux noirs, écartés de `e`. */
function yeux(e: number, y: number, z: number, t: number): BufferGeometry[] {
  return [-e, e].map((x) => piece(boule, NOIR, { x, y, z, t }))
}

/** Un sucre d'orge ou un poteau : des tranches de deux couleurs empilées. */
function rayures(r: number, h: number, n: number, c1: string, c2: string, x = 0, z = 0): BufferGeometry[] {
  return Array.from({ length: n }, (_, k) => piece(tube(r, r, h / n), k % 2 ? c2 : c1, { x, z, y: (k + 0.5) * (h / n) }))
}

// --- Les champs ---

function tournesols(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let k = 0; k < 7; k++) {
    const x = ((k % 4) - 1.5) * 1.05 + (k > 3 ? 0.5 : 0)
    const z = k > 3 ? -0.9 : 0.3
    const h = 1.9 + ((k * 5) % 3) * 0.3
    p.push(piece(tube(0.06, 0.08, h, 6), '#4d9a3c', { x, y: h / 2, z }))
    p.push(piece(caillou, '#5cb548', { x: x + 0.25, y: h * 0.45, z, rz: 0.5, t: [0.34, 0.06, 0.16] }), piece(caillou, '#5cb548', { x: x - 0.25, y: h * 0.6, z, rz: -0.5, t: [0.34, 0.06, 0.16] }))
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      p.push(piece(cristal, i % 2 ? '#ffc91a' : '#ffdc3d', { x: x + Math.cos(a) * 0.42, y: h + Math.sin(a) * 0.42, z: z + 0.08, rz: a, t: [0.26, 0.14, 0.05] }))
    }
    p.push(piece(boule, '#6b4020', { x, y: h, z: z + 0.1, t: [0.32, 0.32, 0.12] }))
  }
  return souder(p)
}

function ble(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) {
      const x = -1.8 + i * 0.6 + ((j * 7) % 3) * 0.1
      const z = -1.8 + j * 0.6 + ((i * 5) % 3) * 0.1
      const h = 1.05 + ((i * 3 + j * 5) % 4) * 0.08
      const rz = (((i + j * 2) % 5) - 2) * 0.05
      p.push(piece(tube(0.03, 0.04, h, 4), '#d9a93a', { x, y: h / 2, z, rz }), piece(cristal, (i + j) % 2 ? '#f2c94f' : '#e6b53c', { x, y: h + 0.12, z, rz, t: [0.09, 0.26, 0.09] }))
    }
  }
  return souder(p)
}

function epouvantail(): BufferGeometry {
  const p = [
    piece(tube(0.08, 0.08, 2.6, 8), '#8a5a34', { y: 1.3 }),
    piece(tube(0.07, 0.07, 2.6, 8), '#8a5a34', { y: 1.95, rz: Math.PI / 2 }),
    piece(ronde(0.95, 1.1, 0.45, 0.15), '#3f7fd0', { y: 1.65 }),
    piece(ronde(0.22, 0.24, 0.08, 0.03), '#ffcf3d', { x: 0.2, y: 1.5, z: 0.23 }),
    piece(boule, '#f0cf94', { y: 2.65, t: 0.42 }),
    piece(tube(0.8, 0.8, 0.07, 18), '#c98d3c', { y: 2.92 }),
    piece(cone(0.45, 0.65, 14), '#d99b45', { y: 3.25 }),
    piece(anneau(0.42, 0.05), '#e8506a', { y: 3.0, rx: Math.PI / 2 }),
    piece(cone(0.07, 0.3, 8), '#ff8a2a', { y: 2.62, z: 0.52, rx: Math.PI / 2 }),
    ...yeux(0.15, 2.74, 0.37, 0.06),
  ]
  for (const c of [-1, 1]) p.push(piece(tube(0.17, 0.2, 0.75, 10), '#3f7fd0', { x: c * 0.75, y: 1.95, rz: Math.PI / 2 }), piece(caillou, '#ffd65c', { x: c * 1.25, y: 1.95, t: [0.24, 0.16, 0.16] }))
  return souder(p)
}

function tracteur(): BufferGeometry {
  const p = [
    piece(ronde(1.9, 0.75, 0.95, 0.15), '#e0452f', { x: -0.75, y: 1.15 }),
    piece(ronde(1.1, 0.6, 1.2, 0.1), '#c93a27', { x: 0.7, y: 1.1 }),
    piece(ronde(1.15, 1.1, 1.05, 0.08), '#a9dcf5', { x: 0.7, y: 1.95 }),
    piece(ronde(1.4, 0.14, 1.35, 0.06), '#e0452f', { x: 0.7, y: 2.56 }),
    piece(tube(0.07, 0.07, 0.9, 8), '#3a3d48', { x: -1.2, y: 1.9 }),
    piece(boule, '#fff3b8', { x: -1.7, y: 1.25, z: 0.3, t: 0.13 }),
  ]
  for (const z of [-0.72, 0.72]) {
    p.push(piece(tube(0.92, 0.92, 0.38, 24), '#2a2b31', { x: 0.8, y: 0.92, z, rx: Math.PI / 2 }), piece(tube(0.48, 0.48, 0.42, 18), '#ffcf3d', { x: 0.8, y: 0.92, z, rx: Math.PI / 2 }))
    p.push(piece(tube(0.52, 0.52, 0.3, 20), '#2a2b31', { x: -1.25, y: 0.52, z, rx: Math.PI / 2 }), piece(tube(0.26, 0.26, 0.34, 16), '#ffcf3d', { x: -1.25, y: 0.52, z, rx: Math.PI / 2 }))
  }
  return souder(p)
}

function grange(): BufferGeometry {
  const p = [
    piece(boite(5, 3.2, 5), '#c8402f', { y: 1.6 }),
    piece(toit(5.9, 2.2, 5.6), '#6d4a3a', { y: 3.15 }),
    piece(boite(2.1, 2.3, 0.1), '#ffffff', { y: 1.15, z: 2.52 }),
    piece(boite(1.8, 2.1, 0.12), '#a83224', { y: 1.05, z: 2.54 }),
    piece(boite(0.9, 0.9, 0.1), '#ffffff', { y: 3.5, z: 2.52 }),
    piece(boite(0.66, 0.66, 0.12), '#4a2f22', { y: 3.5, z: 2.54 }),
    piece(tube(1.1, 1.1, 5.4, 20), '#dfe5ec', { x: 4, y: 2.7, z: -0.6 }),
    piece(new SphereGeometry(1.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#9fb0c2', { x: 4, y: 5.4, z: -0.6 }),
  ]
  for (const c of [-1, 1]) p.push(piece(boite(0.14, 2.6, 0.06), '#ffffff', { y: 1.05, z: 2.62, rz: c * 0.7 }))
  return souder(p)
}

function citrouilles(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (const [x, z, t] of [[0, 0, 0.7], [1.15, 0.3, 0.5], [-0.95, 0.45, 0.42]]) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      p.push(piece(boule, k % 2 ? '#ff8a1f' : '#f27a12', { x: x + Math.cos(a) * t * 0.42, y: t * 0.7, z: z + Math.sin(a) * t * 0.42, t: [t * 0.6, t * 0.72, t * 0.6] }))
    }
    p.push(piece(tube(0.05, 0.09, 0.3, 6), '#4d8a3c', { x, y: t * 1.5, z, rz: 0.2 }))
  }
  return souder(p)
}

// --- Le pôle Nord ---

function igloo(): BufferGeometry {
  const p = [
    piece(new SphereGeometry(2.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#eaf5ff'),
    piece(tube(0.95, 0.95, 1.5, 20), '#dcecfb', { y: 0.5, z: 2.1, rx: Math.PI / 2 }),
    piece(tube(0.7, 0.7, 0.06, 20), '#2b4a72', { y: 0.45, z: 2.86, rx: Math.PI / 2 }),
  ]
  // Les joints entre les blocs de glace.
  for (const y of [0.55, 1.1, 1.6]) p.push(piece(anneau(Math.sqrt(2.1 * 2.1 - y * y) + 0.01, 0.035), '#a9cdec', { y, rx: Math.PI / 2 }))
  for (let k = 0; k < 4; k++) p.push(piece(new TorusGeometry(2.11, 0.03, 6, 30, Math.PI), '#a9cdec', { ry: 0.4 + k * 0.785 }))
  return souder(p)
}

function pingouin(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (const [x, z, t] of [[0, 0, 1], [1.2, 0.5, 0.62]]) {
    const u = (v: number) => v * t
    p.push(
      piece(boule, '#2b3350', { x, y: u(0.85), z, t: [u(0.6), u(0.85), u(0.55)] }),
      piece(boule, '#ffffff', { x, y: u(0.78), z: z + u(0.17), t: [u(0.46), u(0.68), u(0.44)] }),
      piece(boule, '#2b3350', { x, y: u(1.68), z, t: u(0.42) }),
      piece(boule, '#ffffff', { x: x - u(0.14), y: u(1.68), z: z + u(0.2), t: [u(0.18), u(0.22), u(0.22)] }),
      piece(boule, '#ffffff', { x: x + u(0.14), y: u(1.68), z: z + u(0.2), t: [u(0.18), u(0.22), u(0.22)] }),
      piece(cone(u(0.12), u(0.3), 8), '#ff9a2a', { x, y: u(1.58), z: z + u(0.5), rx: Math.PI / 2 }),
      piece(anneau(u(0.38), u(0.09)), t === 1 ? '#e8506a' : '#3a8ee6', { x, y: u(1.36), z, rx: Math.PI / 2 }),
    )
    for (const c of [-1, 1]) {
      p.push(piece(boule, NOIR, { x: x + c * u(0.14), y: u(1.72), z: z + u(0.41), t: u(0.055) }))
      p.push(piece(boule, '#2b3350', { x: x + c * u(0.62), y: u(0.9), z, rz: c * 0.45, t: [u(0.12), u(0.5), u(0.25)] }))
      p.push(piece(boule, '#ff9a2a', { x: x + c * u(0.24), y: u(0.07), z: z + u(0.25), t: [u(0.2), u(0.08), u(0.3)] }))
    }
  }
  return souder(p)
}

function oursBlanc(): BufferGeometry {
  const p = [
    piece(boule, '#f7f4ec', { y: 1.0, t: [0.95, 1.05, 0.85] }),
    piece(boule, '#ffffff', { y: 0.95, z: 0.3, t: [0.62, 0.75, 0.62] }),
    piece(boule, '#f7f4ec', { y: 2.3, t: [0.72, 0.64, 0.62] }),
    piece(boule, '#ffffff', { y: 2.12, z: 0.5, t: [0.34, 0.26, 0.3] }),
    piece(boule, NOIR, { y: 2.22, z: 0.78, t: [0.13, 0.09, 0.08] }),
    ...yeux(0.26, 2.44, 0.55, 0.075),
  ]
  for (const c of [-1, 1]) {
    p.push(piece(boule, '#f7f4ec', { x: c * 0.52, y: 2.85, t: 0.22 }), piece(boule, '#f5b8c4', { x: c * 0.52, y: 2.85, z: 0.14, t: 0.12 }))
    p.push(piece(boule, '#f7f4ec', { x: c * 0.9, y: 1.25, z: 0.25, rz: c * 0.5, t: [0.28, 0.6, 0.3] }), piece(boule, '#f7f4ec', { x: c * 0.55, y: 0.28, z: 0.55, t: [0.34, 0.3, 0.55] }))
  }
  return souder(p)
}

function glacons(): BufferGeometry {
  return souder([
    piece(cristal, '#8fd4f7', { y: 1.1, rz: 0.12, t: [0.6, 1.9, 0.6] }, 1.1),
    piece(cristal, '#bfe8ff', { x: 0.85, y: 0.7, z: 0.3, rz: -0.35, t: [0.42, 1.2, 0.42] }, 1.1),
    piece(cristal, '#a6defb', { x: -0.8, y: 0.6, z: 0.2, rz: 0.45, t: [0.4, 1.05, 0.4] }, 1.1),
    piece(cristal, '#d8f2ff', { x: 0.15, y: 0.4, z: 0.75, rz: -0.1, t: [0.3, 0.75, 0.3] }, 1.1),
    piece(boule, '#ffffff', { y: 0.05, t: [1.5, 0.25, 1.1] }),
  ])
}

function poteauNord(): BufferGeometry {
  return souder([
    ...rayures(0.17, 3, 8, '#e8394a', '#ffffff'),
    piece(boule, '#ffcf3d', { y: 3.2, t: 0.34 }, 1.2),
    piece(ronde(1.9, 0.6, 0.14, 0.06), '#a86f3e', { x: 0.55, y: 2.35, z: 0.2, rz: 0.06 }),
    piece(cone(0.42, 0.5, 4), '#a86f3e', { x: 1.7, y: 2.42, z: 0.2, rz: -Math.PI / 2, t: [1, 1, 0.2] }),
    piece(cristal, '#ffffff', { x: 0.4, y: 2.35, z: 0.3, t: [0.18, 0.18, 0.04] }),
    piece(boule, '#ffffff', { y: 0.05, t: [0.9, 0.3, 0.9] }),
  ])
}

// --- Le village du Père Noël ---

function sapinNoel(): BufferGeometry {
  const p = [piece(tube(0.24, 0.32, 1), '#7a4e2d', { y: 0.5 })]
  const lampes = ['#ff4d5e', '#ffd23f', '#5ce08a', '#5cc8ff', '#ff8ad8']
  for (let k = 0; k < 4; k++) {
    const r = 1.75 - k * 0.38
    const y = 1.6 + k * 0.95
    p.push(piece(cone(r, 1.7, 16), k % 2 ? '#2f9a5c' : '#25834c', { y }), piece(anneau(r * 0.93, 0.07), '#ffffff', { y: y - 0.78, rx: Math.PI / 2 }))
    const n = 8 - k
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k * 0.5
      p.push(piece(caillou, lampes[(i + k * 2) % 5], { x: Math.cos(a) * r * 0.8, y: y - 0.45, z: Math.sin(a) * r * 0.8, t: 0.15 }, 2))
    }
  }
  // Une vraie étoile à cinq branches, bombée au milieu.
  const branches = new Shape()
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(i / 10) * Math.PI * 2, i % 2 ? 0.24 : 0.52]
    if (i) branches.lineTo(Math.sin(a) * r, Math.cos(a) * r)
    else branches.moveTo(0, r)
  }
  branches.closePath()
  p.push(piece(new ExtrudeGeometry(branches, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -0.025), '#ffd83d', { y: 5.6 }, 1.7))
  return souder(p)
}

/** Le Père Noël debout ; `y` permet de l'asseoir dans son traîneau. */
function corpsPereNoel(x = 0, y = 0, z = 0): BufferGeometry[] {
  const q = (g: BufferGeometry) => g.translate(x, y, z)
  const p = [
    piece(boule, '#e0303f', { y: 1.05, t: [0.92, 0.95, 0.82] }),
    piece(tube(0.86, 0.9, 0.2, 22), '#2a2530', { y: 0.95 }),
    piece(ronde(0.36, 0.3, 0.1, 0.04), '#ffcf3d', { y: 0.95, z: 0.88 }),
    piece(ronde(0.2, 0.9, 0.12, 0.05), '#ffffff', { y: 1.5, z: 0.72, rx: -0.45 }),
    piece(boule, '#f6cfae', { y: 2.2, t: 0.5 }),
    piece(boule, '#ffffff', { y: 1.92, z: 0.18, t: [0.52, 0.48, 0.42] }),
    piece(boule, '#f3a48a', { y: 2.2, z: 0.52, t: 0.12 }),
    piece(boule, '#ffffff', { x: -0.16, y: 2.08, z: 0.5, rz: 0.3, t: [0.2, 0.09, 0.1] }),
    piece(boule, '#ffffff', { x: 0.16, y: 2.08, z: 0.5, rz: -0.3, t: [0.2, 0.09, 0.1] }),
    piece(anneau(0.45, 0.13), '#ffffff', { y: 2.48, rx: Math.PI / 2 }),
    piece(cone(0.46, 0.95, 16), '#e0303f', { x: 0.1, y: 2.95, rz: -0.25 }),
    piece(boule, '#ffffff', { x: 0.34, y: 3.38, t: 0.17 }),
    ...yeux(0.18, 2.32, 0.45, 0.06),
  ]
  for (const c of [-1, 1]) {
    p.push(piece(boule, '#e0303f', { x: c * 0.95, y: 1.35, z: 0.1, rz: c * (c > 0 ? 2.3 : 0.5), t: [0.26, 0.6, 0.28] }))
    p.push(piece(boule, '#2f8f5a', { x: c * 1.25, y: c > 0 ? 1.85 : 0.85, z: 0.15, t: 0.23 }))
    p.push(piece(ronde(0.42, 0.32, 0.66, 0.12), '#2a2530', { x: c * 0.38, y: 0.16, z: 0.12 }))
  }
  return p.map(q)
}

function cadeau(c: string, ruban: string, x: number, y: number, z: number, t: number): BufferGeometry[] {
  return [
    piece(ronde(1, 0.9, 1, 0.05), c, { x, y: y + 0.45 * t, z, t }),
    piece(boite(0.18, 0.93, 1.03), ruban, { x, y: y + 0.45 * t, z, t }),
    piece(boite(1.03, 0.93, 0.18), ruban, { x, y: y + 0.45 * t, z, t }),
    piece(boule, ruban, { x: x - 0.17 * t, y: y + 1.0 * t, z, rz: 0.5, t: [0.22 * t, 0.12 * t, 0.12 * t] }),
    piece(boule, ruban, { x: x + 0.17 * t, y: y + 1.0 * t, z, rz: -0.5, t: [0.22 * t, 0.12 * t, 0.12 * t] }),
  ]
}

function cadeaux(): BufferGeometry {
  return souder([
    ...cadeau('#3a8ee6', '#ffffff', -0.65, 0, 0, 1.15),
    ...cadeau('#e8394a', '#ffd23f', 0.65, 0, 0.2, 1),
    ...cadeau('#2fb380', '#ff8ad8', 0, 0.95, 0.05, 0.8),
    ...cadeau('#ffcf3d', '#e8394a', 0.1, 0, 1.15, 0.6),
  ])
}

/** Le traîneau, tourné vers la gauche. */
function corpsTraineau(): BufferGeometry[] {
  const p = [
    piece(ronde(2.6, 0.7, 1.3, 0.25), '#d92f3f', { y: 0.85 }),
    piece(ronde(0.35, 1.3, 1.3, 0.16), '#d92f3f', { x: 1.2, y: 1.35, rz: -0.15 }),
    piece(ronde(0.3, 0.9, 1.3, 0.14), '#d92f3f', { x: -1.25, y: 1.2, rz: 0.3 }),
    piece(ronde(2.4, 0.12, 1.36, 0.05), '#ffcf3d', { y: 1.17 }),
    ...cadeau('#3a8ee6', '#ffffff', 0.8, 1.15, 0.2, 0.62),
    ...cadeau('#2fb380', '#ffd23f', 0.75, 1.15, -0.4, 0.55),
  ]
  for (const z of [-0.55, 0.55]) {
    p.push(piece(ronde(3.2, 0.12, 0.12, 0.05), '#ffcf3d', { y: 0.12, z }), piece(new TorusGeometry(0.4, 0.06, 8, 16, Math.PI), '#ffcf3d', { x: -1.6, y: 0.5, z, rz: Math.PI / 2 }))
    for (const x of [-0.8, 0.8]) p.push(piece(tube(0.05, 0.05, 0.5, 6), '#ffcf3d', { x, y: 0.35, z }))
  }
  return p
}

function corpsRenne(x: number, nezRouge: boolean): BufferGeometry[] {
  const p = [
    piece(boule, '#a86f45', { y: 1.25, t: [0.85, 0.48, 0.42] }),
    piece(tube(0.2, 0.28, 0.9, 10), '#a86f45', { x: -0.8, y: 1.75, rz: 0.5 }),
    piece(boule, '#a86f45', { x: -1.1, y: 2.2, t: [0.42, 0.3, 0.28] }),
    piece(boule, nezRouge ? '#ff3b30' : NOIR, { x: -1.52, y: 2.18, t: nezRouge ? 0.13 : 0.08 }, nezRouge ? 1.8 : 1),
    piece(boule, '#ffffff', { x: 0.85, y: 1.45, t: 0.16 }),
    piece(anneau(0.3, 0.06), '#e0303f', { x: -0.72, y: 1.62, rz: 0.5, rx: Math.PI / 2 }),
  ]
  for (const z of [-0.22, 0.22]) {
    p.push(piece(boule, NOIR, { x: -1.3, y: 2.3, z, t: 0.05 }))
    p.push(piece(tube(0.035, 0.045, 0.8, 6), '#e3c08c', { x: -0.9, y: 2.75, z: z * 1.4, rx: z * 1.8 }), piece(tube(0.03, 0.035, 0.4, 6), '#e3c08c', { x: -1.08, y: 2.85, z: z * 1.9, rz: 0.9 }))
    for (const px of [-0.5, 0.5]) p.push(piece(tube(0.08, 0.07, 1, 8), '#8f5b36', { x: px, y: 0.5, z }))
  }
  return p.map((g) => g.translate(x, 0, 0))
}

/** L'attelage qui traverse le ciel : quatre rennes, le traîneau et le Père Noël, tournés vers la gauche. */
export function attelageVolant(): BufferGeometry {
  const p = [...corpsTraineau(), ...corpsPereNoel().map((g) => g.scale(0.62, 0.62, 0.62).rotateY(-0.9).translate(-0.1, 1.1, 0))]
  for (let k = 0; k < 4; k++) p.push(...corpsRenne(-3.6 - k * 2.6, k === 3))
  for (const z of [-0.3, 0.3]) p.push(piece(boite(10.5, 0.05, 0.05), '#ffcf3d', { x: -6.4, y: 1.45, z }))
  return souder(p)
}

// --- Le volcan ---

/** Un volcan de rayon 1 et de haut 1 : le grand du fond et les petits du bord de route. */
export function volcan(fume: boolean): BufferGeometry {
  const p = [
    piece(tube(0.24, 1, 1, 18), '#5a3b3a', { y: 0.5 }),
    piece(tube(0.245, 0.42, 0.24, 18), '#74483f', { y: 0.885 }),
    piece(tube(0.2, 0.2, 0.02, 16), '#ffb52e', { y: 1.0 }, 1.8),
  ]
  // Des coulées de lave qui descendent les pentes.
  const pente = Math.atan2(0.76, 1)
  for (const [a, l] of [[1.3, 0.75], [2.1, 0.45], [0.4, 0.6], [3.6, 0.7], [5, 0.5]]) {
    const g = piece(ronde(0.11, l, 0.04, 0.018), '#ff5a1f', {}, 1.7)
    g.translate(0, -l / 2, 0).rotateX(-pente).translate(0, 1.0, 0.25).rotateY(Math.PI / 2 - a)
    p.push(g)
  }
  if (fume) for (const [x, y, t] of [[0.02, 1.14, 0.17], [0.16, 1.32, 0.22], [0.02, 1.52, 0.27], [0.27, 1.68, 0.3]]) p.push(piece(boule, '#8d7f86', { x, y, t }))
  return souder(p)
}

function rocheLave(): BufferGeometry {
  const p = [
    piece(caillou, '#4a3a40', { y: 0.7, t: [1.25, 1, 1.05] }),
    piece(caillou, '#5c464a', { x: 1.15, y: 0.4, z: 0.4, ry: 1.2, t: 0.62 }),
    piece(caillou, '#3f3238', { x: -1.05, y: 0.35, z: 0.5, ry: 2, t: 0.55 }),
  ]
  for (const [x, y, rz] of [[-0.3, 0.95, 0.5], [0.05, 0.7, -0.6], [0.4, 0.95, 0.4]]) p.push(piece(ronde(0.11, 0.55, 0.3, 0.04), '#ff6a1f', { x, y, z: 0.86 - Math.abs(x) * 0.25, rz }, 1.8))
  return souder(p)
}

function flaqueLave(): BufferGeometry {
  return souder([
    piece(tube(1.9, 2.1, 0.2, 22), '#4a3a40', { y: 0.05 }),
    piece(tube(1.6, 1.6, 0.06, 22), '#ff5a1f', { y: 0.15 }, 1.6),
    piece(tube(0.8, 0.8, 0.06, 18), '#ffb52e', { x: 0.2, y: 0.17, z: 0.1 }, 1.7),
    piece(boule, '#ff8a2a', { x: -0.7, y: 0.25, z: 0.4, t: 0.28 }, 1.7),
    piece(boule, '#ffc23d', { x: 0.7, y: 0.3, z: -0.3, t: 0.34 }, 1.7),
  ])
}

function arbreBrule(): BufferGeometry {
  const p = [piece(tube(0.14, 0.34, 2.8, 8), '#33282b', { y: 1.4 })]
  for (const [x, y, rz, l] of [[0.5, 2.5, -0.9, 1.4], [-0.45, 2.1, 0.9, 1.2], [0.15, 3.2, -0.25, 1.1], [-0.3, 3.0, 0.5, 0.9]]) p.push(piece(tube(0.04, 0.1, l, 6), '#33282b', { x, y, rz }))
  p.push(piece(boule, '#ff7a2a', { x: 0.12, y: 1.2, z: 0.24, t: [0.1, 0.24, 0.08] }, 1.8))
  return souder(p)
}

/** Un gentil dinosaure à long cou, tourné vers la gauche. */
function dinosaure(): BufferGeometry {
  const v = '#5fc46a'
  const p = [
    piece(boule, v, { y: 1.5, t: [1.5, 0.95, 0.85] }),
    piece(boule, '#c9efb0', { y: 1.25, t: [1.25, 0.78, 0.78] }),
    piece(tube(0.32, 0.55, 2.2, 14), v, { x: -1.45, y: 2.7, rz: 0.42 }),
    piece(boule, v, { x: -2.05, y: 3.85, t: [0.68, 0.46, 0.44] }),
    piece(tube(0.08, 0.5, 2.2, 12), v, { x: 2.1, y: 1.25, rz: -1.25 }),
  ]
  for (const z of [-0.5, 0.5]) {
    for (const x of [-0.8, 0.8]) p.push(piece(tube(0.3, 0.34, 1.1, 12), v, { x, y: 0.5, z }))
    p.push(piece(boule, '#ffffff', { x: -2.2, y: 4.08, z: z * 0.64, t: 0.17 }), piece(boule, NOIR, { x: -2.28, y: 4.1, z: z * 0.86, t: 0.09 }))
  }
  for (let k = 0; k < 6; k++) p.push(piece(cone(0.2, 0.42, 6), '#ff9d3d', { x: -0.95 + k * 0.42, y: 2.42 - Math.abs(k - 2.3) * 0.1 }))
  for (const [x, y, z] of [[-0.3, 1.95, 0.68], [0.5, 1.9, 0.68], [0.1, 1.6, 0.84]]) p.push(piece(boule, '#3fa352', { x, y, z, t: [0.2, 0.16, 0.06] }))
  return souder(p)
}

// --- Le château ---

/** Une tour ronde à créneaux ou à toit pointu, posée en (x, z). */
function corpsTour(x: number, z: number, r: number, h: number, couleurToit: string | null, mur = '#d9d3cf'): BufferGeometry[] {
  const p = [piece(tube(r, r * 1.08, h, 18), mur, { x, y: h / 2, z }), piece(tube(r * 1.2, r * 1.05, r * 0.4, 18), '#c4bcb8', { x, y: h, z })]
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    p.push(piece(boite(r * 0.4, r * 0.42, r * 0.4), mur, { x: x + Math.cos(a) * r * 1.02, y: h + r * 0.38, z: z + Math.sin(a) * r * 1.02, ry: -a }))
  }
  p.push(piece(ronde(r * 0.4, r * 0.75, 0.1, 0.04), '#4a5a80', { x, y: h * 0.68, z: z + r * 1.03 }))
  if (couleurToit) {
    p.push(piece(cone(r * 1.25, r * 2.4, 18), couleurToit, { x, y: h + r * 1.4, z }), piece(tube(0.04, 0.04, r, 6), '#f4f4f4', { x, y: h + r * 3, z }))
    p.push(piece(boite(r * 0.75, r * 0.42, 0.05), '#ffcf3d', { x: x + r * 0.4, y: h + r * 3.25, z }))
  }
  return p
}

export function chateauFort(): BufferGeometry {
  const p = [
    piece(boite(8, 4, 5), '#e4deda', { y: 2 }),
    piece(boite(3.4, 6.4, 3.4), '#d9d3cf', { y: 3.2, z: -0.6 }),
    piece(ronde(2, 2.7, 0.3, 0.12), '#c4bcb8', { y: 1.3, z: 2.5 }),
    piece(ronde(1.5, 2.3, 0.34, 0.12), '#7a4e2d', { y: 1.1, z: 2.52 }),
    ...corpsTour(-4, 2.2, 1.15, 5.4, '#4a78d9'),
    ...corpsTour(4, 2.2, 1.15, 5.4, '#4a78d9'),
    ...corpsTour(-3.6, -2.2, 1, 7, '#e8506a'),
    ...corpsTour(3.6, -2.2, 1, 7, '#e8506a'),
    ...corpsTour(0, -0.6, 1.5, 8.6, '#8e6cef'),
  ]
  for (let k = 0; k < 7; k++) p.push(piece(boite(0.6, 0.55, 0.5), '#d9d3cf', { x: -2.7 + k * 0.9, y: 4.25, z: 2.25 }))
  for (const x of [-2, 2]) p.push(piece(ronde(0.6, 1, 0.1, 0.04), '#4a5a80', { x, y: 2.6, z: 2.52 }))
  return souder(p)
}

function chevalier(): BufferGeometry {
  const acier = '#b9c3d1'
  const p = [
    piece(ronde(1.05, 1.15, 0.7, 0.25), acier, { y: 1.45 }),
    piece(ronde(0.72, 0.85, 0.08, 0.03), '#e8394a', { y: 1.4, z: 0.36 }),
    piece(boite(0.16, 0.6, 0.06), '#ffcf3d', { y: 1.42, z: 0.43 }),
    piece(boite(0.46, 0.16, 0.06), '#ffcf3d', { y: 1.52, z: 0.43 }),
    piece(ronde(0.8, 0.8, 0.75, 0.28), '#cfd7e2', { y: 2.45 }),
    piece(ronde(0.6, 0.12, 0.1, 0.04), NOIR, { y: 2.5, z: 0.36 }),
    piece(boule, '#e8394a', { y: 3.05, z: -0.1, t: [0.14, 0.4, 0.38] }),
    piece(tube(0.06, 0.06, 3.6, 8), '#8a5a34', { x: 0.95, y: 1.8, z: 0.2 }),
    piece(cone(0.16, 0.5, 8), '#e4eaf2', { x: 0.95, y: 3.8, z: 0.2 }),
    piece(boule, '#3a8ee6', { x: -0.8, y: 1.35, z: 0.35, t: [0.5, 0.62, 0.12] }),
    piece(boule, '#ffcf3d', { x: -0.8, y: 1.35, z: 0.45, t: [0.18, 0.18, 0.08] }),
  ]
  for (const c of [-1, 1]) p.push(piece(boule, acier, { x: c * 0.7, y: 1.7, t: 0.3 }), piece(tube(0.2, 0.22, 0.9, 10), '#98a3b5', { x: c * 0.28, y: 0.5 }), piece(ronde(0.36, 0.22, 0.6, 0.08), acier, { x: c * 0.28, y: 0.11, z: 0.12 }))
  return souder(p)
}

function etendard(c: string): BufferGeometry {
  return souder([
    piece(tube(0.08, 0.1, 5, 8), '#8a5a34', { y: 2.5 }),
    piece(boule, '#ffcf3d', { y: 5.1, t: 0.2 }),
    piece(tube(0.05, 0.05, 1.7, 8), '#8a5a34', { y: 4.6, z: 0.12, rz: Math.PI / 2 }),
    piece(boite(1.4, 2.1, 0.06), c, { y: 3.5, z: 0.14 }),
    piece(boite(0.35, 2.1, 0.08), '#ffffff', { y: 3.5, z: 0.14 }),
    piece(cristal, '#ffcf3d', { y: 3.6, z: 0.2, t: [0.42, 0.42, 0.06] }),
    piece(cone(0.35, 0.6, 3), c, { x: -0.36, y: 2.25, z: 0.14, rx: Math.PI, t: [1, 1, 0.12] }),
    piece(cone(0.35, 0.6, 3), c, { x: 0.36, y: 2.25, z: 0.14, rx: Math.PI, t: [1, 1, 0.12] }),
  ])
}

function tente(c: string): BufferGeometry {
  return souder([
    piece(tube(1.6, 1.8, 1.8, 16), c, { y: 0.9 }, 1, ['#ffffff', 16]),
    piece(cone(2.1, 1.7, 16), c, { y: 2.6 }, 1, ['#ffffff', 16]),
    piece(cone(0.55, 1.5, 3), '#4a3a50', { y: 0.75, z: 1.68, ry: Math.PI, t: [1, 1, 0.25] }),
    piece(tube(0.04, 0.04, 0.8, 6), '#8a5a34', { y: 3.8 }),
    piece(boite(0.6, 0.32, 0.04), '#ffcf3d', { x: 0.3, y: 4.0 }),
  ])
}

/** Un petit dragon rieur, assis face à nous. */
function dragon(): BufferGeometry {
  const v = '#a05ce0'
  const p = [
    piece(boule, v, { y: 1.15, t: [0.95, 1.1, 0.85] }),
    piece(boule, '#ffe0a3', { y: 1.05, z: 0.3, t: [0.62, 0.85, 0.62] }),
    piece(boule, v, { y: 2.6, t: [0.72, 0.62, 0.62] }),
    piece(boule, '#b97af0', { y: 2.42, z: 0.55, t: [0.48, 0.32, 0.4] }),
    piece(tube(0.05, 0.36, 1.9, 10), v, { x: 1.2, y: 0.4, z: -0.3, rz: -1.2 }),
    piece(cone(0.24, 0.5, 4), '#ff9d3d', { x: 2.15, y: 0.85, z: -0.3, rz: -0.8 }),
  ]
  for (const c of [-1, 1]) {
    p.push(piece(boule, '#ffffff', { x: c * 0.3, y: 2.88, z: 0.42, t: 0.2 }), piece(boule, NOIR, { x: c * 0.28, y: 2.9, z: 0.58, t: 0.1 }), piece(boule, '#5c2f8f', { x: c * 0.18, y: 2.52, z: 0.9, t: 0.06 }))
    p.push(piece(cone(0.13, 0.5, 8), '#ffe0a3', { x: c * 0.38, y: 3.3, rz: c * -0.25 }))
    p.push(piece(cone(0.85, 1.7, 3), '#ff9d3d', { x: c * 1.35, y: 1.9, z: -0.45, rz: c * -0.9, t: [1, 1, 0.12] }))
    p.push(piece(boule, v, { x: c * 0.55, y: 0.25, z: 0.55, t: [0.35, 0.26, 0.5] }), piece(boule, v, { x: c * 0.75, y: 1.45, z: 0.5, t: [0.2, 0.22, 0.42] }))
  }
  return souder(p)
}

function buissonTaille(): BufferGeometry {
  return souder([
    piece(ronde(1.1, 0.7, 1.1, 0.1), '#c96f4a', { y: 0.35 }),
    piece(tube(0.1, 0.1, 3, 8), '#8a5a34', { y: 1.9 }),
    piece(boule, '#3f9e4d', { y: 1.35, t: 0.85 }),
    piece(boule, '#4db45a', { y: 2.55, t: 0.62 }),
    piece(boule, '#5fc46a', { y: 3.45, t: 0.42 }),
  ])
}

// --- Le pays des bonbons ---

function sucre(x = 0): BufferGeometry[] {
  const p = rayures(0.22, 3, 9, '#ffffff', '#ff3d5e', x)
  for (let k = 0; k < 9; k++) {
    const a = Math.PI - (k / 8) * Math.PI * 1.15
    p.push(piece(tube(0.22, 0.22, 0.36), k % 2 ? '#ffffff' : '#ff3d5e', { x: x + 0.7 + Math.cos(a) * 0.7, y: 3 + Math.sin(a) * 0.7, rz: a }))
  }
  return p
}

function sucette(c1: string, c2: string): BufferGeometry {
  const p = [piece(tube(0.09, 0.09, 3, 8), '#ffffff', { y: 1.5 }), piece(tube(1.1, 1.1, 0.34, 30), c1, { y: 3.7, rx: Math.PI / 2 })]
  // La spirale, faite de petites boules posées sur la face avant.
  for (let k = 0; k < 46; k++) {
    const a = k * 0.36
    const r = 0.06 + k * 0.021
    for (const z of [-0.17, 0.17]) p.push(piece(cristal, c2, { x: Math.cos(a) * r, y: 3.7 + Math.sin(a) * r, z, t: [0.13, 0.13, 0.05] }))
  }
  p.push(piece(boule, '#ffcf3d', { x: -0.25, y: 2.5, z: 0.1, rz: 0.4, t: [0.32, 0.15, 0.1] }), piece(boule, '#ffcf3d', { x: 0.25, y: 2.5, z: 0.1, rz: -0.4, t: [0.32, 0.15, 0.1] }))
  return souder(p)
}

const VERMICELLES = ['#ff4d5e', '#ffd23f', '#5cc8ff', '#5ce08a', '#ffffff']

function cupcake(creme: string, papier: string): BufferGeometry {
  const p = [piece(tube(1.15, 0.85, 1.3, 20), papier, { y: 0.65 }, 1, ['#ffffff', 20])]
  for (const [r, y] of [[1.2, 1.5], [0.92, 2.05], [0.6, 2.5]]) p.push(piece(boule, creme, { y, t: [r, 0.42, r] }))
  p.push(piece(boule, '#e8203c', { y: 3.0, t: 0.32 }), piece(tube(0.03, 0.03, 0.5, 6), '#4d8a3c', { x: 0.08, y: 3.4, rz: -0.3 }))
  for (let k = 0; k < 16; k++) {
    const a = k * 2.4
    const [r, y] = k % 2 ? [1.08, 1.66] : [0.8, 2.22]
    p.push(piece(boite(0.08, 0.26, 0.08), VERMICELLES[k % 5], { x: Math.cos(a) * r, y, z: Math.sin(a) * r, rz: a }))
  }
  return souder(p)
}

function glace(): BufferGeometry {
  return souder([
    piece(cone(0.95, 2.6, 18), '#e3a557', { y: 1.35, rx: Math.PI }, 1, ['#cf8d3f', 18]),
    piece(anneau(0.92, 0.12), '#cf8d3f', { y: 2.62, rx: Math.PI / 2 }),
    piece(boule, '#ff9ac8', { x: -0.42, y: 3.05, t: 0.78 }),
    piece(boule, '#a8ecd0', { x: 0.5, y: 3.1, t: 0.74 }),
    piece(boule, '#fff3c9', { y: 3.95, t: 0.72 }),
    piece(boule, '#e8203c', { y: 4.75, t: 0.24 }),
    piece(ronde(0.18, 1.3, 0.18, 0.05), '#8f5b2a', { x: 0.55, y: 4.3, rz: -0.4 }),
    piece(boule, '#ffffff', { y: 0.1, t: [0.95, 0.3, 0.95] }),
  ])
}

function guimauve(): BufferGeometry {
  const p: BufferGeometry[] = []
  const cs = ['#ff8ac4', '#ffe066', '#8ee6b5', '#8fd0ff']
  for (const [x, z, t, k] of [[0, 0, 1, 0], [1.35, 0.35, 0.72, 1], [-1.2, 0.4, 0.66, 2], [0.4, 1.1, 0.5, 3]]) {
    p.push(piece(tube(0.6, 0.85, 0.9, 18), cs[k], { x, y: 0.45 * t, z, t }), piece(boule, cs[k], { x, y: 0.9 * t, z, t: [0.6 * t, 0.42 * t, 0.6 * t] }))
    for (let i = 0; i < 8; i++) p.push(piece(cristal, '#ffffff', { x: x + Math.cos(i * 0.8) * 0.74 * t, y: (0.3 + (i % 3) * 0.24) * t, z: z + Math.sin(i * 0.8) * 0.74 * t, t: 0.06 * t }))
  }
  return souder(p)
}

function donut(c: string): BufferGeometry {
  const p = [piece(new TorusGeometry(1.05, 0.5, 14, 30), '#d99a55', { y: 1.5 }), piece(new TorusGeometry(1.05, 0.5, 14, 30), c, { y: 1.5, z: 0.1, t: [1.01, 1.01, 0.92] })]
  for (let k = 0; k < 18; k++) {
    const a = k * 2.4
    const r = 0.85 + (k % 3) * 0.2
    p.push(piece(boite(0.09, 0.28, 0.09), VERMICELLES[k % 5], { x: Math.cos(a) * r, y: 1.5 + Math.sin(a) * r, z: 0.55, rz: a * 1.7 }))
  }
  return souder(p)
}

function maisonPain(): BufferGeometry {
  const p = [
    piece(boite(4, 2.6, 3.6), '#c07a3e', { y: 1.3 }),
    piece(toit(5, 2.3, 4.3), '#ffffff', { y: 2.6 }),
    piece(toit(4.4, 2.0, 4.4), '#a8632e', { y: 2.55 }),
    piece(ronde(1.1, 1.7, 0.14, 0.05), '#ff6fa5', { y: 0.85, z: 1.82 }),
    piece(boule, '#ffe066', { x: 0.35, y: 0.85, z: 1.94, t: 0.1 }),
    piece(boule, '#ff4d5e', { y: 3.5, z: 2.22, t: [0.4, 0.4, 0.12] }),
  ]
  for (const x of [-1.35, 1.35]) p.push(piece(ronde(0.95, 0.95, 0.1, 0.04), '#ffffff', { x, y: 1.6, z: 1.82 }), piece(ronde(0.7, 0.7, 0.14, 0.04), '#ffe99a', { x, y: 1.6, z: 1.83 }, 1.2))
  for (let k = 0; k < 6; k++) for (const c of [-1, 1]) p.push(piece(boule, VERMICELLES[(k + (c > 0 ? 1 : 0)) % 4], { x: c * (0.35 + k * 0.4), y: 4.65 - k * 0.37, z: 2.2, t: 0.17 }))
  p.push(...sucre(-2.6).map((g) => g.translate(0, 0, 1.9)))
  return souder(p)
}

/** Les objets, par nom : plusieurs fabriques = plusieurs couleurs, tirées au hasard. */
export const FABRIQUES_PAYSAGES: Record<string, (() => BufferGeometry)[]> = {
  tournesols: [tournesols],
  ble: [ble],
  epouvantail: [epouvantail],
  tracteur: [tracteur],
  grange: [grange],
  citrouilles: [citrouilles],
  igloo: [igloo],
  pingouin: [pingouin],
  oursBlanc: [oursBlanc],
  glacons: [glacons],
  poteauNord: [poteauNord],
  sapinNoel: [sapinNoel],
  pereNoel: [() => souder(corpsPereNoel())],
  cadeaux: [cadeaux],
  traineau: [() => souder([...corpsTraineau(), ...corpsRenne(-3.4, true)])],
  renne: [() => souder(corpsRenne(0, false))],
  sucre: [() => souder(sucre())],
  petitVolcan: [() => volcan(true).scale(7, 8, 7)],
  rocheLave: [rocheLave],
  flaqueLave: [flaqueLave],
  arbreBrule: [arbreBrule],
  dinosaure: [dinosaure],
  tour: [() => souder(corpsTour(0, 0, 1.4, 5.5, '#4a78d9')), () => souder(corpsTour(0, 0, 1.4, 5.5, '#e8506a')), () => souder(corpsTour(0, 0, 1.7, 4.5, null))],
  chateauFort: [chateauFort],
  chevalier: [chevalier],
  etendard: [() => etendard('#e8394a'), () => etendard('#3a6fd9'), () => etendard('#8e4ce0')],
  tente: [() => tente('#e8506a'), () => tente('#3a8ee6')],
  dragon: [dragon],
  buissonTaille: [buissonTaille],
  sucette: [() => sucette('#ff5c9a', '#ffffff'), () => sucette('#5cc8ff', '#fff27a'), () => sucette('#9b6cf0', '#ffc2ea')],
  cupcake: [() => cupcake('#ff9ac8', '#8fd0ff'), () => cupcake('#a8ecd0', '#ffb35c')],
  glace: [glace],
  guimauve: [guimauve],
  donut: [() => donut('#ff7ab8'), () => donut('#7a4426')],
  maisonPain: [maisonPain],
}
