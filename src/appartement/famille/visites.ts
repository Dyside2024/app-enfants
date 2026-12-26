import { Vector3, type Mesh, type Scene } from 'three'
import { fabriquerProche, type ProcheId } from '../../mondes/personnages/proches'
import { nomLocal } from '../../stockage/essai'
import { jouerSonnette } from '../../ui/bruitages'
import { enJournee, periode, type Activite } from './activites'
import { Habitant } from './habitant'
import type { Jeu } from './jeux'
import type { Signes } from './signes'

/*
 * Les visites surprises : de temps en temps, quelqu'un des histoires sonne à la porte, et l'enfant va ouvrir.
 * C'est rare exprès. Si personne n'ouvre, ils repassent un autre jour : on n'a rien raté.
 */

/** Ceux qui viennent ensemble. */
const GROUPES: ProcheId[][] = [['corinne', 'sabine'], ['papiGuitare', 'fany'], ['cathy', 'guy'], ['tristan']]
/** Une fois sur combien de retours à la maison, et le repos entre deux visites (en heures). */
const UNE_FOIS_SUR = 6
const REPOS = 3
/** Ils sonnent après tant de secondes, attendent à la porte, puis restent un moment. */
const [AVANT, ATTENTE, SEJOUR] = [[25, 60], [60, 60], [150, 230]] as const
const PORTE = { x: 3.47, z: 10.85 }
const CLE = nomLocal('app-enfants-visites')

const entre = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a)
const passees = (): { quand: number; qui: number } => {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { quand: number; qui: number } | null
    return v && typeof v.quand === 'number' ? v : { quand: 0, qui: -1 }
  } catch {
    return { quand: 0, qui: -1 }
  }
}
const retenir = (qui: number) => {
  try {
    localStorage.setItem(CLE, JSON.stringify({ quand: Date.now(), qui }))
  } catch {
    /* navigation privée : tant pis */
  }
}

const PARLER: Jeu = { id: 'parler', image: 'parler', nom: 'Parler', duree: 4.5, distance: 0.95, eux: 'parler', enfant: 'ecouter', son: 'mots', rythme: 1.3 }
const CALIN: Jeu = { id: 'calin', image: 'calin', nom: 'Faire un câlin', duree: 4, distance: 0.5, eux: 'calinBaisse', enfant: 'calin', signe: 'coeur', son: 'rire' }
const DANSER: Jeu = { id: 'danser', image: 'danse', nom: 'Danser', duree: 6, distance: 1, eux: 'danser', enfant: 'danser', signe: 'note', son: 'guitare', rythme: 1.6 }
const AVION: Jeu = { id: 'avion', image: 'avion', nom: "Faire l'avion", duree: 6, distance: 0.3, eux: 'porter', enfant: 'avion', porte: 1.55, signe: 'etoile', son: 'elan', rythme: 1.2 }
const GRIMACE: Jeu = { id: 'grimace', image: 'grimace', nom: 'Faire une grimace', duree: 4, distance: 0.9, eux: 'grimace', objetsEux: ['langue'], enfant: 'rire', son: 'rire', rythme: 1.4 }
const jeuxDe = (id: ProcheId): Jeu[] => [PARLER, CALIN, ...(id === 'tristan' ? [AVION, GRIMACE] : id === 'guy' ? [GRIMACE] : [DANSER])]

const BONJOUR: Activite = { id: 'bonjour', lieux: [], geste: 'saluer', image: 'main', bouge: 'suivre', signe: 'coeur' }
const AU_REVOIR: Activite = { id: 'auRevoir', lieux: [], geste: '', image: 'main' }
const activitesDe = (id: ProcheId): Activite[] => [
  id === 'papiGuitare'
    ? { id: 'musique', lieux: ['canape1', 'canape2'], geste: 'guitare', objets: ['guitare'], image: 'guitare', signe: 'note', envie: enJournee(5) }
    : { id: 'canape', lieux: ['canape1', 'canape2'], geste: 'ecouterAssis', image: 'parler', envie: enJournee(2) },
  { id: 'cafe', lieux: ['cafe'], geste: 'boire', objets: ['tasse'], image: 'tasse', envie: enJournee(1), duree: [40, 60] },
  { id: 'vue', lieux: ['fenetre'], geste: 'saluer', image: 'soleil', envie: enJournee(0.8), duree: [20, 35] },
  { id: 'promenade', lieux: [], geste: 'parler', image: 'parler', bouge: 'promenade', envie: enJournee(1.2), duree: [40, 70] },
]

