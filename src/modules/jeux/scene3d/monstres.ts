import { CapsuleGeometry, ConeGeometry, IcosahedronGeometry, LatheGeometry, TorusGeometry, Vector2, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { piece, silhouette, souder } from '../course3d/outils'
import { cylindre } from './animaux'
import { boule, reserve } from './base'

/*
 * Tout ce qui vole dans le jeu de la fusée : les 5 monstres, les 4 boss, les rochers, la soucoupe et la fusée.
 * Chaque objet regarde vers nous (z positifs), centré en 0. Les monstres et les boss tiennent dans une boule de rayon 1.
 */

const SOMBRE = '#241d38'
const cone = (r: number, h: number, n = 20) => new ConeGeometry(r, h, n)
const capsule = (r: number, h: number) => new CapsuleGeometry(r, h, 6, 14)
const boite = (l: number, h: number, p: number, r = 0.06) => new RoundedBoxGeometry(l, h, p, 3, r)
const arc = (r: number, e: number, a = Math.PI) => new TorusGeometry(r, e, 8, 24, a)
type Pieces = BufferGeometry[]

/** Un œil rond qui regarde vers le bas, là où est la fusée. */
function oeil(x: number, y: number, z: number, t: number, iris = SOMBRE): Pieces {
  return [boule('#ffffff', x, y, z, [t, t, t * 0.6]), boule(iris, x * 0.97, y - t * 0.22, z + t * 0.38, [t * 0.55, t * 0.58, t * 0.3]), boule('#ffffff', x + t * 0.2, y + t * 0.08, z + t * 0.66, t * 0.15)]
}
const yeux = (x: number, y: number, z: number, t: number, iris?: string) => [...oeil(x, y, z, t, iris), ...oeil(-x, y, z, t, iris)]
const dents = (n: number, l: number, y: number, z: number, h: number, sens = 1): Pieces =>
  Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1) - 0.5) * l
    return piece(cone(l / n / 2.1, h, 10), '#ffffff', { x, y, z: z - x * x * 0.5, rx: sens > 0 ? Math.PI : 0 })
  })
const sourcils = (c: string, x: number, y: number, z: number, t: number): Pieces =>
  [-1, 1].map((s) => piece(capsule(t * 0.3, t), c, { x: s * x, y, z, rz: Math.PI / 2 + s * 0.4 }))

/** Un tentacule : des boules de plus en plus petites le long d'une courbe. */
function tentacule(c: string, angle: number, depart: number, y: number, long: number, gros: number, z = 0): Pieces {
  return Array.from({ length: 8 }, (_, i) => {
    const k = i / 7
    return boule(c, Math.sin(angle) * (depart + k * long * 0.55) + Math.sin(k * 5 + angle * 3) * 0.05, y - k * long * (0.65 + Math.cos(angle) * 0.35) + k * k * k * long * 0.35, z + Math.cos(k * 3) * 0.05, gros * (1 - k * 0.6))
  })
}

