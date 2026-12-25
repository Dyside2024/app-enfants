/*
 * La fusée : ce qui rend le jeu facile ou difficile. Ici, seulement des réglages et des calculs ;
 * les mouvements et le dessin sont dans Fusee.tsx.
 * Une vague sur cinq est un boss. D'une vague à l'autre, tout devient un peu plus dur : monstres plus
 * nombreux, plus rapides, parfois protégés par un bouclier, boules et rochers plus fréquents.
 */
import type { Niveau } from './jeux'

export interface Reglage {
  colonnes: number
  rangees: number
  /** Vitesse du groupe (unités par seconde). */
  vitesse: number
  /** Temps laissé avant que le groupe n'arrive en bas : une base, plus un peu par coup à donner (secondes). */
  temps: [number, number]
  /** Boules vertes : secondes entre deux, vitesse, et première vague où il y en a. */
  tirs: number
  vitesseTir: number
  premiersTirs: number
  /** Rochers à éviter : secondes entre deux, vitesse, taille, et chance qu'ils visent la fusée. */
  rochers: number
  vitesseRocher: number
  tailleRocher: number
  vise: number
  /** Première vague où des monstres ont un bouclier (deux coups pour les faire partir). */
  boucliers: number
  /** Le boss : coups à donner, secondes entre deux attaques, boules par attaque. */
  boss: { vie: number; tirs: number; boules: number }
}

export const REGLAGES: Record<Niveau, Reglage> = {
  1: {
    colonnes: 4, rangees: 2, vitesse: 9, temps: [20, 1.3],
    tirs: 6, vitesseTir: 17, premiersTirs: 4,
    rochers: 8, vitesseRocher: 17, tailleRocher: 9, vise: 0.2,
    boucliers: 8, boss: { vie: 18, tirs: 2.6, boules: 1 },
  },
  2: {
    colonnes: 5, rangees: 2, vitesse: 13, temps: [15, 1],
    tirs: 3.2, vitesseTir: 26, premiersTirs: 2,
    rochers: 5, vitesseRocher: 25, tailleRocher: 11, vise: 0.4,
    boucliers: 6, boss: { vie: 32, tirs: 2.1, boules: 2 },
  },
  3: {
    colonnes: 5, rangees: 3, vitesse: 18, temps: [11, 0.8],
    tirs: 1.6, vitesseTir: 34, premiersTirs: 1,
    rochers: 2.8, vitesseRocher: 34, tailleRocher: 13, vise: 0.55,
    boucliers: 3, boss: { vie: 50, tirs: 1.6, boules: 3 },
  },
}

const VAGUES_PAR_BOSS = 5
const MONSTRES = ['👾', '👽', '👻', '🤖', '🐙']
const BOSS = ['🐲', '👹', '🦖', '🦑']
const ECART_X = 13
const ECART_Y = 12

export interface Monstre {
  x: number
  y: number
  e: string
  /** Coups qu'il faut encore lui donner (2 = il a son bouclier). */
  vie: number
}

export interface Boss {
  x: number
  y: number
  e: string
  vie: number
  vieMax: number
  /** Avancée de son va-et-vient. */
  phase: number
  /** Temps avant sa prochaine attaque (s). */
  attaque: number
  /** Il devient blanc un instant quand on le touche (s). */
  eclair: number
}

export function estBoss(vague: number): boolean {
  return vague % VAGUES_PAR_BOSS === 0
}

/** Les réglages de cette vague : chaque vague est plus dure que la précédente, jusqu'à une limite jouable. */
export function reglagesVague(r: Reglage, vague: number) {
  const k = vague - 1
  return {
    vitesse: Math.min(45, r.vitesse * (1 + k * 0.12)),
    /** Part du temps laissé avant l'arrivée en bas. */
    delai: Math.max(0.6, 1 - k * 0.035),
    tirs: Math.max(0.7, r.tirs / (1 + k * 0.1)),
    vitesseTir: r.vitesseTir * Math.min(1.7, 1 + k * 0.04),
    // Pendant un boss, les rochers sont deux fois plus rares.
    rochers: Math.max(1.3, r.rochers / (1 + k * 0.09)) * (estBoss(vague) ? 2 : 1),
    vitesseRocher: r.vitesseRocher * Math.min(1.7, 1 + k * 0.04),
  }
}

/** Un groupe de monstres (3 rangées au plus sur un écran couché), placé juste au-dessus de l'écran. */
export function creerVague(r: Reglage, vague: number, haut: number): Monstre[] {
  const colonnes = Math.min(6, r.colonnes + Math.floor((vague - 1) / 2))
  const rangees = Math.min(haut < 100 ? 3 : 4, r.rangees + Math.floor(vague / 3))
  const x0 = 50 - ((colonnes - 1) * ECART_X) / 2
  // De plus en plus de boucliers, jusqu'à un monstre sur deux.
  const boucliers = vague < r.boucliers ? 0 : Math.min(0.5, 0.15 + (vague - r.boucliers) * 0.06)
  return Array.from({ length: colonnes * rangees }, (_, i) => {
    const rangee = Math.floor(i / colonnes)
    return {
      x: x0 + (i % colonnes) * ECART_X,
      y: (rangee - rangees) * ECART_Y,
      e: MONSTRES[(vague + rangee) % MONSTRES.length],
      vie: Math.random() < boucliers ? 2 : 1,
    }
  })
}

/** Le boss de cette vague : plus résistant à chaque fois qu'on en revoit un. */
export function creerBoss(r: Reglage, vague: number): Boss {
  const numero = vague / VAGUES_PAR_BOSS // 1 pour le premier boss
  const vie = Math.round(r.boss.vie * (1 + (numero - 1) * 0.4))
  return { x: 50, y: -20, e: BOSS[(numero - 1) % BOSS.length], vie, vieMax: vie, phase: 0, attaque: 1.2, eclair: 0 }
}

/** L'attaque du boss : combien de boules, et combien de secondes avant la suivante. */
export function attaqueBoss(r: Reglage, vague: number, boss: Boss): { boules: number; attente: number } {
  const numero = vague / VAGUES_PAR_BOSS
  const enColere = boss.vie < boss.vieMax / 2 // à la moitié de sa vie, il attaque plus vite
  return {
    boules: Math.min(5, r.boss.boules + Math.floor(numero / 2)),
    attente: Math.max(0.9, r.boss.tirs / (1 + (numero - 1) * 0.12)) * (enColere ? 0.75 : 1),
  }
}
