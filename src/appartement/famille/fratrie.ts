import type { Profil } from '../../stockage/db'
import { enJournee, pendant, periode, type Activite } from './activites'

/* Le frère ou la sœur : l'enfant qui ne joue pas en ce moment. Son dessin est celui de personnages/enfant.ts. */

/** Chacun a son lit, et n'en change jamais : les plus grands dorment en haut. Celui qui joue garde le sien. */
export function litsDe(joueur: Profil, autres: Profil[]): ('litHaut' | 'litBas')[] {
  const lit = (p: Profil) => (p.niveau === 'cp' ? 'litHaut' : 'litBas')
  const autre = (l: string) => (l === 'litHaut' ? 'litBas' : 'litHaut')
  if (autres.length < 2) return autres.map(() => autre(lit(joueur)))
  const premier = lit(autres[0])
  return [premier, autre(premier)]
}

/** `rang` : le premier autre enfant, puis le suivant (chacun a sa chaise et son lit). */
export function activitesEnfant(profil: Profil, rang: number, lit: 'litHaut' | 'litBas'): Activite[] {
  const grand = profil.niveau === 'cp'
  const chaise = (['table3', 'table4'] as const)[rang] ?? 'table4'
  return [
    { id: 'joue', lieux: ['coffre'], geste: 'jouerSol', objets: ['voiture'], image: 'voiture', envie: enJournee(1.5) },
    { id: 'lecture', lieux: ['tapis1', 'tapis2'], geste: 'lire', objets: ['livre'], image: 'livre', envie: enJournee(1.2) },
    { id: 'dessin', lieux: ['dessin'], geste: 'dessiner', objets: ['crayon'], image: 'crayon', envie: enJournee(1.4) },
    { id: 'piscine', lieux: ['piscine'], geste: 'sauterBalles', image: 'balles', envie: enJournee(1.5), duree: [40, 80] },
    { id: 'danse', lieux: ['danse1'], geste: 'danser', image: 'danse', signe: 'note', envie: enJournee(0.7), duree: [30, 60] },
    { id: 'repas', lieux: [chaise], geste: 'manger', objets: ['fourchette'], image: 'assiette', envie: pendant('matin', 'midi', 'diner') },
    { id: 'histoire', lieux: ['tapis2'], geste: 'ecouterAssis', image: 'livre', envie: pendant('histoire') },
    { id: 'dodo', lieux: [lit], geste: 'dormir', objets: [grand ? 'couetteRose' : 'couetteBleue', 'paupieres'], image: 'lune', dort: true, signe: 'zzz', envie: (h) => (periode(h) === 'nuit' || periode(h) === 'veillee' ? 60 : 0), duree: [900, 900] },
  ]
}
