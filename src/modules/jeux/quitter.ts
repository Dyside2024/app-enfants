import { useRef } from 'react'
import type { Profil } from '../../stockage/db'
import { enregistrerPartie } from '../../stockage/jeux'
import type { Jeu } from './jeux'

/** La flèche pendant une partie : le score déjà fait compte aussi, un record n'est jamais perdu. */
export function useQuitter(profil: Profil, jeu: Jeu, niveau: number | null, score: number, fini: boolean, onRetour: () => void) {
  const parti = useRef(false)
  return () => {
    if (parti.current) return
    parti.current = true
    // Une partie finie est déjà gardée par l'écran de fin.
    if (fini || score <= 0) return onRetour()
    // On attend l'écriture (quelques millisecondes) : le menu relit les records en s'ouvrant. On sort même si elle échoue.
    void enregistrerPartie(profil.id, jeu.id, niveau, score, jeu.plusPetitEstMieux).catch(() => {}).then(onRetour)
  }
}
