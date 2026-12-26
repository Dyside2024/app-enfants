import { fonce } from '../../personnage/dessin'
import { anneau, boule, calotte, capsule, deux, perle, serie, surface, type Pieces } from '../personnages/formes'
import { BUSTE } from '../personnages/habits'
import { en } from '../personnages/soin'
import { entre, enJournee, pendant, periode, type Activite } from './activites'
import { barbeCourte, fabriquerAdulte } from './adultes'

/* Papa : cheveux bruns courts, barbe d'une semaine, chemise bleue. */

const PEAU = '#f0c5a2'
const BRUN = '#4d2e1c'

function coiffure(): Pieces {
  return [
    // Un dégradé : court sur les côtés, plus long dessus et coiffé vers le côté.
    calotte(fonce(BRUN, 0.1), [0.558, 0.578, 0.55], 1.72, 0.66), calotte(BRUN, [0.575, 0.625, 0.57], 1.3, 0.4),
    ...serie(6, (i) => boule(i % 2 ? '#5d3a25' : BRUN, -0.27 + i * 0.105, 0.47 + Math.sin(i * 0.62) * 0.05, 0.27 - Math.abs(i - 2) * 0.02, [0.12, 0.105, 0.2], { rz: -0.5, ry: 0.3 })),
  ]
}

export const fabriquerPapa = () =>
  fabriquerAdulte({
    echelle: 0.77, peau: PEAU, cheveux: { forme: 'courts', couleur: BRUN }, cils: false, carrure: 1.08,
    haut: { forme: 'pull', couleur: '#3f74ad' },
    // Sa chemise en jean : le col, la patte et ses boutons, une poche.
    corps: [
      ...deux((s) => [boule('#5b8fc4', s * 0.1, 0.32, 0.215, [0.1, 0.045, 0.05], { rz: s * 0.55, rx: 0.3 })]), boule('#3a6ca2', 0, -0.02, 0.045, [0.032, 0.36, 0.275]), ...[0.2, 0.08, -0.04, -0.16].map((y) => perle('#f1ead9', 0, y, surface(BUSTE, 0, y) + 0.018, 0.017)),
      boule('#3a6ca2', 0.17, 0.1, 0.232, [0.075, 0.07, 0.03], { ry: 0.55 }),
    ], bas: '#2f3d5c', chaussures: '#f4f1ea',
    tete: [...coiffure(), ...barbeCourte(PEAU, BRUN), ...deux((s) => [capsule('#8a5f43', 0.013, 0.09, { x: s * 0.06, y: -0.185, z: 0.488, rz: Math.PI / 2 + s * 0.2 })]), ...en('peau', [anneau('#4a2415', 0.1, 0.021, { y: -0.245, z: 0.485, rz: Math.PI + 0.45, rx: 0.25 }, Math.PI - 0.9)])],
  })

export const ACTIVITES_PAPA: Activite[] = [
  { id: 'cuisine', lieux: ['gaziniere'], geste: 'remuer', objets: ['cuillere'], image: 'casserole', aide: { geste: 'remuer', objets: ['cuillere'] }, envie: (h) => (periode(h) === 'jour' ? (h > 17.5 || (h > 11 && h < 12.5) ? 6 : 1) : 0) },
  { id: 'danseCuisine', lieux: ['gaziniere'], geste: 'danserCuisine', objets: ['cuillere'], image: 'casserole', aide: { geste: 'danserCuisine', objets: ['cuillere'] }, signe: 'note', envie: enJournee(0.7) },
  { id: 'guitare', lieux: ['canape1', 'canape2'], geste: 'guitare', objets: ['guitare'], image: 'guitare', aide: { geste: 'gratter' }, signe: 'note', envie: (h) => (periode(h) === 'jour' ? 1.8 : periode(h) === 'veillee' ? 0.6 : 0) },
  { id: 'bureau', lieux: ['bureau'], geste: 'clavier', image: 'ordinateur', aide: { geste: 'taper' }, envie: enJournee(1.6) },
  { id: 'cafe', lieux: ['cafe'], geste: 'boire', objets: ['tasse'], image: 'tasse', envie: (h) => (periode(h) === 'jour' && h < 17 ? 1 : 0), duree: [40, 80] },
  { id: 'lecture', lieux: ['canape1', 'canape2'], geste: 'lire', objets: ['livre'], image: 'livre', envie: (h) => (periode(h) === 'jour' ? 1 : periode(h) === 'veillee' ? 1.5 : 0) },
  { id: 'table', lieux: ['autourTable'], geste: 'mettreTable', objets: ['assiettes'], image: 'assiette', aide: { geste: 'mettreTable', objets: ['assiettes'] }, envie: (h) => (periode(h) === 'jour' ? (h > 18 || (h > 11.75 && h < 12.5) ? 5 : 0.3) : 0), duree: [35, 60] },
  { id: 'plantes', lieux: ['plante'], geste: 'arroser', objets: ['arrosoir'], image: 'arrosoir', aide: { geste: 'arroser', objets: ['arrosoir'] }, envie: enJournee(0.9), duree: [40, 70] },
  { id: 'vaisselle', lieux: ['evier'], geste: 'frotter', objets: ['eponge'], image: 'eponge', aide: { geste: 'frotter', objets: ['eponge'] }, envie: (h) => (periode(h) === 'jour' ? (entre(13.25, 14.5)(h) || entre(19.75, 20.25)(h) ? 4 : 0.6) : 0) },
  { id: 'repas', lieux: ['table4'], geste: 'manger', objets: ['fourchette'], image: 'assiette', envie: pendant('matin', 'midi', 'diner') },
  { id: 'histoire', lieux: ['tapis1'], geste: 'raconter', objets: ['livre'], image: 'livre', envie: pendant('histoire') },
  { id: 'tele', lieux: ['canape1', 'canape2'], geste: 'regarder', image: 'tele', envie: pendant('veillee') },
  { id: 'dodo', lieux: ['litPapa'], geste: 'dormir', objets: ['couetteRouge', 'paupieres'], image: 'lune', dort: true, signe: 'zzz', envie: pendant('nuit'), duree: [900, 900] },
]
