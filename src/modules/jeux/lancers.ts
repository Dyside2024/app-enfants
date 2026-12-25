import { FRUITS, type SorteFruit } from './scene3d/fruits'

/*
 * « Salade de fruits » : ce qui rend le jeu facile ou difficile. Ici, seulement des réglages et des tirages ;
 * les mouvements sont dans Salade.tsx.
 * Pas de niveaux : on commence avec un ou deux fruits lents, sans rien à perdre. Puis il y en a de plus en plus,
 * de plus en plus vite, et des bombes. Un lancer sur cinq est un fruit géant à trancher plein de fois.
 */

/** À partir de ce lancer, on est arrivé au plus difficile. */
const LANCER_FIN = 24
/** Avant ce lancer, un fruit qui tombe ne coûte rien. */
export const PREMIER_COEUR_PERDU = 4
const PREMIERE_BOMBE = 4

export interface Lance {
  /** Un fruit, ou une bombe. */
  sorte: SorteFruit | 'bombe'
  /** Secondes à attendre depuis le début du lancer. */
  dans: number
  /** Départ et arrivée, de -1 (bord gauche) à 1 (bord droit). */
  de: number
  vers: number
  /** Hauteur atteinte, en part de l'écran. */
  haut: number
  /** Secondes passées en l'air. */
  duree: number
}

const entre = (a: number, b: number, k: number) => a + (b - a) * k
const alea = (a: number, b: number) => a + Math.random() * (b - a)
const progres = (n: number) => Math.min(1, (n - 1) / (LANCER_FIN - 1))

export const estGeant = (n: number) => n % 5 === 0
/** Coups à donner au fruit géant. */
export const coupsGeant = (n: number) => Math.min(16, 6 + Math.floor(n / 5) * 2)

/** Un fruit au hasard ; les nouveaux fruits arrivent peu à peu. */
export function fruitAuHasard(n: number, sauf?: SorteFruit): SorteFruit {
  const choix = FRUITS.slice(0, Math.min(FRUITS.length, 4 + n)).filter((f) => f !== sauf)
  return choix[Math.floor(Math.random() * choix.length)]
}

function lance(sorte: Lance['sorte'], n: number, dans: number, de: number, vers: number): Lance {
  return { sorte, dans, de, vers, haut: alea(0.62, 0.86), duree: entre(3, 2.05, progres(n)) * alea(0.94, 1.06) }
}

/** Le lancer numéro `n`. `coeurPerdu` : il manque un cœur, un fruit-cœur peut venir. */
export function creerLancer(n: number, coeurPerdu: boolean): Lance[] {
  const t = progres(n)
  const nombre = n === 2 ? 2 : Math.round(entre(2, 8, t) + Math.random())
  const bombes = n < PREMIERE_BOMBE ? 0 : Math.random() < entre(0.5, 0.95, t) ? 1 + Math.floor(Math.random() * entre(1, 3, t)) : 0
  const sortes: Lance['sorte'][] = []
  for (let i = 0; i < nombre; i++) sortes.push(fruitAuHasard(n, sortes[i - 1] as SorteFruit))
  for (let i = 0; i < bombes; i++) sortes.splice(Math.floor(Math.random() * (sortes.length + 1)), 0, 'bombe')

  // Trois façons de lancer : tous ensemble, l'un après l'autre, ou des deux côtés.
  const facon = n < 3 ? 1 : Math.floor(Math.random() * 3)
  const ecart = [0.09, entre(0.5, 0.26, t), entre(0.42, 0.22, t)][facon]
  const cote = Math.random() < 0.5 ? 1 : -1
  const liste = sortes.map((s, i) => {
    const place = sortes.length > 1 ? (i / (sortes.length - 1)) * 2 - 1 : 0
    if (facon === 0) return lance(s, n, i * ecart, place * 0.6, place * 0.75 + alea(-0.15, 0.15))
    if (facon === 1) return lance(s, n, i * ecart, cote * place * 0.6 + alea(-0.1, 0.1), alea(-0.6, 0.6))
    const c = i % 2 ? 1 : -1
    return lance(s, n, i * ecart, c * alea(0.6, 0.8), -c * alea(0, 0.5))
  })
  // Un fruit magique de temps en temps : il arrive après les autres, tout seul au milieu.
  const magie: SorteFruit | null = coeurPerdu && n % 3 === 1 ? 'coeur' : n % 5 === 3 ? 'etoile' : n > 6 && n % 5 === 2 ? 'glace' : null
  if (magie) liste.push(lance(magie, 1, nombre * ecart * 0.6, alea(-0.4, 0.4), alea(-0.4, 0.4)))
  return liste
}

/** Un fruit de la pluie de fruits : il arrive des deux côtés, sans bombe. */
export function lancePluie(n: number): Lance {
  const c = Math.random() < 0.5 ? 1 : -1
  return { ...lance(fruitAuHasard(Math.max(6, n)), 10, 0, c * alea(0.2, 0.95), -c * alea(-0.2, 0.6)), haut: alea(0.5, 0.9) }
}
