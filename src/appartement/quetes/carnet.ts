import { compterEffort } from '../../animaux/etat'
import { nomLocal } from '../../stockage/essai'
import { QUETES, sorteDe, type Quete } from './catalogue'

/*
 * Ce que chaque enfant a déjà fait, gardé sur l'appareil : les quêtes changent d'un jour à l'autre,
 * et les cadeaux ne tombent pas tous le même jour.
 */

interface Carnet {
  jour: string
  /** Quêtes réussies ce jour-là. */
  nombre: number
  /** Les dernières quêtes, de la plus ancienne à la plus récente. */
  faites: string[]
}
const GARDEES = 150
/** Les premières quêtes du jour donnent toutes un cadeau, ensuite une sur trois : les devoirs et la lecture en donnent plus. */
const GENEREUSES = 2
/** Le repos entre deux quêtes, en secondes. */
const REPOS = [8, 15, 20, 30, 40, 50, 60, 75, 90]

const cle = (profil: string) => nomLocal('quetes-' + profil)
const aujourdhui = () => new Date().toDateString()

export function lireCarnet(profil: string): Carnet {
  let c: Partial<Carnet> = {}
  try {
    c = JSON.parse(localStorage.getItem(cle(profil)) ?? '{}')
  } catch { /* rien de gardé */ }
  const jour = aujourdhui()
  return { jour, nombre: c.jour === jour ? (c.nombre ?? 0) : 0, faites: Array.isArray(c.faites) ? c.faites : [] }
}

/** Une quête de plus. Rend `true` si elle donne un cadeau. */
export function noter(profil: string, q: Quete, lie: boolean): boolean {
  const c = lireCarnet(profil)
  c.nombre++
  c.faites = [...c.faites, q.id].slice(-GARDEES)
  try {
    localStorage.setItem(cle(profil), JSON.stringify(c))
  } catch { /* stockage indisponible : pas grave */ }
  compterEffort(profil, 'quete')
  return lie || c.nombre <= GENEREUSES || (c.nombre - GENEREUSES) % 3 === 0
}

export const reposDe = (profil: string) => REPOS[Math.min(REPOS.length - 1, lireCarnet(profil).nombre)]

/** La prochaine : une qu'on a le moins faite, d'une autre sorte et avec quelqu'un d'autre que la dernière fois. */
export function choisir(profil: string, possibles: Quete[], attendue: (q: Quete) => boolean): Quete | undefined {
  const { faites } = lireCarnet(profil)
  const [derniere, avant] = [-1, -2].map((n) => QUETES.find((q) => q.id === faites.at(n)))
  const note = (q: Quete) =>
    faites.filter((id) => id === q.id).length * 10 +
    (derniere && sorteDe(q) === sorteDe(derniere) ? 12 : 0) +
    (avant && sorteDe(q) === sorteDe(avant) ? 3 : 0) +
    (derniere?.qui && q.qui === derniere.qui ? 3 : 0) +
    (derniere?.id === q.id ? 100 : 0) -
    (attendue(q) ? 4 : 0) +
    Math.random() * 4
  return possibles.map((q) => ({ q, n: note(q) })).sort((a, b) => a.n - b.n)[0]?.q
}
