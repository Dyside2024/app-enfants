/**
 * Le contenu des devoirs de lecture (content/devoirs/*.json)
 * et l'outil qui trouve les sons d'un mot, pour savoir
 * si l'enfant peut le lire avec les sons cochés par les parents.
 */
import type { Profil } from '../../stockage/db'
import sonsJson from '../../../content/devoirs/sons.json'
import motsJson from '../../../content/devoirs/mots.json'
import phrasesJson from '../../../content/devoirs/phrases.json'
import histoiresJson from '../../../content/devoirs/petites-histoires.json'

export interface Son {
  id: string
  graphie: string
  periode: number
  consigne?: string
  fabrique?: 'consonne' | 'voyelle'
}

export interface MotImage {
  /** Le mot découpé : « | » entre les syllabes, {…} autour des lettres muettes. */
  syl: string
  image: string
  /** Pour corriger un mot piège : la liste de ses sons. */
  sons?: string[]
}

export interface Question {
  question: string
  choix: { image: string; texte: string }[]
  bonne: number
}

export interface PetiteHistoire {
  id: string
  titre: string
  image: string
  phrases: string[]
  questions: Question[]
}

export const SONS: Son[] = sonsJson.sons as Son[]
export const MOTS: MotImage[] = motsJson.mots
export const PHRASES: string[] = phrasesJson.phrases
export const PETITES_HISTOIRES: PetiteHistoire[] = histoiresJson.histoires
const MOTS_OUTILS = new Set(sonsJson.motsOutils)

/** Sons cochés par défaut (périodes 1 et 2), tant que les parents n'ont rien choisi. */
export const SONS_PAR_DEFAUT = SONS.filter((s) => s.periode <= 2).map((s) => s.id)

export function sonsVusDe(profil: Profil): Set<string> {
  return new Set(profil.sonsVus ?? SONS_PAR_DEFAUT)
}

/** Le mot tel qu'on l'écrit (sans les marques de syllabes). */
export function ecrit(syl: string): string {
  return syl.replace(/[|{}]/g, '')
}

const VOYELLES = 'aeiouyéèêëàâîïôûù'
const DOUCES = 'eiyéèêë'

/** Enlève les accents qui ne changent pas le son (â → a, î → i…). */
function simplifier(c: string): string {
  return ({ à: 'a', â: 'a', î: 'i', ï: 'i', ô: 'o', û: 'u', ù: 'u', ê: 'è', ë: 'è', œ: 'o' } as Record<string, string>)[c] ?? c
}

