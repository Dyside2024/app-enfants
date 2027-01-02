import type { EspaceId } from '../modules/espaces'

/*
 * Le plan de l'appartement : pièces, murs, portes, fenêtres, meubles et objets à ouvrir.
 * C'est le seul fichier à changer pour déplacer ou ajouter un meuble. Les proportions sont arrangées pour le jeu
 * (passages élargis), ce ne sont pas de vraies mesures.
 *
 * Repère : x va vers la droite, z vers le bas de l'écran (vers la caméra), y vers le haut. Un enfant mesure environ 1,5.
 */

export type PieceId = 'sejour' | 'cuisine' | 'enfants' | 'entree' | 'couloir' | 'rangement' | 'wc' | 'bain' | 'parents'

/** Un rectangle au sol : [gauche, haut, droite, bas]. */
export type Rect = [x0: number, z0: number, x1: number, z1: number]

export interface Piece {
  id: PieceId
  /** Un ou plusieurs rectangles (le couloir est en L). */
  zones: Rect[]
  sol: 'parquet' | 'noir'
  /** Où pend la lumière du plafond (elle s'allume le soir). */
  lampe: [x: number, y: number, z: number]
}

export const PIECES: Piece[] = [
  { id: 'sejour', zones: [[0, 0, 5.8, 7.8]], sol: 'parquet', lampe: [2.6, 2.1, 3.9] },
  { id: 'cuisine', zones: [[5.8, 0, 9.4, 7.8]], sol: 'parquet', lampe: [7.6, 2.1, 3.6] },
  { id: 'enfants', zones: [[9.4, 0, 14, 7.8]], sol: 'parquet', lampe: [11.2, 2.1, 4] },
  { id: 'entree', zones: [[2.6, 7.8, 7.5, 11.4]], sol: 'parquet', lampe: [5, 2.1, 9.6] },
  { id: 'couloir', zones: [[7.5, 7.8, 11.5, 9.4], [9.4, 9.4, 11.5, 15]], sol: 'parquet', lampe: [10.4, 2.1, 10.6] },
  { id: 'rangement', zones: [[11.5, 7.8, 14, 9.4]], sol: 'parquet', lampe: [12.4, 2.1, 8.6] },
  { id: 'wc', zones: [[11.5, 9.4, 14, 11.1]], sol: 'parquet', lampe: [12.5, 2.1, 10.2] },
  { id: 'bain', zones: [[11.5, 11.1, 14, 15]], sol: 'noir', lampe: [12.7, 2.1, 12.9] },
  { id: 'parents', zones: [[9.4, 15, 14, 22.3]], sol: 'parquet', lampe: [11.8, 2.1, 18.4] },
]

/** Placards fermés : pleins, on n'y entre pas. `portes` = le côté où sont les portes. */
export const PLACARDS: { zone: Rect; portes: 'gauche' | 'droite' }[] = [
  { zone: [7.5, 9.4, 9.4, 11.4], portes: 'gauche' },
  { zone: [1, 8.2, 2.6, 9.8], portes: 'droite' },
]

export const EPAISSEUR = 0.2
export const HAUTEUR_MUR = 2.5

export interface Ouverture {
  /** Début et fin le long du mur (x pour un mur couché, z pour un mur debout). */
  de: number
  a: number
  sorte: 'porte' | 'passage' | 'fenetre' | 'fermee'
  /** Porte ouverte : le bout du mur où elle est accrochée, et le côté où elle s'ouvre (+1 = vers les x ou les z qui montent). */
  gond?: 'de' | 'a'
  vers?: 1 | -1
}

export interface Mur {
  /** Mur couché (d'est en ouest, à la hauteur z = `en`) ou debout (du nord au sud, en x = `en`). */
  sens: 'couche' | 'debout'
  en: number
  de: number
  a: number
  trous?: Ouverture[]
  /** Mur du fond de l'appartement : toujours en entier. */
  fixe?: boolean
}

