import type { Moyen } from '../personnage/verrous'
import type { Profil } from '../stockage/db'

/*
 * Les animaux de chaque enfant, et le carnet de douze empreintes qui permet d'en adopter un à l'animalerie de la rue.
 * Aucune limite de temps (demande des parents) : chaque quête, devoir ou histoire finie pose une empreinte.
 * Après chaque adoption, le carnet recommence à zéro, jusqu'à ce qu'il ait les dix. Un animal adopté est à lui pour toujours ;
 * seul son collier change, et les plus beaux se gagnent, surtout avec des devoirs et des histoires. Un seul est avec lui à la fois, celui qu'il choisit.
 * L'app a la seule copie qui compte (`brancher`) : les écrans et la 3D lisent `etatDe` et changent tout avec `changer`.
 */

export interface Animal {
  id: string
  /** La couleur choisie : son rang dans `ANIMAUX[id].teintes`. */
  teinte: number
  collier: string
  nom: string
  /** Quand il a été adopté. */
  ne: number
  /** Quand son collier a changé pour la dernière fois. */
  maj?: number
}
/** Le seul animal des premières versions : il savait lui-même s'il suivait l'enfant. */
export type AncienAnimal = Animal & { suit?: boolean }
/** L'animal choisi, et depuis quand : entre deux appareils, le dernier choix l'emporte. `reste` : il ne suit pas l'enfant, il l'attend à la maison. */
export interface Suiveur {
  id: string
  le: number
  reste?: boolean
}
/** Les champs du profil qui parlent des animaux. Des jetons uniques : deux appareils réunis ne perdent aucun effort. */
export type EtatAnimal = Pick<Profil, 'animal' | 'animaux' | 'suiveur' | 'empreintes' | 'quetesAnimal'>

/** Ce que demande le carnet. */
export const CARNET: Record<Moyen, number> = { quete: 5, devoirs: 4, histoire: 3 }
export const TOTAL = 12
/** Combien d'animaux il peut avoir : un de chaque sorte (animaux.ts). */
export const COMBIEN = 10
/** Les colliers offerts, puis ceux qui se gagnent : avec quoi, et après combien. */
export const LIBRES = ['rouge', 'bleu', 'vert', 'jaune', 'rose', 'violet']
export const A_GAGNER: [collier: string, moyen: Moyen, nombre: number][] = [
  ['grelot', 'devoirs', 2], ['foulard', 'histoire', 2], ['coeur', 'quete', 4], ['perles', 'devoirs', 5],
  ['fleurs', 'histoire', 5], ['noeud', 'quete', 10], ['etoiles', 'histoire', 9], ['royal', 'devoirs', 12],
]
/** Jusqu'au 02/01/2027, tous se gagnaient avec des quêtes (jetons « quete-… ») : un collier déjà gagné ainsi reste à l'enfant. */
const AVANT: Record<string, number> = { grelot: 2, foulard: 4, coeur: 7, perles: 10, fleurs: 14, noeud: 18, etoiles: 23, royal: 28 }
const anciennes = (e: EtatAnimal) => (e.quetesAnimal ?? []).filter((x) => x.startsWith('quete-')).length
/** Ses efforts de cette sorte depuis qu'il a un animal (jetons « collier-devoirs-… »). */
const efforts = (e: EtatAnimal, m: Moyen) => (e.quetesAnimal ?? []).filter((x) => x.startsWith(`collier-${m}-`)).length + (m === 'quete' ? anciennes(e) : 0)
const maxDe = (m: Moyen) => Math.max(...A_GAGNER.filter((c) => c[1] === m).map((c) => c[2]))

const etats = new Map<string, EtatAnimal>()
let enregistrer: (id: string) => void = () => {}
const lecteurs = new Set<(id: string) => void>()

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])]
/** Ses animaux, dans l'ordre où il les a adoptés. `animal` : celui des premières versions. */
const liste = (e: EtatAnimal): Animal[] => {
  if (!e.animal || e.animaux?.some((a) => a.id === e.animal!.id)) return e.animaux ?? []
  const { id, teinte, collier, nom, ne } = e.animal
  return [{ id, teinte, collier, nom, ne }, ...(e.animaux ?? [])]
}
const suiveurDe = (e: EtatAnimal): Suiveur | undefined => e.suiveur ?? (e.animal && { id: e.animal.id, le: e.animal.ne, ...(e.animal.suit === false && { reste: true }) })
/** Le numéro du carnet est dans ses jetons (« quete-2:… ») : un carnet déjà échangé contre un animal ne revient jamais d'un autre appareil. */
const duCarnet = (jetons: string[] | undefined, n: number) => jetons?.filter((x) => Number(/-(\d+):/.exec(x)?.[1] ?? 0) === n)

