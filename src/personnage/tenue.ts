import type { Profil } from '../stockage/db'

/** Un choix dans un rayon de la garde-robe : une forme et sa couleur. */
export interface Choix {
  forme: string
  couleur: string
}

export type Rayon = 'deguisement' | 'haut' | 'bas' | 'pieds' | 'tete' | 'yeux' | 'plus' | 'cheveux'

/** Tout ce que porte un enfant, rayon par rayon, et la couleur de sa peau. */
export type Tenue = Record<Rayon, Choix> & { peau: string }

interface Forme {
  id: string
  nom: string
  /** Couleur mise quand on choisit cette forme pour la première fois (déguisements). */
  couleur?: string
}

export interface FicheRayon {
  id: Rayon
  nom: string
  icone: string
  formes: Forme[]
}

/** La garde-robe. Une forme ajoutée ici doit être dessinée dans dessin.ts. */
const RAYONS: FicheRayon[] = [
  {
    id: 'deguisement', nom: 'Déguisements', icone: '🎭',
    formes: [
      { id: 'rien', nom: 'Sans déguisement' },
      { id: 'heros', nom: 'Super-héros', couleur: '#3a8ee6' },
      { id: 'princesse', nom: 'Princesse', couleur: '#f08ab8' },
      { id: 'dino', nom: 'Dinosaure', couleur: '#5fae6f' },
      { id: 'licorne', nom: 'Licorne', couleur: '#c48af0' },
      { id: 'lion', nom: 'Lion', couleur: '#f2b13c' },
      { id: 'pirate', nom: 'Pirate', couleur: '#d8402f' },
      { id: 'astronaute', nom: 'Astronaute', couleur: '#f0803c' },
      { id: 'pompier', nom: 'Pompier', couleur: '#d8402f' },
      { id: 'chevalier', nom: 'Chevalier', couleur: '#3a8ee6' },
      { id: 'magicien', nom: 'Magicien', couleur: '#6a55c9' },
      { id: 'fee', nom: 'Fée', couleur: '#7fd6b0' },
      { id: 'robot', nom: 'Robot', couleur: '#3a8ee6' },
      { id: 'noel', nom: 'Père Noël', couleur: '#d8402f' },
      { id: 'panda', nom: 'Panda', couleur: '#2d2a3e' },
      { id: 'renard', nom: 'Renard', couleur: '#f0803c' },
      { id: 'requin', nom: 'Requin', couleur: '#5b93c4' },
      { id: 'cuisinier', nom: 'Cuisinier', couleur: '#d8402f' },
      { id: 'pecheur', nom: 'Pêcheur en ciré', couleur: '#ffc531' },
      { id: 'sirene', nom: 'Sirène', couleur: '#2fb3a6' },
      { id: 'glaces', nom: 'Reine des glaces', couleur: '#7cc7ee' },
      { id: 'ninja', nom: 'Ninja', couleur: '#34465f' },
      { id: 'aviateur', nom: 'Aviateur', couleur: '#8a5a36' },
    ],
  },
  {
    id: 'haut', nom: 'Hauts et robes', icone: '👕',
    formes: [
      { id: 'pull', nom: 'Pull' },
      { id: 'rayures', nom: 'Pull rayé' },
      { id: 'pois', nom: 'Pull à pois' },
      { id: 'capuche', nom: 'Sweat à capuche' },
      { id: 'tshirt', nom: 'T-shirt' },
      { id: 'etoile', nom: 'T-shirt étoile' },
      { id: 'coeur', nom: 'T-shirt cœur' },
      { id: 'dinosaure', nom: 'T-shirt dinosaure' },
      { id: 'foot', nom: 'Maillot de foot' },
      { id: 'veste', nom: 'Veste' },
      { id: 'mariniere', nom: 'Marinière', couleur: '#2c4f9e' },
      { id: 'arcenciel', nom: 'Pull arc-en-ciel' },
      { id: 'planetes', nom: 'Pull planètes', couleur: '#34465f' },
      { id: 'flocons', nom: 'Pull à flocons', couleur: '#d8402f' },
      { id: 'doudoune', nom: 'Doudoune' },
      { id: 'robe', nom: 'Robe' },
      { id: 'robepois', nom: 'Robe à pois' },
    ],
  },
  {
    id: 'bas', nom: 'Pantalons et jupes', icone: '👖',
    formes: [
      { id: 'pantalon', nom: 'Pantalon' },
      { id: 'jogging', nom: 'Jogging' },
      { id: 'short', nom: 'Short' },
      { id: 'jupe', nom: 'Jupe' },
      { id: 'collant', nom: 'Collant rayé' },
      { id: 'salopette', nom: 'Salopette' },
      { id: 'jean', nom: 'Jean à revers', couleur: '#3f6ea8' },
      { id: 'etoiles', nom: 'Pantalon à étoiles', couleur: '#8e6cef' },
      { id: 'tutu', nom: 'Tutu', couleur: '#f6b3cd' },
      { id: 'cargo', nom: 'Pantalon à poches', couleur: '#7d8a4f' },
    ],
  },
  {
    id: 'pieds', nom: 'Chaussures', icone: '👟',
    formes: [
      { id: 'chaussons', nom: 'Chaussures simples' },
      { id: 'baskets', nom: 'Baskets' },
      { id: 'bottes', nom: 'Bottes' },
      { id: 'ballerines', nom: 'Ballerines' },
      { id: 'lapins', nom: 'Chaussons lapin' },
      { id: 'lumineuses', nom: 'Baskets lumineuses' },
      { id: 'rollers', nom: 'Rollers' },
      { id: 'neige', nom: 'Bottes de neige' },
      { id: 'chatons', nom: 'Chaussons chaton', couleur: '#f0a45c' },
      { id: 'dinos', nom: 'Chaussons dinosaure', couleur: '#5fae6f' },
    ],
  },
  {
    id: 'tete', nom: 'Chapeaux', icone: '🧢',
    formes: [
      { id: 'rien', nom: 'Rien sur la tête' },
      { id: 'barrette', nom: 'Barrette étoile' },
      { id: 'noeud', nom: 'Nœud' },
      { id: 'fleurs', nom: 'Couronne de fleurs' },
      { id: 'oreilles', nom: 'Oreilles de chat' },
      { id: 'casquette', nom: 'Casquette' },
      { id: 'envers', nom: "Casquette à l'envers" },
      { id: 'bonnet', nom: 'Bonnet' },
      { id: 'police', nom: 'Casquette de policier' },
      { id: 'cowboy', nom: 'Chapeau de cow-boy' },
      { id: 'paille', nom: 'Chapeau de soleil' },
      { id: 'couronne', nom: 'Couronne' },
      { id: 'casque', nom: 'Casque à musique' },
      { id: 'fete', nom: 'Chapeau de fête' },
    ],
  },
  {
    id: 'yeux', nom: 'Lunettes', icone: '👓',
    formes: [
      { id: 'rien', nom: 'Sans lunettes' },
      { id: 'rondes', nom: 'Lunettes rondes' },
      { id: 'carrees', nom: 'Lunettes carrées' },
      { id: 'soleil', nom: 'Lunettes de soleil' },
      { id: 'etoiles', nom: 'Lunettes étoiles' },
      { id: 'coeurs', nom: 'Lunettes cœurs' },
    ],
  },
  {
    id: 'plus', nom: 'Accessoires', icone: '🎒',
    formes: [
      { id: 'rien', nom: 'Sans accessoire' },
      { id: 'echarpe', nom: 'Écharpe' },
      { id: 'cape', nom: 'Cape' },
      { id: 'sac', nom: 'Sac à dos' },
      { id: 'ailes', nom: 'Ailes de papillon' },
      { id: 'fusees', nom: 'Fusées dans le dos', couleur: '#d8402f' },
      { id: 'papillon', nom: 'Nœud papillon' },
      { id: 'collier', nom: 'Collier de perles' },
      { id: 'medaille', nom: 'Médaille' },
    ],
  },
  {
    id: 'cheveux', nom: 'Cheveux', icone: '💇',
    formes: [
      { id: 'boucles', nom: 'Boucles' },
      { id: 'courts', nom: 'Cheveux courts' },
      { id: 'rase', nom: 'Cheveux très courts' },
      { id: 'bouclettes', nom: 'Boucles courtes' },
      { id: 'brosse', nom: 'Coupe en brosse' },
      { id: 'raie', nom: 'Raie sur le côté' },
      { id: 'epis', nom: 'Cheveux en épis' },
      { id: 'crete', nom: 'Crête' },
      { id: 'carre', nom: 'Carré' },
      { id: 'longs', nom: 'Cheveux longs' },
      { id: 'tresses', nom: 'Tresses' },
      { id: 'couettes', nom: 'Couettes' },
      { id: 'chignon', nom: 'Chignon' },
      { id: 'afro', nom: 'Grande coupe afro' },
      { id: 'macarons', nom: 'Deux petits chignons' },
      { id: 'queue', nom: 'Queue de cheval' },
      { id: 'perles', nom: 'Nattes à perles' },
      { id: 'houppe', nom: 'Houppette' },
      { id: 'locks', nom: 'Petites locks' },
      { id: 'eclair', nom: 'Coupe éclair' },
      { id: 'miniafro', nom: 'Petite coupe afro' },
    ],
  },
]

