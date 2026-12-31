import partitions from './partitions.json'

/*
 * Les règles du jeu de guitare, sans image ni son : quelles notes arrivent, laquelle est touchée, combien de réussites.
 * On ne perd jamais : une note ratée devient grise et le morceau continue.
 */

/** Du plus calme au plus vif : 1 à 4 flammes sur la pochette. Les titres servent aux lecteurs d'écran, jamais affichés. */
export const MORCEAUX = [
  { id: '1-frere-jacques', titre: 'Frère Jacques', flammes: 1 },
  { id: '2-petite-etoile', titre: 'Petite étoile', flammes: 1 },
  { id: '3-au-clair-de-la-lune', titre: 'Au clair de la lune', flammes: 2 },
  { id: '4-vive-le-vent', titre: 'Vive le vent', flammes: 2 },
  { id: '5-hymne-a-la-joie', titre: "L'hymne à la joie", flammes: 3 },
  { id: '6-cancan', titre: 'Le cancan', flammes: 3 },
  { id: '7-roi-de-la-montagne', titre: 'Le roi de la montagne', flammes: 4 },
  { id: '8-le-rock-d-alma', titre: "Le rock d'Alma", flammes: 4 },
] as const
export type Morceau = (typeof MORCEAUX)[number]
export type MorceauId = Morceau['id']

/** Chloé (CP) joue avec quatre doigts, Liam avec trois. */
export const voiesDe = (niveau: string) => (niveau === 'cp' ? 4 : 3)
export const dureeDe = (id: MorceauId) => partitions[id].duree

/** Le temps (s) qu'une note met pour descendre le manche, selon le nombre de flammes. */
const TRAJETS = { grand: [2.9, 2.6, 2.3, 2.1], petit: [3.4, 3.1, 2.8, 2.6] }
/** De combien (s) un doigt peut se tromper, en avance ou en retard. */
const FENETRES = { grand: 0.2, petit: 0.28 }
/** Les parts de notes réussies qui donnent une, deux et trois étoiles. */
export const PALIERS = [0.35, 0.7, 0.92]
export const etoilesDe = (part: number) => Math.max(1, PALIERS.filter((p) => part >= p).length)
/** Après tant de notes ratées de suite, le doigt revient montrer. */
const AIDER = 4

export interface Note {
  t: number
  voie: number
  /** Combien de temps garder le doigt appuyé (s), 0 pour une note courte. */
  longue: number
  etat: 'attend' | 'tenue' | 'bonne' | 'ratee'
}

export class Partie {
  readonly notes: Note[]
  readonly voies: number
  readonly trajet: number
  readonly duree: number
  private fenetre: number
  bonnes = 0
  /** Les réussites à la suite. */
  serie = 0
  private rateesDeSuite = 0
  /** La première note pas encore passée : inutile de relire les autres. */
  private debut = 0

  constructor(morceau: Morceau, niveau: string) {
    const grand = niveau === 'cp' ? 'grand' : 'petit'
    const { duree, chloe, liam } = partitions[morceau.id]
    this.voies = voiesDe(niveau)
    this.duree = duree
    this.trajet = TRAJETS[grand][morceau.flammes - 1]
    this.fenetre = FENETRES[grand]
    this.notes = (grand === 'grand' ? chloe : liam).map(([t, voie, longue = 0]) => ({ t, voie, longue, etat: 'attend' }))
  }

  get part() {
    return this.bonnes / this.notes.length
  }
  /** De 0 à 1 : la scène s'allume quand on enchaîne. */
  get ardeur() {
    return Math.min(1, this.serie / (this.voies === 4 ? 16 : 10))
  }
  get aAider() {
    return this.rateesDeSuite >= AIDER
  }
  /** La prochaine note à jouer. */
  get prochaine(): Note | undefined {
    for (let i = this.debut; i < this.notes.length; i++) if (this.notes[i].etat === 'attend') return this.notes[i]
  }
  get finie() {
    return this.debut >= this.notes.length
  }

  /** Le temps passe : renvoie les notes que personne n'a jouées. */
  avancer(t: number): Note[] {
    const ratees: Note[] = []
    for (let i = this.debut; i < this.notes.length && this.notes[i].t < t + 1; i++) {
      const n = this.notes[i]
      if (n.etat === 'tenue' && t >= n.t + n.longue) n.etat = 'bonne'
      if (n.etat !== 'attend' || t <= n.t + this.fenetre) continue
      n.etat = 'ratee'
      this.serie = 0
      this.rateesDeSuite++
      ratees.push(n)
    }
    while (this.debut < this.notes.length && (this.notes[this.debut].etat === 'bonne' || this.notes[this.debut].etat === 'ratee')) this.debut++
    return ratees
  }

  /** Un doigt se pose : la note jouée, ou rien s'il n'y en avait pas (ce n'est pas une faute). */
  appuyer(voie: number, t: number): Note | null {
    let mieux: Note | null = null
    for (let i = this.debut; i < this.notes.length && this.notes[i].t <= t + this.fenetre; i++) {
      const n = this.notes[i]
      if (n.voie === voie && n.etat === 'attend' && (!mieux || Math.abs(n.t - t) < Math.abs(mieux.t - t))) mieux = n
    }
    if (!mieux) return null
    mieux.etat = mieux.longue ? 'tenue' : 'bonne'
    this.bonnes++
    this.serie++
    this.rateesDeSuite = 0
    return mieux
  }

  /** Le doigt se lève : une note longue s'arrête là, sans rien perdre. */
  lacher(voie: number) {
    for (let i = this.debut; i < this.notes.length; i++) {
      const n = this.notes[i]
      if (n.voie === voie && n.etat === 'tenue') n.etat = 'bonne'
    }
  }
}

/** Ceux qui viennent de jouer un morceau en entier : la quête « musique » de Papa s'en souvient au retour. */
const ontJoue = new Set<string>()
export const noterConcert = (profilId: string) => void ontJoue.add(profilId)
export const vientDeJouer = (profilId: string) => ontJoue.delete(profilId)
