import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  ExtrudeGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { cartes, type Boule } from '../../../rendu/feuillage'
import { FABRIQUES_PAYSAGES } from './paysages'
import { auHasard, courber, hasard, imagePeinte, matiereDecor, matiereLumineuse, matiereRameaux, matiereSouple, piece, silhouette, souder } from './outils'

/*
 * Les paysages de la course (on en change tous les 50 mètres, en passant sous une arche, dans un ordre tiré au hasard),
 * les objets au bord de la route, les obstacles et les arches.
 */

export interface Decor {
  cielHaut: string
  cielBas: string // aussi la couleur de la brume au loin
  sol: string
  collines: string
  nuages: string
  soleil: string
  lumiere: string
  force: number // force du soleil
  ambiance: string
  forceAmbiance: number
  /** Ce qui se voit à l'horizon ou dans l'air (de 0 à 1). */
  montagnes: number
  immeubles: number
  neige: number
  nuit: number
  /** Le reste ne concerne que certains paysages. Au fond : un grand volcan, un grand château, le traîneau dans le ciel. */
  volcan?: number
  chateau?: number
  traineau?: number
  /** 1 = ce qui vole dans l'air monte (braises) au lieu de tomber (neige) ; `flocon` = sa couleur. */
  braises?: number
  flocon?: string
  /** La mer à droite de la route. */
  mer?: boolean
  /** Ce qui coule dans les rivières (de l'eau si rien n'est dit). */
  riviere?: 'lave' | 'chocolat'
  /** Objets au bord de la route : près, puis plus loin. Un nom répété sort plus souvent. */
  pres: string[]
  loin: string[]
}

/** Le grand saut reprend certains de ces paysages par leur numéro : ajouter les nouveaux à la fin. */
export const DECORS: Decor[] = [
  {
    // La campagne
    cielHaut: '#2f8fe8', cielBas: '#cdeeff', sol: '#77c94f', collines: '#6fb877', nuages: '#ffffff', soleil: '#fff3b0',
    lumiere: '#fff2d6', force: 2.1, ambiance: '#cfe8ff', forceAmbiance: 1.15, montagnes: 1, immeubles: 0, neige: 0, nuit: 0,
    pres: ['arbre', 'arbre', 'fleurs', 'fleurs', 'foin', 'barriere', 'barriere', 'buisson', 'vache'],
    loin: ['arbre', 'arbre', 'arbre', 'arbre', 'sapin', 'sapin', 'sapin', 'maison', 'maison', 'vache', 'moulin'],
  },
  {
    // La plage
    cielHaut: '#1ba3e8', cielBas: '#d8f6ff', sol: '#f3d692', collines: '#7fc4c9', nuages: '#ffffff', soleil: '#fff7c2',
    lumiere: '#fff0cc', force: 2.1, ambiance: '#d6f0ff', forceAmbiance: 1.1, montagnes: 0.45, immeubles: 0, neige: 0, nuit: 0, mer: true,
    pres: ['palmier', 'palmier', 'parasol', 'parasol', 'chateau', 'bouee', 'cabine'],
    loin: ['palmier', 'palmier', 'cabine', 'rochers'],
  },
  {
    // Le pôle Nord
    cielHaut: '#5fa4e0', cielBas: '#e6f4ff', sol: '#eef6fd', collines: '#a3c8ea', nuages: '#ffffff', soleil: '#fffdf0',
    lumiere: '#fff6ea', force: 1.75, ambiance: '#cfe0f7', forceAmbiance: 1.15, montagnes: 1.5, immeubles: 0, neige: 1, nuit: 0,
    pres: ['pingouin', 'pingouin', 'glacons', 'glacons', 'oursBlanc', 'poteauNord', 'rochersNeige', 'bonhomme'],
    loin: ['igloo', 'igloo', 'glacons', 'sapinNeige', 'sapinNeige', 'oursBlanc'],
  },
  {
    // La ville, la nuit
    cielHaut: '#1a1650', cielBas: '#e07a9a', sol: '#4b5a78', collines: '#3a2f6e', nuages: '#8a62a8', soleil: '#fff6da',
    lumiere: '#c9b8ff', force: 1.5, ambiance: '#8f86e0', forceAmbiance: 1.9, montagnes: 0, immeubles: 1, neige: 0, nuit: 1,
    pres: ['lampadaire', 'lampadaire', 'lampadaire', 'arbreVille', 'neon'],
    loin: ['immeuble', 'immeuble', 'immeuble', 'immeuble', 'arbreVille'],
  },
  {
    // Les champs
    cielHaut: '#4a9fe6', cielBas: '#fff0cf', sol: '#c9c253', collines: '#c2b45c', nuages: '#ffffff', soleil: '#ffe48a',
    lumiere: '#ffeec2', force: 2.2, ambiance: '#e2e8f0', forceAmbiance: 1.1, montagnes: 0.6, immeubles: 0, neige: 0, nuit: 0,
    pres: ['tournesols', 'tournesols', 'tournesols', 'ble', 'ble', 'ble', 'epouvantail', 'citrouilles', 'foin'],
    loin: ['ble', 'ble', 'tournesols', 'tracteur', 'grange', 'foin', 'arbre', 'moulin'],
  },
  {
    // Le village du Père Noël
    cielHaut: '#0f1f52', cielBas: '#6f9bd0', sol: '#dfeaf8', collines: '#5d7fb5', nuages: '#7f98c4', soleil: '#fff8dc',
    lumiere: '#d5dcff', force: 1.5, ambiance: '#a9bdf0', forceAmbiance: 1.6, montagnes: 1.2, immeubles: 0, neige: 1, nuit: 0.8, traineau: 1,
    pres: ['sapinNoel', 'sapinNoel', 'cadeaux', 'cadeaux', 'pereNoel', 'traineau', 'renne', 'sucre', 'bonhomme'],
    loin: ['sapinNoel', 'sapinNoel', 'chalet', 'chalet', 'sapinNeige', 'sapinNeige'],
  },
  {
    // Le volcan
    cielHaut: '#5a2038', cielBas: '#ffa05c', sol: '#6b5250', collines: '#6e3b41', nuages: '#8a5a62', soleil: '#ffdf9a',
    lumiere: '#ffd0a0', force: 2, ambiance: '#ffb59a', forceAmbiance: 1.35, montagnes: 0.8, immeubles: 0, neige: 1, nuit: 0,
    volcan: 1, braises: 1, flocon: '#ff9a2e', riviere: 'lave',
    pres: ['rocheLave', 'rocheLave', 'flaqueLave', 'flaqueLave', 'arbreBrule', 'dinosaure', 'palmier'],
    loin: ['petitVolcan', 'petitVolcan', 'dinosaure', 'rocheLave', 'palmier', 'arbreBrule'],
  },
  {
    // Le château
    cielHaut: '#5a8fe8', cielBas: '#ffe3f0', sol: '#86cc62', collines: '#8fbf8f', nuages: '#fff5fb', soleil: '#fff0c0',
    lumiere: '#fff0dc', force: 2.1, ambiance: '#dcdcff', forceAmbiance: 1.15, montagnes: 0.8, immeubles: 0, neige: 0, nuit: 0, chateau: 1,
    pres: ['etendard', 'etendard', 'chevalier', 'chevalier', 'buissonTaille', 'buissonTaille', 'dragon', 'fleurs'],
    loin: ['tour', 'tour', 'tente', 'tente', 'chateauFort', 'arbre', 'arbre'],
  },
  {
    // Le pays des bonbons
    cielHaut: '#ff8fce', cielBas: '#fff0fa', sol: '#ffb9da', collines: '#d79af0', nuages: '#ffffff', soleil: '#fff6b8',
    lumiere: '#fff2e2', force: 1.9, ambiance: '#ffe0f4', forceAmbiance: 1.15, montagnes: 1, immeubles: 0, neige: 0, nuit: 0, riviere: 'chocolat',
    pres: ['sucette', 'sucette', 'sucre', 'cupcake', 'guimauve', 'guimauve', 'donut'],
    loin: ['sucette', 'glace', 'glace', 'cupcake', 'donut', 'maisonPain'],
  },
]