/** Ce que les parents ont retiré de la garde-robe d'un enfant. */
const RETIRES: Record<string, Partial<Record<Rayon, { nom?: string; formes: string[] }>>> = {
  // Les coupes et les chapeaux de garçon, le robot et les fusées sont pour Liam.
  chloe: {
    deguisement: { formes: ['robot', 'ninja', 'aviateur'] }, bas: { formes: ['cargo'] }, pieds: { formes: ['dinos'] }, plus: { formes: ['fusees'] },
    tete: { formes: ['envers', 'police', 'cowboy'] }, cheveux: { formes: ['courts', 'rase', 'bouclettes', 'brosse', 'raie', 'epis', 'crete', 'houppe', 'locks', 'eclair', 'miniafro'] },
  },
  liam: {
    cheveux: { formes: ['boucles', 'carre', 'longs', 'tresses', 'couettes', 'chignon', 'afro', 'macarons', 'queue', 'perles'] },
    tete: { formes: ['barrette', 'noeud', 'fleurs', 'oreilles', 'paille'] },
    haut: { nom: 'Hauts', formes: ['robe', 'robepois'] }, bas: { nom: 'Pantalons', formes: ['jupe', 'tutu'] },
    deguisement: { formes: ['princesse', 'fee', 'sirene', 'glaces'] }, plus: { formes: ['ailes', 'collier'] }, pieds: { formes: ['ballerines', 'chatons'] },
  },
}

