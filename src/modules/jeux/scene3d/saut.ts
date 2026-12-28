import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type CanvasTexture,
  type Material,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { DECORS, objetDecor, objetEtoile, type Decor } from '../course3d/decors'
import { auHasard, courbure, hasard, imagePeinte, matiereDecor, piece, souder } from '../course3d/outils'
import { attelageVolant, chateauFort, volcan } from '../course3d/paysages'
import { cylindre, fabriquerAnimal, type Animal3D } from './animaux'
import { Monde3D, Particules, bille, boule, imageHalo, ouater, reglageJeux, reserve } from './base'
import { FABRIQUES_LIEUX, LIEUX } from './lieux'
import { DEMI_MARE, Hauteurs, type StylePlateforme, formeOmbrelle, type PlateformeVue, type RiviereVue, type TresorVu } from './plateformes'
import { STYLE } from '../../../rendu/finition'
import { Reflet, SANS_REFLET } from '../../../rendu/miroir'
import { imageCalculee, imageChemin, imageSol, matiereGrain, nuances, ombreContact, preparerSol, type Sol } from './textures'
import { Papillons } from './vie'

/*
 * Le monde 3D du grand saut, vu de côté. Sauts.tsx garde les règles (sauts, chocs, cœurs, mètres) et donne
 * l'état de la partie à chaque image ; ici on ne fait que le montrer.
 * Repère : l'animal est en x = 0 et court vers les x positifs ; le chemin est en z = 0, le décor derrière (z négatifs).
 * Les objets du décor (arbres, maisons, vaches…) sont ceux de la course de voitures.
 */

export const UNITES = 10 // unités 3D pour 1 H
const PLACE_SOL = 0.79 // hauteur du sol à l'écran (fraction, depuis le haut)
const VUE_DROITE = 95 // jusqu'où le décor est construit
const VUE_GAUCHE = -75
const CHEMIN = 1.9 // demi-largeur du chemin

export type SorteObstacleSaut = 'rocher' | 'cactus' | 'buche' | 'champignon' | 'herisson' | 'caisse' | 'gluant'

export interface ObstacleVu {
  x: number // H
  e: SorteObstacleSaut
  taille: number // H
  largeur: number
  touche: boolean
  /** Secondes depuis qu'on a rebondi dessus (-1 = jamais) : le champignon se tasse, le gluant s'aplatit. */
  depuis: number
}

/** Un fruit à attraper : place et hauteur en H, `e` = sa sorte. */
export interface FruitVu {
  x: number
  y: number
  e: number
  pris: boolean
}
/** Un trampoline ; `depuis` = secondes depuis le rebond (-1 = pas encore utilisé). */
export interface TrampolineVu {
  x: number
  depuis: number
}

export interface EtatSaut {
  dt: number
  temps: number
  distance: number // H
  vitesse: number // H par seconde
  hauteur: number // H
  vy: number
  auSol: boolean
  enJeu: boolean
  clignote: number
  /** Secondes depuis la fin de la partie (-1 = en jeu). */
  perdu: number
  obstacles: ObstacleVu[]
  fruits: FruitVu[]
  trampolines: TrampolineVu[]
  plateformes: PlateformeVue[]
  rivieres: RiviereVue[]
  tresors: TresorVu[]
  /** Hauteur de ce qu'il y a sous les pieds (sol ou plateforme), en H. */
  sol: number
  /** Descente sous les pieds, sur un toboggan. */
  pente: number
  /** Il descend doucement, sous son ombrelle. */
  plane: boolean
  /** Secondes de mode super restantes (0 = normal). */
  superbe: number
}

// --- Les paysages : ceux de la course, plus le pays des bonbons ---

interface Paysage extends Decor {
  chemin: string
  texture: Sol
  /** Hauteur des brins d'herbe (0 = pas d'herbe). */
  brins: number
  /** Les petites choses au bord du chemin (numéro dans TOUFFES), et l'allure des plateformes. */
  touffe: number
  plateforme: StylePlateforme
  /** Ce qu'on voit à mi-distance, si ce n'est pas la même chose qu'au loin. */
  milieu?: string[]
}
const BONBONS: Paysage = {
  cielHaut: '#ff9fd0', cielBas: '#fff0d9', sol: '#a8eccb', collines: '#ffb3d9', nuages: '#fff4fa', soleil: '#fff6c9',
  lumiere: '#fff0e6', force: 2, ambiance: '#ffe3f3', forceAmbiance: 1.2, montagnes: 1, immeubles: 0, neige: 0, nuit: 0, chemin: '#ffd7a3', texture: 'bonbon', brins: 0.75, touffe: 1, plateforme: 'bonbon',
  pres: ['sucette', 'sucette', 'canne', 'guimauves', 'guimauves'],
  loin: ['sucette', 'sucette', 'canne', 'glace', 'glace', 'gateau', 'guimauves'],
}
const PAYSAGES: Paysage[] = [
  // Tout près du chemin (`pres`) : rien qui ressemble à un obstacle (pas de vaches, de foin, de citrouilles…).
  { ...DECORS[0], chemin: '#dba768', texture: 'herbe', brins: 1, touffe: 0, plateforme: 'herbe', pres: ['arbre', 'arbre', 'fleurs', 'fleurs', 'barriere', 'barriere', 'buisson'] },
  BONBONS,
  { ...DECORS[1], chemin: '#dcae63', texture: 'sable', brins: 0, touffe: 2, plateforme: 'ponton', mer: true },
  // Le pôle Nord
  { ...DECORS[2], chemin: '#c3d6ec', texture: 'neige', brins: 0, touffe: 3, plateforme: 'glace', pres: ['pingouin', 'pingouin', 'sapinNeige', 'sapinNeige', 'poteauNord', 'oursBlanc', 'bonhomme'] },
  { ...DECORS[3], chemin: '#8790b8', texture: 'bitume', brins: 0, touffe: 4, plateforme: 'neon', milieu: ['arbreVille', 'arbreVille', 'neon', 'lampadaire'] },
  // Les champs
  { ...DECORS[4], chemin: '#c98f55', texture: 'champ', brins: 0.8, touffe: 0, plateforme: 'herbe', pres: ['tournesols', 'tournesols', 'ble', 'ble', 'barriere'] },
  // Le village du Père Noël
  { ...DECORS[5], chemin: '#b9c4ea', texture: 'neige', brins: 0, touffe: 3, plateforme: 'glace', pres: ['sapinNoel', 'sapinNoel', 'sucre', 'pereNoel'] },
  // Le volcan
  { ...DECORS[6], chemin: '#a08680', sol: '#ffffff', texture: 'lave', brins: 0, touffe: 5, plateforme: 'lave', pres: ['arbreBrule', 'arbreBrule', 'rocheLave'] },
  // Le château
  { ...DECORS[7], chemin: '#cdbfa8', texture: 'herbe', brins: 0.8, touffe: 0, plateforme: 'pierre', pres: ['etendard', 'etendard', 'buissonTaille', 'chevalier'] },
  { ...LIEUX.dinos, chemin: '#b98a5c', texture: 'herbe', brins: 1.25, touffe: 6, plateforme: 'jungle' },
  { ...LIEUX.desert, chemin: '#d59c5b', texture: 'sable', brins: 0, touffe: 5, plateforme: 'gres' },
  { ...LIEUX.lune, chemin: '#8d91ad', texture: 'lune', brins: 0, touffe: 7, plateforme: 'lune' },
]

/** L'ordre des paysages, tiré au hasard à chaque partie : on les voit tous avant d'en revoir un. */
function tirerOrdre(precedent = -1): number[] {
  const ordre = PAYSAGES.map((_, i) => i)
  for (let i = ordre.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1))
    ;[ordre[i], ordre[k]] = [ordre[k], ordre[i]]
  }
  // Pas deux fois de suite le même, même en recommençant une partie.
  if (ordre[0] === precedent) ordre.push(ordre.shift()!)
  return ordre
}
let premierPrecedent = -1

const forme = reserve()
const boite = (l: number, h: number, p: number, r = 0.08) => new RoundedBoxGeometry(l, h, p, 3, r)
const cone = (r: number, h: number, n = 24) => new ConeGeometry(r, h, n)
const anneau = (r: number, e: number) => new TorusGeometry(r, e, 10, 30)
const capsule = (r: number, h: number) => new CapsuleGeometry(r, h, 6, 16)

/** Une sucette en spirale : des anneaux de deux couleurs. */
function sucette(c1: string, c2: string): BufferGeometry {
  const p = [piece(cylindre(0.09, 0.09, 3.4, 8), '#ffffff', { y: 1.7 }), piece(cylindre(1.15, 1.15, 0.4, 32), c1, { y: 4.1, rx: Math.PI / 2 }, 1, [c2, 12])]
  p.push(piece(anneau(1.15, 0.2), c1, { y: 4.1 }), piece(cylindre(0.5, 0.5, 0.46, 24), c2, { y: 4.1, rx: Math.PI / 2 }), piece(cylindre(0.24, 0.24, 0.5, 20), c1, { y: 4.1, rx: Math.PI / 2 }))
  p.push(boule('#ff5c9a', 0.22, 2.85, 0.1, [0.28, 0.16, 0.1], 0.4), boule('#ff5c9a', -0.22, 2.85, 0.1, [0.28, 0.16, 0.1], -0.4))
  return souder(p)
}
function canne(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let i = 0; i < 24; i++) {
    const k = i - 14
    const a = (k / 9) * Math.PI
    const [x, y] = k < 0 ? [0, 0.2 + i * 0.2] : [0.75 - Math.cos(a) * 0.75, 3 + Math.sin(a) * 0.75]
    p.push(boule(i % 4 < 2 ? '#ffffff' : '#ff4d6d', x, y, 0, 0.24))
  }
  return souder(p)
}
function glace(b1: string, b2: string, b3: string): BufferGeometry {
  const p = [piece(cone(0.95, 2.4), '#e8a95c', { y: 1.2, rx: Math.PI }, 1, ['#d18f43', 14]), piece(anneau(0.9, 0.16), '#f2bd75', { y: 2.35, rx: Math.PI / 2 })]
  p.push(boule(b1, -0.35, 2.95, 0, 0.82), boule(b2, 0.45, 3.05, 0.1, 0.78), boule(b3, 0.05, 3.95, 0, 0.8), boule('#ff3d5a', 0.05, 4.85, 0, 0.25))
  for (let i = 0; i < 16; i++) p.push(piece(capsule(0.035, 0.12), ['#ff5c9a', '#5cc8ff', '#ffe14d'][i % 3], { x: 0.05 + Math.sin(i * 2.4) * 0.66, y: 4.1 + (i % 4) * 0.12, z: Math.cos(i * 2.4) * 0.62, rz: i }))
  return souder(p)
}
function gateau(): BufferGeometry {
  const p: BufferGeometry[] = []
  ;[['#ffb3d1', 2.4, 0.9], ['#fff3dc', 1.75, 2.35], ['#b9a2ff', 1.1, 3.7]].forEach(([c, r, y]) => {
    const [rayon, haut] = [r as number, y as number]
    p.push(piece(cylindre(rayon, rayon, 1.5, 36), c as string, { y: haut }), piece(cylindre(rayon * 1.03, rayon * 1.03, 0.25, 36), '#ffffff', { y: haut + 0.72 }))
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      p.push(boule('#ffffff', Math.sin(a) * rayon, haut + 0.55, Math.cos(a) * rayon, [rayon * 0.16, 0.22 + (i % 3) * 0.1, rayon * 0.12]))
    }
  })
  p.push(piece(cylindre(0.1, 0.1, 0.8, 10), '#5cc8ff', { y: 4.9 }), piece(boule('#ffb52e', 0, 5.5, 0, [0.14, 0.24, 0.14]), '#ffb52e', {}, 1.6))
  return souder(p)
}
const guimauves = () =>
  souder([
    piece(boite(1.1, 0.9, 1.1, 0.32), '#ffd1e3', { y: 0.45 }), piece(boite(1, 0.85, 1, 0.3), '#ffffff', { x: 1.1, y: 0.42, z: 0.3, ry: 0.4 }),
    piece(boite(0.95, 0.8, 0.95, 0.28), '#c9e8ff', { x: 0.5, y: 1.25, z: 0.1, ry: 0.7 }), boule('#ff5c7a', -0.95, 0.28, 0.4, 0.28), boule('#ffd23f', 1.95, 0.25, 0.6, 0.25), boule('#63d98c', -0.5, 0.22, 0.95, 0.22),
  ])