const MONSTRES: Record<string, () => Pieces> = {
  // L'envahisseur : des petits cubes, comme dans les vieux jeux.
  '👾': () => {
    const plan = ['..#.....#..', '...#...#...', '..#######..', '.##o###o##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...']
    const c = 0.172
    return plan.flatMap((ligne, j) =>
      [...ligne].flatMap((s, i) => {
        if (s === '.') return []
        const p = { x: (i - 5) * c, y: (3.5 - j) * c }
        return s === 'o'
          ? [piece(boite(c, c, 0.2, 0.02), '#ffffff', { ...p, z: 0.05 }), piece(boite(c * 0.55, c * 0.6, 0.1, 0.02), SOMBRE, { x: p.x, y: p.y - 0.02, z: 0.15 })]
          : [piece(boite(c * 0.98, c * 0.98, 0.36, 0.03), j < 2 ? '#d59bff' : j > 5 ? '#8a45e0' : '#a864ff', p)]
      }),
    )
  },
  // Le petit homme vert.
  '👽': () => [
    boule('#7be08a', 0, 0.18, 0, [0.76, 0.66, 0.6]), boule('#7be08a', 0, -0.32, 0.06, [0.46, 0.42, 0.42]), ...[-1, 1].flatMap((s) => [boule('#1d1836', s * 0.31, 0.02, 0.5, [0.25, 0.33, 0.15], s * 0.5), boule('#ffffff', s * 0.31 + 0.08, 0.15, 0.63, [0.06, 0.08, 0.04])]),
    piece(arc(0.12, 0.025), '#2f7d4a', { y: -0.42, z: 0.45, rz: Math.PI }), ...[-1, 1].flatMap((s) => [piece(capsule(0.035, 0.3), '#5cc46d', { x: s * 0.33, y: 0.85, rz: -s * 0.4 }), boule('#ffe14d', s * 0.43, 1.05, 0, 0.11)]),
    boule('#ffb0c4', 0.45, -0.17, 0.38, [0.09, 0.06, 0.05]), boule('#ffb0c4', -0.45, -0.17, 0.38, [0.09, 0.06, 0.05]),
  ],
  // Le fantôme.
  '👻': () => [
    boule('#f6f3ff', 0, 0.22, 0, [0.68, 0.68, 0.56]), piece(cylindre(0.68, 0.76, 0.6, 32), '#f6f3ff', { y: -0.1, t: [1, 1, 0.82] }),
    ...Array.from({ length: 8 }, (_, i) => boule(i % 2 ? '#e4dcff' : '#f6f3ff', Math.sin((i / 8) * 6.283) * 0.55, -0.44, Math.cos((i / 8) * 6.283) * 0.43, [0.25, i % 2 ? 0.22 : 0.36, 0.22])),
    ...[-1, 1].flatMap((s) => [boule(SOMBRE, s * 0.24, 0.27, 0.5, [0.12, 0.17, 0.09]), boule('#ffffff', s * 0.24 + 0.04, 0.34, 0.58, 0.045), boule('#f6f3ff', s * 0.72, 0.02, 0.15, [0.24, 0.14, 0.14], s * 0.6), boule('#ffb0cf', s * 0.42, 0.06, 0.45, [0.09, 0.055, 0.05])]),
    boule('#7a2f55', 0, 0, 0.55, [0.12, 0.14, 0.08]), boule('#ff7d9d', 0, -0.06, 0.6, [0.08, 0.06, 0.05]),
  ],
  // Le robot.
  '🤖': () => [
    piece(boite(1.25, 0.95, 0.9, 0.2), '#8fb4d9', { y: 0.12 }), piece(boite(1.02, 0.62, 0.2, 0.14), '#22315c', { y: 0.16, z: 0.42 }),
    ...[-1, 1].flatMap((s) => [piece(boule('#5cf0ff', s * 0.25, 0.22, 0.52, [0.13, 0.15, 0.05]), '#5cf0ff', {}, 1.7), piece(cylindre(0.17, 0.17, 0.2, 20), '#ff9d3c', { x: s * 0.7, y: 0.14, rz: Math.PI / 2 }), piece(capsule(0.08, 0.2), '#6f8fb5', { x: s * 0.34, y: -0.5 }), boule('#ff9d3c', s * 0.34, -0.68, 0.06, [0.17, 0.1, 0.2])]),
    ...[-0.18, -0.06, 0.06, 0.18].map((x) => piece(boite(0.09, 0.09, 0.04, 0.01), '#5cf0ff', { x, y: -0.02, z: 0.53 }, 1.6)),
    piece(cylindre(0.04, 0.04, 0.3, 8), '#6f8fb5', { y: 0.72 }), piece(boule('#ff4d5e', 0, 0.92, 0, 0.13), '#ff4d5e', {}, 1.5),
  ],
  // La pieuvre.
  '🐙': () => [
    boule('#ff7a59', 0, 0.28, 0, [0.68, 0.64, 0.58]), ...yeux(0.25, 0.22, 0.46, 0.19), boule('#7a2430', 0, -0.06, 0.52, [0.09, 0.07, 0.05]), boule('#ffb59e', 0.32, 0.68, 0.32, 0.09), boule('#ffb59e', 0.13, 0.82, 0.25, 0.06), boule('#ffb59e', -0.38, 0.6, 0.35, 0.07),
    ...[-1.35, -0.8, -0.25, 0.25, 0.8, 1.35].flatMap((a) => tentacule(a > -0.5 && a < 0.5 ? '#ff8f70' : '#f0664a', a, 0.36, -0.12, 0.85, 0.19, 0.1)),
  ],
}