const boite = (l: number, h: number, p: number) => new BoxGeometry(l, h, p)
const ronde = (l: number, h: number, p: number, r = 0.08) => new RoundedBoxGeometry(l, h, p, 2, r)
const tube = (haut: number, bas: number, h: number, cotes = 10) => new CylinderGeometry(haut, bas, h, cotes)
const cone = (r: number, h: number, cotes = 10) => new ConeGeometry(r, h, cotes)
const boule = new IcosahedronGeometry(1, 2)
const caillou = new IcosahedronGeometry(1, 1)

/** Un caillou irrégulier (les points sont poussés de façon régulière pour rester bien fermé). */
function rocher(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 1)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const f = 1 + 0.16 * Math.sin(x * 7 + y * 3) * Math.cos(z * 5 - y * 4)
    p.setXYZ(i, x * f, y * f, z * f)
  }
  g.computeVertexNormals()
  return g
}

/** Un toit à deux pentes, large de l, haut de h, profond de p, posé sur y = 0. */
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

/** Les boules d'un arbre : le cœur, sombre, puis de vraies feuilles autour (`rameaux`). */
const boulesArbre = (verts: string[]): Boule[] => [
  { x: 0, y: 3.1, z: 0, r: 1.5, plat: 0.9, couleur: verts[0] },
  { x: 0.75, y: 2.6, z: 0.4, r: 0.95, couleur: verts[1] },
  { x: -0.8, y: 2.8, z: 0.3, r: 0.95, couleur: verts[2] },
  { x: 0.1, y: 4.1, z: -0.1, r: 0.95, couleur: verts[1] },
]
const boulesBuisson: Boule[] = [
  { x: 0, y: 0.5, z: 0, r: 0.85, plat: 0.82, couleur: '#4fae4a' },
  { x: 0.8, y: 0.4, z: 0.2, r: 0.55, couleur: '#62c25a' },
]
const coeur = new IcosahedronGeometry(1, 1)
const sombre = new Color()
const coeurs = (boules: Boule[]) => boules.map((b) => piece(coeur, sombre.set(b.couleur).multiplyScalar(0.45).clone(), { x: b.x, y: b.y, z: b.z, t: [b.r * 0.92, b.r * 0.92 * (b.plat ?? 1), b.r * 0.92] }))
function arbre(verts: string[]): BufferGeometry {
  return souder([
    piece(tube(0.22, 0.38, 2.2), '#8a5a34', { y: 1.1 }),
    ...[-1, 1].map((s) => piece(tube(0.07, 0.13, 1.1, 7), '#7c5030', { x: s * 0.36, y: 2.1, rz: -s * 0.7 })),
    ...coeurs(boulesArbre(verts)),
  ])
}

function sapin(vert: string, clair: string, neige: boolean): BufferGeometry {
  const p = [piece(tube(0.2, 0.28, 1), '#7a4e2d', { y: 0.5 })]
  for (let k = 0; k < 3; k++) {
    const [r, y] = [1.6 - k * 0.4, 1.7 + k * 1.05]
    p.push(piece(cone(r, 1.9, 12), k === 1 ? clair : vert, { y, ry: k }))
    if (neige) p.push(piece(cone(r * 0.72, 1.36, 12), '#ffffff', { y: y + 0.33, ry: k }))
  }
  return souder(p)
}

