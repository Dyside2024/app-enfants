import { fabriquerProche, NOMS, VOIX, type ProcheId } from '../personnages/proches'
import { echangesAvec } from '../personnages/echanges'
import { Passant, type Poste } from './gens'
import type { MondeLibre } from './monde'

/* La famille que l'on croise dehors : pas toujours les mêmes, pour garder la surprise. */

/** Ceux qui se promènent ensemble. */
const GROUPES: ProcheId[][] = [['corinne', 'sabine'], ['papiGuitare', 'fany'], ['cathy', 'guy'], ['tristan']]
/** Ceux que l'on a vus la dernière fois : les absents passent d'abord. */
let derniers: ProcheId[][] = []

export interface Arrets {
  deux: Poste[][]
  /** Réservé à Papi Guitare et Fanny. */
  musique: Poste[][]
  seul: Poste[][]
}

/** Invite deux ou trois groupes de la famille. `ete` : en tenue de plage. `plus` : jamais plus de groupes que cela, là où il y a déjà du monde. */
export function inviter(m: MondeLibre, arrets: Arrets, ete = false, plus = 3) {
  const melange = [...GROUPES].sort(() => Math.random() - 0.5)
  const ordre = [...melange.filter((g) => !derniers.includes(g)), ...melange.filter((g) => derniers.includes(g))]
  derniers = ordre.slice(0, Math.min(plus, Math.random() < 0.5 ? 2 : 3))
  for (const g of derniers) {
    const gens = g.map((id) => new Passant({ id, nom: NOMS[id], corps: fabriquerProche(id, ete), terrain: m.terrain, echanges: () => echangesAvec(id), hauteur: VOIX[id] }, m.scene))
    m.reunir(gens, g.length === 1 ? arrets.seul : g.includes('fany') ? [...arrets.musique, ...arrets.musique, ...arrets.deux] : arrets.deux)
  }
}