const BOSS: Record<string, () => Pieces> = {
  // Le dragon.
  '🐲': () => [
    boule('#3fbf6b', 0, 0.12, 0, [0.62, 0.56, 0.5]), boule('#3fbf6b', 0, -0.2, 0.32, [0.46, 0.3, 0.4]), boule('#fff0b8', 0, -0.37, 0.28, [0.4, 0.2, 0.36]), ...yeux(0.27, 0.26, 0.38, 0.17, '#d42b3a'), ...sourcils('#24804a', 0.27, 0.45, 0.46, 0.17),
    ...[-1, 1].flatMap((s) => [
      boule('#1c5c38', s * 0.14, -0.09, 0.69, [0.06, 0.045, 0.04]), piece(cone(0.12, 0.5), '#ffd86b', { x: s * 0.3, y: 0.72, z: -0.05, rz: -s * 0.35, rx: -0.2 }),
      ...[0, 1, 2].map((i) => piece(cone(0.12, 0.34), '#ff8f3f', { x: s * (0.6 + i * 0.02), y: 0.24 - i * 0.24, z: -0.05, rz: -s * (1.2 + i * 0.35) })),
      // Les ailes.
      boule('#2f9c57', s * 0.8, 0.2, -0.35, [0.1, 0.5, 0.06], -s * 0.9), ...[0, 1, 2].map((i) => piece(cone(0.17, 0.6), i % 2 ? '#ffb35c' : '#ff9d3c', { x: s * (0.62 + i * 0.17), y: 0.08 + i * 0.05, z: -0.38, rx: Math.PI, rz: -s * 0.35 * i, t: [1, 1, 0.3] })),
      piece(capsule(0.02, 0.4), '#ffd86b', { x: s * 0.42, y: -0.18, z: 0.62, rz: s * 1.1 }),
    ]),
    ...[0, 1, 2, 3].map((i) => piece(cone(0.1, 0.28), '#ff8f3f', { y: 0.72 - i * 0.05, z: 0.2 - i * 0.2, rx: 0.3 - i * 0.35 })), ...dents(6, 0.6, -0.33, 0.68, 0.13),
  ],
  // L'ogre rouge.
  '👹': () => [
    boule('#e8413f', 0, 0, 0, [0.7, 0.64, 0.56]), boule('#ff6a5c', 0, -0.05, 0.52, [0.17, 0.14, 0.14]), ...yeux(0.28, 0.16, 0.44, 0.17, '#5a2a0c'), ...sourcils('#2b1a24', 0.28, 0.39, 0.5, 0.2),
    boule('#5a1220', 0, -0.33, 0.42, [0.36, 0.15, 0.14]), ...dents(6, 0.52, -0.25, 0.57, 0.1), ...[-1, 1].flatMap((s) => [
      piece(cone(0.075, 0.3), '#fff6df', { x: s * 0.25, y: -0.28, z: 0.56 }), piece(cone(0.13, 0.55), '#ffd86b', { x: s * 0.42, y: 0.68, rz: -s * 0.35 }, 1, ['#f0b93f', 6]),
      boule('#e8413f', s * 0.72, 0.02, -0.02, [0.13, 0.19, 0.09], -s * 0.4), boule('#d93434', s * 0.82, -0.45, 0.25, 0.2), ...[-1, 0, 1].map((k) => piece(cone(0.045, 0.13), '#fff6df', { x: s * 0.82 + k * 0.09, y: -0.3, z: 0.34 })),
    ]),
    ...Array.from({ length: 11 }, (_, i) => piece(cone(0.13, 0.36, 8), i % 2 ? '#2b1a24' : '#43283a', { x: (i / 10 - 0.5) * 0.95, y: 0.6 - Math.abs(i / 10 - 0.5) * 0.45, z: 0.05, rz: -(i / 10 - 0.5) * 1.6 })),
  ],
  // Le dinosaure de l'espace.
  '🦖': () => [
    boule('#5a8bff', 0, 0.22, -0.02, [0.58, 0.5, 0.5]), boule('#5a8bff', 0, 0.02, 0.32, [0.5, 0.26, 0.42]), boule('#8a2340', 0, -0.2, 0.28, [0.4, 0.17, 0.36]), boule('#5a8bff', 0, -0.36, 0.26, [0.46, 0.15, 0.4]), boule('#ff8aa0', 0, -0.25, 0.42, [0.22, 0.06, 0.2]),
    ...yeux(0.32, 0.38, 0.3, 0.16, '#e06a12'), ...sourcils('#2f56c4', 0.32, 0.55, 0.38, 0.16), ...dents(7, 0.74, -0.12, 0.66, 0.16), ...dents(6, 0.6, -0.27, 0.6, 0.13, -1),
    ...[-1, 1].flatMap((s) => [boule('#2f56c4', s * 0.15, 0.14, 0.7, [0.05, 0.035, 0.03]), boule('#5a8bff', s * 0.66, -0.42, 0.1, [0.11, 0.24, 0.12], s * 0.7), ...[-1, 1].map((k) => piece(cone(0.04, 0.14), '#ffffff', { x: s * 0.8 + k * 0.05, y: -0.62, z: 0.14, rx: Math.PI }))]),
    ...[0, 1, 2, 3, 4].map((i) => piece(cone(0.15, 0.4), i % 2 ? '#ffe14d' : '#ff6fae', { x: (i - 2) * 0.2, y: 0.78 - Math.abs(i - 2) * 0.1, z: -0.1, rz: -(i - 2) * 0.35, t: [1, 1, 0.45] })),
    ...[[-0.3, 0.05], [0.4, 0.12], [0.1, 0.55]].map(([x, y]) => boule('#86adff', x, y, 0.36 - y * 0.1, [0.07, 0.06, 0.1])),
  ],
  // Le calmar géant.
  '🦑': () => [
    boule('#ff5fa8', 0, 0.35, 0, [0.48, 0.62, 0.44]), piece(cone(0.42, 0.6, 28), '#ff5fa8', { y: 0.86 }), ...[-1, 1].map((s) => boule('#ff8fc4', s * 0.42, 0.78, -0.05, [0.32, 0.17, 0.08], s * 0.7)), ...yeux(0.23, 0.18, 0.36, 0.18, '#3a1a6e'), ...sourcils('#b5327a', 0.23, 0.42, 0.42, 0.16),
    boule('#6e1f4d', 0, -0.1, 0.38, [0.13, 0.08, 0.06]), ...[[0.2, 0.75], [-0.18, 0.62], [0.05, 0.98]].map(([x, y]) => boule('#ffc2df', x, y, 0.33 - (y - 0.6) * 0.35, 0.05)),
    ...[-1.5, -1, -0.55, -0.15, 0.15, 0.55, 1, 1.5].flatMap((a, i) => tentacule(i % 2 ? '#ff7ab8' : '#ec4a96', a, 0.28, -0.12, 0.95, 0.15, i % 2 ? 0.14 : 0)),
  ],
}

