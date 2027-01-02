import { ANIMAL, autourDeLaTable, TABLE } from '../plan'

/*
 * Les endroits où la famille s'installe. Deux personnages ne prennent jamais le même.
 * `ou` = où l'on se tient debout (un point libre du sol) ; `angle` = vers où l'on regarde (0 = vers nous).
 * `pose` = la place finale quand on monte sur un meuble : assis, couché, ou perché pour Alma.
 */

export interface Lieu {
  ou: [x: number, z: number]
  angle: number
  pose?: { x: number; y: number; z: number; angle: number; couche?: boolean }
}

const GAUCHE = -Math.PI / 2
const DROITE = Math.PI / 2
const FOND = Math.PI
/** `y` = la hauteur du siège. */
const siege = (ou: [number, number], x: number, y: number, z: number, angle: number): Lieu => ({ ou, angle, pose: { x, y, z, angle } })
const lit = (ou: [number, number], x: number, y: number, z: number, angle: number): Lieu => ({ ou, angle, pose: { x, y, z, angle, couche: true } })

/** Une place à table, face à son assiette. Les enfants ont un coussin sur leur chaise. */
const aTable = (ou: [number, number], degres: number, y: number): Lieu => {
  const [x, z] = autourDeLaTable(degres, TABLE.siege)
  return siege(ou, x, y, z, Math.atan2(TABLE.x - x, TABLE.z - z))
}

const animal = (y: number) => siege([4.6, 7.1], ANIMAL.x, y, ANIMAL.z, ANIMAL.angle)

export const LIEUX = {
  // Cuisine
  gaziniere: { ou: [7.3, 3.45], angle: GAUCHE },
  evier: { ou: [7.3, 2.35], angle: GAUCHE },
  plan: { ou: [8.05, 2.7], angle: DROITE },
  cafe: { ou: [7.7, 5.2], angle: 0.2 },
  // Séjour
  canape1: siege([3.95, 3.7], 4.88, 0.5, 3.72, GAUCHE),
  canape2: siege([3.95, 4.85], 4.88, 0.5, 4.78, GAUCHE),
  bureau: siege([4.3, 1.5], 4.86, 0.5, 1.2, DROITE),
  // La première est celle de l'enfant qui joue : personne ne la prend pendant les repas.
  table1: aTable(autourDeLaTable(145, 1.5), TABLE.places.enfant, 0.6),
  table2: aTable(autourDeLaTable(68, 1.5), TABLE.places.maman, 0.5),
  table3: aTable([1.2, 3.3], TABLE.places.autre, 0.6),
  table4: aTable(autourDeLaTable(292, 1.45), TABLE.places.papa, 0.5),
  autourTable: { ou: autourDeLaTable(150, 1.45), angle: -2.6 },
  plante: { ou: [1.25, 5.35], angle: GAUCHE },
  fenetre: { ou: [3.5, 0.55], angle: FOND },
  danse1: { ou: [2.3, 4.2], angle: DROITE },
  danse2: { ou: [3.15, 4.2], angle: GAUCHE },
  // Entrée
  entree: { ou: [4.4, 9], angle: 0.2 },
  // Les invités s'y arrêtent pour dire bonjour, l'un à côté de l'autre.
  accueil1: { ou: [3.3, 9.1], angle: 0.75 },
  accueil2: { ou: [4.35, 8.6], angle: 0.25 },
  // Chambre des parents
  coiffeuse: { ou: [12.9, 21.1], angle: DROITE },
  penderie: { ou: [12.4, 16.35], angle: FOND },
  sport: { ou: [11.4, 21.1], angle: 0 },
  litPapa: lit([12.95, 19], 11.72, 0.61, 18.82, DROITE),
  litMaman: lit([12.95, 17.7], 11.68, 0.61, 17.88, DROITE),
  // Chambre des enfants
  coffre: siege([10.85, 2.95], 10.75, 0.02, 2.95, -0.7),
  tapis1: siege([11.65, 3.1], 11.6, 0.03, 3.2, -0.6),
  tapis2: siege([10.8, 3.6], 10.85, 0.03, 3.6, 0.9),
  dessin: siege([11.2, 4.45], 10.46, 0.48, 4.42, GAUCHE),
  piscine: { ou: [11.3, 2.35], angle: 0.4, pose: { x: 10.5, y: -0.02, z: 1.12, angle: 0.4 } },
  litHaut: lit([11.75, 1.6], 13, 1.48, 2.55, FOND),
  litBas: lit([11.75, 3.9], 13, 0.56, 2.55, FOND),
  coiffee: siege([11.4, 3.9], 10.95, 0.03, 3.85, 0.2),
  derriere: { ou: [10.85, 3.32], angle: 0.2 },
  // Les coins d'Alma
  gamelle: { ou: [4.4, 2.18], angle: DROITE },
  griffoir: { ou: [4.68, 6.55], angle: DROITE },
  arbreHaut: siege([4.65, 6.6], 5.47, 1.47, 6.43, -0.6),
  arbreBas: siege([4.65, 6.9], 5.25, 0.75, 6.66, -0.4),
  coussin: siege([3.95, 4.3], 4.95, 0.56, 4.25, -1.1),
  rebord: siege([3.05, 0.55], 3, 0.88, 0.17, 0.5),
  // L'emplacement de l'animal : un seul, à la hauteur de ce qui s'y trouve pour chacun (coinsAnimaux.ts)
  chezChien: animal(0.1), chezChat: animal(0.17), chezPerroquet: animal(1.07), chezTortue: animal(0.13), chezHerisson: animal(0.08),
  chezSerpent: animal(0.3), chezCrocodile: animal(0.12), chezRenard: animal(0.1), chezLapin: animal(0.15), chezCochon: animal(0.17),
  carton: siege([7, 10.4], 7.08, 0.04, 11, 0),
  soleil: { ou: [2.1, 3.6], angle: 0.5 },
  teleHaut: siege([1.25, 4.4], 0.5, 0.49, 4.4, DROITE),
  litDesParents: siege([12.95, 18.3], 12, 0.56, 18.35, 0.6),
  surBureau: siege([4.45, 0.75], 5.18, 0.8, 1.12, -1),
  planHaut: siege([8.05, 3.6], 8.8, 0.94, 3.45, -1.1),
  dansPiscine: siege([11.35, 1.75], 10.92, 0.34, 1.3, 0.7),
  bordPiscine: { ou: [11.6, 2.2], angle: -2.2 },
} satisfies Record<string, Lieu>

export type LieuId = keyof typeof LIEUX