/** Les rayons de la garde-robe d'un enfant. */
export function rayonsDe(profil: Profil): FicheRayon[] {
  return RAYONS.map((r) => {
    const retire = RETIRES[profil.id]?.[r.id]
    return retire ? { ...r, nom: retire.nom ?? r.nom, formes: r.formes.filter((f) => !retire.formes.includes(f.id)) } : r
  })
}

/** Peut-il porter cette forme, une fois gagnée ? */
export const formeExiste = (profil: Profil, rayon: Rayon, forme: string) => !RETIRES[profil.id]?.[rayon]?.formes.includes(forme)

export const COULEURS_HABITS = [
  '#e85d9e', '#f6b3cd', '#d8402f', '#f0803c', '#f2c14e', '#8fcf6a', '#2f8f7a',
  '#7cc7ee', '#3a8ee6', '#34465f', '#8e6cef', '#8a5a36', '#fbf6ec', '#2d2a3e',
]

export const COULEURS_CHEVEUX = ['#1c120d', '#2e1a12', '#6b3f22', '#b5672e', '#e4c27a', '#e85d9e', '#8e6cef', '#3a8ee6', '#2fb380']

export const COULEURS_PEAU = ['#f3d0b4', '#e2ae84', '#c98d62', '#a06a44', '#7a4a2e', '#5c3823']

