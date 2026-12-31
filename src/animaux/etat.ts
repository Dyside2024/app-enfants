import type { Moyen } from '../personnage/verrous'
import type { Profil } from '../stockage/db'

/*
 * L'animal de chaque enfant, et le carnet de douze empreintes qui permet de l'adopter à l'animalerie de la rue.
 * Aucune limite de temps (demande des parents) : chaque quête, devoir ou histoire finie pose une empreinte.
 * Une fois adopté, l'animal est à lui pour toujours ; seul son collier change, et les plus beaux se gagnent avec des quêtes.
 * L'app a la seule copie qui compte (`brancher`) : les écrans et la 3D lisent `etatDe` et changent tout avec `changer`.
 */

export interface Animal {
  id: string
  /** La couleur choisie : son rang dans `ANIMAUX[id].teintes`. */
  teinte: number
  collier: string
  nom: string
  /** Il vient partout avec l'enfant ; sinon il reste à la maison. */
  suit: boolean
  /** Quand il a été adopté. */
  ne: number
}
/** Les champs du profil qui parlent de l'animal. Des jetons uniques : deux appareils réunis ne perdent aucun effort. */
export type EtatAnimal = Pick<Profil, 'animal' | 'empreintes' | 'quetesAnimal'>

/** Ce que demande le carnet. */
export const CARNET: Record<Moyen, number> = { quete: 5, devoirs: 4, histoire: 3 }
export const TOTAL = 12
/** Les colliers offerts, puis ceux qui se gagnent, et après combien de quêtes. */
export const LIBRES = ['rouge', 'bleu', 'vert', 'jaune', 'rose', 'violet']
export const A_GAGNER: [collier: string, quetes: number][] = [['grelot', 2], ['foulard', 4], ['coeur', 7], ['perles', 10], ['fleurs', 14], ['noeud', 18], ['etoiles', 23], ['royal', 28]]
const MAX = A_GAGNER.at(-1)![1]

const etats = new Map<string, EtatAnimal>()
let enregistrer: (id: string) => void = () => {}
const lecteurs = new Set<(id: string) => void>()

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])]
/** Réunit deux versions : `b` l'emporte (son collier, son nom), mais aucun effort ni aucun animal ne se perd. */
export function reunir(a: EtatAnimal, b: EtatAnimal): EtatAnimal {
  const animal = a.animal && b.animal && a.animal.ne !== b.animal.ne ? (a.animal.ne < b.animal.ne ? a.animal : b.animal) : (b.animal ?? a.animal)
  const [empreintes, quetesAnimal] = [union(b.empreintes, a.empreintes), union(b.quetesAnimal, a.quetesAnimal)]
  return { ...(animal && { animal }), ...((a.empreintes ?? b.empreintes) && { empreintes }), ...(quetesAnimal.length && { quetesAnimal }) }
}

export const etatDe = (id: string): EtatAnimal => etats.get(id) ?? {}
export const animalDe = (id: string) => etats.get(id)?.animal
/** Le profil avec son animal tel qu'il est maintenant, même si l'écran qui le rend en avait une vieille copie. */
export const aJour = (p: Profil): Profil => ({ ...p, ...etats.get(p.id) })

/** L'app a relu ses profils. */
export function lireProfils(profils: Profil[]): Profil[] {
  for (const { id, animal, empreintes, quetesAnimal } of profils) etats.set(id, reunir(etatDe(id), { animal, empreintes, quetesAnimal }))
  lecteurs.forEach((f) => profils.forEach((p) => f(p.id)))
  return profils.map(aJour)
}
export function brancher(f: (id: string) => void) {
  enregistrer = f
}
/** Prévenu à chaque changement. */
export function suivreAnimaux(f: (id: string) => void) {
  lecteurs.add(f)
  return () => void lecteurs.delete(f)
}
function changer(id: string, quoi: Partial<EtatAnimal>) {
  etats.set(id, { ...etatDe(id), ...quoi })
  enregistrer(id)
  lecteurs.forEach((f) => f(id))
}

// ---------- Le carnet ----------
const jeton = (m: string) => `${m}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
export const aCarnet = (e: EtatAnimal) => !!e.empreintes && !e.animal
/** Combien d'empreintes de chaque sorte, jamais plus que demandé. */
export function comptes(e: EtatAnimal): Record<Moyen, number> {
  const n = (m: Moyen) => Math.min(CARNET[m], (e.empreintes ?? []).filter((x) => x.startsWith(m)).length)
  return { quete: n('quete'), devoirs: n('devoirs'), histoire: n('histoire') }
}
export const nombre = (e: EtatAnimal) => Object.values(comptes(e)).reduce((a, b) => a + b, 0)
export const plein = (e: EtatAnimal) => nombre(e) >= TOTAL
/** La vendeuse lui donne son carnet. */
export function donnerCarnet(id: string) {
  if (!etatDe(id).empreintes) changer(id, { empreintes: [] })
}

// ---------- L'animal ----------
export function adopter(id: string, a: Omit<Animal, 'suit' | 'ne'>) {
  if (!etatDe(id).animal) changer(id, { animal: { ...a, suit: true, ne: Date.now() } })
}
export function changerAnimal(id: string, quoi: Partial<Pick<Animal, 'collier' | 'suit'>>) {
  const { animal } = etatDe(id)
  if (animal) changer(id, { animal: { ...animal, ...quoi } })
}
export const colliersOuverts = (e: EtatAnimal) => [...LIBRES, ...A_GAGNER.filter(([, n]) => (e.quetesAnimal?.length ?? 0) >= n).map(([c]) => c)]
/** Combien de quêtes avant ce collier (0 = il est à lui). */
export const resteAvant = (e: EtatAnimal, collier: string) => Math.max(0, (A_GAGNER.find(([c]) => c === collier)?.[1] ?? 0) - (e.quetesAnimal?.length ?? 0))

/** L'espace des parents : tout ouvrir. */
export function toutDonner(id: string) {
  const e = etatDe(id)
  changer(id, {
    ...(e.animal ? {} : { empreintes: (Object.keys(CARNET) as Moyen[]).flatMap((m) => Array.from({ length: CARNET[m] }, () => jeton(m))) }),
    quetesAnimal: Array.from({ length: MAX }, () => jeton('quete')),
  })
}

// ---------- Les efforts ----------
/** Ce qu'une petite carte vient annoncer : une empreinte de plus, ou un collier gagné. */
export type Annonce = { profilId: string; cle: string } & ({ sorte: 'empreinte'; moyen: Moyen } | { sorte: 'collier'; collier: string })
let annoncer: (a: Annonce) => void = () => {}
export function suivreAnnonces(f: (a: Annonce) => void) {
  annoncer = f
}
/** Une quête réussie, un devoir fini, une histoire lue jusqu'au bout. */
export function compterEffort(id: string, moyen: Moyen) {
  const e = etatDe(id)
  const cle = jeton(moyen)
  if (e.animal) {
    const n = e.quetesAnimal?.length ?? 0
    if (moyen !== 'quete' || n >= MAX) return
    changer(id, { quetesAnimal: [...(e.quetesAnimal ?? []), cle] })
    const gagne = A_GAGNER.find(([, q]) => q === n + 1)
    if (gagne) annoncer({ profilId: id, cle, sorte: 'collier', collier: gagne[0] })
  } else if (e.empreintes && comptes(e)[moyen] < CARNET[moyen]) {
    changer(id, { empreintes: [...e.empreintes, cle] })
    annoncer({ profilId: id, cle, sorte: 'empreinte', moyen })
  }
}