const FABRIQUES: Record<string, (() => BufferGeometry)[]> = {
  sucette: [() => sucette('#ff5c9a', '#ffffff'), () => sucette('#5cc8ff', '#fff3a8'), () => sucette('#a77bff', '#ffd1ee')],
  canne: [canne],
  glace: [() => glace('#ff9ec4', '#fff3dc', '#a6e8cf'), () => glace('#9a5f36', '#ffd23f', '#ff9ec4')],
  gateau: [gateau],
  guimauves: [guimauves],
  ...FABRIQUES_LIEUX,
}
function montrer(g: BufferGeometry): Mesh {
  const m = new Mesh(g, matiereDecor)
  m.castShadow = true
  return m
}

/** Les matières du décor, partagées par tous les objets : feuillage, bois, murs, pierre, sucre. */
const MATIERES = {
  feuille: matiereGrain('feuille', { echelle: 0.42, force: 0.5, relief: 0.14, mat: 0.85, pied: 0.9 }),
  bois: matiereGrain('bois', { echelle: 0.32, force: 0.34, relief: 0.07, mat: 0.8, pied: 0.7 }),
  mur: matiereGrain('crepi', { echelle: 0.35, force: 0.24, relief: 0.07, mat: 0.85, pied: 0.7 }),
  pierre: matiereGrain('pierre', { echelle: 0.4, force: 0.5, relief: 0.2, mat: 0.9, pied: 0.7 }),
  sucre: matiereGrain('peau', { echelle: 0.5, force: 0.1, relief: 0.03, mat: 0.3, pied: 0.6 }),
  /** Ce qui pousse : le tronc et le feuillage se balancent ensemble. */
  plante: matiereGrain('feuille', { echelle: 0.42, force: 0.5, relief: 0.14, mat: 0.85, pied: 0.9, souple: 1 }),
}
const PLANTES = new Set(['arbre', 'arbreVille', 'buisson', 'ble', 'tournesols', 'fleurs', 'palmier', 'sapin', 'sapinNeige', 'sapinNoel', 'buissonTaille', 'fougere', 'arbreGeant'])
const MATIERE_DE: Record<string, keyof typeof MATIERES> = {
  arbre: 'feuille', sapin: 'feuille', sapinNeige: 'feuille', buisson: 'feuille', arbreVille: 'feuille', palmier: 'feuille', foin: 'bois', barriere: 'bois', chalet: 'bois', cabine: 'bois',
  longcou: 'sucre', tyrannosaure: 'sucre', stegosaure: 'sucre', fougere: 'feuille', arbreGeant: 'feuille', chameau: 'sucre', rocheRouge: 'pierre', pyramide: 'pierre', cruches: 'mur', oeufs: 'bois', fuseePosee: 'sucre', dome: 'sucre', soucoupePosee: 'sucre', astronaute: 'sucre', drapeau: 'sucre', antenne: 'sucre', caillouLune: 'pierre',
  igloo: 'sucre', pingouin: 'sucre', oursBlanc: 'sucre', glacons: 'sucre', poteauNord: 'sucre', sapinNoel: 'feuille', pereNoel: 'sucre', cadeaux: 'sucre', traineau: 'bois', renne: 'sucre', sucre: 'sucre', grange: 'bois', epouvantail: 'bois', tracteur: 'sucre', citrouilles: 'sucre', ble: 'feuille', tournesols: 'feuille',
  petitVolcan: 'pierre', rocheLave: 'pierre', arbreBrule: 'bois', dinosaure: 'sucre', dragon: 'sucre', chevalier: 'sucre', tour: 'pierre', chateauFort: 'pierre', buissonTaille: 'feuille',
  rochers: 'pierre', rochersNeige: 'pierre', chateau: 'pierre', sucette: 'sucre', canne: 'sucre', glace: 'sucre', gateau: 'sucre', guimauves: 'sucre',
}
/** Les objets de la course qui se regardent de face. */
const DE_FACE = ['igloo', 'pingouin', 'oursBlanc', 'poteauNord', 'pereNoel', 'cadeaux', 'traineau', 'renne', 'sucre', 'grange', 'epouvantail', 'tracteur', 'citrouilles', 'tournesols', 'petitVolcan', 'dinosaure', 'dragon', 'chevalier', 'tour', 'chateauFort', 'etendard', 'tente']
/** Largeur de l'ombre posée au pied des objets. */
const PIED: Record<string, number> = { arbre: 4.4, sapin: 4, sapinNeige: 4, palmier: 3, maison: 6.6, chalet: 6.6, moulin: 5.4, cabine: 4, immeuble: 11, gateau: 7, glace: 2.4, vache: 3, longcou: 7, tyrannosaure: 4.5, stegosaure: 5, arbreGeant: 3.4, pyramide: 11, chameau: 3.6, tenteDesert: 5.4, rocheRouge: 3.6, fuseePosee: 3.6, dome: 5.6, soucoupePosee: 4, astronaute: 2, igloo: 5, pingouin: 1.8, oursBlanc: 3.6, sapinNoel: 4, pereNoel: 2.4, cadeaux: 3, traineau: 4, renne: 2.6, grange: 6.6, tracteur: 4, chevalier: 2, tour: 4, buisson: 3, arbreVille: 4.4, guimauves: 4.5, bonhomme: 2.8 }

function objet(nom: string): Mesh {
  const f = FABRIQUES[nom]
  const i = f ? Math.floor(Math.random() * f.length) : 0
  const m = f ? montrer(forme(nom + i, f[i])) : objetDecor(nom)
  // Les fenêtres et les néons de la ville restent lumineux : pas de grain dessus.
  if (nom !== 'immeuble' && nom !== 'neon' && nom !== 'lampadaire') m.material = MATIERES[PLANTES.has(nom) ? 'plante' : MATIERE_DE[nom] ?? 'mur']
  m.receiveShadow = true
  if (PIED[nom]) m.add(ombreContact(PIED[nom], PIED[nom] * 0.9, 0.42))
  return m
}

/** Une petite touffe au bord du chemin, dans les couleurs du paysage. */
const TOUFFES: (() => BufferGeometry)[] = [
  () => touffe('#4fae3a', '#6fcf4a', ['#ff5c7a', '#ffd23f', '#ffffff']),
  () => touffe('#7ed9ae', '#c2f5dc', ['#ff5c9a', '#5cc8ff', '#ffe14d']),
  () => souder([bille('#fff3dc', 0, 0.09, 0, [0.22, 0.1, 0.18]), bille('#ffb59a', 0.45, 0.07, 0.1, [0.13, 0.08, 0.13]), bille('#d9b06a', -0.5, 0.1, -0.05, [0.3, 0.14, 0.2])]),
  () => souder([bille('#ffffff', 0, 0.04, 0, [0.6, 0.22, 0.35]), bille('#ffffff', 0.55, 0.03, 0.08, [0.35, 0.15, 0.25])]),
  () => souder([bille('#5b6690', 0, 0.1, 0, [0.24, 0.16, 0.2]), bille('#3fa08c', 0.35, 0.16, 0, [0.28, 0.24, 0.2])]),
  // Des petits cailloux, à la couleur du sol.
  () => souder([bille('#a08c84', 0, 0.07, 0, [0.26, 0.13, 0.2]), bille('#8a766f', 0.4, 0.05, 0.08, [0.14, 0.09, 0.13]), bille('#b7a49b', -0.36, 0.05, 0.05, [0.12, 0.08, 0.12])]),
  () => touffe('#3f9c48', '#7ed05a', ['#ff8f3f', '#ffe14d', '#ff8f3f']),
  () => souder([bille('#a9adc4', 0, 0.06, 0, [0.24, 0.12, 0.19]), bille('#8f94ae', 0.38, 0.04, 0.08, [0.13, 0.08, 0.12]), bille('#d9dcea', -0.34, 0.04, 0.05, [0.11, 0.07, 0.11])]),
]
function touffe(vert: string, clair: string, fleurs: string[]): BufferGeometry {
  const p: BufferGeometry[] = []
  for (let i = 0; i < 9; i++) p.push(piece(cone(0.055, 0.5 + (i % 3) * 0.14, 5), i % 2 ? vert : clair, { x: -0.36 + i * 0.09, y: 0.2, z: Math.sin(i * 2) * 0.1, rz: (4 - i) * 0.12 }))
  fleurs.forEach((c, i) => {
    const x = -0.3 + i * 0.32
    for (let k = 0; k < 5; k++) p.push(bille(c, x + Math.sin(k * 1.257) * 0.085, 0.56 + (i % 2) * 0.12 + Math.cos(k * 1.257) * 0.085, 0.1, [0.06, 0.06, 0.03]))
    p.push(bille(c === '#ffd23f' ? '#ff8f3f' : '#ffd23f', x, 0.56 + (i % 2) * 0.12, 0.13, 0.045))
  })
  return souder(p)
}

// --- Les obstacles : dessinés pour une taille de 1 (largeur et hauteur), posés sur y = 0 ---

const gentilsYeux = (y: number, z: number, x = 0.13, t = 1) =>
  [-x, x].flatMap((c) => [boule('#ffffff', c, y, z, [0.085 * t, 0.1 * t, 0.05]), boule('#2b2430', c + 0.012, y, z + 0.035, [0.045 * t, 0.06 * t, 0.03]), boule('#ffffff', c + 0.03, y + 0.03, z + 0.058, 0.018 * t)])

function caillou(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 3)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const f = 1 + 0.1 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 - y * 4) + 0.05 * Math.sin(y * 9 + x * 6)
    p.setXYZ(i, x * f, y * f, z * f)
  }
  g.computeVertexNormals()
  return g
}

