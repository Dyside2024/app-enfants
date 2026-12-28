import type { ImageId } from '../appartement/famille/images'
import type { AccesId } from '../appartement/plan'
import type { Profil } from '../stockage/db'
import { nomLocal } from '../stockage/essai'

/*
 * Ce que l'on vient de gagner et dont on ne s'est pas encore servi. L'enfant voit ce que c'est et où le trouver :
 * une bulle dorée flotte dessus dans l'appartement, une étoile le montre dans la garde-robe, jusqu'à la première fois.
 */

/** Un cadeau qui n'est pas un vêtement : son nom, son image, et où il se trouve. */
interface FicheCadeau {
  nom: string
  image: ImageId
  /** La personne à toucher, l'endroit de l'appartement, ou `doigt` : un jouet, à toucher là où il est. */
  ou: 'papa' | 'maman' | 'alma' | 'lit' | 'doigt'
  mots: string
}
const FICHES: Record<string, FicheCadeau> = {
  'geste:musique': { nom: 'La guitare', image: 'guitare', ou: 'papa', mots: 'Touche Papa pour jouer' },
  'geste:sport': { nom: 'La gymnastique', image: 'haltere', ou: 'maman', mots: 'Touche Maman pour jouer' },
  'geste:lumiere': { nom: 'La lumière à attraper', image: 'lumiere', ou: 'alma', mots: 'Touche Alma pour jouer' },
  'geste:sauter': { nom: 'Sauter sur le lit', image: 'sauterLit', ou: 'lit', mots: 'Dans la chambre des parents' },
  'jouet:bulles': { nom: 'Les bulles de savon', image: 'savon', ou: 'doigt', mots: 'Un jouet à toucher' },
  'jouet:dino': { nom: 'Le dinosaure', image: 'dino', ou: 'doigt', mots: 'Un jouet à toucher' },
  'jouet:avionPapier': { nom: "L'avion en papier", image: 'avionPapier', ou: 'doigt', mots: 'Un jouet à toucher' },
  'jouet:train': { nom: 'Le petit train', image: 'train', ou: 'doigt', mots: "Sur ses rails, dans l'entrée" },
  'jouet:toupie': { nom: 'La toupie', image: 'toupie', ou: 'doigt', mots: 'Un jouet à toucher' },
  'jouet:robot': { nom: 'Le robot', image: 'robot', ou: 'doigt', mots: 'Un jouet à toucher' },
  'deco:posterFusee': { nom: 'Le poster de la fusée', image: 'posterFusee', ou: 'lit', mots: 'Dans ta chambre' },
  'deco:posterLicorne': { nom: 'Le poster de la licorne', image: 'posterLicorne', ou: 'lit', mots: 'Dans ta chambre' },
  'deco:lampeLune': { nom: 'La lampe lune', image: 'lampeLune', ou: 'lit', mots: 'Dans ta chambre' },
  'collier:grelot': { nom: "Le collier d'Alma", image: 'collierGrelot', ou: 'alma', mots: 'Au cou du chat' },
  'collier:etoile': { nom: "Le collier d'Alma", image: 'collierEtoile', ou: 'alma', mots: 'Au cou du chat' },
}
export const ficheCadeau = (cadeau: string): FicheCadeau | undefined => FICHES[cadeau]
/** L'icône d'un vêtement : la garde-robe. */
export const GARDE_ROBE: AccesId = 'habiller'

/** Les jeux gagnés avant que ces bulles existent : on les montre une fois aussi. */
const JEUX = ['geste:musique', 'geste:sport', 'geste:lumiere', 'geste:sauter']

const cle = (profil: Profil) => nomLocal('neufs-' + profil.id)
/** Les cadeaux neufs, du plus ancien au plus récent. */
export function neufs(profil: Profil): string[] {
  const gagnes = profil.cadeaux ?? []
  try {
    const garde = localStorage.getItem(cle(profil))
    const liste: unknown = garde === null ? JEUX : JSON.parse(garde)
    return Array.isArray(liste) ? liste.filter((id) => gagnes.includes(id)) : []
  } catch {
    return []
  }
}
const garder = (profil: Profil, liste: string[]) => {
  try {
    localStorage.setItem(cle(profil), JSON.stringify(liste))
  } catch { /* stockage indisponible : pas grave */ }
}
export const ajouterNeuf = (profil: Profil, cadeau: string) => garder(profil, [...neufs(profil).filter((id) => id !== cadeau), cadeau])
/** L'enfant s'en est servi : ce n'est plus neuf. */
export function servi(profil: Profil, cadeau: string) {
  const liste = neufs(profil)
  if (liste.includes(cadeau)) garder(profil, liste.filter((id) => id !== cadeau))
}

/** Gagné avec une histoire ou un devoir : en rentrant dans l'appartement, l'enfant y va tout droit. */
export const aMontrer = new Map<string, string>()
