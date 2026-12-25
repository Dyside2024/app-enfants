import { CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, type BufferGeometry } from 'three'
import { piece, souder, type Place } from '../course3d/outils'
import { boule, reserve } from './base'
import { matiereGrain } from './textures'

/*
 * Les 18 animaux des enfants (profils/avatars.ts) en 3D. Ils regardent vers les z positifs, les pieds en y = 0,
 * et mesurent environ 2 unités. Tous ont le même corps ; la tête, les oreilles et les détails changent.
 */

const SOMBRE = '#2b2430'
const cone = (r: number, h: number) => new ConeGeometry(r, h, 20)
const arc = (r: number, e: number, a: number) => new TorusGeometry(r, e, 8, 20, a)
const capsule = (r: number, h: number) => new CapsuleGeometry(r, h, 6, 14)

type Pieces = BufferGeometry[]

interface Animal {
  couleur: string
  /** Ventre et museau. */
  clair: string
  /** Mains et pieds. */
  pattes?: string
  /** Pièces de la tête (centre de la tête = 0, rayon 0,62). */
  tete: () => Pieces
  /** Pièces ajoutées au corps (centre du corps = 0). */
  corps?: () => Pieces
  /** La queue, attachée dans le bas du dos. */
  queue?: () => Pieces
  /** Une aile, attachée dans le dos (celle de droite ; l'autre est en miroir). */
  aile?: () => Pieces
}

/** La même pièce à gauche et à droite. */
function paire(g: BufferGeometry, couleur: string, p: Place): Pieces {
  return [piece(g, couleur, p), piece(g, couleur, { ...p, x: -(p.x ?? 0), ry: -(p.ry ?? 0), rz: -(p.rz ?? 0) })]
}
function deux(couleur: string, x: number, y: number, z: number, t: number | [number, number, number], rz = 0): Pieces {
  return [boule(couleur, x, y, z, t, rz), boule(couleur, -x, y, z, t, -rz)]
}

/** Grands yeux brillants. */
function yeux(x = 0.25, y = 0.06, z = 0.53, t = 1): Pieces {
  return [
    ...deux(SOMBRE, x, y, z, [0.105 * t, 0.14 * t, 0.07]),
    ...[x, -x].flatMap((c) => [boule('#ffffff', c + 0.035, y + 0.055 * t, z + 0.055, 0.042 * t), boule('#ffffff', c - 0.03, y - 0.05 * t, z + 0.055, 0.02 * t)]),
  ]
}
const joues = (c = '#ff9aa8', y = -0.14) => deux(c, 0.4, y, 0.42, [0.1, 0.07, 0.05])
const sourire = (y = -0.27, z = 0.63) => piece(arc(0.09, 0.02, Math.PI), SOMBRE, { y, z, rz: Math.PI })

/** Museau tout rond, nez et sourire. */
function museau(clair: string, nez = SOMBRE, l = 0.27): Pieces {
  return [boule(clair, 0, -0.17, 0.49, [l, 0.2, 0.19]), boule(nez, 0, -0.08, 0.67, [0.085, 0.06, 0.05]), sourire(-0.19, 0.67)]
}
const pointues = (c: string, dedans: string): Pieces => [
  ...paire(cone(0.24, 0.46), c, { x: 0.38, y: 0.58, rz: -0.42 }),
  ...paire(cone(0.15, 0.32), dedans, { x: 0.375, y: 0.55, z: 0.11, rz: -0.42 }),
]
const rondes = (c: string, dedans: string, t = 0.24, x = 0.47, y = 0.44): Pieces => [
  ...deux(c, x, y, 0, [t, t, t * 0.6]),
  ...deux(dedans, x, y, t * 0.4, [t * 0.62, t * 0.62, t * 0.35]),
]
const crane = (c: string, l = 1): BufferGeometry => boule(c, 0, 0, 0, [0.66 * l, 0.6, 0.58])
const pompon = (c: string, t = 0.17) => (): Pieces => [boule(c, 0, 0.05, -0.1, t)]
/** Une queue faite de boules posées sur une courbe ; le bout peut changer de couleur. */
function longue(c: string, bout: string, e = 0.09, n = 15): () => Pieces {
  return () =>
    Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1)
      return boule(k > 0.72 ? bout : c, 0, 0.55 * k * k + 0.02, -0.75 * k, e * (k > 0.72 ? 1.15 : 1))
    })
}