export const MURS: Mur[] = [
  // Au fond, les fenêtres.
  { sens: 'couche', en: 0, de: 0, a: 5.8, fixe: true, trous: [{ de: 0.75, a: 4.95, sorte: 'fenetre' }] },
  { sens: 'couche', en: 0, de: 5.8, a: 9.4, fixe: true, trous: [{ de: 7.15, a: 8.95, sorte: 'fenetre' }] },
  { sens: 'couche', en: 0, de: 9.4, a: 14, fixe: true, trous: [{ de: 10.2, a: 13.1, sorte: 'fenetre' }] },
  // Murs debout des trois grandes pièces.
  { sens: 'debout', en: 0, de: 0, a: 7.8, fixe: true },
  { sens: 'debout', en: 5.8, de: 0, a: 7.8 },
  { sens: 'debout', en: 9.4, de: 0, a: 7.8 },
  { sens: 'debout', en: 14, de: 0, a: 7.8, fixe: true },
  // Entre les grandes pièces et l'entrée ou le couloir.
  { sens: 'couche', en: 7.8, de: 0, a: 5.8, trous: [{ de: 2.9, a: 5.4, sorte: 'passage' }] },
  { sens: 'couche', en: 7.8, de: 5.8, a: 9.4, trous: [{ de: 6.05, a: 7.3, sorte: 'porte', gond: 'a', vers: -1 }] },
  { sens: 'couche', en: 7.8, de: 9.4, a: 14, trous: [{ de: 9.65, a: 10.95, sorte: 'porte', gond: 'de', vers: -1 }] },
  // Entrée.
  { sens: 'debout', en: 2.6, de: 7.8, a: 11.4 },
  { sens: 'debout', en: 7.5, de: 7.8, a: 11.4, trous: [{ de: 7.98, a: 9.22, sorte: 'porte', gond: 'de', vers: 1 }] },
  { sens: 'couche', en: 11.4, de: 2.6, a: 9.4, trous: [{ de: 2.85, a: 4.1, sorte: 'fermee' }] },
  // Couloir.
  { sens: 'couche', en: 9.4, de: 7.5, a: 9.4 },
  { sens: 'debout', en: 9.4, de: 9.4, a: 15 },
  { sens: 'debout', en: 11.5, de: 7.8, a: 9.4, trous: [{ de: 7.98, a: 9.22, sorte: 'passage' }] },
  { sens: 'debout', en: 11.5, de: 9.4, a: 11.1, trous: [{ de: 9.65, a: 10.85, sorte: 'porte', gond: 'de', vers: 1 }] },
  { sens: 'debout', en: 11.5, de: 11.1, a: 15, trous: [{ de: 12.2, a: 13.5, sorte: 'porte', gond: 'de', vers: 1 }] },
  // Rangement, WC, salle de bain.
  { sens: 'debout', en: 14, de: 7.8, a: 15, fixe: true },
  { sens: 'couche', en: 9.4, de: 11.5, a: 14 },
  { sens: 'couche', en: 11.1, de: 11.5, a: 14 },
  // Chambre des parents.
  { sens: 'couche', en: 15, de: 9.4, a: 14, trous: [{ de: 9.65, a: 10.95, sorte: 'porte', gond: 'de', vers: 1 }] },
  { sens: 'debout', en: 9.4, de: 15, a: 22.3 },
  { sens: 'debout', en: 14, de: 15, a: 22.3, fixe: true },
  { sens: 'couche', en: 22.3, de: 9.4, a: 14, trous: [{ de: 10.1, a: 13.2, sorte: 'fenetre' }] },
]

/** Le côté vers lequel un meuble est tourné. */
export type Cote = 'bas' | 'haut' | 'gauche' | 'droite'

export interface Meuble {
  /** Le nom de sa forme dans decor/meubles.ts. */
  forme: string
  piece: PieceId
  /** Sa place au sol. */
  zone: Rect
  face: Cote
  /** Pas d'obstacle : on marche dessus (tapis) ou il est accroché au mur. */
  libre?: boolean
  /** Il est rond : on glisse tout autour. */
  rond?: boolean
  /** Assez haut pour cacher un enfant : il devient transparent quand l'enfant est derrière, jusqu'à cette distance. */
  cache?: number
}

const m = (piece: PieceId, forme: string, zone: Rect, face: Cote = 'bas', plus: Partial<Meuble> = {}): Meuble => ({ piece, forme, zone, face, ...plus })

/**
 * La table ronde. Les quatre places sont tournées vers la caméra ouverte devant : les parents au fond, les enfants de chaque
 * côté, pour voir tous les visages. `siege` : du milieu de la table à celui qui est assis, assez loin pour que rien n'entre dans le plateau.
 */
