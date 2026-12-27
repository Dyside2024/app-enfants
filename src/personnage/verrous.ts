import type { Profil } from '../stockage/db'
import { formeExiste, rayonsDe, type Rayon, type Tenue } from './tenue'

/*
 * Ce qui se débloque (demande des parents). Chaque cadeau a son moyen : réussir une quête, lire une histoire jusqu'au
 * bout, ou finir un devoir. Ce qui est verrouillé reste visible, avec un cadenas ; touché, il montre quoi faire
 * (Cadeau.tsx) et devient le souhait de l'enfant : c'est lui qui s'ouvre au prochain effort de cette sorte (souhait.ts).
 * L'ordre est le même pour tous les enfants : pas de jaloux. Les sortes de cadeaux alternent, les plus beaux
 * déguisements sont répartis du début à la fin. Il reste toujours assez de choses ouvertes dès le départ.
 *
 * Un cadeau s'écrit « sorte:nom » :
 *   tenue:rayon/forme (tenue.ts), jouet:id (jouets.ts), geste:id (une bulle ou un petit jeu),
 *   deco:id et collier:id (quetes/deco.ts et famille/chat.ts).
 * Ne jamais mettre ici un espace (histoires, devoirs, jeux, dessin), et vérifier `RETIRES` (tenue.ts) : un enfant ne gagne jamais
 * une forme retirée pour lui. Liam a le chapeau de cow-boy, le robot et les fusées là où Chloé a les oreilles de chat, la fée et
 * les ailes : 38 cadeaux chacun.
 */

/** Gagnés avec la quête qui leur ressemble : le médiator de Papa ouvre la guitare. */
export const CADEAUX_LIES = ['geste:musique', 'geste:lumiere', 'geste:sport']

const SUITE = [
  'jouet:bulles', 'tenue:deguisement/pirate', 'deco:posterFusee', 'tenue:yeux/etoiles', 'jouet:dino',
  'tenue:plus/cape', 'collier:grelot', 'tenue:deguisement/licorne', 'jouet:avionPapier', 'tenue:tete/couronne',
  'geste:sauter', 'tenue:haut/etoile', 'tenue:deguisement/astronaute', 'jouet:train', 'tenue:pieds/lapins',
  'deco:lampeLune', 'tenue:yeux/soleil', 'tenue:deguisement/fee', 'tenue:deguisement/robot', 'jouet:toupie', 'tenue:tete/oreilles', 'tenue:tete/cowboy',
  'tenue:haut/dinosaure', 'tenue:deguisement/pompier', 'collier:etoile', 'tenue:plus/ailes', 'tenue:plus/fusees', 'jouet:robot',
  'tenue:tete/casque', 'tenue:deguisement/chevalier', 'deco:posterLicorne', 'tenue:haut/foot', 'tenue:yeux/coeurs',
  'tenue:deguisement/magicien', 'tenue:tete/fete', 'tenue:bas/salopette', 'tenue:plus/medaille', 'tenue:deguisement/noel',
]
/** Les contes et les livres. */
const AVEC_HISTOIRE = new Set([
  'tenue:deguisement/pirate', 'jouet:dino', 'tenue:deguisement/licorne', 'tenue:tete/couronne', 'deco:lampeLune', 'tenue:deguisement/fee', 'tenue:deguisement/robot',
  'tenue:haut/dinosaure', 'tenue:plus/ailes', 'tenue:plus/fusees', 'tenue:deguisement/chevalier', 'deco:posterLicorne', 'tenue:deguisement/magicien',
])
/** Les métiers, les sciences et les récompenses. */
const AVEC_DEVOIRS = new Set([
  'deco:posterFusee', 'tenue:yeux/etoiles', 'tenue:haut/etoile', 'tenue:deguisement/astronaute', 'jouet:train', 'tenue:yeux/soleil',
  'tenue:deguisement/pompier', 'jouet:robot', 'tenue:tete/casque', 'tenue:haut/foot', 'tenue:yeux/coeurs', 'tenue:plus/medaille',
])
/** Ce qu'il faut faire pour ouvrir un cadeau. */
export type Moyen = 'quete' | 'histoire' | 'devoirs'
export const moyenDe = (cadeau: string): Moyen => (AVEC_HISTOIRE.has(cadeau) ? 'histoire' : AVEC_DEVOIRS.has(cadeau) ? 'devoirs' : 'quete')

const CADEAUX = [...SUITE, ...CADEAUX_LIES]
const VERROUILLES = new Set(CADEAUX)

/** Les cadeaux d'un enfant : tout, sauf ce que les parents ont retiré de sa garde-robe. */
export const cadeauxDe = (profil: Profil) =>
  CADEAUX.filter((id) => {
    const v = vetementDe(id)
    return !v || formeExiste(profil, v.rayon, v.forme)
  })

/** Sans la 3D (ancien menu), il n'y a pas de quêtes : tout est ouvert. */
let sansQuetes = false
export const toutOuvrir = () => void (sansQuetes = true)

export const aCadeau = (profil: Profil, id: string) => sansQuetes || !VERROUILLES.has(id) || !!profil.cadeaux?.includes(id)

export const idTenue = (rayon: Rayon, forme: string) => `tenue:${rayon}/${forme}`
/** Peut-il porter cette forme ? Ce qu'il porte déjà n'est jamais repris. */
export const formeOuverte = (profil: Profil, rayon: Rayon, forme: string) => profil.tenue?.[rayon]?.forme === forme || aCadeau(profil, idTenue(rayon, forme))

/** Le prochain cadeau de cette sorte ; `null` quand ils sont tous gagnés. */
export const prochainCadeau = (profil: Profil, moyen: Moyen, lie?: string): string | null =>
  lie && !aCadeau(profil, lie) ? lie : (cadeauxDe(profil).find((id) => moyenDe(id) === moyen && !aCadeau(profil, id)) ?? null)

export const avecCadeau = (profil: Profil, ...ids: string[]): Profil => ({ ...profil, cadeaux: [...new Set([...(profil.cadeaux ?? []), ...ids])] })

/** Avant qu'il se change : ce qu'il portait déjà de verrouillé reste à lui pour toujours. */
export function garderPortes(profil: Profil): Profil {
  const portes = rayonsDe(profil).map((r) => [r.id, profil.tenue?.[r.id]?.forme] as const).filter(([r, f]) => f && VERROUILLES.has(idTenue(r, f)) && !profil.cadeaux?.includes(idTenue(r, f)))
  return portes.length ? avecCadeau(profil, ...portes.map(([r, f]) => idTenue(r, f!))) : profil
}

/** Le vêtement d'un cadeau « tenue ». */
export function vetementDe(cadeau: string): { rayon: Rayon; forme: string } | null {
  const [, rayon, forme] = /^tenue:(\w+)\/(\w+)$/.exec(cadeau) ?? []
  return rayon ? { rayon: rayon as keyof Omit<Tenue, 'peau'>, forme } : null
}
