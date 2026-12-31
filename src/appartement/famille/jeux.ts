import type { Activite } from './activites'
import type { ImageId } from './images'
import type { Signe } from './signes'

/*
 * Ce que l'enfant peut faire avec quelqu'un : une image à toucher, puis une petite scène de quelques secondes.
 * Pour en ajouter une, il suffit d'une ligne dans la liste du personnage.
 */

export type Genre = 'papa' | 'maman' | 'chat' | 'enfant' | 'animal'
/** Alma, ou l'animal de l'enfant : tout petits, à quatre pattes. */
export const estPetit = (h: { genre: Genre }) => h.genre === 'chat' || h.genre === 'animal'
export type Son = 'ronron' | 'miaou' | 'rire' | 'guitare' | 'croquettes' | 'tape' | 'mots' | 'pop' | 'elan' | 'brosse'

/** Un petit jeu où l'on ne peut pas perdre : il a son propre écran (minijeux/). */
export type MiniId = 'sport' | 'lumiere' | 'cache'

export interface Jeu {
  id: string
  image: ImageId
  /** Pour les lecteurs d'écran. */
  nom: string
  duree: number
  /** Distance entre les deux. */
  distance: number
  eux: string
  objetsEux?: readonly string[]
  enfant: string
  objetsEnfant?: readonly string[]
  signe?: Signe
  son: Son
  /** Un son qui se répète toutes les tant de secondes. */
  rythme?: number
  /** L'enfant est soulevé à cette hauteur. */
  porte?: number
  /** L'autre retourne à sa place et l'enfant l'aide à côté. */
  aide?: boolean
  mini?: MiniId
  /** Ouvre tout de suite autre chose. */
  ouvrir?: () => void
  /** Le jeu de guitare, sur son propre écran (concert/). */
  concert?: boolean
}

const PARLER: Jeu = { id: 'parler', image: 'parler', nom: 'Parler', duree: 4.5, distance: 0.95, eux: 'parler', enfant: 'ecouter', son: 'mots', rythme: 1.3 }
const CALIN: Jeu = { id: 'calin', image: 'calin', nom: 'Faire un câlin', duree: 4, distance: 0.5, eux: 'calinBaisse', enfant: 'calin', signe: 'coeur', son: 'rire' }
const DANSER: Jeu = { id: 'danser', image: 'danse', nom: 'Danser', duree: 6, distance: 1, eux: 'danser', enfant: 'danser', signe: 'note', son: 'guitare', rythme: 1.6 }

export const JEUX_ALMA: Jeu[] = [
  { id: 'caresser', image: 'caresse', nom: 'Caresser Alma', duree: 5, distance: 0.7, eux: 'ronronner', enfant: 'caresser', signe: 'coeur', son: 'ronron', rythme: 1.7 },
  { id: 'plumeau', image: 'plumeau', nom: 'Jouer avec Alma', duree: 6, distance: 0.95, eux: 'attraper', enfant: 'plumeau', objetsEnfant: ['plumeau'], signe: 'etoile', son: 'elan', rythme: 0.95 },
  { id: 'nourrir', image: 'gamelle', nom: 'Nourrir Alma', duree: 4, distance: 0.62, eux: 'manger', enfant: 'servir', objetsEnfant: ['croquettes'], signe: 'coeur', son: 'croquettes', rythme: 0.7 },
  { id: 'lumiere', image: 'lumiere', nom: 'Faire courir Alma après la lumière', duree: 0, distance: 0.9, eux: 'guetter', enfant: '', son: 'miaou', mini: 'lumiere' },
  { id: 'brosser', image: 'brosse', nom: 'Brosser Alma', duree: 5, distance: 0.7, eux: 'ronronner', enfant: 'caresser', objetsEnfant: ['brosse'], signe: 'etoile', son: 'brosse', rythme: 0.8 },
]

/** L'aide proposée dépend de ce que fait la personne ; s'il n'y a rien à aider, on danse. */
const aider = (a: Activite | null): Jeu =>
  a?.aide
    ? { id: 'aider', image: a.image, nom: 'Aider', duree: 6, distance: 0.8, eux: a.geste, objetsEux: a.objets, enfant: a.aide.geste, objetsEnfant: a.aide.objets, aide: true, signe: a.id === 'guitare' ? 'note' : 'etoile', son: a.id === 'guitare' ? 'guitare' : 'pop', rythme: a.id === 'guitare' ? 0.8 : 1.5 }
    : DANSER

export function jeuxAvec(genre: Genre, a: Activite | null): Jeu[] {
  if (genre === 'chat') return JEUX_ALMA
  if (genre === 'animal') return []
  if (genre === 'papa')
    return [PARLER, { id: 'avion', image: 'avion', nom: "Faire l'avion", duree: 6, distance: 0.3, eux: 'porter', enfant: 'avion', porte: 1.62, signe: 'etoile', son: 'elan', rythme: 1.2 }, CALIN, a?.id === 'guitare' ? DANSER : aider(a), { id: 'musique', image: 'guitare', nom: 'Jouer de la musique avec Papa', duree: 0, distance: 1, eux: 'guitareDebout', objetsEux: ['guitare'], enfant: 'ecouter', son: 'guitare', concert: true }]
  if (genre === 'maman') {
    const sport: Jeu = { id: 'sport', image: 'haltere', nom: 'Faire du sport', duree: 0, distance: 1.05, eux: '', enfant: '', son: 'pop', mini: 'sport' }
    const aide = aider(a)
    return [PARLER, CALIN, sport, aide.image === 'haltere' ? DANSER : aide]
  }
  return [
    { id: 'main', image: 'main', nom: 'Taper dans la main', duree: 3.4, distance: 0.72, eux: 'tapeMain', enfant: 'tapeMain', signe: 'etoile', son: 'tape', rythme: 1.1 },
    DANSER,
    { id: 'balle', image: 'balle', nom: 'Jouer à la balle', duree: 6, distance: 1.5, eux: 'lancer', enfant: 'lancer', son: 'pop', rythme: 1 },
    { id: 'grimace', image: 'grimace', nom: 'Faire une grimace', duree: 4, distance: 0.9, eux: 'grimace', objetsEux: ['langue'], enfant: 'rire', son: 'rire', rythme: 1.4 },
    { id: 'cache', image: 'cacher', nom: 'Jouer à cache-cache', duree: 0, distance: 0.9, eux: 'saluer', enfant: 'yeuxCaches', son: 'rire', mini: 'cache' },
  ]
}
