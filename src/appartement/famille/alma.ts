import { periode, type Activite } from './activites'
import { Chat } from './chat'

/* Alma, la chatte rousse de 6 mois. Elle vit à toute heure, même la nuit. */

export const fabriquerAlma = () => new Chat()

const deJour = (force: number) => (h: number) => (h > 8 && h < 18 ? force : 0)

export const ACTIVITES_ALMA: Activite[] = [
  { id: 'sieste', lieux: ['coussin', 'arbreHaut', 'litDesParents'], geste: 'dormir', image: 'lune', signe: 'zzz', dort: true, envie: (h) => (periode(h) === 'nuit' ? 1 : 1.6) },
  { id: 'soleil', lieux: ['soleil'], geste: 'dormir', image: 'soleil', signe: 'zzz', dort: true, envie: deJour(1) },
  { id: 'joue', lieux: ['soleil', 'bordPiscine'], geste: 'jouer', image: 'balle', duree: [30, 60] },
  { id: 'promenade', lieux: [], geste: '', bouge: 'promenade', image: 'patte', duree: [40, 80], envie: () => 1.4 },
  { id: 'suivre', lieux: [], geste: 'assise', bouge: 'suivre', image: 'patte', duree: [40, 80], envie: () => 1.4 },
  { id: 'balle', lieux: [], geste: 'guetter', bouge: 'balle', image: 'balle', duree: [30, 50], envie: () => 1.3 },
  { id: 'fenetre', lieux: ['rebord'], geste: 'assise', image: 'oiseau', envie: () => 1.2 },
  { id: 'carton', lieux: ['carton'], geste: 'cachee', image: 'carton', duree: [40, 90] },
  { id: 'griffoir', lieux: ['griffoir'], geste: 'griffer', image: 'patte', duree: [20, 35] },
  { id: 'toilette', lieux: ['soleil', 'coussin', 'arbreBas', 'teleHaut'], geste: 'laver', image: 'patte', duree: [30, 60] },
  { id: 'perchoir', lieux: ['teleHaut', 'arbreBas', 'planHaut'], geste: 'assise', image: 'patte', duree: [40, 80] },
  { id: 'repas', lieux: ['gamelle'], geste: 'manger', image: 'gamelle', duree: [20, 35], envie: (h) => (periode(h) === 'matin' || periode(h) === 'diner' ? 3 : 0.5) },
]
