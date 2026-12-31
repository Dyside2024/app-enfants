import { createContext, type ReactNode } from 'react'

/** Les exercices que l'on peut croiser dans une quête : seulement ceux du menu des devoirs. */
export type ExerciceDeQuete = 'cp-additions' | 'lis-touche' | 'phrase' | 'gs-syllabes' | 'gs-rimes' | 'gs-premier-son' | 'gs-lettres' | 'gs-compter' | 'gs-ajouter' | 'gs-suites'

/**
 * L'exercice fait partie d'une quête (Epreuve.tsx) : il faut `nombre` questions réussies du premier coup.
 * Une question ratée revient plus tard, on ne perd jamais.
 */
export const EnQuete = createContext<{ nombre: number; image: ReactNode; reussir: () => void } | null>(null)