/** Découpe un morceau de mot (sans espace ni apostrophe) en sons. */
function sonsDuMorceau(morceau: string): { sons: string[]; muettes: boolean } {
  const lettres: string[] = []
  const finSyllabe: boolean[] = []
  let muettes = false
  let dansMuette = false
  for (const c of morceau.toLowerCase()) {
    if (c === '{') dansMuette = true
    else if (c === '}') dansMuette = false
    else if (c === '|') finSyllabe[lettres.length - 1] = true
    else if (/\p{L}/u.test(c)) {
      if (dansMuette) muettes = true
      else {
        lettres.push(simplifier(c))
        finSyllabe.push(false)
      }
    }
  }
  if (lettres.length) finSyllabe[lettres.length - 1] = true

  const s = lettres.join('')
  const n = s.length
  const voyelle = (c: string | undefined) => c !== undefined && VOYELLES.includes(c)
  // Un son nasal (an, on, in…) seulement s'il n'est pas suivi d'une voyelle, d'un n ou d'un m.
  const nasal = (i: number, long: number) => {
    const apres = s[i + long]
    return apres === undefined || (!voyelle(apres) && apres !== 'n' && apres !== 'm' && apres !== 'h')
  }
  const sons: string[] = []
  let i = 0
  while (i < n) {
    const r = s.slice(i)
    const prendre = (id: string, long: number) => {
      sons.push(id)
      i += long
    }
    if (r.startsWith('eau')) { prendre('eau', 3); continue }
    if (r.startsWith('ain') && nasal(i, 3)) { prendre('ain', 3); continue }
    if (r.startsWith('ein') && nasal(i, 3)) { prendre('ein', 3); continue }
    if (r.startsWith('oin') && nasal(i, 3)) { prendre('oin', 3); continue }
    if (r.startsWith('ill') && i > 0) { prendre('ill', 3); continue }
    const deux = r.slice(0, 2)
    if (['ou', 'oi', 'ai', 'ei', 'au', 'eu', 'ch', 'ph', 'gn', 'qu', 'ss'].includes(deux)) { prendre(deux, 2); continue }
    if (deux === 'oe' && r[2] === 'u') { prendre('eu', 3); continue }
    if (n > 2 && i === n - 2 && (deux === 'er' || deux === 'ez' || deux === 'et')) { prendre(deux, 2); continue }
    const nasals: Record<string, string> = { on: 'on', om: 'on', an: 'an', am: 'an', en: 'en', em: 'en', in: 'in', im: 'in', un: 'un', um: 'un' }
    if (nasals[deux] && nasal(i, 2)) { prendre(nasals[deux], 2); continue }
    if (deux === 'gu' && DOUCES.includes(r[2] ?? '-')) { prendre('gu', 2); continue }

    const c = s[i]
    const apres = s[i + 1]
    // Consonne doublée (ll, tt, mm…) : on n'entend qu'un son.
    if (i > 0 && c === s[i - 1] && !voyelle(c)) { i += 1; continue }
    if (c === 'c') { prendre(apres !== undefined && DOUCES.includes(apres) ? 'c=s' : 'c', 1); continue }
    if (c === 'ç') { prendre('c=s', 1); continue }
    if (c === 'g') { prendre(apres !== undefined && DOUCES.includes(apres) ? 'g=j' : 'g', 1); continue }
    if (c === 's') { prendre(voyelle(s[i - 1]) && voyelle(apres) ? 's=z' : 's', 1); continue }
    if (c === 'e') { prendre(!finSyllabe[i] && apres !== undefined && !voyelle(apres) ? 'è' : 'e', 1); continue }
    if (c === 'w') { prendre('w', 1); continue }
    prendre(c, 1)
  }
  return { sons, muettes }
}