const ANIMAUX: Record<string, Animal> = {
  '🦄': {
    couleur: '#ffffff', clair: '#ffe3f0', pattes: '#d9a6ff',
    tete: () => [
      crane('#ffffff'), ...yeux(0.28), ...joues(), ...pointues('#ffffff', '#ffb8d6'),
      boule('#ffd9ea', 0, -0.2, 0.5, [0.3, 0.22, 0.2]), ...deux('#e58fb5', 0.09, -0.15, 0.69, 0.03), sourire(-0.24, 0.68),
      piece(cone(0.11, 0.56), '#ffc93c', { y: 0.76, z: 0.24, rx: 0.3 }, 1.2, ['#fff0a8', 8]),
      ...['#ff6fae', '#ffb13d', '#ffe14d', '#63d98c', '#5cb8ff', '#a77bff'].map((c, i) => boule(c, 0, 0.56 - i * 0.21, -0.26 - Math.sin(i * 0.65) * 0.32, [0.17, 0.2, 0.2])),
      boule('#ff6fae', 0.16, 0.5, 0.26, [0.2, 0.12, 0.14], -0.5),
    ],
    queue: () => ['#ff6fae', '#ffe14d', '#63d98c', '#5cb8ff', '#a77bff'].map((c, i) => boule(c, 0, 0.1 - i * i * 0.03, -0.12 - i * 0.14, 0.15 - i * 0.012)),
  },
  '🦁': {
    couleur: '#f7b23b', clair: '#ffe6b0',
    tete: () => [
      ...Array.from({ length: 13 }, (_, i) => boule(i % 2 ? '#c4631d' : '#d97a26', Math.sin((i / 13) * Math.PI * 2) * 0.62, Math.cos((i / 13) * Math.PI * 2) * 0.58, -0.08, [0.27, 0.27, 0.26])),
      crane('#f7b23b', 0.95), ...yeux(), ...joues('#ff9a6b'), ...museau('#ffe6b0', '#8a3f1e'), ...rondes('#f7b23b', '#ffe6b0', 0.17, 0.46, 0.5),
    ],
    queue: longue('#f7b23b', '#c4631d', 0.07),
  },
  '🐱': {
    couleur: '#ffb43d', clair: '#fff1d2',
    tete: () => [
      crane('#ffb43d'), ...yeux(0.27, 0.06, 0.52, 1.1), ...joues(), ...museau('#fff1d2', '#ff7f8e', 0.24), ...pointues('#ffb43d', '#ffb6b0'),
      ...[-0.16, 0, 0.16].map((x) => boule('#e08a1c', x, 0.45, 0.33, [0.035, 0.15, 0.08], -x)),
      ...[-0.12, -0.22].flatMap((y) => paire(capsule(0.012, 0.3), '#ffffff', { x: 0.5, y, z: 0.45, rz: Math.PI / 2 + (y + 0.17) * 3 })),
    ],
    queue: longue('#ffb43d', '#fff1d2'),
  },
  '🐶': {
    couleur: '#c98a4e', clair: '#fff0dc',
    tete: () => [
      crane('#c98a4e'), boule('#fff0dc', 0, 0.12, 0.42, [0.13, 0.36, 0.2]), ...yeux(0.27), ...joues(), ...museau('#fff0dc', SOMBRE, 0.31),
      ...deux('#7d4a26', 0.62, 0.08, 0, [0.17, 0.4, 0.24], 0.22), boule('#ff7186', 0, -0.36, 0.6, [0.08, 0.11, 0.04]),
    ],
    corps: () => [piece(new TorusGeometry(0.3, 0.06, 10, 24), '#e8394a', { y: 0.36, rx: Math.PI / 2 }), boule('#ffd23f', 0, 0.28, 0.35, 0.08)],
    queue: longue('#c98a4e', '#fff0dc', 0.09, 12),
  },
  '🐼': {
    couleur: '#ffffff', clair: '#ffffff', pattes: SOMBRE,
    tete: () => [
      crane('#ffffff', 1.04), ...deux(SOMBRE, 0.26, 0.03, 0.47, [0.17, 0.2, 0.12], -0.4),
      ...deux('#ffffff', 0.25, 0.06, 0.55, [0.085, 0.1, 0.06]), ...deux(SOMBRE, 0.245, 0.06, 0.6, 0.055), ...deux('#ffffff', 0.225, 0.085, 0.65, 0.02),
      ...joues(), ...museau('#ffffff', SOMBRE, 0.22), ...rondes(SOMBRE, '#4a4250', 0.22),
    ],
    corps: () => [boule(SOMBRE, 0, 0.22, 0, [0.42, 0.2, 0.36])],
    queue: pompon('#ffffff'),
  },
  '🦊': {
    couleur: '#f5722a', clair: '#fff3e2', pattes: '#5a2e1c',
    tete: () => [
      crane('#f5722a', 1.02), ...deux('#fff3e2', 0.32, -0.2, 0.3, [0.29, 0.25, 0.27]), ...yeux(0.26), ...museau('#fff3e2', SOMBRE, 0.21),
      ...pointues('#f5722a', '#5a2e1c'),
    ],
    queue: () => [boule('#f5722a', 0, 0.18, -0.4, [0.2, 0.22, 0.42], 0, 0, 0.5), boule('#fff3e2', 0, 0.42, -0.72, [0.15, 0.17, 0.2], 0, 0, 0.5)],
  },
  '🐸': {
    couleur: '#5cc24a', clair: '#e4f7b8',
    tete: () => [
      crane('#5cc24a', 1.08), boule('#e4f7b8', 0, -0.27, 0.22, [0.5, 0.26, 0.38]), ...deux('#5cc24a', 0.31, 0.46, 0.16, 0.24), ...deux('#ffffff', 0.31, 0.49, 0.26, 0.19),
      ...deux(SOMBRE, 0.3, 0.49, 0.38, [0.1, 0.12, 0.08]), ...deux('#ffffff', 0.33, 0.54, 0.45, 0.035), ...joues('#ff9aa8', -0.05),
      piece(arc(0.3, 0.025, Math.PI), SOMBRE, { y: -0.03, z: 0.58, rz: Math.PI, rx: 0.15 }), ...deux('#3b8f30', 0.06, 0.13, 0.58, 0.022),
    ],
  },
  '🐰': {
    couleur: '#f4f0f6', clair: '#ffffff',
    tete: () => [
      crane('#f4f0f6'), ...yeux(0.26), ...joues(), ...museau('#ffffff', '#ff8fa8', 0.23),
      ...deux('#f4f0f6', 0.23, 0.92, -0.05, [0.15, 0.48, 0.1], -0.16), ...deux('#ffb3c6', 0.23, 0.92, 0.02, [0.085, 0.37, 0.07], -0.16),
      ...deux('#ffffff', 0.035, -0.33, 0.62, [0.034, 0.06, 0.02]),
    ],
    queue: pompon('#ffffff', 0.2),
  },
  '🐯': {
    couleur: '#ff9a2e', clair: '#fff3df',
    tete: () => [
      crane('#ff9a2e'), ...yeux(), ...museau('#fff3df', '#e8607a', 0.29), ...rondes('#ff9a2e', '#fff3df', 0.2),
      ...[-0.17, 0, 0.17].map((x) => boule(SOMBRE, x, 0.46, 0.31, [0.04, 0.17, 0.08], -x)),
      ...[0.1, -0.1].flatMap((y) => deux(SOMBRE, 0.6, y, 0.16, [0.06, 0.035, 0.18])),
    ],
    corps: () => [0.18, -0.02, -0.22].flatMap((y) => deux(SOMBRE, 0.37, y, -0.06, [0.05, 0.035, 0.2])),
    queue: longue('#ff9a2e', SOMBRE),
  },
  '🐻': {
    couleur: '#a5683a', clair: '#f1cf9f',
    tete: () => [crane('#a5683a', 1.02), ...yeux(), ...joues('#e88a6a'), ...museau('#f1cf9f'), ...rondes('#a5683a', '#f1cf9f')],
    queue: pompon('#a5683a'),
  },
  '🐨': {
    couleur: '#a3adbd', clair: '#eef2f7',
    tete: () => [
      crane('#a3adbd'), ...yeux(0.29), ...joues(), boule('#3d3a4a', 0, -0.08, 0.6, [0.13, 0.19, 0.11]), sourire(-0.3, 0.56),
      ...rondes('#a3adbd', '#f6c7d3', 0.33, 0.6, 0.32), ...deux('#eef2f7', 0.72, 0.16, 0.08, [0.13, 0.12, 0.1]),
    ],
    queue: pompon('#eef2f7', 0.12),
  },
  '🐵': {
    couleur: '#9a5f36', clair: '#f6cda0',
    tete: () => [
      crane('#9a5f36'), ...deux('#f6cda0', 0.2, 0.08, 0.38, [0.24, 0.26, 0.2]), boule('#f6cda0', 0, -0.2, 0.42, [0.38, 0.25, 0.23]),
      ...yeux(0.21, 0.08, 0.57, 0.95), ...deux('#6b3d20', 0.05, -0.1, 0.65, 0.022), piece(arc(0.15, 0.022, Math.PI), SOMBRE, { y: -0.19, z: 0.64, rz: Math.PI }),
      ...rondes('#9a5f36', '#f6cda0', 0.22, 0.68, 0.02), boule('#9a5f36', 0, 0.62, 0.05, [0.08, 0.14, 0.08], 0.4),
    ],
    queue: longue('#9a5f36', '#9a5f36', 0.065, 20),
  },
  '🦖': {
    couleur: '#4fb857', clair: '#d9f2a0',
    tete: () => [
      crane('#4fb857'), boule('#4fb857', 0, -0.16, 0.42, [0.44, 0.27, 0.36]), boule('#d9f2a0', 0, -0.3, 0.38, [0.38, 0.17, 0.34]), ...yeux(0.33, 0.17, 0.46),
      ...deux('#2f7d3c', 0.12, -0.06, 0.75, 0.03), ...[-0.24, -0.08, 0.08, 0.24].map((x) => piece(cone(0.05, 0.11), '#ffffff', { x, y: -0.31, z: 0.72 - Math.abs(x) * 0.4, rx: Math.PI })),
      ...[0, 1, 2].map((i) => piece(cone(0.13, 0.3), '#ffb13d', { y: 0.62 - i * 0.2, z: -0.1 - i * 0.24, rx: -0.4 - i * 0.5 })),
    ],
    corps: () => [0.22, -0.08].map((y) => piece(cone(0.12, 0.26), '#ffb13d', { y, z: -0.42, rx: -1.5 })),
    queue: () => [0, 1, 2, 3, 4].map((i) => boule('#4fb857', 0, -0.02 - i * 0.02, -0.12 - i * 0.17, 0.24 - i * 0.042)),
  },
  '🐬': {
    couleur: '#4aa5e0', clair: '#eaf7ff',
    tete: () => [
      crane('#4aa5e0'), boule('#eaf7ff', 0, -0.24, 0.2, [0.5, 0.32, 0.42]), boule('#4aa5e0', 0, -0.12, 0.7, [0.2, 0.1, 0.3]), boule('#eaf7ff', 0, -0.18, 0.68, [0.17, 0.08, 0.27]),
      ...yeux(0.33, 0.05, 0.45), ...joues('#ff9aa8', -0.12), piece(cone(0.17, 0.5), '#3a8cc7', { y: 0.68, z: -0.2, rx: -0.7, t: [0.5, 1, 1] }),
    ],
    queue: () => [boule('#4aa5e0', 0, 0, -0.2, [0.14, 0.12, 0.3]), ...deux('#3a8cc7', 0.2, 0.05, -0.55, [0.27, 0.05, 0.14], 0.2)],
  },
  '🦋': {
    couleur: '#6b5bd6', clair: '#cfc4ff',
    tete: () => [
      crane('#7d6ce8'), ...yeux(0.25, 0.04, 0.53, 1.15), ...joues(), sourire(-0.18, 0.56),
      ...paire(capsule(0.03, 0.45), '#3d3278', { x: 0.24, y: 0.75, rz: -0.35 }), ...deux('#ffd23f', 0.34, 1.02, 0, 0.09),
    ],
    aile: () => [
      boule('#ff7fc0', 0.6, 0.42, 0, [0.58, 0.48, 0.05], 0.5), boule('#ffb8dc', 0.63, 0.44, 0.02, [0.4, 0.32, 0.05], 0.5), boule('#ffe14d', 0.72, 0.5, 0.04, [0.17, 0.16, 0.05]),
      boule('#5cc8ff', 0.45, -0.25, 0, [0.4, 0.36, 0.05], -0.5), boule('#d4f2ff', 0.46, -0.26, 0.02, [0.23, 0.2, 0.05], -0.5),
    ],
  },
  '🐧': {
    couleur: '#33405e', clair: '#ffffff', pattes: '#ffa52e',
    tete: () => [
      crane('#33405e'), ...deux('#ffffff', 0.21, 0.04, 0.33, [0.26, 0.29, 0.25]), boule('#ffffff', 0, -0.2, 0.33, [0.35, 0.25, 0.23]), ...yeux(0.23, 0.07, 0.56),
      ...joues('#ff9aa8', -0.16), piece(cone(0.13, 0.28), '#ffa52e', { y: -0.09, z: 0.67, rx: Math.PI / 2, t: [1.2, 1, 0.75] }),
    ],
    corps: () => [piece(new TorusGeometry(0.3, 0.08, 10, 24), '#e8394a', { y: 0.36, rx: Math.PI / 2 }), boule('#e8394a', 0.2, 0.14, 0.38, [0.08, 0.2, 0.05], 0.15)],
  },
  '🐢': {
    couleur: '#7cc95a', clair: '#f3e3a5',
    tete: () => [crane('#7cc95a'), ...yeux(0.27, 0.08), ...joues(), ...deux('#4a8a35', 0.05, -0.08, 0.6, 0.02), piece(arc(0.17, 0.024, Math.PI), SOMBRE, { y: -0.14, z: 0.56, rz: Math.PI })],
    corps: () => [
      boule('#8a5a2e', 0, 0.02, -0.24, [0.55, 0.56, 0.36]), boule('#c08a4a', 0, 0.03, -0.3, [0.46, 0.47, 0.34]),
      ...[[0, 0.05], [0.26, 0.2], [-0.26, 0.2], [0.24, -0.18], [-0.24, -0.18]].map(([x, y]) => boule('#8a5a2e', x, y, -0.55 + Math.hypot(x, y) * 0.35, [0.11, 0.11, 0.1])),
    ],
    queue: () => [boule('#7cc95a', 0, -0.1, -0.35, [0.07, 0.07, 0.15])],
  },
  '🦉': {
    couleur: '#a9744a', clair: '#f3dcb2', pattes: '#ffa52e',
    tete: () => [
      crane('#a9744a'), ...deux('#f3dcb2', 0.24, 0.04, 0.4, [0.3, 0.31, 0.18]), ...deux('#ffc93c', 0.24, 0.05, 0.53, [0.19, 0.19, 0.07]), ...deux(SOMBRE, 0.23, 0.05, 0.58, [0.12, 0.13, 0.06]),
      ...deux('#ffffff', 0.265, 0.1, 0.635, 0.04), piece(cone(0.09, 0.22), '#ffa52e', { y: -0.13, z: 0.62, rx: 2.5 }),
      ...paire(cone(0.13, 0.34), '#7d5030', { x: 0.42, y: 0.55, rz: -0.6 }),
    ],
    corps: () => [0.12, -0.06, -0.22].flatMap((y, i) => (i % 2 ? [-0.1, 0.1] : [-0.18, 0, 0.18]).map((x) => boule('#d6a870', x, y, 0.38, [0.06, 0.05, 0.03]))),
    aile: () => [boule('#7d5030', 0.36, -0.06, 0.02, [0.42, 0.19, 0.07], -0.35), boule('#8f6040', 0.3, 0.04, 0.03, [0.34, 0.15, 0.07], -0.3)],
  },
}