function palmier(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let k = 0; k < 7; k++) p.push(piece(tube(0.2, 0.27, 0.8, 8), k % 2 ? '#a9774a' : '#96683e', { x: 0.045 * k * k, y: 0.38 + k * 0.7, rz: -0.03 * k * 2 }))
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    const vert = k % 2 ? '#2f9e58' : '#46bd6b'
    p.push(piece(boule, vert, { x: 1.7 + Math.cos(a) * 0.95, y: 5.15, z: Math.sin(a) * 0.95, ry: -a, rz: 0.1, t: [1.05, 0.1, 0.3] }))
    p.push(piece(boule, vert, { x: 1.7 + Math.cos(a) * 2.1, y: 4.72, z: Math.sin(a) * 2.1, ry: -a, rz: -0.72, t: [0.85, 0.09, 0.24] }))
  }
  for (const [x, z] of [[1.5, 0.2], [1.9, 0.15], [1.7, -0.25]]) p.push(piece(boule, '#6b4226', { x, y: 4.85, z, t: 0.2 }))
  return souder(p)
}

function maison(mur: string, couleurToit: string, neige: boolean): BufferGeometry {
  const p = [
    piece(boite(4, 2.6, 3.6), mur, { y: 1.3 }),
    piece(toit(4.9, 2, 4.3), couleurToit, { y: 2.55 }),
    piece(boite(0.55, 1.4, 0.55), '#b9543f', { x: 1.1, y: 4, z: -0.6 }),
    piece(boite(0.9, 1.6, 0.1), '#7a4e2d', { y: 0.8, z: 1.82 }),
  ]
  for (const x of [-1.3, 1.3]) {
    p.push(piece(boite(0.95, 0.95, 0.08), '#ffffff', { x, y: 1.55, z: 1.82 }))
    p.push(piece(boite(0.7, 0.7, 0.1), neige ? '#ffd46b' : '#8fd0f5', { x, y: 1.55, z: 1.84 }, neige ? 1.5 : 1))
  }
  if (neige) p.push(piece(toit(4.95, 2, 4.35), '#ffffff', { y: 2.72 }))
  return souder(p)
}

function moulin(): BufferGeometry {
  const p = [
    piece(tube(1, 1.6, 5, 14), '#fdf3df', { y: 2.5 }),
    piece(cone(1.3, 1.4, 14), '#d9553f', { y: 5.7 }),
    piece(boite(0.9, 1.5, 0.2), '#7a4e2d', { y: 0.75, z: 1.5 }),
    piece(boule, '#7a4e2d', { y: 4.4, z: 1.35, t: 0.28 }),
  ]
  for (let k = 0; k < 4; k++) {
    const a = 0.4 + (k * Math.PI) / 2
    p.push(piece(boite(0.7, 2.5, 0.08), k % 2 ? '#ffffff' : '#ffe3a3', { x: Math.sin(a) * -1.6, y: 4.4 + Math.cos(a) * 1.6, z: 1.45, rz: a }))
  }
  return souder(p)
}

function vache(): BufferGeometry {
  const p = [
    piece(ronde(1.7, 0.95, 0.9, 0.3), '#ffffff', { y: 1.1 }),
    piece(ronde(0.62, 0.62, 0.56, 0.18), '#ffffff', { x: -1.05, y: 1.5 }),
    piece(ronde(0.3, 0.34, 0.5, 0.12), '#f5a8b4', { x: -1.38, y: 1.38 }),
    piece(boule, '#33302f', { x: 0.35, y: 1.3, z: 0.36, t: [0.36, 0.28, 0.14] }),
    piece(boule, '#33302f', { x: -0.4, y: 1.1, z: 0.4, t: [0.24, 0.24, 0.1] }),
    piece(boule, '#33302f', { x: 0.1, y: 1.52, z: -0.1, t: [0.4, 0.12, 0.36] }),
    piece(boule, '#22201f', { x: -1.2, y: 1.62, z: 0.27, t: 0.06 }),
  ]
  for (const x of [-0.6, 0.6]) for (const z of [-0.28, 0.28]) p.push(piece(tube(0.12, 0.12, 0.7, 8), '#e9e4dd', { x, y: 0.35, z }))
  for (const z of [-0.32, 0.32]) p.push(piece(boule, '#33302f', { x: -0.95, y: 1.78, z, t: [0.08, 0.1, 0.18] }))
  return souder(p)
}

function fleurs(): BufferGeometry {
  const p: BufferGeometry[] = []
  const couleurs = ['#ff5c7a', '#ffd23f', '#ffffff', '#b57bff', '#ff8f3f']
  for (let k = 0; k < 14; k++) {
    const x = Math.sin(k * 2.4) * (0.35 + k * 0.1)
    const z = Math.cos(k * 2.4) * (0.35 + k * 0.1)
    const h = 0.5 + (k % 3) * 0.12
    p.push(piece(tube(0.03, 0.03, h, 5), '#3f9a45', { x, y: h / 2, z }))
    p.push(piece(caillou, couleurs[k % 5], { x, y: h, z, t: [0.19, 0.12, 0.19] }))
  }
  return souder(p)
}

function barriere(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let k = 0; k < 5; k++) p.push(piece(ronde(0.2, 1.1, 0.2, 0.05), '#ffffff', { y: 0.55, z: -2.8 + k * 1.4 }))
  for (const y of [0.45, 0.82]) p.push(piece(boite(0.08, 0.16, 5.8), '#f6f1e6', { y }))
  return souder(p)
}

function parasol(c: string): BufferGeometry {
  return souder([
    piece(tube(0.06, 0.06, 2.6, 8), '#f4f4f4', { y: 1.3, rz: 0.1 }),
    piece(cone(1.6, 0.8, 16), c, { x: -0.13, y: 2.7, rz: 0.1 }, 1, ['#ffffff', 8]),
    piece(ronde(0.9, 0.08, 2.1, 0.04), '#ffffff', { x: 1.5, y: 0.08, ry: 0.2 }),
    piece(ronde(0.5, 0.1, 2.1, 0.04), c, { x: 1.5, y: 0.09, ry: 0.2 }),
    piece(boule, '#ff5c7a', { x: -1.1, y: 0.35, z: 0.8, t: 0.35 }, 1, ['#ffffff', 6]),
  ])
}