/** Les morceaux d'un mot : « l'eau » → l, eau ; « pi|que-ni|que » → pi|que, ni|que. */
function morceaux(mot: string): string[] {
  return mot.split(/['’-]/).map((m) => m.replace(/[^\p{L}|{}]/gu, '')).filter(Boolean)
}

/** Les sons d'un mot (sans les mots-outils). */
export function sonsDuMot(syl: string): string[] {
  const tous: string[] = []
  for (const m of morceaux(syl)) {
    const { sons, muettes } = sonsDuMorceau(m)
    tous.push(...sons)
    if (muettes) tous.push('muettes')
  }
  return tous
}

/** L'enfant peut-il lire ce mot avec les sons qu'il connaît ? */
export function motLisible(syl: string, vus: Set<string>, sonsImposes?: string[]): boolean {
  if (sonsImposes) return sonsImposes.every((s) => vus.has(s))
  return morceaux(syl).every((m) => {
    if (MOTS_OUTILS.has(ecrit(m).toLowerCase())) return true
    const { sons, muettes } = sonsDuMorceau(m)
    return (!muettes || vus.has('muettes')) && sons.every((s) => vus.has(s))
  })
}

export function phraseLisible(phrase: string, vus: Set<string>): boolean {
  return phrase.split(/\s+/).every((mot) => motLisible(mot, vus))
}

/** Ce qu'on entend vraiment (eau = o, ph = f…), pour « Le son caché ». */
const ENTENDU: Record<string, string[]> = {
  y: ['i'], au: ['o'], eau: ['o'], ai: ['è'], ei: ['è'], et: ['è'], er: ['é'], ez: ['é'],
  en: ['an'], ain: ['in'], ein: ['in'], un: ['in'], oin: ['oi', 'in'], oi: ['oi'],
  ss: ['s'], 'c=s': ['s'], 's=z': ['z'], 'g=j': ['j'], gu: ['g'], ph: ['f'], qu: ['c'], k: ['c'],
  x: ['c', 's'], ill: ['i', 'ill'], h: [], muettes: [],
}

/** Les sons qu'on entend, dans l'ordre (sans le « e » muet de la fin). */
export function sonsEntendus(syl: string): string[] {
  const liste: string[] = []
  for (const m of morceaux(syl)) {
    const { sons } = sonsDuMorceau(m)
    if (sons.length >= 3 && sons[sons.length - 1] === 'e') sons.pop()
    for (const s of sons) liste.push(...(ENTENDU[s] ?? [s]))
  }
  return liste
}

const VOYELLES_ORALES = new Set(['a', 'i', 'o', 'u', 'e', 'é', 'è', 'ou', 'on', 'an', 'in', 'oi', 'eu'])

/** La rime : le dernier son de voyelle et ce qui suit (lapin → in, bateau → o). */
export function rime(syl: string): string {
  const s = sonsEntendus(syl).map((x) => (x === 'oi' ? 'a' : x))
  for (let i = s.length - 1; i >= 0; i--) if (VOYELLES_ORALES.has(s[i])) return s.slice(i).join('-')
  return s.join('-')
}

/** Le premier son du mot (moto → m). */
export function premierSon(syl: string): string {
  return sonsEntendus(syl)[0] ?? ''
}

/** Nombre de syllabes qu'on dit (to|ma|te = 2 : la dernière « te » ne s'entend presque pas). */
export function syllabesOrales(syl: string): number | null {
  const parties = syl.replace(/\{[^}]*\}/g, '').split('|')
  const derniere = parties[parties.length - 1]
  // Mot qui finit par une consonne + e : on ne sait pas s'il faut compter « ne » ou pas.
  if (parties.length > 1 && /[^aeiouyéèêàâîôûœ]e$/.test(derniere)) return null
  return parties.length
}

export function entendDans(syl: string): Set<string> {
  const entendus = new Set<string>()
  for (const m of morceaux(syl)) {
    const { sons } = sonsDuMorceau(m)
    // Le « e » de la fin (lune, robe) ne s'entend pas.
    if (sons.length >= 3 && sons[sons.length - 1] === 'e') sons.pop()
    for (const s of sons) for (const e of ENTENDU[s] ?? [s]) entendus.add(e)
  }
  return entendus
}

export function melanger<T>(liste: T[]): T[] {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}

export function auHasard<T>(liste: T[]): T {
  return liste[Math.floor(Math.random() * liste.length)]
}

/** Les mots à image que l'enfant peut lire. */
export function motsLisibles(vus: Set<string>): MotImage[] {
  return MOTS.filter((m) => motLisible(m.syl, vus, m.sons))
}

/** Syllabes consonne + voyelle à fabriquer, avec les sons cochés. */
export function syllabesPossibles(vus: Set<string>): { consonne: Son; voyelle: Son }[] {
  const consonnes = SONS.filter((s) => s.fabrique === 'consonne' && vus.has(s.id))
  const voyelles = SONS.filter((s) => s.fabrique === 'voyelle' && vus.has(s.id))
  const liste: { consonne: Son; voyelle: Son }[] = []
  for (const c of consonnes) {
    for (const v of voyelles) {
      // ci, gi, ce… ne se lisent pas comme ca, ga : on les laisse de côté ici.
      if ((c.id === 'c' || c.id === 'g') && ['i', 'e', 'é', 'in'].includes(v.id)) continue
      liste.push({ consonne: c, voyelle: v })
    }
  }
  return liste
}