/** Pelage pour la plupart des animaux, peau lisse ou écailles pour quelques-uns. */
export function pelage(emoji: string) {
  if ('🐸🐬🐧🦋'.includes(emoji)) return matiereGrain('peau', { echelle: 0.7, force: 0.1, relief: 0.025, mat: 0.38 })
  if ('🦖🐢'.includes(emoji)) return matiereGrain('ecaille', { echelle: 0.55, force: 0.26, relief: 0.05, mat: 0.5 })
  return matiereGrain('poil', { echelle: 1.15, force: 0.17, relief: 0.016, mat: 0.72 })
}

const forme = reserve()
function soudee(cle: string, f: () => Pieces): BufferGeometry {
  return forme(cle, () => souder(f()))
}

export interface Animal3D {
  groupe: Group
  /** `course` : avancée des pas ; `enLAir` de 0 à 1 ; `lance` de 0 (arrêté) à 1 (à fond). */
  animer: (temps: number, course: number, enLAir: number, lance: number) => void
  liberer: () => void
}

/** La tête seule (au hublot de la fusée). */
export function teteAnimal(emoji: string): BufferGeometry {
  const cle = ANIMAUX[emoji] ? emoji : '🐻'
  return soudee(cle + 'tete', ANIMAUX[cle].tete)
}