const OBSTACLES: Record<SorteObstacleSaut, () => BufferGeometry> = {
  rocher: () => {
    const g = caillou()
    return souder([
      piece(g, '#99a2b0', { y: 0.36, t: [0.5, 0.45, 0.42] }), piece(g, '#828b9b', { x: 0.36, y: 0.15, z: 0.24, ry: 1.3, t: 0.21 }), piece(g, '#b4bcc8', { x: -0.38, y: 0.12, z: 0.22, ry: 2.4, t: 0.16 }),
      boule('#6dbb4c', -0.06, 0.76, 0, [0.31, 0.08, 0.28]), boule('#6dbb4c', 0.16, 0.68, 0.16, [0.14, 0.08, 0.14]),
    ])
  },
  cactus: () => {
    const p = [piece(capsule(0.19, 0.56), '#3fae5a', { y: 0.45 })]
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      p.push(piece(capsule(0.03, 0.56), '#2f9449', { x: Math.sin(a) * 0.18, y: 0.45, z: Math.cos(a) * 0.18 }))
    }
    for (const [c, y] of [[-1, 0.4], [1, 0.52]]) {
      p.push(piece(capsule(0.09, 0.16), '#3fae5a', { x: c * 0.25, y, rz: Math.PI / 2 }), piece(capsule(0.09, 0.2), '#4bc068', { x: c * 0.38, y: y + 0.13 }))
    }
    for (let k = 0; k < 5; k++) p.push(boule('#ff6fae', Math.sin(k * 1.257) * 0.09, 0.96, Math.cos(k * 1.257) * 0.09, [0.075, 0.05, 0.075]))
    p.push(boule('#ffd23f', 0, 0.99, 0, 0.05), ...gentilsYeux(0.62, 0.19, 0.08, 0.8), piece(new TorusGeometry(0.05, 0.012, 6, 12, Math.PI), '#1f5c30', { y: 0.51, z: 0.215, rz: Math.PI }))
    return souder(p)
  },
  buche: () => {
    const p: BufferGeometry[] = []
    for (const [x, y] of [[-0.23, 0.2], [0.23, 0.2], [0, 0.57]]) {
      p.push(piece(cylindre(0.21, 0.21, 0.95, 20), '#8d5a33', { x, y, rx: Math.PI / 2 }))
      ;[['#f0c88e', 0.185], ['#d9a562', 0.135], ['#f0c88e', 0.09], ['#d9a562', 0.045]].forEach(([c, r], i) => p.push(piece(cylindre(r as number, r as number, 0.96 + i * 0.012, 18), c as string, { x, y, rx: Math.PI / 2 })))
    }
    p.push(boule('#6dbb4c', 0.02, 0.77, 0.1, [0.17, 0.05, 0.28]), piece(cone(0.06, 0.16, 8), '#6dbb4c', { x: 0.1, y: 0.84, z: 0.25, rz: -0.6 }))
    return souder(p)
  },
  champignon: () => {
    const p = [piece(cylindre(0.15, 0.2, 0.45, 20), '#fff3df', { y: 0.22 }), boule('#ff4a55', 0, 0.46, 0, [0.47, 0.34, 0.44]), boule('#ffe9d0', 0, 0.41, 0, [0.44, 0.1, 0.41])]
    for (const [a, h] of [[0.2, 0.6], [-0.7, 0.62], [1.1, 0.62], [2.4, 0.6], [-2, 0.6], [0.3, 0.92]]) {
      const l = Math.sqrt(1 - h * h)
      p.push(boule('#ffffff', Math.sin(a) * 0.47 * l, 0.46 + 0.34 * h, Math.cos(a) * 0.44 * l, [0.09, 0.07, 0.09]))
    }
    p.push(...gentilsYeux(0.25, 0.17, 0.07, 0.75), boule('#ff9aa8', 0.13, 0.17, 0.15, [0.035, 0.022, 0.02]), boule('#ff9aa8', -0.13, 0.17, 0.15, [0.035, 0.022, 0.02]))
    return souder(p)
  },
  herisson: () => {
    // Il regarde l'animal arriver (vers les x négatifs).
    const p = [boule('#6b4630', 0.05, 0.34, 0, [0.42, 0.33, 0.33]), boule('#f0cda0', -0.3, 0.26, 0, [0.24, 0.2, 0.22]), boule('#2b2430', -0.54, 0.27, 0, 0.055)]
    for (let i = 0; i < 90; i++) {
      const y = 0.02 + ((i * 0.618) % 1) * 0.96
      const a = i * 2.4
      const l = Math.sqrt(1 - y * y)
      const [dx, dy, dz] = [Math.cos(a) * l, y, Math.sin(a) * l]
      if (dx < -0.55) continue
      p.push(piece(cone(0.032, 0.2, 5), i % 3 ? '#8a5c3e' : '#d9b48a', { x: 0.05 + dx * 0.46, y: 0.33 + dy * 0.37, z: dz * 0.37, rz: -Math.atan2(dx, dy), rx: Math.atan2(dz, Math.max(0.3, dy)) * 0.8 }))
    }
    for (const c of [-1, 1]) {
      p.push(boule('#2b2430', -0.41, 0.36, c * 0.13, [0.04, 0.05, 0.035]), boule('#ffffff', -0.435, 0.38, c * 0.15, 0.016), boule('#c98f63', -0.16, 0.47, c * 0.2, [0.05, 0.08, 0.07]), boule('#ff9aa8', -0.42, 0.24, c * 0.15, [0.03, 0.025, 0.03]))
      for (const x of [-0.2, 0.25]) p.push(boule('#c98f63', x, 0.05, c * 0.16, [0.09, 0.05, 0.06]))
    }
    return souder(p)
  },
  gluant: () => {
    // Une boule de gelée qui sourit : on peut lui sauter dessus.
    const p = [boule('#9b6bff', 0, 0.36, 0, [0.46, 0.4, 0.42]), boule('#8350f2', 0, 0.1, 0, [0.55, 0.13, 0.5]), boule('#d3bcff', -0.18, 0.62, 0.18, [0.12, 0.07, 0.08])]
    for (let k = 0; k < 7; k++) p.push(boule('#8350f2', Math.sin(k * 0.9) * 0.5, 0.06, Math.cos(k * 0.9) * 0.46, [0.13, 0.08, 0.13]))
    for (const x of [-0.2, 0.2]) p.push(piece(capsule(0.035, 0.2), '#9b6bff', { x, y: 0.8, rz: -x }), boule('#ffe14d', x * 1.35, 0.95, 0, 0.075))
    p.push(...gentilsYeux(0.44, 0.38, 0.14, 1.2).map((g) => g.rotateY(-0.35)), piece(new TorusGeometry(0.09, 0.022, 6, 14, Math.PI), '#3a2270', { x: -0.13, y: 0.3, z: 0.39, rz: Math.PI }))
    return souder(p)
  },
  caisse: () => {
    const p = [piece(boite(0.8, 0.8, 0.8, 0.05), '#d99a55', { y: 0.4 })]
    for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) p.push(piece(boite(0.13, 0.84, 0.13, 0.03), '#a8692f', { x, y: 0.42, z }))
    for (const y of [0.07, 0.77]) for (const c of [-0.36, 0.36]) p.push(piece(boite(0.8, 0.13, 0.13, 0.03), '#a8692f', { y, z: c }), piece(boite(0.13, 0.13, 0.8, 0.03), '#a8692f', { x: c, y }))
    p.push(piece(boite(0.85, 0.11, 0.05, 0.02), '#b87838', { y: 0.42, z: 0.4, rz: 0.78 }), piece(boite(0.85, 0.11, 0.05, 0.02), '#b87838', { y: 0.42, z: 0.4, rz: -0.78 }))
    for (const x of [-0.36, 0.36]) for (const y of [0.07, 0.77]) p.push(boule('#ffe0a8', x, y, 0.43, 0.025))
    return souder(p)
  },
}

const MATIERE_OBSTACLE: Record<SorteObstacleSaut, ReturnType<typeof matiereGrain>> = {
  rocher: matiereGrain('pierre', { echelle: 1.1, force: 0.55, relief: 0.1, mat: 0.9, pied: 0.35 }),
  cactus: matiereGrain('peau', { echelle: 1.5, force: 0.2, relief: 0.03, mat: 0.6, pied: 0.3 }),
  buche: matiereGrain('bois', { echelle: 0.9, force: 0.5, relief: 0.05, mat: 0.85, pied: 0.3 }),
  champignon: matiereGrain('peau', { echelle: 1.2, force: 0.14, relief: 0.02, mat: 0.35, pied: 0.25 }),
  herisson: matiereGrain('poil', { echelle: 1.3, force: 0.3, relief: 0.03, mat: 0.8, pied: 0.25 }),
  gluant: matiereGrain('peau', { echelle: 1.2, force: 0.08, relief: 0.01, mat: 0.12, pied: 0.2 }),
  caisse: matiereGrain('bois', { echelle: 0.75, force: 0.55, relief: 0.05, mat: 0.8, pied: 0.3 }),
}

// --- Les fruits à attraper (rayon d'environ 0,5) ---
const feuilleFruit = (x: number, y: number, rz: number) => boule('#4bb543', x, y, 0, [0.17, 0.055, 0.09], rz)
const FRUITS: (() => BufferGeometry)[] = [
  // Pomme
  () => souder([boule('#f0353f', 0.12, 0, 0, [0.36, 0.42, 0.42]), boule('#f0353f', -0.12, 0, 0, [0.36, 0.42, 0.42]), piece(cylindre(0.03, 0.045, 0.24, 8), '#7a4e2d', { y: 0.46, rz: -0.2 }), feuilleFruit(0.18, 0.5, 0.4), boule('#ffb3b0', -0.26, 0.18, 0.3, [0.07, 0.1, 0.04])]),
  // Fraise
  () => souder([
    piece(new SphereGeometry(0.42, 24, 18), '#ff3b52', { t: [1, 1.15, 1] }), piece(cone(0.36, 0.55), '#ff3b52', { y: -0.32, rx: Math.PI }),
    ...Array.from({ length: 26 }, (_, i) => {
      const y = 0.75 - (i / 25) * 1.35
      const l = Math.sqrt(1 - Math.min(0.95, y * y))
      return boule('#ffe08a', Math.sin(i * 2.4) * 0.42 * l, y * 0.46, Math.cos(i * 2.4) * 0.42 * l, [0.028, 0.042, 0.028])
    }),
    ...Array.from({ length: 6 }, (_, i) => piece(boule('#4bb543', 0.2, 0, 0, [0.2, 0.05, 0.09], -0.35), '#4bb543', { y: 0.46, ry: i * 1.047 })), piece(cylindre(0.03, 0.03, 0.18, 6), '#3a9434', { y: 0.56 }),
  ]),
  // Orange
  () => souder([boule('#ff9422', 0, 0, 0, 0.44), boule('#4bb543', 0, 0.42, 0, [0.08, 0.04, 0.08]), feuilleFruit(0.16, 0.47, 0.35), boule('#ffd7a0', -0.18, 0.2, 0.33, [0.07, 0.08, 0.04])]),
  // Banane
  () => souder([...Array.from({ length: 15 }, (_, i) => {
    const a = -2.75 + (i / 14) * 2.3
    return boule(i === 0 || i === 14 ? '#7a5a24' : '#ffd92e', Math.cos(a) * 0.52, Math.sin(a) * 0.52 + 0.3, 0, 0.17 * Math.sin(0.35 + (i / 14) * 2.45) + 0.02)
  })]),
]
const COULEURS_FRUIT = [['#ff5a5f', '#ffffff'], ['#ff3b52', '#ffc2d0'], ['#ffa53d', '#fff0c9'], ['#ffe14d', '#fff8d0']]

/** Un trampoline : la toile (à part, car elle bouge) et son cadre à ressorts. */
const cadreTrampoline = () =>
  souder([
    piece(anneau(0.98, 0.11), '#ff4d8d', { y: 0.52, rx: Math.PI / 2 }, 1), ...Array.from({ length: 6 }, (_, i) => piece(cylindre(0.05, 0.065, 0.52, 8), '#8b95b5', { x: Math.sin(i * 1.047) * 0.9, y: 0.26, z: Math.cos(i * 1.047) * 0.9 })),
    ...Array.from({ length: 6 }, (_, i) => boule('#5a6484', Math.sin(i * 1.047) * 0.92, 0.05, Math.cos(i * 1.047) * 0.92, [0.12, 0.06, 0.12])),
  ])
const toileTrampoline = () => souder([piece(cylindre(0.92, 0.92, 0.05, 32), '#5b4fd6', {}), piece(cylindre(0.6, 0.6, 0.055, 32), '#ffe14d', {}), piece(cylindre(0.4, 0.4, 0.06, 32), '#5b4fd6', {}), piece(cylindre(0.18, 0.18, 0.065, 24), '#ffe14d', {})])

/** La porte dorée posée à la distance du record. */
const porteRecord = () =>
  souder([
    ...[-2.1, 2.1].flatMap((z) => [piece(cylindre(0.13, 0.17, 5, 16), '#ffc93c', { y: 2.5, z }), boule('#ffe58a', 0, 5.1, z, 0.28), ...[0, 1, 2, 3, 4].map((k) => piece(anneau(0.17, 0.05), '#ff5c7a', { y: 0.6 + k, z, rx: Math.PI / 2 }))]),
    ...Array.from({ length: 13 }, (_, i) => {
      const k = i / 12 - 0.5
      return piece(cone(0.2, 0.55, 3), ['#ff5c7a', '#ffe14d', '#5cb8ff', '#63d98c'][i % 4], { y: 4.35 + k * k * 2.2, z: k * 4.2, rx: Math.PI, ry: Math.PI / 2 })
    }),
  ])

/** Les brins d'herbe du bord du chemin, sur une longueur qui se répète. */
const TOUR_HERBE = 40
function brinsHerbe(): BufferGeometry {
  const [p, c, n]: number[][] = [[], [], []]
  for (let i = 0; i < 5200; i++) {
    const devant = i % 3 === 0
    const x = Math.random() * TOUR_HERBE
    const z = devant ? CHEMIN - 0.12 + Math.random() ** 1.5 * 4.2 : -CHEMIN + 0.12 - Math.random() ** 1.6 * 6.5
    const [h, l, a] = [hasard(0.16, 0.42), hasard(0.03, 0.055), hasard(-0.7, 0.7)]
    const penche = hasard(-0.12, 0.12)
    p.push(x - l * Math.cos(a), 0, z - l * Math.sin(a), x + l * Math.cos(a), 0, z + l * Math.sin(a), x + penche, h, z + penche * 0.5)
    const t = hasard(0.75, 1.1)
    for (const k of [0.62 * t, 0.62 * t, 1.18 * t]) c.push(k, k, k)
    for (let k = 0; k < 3; k++) n.push(0, 1, 0)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3))
  return g
}

