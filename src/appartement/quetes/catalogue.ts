import type { ImageId } from '../famille/images'
import type { Jeu } from '../famille/jeux'
import { BASSIN } from '../jouets/balles'
import { TABLE, type CoinId } from '../plan'

/*
 * Toutes les quêtes. Chacune tient en une ou deux actions et se comprend avec des images : Liam ne lit pas.
 * Pour en ajouter une : une ligne ici, la forme de l'objet dans formes.ts et ses images dans famille/images.ts.
 */

export type Qui = 'papa' | 'maman' | 'alma' | 'enfant'

/** Des choses éparpillées à ramasser ; elles s'envolent vers leur place. */
export interface Tas {
  formes: string[]
  places: [x: number, z: number][]
  /** L'image de l'endroit où elles vont, et cet endroit ; sans endroit, elles montent au ciel. */
  image: ImageId
  vers?: { x: number; y: number; z: number }
}

export interface Quete {
  id: string
  /** Sans image : celle du coin. */
  image?: ImageId
  /** Pour qui, ou avec qui. */
  qui?: Qui
  /** L'objet à rapporter : perdu par terre, ou confié par `de`. */
  objet?: string
  de?: Qui
  /** Ce que la personne fait avec, quand on le lui rend. */
  merci?: Pick<Jeu, 'eux' | 'objetsEux' | 'enfant' | 'signe' | 'son' | 'rythme'>
  /** Un jeu à choisir avec la personne (famille/jeux.ts). */
  jeu?: string
  tas?: Tas
  /** Se servir d'une chose de la maison ou d'un jouet, tant de fois. « lampe » : n'importe laquelle. */
  chose?: string
  fois?: number
  /** Faire quelque chose soi-même dans un coin. */
  coin?: CoinId
  /** Le temps à y rester, en secondes, si ce n'est pas un petit moment. */
  duree?: number
  /** Pas quand Papa et Maman dorment. */
  eveilles?: boolean
  /** Seulement si ce cadeau est déjà gagné. */
  si?: string
  /** Le cadeau qui lui ressemble (verrous.ts) ; ensuite, elle donne comme les autres. */
  cadeau?: string
}

const COEUR = { enfant: 'rire', signe: 'coeur', son: 'pop', rythme: 1.4 } as const

/** Les jouets par terre dans la chambre des enfants, et le coffre. */
const CHAMBRE: Tas['places'] = [[11.5, 1.7], [11.2, 3.6], [12.3, 5.7], [10.5, 5.9], [11.6, 6.2]]
export const COFFRE = { x: 9.85, y: 0.55, z: 2.9 }