export const TABLE = { x: 1.95, z: 2, rayon: 0.62, dessus: 0.85, siege: 0.92, places: { enfant: 105, maman: 31, autre: 255, papa: 329 } }
/** Un point autour de la table : 0 degré = au fond, 90 = à droite. */
export const autourDeLaTable = (degres: number, r: number): [x: number, z: number] => {
  const a = (degres * Math.PI) / 180
  return [TABLE.x + Math.sin(a) * r, TABLE.z - Math.cos(a) * r]
}

export const MEUBLES: Meuble[] = [
  // Séjour
  m('sejour', 'tapis', [1.35, 2.7, 4.1, 5.6], 'bas', { libre: true }),
  m('sejour', 'tableRonde', [TABLE.x - 1.1, TABLE.z - 1.1, TABLE.x + 1.1, TABLE.z + 1.1], 'bas', { rond: true }),
  m('sejour', 'meubleTele', [0.1, 2.9, 0.85, 5.6], 'droite'),
  m('sejour', 'guitareMur', [0.1, 5.85, 0.25, 6.55], 'droite', { libre: true }),
  m('sejour', 'lampadaire', [0.2, 6.35, 0.75, 6.9], 'bas', { rond: true, cache: 1.9 }),
  m('sejour', 'commode', [0.8, 7.05, 2.7, 7.7], 'haut'),
  m('sejour', 'canape', [4.35, 2.95, 5.7, 5.55], 'gauche'),
  m('sejour', 'arbreAChat', [5.05, 6.2, 5.7, 6.85], 'gauche', { cache: 1.6 }),
  m('sejour', 'gamelle', [4.72, 2.0, 5.08, 2.36], 'gauche', { rond: true }),
  m('sejour', 'bureau', [4.85, 0.6, 5.7, 1.8], 'gauche'),
  m('sejour', 'guitarePied', [5.1, 0.12, 5.65, 0.5], 'bas'),
  // Cuisine
  m('cuisine', 'laveLinge', [5.9, 0.1, 6.9, 1.15], 'droite'),
  m('cuisine', 'evier', [5.9, 1.15, 6.9, 2.95], 'droite'),
  m('cuisine', 'gaziniere', [5.9, 2.95, 6.9, 4], 'droite'),
  m('cuisine', 'laveVaisselle', [5.9, 4, 6.9, 5.1], 'droite'),
  m('cuisine', 'lingeSale', [8.75, 0.15, 9.3, 0.7], 'gauche', { rond: true }),
  m('cuisine', 'aspirateur', [8.85, 0.85, 9.3, 1.3], 'gauche', { rond: true }),
  m('cuisine', 'planDeTravail', [8.45, 1.6, 9.3, 4.4], 'gauche'),
  m('cuisine', 'placardHaut', [8.45, 4.4, 9.3, 5.4], 'gauche'),
  m('cuisine', 'frigo', [8.45, 5.4, 9.3, 6.45], 'gauche', { cache: 1.8 }),
  // Chambre des enfants
  m('enfants', 'tapisRond', [10.55, 2.75, 12, 4.2], 'bas', { libre: true }),
  m('enfants', 'piscine', [9.65, 0.25, 11.35, 1.95], 'bas', { rond: true }),
  m('enfants', 'coffre', [9.5, 2.35, 10.2, 3.45], 'droite'),
  m('enfants', 'litSuperpose', [12.1, 0.5, 13.9, 4.45], 'gauche', { cache: 1.8 }),
  // Entrée
  m('entree', 'meubleChaussures', [5.1, 10.75, 6.7, 11.3], 'haut'),
  m('entree', 'carton', [6.78, 10.72, 7.4, 11.3], 'haut'),
  // Couloir et petites pièces
  m('rangement', 'etageres', [13.2, 7.9, 13.9, 9.3], 'gauche', { cache: 1.8 }),
  m('wc', 'toilettes', [12.75, 9.85, 13.9, 10.65], 'gauche'),
  m('bain', 'lavabo', [12.05, 11.2, 13.05, 11.85], 'bas'),
  m('bain', 'litiere', [13.25, 11.2, 13.9, 12.1], 'gauche'),
  m('bain', 'baignoire', [11.6, 13.9, 13.9, 14.9], 'haut'),
  // Chambre des parents
  m('parents', 'armoireMiroir', [11.35, 15.1, 13.9, 15.85], 'bas', { cache: 2.5 }),
  m('parents', 'chevet', [9.5, 16.7, 10.05, 17.25], 'droite'),
  m('parents', 'litDouble', [9.5, 17.3, 12.5, 19.4], 'droite'),
  m('parents', 'chevet', [9.5, 19.45, 10.05, 20], 'droite'),
  m('parents', 'coinSport', [10.3, 20.4, 12.1, 21.8], 'bas', { libre: true }),
  m('parents', 'commodeBois', [13.3, 20.4, 13.9, 22.1], 'gauche'),
]

