import type { Profil } from '../stockage/db'
import { formeExiste, rayonsDe, type Rayon, type Tenue } from './tenue'

/*
 * Ce qui se débloque (demande des parents). Chaque cadeau a son moyen : réussir une quête, lire une histoire jusqu'au
 * bout, ou finir un devoir. Ce qui est verrouillé reste visible, avec un cadenas ; touché, il montre quoi faire
 * (Cadeau.tsx) et devient le souhait de l'enfant : c'est lui qui s'ouvre au prochain effort de cette sorte (souhait.ts).
 * Les devoirs et la lecture ouvrent les trois quarts des cadeaux, les quêtes un quart (demande des parents du 02/01/2027).
 * L'ordre est le même pour tous les enfants : pas de jaloux. Les sortes de cadeaux alternent, les plus beaux
 * déguisements sont répartis du début à la fin. Il reste toujours assez de choses ouvertes dès le départ.
 *
 * Un cadeau s'écrit « sorte:nom » :
 *   tenue:rayon/forme (tenue.ts), jouet:id (jouets.ts), geste:id (une bulle ou un petit jeu),
 *   deco:id et collier:id (quetes/deco.ts et famille/chat.ts).
 * Ne jamais mettre ici un espace (histoires, devoirs, jeux, dessin), et vérifier `RETIRES` (tenue.ts) : un enfant ne gagne jamais
 * une forme retirée pour lui. Une forme réservée à l'un a toujours son égale pour l'autre, juste à côté et gagnée de la même
 * façon : la fée et le robot, la sirène et le ninja, la grande coupe afro et la houppette... 61 cadeaux chacun.
 */

/** Gagnés avec la quête qui leur ressemble : le médiator de Papa ouvre la guitare. */
export const CADEAUX_LIES = ['geste:musique', 'geste:lumiere', 'geste:sport']

const SUITE = [
  'jouet:bulles', 'tenue:deguisement/panda', 'tenue:deguisement/pirate', 'tenue:deguisement/renard', 'deco:posterFusee', 'tenue:yeux/etoiles',
  'tenue:pieds/lumineuses', 'jouet:dino', 'tenue:cheveux/afro', 'tenue:cheveux/houppe', 'tenue:plus/cape', 'collier:grelot',
  'tenue:deguisement/cuisinier', 'tenue:deguisement/licorne', 'tenue:deguisement/sirene', 'tenue:deguisement/ninja', 'jouet:avionPapier',
  'tenue:tete/couronne', 'tenue:haut/arcenciel', 'geste:sauter', 'tenue:haut/planetes', 'tenue:haut/etoile', 'tenue:deguisement/astronaute',
  'tenue:pieds/rollers', 'jouet:train', 'tenue:haut/flocons', 'tenue:pieds/lapins', 'deco:lampeLune', 'tenue:cheveux/macarons',
  'tenue:cheveux/locks', 'tenue:yeux/soleil', 'tenue:deguisement/requin', 'tenue:deguisement/fee', 'tenue:deguisement/robot', 'jouet:toupie',
  'tenue:bas/tutu', 'tenue:bas/cargo', 'tenue:tete/oreilles', 'tenue:tete/cowboy', 'tenue:deguisement/pecheur', 'tenue:haut/dinosaure',
  'tenue:deguisement/pompier', 'tenue:cheveux/queue', 'tenue:cheveux/eclair', 'collier:etoile', 'tenue:pieds/chatons', 'tenue:pieds/dinos',
  'tenue:plus/ailes', 'tenue:plus/fusees', 'jouet:robot', 'tenue:haut/mariniere', 'tenue:tete/casque', 'tenue:deguisement/glaces',
  'tenue:deguisement/aviateur', 'tenue:deguisement/chevalier', 'deco:posterLicorne', 'tenue:pieds/neige', 'tenue:haut/foot', 'tenue:bas/jean',
  'tenue:yeux/coeurs', 'tenue:deguisement/magicien', 'tenue:cheveux/perles', 'tenue:cheveux/miniafro', 'tenue:tete/fete', 'tenue:haut/doudoune',
  'tenue:bas/salopette', 'tenue:plus/medaille', 'tenue:bas/etoiles', 'tenue:deguisement/noel',
]
/** Un quart environ : ce qui bouge, les surprises d'Alma et la fête. */
const AVEC_QUETE = new Set([
  ...CADEAUX_LIES, 'jouet:bulles', 'tenue:deguisement/panda', 'tenue:plus/cape', 'collier:grelot', 'jouet:avionPapier', 'geste:sauter', 'tenue:pieds/rollers',
  'jouet:toupie', 'collier:etoile', 'tenue:tete/fete', 'tenue:bas/salopette', 'tenue:deguisement/noel',
])
/** Un tiers environ : les contes, les animaux et la nuit. */
const AVEC_HISTOIRE = new Set([
  'tenue:deguisement/pirate', 'tenue:deguisement/renard', 'jouet:dino', 'tenue:deguisement/licorne', 'tenue:deguisement/sirene', 'tenue:deguisement/ninja',
  'tenue:tete/couronne', 'tenue:haut/flocons', 'tenue:pieds/lapins', 'deco:lampeLune', 'tenue:deguisement/fee', 'tenue:deguisement/robot', 'tenue:tete/oreilles',
  'tenue:deguisement/pecheur', 'tenue:haut/dinosaure', 'tenue:pieds/chatons', 'tenue:pieds/dinos', 'tenue:plus/ailes', 'tenue:plus/fusees',
  'tenue:deguisement/glaces', 'tenue:deguisement/aviateur', 'tenue:deguisement/chevalier', 'deco:posterLicorne', 'tenue:deguisement/magicien',
])
/** Ce qu'il faut faire pour ouvrir un cadeau. */
export type Moyen = 'quete' | 'histoire' | 'devoirs'
/** Tout le reste se gagne avec les devoirs, un nouveau cadeau aussi s'il n'est rangé nulle part. */
export const moyenDe = (cadeau: string): Moyen => (AVEC_QUETE.has(cadeau) ? 'quete' : AVEC_HISTOIRE.has(cadeau) ? 'histoire' : 'devoirs')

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