function cabine(c: string): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let k = 0; k < 7; k++) p.push(piece(boite(0.32, 2.3, 2), k % 2 ? '#ffffff' : c, { x: -0.96 + k * 0.32, y: 1.35 }))
  p.push(piece(toit(2.8, 1, 2.5), c, { y: 2.45 }), piece(boite(0.8, 1.5, 0.08), '#fff6e0', { y: 0.95, z: 1.02 }))
  return souder(p)
}

function chateau(): BufferGeometry {
  const p = [piece(boite(1.8, 0.8, 1.8), '#e2b967', { y: 0.4 })]
  for (const x of [-0.9, 0.9]) {
    for (const z of [-0.9, 0.9]) p.push(piece(tube(0.36, 0.42, 1.4, 10), '#ecc777', { x, y: 0.7, z }), piece(cone(0.44, 0.6, 10), '#d9a94f', { x, y: 1.7, z }))
  }
  p.push(piece(tube(0.4, 0.5, 1.6, 10), '#ecc777', { y: 1.2 }), piece(tube(0.03, 0.03, 1, 5), '#ffffff', { y: 2.4 }), piece(boite(0.55, 0.34, 0.04), '#e8506a', { x: 0.28, y: 2.72 }))
  return souder(p)
}

function rochers(neige: boolean): BufferGeometry {
  const g = rocher()
  const p = [
    piece(g, neige ? '#8fa3ba' : '#b09a84', { y: 0.6, t: [1.3, 1, 1.1] }),
    piece(g, neige ? '#7f93ab' : '#9c8773', { x: 1.3, y: 0.35, z: 0.5, ry: 2, t: 0.65 }),
  ]
  if (neige) p.push(piece(boule, '#ffffff', { y: 1.25, t: [1.05, 0.42, 0.9] }), piece(boule, '#ffffff', { x: 1.3, y: 0.8, z: 0.5, t: [0.5, 0.22, 0.5] }))
  return souder(p)
}

function bonhomme(): BufferGeometry {
  const p = [
    piece(boule, '#ffffff', { y: 0.75, t: 0.9 }),
    piece(boule, '#ffffff', { y: 1.95, t: 0.65 }),
    piece(boule, '#ffffff', { y: 2.85, t: 0.48 }),
    piece(cone(0.1, 0.6, 8), '#ff8a2a', { y: 2.85, z: 0.7, rx: Math.PI / 2 }),
    piece(new TorusGeometry(0.48, 0.13, 8, 18), '#e8506a', { y: 2.45, rx: Math.PI / 2 }),
    piece(ronde(0.26, 0.8, 0.12, 0.05), '#e8506a', { x: 0.3, y: 2.05, z: 0.6 }),
    piece(tube(0.58, 0.58, 0.08, 16), '#2d2a3e', { y: 3.2 }),
    piece(tube(0.38, 0.38, 0.55, 16), '#2d2a3e', { y: 3.45 }),
  ]
  for (const x of [-0.17, 0.17]) p.push(piece(boule, '#22201f', { x, y: 2.98, z: 0.43, t: 0.07 }))
  for (const y of [1.8, 2.1]) p.push(piece(boule, '#22201f', { y, z: 0.63, t: 0.07 }))
  for (const c of [-1, 1]) p.push(piece(tube(0.05, 0.05, 1.2, 6), '#7a4e2d', { x: c * 1.0, y: 2.2, rz: c * -1 }))
  return souder(p)
}

function immeuble(mur: string, h: number, fenetres: string[]): BufferGeometry {
  const p = [
    piece(boite(6, h, 6), mur, { y: h / 2 }),
    piece(boite(6.4, 0.4, 6.4), mur, { y: h }, 1.4),
    piece(boite(1.6, 1.2, 1.6), mur, { x: 1.2, y: h + 0.7 }, 0.8),
  ]
  for (let y = 1.6, l = 0; y < h - 1; y += 1.9, l++) {
    for (let k = 0; k < 4; k++) {
      const allumee = (l * 5 + k * 3) % 7 !== 0
      const c = allumee ? fenetres[(l + k * 2) % fenetres.length] : '#26305c'
      const e = allumee ? 1.9 : 1
      const d = -2.1 + k * 1.4
      p.push(piece(boite(0.85, 1.1, 0.06), c, { x: d, y, z: 3.02 }, e))
      p.push(piece(boite(0.06, 1.1, 0.85), c, { x: 3.02, y, z: d }, e), piece(boite(0.06, 1.1, 0.85), c, { x: -3.02, y, z: d }, e))
    }
  }
  return souder(p)
}

function lampadaire(): BufferGeometry {
  // Le bras part vers les x négatifs : l'objet est retourné quand il est à gauche de la route.
  return souder([
    piece(tube(0.09, 0.14, 5.6, 8), '#5b6690', { y: 2.8 }),
    piece(tube(0.07, 0.07, 2, 8), '#5b6690', { x: -0.9, y: 5.55, rz: Math.PI / 2 - 0.1 }),
    piece(ronde(0.9, 0.16, 0.4, 0.06), '#5b6690', { x: -1.9, y: 5.66 }),
    piece(ronde(0.74, 0.12, 0.32, 0.05), '#ffe9a8', { x: -1.9, y: 5.54 }, 3),
  ])
}