/** Une montgolfière, loin dans le ciel. */
function montgolfiere(c1: string, c2: string): BufferGeometry {
  return souder([
    piece(new SphereGeometry(2.4, 24, 18), c1, { y: 5.4, t: [1, 1.12, 1] }, 1, [c2, 10]), piece(cone(1.5, 2.4), c1, { y: 2.6, rx: Math.PI, t: [1, 0.75, 1] }, 1, [c2, 10]),
    piece(boite(1.1, 0.8, 1.1, 0.12), '#a8692f', { y: 0.4 }), ...[-0.45, 0.45].flatMap((x) => [-0.45, 0.45].map((z) => piece(cylindre(0.04, 0.04, 1.3, 5), '#6b4630', { x, y: 1.3, z }))),
  ])
}

/** Le relief du fond : une bande qui se répète, pour défiler sans fin. */
const TOUR = 260
function relief(hauteur: (a: number) => number, carre: boolean): BufferGeometry {
  const p: number[] = []
  const n = carre ? 60 : 160
  for (let i = 0; i < n * 3; i++) {
    const [x1, x2] = [(i / n - 1) * TOUR, ((i + 1) / n - 1) * TOUR]
    const h1 = hauteur((i % n) / n)
    const h2 = carre ? h1 : hauteur(((i + 1) % n) / n)
    p.push(x1, -30, 0, x2, -30, 0, x2, h2, 0, x1, -30, 0, x2, h2, 0, x1, h1, 0)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  return g
}

/** Les montagnes du fond : un versant au soleil, l'autre à l'ombre, de la neige sur les hautes crêtes, et la brume au pied. */
function matiereRelief(brume: { value: Color }, neige: { value: number }, immeubles = false): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ fog: false, side: 2, depthWrite: false })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uBrume: brume, uNeige: neige })
    sh.vertexShader = 'varying vec3 vRoche;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoche = position;')
    sh.fragmentShader = `varying vec3 vRoche;\nuniform vec3 uBrume;\nuniform float uNeige;
      float alea(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', immeubles
      ? `
      vec2 q = vRoche.xy * vec2(0.92, 0.6);
      vec2 c = fract(q);
      float vitre = step(0.25, c.x) * step(c.x, 0.75) * step(0.3, c.y) * step(c.y, 0.75) * step(0.55, alea(floor(q)));
      outgoingLight = mix(outgoingLight, vec3(1.0, 0.82, 0.5), vitre * 0.55);
      outgoingLight = mix(outgoingLight, uBrume, 0.5 * smoothstep(9.0, 0.0, vRoche.y));
      #include <opaque_fragment>`
      : `
      // Des arêtes qui descendent des sommets ; la période de 260 unités se referme sans couture visible.
      float x = vRoche.x + (bruit(vRoche.xy * 0.35) - 0.5) * 3.0;
      float arete = bruit(vec2(x * 0.3 + vRoche.y * 0.14, vRoche.y * 0.07)) * 0.5 + bruit(vec2(x * 0.8 - vRoche.y * 0.3, vRoche.y * 0.22)) * 0.32 + bruit(vRoche.xy * vec2(1.9, 0.9)) * 0.18;
      float jour = smoothstep(0.42, 0.58, arete);
      float haut = smoothstep(2.0, 26.0, vRoche.y);
      outgoingLight *= mix(1.0, mix(0.82, 1.12, jour), 0.35 + 0.65 * haut);
      float blanc = smoothstep(19.0, 21.0, vRoche.y + (arete - 0.5) * 17.0) * uNeige;
      outgoingLight = mix(outgoingLight, mix(uBrume, vec3(1.0), 0.65) * mix(0.8, 1.05, jour), blanc * 0.8);
      outgoingLight = mix(outgoingLight, uBrume, 0.62 * smoothstep(11.0, 0.0, vRoche.y));
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'relief' + immeubles
  return m
}
const ondes = (base: number, forces: [number, number][]) => (a: number) => forces.reduce((h, [n, f]) => h + Math.abs(Math.sin(a * Math.PI * n + n)) * f, base)

const MOTIF_SOL = 11
const MOTIF_CHEMIN = 9

/** Les reflets de la mer : des mailles claires, comme au soleil. */
const imageEau = () =>
  imageCalculee(256, 256, (u, v) => {
    const a = 1 - Math.abs(nuances(u, v, 5, 8, 31, 3) - 0.5) * 9
    const g = 200 + Math.max(0, a) * 55
    return [g, g, g, 255]
  })

const RECUL_MAX = 0.42 // la vue s'élargit jusque-là quand on est tout en haut
const NB_TRACE = 26
const ARC = ['#ff4d6d', '#ff9f3d', '#ffe14d', '#5cd97a', '#4db4ff', '#a77bff']

type Teinte = 'cielHaut' | 'cielBas' | 'collines' | 'nuages' | 'soleil' | 'lumiere' | 'ambiance'
const TEINTES: Teinte[] = ['cielHaut', 'cielBas', 'collines', 'nuages', 'soleil', 'lumiere', 'ambiance']
type Reglage = 'force' | 'forceAmbiance' | 'montagnes' | 'immeubles' | 'neige' | 'nuit'
const REGLAGES: Reglage[] = ['force', 'forceAmbiance', 'montagnes', 'immeubles', 'neige', 'nuit']

interface Pose {
  objet: Object3D
  d: number // place le long du chemin (unités 3D)
  longueur?: number
  jeter?: () => void
}

export class SceneSaut extends Monde3D {
  private heros: Animal3D
  private ordre = tirerOrdre(premierPrecedent)
  private boite = new Group() // l'animal, avec ses étirements et sa rotation
  private teintes = Object.fromEntries(TEINTES.map((k) => [k, new Color()])) as Record<Teinte, Color>
  private n: Record<Reglage, number> = { force: 0, forceAmbiance: 0, montagnes: 0, immeubles: 0, neige: 0, nuit: 0 }
  private cible = new Color()
  private soleil = new DirectionalLight('#ffffff', 1)
  private ambiance = new HemisphereLight('#ffffff', '#9ab58a', 1)
  private brume = new Fog('#ffffff', 60, 160)
  private sol: Mesh<PlaneGeometry, MeshLambertMaterial>
  private chemin: Mesh<PlaneGeometry, MeshLambertMaterial>
  private sols = { avant: { value: new Color() }, apres: { value: new Color() }, frontiere: { value: -9999 } }
  private imagesSol = { avant: { value: imageSol('herbe') }, apres: { value: imageSol('herbe') } }
  private chemins = { avant: { value: new Color() }, apres: { value: new Color() }, frontiere: this.sols.frontiere }
  private astre: Mesh<PlaneGeometry, MeshBasicMaterial>
  private montagnes: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private immeubles: Mesh<BufferGeometry, MeshBasicMaterial>
  private nuages: Mesh<BufferGeometry, MeshLambertMaterial>[] = []
  private ballons: Mesh[] = []
  private poses: Pose[] = []
  private prochain = VUE_GAUCHE
  private prochaineTouffe = -25
  private prochainPanneau = 1
  private vus = new Map<ObstacleVu, { objet: Group; envol: number }>()
  private fruitsVus = new Map<FruitVu, Mesh>()
  private trampolinesVus = new Map<TrampolineVu, Group>()
  private matiereFruit = matiereGrain('peau', { echelle: 1.6, force: 0.1, relief: 0.012, mat: 0.25 })
  private herbe: Mesh<BufferGeometry, MeshLambertMaterial>[] = []
  private vent = { value: 0 }
  private brins = { avant: { value: 1 }, apres: { value: 1 }, frontiere: this.sols.frontiere }
  private eau = imageEau()
  private reflet = new Reflet()
  private ombreHeros = ombreContact(2, 1.5, 0.6)
  private record: { objet: Mesh; d: number } | null = null
  private arc: Mesh<BufferGeometry, MeshBasicMaterial>
  private trace: number[] = [] // hauteurs récentes de l'animal, pour la traînée arc-en-ciel
  private aura: Mesh<PlaneGeometry, MeshBasicMaterial>
  private zoom = 0
  private nuit = { value: 0 }
  private cimes = { value: 0 }
  private temps = { value: 0 }
  private soleilVu = { value: new Vector2(0.6, 0.6) }
  private papillons = new Papillons(9, { x: [-24, 34], y: [1.3, 3.6], z: [-8, -2.6] }, 0.26, ['#ffb52e', '#ff7fb6', '#7cc7ff', '#fff3a6', '#c59bff'])
  private volent = 0
  private hauteurs: Hauteurs
  private altitude = 0 // la caméra recule quand on prend de la hauteur
  private ombrelle = new Group()
  private ouverte = 0
  private degagees = new WeakSet<RiviereVue>()
  private mares = { value: [new Vector2(9999, 9999), new Vector2(9999, 9999), new Vector2(9999, 9999)] }
  private poussiere = new Particules(90, false, 0.75)
  private etincelles = new Particules(60, false, 1, true)
  private flocons = new Particules(140, false, 0.95)
  private resteFlocons = 0
  private fumee = 0
  private etourdi = new Group()
  private onde: Mesh<TorusGeometry, MeshBasicMaterial>
  private ecrase = 0
  private allege = false
  private secousse = 0
  private course = 0
  private echelle = 1 // hauteur vue, en H
  private palier: number
  private nomPalier: (k: number) => string

  /** `palier` = distance entre deux paysages, en H ; `nomPalier` = le texte du panneau n° k. */
  constructor(avatar: string, palier: number, nomPalier: (k: number) => string) {
    super(40, 0.24, true)
    this.palier = palier * UNITES
    this.nomPalier = nomPalier
    courbure.uBas.value = courbure.uCote.value = 0 // ici le monde est plat (la course remet ses virages elle-même)
    const { scene } = this
    scene.fog = this.brume
    if (this.finition) this.finition.style = { ...STYLE, creux: 0.6, rayonCreux: 0.55, flou: 0.5, contraste: 0.16 }
    if (reglageJeux.simple) this.simplifier(true)

    const s = this.soleil
    s.position.set(-12, 16, 6.5) // assez bas : les ombres s'allongent sur le chemin
    s.target.position.set(3, 0, 0)
    s.castShadow = true
    s.shadow.mapSize.set(2048, 2048)
    Object.assign(s.shadow.camera, { left: -17, right: 25, top: 19, bottom: -14, near: 1, far: 70 })
    s.shadow.bias = -0.0005
    s.shadow.normalBias = 0.035
    s.shadow.radius = 2.6 // des bords doux
    scene.add(s, s.target, this.ambiance)

    // --- Sol et chemin : la couleur change pile au panneau ---
    const matiereSol = (image: CanvasTexture, u: typeof this.sols, images?: typeof this.imagesSol) => {
      const m = new MeshLambertMaterial({ map: image, transparent: !images })
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { teinteAvant: u.avant, teinteApres: u.apres, frontiere: u.frontiere, ...(images ? { solAvant: images.avant, solApres: images.apres } : {}) })
        sh.vertexShader = 'varying vec3 vMonde;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>')
        // Le sol mélange deux tailles du même motif : on ne voit pas qu'il se répète.
        const lire = images
          ? `vec2 grand = vMapUv * 0.23 + 0.37;
             vec3 av = texture2D(solAvant, vMapUv).rgb * (0.72 + 0.34 * texture2D(solAvant, grand).g);
             vec3 ap = texture2D(solApres, vMapUv).rgb * (0.72 + 0.34 * texture2D(solApres, grand).g);
             diffuseColor.rgb *= mix(av * teinteAvant, ap * teinteApres, passe) * 1.12;`
          : '#include <map_fragment>\n diffuseColor.rgb *= mix(teinteAvant, teinteApres, passe) * 1.1;'
        sh.fragmentShader =
          'varying vec3 vMonde;\nuniform vec3 teinteAvant;\nuniform vec3 teinteApres;\nuniform float frontiere;\n' + (images ? 'uniform sampler2D solAvant;\nuniform sampler2D solApres;\n' : '') +
          sh.fragmentShader.replace('#include <map_fragment>', 'float passe = smoothstep(-0.7, 0.7, vMonde.x - frontiere + sin(vMonde.z * 1.7) * 0.5);\n' + lire)
      }
      m.customProgramCacheKey = () => (images ? 'sol-saut' : 'chemin-saut')
      return m
    }
    const imageDuSol = imageSol('herbe').clone()
    imageDuSol.repeat.set(400 / MOTIF_SOL, 190 / MOTIF_SOL)
    this.sol = new Mesh(new PlaneGeometry(400, 190).rotateX(-Math.PI / 2), matiereSol(imageDuSol, this.sols, this.imagesSol))
    this.sol.position.set(0, -0.02, -75)
    const leChemin = imageChemin()
    leChemin.repeat.set(210 / MOTIF_CHEMIN, 1)
    this.chemin = new Mesh(new PlaneGeometry(210, CHEMIN * 2.35).rotateX(-Math.PI / 2), matiereSol(leChemin, this.chemins))
    this.chemin.position.y = 0.01

    // --- L'herbe en relief, qui bouge au vent ---
    const matiereHerbe = new MeshLambertMaterial({ vertexColors: true, side: 2 })
    matiereHerbe.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { teinteAvant: this.sols.avant, teinteApres: this.sols.apres, frontiere: this.sols.frontiere, brinsAvant: this.brins.avant, brinsApres: this.brins.apres, vent: this.vent, mares: this.mares })
      sh.vertexShader =
        'uniform vec3 teinteAvant;\nuniform vec3 teinteApres;\nuniform float frontiere;\nuniform float brinsAvant;\nuniform float brinsApres;\nuniform float vent;\nuniform vec2 mares[3];\n' +
        sh.vertexShader
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float xm = (modelMatrix * vec4(position, 1.0)).x;
            float passe = step(frontiere, xm);
            transformed.x += sin(vent * 2.2 + xm * 0.6 + position.z) * position.y * 0.28;
            float pousse = mix(brinsAvant, brinsApres, passe);
            for (int i = 0; i < 3; i++) if (xm > mares[i].x && xm < mares[i].y && abs(position.z) < ${(DEMI_MARE + 0.2).toFixed(1)}) pousse = 0.0;
            transformed.y = transformed.y * pousse - step(pousse, 0.01); // pas d'herbe ici : cachée sous le sol`)
          .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(teinteAvant, teinteApres, step(frontiere, (modelMatrix * vec4(position, 1.0)).x));')
    }
    const gHerbe = forme('brins', brinsHerbe)
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(gHerbe, matiereHerbe)
      m.receiveShadow = true
      m.frustumCulled = false
      m.layers.set(SANS_REFLET)
      this.herbe.push(m)
      scene.add(m)
    }
    for (const m of [this.sol, this.chemin]) {
      m.receiveShadow = true
      m.layers.set(SANS_REFLET)
      scene.add(m)
    }

    // --- Le fond ---
    const ciel = new ShaderMaterial({
      uniforms: { haut: { value: this.teintes.cielHaut }, bas: { value: this.teintes.cielBas }, blanc: { value: this.teintes.nuages }, chaud: { value: this.teintes.soleil }, nuit: this.nuit, t: this.temps, soleil: this.soleilVu },
      vertexShader: 'varying vec2 vP;\nvoid main() { vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 haut;
uniform vec3 bas;
varying vec2 vP;
uniform float nuit;
uniform float t;
uniform vec2 soleil;
uniform vec3 blanc;
uniform vec3 chaud;
float alea(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec3 c = mix(bas, haut, smoothstep(0.42, 0.72, vP.y));
  // De longs voiles de nuages, très haut, et la lumière autour du soleil.
  vec2 n = vec2(vP.x * 15.0 + t * 0.012, vP.y * 34.0);
  float voile = bruit(n + bruit(n * 0.7) * 2.0) * 0.6 + bruit(n * vec2(2.3, 2.9)) * 0.28 + bruit(n * vec2(5.1, 6.7)) * 0.12;
  c = mix(c, blanc, smoothstep(0.5, 0.86, voile) * 0.42 * (1.0 - nuit * 0.7) * smoothstep(0.47, 0.56, vP.y));
  float pres = length((vP - soleil) * vec2(1500.0, 700.0));
  c += chaud * exp(-pres / 60.0) * mix(0.22, 0.1, nuit);
  // Des étoiles, la nuit.
  vec2 g = vP * vec2(150.0, 70.0);
  vec2 q = floor(g);
  float h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 o = vec2(fract(h * 57.0), fract(h * 91.0)) * 0.7 + 0.15;
  float e = smoothstep(0.1 + 0.08 * fract(h * 7.0), 0.0, length(fract(g) - o)) * step(0.62, h);
  gl_FragColor = vec4(c + e * nuit * smoothstep(0.48, 0.62, vP.y), 1.0);
#include <colorspace_fragment>
}`,
      depthWrite: false,
      fog: false,
    })
    const toileCiel = new Mesh(new PlaneGeometry(1500, 700), ciel)
    toileCiel.position.z = -330
    toileCiel.renderOrder = -10
    scene.add(toileCiel)
    const fond = (m: Mesh<BufferGeometry, MeshBasicMaterial>, ordre: number) => {
      m.renderOrder = ordre
      scene.add(m)
      return m
    }
    this.astre = fond(
      new Mesh(
        new PlaneGeometry(95, 95),
        new MeshBasicMaterial({
          transparent: true, fog: false, depthWrite: false,
          map: imagePeinte(256, 256, (ctx) => {
            const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
            g.addColorStop(0, '#ffffffff')
            g.addColorStop(0.3, '#ffffffff')
            g.addColorStop(0.33, '#ffffff77')
            g.addColorStop(1, '#ffffff00')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, 256, 256)
          }),
        }),
      ),
      -8,
    ) as Mesh<PlaneGeometry, MeshBasicMaterial>
    for (const [i, h] of [ondes(8, [[3, 20], [7, 9], [2, 10]]), ondes(3, [[4, 11], [9, 5]]), ondes(1, [[6, 5], [2, 4]])].entries()) {
      const m = fond(new Mesh(relief(h, false), matiereRelief({ value: this.teintes.cielBas }, this.cimes)), -7 + i)
      m.position.z = -190 + i * 25
      this.montagnes.push(m)
    }
    this.immeubles = fond(new Mesh(relief((a) => 6 + Math.abs(Math.sin(Math.round(a * 60) * 12.9) * 43.7 % 1) * 26, true), matiereRelief({ value: this.teintes.cielBas }, this.cimes, true)), -4)
    this.immeubles.position.z = -150

    const gNuage = souder([[0, 0, 0, 5], [5, -1, 1, 3.7], [-5, -1, 1, 3.9], [2, 2.5, -1, 3.8], [9, -2, 0, 2.3], [-9, -2, 0, 2.4]].map(([x, y, z, t]) => boule('#ffffff', x, y, z, [t, t * 0.78, t])))
    const mNuage = ouater(new MeshLambertMaterial({ fog: false, emissive: '#ffffff', emissiveIntensity: 0.35 }))
    for (let i = 0; i < 9; i++) {
      const m = new Mesh(gNuage, mNuage)
      m.position.set(-150 + i * 38, 31 + ((i * 37) % 26), -120 + ((i * 29) % 40))
      m.scale.setScalar(0.6 + ((i * 3) % 4) * 0.2)
      this.nuages.push(m)
      scene.add(m)
    }
    ;[['#ff5c7a', '#ffe14d'], ['#5cb8ff', '#ffffff'], ['#a77bff', '#ffb3d9']].forEach(([a, b], i) => {
      const m = new Mesh(forme('ballon' + i, () => montgolfiere(a, b)), matiereDecor)
      m.position.set(-20 + i * 48, 13 + i * 3, -52 - i * 12)
      this.ballons.push(m)
      scene.add(m)
    })

    // --- L'animal et ses effets ---
    this.heros = fabriquerAnimal(avatar)
    this.heros.groupe.rotation.y = 0.98 // de trois quarts : il court vers la droite et on voit sa bouille
    this.boite.add(this.heros.groupe)
    // La traînée arc-en-ciel et la lumière du mode super.
    this.arc = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, side: 2, transparent: true, opacity: 0.85, fog: false }))
    this.arc.geometry.setAttribute('position', new BufferAttribute(new Float32Array(NB_TRACE * 6 * 18), 3))
    this.arc.geometry.setAttribute('color', new BufferAttribute(new Float32Array(NB_TRACE * 6 * 18), 3))
    this.arc.frustumCulled = false
    const teinte = new Color()
    const coul = this.arc.geometry.getAttribute('color')
    for (let i = 0; i < NB_TRACE * 6 * 6; i++) {
      teinte.set(ARC[Math.floor(i / 6) % 6])
      coul.setXYZ(i, teinte.r, teinte.g, teinte.b)
    }
    this.aura = new Mesh(new PlaneGeometry(6, 6), new MeshBasicMaterial({ map: imageHalo(), color: '#ffe14d', transparent: true, blending: AdditiveBlending, depthWrite: false }))
    this.ombreHeros.position.y = 0.04
    scene.add(this.ombreHeros, this.arc, this.aura)
    scene.add(this.boite, this.poussiere.mesh, this.etincelles.mesh, this.flocons.mesh, this.papillons.mesh)
    this.onde = new Mesh(new TorusGeometry(1, 0.06, 6, 36).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))
    scene.add(this.onde)
    for (let i = 0; i < 5; i++) {
      const e = objetEtoile()
      e.position.set(Math.cos((i / 5) * Math.PI * 2) * 0.9, 0, Math.sin((i / 5) * Math.PI * 2) * 0.9)
      this.etourdi.add(e)
    }
    this.etourdi.visible = false
    scene.add(this.etourdi)
    const toile = new Mesh(formeOmbrelle(), MATIERE_OBSTACLE.champignon)
    toile.castShadow = true
    this.ombrelle.add(toile)
    this.hauteurs = new Hauteurs(scene, this.eau, (m) => this.reflet.miroiter(m, 0.62, this.temps))
    scene.add(this.ombrelle)
    premierPrecedent = this.ordre[0]
    this.teinter(0, 1)
    if (this.lieu(0).mer) this.ajouterMer(0)
    this.ajouterFond(0)
  }

  private teinter(numero: number, part: number) {
    const p = this.lieu(numero)
    for (const k of TEINTES) this.teintes[k].lerp(this.cible.set(p[k]), part)
    for (const k of REGLAGES) this.n[k] += (p[k] - this.n[k]) * part
  }

  /** Combien de H sont visibles devant l'animal (pour préparer les obstacles à temps). */
  devant(l: number, h: number): number {
    return (l / h) * this.vueEnH(l, h) * (1 + RECUL_MAX) + 0.6
  }

  /** Hauteur vue, en H : sur un écran étroit on recule, pour voir arriver les obstacles. */
  private vueEnH(l: number, h: number): number {
    return Math.max(1, Math.min(1.9, 1.02 / (l / h)))
  }

  private poser(objet: Object3D, d: number, x: number, z: number, t = 1, ry = 0) {
    objet.position.set(x, 0, z)
    objet.scale.setScalar(t)
    objet.rotation.y = ry
    this.scene.add(objet)
    this.poses.push({ objet, d })
  }

  /** Le paysage du palier n° k. */
  private lieu(k: number): Paysage {
    while (this.ordre.length <= k) this.ordre.push(...tirerOrdre(this.ordre[this.ordre.length - 1]))
    return PAYSAGES[this.ordre[k]]
  }

  private paysage(d: number): Paysage {
    return this.lieu(Math.max(0, Math.floor(d / this.palier)))
  }

  private decorer(nom: string, d: number, z: number) {
    let t = hasard(0.8, 1.1)
    let ry = hasard(0, Math.PI * 2)
    if (nom === 'barriere') [t, ry] = [0.9, Math.PI / 2]
    else if (['maison', 'chalet', 'cabine', 'moulin', 'bonhomme', 'neon', 'glace', 'gateau', 'pyramide', 'tenteDesert', 'dome', 'astronaute', 'fuseePosee', 'drapeau', ...DE_FACE].includes(nom)) ry = hasard(-0.4, 0.4)
    else if (['sucette', 'canne', 'vache', 'chateau', 'longcou', 'tyrannosaure', 'stegosaure', 'chameau', 'soucoupePosee'].includes(nom)) ry = hasard(-0.5, 0.5)
    else if (nom === 'immeuble') [t, ry] = [0.8, 0]
    else if (nom === 'lampadaire') [t, ry] = [0.85, -Math.PI / 2]
    if (nom === 'maison' || nom === 'chalet' || nom === 'moulin') t *= 1.15
    this.poser(objet(nom), d, 0, z, t, ry)
  }

  /** Pose ce qui arrive au loin, retire ce qui est passé. */
  private majMonde(d: number, dt: number) {
    const numero = Math.max(0, Math.floor(d / this.palier))
    this.teinter(numero, 1 - Math.exp(-dt * 1.8))
    // La limite de couleur la plus proche, devant ou derrière.
    const k = Math.floor((d + this.palier * 0.5) / this.palier)
    const [avant, apres] = [this.lieu(Math.max(0, k - 1)), this.lieu(Math.max(0, k))]
    this.sols.frontiere.value = k > 0 ? k * this.palier - d : -9999
    this.sols.avant.value.set(avant.sol)
    this.sols.apres.value.set(apres.sol)
    this.chemins.avant.value.set(avant.chemin)
    this.chemins.apres.value.set(apres.chemin)
    if (dt > 0) preparerSol(this.lieu(numero + 1).texture)
    this.imagesSol.avant.value = imageSol(avant.texture)
    this.imagesSol.apres.value = imageSol(apres.texture)
    this.brins.avant.value = avant.brins
    this.brins.apres.value = apres.brins
    this.herbe.forEach((m, i) => (m.position.x = -(d % TOUR_HERBE) + (i - 1) * TOUR_HERBE))

    while (this.prochain < d + VUE_DROITE) {
      const ici = this.prochain
      const p = this.paysage(ici)
      const presPanneau = ici > this.palier / 2 && Math.abs(ici - Math.round(ici / this.palier) * this.palier) < 5
      if (!presPanneau && Math.random() < 0.72) this.decorer(auHasard(p.pres), ici + hasard(-1, 1), hasard(-7.8, -5.4))
      if (Math.random() < 0.85) this.decorer(auHasard(p.milieu ?? p.loin), ici + hasard(-2, 2), p.mer ? hasard(-13, -9) : hasard(-20, -10))
      if (!p.mer) {
        // Les immeubles, très hauts, sont plus rares et plus loin : on garde le ciel du soir.
        const loin = p.milieu ? 22 : 0
        if (Math.random() < (loin ? 0.35 : 0.85)) this.decorer(auHasard(p.loin), ici + hasard(-2, 2), hasard(-36, -22) - loin)
        if (Math.random() < (loin ? 0.45 : 0.8)) this.decorer(auHasard(p.loin), ici + hasard(-2, 2), hasard(-58, -38) - loin)
      } else if (Math.random() < 0.2) this.poser(objetDecor('voilier'), ici, 0, hasard(-55, -26), 1.3, hasard(-0.4, 0.4))
      this.prochain += 5
    }
    while (this.prochaineTouffe < d + 40) {
      const i = this.paysage(this.prochaineTouffe).touffe
      const g = forme('touffe' + i, TOUFFES[i])
      this.poser(montrer(g), this.prochaineTouffe, 0, hasard(CHEMIN + 0.7, CHEMIN + 2.4), hasard(0.5, 0.7))
      this.poser(montrer(g), this.prochaineTouffe + 0.7, 0, -hasard(CHEMIN + 0.1, CHEMIN + 1), hasard(0.8, 1.2))
      this.prochaineTouffe += hasard(1.2, 2.6)
    }
    while (this.prochainPanneau * this.palier < d + VUE_DROITE) {
      const n = this.prochainPanneau++
      this.ajouterPanneau(n)
      if (this.lieu(n).mer) this.ajouterMer(n * this.palier)
      this.ajouterFond(n)
    }
    this.poses = this.poses.filter((m) => {
      m.objet.position.x = m.d - d
      if (m.d - d + (m.longueur ?? 0) > VUE_GAUCHE) return true
      this.scene.remove(m.objet)
      m.jeter?.()
      return false
    })
  }

  /** Le panneau d'un palier : une grande banderole derrière le chemin, avec des ballons. */
  private ajouterPanneau(n: number) {
    const couleur = ['#f0803c', '#3a8ee6', '#8e6cef', '#2fb380', '#e8506a'][(n - 1) % 5]
    const p: BufferGeometry[] = []
    for (const x of [-3.1, 3.1]) {
      for (let k = 0; k < 6; k++) p.push(piece(cylindre(0.2, 0.2, 0.75, 14), k % 2 ? '#ffffff' : couleur, { x, y: 0.37 + k * 0.75 }))
      ;['#e8506a', '#ffd23f', '#3a8ee6'].forEach((c, k) => p.push(boule(c, x + (k - 1) * 0.5, 4.9 + (k % 2) * 0.45, 0.1, [0.36, 0.43, 0.36])))
    }
    p.push(piece(boite(6, 1.7, 0.25, 0.1), couleur, { y: 3.45 }))
    const cadre = montrer(souder(p))
    const image = imagePeinte(768, 200, (ctx) => {
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.roundRect(0, 0, 768, 200, 40)
      ctx.fill()
      ctx.font = '900 150px system-ui'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = couleur
      ctx.fillText(this.nomPalier(n), 384, 108)
    })
    const matiere = new MeshBasicMaterial({ map: image, transparent: true })
    const toile = new Mesh(new PlaneGeometry(5.6, 1.45), matiere)
    toile.position.set(0, 3.45, 0.14)
    cadre.add(toile)
    cadre.position.z = -3
    this.scene.add(cadre)
    this.poses.push({
      objet: cadre,
      d: n * this.palier,
      jeter() {
        cadre.geometry.dispose()
        toile.geometry.dispose()
        matiere.dispose()
        image.dispose()
      },
    })
  }

  /** Ce qui domine certains paysages : le grand volcan, le grand château, le traîneau du Père Noël dans le ciel. */
  private ajouterFond(n: number) {
    const p = this.lieu(n)
    const poser = (nom: string, creer: () => BufferGeometry, part: number, x: [number, number, number], t: number | [number, number, number]) => {
      const m = new Mesh(forme(nom, creer), matiereDecor)
      m.position.set(...x)
      if (typeof t === 'number') m.scale.setScalar(t)
      else m.scale.set(...t)
      this.scene.add(m)
      this.poses.push({ objet: m, d: (n + part) * this.palier })
    }
    if (p.volcan) poser('grand-volcan', () => volcan(true), 0.45, [0, -1, -88], [30, 27, 30])
    if (p.chateau) poser('grand-chateau', chateauFort, 0.5, [0, 0, -72], 2.6)
    if (p.traineau) for (const k of [0.25, 0.75]) poser('attelage', attelageVolant, k, [0, 14, -30], 0.8)
  }

  private creerMer(longueur: number) {
    const matiereMer = new MeshLambertMaterial({ color: '#35bdec', map: this.eau, emissive: '#0b5c86', emissiveIntensity: 0.35 })
    matiereMer.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uT: this.temps, uCiel: { value: this.teintes.cielBas } })
      sh.vertexShader = 'varying vec2 vOnde;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOnde = position.xz;')
      sh.fragmentShader = `varying vec2 vOnde;\nuniform float uT;\nuniform vec3 uCiel;
        float alea(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float bruit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
        ` + sh.fragmentShader.replace('#include <opaque_fragment>', `
        float loin = -vOnde.y - 17.0;
        // Turquoise au bord, plus bleue au large, et le ciel qui s'y reflète à l'horizon.
        outgoingLight = mix(outgoingLight * vec3(1.15, 1.2, 1.05) + vec3(0.03, 0.1, 0.06), outgoingLight * vec3(0.55, 0.78, 0.95), smoothstep(0.0, 34.0, loin));
        outgoingLight = mix(outgoingLight, uCiel, 0.55 * smoothstep(30.0, 120.0, loin));
        // Deux vagues qui viennent mourir sur le sable, l'une après l'autre.
        for (int i = 0; i < 2; i++) {
          float k = fract(uT * 0.11 + float(i) * 0.5);
          float bord = (1.0 - k) * 7.5 - 0.4 + (bruit(vec2(vOnde.x * 0.35, float(i) * 9.0)) - 0.5) * 2.2;
          float trait = smoothstep(bord - 0.12, bord + 0.05, loin) * smoothstep(bord + 0.35 + k * 1.5, bord + 0.1, loin);
          trait *= 0.55 + 0.45 * bruit(vOnde * 3.1 + uT * 0.4);
          outgoingLight = mix(outgoingLight, vec3(1.0), trait * sin(k * 3.14) * 0.9);
        }
        outgoingLight = mix(outgoingLight, vec3(1.0), 0.85 * smoothstep(0.75 + 0.35 * sin(uT * 0.7), 0.0, loin + bruit(vec2(vOnde.x * 0.9, uT * 0.25)) * 0.9));
        // Le soleil qui scintille.
        vec2 q = vOnde * vec2(1.1, 2.4) + vec2(uT * 0.25, 0.0);
        float eclat = step(0.965, alea(floor(q))) * pow(max(0.0, sin(uT * 2.2 + alea(floor(q) + 7.0) * 40.0)), 6.0) * smoothstep(0.5, 0.05, length(fract(q) - 0.5));
        outgoingLight += eclat * 0.9;
        #include <opaque_fragment>`)
    }
    matiereMer.customProgramCacheKey = () => 'mer-saut'
    this.reflet.miroiter(matiereMer, 0.5, this.temps)
    const mer = new Mesh(new PlaneGeometry(longueur, 140).rotateX(-Math.PI / 2).translate(longueur / 2, 0.02, -87), matiereMer)
    const uv = mer.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (longueur / 14), uv.getY(i) * 7)
    mer.layers.set(SANS_REFLET)
    return mer
  }

  private ajouterMer(d: number) {
    const mer = this.creerMer(this.palier)
    this.scene.add(mer)
    this.poses.push({
      objet: mer,
      d,
      longueur: this.palier,
      jeter: () => {
        mer.geometry.dispose()
        mer.material.dispose()
      },
    })
  }

  /** Ce qui arrivera en courant : tous les obstacles, l'eau, les plateformes, les trésors. */
  protected override echantillons(): Object3D[] {
    const objets: Object3D[] = this.hauteurs.echantillons()
    const montrer = (g: BufferGeometry, m: Material, recoit = true) => {
      const o = new Mesh(g, m)
      o.castShadow = true
      o.receiveShadow = recoit
      objets.push(o)
    }
    for (const e of Object.keys(OBSTACLES) as SorteObstacleSaut[]) montrer(forme('o-' + e, OBSTACLES[e]), MATIERE_OBSTACLE[e])
    FRUITS.forEach((f, i) => montrer(forme('fruit' + i, f), this.matiereFruit, false))
    montrer(forme('cadre', cadreTrampoline), MATIERE_OBSTACLE.champignon)
    montrer(forme('toile', toileTrampoline), MATIERE_OBSTACLE.champignon)
    objets.push(ombreContact(1, 1, 0.5))
    for (const nom of ['arbre', 'buisson', 'fleurs', 'lampadaire', 'voilier']) objets.push(objet(nom))
    this.merEssai ??= this.creerMer(1)
    this.toileEssai ??= new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: imageHalo(), transparent: true }))
    objets.push(this.merEssai, this.toileEssai)
    return objets
  }
  /** Gardés jusqu'à la fin : ils retiennent les programmes de la mer et des panneaux, que l'on jette quand ils sont passés. */
  private merEssai: Mesh<PlaneGeometry, MeshLambertMaterial> | null = null
  private toileEssai: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null

  private majObstacles(e: EtatSaut) {
    for (const o of e.obstacles) {
      let v = this.vus.get(o)
      if (!v) {
        const g = new Group()
        for (let k = 0; k < o.largeur; k++) {
          const m = new Mesh(forme('o-' + o.e, OBSTACLES[o.e]), MATIERE_OBSTACLE[o.e])
          m.castShadow = m.receiveShadow = true
          m.position.set(k * o.taille * UNITES, 0, k * 0.15)
          m.rotation.y = o.e === 'herisson' ? -0.5 : hasard(-0.25, 0.25) - 0.1
          m.scale.setScalar(o.taille * UNITES)
          m.add(ombreContact(1.5, 1.2, 0.55))
          g.add(m)
        }
        this.scene.add(g)
        v = { objet: g, envol: 0 }
        this.vus.set(o, v)
      }
      const x = (o.x - e.distance) * UNITES
      if (!o.touche) {
        v.objet.position.x = x
        // Le hérisson et le champignon respirent un peu.
        if (o.e === 'herisson' || o.e === 'champignon') v.objet.scale.y = 1 + Math.sin(e.temps * 6 + o.taille * 9) * 0.045
        if (o.e === 'gluant') {
          const bond = Math.abs(Math.sin(e.temps * 5 + o.taille))
          v.objet.position.y = o.depuis < 0 ? bond * 0.25 : 0
          v.objet.scale.set(1.06 - bond * 0.1, 0.9 + bond * 0.16, 1.06 - bond * 0.1)
          if (o.depuis >= 0) {
            // Écrasé : une galette, qui disparaît.
            const t = Math.min(1, o.depuis * 9)
            v.objet.scale.set(1 + t * 0.6, 1 - t * 0.86, 1 + t * 0.6)
            v.objet.visible = o.depuis < 0.45
          }
        } else if (o.depuis >= 0 && o.depuis < 1) v.objet.scale.y = 1 - Math.cos(o.depuis * 24) * Math.exp(-o.depuis * 5) * 0.45
      } else {
        // Touché : il s'envole vers nous en tournant.
        const t = (v.envol += e.dt)
        for (const m of v.objet.children) for (const ombre of m.children) ombre.visible = false
        v.objet.visible = t < 1.1
        v.objet.position.set(x + t * 9, Math.max(0, t * 8 - t * t * 9), t * 5)
        v.objet.rotation.set(t * 4, t * 2, -t * 7)
      }
    }
    const encore = new Set(e.obstacles)
    for (const [o, v] of this.vus) {
      if (encore.has(o)) continue
      this.scene.remove(v.objet)
      this.vus.delete(o)
    }
  }

  /** Pas d'herbe ni de touffes dans l'eau. */
  private majMares(e: EtatSaut) {
    const vues = e.rivieres.filter((r) => r.x + r.l > e.distance - 1.5)
    this.mares.value.forEach((m, i) => {
      const r = vues[i]
      if (r) m.set((r.x - e.distance) * UNITES - 0.25, (r.x + r.l - e.distance) * UNITES + 0.25)
      else m.set(9999, 9999)
    })
    for (const r of vues) {
      if (this.degagees.has(r)) continue
      this.degagees.add(r)
      for (const p of this.poses) if (Math.abs(p.objet.position.z) < DEMI_MARE + 0.3 && p.d > r.x * UNITES - 0.9 && p.d < (r.x + r.l) * UNITES + 0.9 && !p.jeter) p.objet.visible = false
    }
  }

  private majFruits(e: EtatSaut) {
    for (const f of e.fruits) {
      let m = this.fruitsVus.get(f)
      if (!m) {
        if (f.pris) continue
        m = new Mesh(forme('fruit' + f.e, FRUITS[f.e]), this.matiereFruit)
        m.castShadow = true
        this.scene.add(m)
        this.fruitsVus.set(f, m)
      }
      m.visible = !f.pris
      m.position.set((f.x - e.distance) * UNITES, f.y * UNITES + Math.sin(e.temps * 4 + f.x * 5) * 0.08, 0)
      m.rotation.set(0.15, Math.sin(e.temps * 2.4 + f.x * 3) * 0.9, 0.12)
      m.scale.setScalar(0.85)
    }
    const fruits = new Set(e.fruits)
    for (const [f, m] of this.fruitsVus) {
      if (fruits.has(f)) continue
      this.scene.remove(m)
      this.fruitsVus.delete(f)
    }
    for (const t of e.trampolines) {
      let g = this.trampolinesVus.get(t)
      if (!g) {
        g = new Group()
        const cadre = new Mesh(forme('cadre', cadreTrampoline), MATIERE_OBSTACLE.champignon)
        const toile = new Mesh(forme('toile', toileTrampoline), MATIERE_OBSTACLE.champignon)
        toile.position.y = 0.52
        for (const m of [cadre, toile]) m.castShadow = m.receiveShadow = true
        g.add(cadre, toile, ombreContact(2.7, 2.4, 0.55))
        this.scene.add(g)
        this.trampolinesVus.set(t, g)
      }
      g.position.x = (t.x - e.distance) * UNITES
      // La toile s'enfonce puis vibre.
      const v = t.depuis
      g.children[1].position.y = 0.52 - (v >= 0 && v < 1 ? Math.cos(v * 26) * Math.exp(-v * 5) * 0.34 : 0)
      const appel = v < 0 ? 1 + Math.max(0, Math.sin(e.temps * 7)) * 0.05 : 1
      g.scale.set(appel, 1, appel)
    }
    const trampolines = new Set(e.trampolines)
    for (const [t, g] of this.trampolinesVus) {
      if (trampolines.has(t)) continue
      this.scene.remove(g)
      this.trampolinesVus.delete(t)
    }
  }

  /** Un fruit attrapé : il éclate en gouttes de jus. */
  croquer(f: FruitVu, distance: number) {
    const [x, y] = [(f.x - distance) * UNITES, f.y * UNITES]
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      this.etincelles.lancer({ x, y, z: 0.5, vx: Math.cos(a) * hasard(2, 5) + 4, vy: Math.sin(a) * hasard(2, 5) + 1.5, vz: hasard(0, 2), duree: hasard(0.3, 0.55), taille: hasard(0.09, 0.17), grossit: -0.1, gravite: 8 }, COULEURS_FRUIT[f.e][i % 3 ? 0 : 1])
    }
  }

  /** En mode super, l'obstacle vole en morceaux. */
  pulveriser(o: ObstacleVu) {
    const couleurs = { rocher: ['#99a2b0', '#c4cad4'], cactus: ['#3fae5a', '#ff6fae'], buche: ['#8d5a33', '#f0c88e'], champignon: ['#ff4a55', '#ffffff'], herisson: ['#ffe14d', '#ffffff'], caisse: ['#d99a55', '#a8692f'], gluant: ['#9b6bff', '#d3bcff'] }[o.e]
    this.secousse = Math.max(this.secousse, 0.16)
    for (let i = 0; i < 22; i++) {
      this.poussiere.lancer({ x: hasard(0.2, 1), y: hasard(0.2, 1.2), z: hasard(-0.4, 0.6), vx: hasard(6, 22), vy: hasard(2, 11), vz: hasard(-3, 6), duree: hasard(0.5, 0.9), taille: hasard(0.12, 0.3), grossit: -0.1, gravite: 20 }, couleurs[i % 2])
    }
  }

  /** La porte dorée du record à battre, à cette distance (H). */
  poserRecord(x: number) {
    const m = new Mesh(forme('record', porteRecord), this.matiereFruit)
    m.castShadow = true
    this.scene.add(m)
    this.record = { objet: m, d: x * UNITES }
  }

  /** Un feu d'artifice (record battu, mode super). */
  feter(n = 3) {
    for (let k = 0; k < n; k++) {
      const [x, y] = [hasard(1, 9), hasard(4.5, 7)]
      const c = auHasard(ARC)
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2
        this.etincelles.lancer({ x, y, z: -1, vx: Math.cos(a) * 6 + 5, vy: Math.sin(a) * 6 + 1, vz: 0, duree: hasard(0.6, 0.95), taille: 0.16, grossit: -0.1, gravite: 5 }, i % 3 ? c : '#ffffff')
      }
    }
  }

  /** Un trésor attrapé, tout en haut. */
  prendreTresor(t: TresorVu, distance: number) {
    const [x, y] = [(t.x - distance) * UNITES, t.y * UNITES]
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2
      const v = i % 2 ? 7 : 4
      this.etincelles.lancer({ x, y, z: 0.6, vx: Math.cos(a) * v + 6, vy: Math.sin(a) * v, vz: 1, duree: hasard(0.5, 0.8), taille: 0.17, grossit: -0.12, gravite: 4 }, t.e === 'coeur' ? ['#ff5c7a', '#ffc2d0'][i % 2] : ['#ffe14d', '#ffffff'][i % 2])
    }
  }

  /** Il rebondit sur un gluant ou un champignon. */
  rebondir(o: ObstacleVu, distance: number) {
    this.ecrase = -1
    const c = o.e === 'gluant' ? ['#9b6bff', '#d3bcff'] : ['#ff4a55', '#ffffff']
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      this.etincelles.lancer({ x: (o.x - distance) * UNITES + Math.cos(a) * 0.5, y: 0.6, z: 0.3 + Math.sin(a) * 0.5, vx: Math.cos(a) * 5 + 3, vy: hasard(1, 5), vz: Math.sin(a) * 4, duree: hasard(0.35, 0.6), taille: hasard(0.1, 0.2), grossit: -0.1, gravite: 13 }, c[i % 2])
    }
  }

  /** Plouf ! */
  eclabousser(fort: boolean) {
    for (let i = 0; i < (fort ? 26 : 3); i++) {
      this.etincelles.lancer({ x: hasard(-0.4, 0.5), y: 0.15, z: hasard(-0.4, 0.8), vx: hasard(-3, 5), vy: hasard(3, fort ? 9 : 5), vz: hasard(-2, 3), duree: hasard(0.4, 0.8), taille: hasard(0.08, 0.2), grossit: -0.08, gravite: 18 }, i % 3 ? '#6fd0ff' : '#ffffff')
    }
  }

  /** Le deuxième saut, en l'air : une petite ronde d'étincelles sous les pieds. */
  ressauter(hauteur: number) {
    this.ecrase = -1
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      this.etincelles.lancer({ x: Math.cos(a) * 0.4, y: hauteur * UNITES, z: Math.sin(a) * 0.4, vx: Math.cos(a) * 4, vy: -1.5, vz: Math.sin(a) * 4, duree: 0.35, taille: 0.12, grossit: 0 }, i % 2 ? '#ffffff' : '#9be8ff')
    }
  }

  private majSuper(e: EtatSaut) {
    const actif = e.superbe > 0
    // La traînée : six bandes de couleur qui suivent les hauteurs passées de l'animal.
    this.trace.unshift(e.hauteur * UNITES)
    this.trace.length = Math.min(this.trace.length, NB_TRACE + 1)
    this.arc.visible = actif
    this.aura.visible = actif
    this.zoom += ((actif ? 1 : 0) - this.zoom) * Math.min(1, e.dt * 5)
    if (!actif) return
    this.arc.material.opacity = Math.min(0.85, e.superbe * 1.5)
    const p = this.arc.geometry.getAttribute('position')
    const pas = Math.max(0.12, e.vitesse * UNITES * 0.017)
    let i = 0
    for (let k = 0; k < NB_TRACE; k++) {
      const [h1, h2] = [this.trace[Math.min(k, this.trace.length - 1)], this.trace[Math.min(k + 1, this.trace.length - 1)]]
      const [x1, x2] = [-0.2 - k * pas, -0.2 - (k + 1) * pas]
      const fin = (q: number) => 1 - q / (NB_TRACE * 1.25)
      for (let b = 0; b < 6; b++) {
        const y = (h: number, q: number, n: number) => h + 0.95 + (3 - n) * 0.21 * fin(q) + Math.sin(e.temps * 14 - q * 0.5) * 0.06
        const [a, c, d, f] = [y(h1, k, b), y(h1, k, b + 1), y(h2, k + 1, b), y(h2, k + 1, b + 1)]
        p.setXYZ(i++, x1, a, -0.3)
        p.setXYZ(i++, x1, c, -0.3)
        p.setXYZ(i++, x2, d, -0.3)
        p.setXYZ(i++, x1, c, -0.3)
        p.setXYZ(i++, x2, f, -0.3)
        p.setXYZ(i++, x2, d, -0.3)
      }
    }
    p.needsUpdate = true
    this.aura.position.set(0, e.hauteur * UNITES + 1, -0.8)
    this.aura.material.opacity = (0.55 + Math.sin(e.temps * 15) * 0.15) * Math.min(1, e.superbe)
  }

  /** Un choc : des étoiles jaillissent et l'écran tremble. */
  choquer(hauteur: number) {
    this.secousse = 0.35
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2
      this.etincelles.lancer(
        { x: 0.6, y: hauteur * UNITES + 0.8, z: 0.6, vx: Math.cos(a) * hasard(2, 7), vy: Math.sin(a) * hasard(2, 6) + 2, vz: hasard(0, 3), duree: hasard(0.4, 0.8), taille: hasard(0.08, 0.2), grossit: -0.05, gravite: 9 },
        auHasard(['#ffe14d', '#ffffff', '#ff8f3f', '#ff5c7a']),
      )
    }
  }

  sauter(hauteur = 0) {
    this.ecrase = -1
    this.souffler(8, 1.4, hauteur)
  }

  atterrir(hauteur = 0) {
    this.ecrase = 1
    this.onde.userData.age = 0
    this.souffler(14, 3, hauteur)
  }

  private souffler(n: number, force: number, hauteur: number) {
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? 1 : -1
      this.poussiere.lancer({ x: c * 0.3, y: hauteur * UNITES + 0.12, z: hasard(-0.4, 0.6), vx: c * hasard(0.4, 1) * force, vy: hasard(0.3, 1.4), vz: hasard(-0.6, 0.8), duree: hasard(0.35, 0.6), taille: 0.12, grossit: 0.45 }, '#fff6e6')
    }
  }

  private majHeros(e: EtatSaut) {
    const { boite } = this
    const enLAir = e.auSol ? 0 : 1
    const lance = e.enJeu ? 1 : 0
    // Les pieds suivent vraiment le chemin : plus on va vite, plus il court.
    this.course += e.dt * (e.enJeu ? 7 + e.vitesse * 8 : 0)
    this.heros.animer(e.temps, this.course, enLAir, lance)
    this.ecrase *= Math.exp(-e.dt * 9)
    const etire = e.auSol ? -this.ecrase * 0.28 : Math.min(0.16, Math.abs(e.vy) * 0.09)
    boite.scale.set(1 - etire * 0.6, 1 + etire, 1 - etire * 0.6).multiplyScalar(0.92)
    boite.position.set(0, e.hauteur * UNITES, 0)
    boite.visible = !(e.clignote > 0 && Math.floor(e.temps * 10) % 2 === 0)
    if (e.perdu >= 0) {
      const t = Math.min(1, e.perdu * 3)
      boite.rotation.z = t * 1.35 // il tombe sur les fesses, tout étourdi
      boite.position.y += Math.sin(t * Math.PI) * 0.7 + t * 0.35
    } else {
      const penche = e.auSol ? -Math.atan(e.pente) * 0.8 : e.plane ? 0.1 + Math.sin(e.temps * 3) * 0.07 : Math.max(-0.28, Math.min(0.28, e.vy * 0.16))
      boite.rotation.z += (penche - boite.rotation.z) * Math.min(1, e.dt * 14)
    }
    // Son ombre au sol : plus petite et plus claire quand il est haut.
    const haut = Math.max(0, Math.min(1, (e.hauteur - e.sol) * 2.2))
    this.ombreHeros.position.y = e.sol * UNITES + 0.06
    this.ombreHeros.rotation.z = -Math.atan(e.pente)
    this.ombreHeros.scale.set(2.1 - haut * 0.9, 1, 1.5 - haut * 0.6)
    this.ombreHeros.material.opacity = 0.62 - haut * 0.4
    this.etourdi.visible = e.perdu >= 0
    this.etourdi.position.set(-0.9, 2 + Math.sin(e.temps * 4) * 0.1, 0.3)
    this.etourdi.rotation.y = e.temps * 4
    for (const etoile of this.etourdi.children) etoile.rotation.y = -e.temps * 4 // toujours de face

    if (e.enJeu && e.auSol) {
      this.fumee += e.dt * (5 + e.vitesse * 10)
      while (this.fumee > 1) {
        this.fumee--
        this.poussiere.lancer({ x: -0.35, y: e.hauteur * UNITES + 0.1, z: hasard(-0.2, 0.4), vx: hasard(-0.5, 0.3), vy: hasard(0.4, 1.2), vz: hasard(-0.3, 0.3), duree: 0.5, taille: 0.09, grossit: 0.4 }, '#fff6e6')
      }
    }
    // L'ombrelle s'ouvre d'un coup, et se balance.
    this.ouverte += ((e.plane ? 1 : 0) - this.ouverte) * Math.min(1, e.dt * (e.plane ? 16 : 22))
    this.ombrelle.visible = this.ouverte > 0.05
    this.ombrelle.position.set(0.15, e.hauteur * UNITES + 1.45, 0)
    this.ombrelle.rotation.z = boite.rotation.z * 1.4
    this.ombrelle.scale.set(this.ouverte, 0.5 + this.ouverte * 0.5, this.ouverte)
    const age = (this.onde.userData.age = ((this.onde.userData.age as number | undefined) ?? 1) + e.dt)
    this.onde.visible = age < 0.35
    this.onde.scale.setScalar(0.5 + age * 6)
    this.onde.position.set(0, e.sol * UNITES + 0.08, 0)
    this.onde.material.opacity = Math.max(0, 0.8 - age * 2.3)
  }

  private majAir(e: EtatSaut, d: number) {
    const { teintes: t, n } = this
    this.nuit.value = n.nuit
    this.brume.color.copy(t.cielBas)
    this.soleil.color.copy(t.lumiere)
    this.soleil.intensity = n.force * 1.7 // soleil franc, lumière du ciel plus faible : les ombres se voient bien
    this.ambiance.color.copy(t.ambiance)
    this.ambiance.intensity = n.forceAmbiance * 0.4
    this.astre.material.color.copy(t.soleil)
    this.montagnes.forEach((m, i) => {
      m.material.color.copy(t.collines).lerp(t.cielBas, 0.62 - i * 0.25)
      m.scale.y = Math.max(0.12, n.montagnes * (i ? 1 : 1.15))
      m.position.x = -((d * (0.06 + i * 0.05)) % TOUR)
    })
    const lieu = this.paysage(d)
    // Pas de neige au loin chez les bonbons, au volcan, au désert, chez les dinosaures ni sur la lune.
    const lisse = Math.min(1, e.dt * 1.5)
    this.cimes.value += (([1, 5, 6, 7].includes(lieu.touffe) ? 0 : 1) - this.cimes.value) * lisse
    // Des papillons là où il y a de l'herbe ; ailleurs ils sont partis.
    this.volent += ((lieu.brins > 0 && n.nuit < 0.5 ? 1 : 0) - this.volent) * lisse
    this.papillons.mesh.visible = this.volent > 0.05 && !this.allege
    if (this.papillons.mesh.visible) {
      this.papillons.mesh.position.y = (1 - this.volent) * 14
      this.papillons.animer(e.temps, e.enJeu ? e.vitesse * UNITES * e.dt : 0)
    }
    this.temps.value = e.temps
    this.immeubles.material.color.copy(t.collines)
    this.immeubles.position.x = -((d * 0.17) % TOUR)
    this.immeubles.position.y = -40 * (1 - n.immeubles)
    this.immeubles.visible = n.immeubles > 0.02
    const nuage = this.nuages[0].material
    nuage.color.copy(t.nuages)
    nuage.emissive.copy(t.nuages)
    for (const m of this.nuages) {
      m.position.x -= e.dt * (0.8 + (e.enJeu ? e.vitesse * 3 : 0))
      if (m.position.x < -170) m.position.x += 342
    }
    this.ballons.forEach((m, i) => {
      m.position.x -= e.dt * (0.4 + (e.enJeu ? e.vitesse * 4 : 0))
      if (m.position.x < -75) m.position.x += 150
      m.position.y = 13 + i * 3 + Math.sin(e.temps * 0.7 + i) * 0.8
      m.rotation.y = e.temps * 0.15 + i
    })
    // La neige.
    const { braises, flocon } = this.paysage(d) // au volcan, des braises montent
    this.resteFlocons += e.dt * 60 * n.neige
    while (this.resteFlocons > 1) {
      this.resteFlocons--
      this.flocons.lancer({ x: hasard(-14, 34), y: braises ? hasard(-1, 4) : hasard(8, 14), z: hasard(-14, 5), vx: -1, vy: (braises ? 1 : -1) * hasard(2.5, 4), vz: 0, duree: 3.6, taille: hasard(0.05, 0.12), grossit: 0 }, flocon ?? '#ffffff')
    }
  }

  private majCamera(e: EtatSaut) {
    const [l, h] = [this.largeur, this.hauteur]
    // Quand on prend de la hauteur, la vue recule : on voit toujours le sol, et le haut du chemin.
    const but = Math.min(1, Math.max(e.sol, e.hauteur - 0.36) / 0.6)
    this.altitude += (but - this.altitude) * (1 - Math.exp(-e.dt * 2.6))
    const recule = 1 + this.altitude * RECUL_MAX
    const vue = this.echelle * recule * UNITES // hauteur vue au niveau du chemin
    const demi = Math.tan((this.camera.fov * Math.PI) / 360)
    const recul = vue / 2 / demi
    const xHeros = Math.min(0.26, (0.42 * h) / l / this.echelle) / recule // place de l'animal à l'écran (fraction)
    const x = (0.5 - xHeros) * vue * (l / h)
    const y = (PLACE_SOL + this.altitude * 0.05 - 0.5) * vue
    this.secousse = Math.max(0, this.secousse - e.dt)
    const choc = Math.sin(e.temps * 70) * this.secousse * 0.6
    // Elle monte un peu avec les grands sauts, et s'approche en mode super.
    const suit = Math.max(0, e.hauteur - 0.3 - this.altitude * 0.55) * UNITES * 0.4 + Math.min(0.3, e.hauteur) * UNITES * 0.12
    this.camera.position.set(x + choc, y + recul * 0.1 + suit + choc * 0.5, recul * (1 - this.zoom * 0.05))
    this.camera.lookAt(x + choc, y + suit, 0)
    this.brume.near = recul + 60
    this.brume.far = recul + 215
    this.astre.position.set(x + (l / h) * 42, 88, -240)
    // Le même soleil, vu dans la toile du ciel (plus loin derrière).
    const loin = (330 + this.camera.position.z) / (240 + this.camera.position.z)
    this.soleilVu.value.set((this.camera.position.x + (this.astre.position.x - this.camera.position.x) * loin) / 1500 + 0.5, (this.camera.position.y + (88 - this.camera.position.y) * loin) / 700 + 0.5)
  }

  dessiner(e: EtatSaut, l: number, h: number) {
    if (this.dimensionner(l, h)) this.echelle = this.vueEnH(l, h)
    const d = e.distance * UNITES
    const glisse = e.enJeu ? e.vitesse * UNITES : 0
    this.majMonde(d, e.dt)
    this.majObstacles(e)
    this.majFruits(e)
    this.hauteurs.maj(e, (x) => this.paysage(x * UNITES).plateforme)
    this.majMares(e)
    this.majSuper(e)
    if (this.record) this.record.objet.position.x = this.record.d - d
    this.vent.value = e.temps
    this.eau.offset.set(e.temps * 0.012, e.temps * 0.03)
    this.majHeros(e)
    this.majAir(e, d)
    this.poussiere.animer(e.dt, glisse)
    this.etincelles.animer(e.dt, glisse * 0.5)
    this.flocons.animer(e.dt, glisse)
    if (this.sol.material.map) this.sol.material.map.offset.x = (d / MOTIF_SOL) % 1
    if (this.chemin.material.map) this.chemin.material.map.offset.x = (d / MOTIF_CHEMIN) % 1
    this.majCamera(e)
    this.finir(e, d, glisse)
    this.afficher()
  }

  /** L'eau qui reflète, le soleil qui rayonne entre les arbres, et le décor un peu flou quand on court vite. */
  private finir(e: EtatSaut, d: number, glisse: number) {
    const mer = [-8, 0, 30].some((x) => this.paysage(Math.max(0, d + x)).mer)
    if (this.enPlace) this.reflet.dessiner(this.rendu, this.scene, this.camera, 0.03, mer || this.mares.value.some((m) => m.x < 34 && m.y > -20))
    const f = this.finition
    if (!f) return
    f.astre = this.astre.position
    f.glisse.set(-glisse * e.dt, 0, 0)
    // Tout ce qui est sur le chemin reste net, les obstacles d'abord : seul le décor file.
    f.net.set(0, e.hauteur * UNITES + 0.9, 0, 2)
    f.netForme.set(0.02, 0.3, 1)
    const { nuit } = this.n
    const s = f.style
    s.rayons = 0.24 - 0.12 * nuit
    s.halo = 0.2 + 0.35 * nuit
    s.couleurRayons = [this.teintes.soleil.r, this.teintes.soleil.g, this.teintes.soleil.b]
  }

  protected override simplifier(oui: boolean) {
    this.reflet.eteindre(oui)
  }

  protected override alleger() {
    this.allege = true
  }

  protected override prechauffer() {
    this.reflet.preparer(this.rendu, this.scene, this.camera)
  }

  liberer() {
    this.papillons.liberer()
    for (const m of [this.merEssai, this.toileEssai]) {
      m?.geometry.dispose()
      m?.material.dispose()
    }
    for (const p of this.poses) p.jeter?.()
    this.heros.liberer()
    this.matiereFruit.dispose()
    this.hauteurs.liberer()
    this.eau.dispose()
    this.reflet.liberer()
    for (const m of [this.sol, this.chemin]) m.material.map?.dispose()
    this.herbe[0].material.dispose()
    super.liberer()
  }
}