const forme = reserve()

export const formeMonstre = (e: string) => forme(e, () => souder((MONSTRES[e] ?? MONSTRES['👾'])()))
export const formeBoss = (e: string) => forme('boss' + e, () => souder((BOSS[e] ?? BOSS['🐲'])()))

/** Un astéroïde plein de cratères, de rayon 1. */
export function formeRocher(n: number): BufferGeometry {
  return forme('rocher' + n, () => {
    const g = new IcosahedronGeometry(1, 9)
    const p = g.getAttribute('position')
    const crateres = Array.from({ length: 9 }, (_, i) => {
      const y = 1 - (i + 0.5) * (2 / 9)
      const a = i * 2.4 + n * 1.3
      return [Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y), 0.24 + ((i * 7 + n) % 4) * 0.07]
    })
    const teinte = piece(g, ['#a58d80', '#8f8a9e', '#a87f66'][n % 3])
    const c = teinte.getAttribute('color')
    const q = teinte.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      let f = 1 + 0.09 * Math.sin(x * 3 + n) * Math.cos(y * 4 + n) + 0.05 * Math.sin(z * 7 + x * 5)
      let ombre = 1
      for (const [cx, cy, cz, r] of crateres) {
        const d = Math.hypot(x - cx, y - cy, z - cz) / r
        if (d < 1) {
          f -= 0.13 * (1 - d * d)
          ombre = 0.62 + 0.3 * d
        } else if (d < 1.3) f += 0.035 * (1 - Math.abs(d - 1.15) / 0.15)
      }
      q.setXYZ(i, x * f, y * f, z * f)
      c.setXYZ(i, c.getX(i) * ombre, c.getY(i) * ombre, c.getZ(i) * ombre)
    }
    lisser(teinte)
    return teinte
  })
}