function neon(c: string): BufferGeometry {
  return souder([
    piece(tube(0.12, 0.12, 2.6, 8), '#5b6690', { y: 1.3 }),
    piece(ronde(3, 1.7, 0.24, 0.1), '#241d52', { y: 3.2 }),
    piece(new TorusGeometry(0.5, 0.08, 8, 24), c, { x: -0.75, y: 3.2, z: 0.16 }, 2.6),
    piece(boule, '#ffe066', { x: -0.75, y: 3.2, z: 0.16, t: [0.24, 0.24, 0.05] }, 2.4),
    piece(ronde(1.2, 0.18, 0.08, 0.03), c, { x: 0.65, y: 3.55, z: 0.16 }, 2.6),
    piece(ronde(1.2, 0.18, 0.08, 0.03), '#6ef0ff', { x: 0.65, y: 3.2, z: 0.16 }, 2.4),
    piece(ronde(0.8, 0.18, 0.08, 0.03), '#ffe066', { x: 0.45, y: 2.85, z: 0.16 }, 2.4),
  ])
}

/** Les spectateurs du départ. */
function tribune(): BufferGeometry {
  const p: BufferGeometry[] = []
  const habits = ['#e8506a', '#3a8ee6', '#f5c518', '#2fb380', '#8e6cef', '#ff8f3f']
  const peaux = ['#f6cfae', '#c98f63', '#8a5a3c']
  for (let r = 0; r < 4; r++) {
    p.push(piece(boite(1.2, 0.7 + r * 0.7, 9), r % 2 ? '#f4f4f4' : '#d8dee8', { x: r * 1.2, y: (0.7 + r * 0.7) / 2 }))
    for (let k = 0; k < 7; k++) {
      const z = -3.9 + k * 1.3 + (r % 2) * 0.3
      const y = 0.7 + r * 0.7
      p.push(piece(caillou, habits[(k * 5 + r) % 6], { x: r * 1.2, y: y + 0.35, z, t: [0.32, 0.45, 0.36] }))
      p.push(piece(caillou, peaux[(k + r * 2) % 3], { x: r * 1.2, y: y + 0.98, z, t: 0.27 }))
    }
  }
  p.push(piece(boite(5.6, 0.2, 9.6), '#e8506a', { x: 2, y: 5.6, rz: 0.08 }))
  for (const z of [-4.5, 4.5]) p.push(piece(tube(0.1, 0.1, 5.6, 8), '#ffffff', { x: 4.2, y: 2.8, z }))
  return souder(p)
}

function voilier(): BufferGeometry {
  const s = new Shape()
  s.moveTo(0, 0)
  s.lineTo(2.2, 0)
  s.lineTo(0, 4.2)
  s.closePath()
  const voile = new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false })
  return souder([
    piece(ronde(4, 0.9, 1.3, 0.35), '#ffffff', { y: 0.4 }),
    piece(ronde(4.05, 0.2, 1.35, 0.08), '#e8506a', { y: 0.55 }),
    piece(tube(0.07, 0.07, 5, 6), '#7a4e2d', { y: 3 }),
    piece(voile, '#ffb03f', { x: 0.15, y: 1.1 }),
    piece(voile, '#ffffff', { x: -0.15, y: 1.1, ry: Math.PI, t: [0.7, 0.85, 1] }),
  ])
}

const VERTS: Record<string, string[][]> = {
  arbre: [['#3fa34d', '#55b95c', '#348f45'], ['#6cbf3f', '#86d152', '#58a835'], ['#2f9a62', '#45b178', '#278555'], ['#ff9db8', '#ffb8cc', '#f786a7']],
  arbreVille: [['#2f8f7a', '#3aa58c', '#267a68']],
}
const FABRIQUES: Record<string, (() => BufferGeometry)[]> = {
  arbre: VERTS.arbre.map((v) => () => arbre(v)),
  sapin: [() => sapin('#2f7d4f', '#3c9460', false)],
  sapinNeige: [() => sapin('#2f7d5f', '#3a8f70', true), () => sapin('#3a6f80', '#467f90', true)],
  buisson: [() => souder([...coeurs(boulesBuisson), piece(boule, '#e8506a', { x: 0.2, y: 1, z: 0.45, t: 0.12 }), piece(boule, '#e8506a', { x: -0.4, y: 0.8, z: 0.6, t: 0.12 })])],
  fleurs: [fleurs],
  foin: [() => souder([piece(tube(0.9, 0.9, 1.3, 20), '#e8bd55', { y: 0.9, rz: Math.PI / 2 }), piece(tube(0.62, 0.62, 1.34, 20), '#d1a03c', { y: 0.9, rz: Math.PI / 2 }), piece(tube(0.3, 0.3, 1.38, 20), '#e8bd55', { y: 0.9, rz: Math.PI / 2 })])],
  barriere: [barriere],
  vache: [vache],
  maison: [() => maison('#fff1d6', '#d9553f', false), () => maison('#d9ecff', '#4a78c9', false), () => maison('#ffe1e1', '#9a5bc0', false)],
  moulin: [moulin],
  palmier: [palmier],
  parasol: [() => parasol('#e8506a'), () => parasol('#3a8ee6'), () => parasol('#ff9d2e')],
  cabine: [() => cabine('#3a8ee6'), () => cabine('#e8506a'), () => cabine('#2fb380')],
  chateau: [chateau],
  bouee: [() => souder([piece(new TorusGeometry(0.75, 0.28, 12, 28), '#ff5a4d', { y: 0.8, rx: -0.5, ry: 0.4 }, 1, ['#ffffff', 8])])],
  rochers: [() => rochers(false)],
  rochersNeige: [() => rochers(true)],
  bonhomme: [bonhomme],
  chalet: [() => maison('#a8693c', '#7a4526', true), () => maison('#c2824d', '#8a3f2a', true)],
  immeuble: [
    () => immeuble('#4a4a9c', 15, ['#ffd76b', '#ffe9a8', '#ffb35c']),
    () => immeuble('#6a4a9c', 21, ['#ffe9a8', '#9fe6ff', '#ffd76b']),
    () => immeuble('#3c5aa0', 11, ['#ffd76b', '#ff9db8', '#ffe9a8']),
    () => immeuble('#8a4a8c', 17, ['#9fe6ff', '#ffe9a8']),
  ],
  arbreVille: VERTS.arbreVille.map((v) => () => arbre(v)),
  lampadaire: [lampadaire],
  neon: [() => neon('#ff5cc8'), () => neon('#5cf08a')],
  tribune: [tribune],
  voilier: [voilier],
  ...FABRIQUES_PAYSAGES,
}