/** Ce qui est accroché à un mur : disparaît avec lui quand il s'abaisse. */
export interface Accroche {
  /** Le nom de sa forme dans decor/accroches.ts. */
  forme: string
  /** Un point du mur, et le côté de la pièce d'où on le voit. */
  x: number
  z: number
  face: Cote
  largeur: number
}

const a = (forme: string, x: number, z: number, face: Cote, largeur = 1): Accroche => ({ forme, x, z, face, largeur })

export const ACCROCHES: Accroche[] = [
  a('television', 0, 4.25, 'droite', 2.1),
  a('miroirRond', 1.75, 7.8, 'haut', 1),
  a('tableaux', 5.8, 4.25, 'gauche', 1.7),
  a('rideaux', 2.85, 0, 'bas', 4.2),
  a('horloge', 6.5, 0, 'bas', 0.5),
  a('hotte', 5.8, 3.47, 'droite', 1),
  a('applique', 9.4, 3, 'gauche'),
  a('etagere', 9.4, 2.4, 'gauche', 1.4),
  a('rideauxEnfants', 11.65, 0, 'bas', 2.9),
  a('guirlande', 9.4, 3.6, 'droite', 3.4),
  a('affiches', 9.4, 5.5, 'droite', 1.5),
  a('nuages', 14, 2.6, 'gauche', 2.6),
  a('porteManteaux', 2.6, 10.45, 'droite', 0.75),
  a('portesPlacard', 2.6, 9, 'droite', 1.4),
  a('portesPlacard', 7.5, 10.4, 'gauche', 1.7),
  a('applique', 5.7, 7.8, 'bas'),
  a('miroirRect', 5.9, 11.4, 'haut', 1.4),
  a('tableaux', 9.4, 12.6, 'droite', 1.7),
  a('applique', 9.4, 10.6, 'droite'),
  a('miroirRect', 12.55, 11.1, 'bas', 0.95),
  a('applique', 14, 13, 'gauche'),
  a('applique', 14, 9.65, 'gauche'),
  a('tableaux', 9.4, 18.35, 'droite', 1.5),
]

export type AccesId = EspaceId | 'habiller' | 'sortir'

/** Un objet que l'enfant ouvre en s'approchant. */
export interface Acces {
  id: AccesId
  meuble: Meuble
  /** Le milieu et la hauteur de l'objet qui brille : la bulle flotte juste au-dessus. */
  objet: [x: number, y: number, z: number]
  /** Où l'enfant se tient pour l'ouvrir. Il y revient en sortant. */
  devant: [x: number, z: number]
  /** La bulle flotte au-dessus de l'objet, ou dessous s'il est plus bas que l'enfant sur l'écran (elle le cacherait). */
  bulle: 'dessus' | 'dessous'
  couleur: string
}

export const ACCES: Acces[] = [
  {
    id: 'histoires', bulle: 'dessus', couleur: '#8e6cef', objet: [13, 1.25, 4.8], devant: [13, 5.5],
    meuble: m('enfants', 'bibliotheque', [12.1, 4.5, 13.9, 5.1], 'bas'),
  },
  {
    id: 'jeux', bulle: 'dessous', couleur: '#2fb380', objet: [1.7, 1, 7.35], devant: [1.75, 6.55],
    meuble: m('sejour', 'ipad', [1.3, 7.1, 2.1, 7.6], 'bas', { libre: true }),
  },
  {
    id: 'dessin', bulle: 'dessus', couleur: '#f0803c', objet: [9.9, 0.9, 4.45], devant: [10.9, 5.2],
    meuble: m('enfants', 'tableDessin', [9.5, 3.9, 10.75, 4.95], 'droite'),
  },
  {
    id: 'devoirs', bulle: 'dessous', couleur: '#3a8ee6', objet: [5.45, 1.05, 11], devant: [5.5, 10.25],
    meuble: m('entree', 'cartable', [5.1, 10.75, 5.75, 11.25], 'haut', { libre: true }),
  },
  {
    id: 'habiller', bulle: 'dessous', couleur: '#e85d9e', objet: [12.55, 1.35, 7.15], devant: [11.8, 6.35],
    meuble: m('enfants', 'armoireEnfants', [11.3, 6.75, 13.9, 7.7], 'haut', { cache: 1.3 }),
  },
  {
    // La porte d'entrée : on sort, ou l'on ouvre à une visite surprise.
    id: 'sortir', bulle: 'dessous', couleur: '#d99a2b', objet: [3.47, 0.6, 11.3], devant: [3.47, 10.4],
    meuble: m('entree', 'paillasson', [2.95, 10.65, 4, 11.25], 'bas', { libre: true }),
  },
]

