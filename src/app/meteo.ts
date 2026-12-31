/*
 * Le temps qu'il fait dehors. Chaque lieu a le sien, il change tous les jours, et il est le même sur tous les appareils :
 * il se calcule d'après la date, sans rien garder. Les fenêtres de l'appartement et la balade à vélo montrent « paris ».
 */
export type Meteo = 'soleil' | 'pluie' | 'neige'
/** L'ordre compte : deux lieux qui se suivent n'ont pas le même temps. */
const LIEUX = ['paris', 'ecole', 'parc', 'poneys', 'rue'] as const
export type Dehors = (typeof LIEUX)[number] | 'plage'

/** Les jours où tout est sous la neige, premier et dernier compris (année, mois, jour). Pour prolonger : changer la fin. */
const NEIGE: [debut: string, fin: string] = ['2026-12-28', '2027-01-03']
/** Cinq jours, cinq lieux : chaque jour il y a de tout, et chaque lieu voit passer tous les temps. */
const HIVER: Meteo[] = ['soleil', 'neige', 'pluie', 'soleil', 'neige']
const DOUX: Meteo[] = ['soleil', 'pluie', 'soleil', 'soleil', 'pluie']

const deux = (n: number) => String(n).padStart(2, '0')

export function meteoDe(lieu: Dehors, le = new Date()): Meteo {
  if (import.meta.env.VITE_ROBOT) {
    const voulu = (window as { meteo?: Meteo }).meteo
    if (voulu) return voulu
  }
  // On s'y baigne pieds nus : il y fait toujours beau.
  if (lieu === 'plage') return 'soleil'
  const jour = `${le.getFullYear()}-${deux(le.getMonth() + 1)}-${deux(le.getDate())}`
  if (jour >= NEIGE[0] && jour <= NEIGE[1]) return 'neige'
  const n = Math.round(Date.UTC(le.getFullYear(), le.getMonth(), le.getDate()) / 86_400_000)
  const suite = le.getMonth() === 11 || le.getMonth() < 2 ? HIVER : DOUX
  return suite[(n * 2 + LIEUX.indexOf(lieu)) % suite.length]
}
