import { anneau, boule, calotte, capsule, deux, perle, serie, type Pieces } from '../personnages/formes'
import { chapeau } from '../personnages/chapeaux'
import { en } from '../personnages/soin'
import { enJournee, pendant, periode, type Activite } from './activites'
import { fabriquerAdulte, prevoirAdulte, type Adulte } from './adultes'

/* Maman : longs cheveux noirs, boucles d'oreilles dorées, haut élégant. */

const PEAU = '#8d5637'
const NOIR = '#1c1311'
const OR = '#f0c04a'

function coiffure(): Pieces {
  return [
    calotte(NOIR, [0.585, 0.615, 0.575], 1.66, 0.62), boule(NOIR, 0, -0.4, -0.38, [0.52, 0.84, 0.18]),
    ...deux((s) => [
      // Une raie sur le côté, et de longues mèches qui passent derrière les épaules : devant, les bras les traverseraient.
      boule(NOIR, s * 0.49, -0.2, -0.1, [0.135, 0.46, 0.21]), boule(NOIR, s * 0.3 + 0.03, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.55 }), capsule('#3a2822', 0.014, 0.3, { x: s * 0.605, y: -0.2, z: -0.02 }),
      // Ses créoles dorées
      ...en('or', [anneau(OR, 0.075, 0.013, { x: s * 0.575, y: -0.23, z: 0.13, ry: 0.5 * s }, Math.PI * 2, 18)]),
    ]),
  ]
}

/** `ete` : à la plage, en robe jaune et chapeau de soleil. */
const fiche = (ete: boolean): Adulte => ({
  echelle: 0.735, peau: PEAU, cheveux: { forme: 'longs', couleur: NOIR }, cils: true, carrure: 0.93,
  haut: { forme: 'pull', couleur: '#c9552f' }, bas: '#f1e2c8', chaussures: '#7c2f3a',
  tete: [...coiffure(), ...en('peau', [boule('#b8344a', 0, -0.322, 0.4, [0.068, 0.027, 0.022])]), ...(ete ? en('paille', chapeau({ forme: 'paille', couleur: '#c9552f' }, 'longs').pieces) : [])],
  corps: en('or', serie(11, (i) => (i - 5) * 0.26).map((a) => perle(OR, Math.sin(a) * 0.21, 0.27 - Math.cos(a) * 0.07, Math.cos(a) * 0.19 + 0.05, 0.026))),
  ...(ete && { haut: { forme: 'robe', couleur: '#f2b93c' }, bas: PEAU, chaussures: '#c9552f' }),
})
export const fabriquerMaman = (ete = false) => fabriquerAdulte(() => fiche(ete), 'maman' + ete)
/** Elle arrive bientôt : on la prépare petit à petit. */
export const prevoirMaman = () => prevoirAdulte('maman' + false, () => fiche(false))

export const ACTIVITES_MAMAN: Activite[] = [
  { id: 'maquillage', lieux: ['coiffeuse'], geste: 'maquiller', objets: ['rouge', 'miroir'], image: 'rouge', aide: { geste: 'maquiller', objets: ['rouge'] }, envie: (h) => (periode(h) === 'jour' && h < 20 ? (h < 10 ? 3 : 1) : 0), duree: [50, 90] },
  { id: 'sport', lieux: ['sport'], geste: 'gym', image: 'haltere', aide: { geste: 'gym' }, envie: enJournee(0.9) },
  { id: 'halteres', lieux: ['sport'], geste: 'halteres', objets: ['haltereD', 'haltereG'], image: 'haltere', aide: { geste: 'halteres', objets: ['haltereD', 'haltereG'] }, envie: enJournee(0.9) },
  { id: 'lecture', lieux: ['canape2', 'canape1'], geste: 'lire', objets: ['livre'], image: 'livre', envie: (h) => (periode(h) === 'jour' ? 1.2 : periode(h) === 'veillee' ? 1.5 : 0) },
  { id: 'telephone', lieux: ['entree'], geste: 'telephoner', objets: ['telephone'], image: 'telephone', envie: enJournee(1.1) },
  { id: 'tenue', lieux: ['penderie'], geste: 'choisir', objets: ['robe'], image: 'robe', aide: { geste: 'choisir', objets: ['robe'] }, envie: enJournee(0.8), duree: [40, 80] },
  { id: 'gateau', lieux: ['plan'], geste: 'melanger', objets: ['saladier', 'fouet'], image: 'gateau', aide: { geste: 'melanger', objets: ['saladier', 'fouet'] }, envie: (h) => (periode(h) === 'jour' ? (h > 14 && h < 17 ? 2.5 : 1) : 0) },
  { id: 'musique', lieux: ['canape2', 'canape1'], geste: 'musique', objets: ['casque'], image: 'casque', signe: 'note', envie: enJournee(1) },
  { id: 'etirements', lieux: ['fenetre'], geste: 'etirer', image: 'haltere', aide: { geste: 'etirer' }, envie: (h) => (periode(h) === 'jour' ? (h < 10 ? 2 : 0.8) : 0), duree: [40, 70] },
  { id: 'repas', lieux: ['table2'], geste: 'manger', objets: ['fourchette'], image: 'assiette', envie: pendant('matin', 'midi', 'diner') },
  { id: 'veillee', lieux: ['canape2', 'canape1'], geste: 'regarder', image: 'tele', envie: pendant('veillee', 'histoire') },
  { id: 'dodo', lieux: ['litMaman'], geste: 'dormir', objets: ['couetteRouge', 'paupieres'], image: 'lune', dort: true, signe: 'zzz', envie: pendant('nuit'), duree: [900, 900] },
]