/** Réunit deux versions : aucun effort ni aucun animal ne se perd, et le dernier choix l'emporte. Lit aussi l'animal des premières versions. */
export function reunir(a: EtatAnimal, b: EtatAnimal): EtatAnimal {
  const tous = new Map<string, Animal>()
  for (const x of [...liste(a), ...liste(b)]) {
    const y = tous.get(x.id)
    if (!y) tous.set(x.id, x)
    else {
      // Le même, adopté ou changé des deux côtés : le premier adopté garde son nom et sa couleur, le dernier collier choisi reste.
      const [premier, dernier] = [x.ne < y.ne ? x : y, (x.maj ?? 0) >= (y.maj ?? 0) ? x : y]
      tous.set(x.id, { ...premier, collier: dernier.collier, ...(dernier.maj && { maj: dernier.maj }) })
    }
  }
  const animaux = [...tous.values()].sort((x, y) => x.ne - y.ne || (x.id < y.id ? -1 : 1))
  const [sa, sb] = [suiveurDe(a), suiveurDe(b)]
  const suiveur = sa && sb ? (sa.le > sb.le ? sa : sb) : (sb ?? sa)
  const quetesAnimal = union(b.quetesAnimal, a.quetesAnimal)
  return {
    ...(animaux.length && { animaux }), ...(suiveur && { suiveur }),
    ...((a.empreintes ?? b.empreintes ?? (animaux.length || undefined)) && { empreintes: duCarnet(union(b.empreintes, a.empreintes), animaux.length) }),
    ...(quetesAnimal.length && { quetesAnimal }),
  }
}

export const etatDe = (id: string): EtatAnimal => etats.get(id) ?? {}
/** Tous ses animaux, du premier adopté au dernier. */
export const animauxDe = (id: string): Animal[] => etats.get(id)?.animaux ?? []
/** L'animal choisi : le seul que l'on voit à la maison. */
export const choisiDe = (id: string): Animal | undefined => animauxDe(id).find((a) => a.id === etats.get(id)?.suiveur?.id) ?? animauxDe(id)[0]
/** Le même, s'il suit l'enfant. */
export const compagnonDe = (id: string) => (etats.get(id)?.suiveur?.reste ? undefined : choisiDe(id))
/** Le profil avec son animal tel qu'il est maintenant, même si l'écran qui le rend en avait une vieille copie. */
export const aJour = (p: Profil): Profil => ({ ...p, ...etats.get(p.id) })

/** L'app a relu ses profils. */
export function lireProfils(profils: Profil[]): Profil[] {
  for (const { id, animal, animaux, suiveur, empreintes, quetesAnimal } of profils) etats.set(id, reunir(etatDe(id), { animal, animaux, suiveur, empreintes, quetesAnimal }))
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
const jeton = (m: string, carnet = 0) => `${m}-${carnet ? carnet + ':' : ''}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
/** Il a tous les animaux : plus besoin de carnet. */
export const complet = (e: EtatAnimal) => (e.animaux?.length ?? 0) >= COMBIEN
export const aCarnet = (e: EtatAnimal) => !!e.empreintes && !complet(e)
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
/** Un de plus : il suit l'enfant, et un carnet neuf commence. */
export function adopter(id: string, a: Omit<Animal, 'ne' | 'maj'>) {
  const animaux = animauxDe(id)
  if (animaux.some((x) => x.id === a.id) || complet(etatDe(id))) return
  const ne = Date.now()
  changer(id, { animaux: [...animaux, { ...a, ne }], suiveur: { id: a.id, le: ne }, empreintes: [] })
}
export function changerCollier(id: string, animal: string, collier: string) {
  changer(id, { animaux: animauxDe(id).map((a) => (a.id === animal ? { ...a, collier, maj: Date.now() } : a)) })
}
/** Il prend celui-ci, à la place de l'autre. */
export function prendre(id: string, animal: string) {
  changer(id, { suiveur: { id: animal, le: Date.now() } })
}
/** L'animal choisi attend l'enfant à la maison. */
export function laisser(id: string) {
  const a = choisiDe(id)
  if (a) changer(id, { suiveur: { id: a.id, le: Date.now(), reste: true } })
}
/** Avec quoi se gagne ce collier, et combien il en manque (0 = il est à lui). */
export function resteAvant(e: EtatAnimal, collier: string): { moyen: Moyen; reste: number } {
  const [, moyen, n] = A_GAGNER.find(([c]) => c === collier) ?? [collier, 'quete' as const, 0]
  return { moyen, reste: anciennes(e) >= (AVANT[collier] ?? 0) ? 0 : Math.max(0, n - efforts(e, moyen)) }
}

/** L'espace des parents : tout ouvrir. */
export function toutDonner(id: string) {
  const e = etatDe(id)
  changer(id, {
    ...(complet(e) ? {} : { empreintes: (Object.keys(CARNET) as Moyen[]).flatMap((m) => Array.from({ length: CARNET[m] }, () => jeton(m, e.animaux?.length))) }),
    quetesAnimal: (Object.keys(CARNET) as Moyen[]).flatMap((m) => Array.from({ length: maxDe(m) }, () => jeton('collier-' + m))),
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
  const plus: Partial<EtatAnimal> = {}
  const annonces: Annonce[] = []
  if (aCarnet(e) && comptes(e)[moyen] < CARNET[moyen]) {
    const cle = jeton(moyen, e.animaux?.length)
    plus.empreintes = [...e.empreintes!, cle]
    annonces.push({ profilId: id, cle, sorte: 'empreinte', moyen })
  }
  // Dès qu'il a un animal, ses efforts gagnent aussi des colliers.
  const n = efforts(e, moyen)
  if (e.animaux?.length && n < maxDe(moyen)) {
    const cle = jeton('collier-' + moyen)
    plus.quetesAnimal = [...(e.quetesAnimal ?? []), cle]
    const gagne = A_GAGNER.find(([c, m, q]) => m === moyen && q === n + 1 && resteAvant(e, c).reste)
    if (gagne) annonces.push({ profilId: id, cle: 'collier ' + cle, sorte: 'collier', collier: gagne[0] })
  }
  if (!Object.keys(plus).length) return
  changer(id, plus)
  annonces.forEach((a) => annoncer(a))
}
