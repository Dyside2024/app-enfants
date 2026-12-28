import type { Pantin } from '../../appartement/famille/pantin'
import { fabriquerEnfant, prevoirEnfant } from '../../appartement/personnages/enfant'
import type { Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'

/* Les copains de l'école : de petits personnages inventés, habillés avec la garde-robe des enfants. */

const c = (forme: string, couleur: string) => ({ forme, couleur })
const rien = c('rien', '#ffffff')
const copain = (peau: string, cheveux: Tenue['cheveux'], haut: Tenue['haut'], bas: Tenue['bas'], pieds: Tenue['pieds'], plus: Partial<Tenue> = {}): Tenue => ({ peau, cheveux, haut, bas, pieds, tete: rien, yeux: rien, plus: rien, deguisement: rien, ...plus })

const COPAINS: { niveau: Profil['niveau']; tenue: Tenue }[] = [
  { niveau: 'cp', tenue: copain('#f6d3b8', c('couettes', '#c9703a'), c('tshirt', '#7fc4a0'), c('salopette', '#4a78b8'), c('baskets', '#e8483f')) },
  { niveau: 'cp', tenue: copain('#e9bd94', c('courts', '#2a2320'), c('rayures', '#3a6fb0'), c('pantalon', '#6b5a4a'), c('baskets', '#f2c14e')) },
  { niveau: 'maternelle', tenue: copain('#8a5636', c('tresses', '#211713'), c('robe', '#f2b13c'), c('collant', '#e85d9e'), c('ballerines', '#c93f80')) },
  { niveau: 'cp', tenue: copain('#f4cfae', c('carre', '#e0bd6a'), c('coeur', '#c9b0ee'), c('jupe', '#5b78b8'), c('baskets', '#ffffff'), { yeux: c('rondes', '#c23b5c') }) },
  { niveau: 'maternelle', tenue: copain('#6f4229', c('courts', '#1c1311'), c('dinosaure', '#f0803c'), c('jogging', '#3b3a55'), c('baskets', '#5fae6f')) },
  { niveau: 'cp', tenue: copain('#e8b98e', c('longs', '#1d1b22'), c('capuche', '#e8685a'), c('pantalon', '#3f5f8f'), c('baskets', '#7cc7ee')) },
  { niveau: 'maternelle', tenue: copain('#f5d2ba', c('courts', '#a8703c'), c('pois', '#5fae9a'), c('short', '#c98d52'), c('baskets', '#3a6fb0')) },
]
/** Leurs prénoms, inventés, dans le même ordre. */
export const PRENOMS = ['Zoé', 'Tom', 'Awa', 'Emma', 'Malik', 'Lina', 'Hugo']
export const NOMBRE_COPAINS = COPAINS.length

const profil = (i: number) => ({ id: `copain-${i}`, prenom: '', avatar: '', couleur: '#ffffff', niveau: COPAINS[i].niveau, tenue: COPAINS[i].tenue }) as Profil
export const fabriquerCopain = (i: number): Pantin => fabriquerEnfant(profil(i))
/** Ils arrivent bientôt : on les prépare petit à petit. */
export const prevoirCopains = (...n: number[]) => n.forEach((i) => prevoirEnfant(profil(i)))