export type CoinId = 'table' | 'sauter' | 'dents' | 'bain' | 'balles' | 'lit' | 'fenetre' | 'guitare' | 'animaux'

/** Un coin où l'enfant fait quelque chose sur place (voir coins.ts). Sa bulle ne se montre que dans la même pièce. */
export interface Coin {
  id: CoinId
  piece: PieceId
  bulle: 'dessus' | 'dessous'
  couleur: string
  objet: [x: number, y: number, z: number]
  devant: [x: number, z: number]
}

/** L'emplacement de l'animal de compagnie, et vers où il est tourné : un seul, son dessin change avec l'animal (famille/coinsAnimaux.ts). */
export const ANIMAL = { x: 5.25, z: 7.22, angle: -0.9 }

export const COINS: Coin[] = [
  // Seulement quand l'enfant a plusieurs animaux : il y choisit lequel prendre.
  { id: 'animaux', piece: 'sejour', bulle: 'dessous', couleur: '#e8743a', objet: [ANIMAL.x, 0.1, ANIMAL.z], devant: [4.35, 6.8] },
  { id: 'balles', piece: 'enfants', bulle: 'dessus', couleur: '#2f9e62', objet: [10.5, 0.75, 1.1], devant: [11.35, 2.2] },
  { id: 'lit', piece: 'enfants', bulle: 'dessus', couleur: '#8e6cef', objet: [13, 0.8, 2.6], devant: [11.75, 3.9] },
  // Seulement pendant les repas, quand la famille est assise.
  { id: 'table', piece: 'sejour', bulle: 'dessus', couleur: '#e8604a', objet: [autourDeLaTable(105, 1)[0], 0.95, autourDeLaTable(105, 1)[1]], devant: autourDeLaTable(145, 1.5) },
  { id: 'fenetre', piece: 'sejour', bulle: 'dessus', couleur: '#3a8ee6', objet: [2.85, 1.35, 0.15], devant: [2.95, 0.6] },
  // La guitare noire de Papa, au mur : elle ouvre le concert (concert/).
  { id: 'guitare', piece: 'sejour', bulle: 'dessus', couleur: '#e8483f', objet: [0.2, 1.75, 6.2], devant: [1.05, 5.75] },
  { id: 'sauter', piece: 'parents', bulle: 'dessus', couleur: '#f0803c', objet: [11.6, 0.75, 18.35], devant: [12.95, 18.35] },
  { id: 'dents', piece: 'bain', bulle: 'dessus', couleur: '#2fb380', objet: [12.55, 1, 11.5], devant: [12.5, 12.25] },
  { id: 'bain', piece: 'bain', bulle: 'dessus', couleur: '#3a8ee6', objet: [12.6, 0.7, 14.4], devant: [12.6, 13.5] },
]

/** Les coins de cet enfant : au CP, son lit est celui du haut. */
export const coinsDe = (niveau: string): Coin[] =>
  COINS.map((c) => (c.id === 'lit' && niveau === 'cp' ? { ...c, objet: [13, 1.75, 2.6], devant: [11.75, 1.6] } : c))

/** Où l'enfant arrive la première fois : au milieu du séjour. */
export const DEPART: [x: number, z: number] = [3.5, 6.3]

const dans = (x: number, z: number, [x0, z0, x1, z1]: Rect) => x >= x0 && x <= x1 && z >= z0 && z <= z1

/** La pièce où se trouve un point. */
export function pieceEn(x: number, z: number): PieceId | null {
  return PIECES.find((p) => p.zones.some((r) => dans(x, z, r)))?.id ?? null
}