export const QUETES: Quete[] = [
  // Retrouver un objet et le rapporter
  { id: 'mediator', image: 'mediator', qui: 'papa', objet: 'mediator', cadeau: 'geste:musique', merci: { eux: 'guitareDebout', objetsEux: ['guitare'], enfant: 'danser', signe: 'note', son: 'guitare', rythme: 0.8 } },
  { id: 'pelote', image: 'pelote', qui: 'alma', objet: 'pelote', cadeau: 'geste:lumiere', merci: { eux: 'jouer', enfant: 'rire', signe: 'coeur', son: 'ronron', rythme: 1.6 } },
  { id: 'gourde', image: 'gourde', qui: 'maman', objet: 'gourde', cadeau: 'geste:sport', merci: { eux: 'gym', enfant: 'danser', signe: 'etoile', son: 'pop', rythme: 1 } },
  { id: 'nounours', image: 'nounours', qui: 'enfant', objet: 'nounours', merci: { eux: 'calin', enfant: 'rire', signe: 'coeur', son: 'rire', rythme: 1.6 } },
  { id: 'tasse', image: 'tasse', qui: 'papa', objet: 'tasse', merci: { ...COEUR, eux: 'boire', objetsEux: ['tasse'] } },
  { id: 'telephone', image: 'telephone', qui: 'maman', objet: 'telephone', merci: { ...COEUR, eux: 'telephoner', objetsEux: ['telephone'], enfant: 'ecouter' } },
  { id: 'livre', image: 'livre', qui: 'maman', objet: 'livre', merci: { ...COEUR, eux: 'raconter', objetsEux: ['livre'], enfant: 'ecouter' } },
  { id: 'arrosoir', image: 'arrosoir', qui: 'papa', objet: 'arrosoir', merci: { ...COEUR, eux: 'arroser', objetsEux: ['arrosoir'], signe: 'etoile' } },
  { id: 'rouge', image: 'rouge', qui: 'maman', objet: 'rouge', merci: { ...COEUR, eux: 'maquiller', objetsEux: ['rouge', 'miroir'] } },
  { id: 'casque', image: 'casque', qui: 'maman', objet: 'casque', merci: { ...COEUR, eux: 'danser', objetsEux: ['casque'], enfant: 'danser', signe: 'note' } },
  { id: 'cles', image: 'cles', qui: 'papa', objet: 'cles', merci: { ...COEUR, eux: 'brasHaut', enfant: 'brasHaut', signe: 'etoile' } },
  { id: 'souris', image: 'souris', qui: 'alma', objet: 'souris', merci: { eux: 'attraper', enfant: 'rire', signe: 'etoile', son: 'miaou', rythme: 1.7 } },
  { id: 'crayon', image: 'crayon', qui: 'enfant', objet: 'crayon', merci: { eux: 'tapeMain', enfant: 'tapeMain', signe: 'etoile', son: 'tape', rythme: 1.1 } },
  { id: 'parapluie', image: 'parapluie', qui: 'maman', objet: 'parapluie', merci: { ...COEUR, eux: 'danser', enfant: 'danser' } },
  { id: 'appareil', image: 'appareil', qui: 'papa', objet: 'appareil', merci: { eux: 'photo', objetsEux: ['appareil'], enfant: 'grimace', signe: 'etoile', son: 'pop', rythme: 1.2 } },
  { id: 'voiture', image: 'voiture', qui: 'enfant', objet: 'voiture', merci: { ...COEUR, eux: 'danser', enfant: 'danser', son: 'rire' } },
  { id: 'sardine', image: 'sardine', qui: 'alma', objet: 'sardine', merci: { eux: 'manger', enfant: 'rire', signe: 'coeur', son: 'ronron', rythme: 1.6 } },
  // Porter quelque chose de l'un à l'autre
  { id: 'bouquet', image: 'bouquet', de: 'papa', qui: 'maman', objet: 'bouquet', merci: { ...COEUR, eux: 'calinBaisse', enfant: 'calin' } },
  { id: 'biscuit', image: 'biscuit', de: 'maman', qui: 'enfant', objet: 'biscuit', merci: { ...COEUR, eux: 'croquer', enfant: 'croquer' } },
  { id: 'dessin', image: 'dessin', de: 'enfant', qui: 'papa', objet: 'dessin', merci: { ...COEUR, eux: 'brasHaut', enfant: 'danser' } },
  { id: 'lettre', image: 'lettre', de: 'maman', qui: 'papa', objet: 'lettre', merci: { ...COEUR, eux: 'danser', enfant: 'danser' } },
  { id: 'gouter', image: 'pomme', de: 'papa', qui: 'enfant', objet: 'pomme', merci: { ...COEUR, eux: 'croquer', enfant: 'rire' } },
  { id: 'bracelet', image: 'bracelet', de: 'enfant', qui: 'maman', objet: 'bracelet', merci: { ...COEUR, eux: 'calinBaisse', enfant: 'calin' } },
  { id: 'gateau', image: 'gateau', de: 'maman', qui: 'papa', objet: 'gateau', merci: { ...COEUR, eux: 'croquer', enfant: 'rire' } },
  // Jouer avec quelqu'un
  { id: 'nourrir', image: 'gamelle', qui: 'alma', jeu: 'nourrir' },
  { id: 'brosser', image: 'brosse', qui: 'alma', jeu: 'brosser' },
  { id: 'plumeau', image: 'plumeau', qui: 'alma', jeu: 'plumeau' },
  { id: 'caresser', image: 'caresse', qui: 'alma', jeu: 'caresser' },
  { id: 'avion', image: 'avion', qui: 'papa', jeu: 'avion' },
  { id: 'calinPapa', image: 'calin', qui: 'papa', jeu: 'calin' },
  { id: 'calinMaman', image: 'calin', qui: 'maman', jeu: 'calin' },
  { id: 'main', image: 'main', qui: 'enfant', jeu: 'main' },
  { id: 'danser', image: 'danse', qui: 'enfant', jeu: 'danser' },
  { id: 'balle', image: 'balle', qui: 'enfant', jeu: 'balle' },
  { id: 'grimace', image: 'grimace', qui: 'enfant', jeu: 'grimace' },
  { id: 'cache', image: 'cacher', qui: 'enfant', jeu: 'cache' },
  { id: 'musique', image: 'guitare', qui: 'papa', jeu: 'musique', si: 'geste:musique' },
  { id: 'lumiere', image: 'lumiere', qui: 'alma', jeu: 'lumiere', si: 'geste:lumiere' },
  { id: 'sport', image: 'haltere', qui: 'maman', jeu: 'sport', si: 'geste:sport' },
  // Ramasser
  { id: 'ranger', image: 'canard', tas: { formes: ['canard', 'anneaux', 'fusee', 'cubeA', 'ballePois'], places: CHAMBRE, image: 'coffre', vers: COFFRE } },
  { id: 'chaussettes', image: 'chaussette', tas: { formes: ['chaussetteA', 'chaussetteB', 'chaussetteC', 'chaussetteA', 'chaussetteB'], places: [[11.2, 3.6], [10.5, 5.9], [12.4, 8.6], [8.4, 8.6], [7.7, 4.6]], image: 'laveLinge', vers: { x: 6.8, y: 0.5, z: 0.62 } } },
  { id: 'fruits', image: 'pomme', tas: { formes: ['pomme', 'banane', 'orange', 'poire'], places: [[7.7, 4.6], [7.7, 1.4], [3.5, 2.1], [3.3, 4.4]], image: 'fruits', vers: { x: TABLE.x, y: 0.95, z: TABLE.z } } },
  { id: 'echappees', image: 'balleBlanche', tas: { formes: ['balleBlanche', 'balleBeige', 'balleBlanche', 'balleBeige', 'balleBlanche'], places: [[8.4, 8.6], [10.5, 5.9], [11.6, 6.2], [11.2, 3.6], [11.7, 1.9]], image: 'balles', vers: { x: BASSIN.x, y: 0.6, z: BASSIN.z } } },
  { id: 'etoiles', image: 'etoile', tas: { formes: ['etoile', 'etoile', 'etoile', 'etoile', 'etoile'], places: [[3.3, 4.4], [7.7, 4.6], [4.7, 10.2], [8.4, 8.6], [11.2, 5.9]], image: 'lune' } },
  { id: 'albums', image: 'livre', tas: { formes: ['livreRouge', 'livreBleu', 'livreVert', 'livreRose', 'livre'], places: [[11.5, 1.7], [11.2, 3.6], [12.3, 5.7], [10.5, 5.9], [8.4, 8.6]], image: 'etagere', vers: { x: 13, y: 0.6, z: 4.8 } } },
  { id: 'provisions', image: 'provisions', tas: { formes: ['lait', 'fromage', 'carotte', 'oeuf'], places: [[7.7, 1.4], [7.7, 4.6], [3.5, 2.1], [8.4, 8.6]], image: 'frigo', vers: { x: 8.42, y: 1, z: 5.92 } } },
  // Se servir de la maison
  { id: 'cubes', image: 'cubes', chose: 'cubes', fois: 5 },
  { id: 'ballon', image: 'ballon', chose: 'ballon', fois: 3 },
  { id: 'mains', image: 'robinet', chose: 'lavabo' },
  { id: 'clochette', image: 'clochette', chose: 'clochette', eveilles: true },
  { id: 'lampe', image: 'lampe', chose: 'lampe' },
  { id: 'tele', image: 'tele', chose: 'tele' },
  { id: 'frigo', image: 'frigo', chose: 'frigo' },
  { id: 'verre', image: 'verre', chose: 'evier' },
  { id: 'train', image: 'train', chose: 'train', si: 'jouet:train' },
  // Faire quelque chose soi-même
  { id: 'sauter', coin: 'sauter' },
  { id: 'dents', coin: 'dents', duree: 10 },
  { id: 'bain', coin: 'bain' },
  { id: 'piscine', coin: 'balles' },
  { id: 'sieste', coin: 'lit' },
  { id: 'fenetre', coin: 'fenetre' },
]

/** De quelle sorte elle est : on n'en fait jamais deux pareilles de suite. */
export const sorteDe = (q: Quete) => (q.jeu ? 'jeu' : q.tas ? 'tas' : q.chose ? 'chose' : q.coin ? 'coin' : q.de ? 'de' : 'objet')
/** Combien d'actions à compter avec des points. */
export const totalDe = (q: Quete) => q.tas?.places.length ?? (q.fois && q.fois > 1 ? q.fois : 0)

/** Où les objets perdus se trouvent : par terre, au milieu du passage, jamais derrière un meuble. */
export const CACHETTES: [x: number, z: number][] = [
  [3.5, 2.1], [1.4, 5.9], [3.3, 4.4], [7.7, 1.4], [7.7, 4.6], [4.7, 10.2], [6.9, 9.9], [8.4, 8.6], [10.4, 13.9], [12.4, 8.6], [12.2, 10.2], [12.3, 12.9], [12.9, 17], [12.9, 20.2], [11.2, 5.9], [11.7, 0.6],
]