export class Visites {
  private etat: 'rien' | 'attend' | 'sonne' | 'la' | 'part' = 'rien'
  private t = 0
  private dernierCoup = 0
  private groupe = 0
  private gens: Habitant[] = []
  private scene: Scene
  private habitants: Habitant[]
  private signes: Signes

  constructor(scene: Scene, habitants: Habitant[], signes: Signes) {
    this.scene = scene
    this.habitants = habitants
    this.signes = signes
    const avant = passees()
    const repose = Date.now() - avant.quand > REPOS * 3600e3
    // La toute première fois, ils viennent à coup sûr : l'enfant découvre la sonnette.
    if (repose && (avant.qui < 0 || Math.random() < 1 / UNE_FOIS_SUR)) this.prevoir(entre(AVANT))
  }

  /** Quelqu'un va sonner dans `t` secondes (aussi pour les essais). */
  prevoir(t: number) {
    const autres = GROUPES.map((_, i) => i).filter((i) => i !== passees().qui)
    this.groupe = autres[Math.floor(Math.random() * autres.length)]
    this.etat = 'attend'
    this.t = t
  }

  /** On sonne, et personne n'a encore ouvert. */
  get sonne() {
    return this.etat === 'sonne'
  }

  /** L'enfant ouvre la porte. Faux s'il n'y a personne. */
  ouvrir(): boolean {
    if (!this.sonne) return false
    retenir(this.groupe)
    this.etat = 'la'
    this.t = entre(SEJOUR)
    this.gens = GROUPES[this.groupe].map((id, i) => {
      const h = new Habitant(id, ['tristan', 'papiGuitare', 'guy'].includes(id) ? 'papa' : 'maman', fabriquerProche(id), activitesDe(id), this.scene)
      h.jeux = jeuxDe(id)
      Object.assign(h.marcheur, { x: PORTE.x + (i ? 0.75 : 0), z: PORTE.z - i * 0.15, angle: Math.PI })
      h.commencer(BONJOUR, null, 12 + i * 5)
      this.habitants.push(h)
      return h
    })
    for (let i = 0; i < 9; i++) this.signes.lancer(i % 2 ? 'etoile' : 'coeur', new Vector3(PORTE.x + (Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 0.8, PORTE.z), 0.4)
    return true
  }

  /** `occupe` : celui avec qui l'enfant est en ce moment. */
  image(dt: number, heure: number, occupe: Habitant | undefined) {
    if (this.etat === 'rien') return
    this.t -= dt
    const jour = periode(heure) === 'jour'
    if (this.etat === 'attend') {
      if (this.t > 0 || !jour || occupe) return
      this.etat = 'sonne'
      this.t = entre(ATTENTE)
      this.dernierCoup = 0
    }
    if (this.etat === 'sonne') {
      this.dernierCoup -= dt
      if (this.dernierCoup <= 0) {
        this.dernierCoup = 9
        jouerSonnette()
      }
      // Personne n'ouvre : ils repasseront, et la visite ne compte pas.
      if (this.t <= 0) this.etat = 'rien'
      return
    }
    if (this.etat === 'la' && (this.t <= 0 || !jour) && !(occupe && this.gens.includes(occupe))) {
      this.etat = 'part'
      this.gens.forEach((h) => h.commencer(AU_REVOIR, null, 999))
    }
    if (this.etat !== 'part') return
    for (const h of [...this.gens]) {
      if (h === occupe || h.etat !== 'fait') continue
      const loin = Math.hypot(h.marcheur.x - PORTE.x, h.marcheur.z - PORTE.z)
      if (loin > 0.7 && this.t > -40) {
        if (h.marcheur.arrive) h.marcheur.aller(PORTE, true)
        continue
      }
      this.signes.lancer('coeur', new Vector3(h.x, 1.6, h.z), 0.42)
      this.enlever(h)
    }
    if (!this.gens.length) this.etat = 'rien'
  }

  private enlever(h: Habitant) {
    this.gens = this.gens.filter((g) => g !== h)
    this.habitants.splice(this.habitants.indexOf(h), 1)
    h.quitterLaScene()
    h.corps.groupe.traverse((o) => (o as Mesh).geometry?.dispose())
  }
}