/** L'animal entier, prêt à courir. */
export function fabriquerAnimal(emoji: string): Animal3D {
  const cle = ANIMAUX[emoji] ? emoji : '🐻' // un animal inconnu ? un ours fera l'affaire
  const a = ANIMAUX[cle]
  const matiere = pelage(cle)
  const groupe = new Group()
  const montrer = (g: BufferGeometry, parent: Group, x = 0, y = 0, z = 0) => {
    const m = new Mesh(g, matiere)
    m.castShadow = true
    m.receiveShadow = true
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const pattes = a.pattes ?? a.couleur
  const buste = new Group()
  buste.position.y = 0.72
  groupe.add(buste)
  montrer(soudee(cle + 'corps', () => [boule(a.couleur, 0, 0, 0, [0.42, 0.45, 0.38]), boule(a.clair, 0, -0.03, 0.12, [0.31, 0.36, 0.3]), ...(a.corps?.() ?? [])]), buste)
  const tete = montrer(teteAnimal(cle), buste, 0, 0.86, 0.06)
  const queue = a.queue ? montrer(soudee(cle + 'queue', a.queue), buste, 0, -0.18, -0.32) : null
  const membre = (nom: string, long: number, bout: () => BufferGeometry) =>
    soudee(cle + nom, () => [piece(capsule(0.115, long), a.pattes === SOMBRE ? SOMBRE : a.couleur, { y: -long / 2 - 0.03 }), bout()])
  const jambe = membre('jambe', 0.24, () => boule(pattes, 0, -0.37, 0.07, [0.15, 0.1, 0.21]))
  const bras = membre('bras', 0.24, () => boule(pattes, 0, -0.32, 0.02, 0.125))
  const jambes = [-1, 1].map((c) => montrer(jambe, groupe, c * 0.2, 0.47, 0))
  const lesBras = [-1, 1].map((c) => montrer(bras, buste, c * 0.38, 0.2, 0.02))
  const ailes = a.aile
    ? [1, -1].map((c) => {
        const m = montrer(soudee(cle + 'aile' + c, () => a.aile!().map((g) => (c < 0 ? g.rotateY(Math.PI) : g))), buste, 0, 0.12, -0.34)
        return m
      })
    : []

  return {
    groupe,
    animer(temps, course, enLAir, lance) {
      const sol = 1 - enLAir
      jambes.forEach((j, i) => {
        const pas = Math.sin(course + i * Math.PI) * 1.05 * lance * sol
        j.rotation.x = pas + enLAir * (i ? -1.1 : 0.9)
        j.position.y = 0.47 + Math.max(0, Math.cos(course + i * Math.PI)) * 0.1 * lance * sol
      })
      lesBras.forEach((b, i) => {
        const c = i ? 1 : -1
        b.rotation.x = -Math.sin(course + i * Math.PI) * 1.1 * lance * sol - 0.3 * lance
        b.rotation.z = c * (0.35 + enLAir * 1.9)
      })
      buste.position.y = 0.72 + Math.abs(Math.sin(course)) * 0.09 * lance * sol + Math.sin(temps * 3) * 0.015 * (1 - lance)
      buste.rotation.x = 0.16 * lance * sol
      buste.rotation.y = Math.sin(course) * 0.12 * lance * sol
      tete.rotation.x = -0.12 * lance + Math.sin(course * 2) * 0.05 * lance * sol
      tete.rotation.z = Math.sin(temps * 2) * 0.06 * (1 - lance)
      if (queue) {
        queue.rotation.x = 0.25 + Math.sin(course * 2) * 0.2 * lance - enLAir * 0.5
        queue.rotation.y = Math.sin(temps * 7) * 0.35
      }
      ailes.forEach((m, i) => (m.rotation.y = (i ? -1 : 1) * (0.35 + Math.sin(temps * (12 + enLAir * 14)) * 0.55)))
    },
    liberer: () => matiere.dispose(),
  }
}

export const cylindre = (haut: number, bas: number, h: number, cotes = 24) => new CylinderGeometry(haut, bas, h, cotes)