/*
 * Les obstacles sont plus larges que la voiture n'est haute : ils se voient de loin.
 */
const OBSTACLES: Record<string, () => BufferGeometry> = {
  barriere: () => {
    const p: BufferGeometry[] = []
    for (const y of [0.75, 1.3]) for (let k = 0; k < 6; k++) p.push(piece(boite(0.4, 0.36, 0.14), k % 2 ? '#ffffff' : '#ff3d2e', { x: -1 + k * 0.4, y }))
    for (const x of [-0.95, 0.95]) {
      p.push(piece(boite(0.14, 1.5, 0.14), '#f0f0f0', { x, y: 0.75 }), piece(boite(0.24, 0.12, 0.9), '#3a3d48', { x, y: 0.06 }))
      p.push(piece(boule, '#ffb52e', { x, y: 1.65, t: 0.18 }, 1.7))
    }
    return souder(p)
  },
  rocher: () => {
    const g = rocher()
    return souder([
      piece(g, '#9aa3ae', { y: 0.7, t: [1.1, 0.95, 0.95] }),
      piece(g, '#838c98', { x: 0.75, y: 0.35, z: 0.55, ry: 1.4, t: 0.5 }),
      piece(g, '#aeb6c0', { x: -0.8, y: 0.3, z: 0.4, ry: 2.6, t: 0.42 }),
      piece(boule, '#74b85a', { x: -0.1, y: 1.42, t: [0.6, 0.2, 0.5] }),
    ])
  },
  tonneau: () => {
    const p = [piece(tube(0.62, 0.62, 1.6, 22), '#ffcc1f', { y: 0.8 }), piece(tube(0.63, 0.63, 0.45, 22), '#2d2a3e', { y: 0.8 })]
    for (const y of [0.08, 0.5, 1.1, 1.55]) p.push(piece(new TorusGeometry(0.62, 0.06, 8, 24), '#d9a800', { y, rx: Math.PI / 2 }))
    p.push(piece(tube(0.5, 0.5, 0.05, 20), '#e0b010', { y: 1.6 }), piece(tube(0.55, 0.55, 1.4, 20), '#ff5a3d', { x: 0.95, y: 0.55, z: 0.35, rx: Math.PI / 2 }))
    return souder(p)
  },
  caisse: () => {
    const p = [piece(boite(1.5, 1.5, 1.5), '#c98d4b', { y: 0.75 })]
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) p.push(piece(boite(0.2, 1.56, 0.2), '#8f5b2a', { x, y: 0.77, z }))
    for (const y of [0.1, 1.44]) for (const c of [-0.7, 0.7]) p.push(piece(boite(1.4, 0.2, 0.2), '#8f5b2a', { y, z: c }), piece(boite(0.2, 0.2, 1.4), '#8f5b2a', { x: c, y }))
    p.push(piece(boite(1.7, 0.18, 0.08), '#a56b34', { y: 0.77, z: 0.77, rz: 0.75 }))
    p.push(piece(boite(0.9, 0.9, 0.9), '#dba262', { x: 0.1, y: 1.98, ry: 0.4 }))
    return souder(p)
  },
  cones: () => {
    const p: BufferGeometry[] = []
    for (const [x, z] of [[-0.8, 0.1], [0, -0.1], [0.8, 0.1]]) {
      p.push(piece(boite(0.68, 0.1, 0.68), '#e8590c', { x, y: 0.05, z }), piece(tube(0.07, 0.27, 1.2, 16), '#ff7a1a', { x, y: 0.68, z }))
      p.push(piece(tube(0.155, 0.2, 0.26, 16), '#ffffff', { x, y: 0.68, z }), piece(tube(0.105, 0.13, 0.13, 16), '#ffffff', { x, y: 1.0, z }))
    }
    return souder(p)
  },
  pneus: () => {
    const p: BufferGeometry[] = []
    const g = new TorusGeometry(0.44, 0.2, 10, 22)
    for (const x of [-0.65, 0.65]) for (let k = 0; k < 3; k++) p.push(piece(g, k === 1 ? '#f4f4f4' : x < 0 ? '#e8506a' : '#3a8ee6', { x, y: 0.2 + k * 0.38, rx: Math.PI / 2 }))
    for (let k = 0; k < 2; k++) p.push(piece(g, k ? '#f4f4f4' : '#33343d', { y: 1.34 + k * 0.38, rx: Math.PI / 2 }))
    return souder(p)
  },
}

export type SorteObstacle = 'barriere' | 'rocher' | 'tonneau' | 'caisse' | 'cones' | 'pneus'
export const SORTES_OBSTACLES: SorteObstacle[] = ['barriere', 'rocher', 'tonneau', 'caisse', 'cones', 'pneus']

/** Un tremplin orange avec des flèches ; il commence en z = 0 et monte vers l'avant. */
function tremplin(largeur: number, longueur: number, hauteur: number): BufferGeometry {
  const pente = Math.atan2(hauteur, longueur)
  const p = [
    piece(
      silhouette((s) => {
        s.moveTo(0, 0)
        s.lineTo(longueur, 0)
        s.lineTo(longueur, hauteur)
        s.closePath()
      }, largeur, 0),
      '#ff8a1f',
    ),
  ]
  // Posé à plat puis incliné comme la rampe : le bord blanc et les flèches qui montrent le chemin.
  const surLaPente = (g: BufferGeometry) => g.rotateX(pente)
  const trajet = Math.hypot(longueur, hauteur)
  for (const x of [-1, 1]) p.push(surLaPente(piece(boite(0.16, 0.1, trajet), '#ffffff', { x: x * (largeur / 2 - 0.08), y: 0.03, z: -trajet / 2 })))
  p.push(surLaPente(piece(boite(largeur, 0.1, 0.22), '#ffffff', { y: 0.03, z: -trajet + 0.11 })))
  const colonnes = Math.round(largeur / 3)
  for (let c = 0; c < colonnes; c++) {
    const x = (c - (colonnes - 1) / 2) * 3
    for (let k = 0; k < 3; k++) for (const cote of [-1, 1]) p.push(surLaPente(piece(boite(1, 0.06, 0.3), '#ffe14d', { x: x + cote * 0.33, y: 0.04, z: -1.1 - k * 1.45, ry: cote * -0.75 }, 1.5)))
  }
  return souder(p)
}