const c = (forme: string, couleur: string): Choix => ({ forme, couleur })

/** La tenue de Chloé et celle de Liam tant qu'ils n'ont rien changé (celles du logo). */
const TENUES_DE_DEPART: Record<string, Tenue> = {
  chloe: {
    deguisement: c('rien', '#3a8ee6'), haut: c('pull', '#e85d9e'), bas: c('pantalon', '#34465f'), pieds: c('chaussons', '#f2c14e'),
    tete: c('barrette', '#f2c14e'), yeux: c('rondes', '#1f6e78'), plus: c('rien', '#f2c14e'), cheveux: c('boucles', '#1c120d'), peau: '#c98d62',
  },
  liam: {
    deguisement: c('rien', '#5fae6f'), haut: c('pull', '#2f8f7a'), bas: c('pantalon', '#4a6a8f'), pieds: c('chaussons', '#f2c14e'),
    tete: c('rien', '#d8402f'), yeux: c('rien', '#2d2a3e'), plus: c('rien', '#f2c14e'), cheveux: c('courts', '#2e1a12'), peau: '#c98d62',
  },
}

/** Chloé et Liam gardent leur peau ; un enfant ajouté par les parents choisit la sienne. */
export const peauAuChoix = (profil: Profil) => !(profil.id in TENUES_DE_DEPART)

const HEX = /^#[0-9a-f]{6}$/i

/** La tenue d'un enfant, complète et sûre (ce qui manque ou n'existe pas prend la valeur de départ). */
export function tenueDe(profil: Profil): Tenue {
  const depart = TENUES_DE_DEPART[profil.id] ?? {
    ...TENUES_DE_DEPART.liam, haut: c('pull', profil.couleur), cheveux: c('courts', '#6b3f22'), peau: '#e2ae84',
  }
  const t = { ...depart, peau: HEX.test(profil.tenue?.peau ?? '') ? profil.tenue!.peau! : depart.peau }
  for (const r of rayonsDe(profil)) {
    const voulu = profil.tenue?.[r.id]
    if (!voulu || !HEX.test(voulu.couleur)) continue
    // Une forme retirée laisse sa couleur à celle de départ : des cheveux roses restent roses.
    t[r.id] = r.formes.some((f) => f.id === voulu.forme) ? voulu : { ...depart[r.id], couleur: voulu.couleur }
  }
  return t
}

/** Change un rayon. Un vêtement choisi fait enlever le déguisement, qui le cacherait. */
export function habiller(tenue: Tenue, rayon: Rayon, choix: Choix): Tenue {
  const suite = { ...tenue, [rayon]: choix }
  const cache: Rayon[] = ['haut', 'bas', 'pieds', 'tete', 'plus']
  if (cache.includes(rayon)) suite.deguisement = { ...tenue.deguisement, forme: 'rien' }
  return suite
}

const auHasard = <T,>(liste: T[]): T => liste[Math.floor(Math.random() * liste.length)]

/** Une tenue surprise : les vêtements changent, pas la coiffure ni les lunettes de l'enfant. */
export function tenueSurprise(profil: Profil, tenue: Tenue, ouverte: (r: Rayon, forme: string) => boolean): Tenue {
  const t = { ...tenue }
  for (const r of rayonsDe(profil)) {
    if (r.id === 'cheveux' || r.id === 'yeux') continue
    t[r.id] = { forme: auHasard(r.formes.filter((f) => ouverte(r.id, f.id))).id, couleur: auHasard(COULEURS_HABITS) }
  }
  // Une fois sur trois seulement, un déguisement (sinon il cacherait toujours les vêtements).
  if (Math.random() > 0.34) t.deguisement = { ...t.deguisement, forme: 'rien' }
  return t
}

/** Ce qui se voit de ces enfants : si cela change, il faut les redessiner. */
export const allure = (profils: Profil[]) => JSON.stringify(profils.map((p) => [p.id, p.prenom, p.niveau, p.tenue]))
