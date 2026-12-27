import { jouerGuitare, jouerMots, jouerPop, jouerRire, jouerSaut, jouerTape } from '../../ui/bruitages'
import type { Echange } from '../base/gens'
import type { ProcheId } from './proches'

/* Ce que l'enfant peut faire avec ceux qu'il croise. Pour en ajouter, une ligne suffit. */

const PARLER: Echange = { id: 'parler', image: 'parler', nom: 'Parler', duree: 4.5, distance: 1.1, eux: 'parler', enfant: 'ecouter', son: jouerMots, rythme: 1.3 }
const CALIN: Echange = { id: 'calin', image: 'calin', nom: 'Faire un câlin', duree: 4, distance: 0.98, eux: 'calinDebout', enfant: 'calin', signe: 'coeur', son: jouerRire }
const DANSER: Echange = { id: 'danser', image: 'danse', nom: 'Danser', duree: 6, distance: 1.2, eux: 'danser', enfant: 'danser', signe: 'note', son: () => jouerGuitare(), rythme: 0.8 }
const BISCUIT: Echange = { id: 'biscuit', image: 'biscuit', nom: 'Manger un biscuit', duree: 5, distance: 1.15, eux: 'boire', objetsEux: ['biscuit'], enfant: 'boire', objetsEnfant: ['biscuit'], signe: 'miette', son: () => jouerPop(), rythme: 2.4 }
const AVION: Echange = { id: 'avion', image: 'avion', nom: "Faire l'avion", duree: 6, distance: 1.1, eux: 'porter', enfant: 'avion', porte: 1.55, signe: 'etoile', son: () => jouerSaut(), rythme: 1.2 }
const GRIMACE: Echange = { id: 'grimace', image: 'grimace', nom: 'Faire une grimace', duree: 4, distance: 1.15, eux: 'grimace', objetsEux: ['langue'], enfant: 'rire', son: () => jouerRire(1.45), rythme: 1.4 }
const MAIN: Echange = { id: 'main', image: 'main', nom: 'Taper dans la main', duree: 3.4, distance: 0.98, eux: 'tapeMain', enfant: 'tapeMain', signe: 'etoile', son: () => jouerTape(), rythme: 1.1 }
const GUITARE: Echange = { id: 'guitare', image: 'guitare', nom: 'Écouter la guitare', duree: 8, distance: 1.25, eux: 'guitareDebout', objetsEux: ['guitareSeche'], enfant: 'danser', signe: 'note', son: () => jouerGuitare(), rythme: 0.75 }
const CHANTER: Echange = { id: 'chanter', image: 'chanter', nom: 'Chanter', duree: 7, distance: 1, eux: 'chanter', objetsEux: ['micro'], enfant: 'chanter', objetsEnfant: ['micro'], signe: 'note', son: jouerMots, rythme: 0.9 }

const DE_CHACUN: Record<ProcheId, Echange[]> = {
  corinne: [PARLER, CALIN, BISCUIT],
  sabine: [PARLER, CALIN, DANSER],
  tristan: [PARLER, MAIN, AVION, GRIMACE],
  papiGuitare: [PARLER, CALIN, GUITARE],
  fany: [PARLER, CALIN, CHANTER],
  cathy: [PARLER, CALIN, DANSER, BISCUIT],
  guy: [PARLER, CALIN, GRIMACE],
  maylis: [PARLER, MAIN],
  maitresse: [PARLER, MAIN],
}
export const echangesAvec = (id: ProcheId): Echange[] => DE_CHACUN[id]
/** Papa et Maman, à la plage. */
export const AVEC_PAPA: Echange[] = [CALIN, AVION, GRIMACE, MAIN]
export const AVEC_MAMAN: Echange[] = [CALIN, DANSER, BISCUIT, MAIN]
export const ENTRE_ENFANTS: Echange[] = [MAIN, DANSER, GRIMACE]