export function objetTremplin(large: boolean, longueur: number, hauteur: number): Mesh {
  return montrer(forme(large ? 'grand-tremplin' : 'tremplin', () => tremplin(large ? 9 : 2.8, longueur, hauteur)))
}

function etoile(pointes: number, grand: number, petit: number): Shape {
  const s = new Shape()
  for (let k = 0; k < pointes * 2; k++) {
    const r = k % 2 ? petit : grand
    const a = (k * Math.PI) / pointes + Math.PI / 2
    if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  s.closePath()
  return s
}

// Chaque forme n'est fabriquée qu'une fois, la première fois qu'on en a besoin.
const formes = new Map<string, BufferGeometry>()
function forme(cle: string, fabriquer: () => BufferGeometry): BufferGeometry {
  let g = formes.get(cle)
  if (!g) formes.set(cle, (g = fabriquer()))
  return g
}

function montrer(g: BufferGeometry, ombre = true): Mesh {
  const m = new Mesh(g, matiereDecor)
  m.castShadow = ombre
  // Le relief est ajouté par la carte graphique : three.js ne peut pas deviner ce qui sort de l'écran.
  m.frustumCulled = false
  return m
}

/** Ce qui pousse ou qui flotte : le vent le fait bouger. */
const SOUPLES = new Set(['arbre', 'arbreVille', 'buisson', 'ble', 'tournesols', 'fleurs', 'palmier', 'sapin', 'sapinNeige', 'sapinNoel', 'etendard', 'buissonTaille'])
/** Les vraies feuilles d'un arbre ou d'un buisson, à poser par-dessus. */
const rameaux = (nom: string, i: number) =>
  forme('rameaux-' + nom + i, () => (nom === 'buisson' ? cartes(boulesBuisson, 0.72, 7, 3) : cartes(boulesArbre(VERTS[nom][i]), 1.15, 3.4, i)))

export function objetDecor(nom: string): Mesh {
  const i = Math.floor(Math.random() * FABRIQUES[nom].length)
  const m = montrer(forme(nom + i, FABRIQUES[nom][i]))
  if (SOUPLES.has(nom)) m.material = matiereSouple
  if (VERTS[nom] || nom === 'buisson') {
    const f = new Mesh(rameaux(nom, i), matiereRameaux())
    f.castShadow = f.receiveShadow = true
    f.frustumCulled = false
    m.add(f)
  }
  return m
}

export function objetObstacle(sorte: SorteObstacle): Mesh {
  return montrer(forme('o-' + sorte, OBSTACLES[sorte]))
}

const halo = courber(new MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.45, depthWrite: false }))

/** L'éclair du turbo : il se balance au-dessus d'un rond de lumière. */
export function objetEclair(): Group {
  const g = new Group()
  const eclair = forme('eclair', () => {
    const s = new Shape()
    const points = [[0.25, 1.15], [-0.6, -0.12], [-0.08, -0.12], [-0.3, -1.15], [0.6, 0.22], [0.08, 0.22], [0.5, 1.15]]
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    s.closePath()
    const e = new ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 })
    e.translate(0, 0, -0.1)
    // La face est jaune vif, la tranche orange : le volume se voit même sans ombre.
    const jaune = piece(e, '#ffd91a')
    const n = jaune.getAttribute('normal')
    const c = jaune.getAttribute('color')
    for (let i = 0; i < n.count; i++) if (Math.abs(n.getZ(i)) < 0.9) c.setXYZ(i, 1, 0.3, 0.01)
    return jaune
  })
  const m = new Mesh(eclair, matiereLumineuse)
  m.frustumCulled = false
  m.castShadow = true
  m.position.y = 1.5
  const rond = new Mesh(forme('rond', () => new CircleGeometry(1.15, 28).rotateX(-Math.PI / 2)), halo)
  rond.position.y = 0.04
  rond.frustumCulled = false
  g.add(m, rond)
  return g
}

export function objetEtoile(): Mesh {
  const g = forme('etoile', () => piece(new ExtrudeGeometry(etoile(5, 0.3, 0.14), { depth: 0.08, bevelEnabled: false }), '#ffd91a'))
  return new Mesh(g, matiereLumineuse)
}

function damier(ctx: CanvasRenderingContext2D, l: number, h: number, cote: number) {
  for (let x = 0; x < l / cote; x++) {
    for (let y = 0; y < h / cote; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#ffffff' : '#22232b'
      ctx.fillRect(x * cote, y * cote, cote, cote)
    }
  }
}

export interface Arche {
  groupe: Group
  /** Feux du départ : 0 = éteints, 1 à 3 = rouges allumés un par un, 4 = tous verts. */
  feux: (n: number) => void
  /** Monte la banderole au-dessus de nos yeux (`oeil` = hauteur de la caméra) : elle ne passe jamais devant la route. */
  degager: (oeil: number) => void
  liberer: () => void
}

