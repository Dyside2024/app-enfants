import type { BufferGeometry } from 'three'
import type { Corps } from './pantin'

/*
 * Fabriquer quelqu'un d'un coup fige l'image, surtout sur iPhone. Quand on sait qu'une personne va bientôt arriver, ses
 * formes se préparent donc à l'avance, quelques pièces par image. Arrivée plus tôt que prévu, elle est finie d'un coup.
 */

/** Un travail fait par petits bouts : chaque `yield` est un endroit où l'on peut s'arrêter jusqu'à l'image suivante. */
export type Etapes<T> = Generator<undefined, T>
export class Travail<T> {
  private etapes: Etapes<T> | null
  private fait: { v: T } | null = null
  constructor(faire: () => Etapes<T>) {
    this.etapes = faire()
  }
  /** Un petit bout de plus ; vrai quand c'est fini. */
  avancer = (): boolean => {
    if (!this.etapes) return true
    const r = this.etapes.next()
    if (!r.done) return false
    this.etapes = null
    this.fait = { v: r.value }
    return true
  }
  get pret() {
    return !!this.fait
  }
  /** Le résultat, tout de suite. */
  get tout(): T {
    while (!this.avancer());
    return this.fait!.v
  }
  /** Le résultat, sans se presser, depuis un autre travail. */
  *suite(): Etapes<T> {
    while (!this.avancer()) yield
    return this.fait!.v
  }
}

/** Un travail assez court pour être fait d'un coup. */
export const dUnCoup = <T>(faire: () => T) =>
  function* (): Etapes<T> {
    yield
    return faire()
  }

const file: (() => boolean)[] = []
/** Millisecondes à chaque image, au plus. */
const TEMPS = 3

/** À faire plus tard, quand ce qui attend déjà sera fini. */
export const plusTard = (faire: () => unknown) =>
  void file.push(() => {
    faire()
    return true
  })
/** À faire plus tard, par petits bouts. */
export const petitAPetit = (t: Travail<unknown>) => void file.push(t.avancer)
/** À appeler à chaque image d'un lieu. */
export function avancerReserve() {
  if (!file.length) return
  const debut = performance.now()
  do {
    const quoi = file[0]
    if (quoi() && file[0] === quoi) file.shift()
  } while (file.length && performance.now() - debut < TEMPS)
}
/** Tout finir maintenant. */
export function finirReserve() {
  while (file.length) {
    const quoi = file.shift()!
    while (!quoi());
  }
}
/** On change de lieu : plus personne n'est attendu. */
export const viderReserve = () => void (file.length = 0)

type Recette = { [K in keyof Corps]: () => Etapes<Corps[K]> }
type Travaux = { [K in keyof Corps]: Travail<Corps[K]> }

/** Les formes de quelqu'un, fabriquées quand on en a besoin, ou d'avance. */
export class Moule {
  private travaux: Travaux
  private prevu = false
  constructor(r: Recette) {
    this.travaux = { corps: new Travail(r.corps), souple: new Travail(r.souple), tete: new Travail(r.tete), yeux: new Travail(r.yeux), bras: new Travail(r.bras), gauche: new Travail(r.gauche), droite: new Travail(r.droite) }
  }
  get formes(): Corps {
    const t = this.travaux
    return { corps: t.corps.tout, souple: t.souple.tout, tete: t.tete.tout, yeux: t.yeux.tout, bras: t.bras.tout, gauche: t.gauche.tout, droite: t.droite.tout }
  }
  /** `mesurer` : ce que le personnage calcule sur sa tête et son corps. */
  prevoir(mesurer: (g: BufferGeometry) => unknown) {
    if (this.prevu) return
    this.prevu = true
    const t = this.travaux
    file.push(...Object.values(t).map((x) => x.avancer))
    plusTard(() => mesurer(t.tete.tout))
    plusTard(() => mesurer(t.corps.tout))
  }
}

/** Le même travail pour chaque pièce, l'une après l'autre. */
export function* chacune(pieces: BufferGeometry[], faire: (p: BufferGeometry[]) => BufferGeometry[]): Etapes<BufferGeometry[]> {
  const r: BufferGeometry[] = []
  for (const p of pieces) {
    r.push(...faire([p]))
    yield
  }
  return r
}
/** Garde le résultat d'un calcul. */
export function uneFois<T>(faire: () => T): () => T {
  let r: { v: T } | null = null
  return () => (r ??= { v: faire() }).v
}
