import type { Quete } from '../base/quetes'
import type { ImageId } from '../images'

/*
 * Les quêtes de Dieppe : la même liste pour Chloé et pour Liam. Un objet à rapporter, ou un jeu à faire pour quelqu'un.
 * Elles donnent des cadeaux au même rythme que partout ailleurs (base/quetes.ts).
 */
export const QUETES_DIEPPE: Quete[] = [
  { id: 'd-poisson-fany', lieu: 'chalutier', objet: 'poisson', prise: [30.2, 0.1, 13.5], pour: 'fany' },
  { id: 'd-concert', jeu: 'concert', pour: 'papi' },
  { id: 'd-bonnet', lieu: 'maisonDieppe', objet: 'bonnet', prise: [4.9, 0.1, 9.8], pour: 'pecheur' },
  { id: 'd-phare', jeu: 'phare', pour: 'gardienne' },
  { id: 'd-coquillage-fany', lieu: 'plageGalets', objet: 'coquillage', prise: [44, -0.42, 9], pour: 'fany' },
  { id: 'd-tri', jeu: 'tri', pour: 'poissonniere' },
  { id: 'd-crepes-maman', lieu: 'maisonDieppe', objet: 'crepe', prise: [8, 0.1, 10.4], pour: 'maman' },
  { id: 'd-peche', jeu: 'peche', pour: 'pecheur' },
  { id: 'd-etoile', lieu: 'plageGalets', objet: 'etoileMer', prise: [48.8, -0.2, 10.6], pour: 'papi' },
  { id: 'd-crepes', jeu: 'crepes', pour: 'fany' },
  { id: 'd-crabe', lieu: 'plageGalets', objet: 'crabe', prise: [41.2, -0.05, 11.6], pour: 'poissonniere' },
  { id: 'd-chalutier', jeu: 'chalutier', pour: 'pecheur' },
  { id: 'd-longuevue', lieu: 'maisonDieppe', objet: 'longueVue', prise: [3.2, 0.1, 10.9], pour: 'gardienne' },
  { id: 'd-cerfvolant', jeu: 'cerfVolant', pour: 'papa' },
  { id: 'd-bouee', lieu: 'pharePort', objet: 'bouee', prise: [37.4, 0.1, 5.6], pour: 'pecheur' },
  { id: 'd-ricochets', jeu: 'ricochets', pour: 'papi' },
  { id: 'd-ballon', lieu: 'plageGalets', objet: 'ballonPlage', prise: [41.4, 0.1, 19.6], pour: 'papa' },
  { id: 'd-galets', jeu: 'galets', pour: 'maman' },
  { id: 'd-poisson-phare', lieu: 'chalutier', objet: 'poisson', prise: [25.9, 0.1, 15.9], pour: 'gardienne' },
  { id: 'd-crepe-pecheur', lieu: 'maisonDieppe', objet: 'crepe', prise: [8, 0.1, 10.4], pour: 'pecheur' },
]
/** L'image de l'endroit où se fait chaque jeu. */
export const LIEUX_JEUX: Record<string, ImageId> = { concert: 'maisonDieppe', crepes: 'maisonDieppe', peche: 'chalutier', chalutier: 'chalutier', tri: 'chalutier', phare: 'pharePort', ricochets: 'plageGalets', galets: 'plageGalets', cerfVolant: 'plageGalets' }