/** Recalcule des reliefs doux : les points au même endroit partagent leur orientation. */
function lisser(g: BufferGeometry) {
  g.computeVertexNormals()
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')]
  const sommes = new Map<string, [number, number, number]>()
  const cles: string[] = []
  for (let i = 0; i < p.count; i++) {
    const cle = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join()
    cles.push(cle)
    const s = sommes.get(cle) ?? [0, 0, 0]
    sommes.set(cle, [s[0] + n.getX(i), s[1] + n.getY(i), s[2] + n.getZ(i)])
  }
  cles.forEach((cle, i) => {
    const s = sommes.get(cle)!
    const l = Math.hypot(...s) || 1
    n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l)
  })
}

/** La soucoupe à attraper, large de 2. */
export const formeSoucoupe = () =>
  forme('soucoupe', () =>
    souder([
      boule('#c4cede', 0, 0, 0, [1, 0.24, 1]), boule('#8f9bb8', 0, -0.1, 0, [0.72, 0.24, 0.72]), piece(arc(0.98, 0.05, Math.PI * 2), '#ffd23f', { rx: Math.PI / 2 }),
      boule('#8ff0ff', 0, 0.17, 0, [0.44, 0.42, 0.44]), boule('#ffffff', 0.15, 0.42, 0.24, [0.1, 0.07, 0.05]),
      ...Array.from({ length: 10 }, (_, i) => piece(boule('#ffffff', 0, 0, 0, 1), ['#ff5c7a', '#ffe14d', '#5cf08a'][i % 3], { x: Math.sin(i * 0.628) * 0.8, y: 0.08, z: Math.cos(i * 0.628) * 0.8, t: 0.085 }, 1.6)),
    ]),
  )

export type SorteBonus = 'triple' | 'rapide' | 'bouclier'