/** Une grande arche au-dessus de la route : le départ (damier et feux) ou un palier (« 50 m »). */
export function objetArche(texte: string | null, couleur: string): Arche {
  const groupe = new Group()
  const haut = new Group() // tout ce qui est en l'air : la banderole, les ballons, les feux
  const p: BufferGeometry[] = []
  const poteaux: BufferGeometry[] = []
  for (const x of [-6.6, 6.6]) {
    for (let k = 0; k < 9; k++) poteaux.push(piece(tube(0.42, 0.42, 1.05, 16), k % 2 ? '#ffffff' : couleur, { x, y: 0.52 + k * 1.05 }))
    poteaux.push(piece(ronde(1.5, 0.5, 1.5, 0.12), '#3a3d48', { x, y: 0.25 }))
    p.push(piece(boule, '#ffd23f', { x, y: 10.7, t: 0.62 }))
    // Ballons.
    const teintes = ['#e8506a', '#ffd23f', '#2fb380', '#3a8ee6']
    teintes.forEach((c, k) => p.push(piece(boule, c, { x: x + Math.sin(k * 1.7) * 0.8, y: 8.2 + k * 0.55, z: 0.7, t: [0.42, 0.5, 0.42] })))
  }
  p.push(piece(ronde(13.6, 0.35, 0.7, 0.1), couleur, { y: 10.1 }), piece(ronde(13.6, 0.35, 0.7, 0.1), couleur, { y: 7.9 }))
  const cadre = montrer(souder(p))
  const pieds = montrer(souder(poteaux))
  const image: CanvasTexture = imagePeinte(1024, 160, (ctx) => {
    if (texte) {
      ctx.fillStyle = couleur
      ctx.fillRect(0, 0, 1024, 160)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, 200, 160)
      ctx.rect(824, 0, 200, 160)
      ctx.clip()
      damier(ctx, 1024, 160, 40)
      ctx.restore()
      ctx.font = '900 140px system-ui'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffffff'
      ctx.fillText(texte, 512, 88)
    } else damier(ctx, 1024, 160, 40)
  })
  const matiereToile = courber(new MeshBasicMaterial({ map: image }))
  const toile = new Mesh(new PlaneGeometry(12.6, 1.95), matiereToile)
  toile.position.set(0, 9, 0.3)
  toile.frustumCulled = false
  haut.add(cadre, toile)
  groupe.add(pieds, haut)

  const ampoules = texte
    ? []
    : [-1.5, 0, 1.5].map((x) => {
        const m = new Mesh(forme('ampoule', () => new SphereGeometry(0.5, 20, 14)), courber(new MeshBasicMaterial({ color: '#4a2020' })))
        m.position.set(x, 6.9, 0.3)
        m.frustumCulled = false
        haut.add(m)
        return m
      })
  if (!texte) {
    const boitier = montrer(forme('boitier', () => piece(ronde(4.8, 1.4, 0.5, 0.2), '#23242b', { y: 7 })))
    haut.add(boitier)
  }
  return {
    groupe,
    feux: (n) => ampoules.forEach((m, i) => m.material.color.set(n >= 4 ? '#3dff8a' : i < n ? '#ff3b30' : '#4a2020')),
    degager(oeil) {
      // Au départ on est arrêté ; aux paliers, la caméra peut monter en plein saut : on garde plus de marge.
      const monte = texte ? Math.max(0, oeil + 1.3 - 7.7) : Math.max(0, oeil + 0.4 - 6.2)
      haut.position.y = monte
      pieds.scale.y = 1 + monte / 9.5
    },
    liberer() {
      cadre.geometry.dispose()
      pieds.geometry.dispose()
      toile.geometry.dispose()
      matiereToile.dispose()
      image.dispose()
      for (const m of ampoules) m.material.dispose()
    },
  }
}

/** Ceux que l'on doit voir de face, et ceux qui sont plus beaux de profil. */
const DE_FACE = new Set(['tournesols', 'epouvantail', 'igloo', 'pingouin', 'oursBlanc', 'poteauNord', 'pereNoel', 'rocheLave', 'tour', 'chevalier', 'etendard', 'tente', 'dragon', 'sucre', 'sucette', 'donut', 'maisonPain'])
const DE_COTE = new Set(['tracteur', 'traineau', 'renne', 'dinosaure'])

/** Ce qui est posé au bord de la route : l'objet, sa place à gauche ou à droite, son orientation. */
export function poserAuBord(d: Decor, cote: -1 | 1, loin: boolean): Mesh {
  const nom = auHasard(loin ? d.loin : d.pres)
  const m = objetDecor(nom)
  let x = loin ? hasard(15, 32) : hasard(8.2, 11.5)
  let t = hasard(0.85, 1.2)
  let ry = hasard(0, Math.PI * 2)
  if (nom === 'barriere') [x, t, ry] = [7.4, 1, 0]
  else if (nom === 'lampadaire') [x, t, ry] = [7.4, 1, cote > 0 ? 0 : Math.PI]
  else if (nom === 'immeuble') [x, t, ry] = [hasard(15, 24), 1, 0]
  else if (nom === 'neon') [x, t, ry] = [10, 1, -cote * 0.35]
  else if (nom === 'grange' || nom === 'chateauFort' || nom === 'petitVolcan') [x, ry] = [hasard(19, 32), -cote * hasard(0.1, 0.5)]
  else if (nom === 'ble') [x, t, ry] = [loin ? hasard(13, 30) : 9.2, 1.2, 0]
  else if (DE_COTE.has(nom)) [x, ry] = [Math.max(x, 10), hasard(-0.5, 0.5) + (Math.random() < 0.5 ? Math.PI : 0)]
  else if (DE_FACE.has(nom)) ry = -cote * hasard(0.1, 0.6)
  else if (nom === 'maison' || nom === 'chalet' || nom === 'moulin' || nom === 'cabine' || nom === 'bonhomme') ry = -cote * hasard(0.3, 0.9)
  else if (nom === 'vache') ry = hasard(-0.6, 0.6)
  m.position.x = cote * x
  m.rotation.y = ry
  m.scale.setScalar(t)
  return m
}
