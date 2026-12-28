import type { Partie } from '../base/types'
import type { ImageId } from '../images'
import { AuCamion, EteindreLeFeu, Perche } from './jeuxCaserne'
import { Ascenseur, Balcons, Gateau, Peinture } from './jeuxMaisons'
import { arroser, faireDuPain, nichoirEnBois, passerEnCaisse, soignerNounours, toiser } from './etapes'
import { distribuerCourrier, faireLesCourses, rangerLesBoites, servirLesClients } from './associer'
import { BOITES, CABINE, CAISSE, CAMION, CASIERS, CHEZ_NOUS, COMPTOIR, ETABLI, FRESQUE, GATEAU, INCENDIE, milieu, MUR, PERCHE, PETRIN, RAYONS, SOIN, TOISE, type LieuId } from './plan'
import { prevoirMaman } from '../../appartement/famille/maman'
import { prevoirCasque } from '../../appartement/personnages/enfant'
import { prevoirCopains } from '../personnages/camarades'
import { prevoirProches } from '../personnages/proches'
import type { Rue } from './rue'

/* Toutes les activités de la rue. Pour en ajouter une : une ligne ici, et sa classe à côté. */

export type ActiviteId = 'arroser' | 'balcons' | 'courses' | 'caisse' | 'pain' | 'servir' | 'gateau' | 'courrier' | 'ascenseur' | 'nichoir' | 'peinture' | 'nounours' | 'toise' | 'ranger' | 'incendie' | 'perche' | 'camion'
interface Activite {
  id: ActiviteId
  lieu: LieuId | null
  nom: string
  image: ImageId
  couleur: string
  objet: [number, number, number]
  devant: [number, number]
  jouer: (m: Rue) => Partie
  prevoir?: (m: Rue) => void
}
const a = (id: ActiviteId, lieu: LieuId | null, nom: string, image: ImageId, couleur: string, objet: Activite['objet'], devant: Activite['devant'], jouer: Activite['jouer'], prevoir?: (m: Rue) => void): Activite => ({ id, lieu, nom, image, couleur, objet, devant, jouer, prevoir })

export const ACTIVITES: Activite[] = [
  a('arroser', 'maison', 'Arroser les fleurs', 'arrosoir', '#2f8f9f', [CHEZ_NOUS.pots[1].x, 1.35, 2.4], [CHEZ_NOUS.pots[1].x, 3.35], arroser),
  a('balcons', null, 'Faire coucou aux balcons', 'balcon', '#b5703a', [milieu('maison') - 2.6, 3.4, MUR + 0.4], [milieu('maison') - 2.4, 8.7], (m) => new Balcons(m), () => { prevoirMaman(); prevoirCopains(6); prevoirProches('papiGuitare') }),
  a('courses', 'courses', 'Faire les courses', 'courses', '#3f9a4a', [RAYONS.x, 2, 0.8], [RAYONS.x + 0.4, 1.75], faireLesCourses),
  a('caisse', 'courses', 'Tenir la caisse', 'caisse', '#5d6475', [CAISSE.x, 1.5, CAISSE.z], [CAISSE.x - 1.05, CAISSE.z + 0.2], passerEnCaisse),
  a('pain', 'boulangerie', 'Faire du pain', 'petrin', '#c98d52', [PETRIN.x, 1.5, PETRIN.z], [PETRIN.x - 0.2, PETRIN.z + 1.05], faireDuPain),
  a('servir', 'boulangerie', 'Servir les clients', 'croissant', '#d97a2b', [COMPTOIR.x + 0.2, 1.6, COMPTOIR.z], [COMPTOIR.x + 0.4, COMPTOIR.z + 1], servirLesClients, () => { prevoirProches('cathy', 'guy', 'fany'); prevoirCopains(1, 3) }),
  a('gateau', 'boulangerie', 'Décorer un gâteau', 'gateau', '#e85d9e', [GATEAU.x, 1.3, GATEAU.z], [GATEAU.x + 1.05, GATEAU.z], (m) => new Gateau(m)),
  a('courrier', 'immeuble', 'Distribuer le courrier', 'courrier', '#3a8ee6', [BOITES.x, 2, 0.4], [BOITES.x + 0.3, 1.35], distribuerCourrier),
  a('ascenseur', 'immeuble', "Prendre l'ascenseur", 'ascenseur', '#1f7a63', [CABINE.x, 1.9, 1.6], [CABINE.x - 0.1, 2.2], (m) => new Ascenseur(m), () => { prevoirProches('papiGuitare', 'cathy', 'corinne', 'fany'); prevoirCopains(2, 4) }),
  a('nichoir', 'bricolage', 'Fabriquer un nichoir', 'nichoir', '#e0902c', [ETABLI.x, 1.5, ETABLI.z], [ETABLI.x - 0.4, ETABLI.z + 1.05], nichoirEnBois),
  a('peinture', 'bricolage', 'Peindre le mur', 'rouleauPeinture', '#3a7fd0', [FRESQUE.x, 1.9, 0.3], [FRESQUE.x - 0.4, 1.5], (m) => new Peinture(m)),
  a('nounours', 'pharmacie', 'Soigner le nounours', 'nounours', '#e8685a', [SOIN.x, 1.7, SOIN.z], [SOIN.x - 0.4, SOIN.z + 1.1], soignerNounours),
  a('toise', 'pharmacie', 'Se mesurer', 'toise', '#e0a81e', [TOISE.x, 2.2, 0.3], [TOISE.x - 0.1, 1.5], toiser),
  a('ranger', 'pharmacie', 'Ranger les boîtes', 'ranger', '#2fb35f', [CASIERS.x, 1.9, 0.5], [CASIERS.x, 1.45], rangerLesBoites),
  a('incendie', 'caserne', 'Éteindre le feu', 'lance', '#3a8ee6', [INCENDIE.x, 2.2, 0.8], [INCENDIE.x, 2.6], (m) => new EteindreLeFeu(m), (m) => prevoirCasque(m.profil)),
  a('perche', 'caserne', 'Glisser sur la perche', 'perche', '#e0a81e', [PERCHE.x, 2.1, PERCHE.z], [PERCHE.x - 0.3, PERCHE.z + 0.95], (m) => new Perche(m), (m) => prevoirCasque(m.profil)),
  a('camion', 'caserne', 'Partir en mission', 'camion', '#e0352b', [CAMION.x, 2.2, CAMION.z + 1.4], [CAMION.x + 1.75, CAMION.z + 1.6], (m) => new AuCamion(m), (m) => prevoirCasque(m.profil)),
]