/** Ce qu'il y a dans la bulle d'un bonus (rayon d'environ 0,7). */
export const formeBonus = (e: SorteBonus) =>
  forme('bonus' + e, () => {
    if (e === 'triple') return souder([-1, 0, 1].flatMap((i) => [
      piece(capsule(0.12, 0.4), '#ffffff', { x: i * 0.32, y: i ? -0.08 : 0.08, rz: -i * 0.25 }), piece(cone(0.13, 0.24), '#ff9b2f', { x: i * 0.42, y: i ? 0.27 : 0.46, rz: -i * 0.25 }), boule('#ffe14d', i * 0.24, i ? -0.42 : -0.28, 0, [0.08, 0.14, 0.08], i * 0.25),
    ]))
    const contour = (points: [number, number][], epais: number) =>
      silhouette((t) => points.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y))), epais, 0.05).rotateY(-Math.PI / 2)
    if (e === 'rapide') return piece(contour([[0.12, 0.7], [-0.42, -0.08], [-0.08, -0.08], [-0.2, -0.7], [0.42, 0.14], [0.06, 0.14], [0.3, 0.7]], 0.26), '#ffd91a')
    const ecu: [number, number][] = [[0, 0.62], [0.5, 0.42], [0.46, -0.12], [0, -0.64], [-0.46, -0.12], [-0.5, 0.42]]
    return souder([piece(contour(ecu, 0.22), '#ffffff'), piece(contour(ecu.map(([x, y]) => [x * 0.76, y * 0.76]), 0.3), '#38a8ff')])
  })

/** Le cœur rendu par un boss battu. */
export const formeCoeur = () =>
  forme('coeur', () => {
    const p = silhouette((s) => {
      s.moveTo(0, -0.9)
      s.bezierCurveTo(-1.5, 0.1, -0.9, 1.1, 0, 0.45)
      s.bezierCurveTo(0.9, 1.1, 1.5, 0.1, 0, -0.9)
    }, 0.6, 0.2)
    return piece(p.rotateY(-Math.PI / 2), '#ff3d5e')
  })

/** Le corps de la fusée, pointe en haut, haut de 2 (de -1 à 1). La couleur de l'enfant va sur la pointe et les ailerons. */
export function formesFusee(): { blanc: BufferGeometry; couleur: BufferGeometry } {
  const profil = (y: number) => (y > 0.15 ? 0.5 * Math.sqrt(Math.max(0, 1 - ((y - 0.15) / 0.9) ** 2.2)) : 0.5 - ((0.15 - y) / 0.95) ** 2 * 0.17)
  // Le corps est tourné comme un vase, d'une hauteur à l'autre.
  const tranche = (y1: number, y2: number, plus = 0) =>
    piece(new LatheGeometry(Array.from({ length: 21 }, (_, i) => y1 + ((y2 - y1) * i) / 20).map((y) => new Vector2(profil(y) + plus, y)), 40), '#ffffff')
  return {
    blanc: forme('fusee-blanc', () => {
      const g = souder([
        tranche(-0.8, 0.55), piece(cylindre(0.27, 0.36, 0.16, 28), '#6a7694', { y: -0.87 }), piece(cylindre(0.36, 0.3, 0.06, 28), '#4c5673', { y: -0.77 }),
        // Le tour du hublot et des rivets dorés.
        piece(arc(0.38, 0.055, Math.PI * 2), '#ffc93c', { y: 0.06, z: 0.44 }), piece(boule('#1c2a55', 0, 0.06, 0.36, [0.37, 0.37, 0.1]), '#1c2a55'),
        ...Array.from({ length: 8 }, (_, i) => boule('#fff3c4', Math.sin(i * 0.785) * 0.38, 0.06 + Math.cos(i * 0.785) * 0.38, 0.49, 0.026)),
      ])
      return g
    }),
    couleur: forme('fusee-couleur', () => {
      const aileron = silhouette((s) => {
        s.moveTo(0.36, 0)
        s.quadraticCurveTo(0.95, -0.2, 0.98, -0.95)
        s.quadraticCurveTo(0.7, -0.7, 0.3, -0.72)
      }, 0.14, 0.05).rotateY(-Math.PI / 2)
      return souder([
        tranche(0.55, 1.05), tranche(-0.55, -0.42, 0.012), piece(boule('#ffffff', 0, 1.06, 0, 0.055), '#ffffff'),
        piece(aileron, '#ffffff'), piece(aileron, '#ffffff', { ry: Math.PI }), piece(aileron, '#ffffff', { y: -0.32, ry: -Math.PI / 2, t: [0.8, 0.62, 0.8] }),
      ])
    }),
  }
}
