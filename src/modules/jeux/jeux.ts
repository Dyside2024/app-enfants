import type { Profil } from '../../stockage/db'

export type JeuId = 'paires' | 'ballons' | 'puzzle' | 'sauts' | 'course' | 'blocs' | 'fusee' | 'fruits'

export interface Jeu {
  /** Identifiant stable (records). */
  id: JeuId
  nom: string
  icone: string
  couleur: string
  /** Ce que la voix dit quand on touche la tuile. */
  dit: string
  /** Le record : nombre de coups ou temps (plus petit = mieux), ou nombre de bonnes réponses. */
  plusPetitEstMieux: boolean
  /** Pas de choix de difficulté : la partie commence facilement et devient de plus en plus dure. */
  sansNiveau?: boolean
  /** Affichage d'un record (ex. « 12 coups »). */
  unite: (score: number) => string
}

export const JEUX: Jeu[] = [
  {
    id: 'paires',
    nom: "Paires d'animaux",
    icone: '🐾',
    couleur: '#2fb380',
    dit: "Paires d'animaux",
    plusPetitEstMieux: true,
    unite: (n) => `${n} coups`,
  },
  {
    id: 'ballons',
    nom: 'Ballons à compter',
    icone: '🎈',
    couleur: '#e8506a',
    dit: 'Ballons à compter',
    plusPetitEstMieux: false,
    unite: (n) => `${n} / 10`,
  },
  {
    id: 'puzzle',
    nom: 'Puzzle des histoires',
    icone: '🧩',
    couleur: '#8e6cef',
    dit: 'Puzzle des histoires',
    plusPetitEstMieux: true,
    unite: (n) => formaterTemps(n),
  },
  {
    id: 'sauts',
    nom: 'Le grand saut',
    icone: '🦘',
    couleur: '#f0803c',
    dit: 'Le grand saut',
    sansNiveau: true,
    plusPetitEstMieux: false,
    unite: (n) => `${n} m`,
  },
  {
    id: 'course',
    nom: 'Course de voitures',
    icone: '🏎️',
    couleur: '#3a8ee6',
    dit: 'Course de voitures',
    sansNiveau: true,
    plusPetitEstMieux: false,
    unite: (n) => `${n} m`,
  },
  {
    id: 'blocs',
    nom: 'Les blocs',
    icone: '🧱',
    couleur: '#d9632f',
    dit: 'Les blocs',
    plusPetitEstMieux: false,
    unite: (n) => `${n} ligne${n > 1 ? 's' : ''}`,
  },
  {
    id: 'fusee',
    nom: 'La fusée',
    icone: '🚀',
    couleur: '#6a5be0',
    dit: 'La fusée',
    sansNiveau: true,
    plusPetitEstMieux: false,
    unite: (n) => `${n} 👾`,
  },
  {
    id: 'fruits',
    nom: 'Salade de fruits',
    icone: '🍉',
    couleur: '#5fa82e',
    dit: 'Salade de fruits',
    sansNiveau: true,
    plusPetitEstMieux: false,
    unite: (n) => `${n} 🍉`,
  },
]

/** 3 niveaux par jeu (sauf les jeux « sansNiveau »). On propose d'abord le 1 en maternelle et le 2 au CP. */
export const NIVEAUX = [1, 2, 3] as const
export type Niveau = (typeof NIVEAUX)[number]

export function niveauConseille(profil: Profil): Niveau {
  return profil.niveau === 'maternelle' ? 1 : 2
}

export function formaterTemps(secondes: number): string {
  const m = Math.floor(secondes / 60)
  const s = secondes % 60
  return m > 0 ? `${m} min ${s.toString().padStart(2, '0')}` : `${s} s`
}

/** Mélange une liste (sans la modifier). */
export function melanger<T>(liste: T[]): T[] {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}
