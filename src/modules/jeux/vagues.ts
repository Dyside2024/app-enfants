/*
 * La fusée : ce qui rend le jeu facile ou difficile. Ici, seulement des réglages et des calculs ;
 * les mouvements et le dessin sont dans Fusee.tsx.
 * Pas de niveaux : la première vague est facile pour tout le monde. Une vague sur cinq est un boss.
 * D'une vague à l'autre, tout devient un peu plus dur : monstres plus
 * nombreux, plus rapides, parfois protégés par un bouclier, boules et rochers plus fréquents.
 */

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

/** Les réglages de la première vague (facile), et ceux vers lesquels on glisse peu à peu. */
const DEBUT: Reglage = {
  colonnes: 4, rangees: 2, vitesse: 9, temps: [22, 1.5],
  tirs: 7, vitesseTir: 15, premiersTirs: 6,
  rochers: 11, vitesseRocher: 15, tailleRocher: 8.5, vise: 0.15,
  boucliers: 13, boss: { vie: 13, tirs: 3, boules: 1 },
}
const FIN: Reglage = {
  colonnes: 5, rangees: 3, vitesse: 18, temps: [11, 0.8],
  tirs: 1.6, vitesseTir: 30, premiersTirs: 6,
  rochers: 2.8, vitesseRocher: 30, tailleRocher: 13, vise: 0.55,
  boucliers: 13, boss: { vie: 45, tirs: 1.6, boules: 3 },
}
/** À partir de cette vague, on est arrivé aux réglages FIN. */
const VAGUE_FIN = 40

/** Les réglages de base pour cette vague, entre DEBUT et FIN. */
export function reglageDeBase(vague: number): Reglage {
  const t = Math.min(1, (vague - 1) / (VAGUE_FIN - 1))
  const entre = (a: number, b: number) => a + (b - a) * t
  const [d, f] = [DEBUT, FIN]
  return {
    colonnes: Math.round(entre(d.colonnes, f.colonnes)),
    rangees: Math.round(entre(d.rangees, f.rangees)),
    vitesse: entre(d.vitesse, f.vitesse),
    temps: [entre(d.temps[0], f.temps[0]), entre(d.temps[1], f.temps[1])],
    tirs: entre(d.tirs, f.tirs),
    vitesseTir: entre(d.vitesseTir, f.vitesseTir),
    premiersTirs: d.premiersTirs,
    rochers: entre(d.rochers, f.rochers),
    vitesseRocher: entre(d.vitesseRocher, f.vitesseRocher),
    tailleRocher: entre(d.tailleRocher, f.tailleRocher),
    vise: entre(d.vise, f.vise),
    boucliers: d.boucliers,
    boss: {
      vie: entre(d.boss.vie, f.boss.vie),
      tirs: entre(d.boss.tirs, f.boss.tirs),
      boules: Math.round(entre(d.boss.boules, f.boss.boules)),
    },
  }
}

const VAGUES_PAR_BOSS = 5
const MONSTRES = ['👾', '👽', '👻', '🤖', '🐙']
export const BOSS = ['🐲', '👹', '🦖', '🦑']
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
    vitesse: Math.min(38, r.vitesse * (1 + k * 0.055)),
    /** Part du temps laissé avant l'arrivée en bas. */
    delai: Math.max(0.7, 1 - k * 0.012),
    tirs: Math.max(1, r.tirs / (1 + k * 0.045)),
    vitesseTir: r.vitesseTir * Math.min(1.45, 1 + k * 0.018),
    // Pendant un boss, les rochers sont deux fois plus rares.
    rochers: Math.max(1.8, r.rochers / (1 + k * 0.04)) * (estBoss(vague) ? 2 : 1),
    vitesseRocher: r.vitesseRocher * Math.min(1.45, 1 + k * 0.018),
  }
}

/** Un groupe de monstres (3 rangées au plus sur un écran couché), placé juste au-dessus de l'écran. */
export function creerVague(r: Reglage, vague: number, haut: number): Monstre[] {
  const colonnes = Math.min(6, r.colonnes + Math.floor((vague - 1) / 5))
  const rangees = Math.min(haut < 100 ? 3 : 4, r.rangees + Math.floor(vague / 6))
  const x0 = 50 - ((colonnes - 1) * ECART_X) / 2
  // De plus en plus de boucliers, jusqu'à un monstre sur deux.
  const boucliers = vague < r.boucliers ? 0 : Math.min(0.5, 0.15 + (vague - r.boucliers) * 0.03)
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
  const vie = Math.round(r.boss.vie * (1 + (numero - 1) * 0.2))
  return { x: 50, y: -20, e: BOSS[(numero - 1) % BOSS.length], vie, vieMax: vie, phase: 0, attaque: 1.2, eclair: 0 }
}

/** L'attaque du boss : combien de boules, et combien de secondes avant la suivante. */
export function attaqueBoss(r: Reglage, vague: number, boss: Boss): { boules: number; attente: number } {
  const numero = vague / VAGUES_PAR_BOSS
  const enColere = boss.vie < boss.vieMax / 2 // à la moitié de sa vie, il attaque plus vite
  return {
    boules: Math.min(5, r.boss.boules + Math.floor(numero / 3)),
    attente: Math.max(0.9, r.boss.tirs / (1 + (numero - 1) * 0.12)) * (enColere ? 0.75 : 1),
  }
}
