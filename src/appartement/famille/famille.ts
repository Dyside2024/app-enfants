import { Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import type { Profil } from '../../stockage/db'
import { estLibre, pointAuHasard, toutDroit, type Marcheur, type Point } from '../deplacement'
import { anneau, boule, rouleau } from '../personnages/formes'
import { fabriquerEnfant } from '../personnages/enfant'
import { autourDeLaTable, pieceEn, TABLE, type PieceId } from '../plan'
import { ACTIVITES_ALMA, fabriquerAlma } from './alma'
import { periode, type Activite } from './activites'
import { activitesEnfant, litsDe } from './fratrie'
import { Habitant } from './habitant'
import type { ImageId } from './images'
import { CacheCache } from '../minijeux/cacheCache'
import { Lumiere } from '../minijeux/lumiere'
import type { Partie, Vue } from '../minijeux/partie'
import { Sport } from '../minijeux/sport'
import { Compagnie } from './compagnie'
import { estPetit, jeuxAvec, type Jeu, type MiniId, type Son } from './jeux'
import { type LieuId } from './lieux'
import { ACTIVITES_MAMAN, fabriquerMaman } from './maman'
import { ACTIVITES_PAPA, fabriquerPapa } from './papa'
import type { Pantin } from './pantin'
import { dire } from './paroles'
import { Signes, type Bulle } from './signes'
import { Visites } from './visites'
import { baisserMusique } from '../../ui/musique'
import { jouerSon } from './sons'

/*
 * La vie de la famille : qui fait quoi, à quelle heure, où (jamais deux au même endroit), les petites scènes à deux,
 * et ce qui se passe quand l'enfant touche quelqu'un.
 */

/** À cette distance, on peut parler à quelqu'un. */
const PORTEE = 1.5
/** Où l'enfant est assis sur les épaules de Papa : hauteur, et recul derrière sa tête. */
const [EPAULES, DOS] = [1.3, 0.2]
/** Là où vient parler celui qui était assis au fond. */
const DEVANT_LA_TABLE = { x: 3.55, z: 2.3 }
/** Entre deux petites scènes, en secondes. */
const ENTRE_SCENES: [number, number] = [60, 120]
/** Entre deux envies d'Alma. */
const ENTRE_ENVIES: [number, number] = [50, 90]

const entre = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a)
export const heureActuelle = () => {
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60
}

/** Ce que l'écran doit montrer quand l'enfant est avec quelqu'un. */
export interface Rencontre {
  qui: string
  /** Les images à toucher ; aucune pendant un petit jeu. */
  jeux: Jeu[]
  /** Parmi eux, ceux qui sont encore verrouillés. */
  verrous?: string[]
}
const MINIS: Record<MiniId, new (t: ConstructorParameters<typeof Sport>[0]) => Partie> = { sport: Sport, lumiere: Lumiere, cache: CacheCache }

interface EnCours {
  h: Habitant
  etape: 'approche' | 'menu' | 'trajet' | 'jeu' | 'mini'
  t: number
  jeu: Jeu | null
  /** Où l'enfant se place. */
  place: Point
  dernierSon: number
  /** Il répond avec sa voix. */
  parle: boolean
  /** Il est sorti de derrière la table. */
  sorti?: boolean
}
export interface Scene2 {
  membres: Habitant[]
  t: number
  duree: number
  pret: () => boolean
  jouer?: (t: number, dt: number) => void
  finir?: () => void
  commencee: boolean
}

/** Quatre assiettes autour de la table ronde, avec un verre. */
const couverts = () =>
  souder(Object.values(TABLE.places).flatMap((degres, i) => {
    const [x, z] = autourDeLaTable(degres, 0.42)
    const [vx, vz] = autourDeLaTable(degres + 34, 0.47)
    const y = TABLE.dessus + 0.01
    const c = ['#e8604a', '#f2c14e', '#7fb04a', '#e08a3c'][i]
    return [boule('#ffffff', x, y, z, [0.16, 0.018, 0.16]), boule('#dfe9ee', x, y + 0.012, z, [0.115, 0.014, 0.115]), boule(c, x - 0.03, y + 0.035, z, [0.06, 0.035, 0.055]), boule('#f3e3bd', x + 0.05, y + 0.03, z + 0.02, [0.045, 0.03, 0.045]), rouleau('#8fd0ee', 0.04, 0.032, 0.11, { x: vx, y: y + 0.05, z: vz })]
  }))

/** En quittant l'appartement, on retient où en était chacun : au retour, la vie continue. */
const souvenirs = new Map<string, { activite: string; lieu: LieuId | null; reste: number; x: number; z: number }>()

export class Famille {
  readonly habitants: Habitant[]
  readonly joueur: Marcheur
  readonly pantin: Pantin
  /** L'animal de l'enfant. */
  readonly compagnie: Compagnie
  private heure: () => number
  private moment: string
  readonly signes: Signes
  private envieBulle: Bulle
  private envie: { jeu: string; reste: number } | null = null
  private prochaineEnvie = 20 + Math.random() * 20
  private prochaineScene = 30 + Math.random() * 40
  scene2: Scene2 | null = null
  private rencontre: EnCours | null = null
  private balle: Mesh
  /** Les assiettes, posées sur la table pendant les repas. */
  private couverts: Mesh
  private roule = { x: 3, z: 5, vx: 0, vz: 0 }
  private rythme = 0
  /** Ceux qui sonnent à la porte. */
  readonly visites: Visites
  private prevenir: (r: Rencontre | null) => void
  /** Le petit jeu en cours, et ce que l'écran en montre. */
  partie: Partie | null = null
  surVue: (v: Vue | null) => void = () => {}
  /** Les quêtes : un jeu à jouer dès qu'on est arrivé devant quelqu'un, et ce qui vient d'être fini avec lui. */
  surArrivee: (h: Habitant) => Jeu | null = () => null
  /** L'enfant veut jouer de la guitare avec Papa. */
  surConcert: () => void = () => {}
  surFini: (h: Habitant, jeu: Jeu) => void = () => {}
  /** Une quête parle déjà d'Alma : elle ne montre pas d'autre envie. */
  almaDemande = false
  /** Quelqu'un que la quête attend : on ne le dérange pas. */
  attendu: (h: Habitant) => boolean = () => false
  /** Ce petit jeu est-il débloqué ? (personnage/verrous.ts) */
  permis: (jeu: string) => boolean = () => true
  /** L'endroit que l'enfant occupe en ce moment (la piscine, un lit) : personne d'autre ne s'y installe. */
  prise: LieuId | null = null
  /** À table, celui à qui l'enfant vient de parler, et pour combien de temps. */
  private echange: { h: Habitant; t: number } | null = null
  /** Ce qu'Alma poursuit : un jouet qui roule, des bulles. */
  private proie: Point | null = null
  private niveau: string

  constructor(scene: Scene, profil: Profil, autres: Profil[], joueur: Marcheur, pantin: Pantin, prevenir: (r: Rencontre | null) => void, heure = heureActuelle) {
    this.joueur = joueur
    this.pantin = pantin
    this.niveau = profil.niveau
    this.prevenir = prevenir
    this.heure = heure
    this.moment = periode(heure())
    this.signes = new Signes(scene)
    this.envieBulle = this.signes.bulle()
    this.balle = new Mesh(souder([boule('#e8483f', 0, 0, 0, 0.11), anneau('#ffffff', 0.108, 0.016, {})]), new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))
    this.balle.visible = false
    this.couverts = new Mesh(couverts(), this.balle.material)
    this.couverts.visible = false
    scene.add(this.balle, this.couverts)
    const freres = autres.filter((p) => p.id !== profil.id).slice(0, 2)
    const lits = litsDe(profil, freres)
    this.habitants = [
      new Habitant('papa', 'papa', fabriquerPapa(), ACTIVITES_PAPA, scene),
      new Habitant('maman', 'maman', fabriquerMaman(), ACTIVITES_MAMAN, scene),
      new Habitant('alma', 'chat', fabriquerAlma(), ACTIVITES_ALMA, scene),
      ...freres.map((p, i) => new Habitant(p.id, 'enfant', fabriquerEnfant(p), activitesEnfant(p, i, lits[i]), scene)),
    ]
    this.visites = new Visites(scene, this.habitants, this.signes)
    this.compagnie = new Compagnie(this, scene, profil.id)
    for (const h of this.habitants) {
      const s = souvenirs.get(h.id)
      const a = s && h.activites.find((q) => q.id === s.activite && this.envieDe(q) > 0)
      if (a && (!s.lieu || (a.lieux.includes(s.lieu) && this.libre(s.lieu, h)))) h.commencer(a, s.lieu, s.reste, true)
      else this.changer(h, true)
      if (!h.lieu) {
        const p = a && s ? s : pointAuHasard({ x: 4, z: 5 }, 3)
        h.marcheur.x = p.x
        h.marcheur.z = p.z
      }
    }
  }

  private envieDe(a: Activite) {
    return (a.envie ?? (() => 1))(this.heure())
  }
  private libre(l: LieuId, pour: Habitant) {
    return l !== this.interdit && l !== this.prise && !this.habitants?.some((h) => h !== pour && h.lieu === l)
  }
  membre(id: string) {
    return this.habitants.find((h) => h.id === id)!
  }

  /** Choisit une nouvelle activité, au hasard selon l'heure et les places libres. */
  changer(h: Habitant, direct = false) {
    const choix = h.activites
      .map((a) => ({ a, lieux: a.lieux.filter((l) => this.libre(l, h)), force: this.envieDe(a) * (a.id === h.activite?.id && !a.dort ? 0.02 : 1) }))
      .filter((c) => c.force > 0 && (!c.a.lieux.length || c.lieux.length) && !(direct && c.a.bouge === 'balle'))
    let n = Math.random() * choix.reduce((s, c) => s + c.force, 0)
    const c = choix.find((q) => (n -= q.force) <= 0) ?? choix[0]
    if (!c) return
    const lieu = c.lieux.length ? c.lieux[Math.floor(Math.random() * c.lieux.length)] : null
    // Au début, chacun en est à un moment différent : ils ne changent pas tous ensemble.
    h.commencer(c.a, lieu, entre(c.a.duree ?? [60, 180]) * (direct ? 0.2 + Math.random() * 0.8 : 1), direct)
  }

  /** Alma court après quelque chose qui bouge, si elle en a envie. */
  almaCourt(cible: Point) {
    const alma = this.membre('alma')
    if (alma.dort || alma.lieu || alma.etat !== 'fait' || this.rencontre?.h === alma || this.scene2?.membres.includes(alma) || Math.hypot(alma.x - cible.x, alma.z - cible.z) > 6) return
    alma.commencer(alma.activites.find((a) => a.id === 'balle')!, null, 7)
    this.proie = cible
  }

  /** Alma plonge avec l'enfant dans la piscine à balles. Faux si elle est occupée. */
  almaPlonge(): boolean {
    const alma = this.membre('alma')
    if (alma.dort || alma.etat !== 'fait' || this.rencontre?.h === alma || this.scene2?.membres.includes(alma) || pieceEn(alma.x, alma.z) === null) return false
    alma.commencer({ id: 'plonge', lieux: ['dansPiscine'], geste: 'attraper', image: 'balles', signe: 'coeur' }, 'dansPiscine', 14)
    return true
  }

  endormi(...lieux: LieuId[]) {
    return this.habitants.some((h) => h.lieu && lieux.includes(h.lieu) && h.activite?.dort)
  }

  /** Celui qui est installé là va faire autre chose ailleurs. */
  faireSortir(lieu: LieuId) {
    const h = this.habitants.find((q) => q.lieu === lieu)
    if (h) this.commencerAilleurs(h)
  }
  private commencerAilleurs(h: Habitant) {
    this.interdit = h.lieu
    this.changer(h)
    this.interdit = null
  }
  private interdit: LieuId | null = null

  /** Met quelqu'un à une activité précise (pour les scènes et les essais). */
  mettre(id: string, activite: string, lieu: LieuId | null, duree: number, direct = false) {
    const h = this.membre(id)
    h.commencer(h.activites.find((a) => a.id === activite)!, lieu, duree, direct)
  }

  // ---------- Les petites scènes à deux ----------
  private lancerScene() {
    const pret = (h?: Habitant) => !!h && h !== this.rencontre?.h && !h.dort && h.etat !== 'face'
    const [papa, maman, alma] = ['papa', 'maman', 'alma'].map((i) => this.membre(i))
    const enfant = this.habitants.find((h) => h.genre === 'enfant')
    const grand = enfant?.activites.some((a) => a.id === 'dodo' && a.lieux[0] === 'litHaut')
    const essais: (() => boolean)[] = []
    if (pret(papa) && pret(maman) && this.libre('danse1', papa) && this.libre('danse2', maman)) essais.push(() => this.valse(papa, maman))
    if (pret(papa) && pret(alma) && papa.activite?.id === 'bureau' && papa.etat === 'fait') essais.push(() => this.surLeClavier(papa, alma))
    if (enfant && pret(enfant) && grand && pret(maman)) essais.push(() => this.coiffure(maman, enfant))
    if (enfant && pret(enfant) && !grand && pret(papa) && enfant.etat === 'fait') essais.push(() => this.surLesEpaules(papa, enfant))
    essais[Math.floor(Math.random() * essais.length)]?.()
  }

  /** Lance une scène par son nom (pour les essais). */
  essayerScene(nom: 'valse' | 'clavier' | 'coiffure' | 'epaules') {
    const e = this.habitants.find((h) => h.genre === 'enfant')!
    if (nom === 'valse') this.valse(this.membre('papa'), this.membre('maman'))
    if (nom === 'clavier') this.surLeClavier(this.membre('papa'), this.membre('alma'))
    if (nom === 'coiffure') this.coiffure(this.membre('maman'), e)
    if (nom === 'epaules') this.surLesEpaules(this.membre('papa'), e)
  }

  ensemble(membres: Habitant[], duree: number, plus: Partial<Scene2> = {}) {
    this.scene2 = { membres, t: 0, duree, commencee: false, pret: () => membres.every((h) => h.etat === 'fait'), ...plus }
    return true
  }

  private valse(papa: Habitant, maman: Habitant) {
    const danse: Activite = { id: 'valse', lieux: ['danse1'], geste: 'valser', image: 'danse', signe: 'coeur' }
    papa.commencer(danse, 'danse1', 90)
    maman.commencer(danse, 'danse2', 90)
    return this.ensemble([papa, maman], 22, {
      jouer: (t) => {
        // Ils tournent autour du milieu du tapis, face à face.
        for (const [h, s] of [[papa, 0], [maman, Math.PI]] as const) {
          h.etat = 'mene'
          const a = t * 0.7 + s - Math.PI / 2
          h.corps.groupe.position.set(2.72 + Math.sin(a) * 0.4, 0, 4.2 + Math.cos(a) * 0.4)
          h.corps.groupe.rotation.y = a + Math.PI
        }
      },
      finir: () => {
        for (const h of [papa, maman]) {
          h.marcheur.x = h.x
          h.marcheur.z = h.z
        }
      },
    })
  }

  private surLeClavier(papa: Habitant, alma: Habitant) {
    papa.reste = Math.max(papa.reste, 60)
    alma.commencer({ id: 'clavier', lieux: ['surBureau'], geste: 'clavier', image: 'ordinateur', signe: 'note' }, 'surBureau', 60)
    return this.ensemble([alma, papa], 14, {
      pret: () => alma.etat === 'fait',
      jouer: () => papa.etat === 'fait' && papa.corps.faire('ecouterAssis'),
      finir: () => papa.etat === 'fait' && papa.corps.faire('clavier'),
    })
  }

  private coiffure(maman: Habitant, enfant: Habitant) {
    enfant.commencer({ id: 'coiffee', lieux: ['coiffee'], geste: 'ecouterAssis', image: 'brosse' }, 'coiffee', 90)
    maman.commencer({ id: 'coiffe', lieux: ['derriere'], geste: 'coiffer', objets: ['brosse'], image: 'brosse', signe: 'coeur' }, 'derriere', 90)
    return this.ensemble([maman, enfant], 25)
  }

  private surLesEpaules(papa: Habitant, enfant: Habitant) {
    const duree = 40
    enfant.reste = Math.max(enfant.reste, 90)
    // Papa vient chercher l'enfant, le soulève, se promène, puis le repose.
    papa.commencer({ id: 'chercher', lieux: [], geste: '', image: 'calin' }, null, 90)
    let depart: Vector3 | null = null
    let sol: Point | null = null
    return this.ensemble([papa, enfant], duree, {
      pret: () => {
        if (papa.etat !== 'fait' || papa.activite?.id !== 'chercher') return false
        if (Math.hypot(papa.marcheur.x - enfant.marcheur.x, papa.marcheur.z - enfant.marcheur.z) < 0.9) return true
        if (papa.marcheur.arrive) papa.marcheur.aller(enfant.marcheur, true)
        return false
      },
      jouer: (t) => {
        const corps = enfant.corps.groupe
        if (!depart) {
          depart = corps.position.clone()
          papa.commencer({ id: 'balade', lieux: [], geste: 'porterEpaules', bouge: 'promenade', image: 'calin' }, null, 90)
          enfant.corps.faire('epaules')
          enfant.corps.coucher(false)
          enfant.etat = 'mene'
        }
        const g = papa.corps.groupe
        const [s, c] = [Math.sin(g.rotation.y), Math.cos(g.rotation.y)]
        corps.position.set(g.position.x - s * DOS, EPAULES, g.position.z - c * DOS)
        if (t < 0.7) corps.position.lerpVectors(depart, corps.position.clone(), t / 0.7)
        if (t > duree - 0.6) {
          sol ??= pointAuHasard(papa.marcheur, 0.9)
          corps.position.lerp(new Vector3(sol.x, 0, sol.z), Math.min(1, 1 - (duree - t) / 0.6))
        }
        corps.rotation.y = g.rotation.y
      },
      finir: () => enfant.poser(sol ?? { x: papa.marcheur.x, z: papa.marcheur.z }),
    })
  }

  finirScene() {
    const s = this.scene2
    if (!s) return
    this.scene2 = null
    if (s.commencee) s.finir?.()
    for (const h of s.membres) {
      if (h.etat === 'mene') h.etat = 'fait'
      h.hausse = 0
      h.allure = 1
      if (h.genre === 'animal') {
        if (h !== this.rencontre?.h) this.compagnie.revenir()
      } else if (h !== this.rencontre?.h && !(h.id === 'papa' && h.activite?.id === 'bureau')) this.changer(h)
    }
  }

  // ---------- Avec l'enfant qui joue ----------
  get occupe() {
    return this.rencontre
  }

  private crier(h: Habitant, sinon: Son) {
    if (h.crier) h.crier()
    else jouerSon(sinon, h.genre)
  }

  /** Celui à qui l'enfant peut parler, le plus proche. */
  proche(): Habitant | null {
    const piece = pieceEn(this.joueur.x, this.joueur.z)
    const d = (h: Habitant) => Math.hypot(h.x - this.joueur.x, h.z - this.joueur.z)
    // Son animal est toujours là : les autres passent devant.
    const rang = (h: Habitant) => d(h) + (h.genre === 'animal' ? 9 : 0)
    return this.habitants.filter((h) => !(h.dort && !estPetit(h)) && !(this.scene2 && estPetit(h) && this.scene2.membres.includes(h)) && (h.genre !== 'animal' || (this.joueur.arrive && h.marcheur.arrive)) && d(h) < PORTEE + (h.lieu ? 0.4 : 0) && pieceEn(h.x, h.z) === piece).sort((a, b) => rang(a) - rang(b))[0] ?? null
  }

  /** Alma montre-t-elle une envie, au-dessus de sa tête ? */
  get envieVisible() {
    return !!this.envie && !this.rencontre && !this.almaDemande
  }

  /** C'est l'heure du repas. */
  get repas() {
    return ['matin', 'midi', 'diner'].includes(periode(this.heure()))
  }
  private mange(h: Habitant) {
    return h.genre !== 'chat' && (h.activite?.id === 'repas' || h.activite?.id === 'gouter')
  }
  /** Il y a quelqu'un à table : la famille à l'heure du repas, ou des invités qui goûtent. */
  get onMange() {
    return this.habitants.some((h) => this.mange(h))
  }
  /** Celui-ci est assis à table, et il reste une place pour l'enfant : le toucher, c'est venir s'asseoir avec lui. */
  attable(h: Habitant) {
    return this.aTable && this.mange(h) && h.etat === 'fait'
  }
  /** On mange, et il reste une place pour l'enfant. */
  get aTable() {
    return !this.habitants.some((h) => h.lieu === 'table1') && this.habitants.some((h) => this.mange(h) && h.etat === 'fait')
  }
  /** L'enfant se met à table : ceux qui n'y sont pas encore viennent aussi. */
  passerATable() {
    if (this.scene2) this.finirScene()
    if (!this.repas) return
    for (const h of this.habitants) {
      const a = h.activites.find((q) => q.id === 'repas')
      if (a && h.genre !== 'chat' && !this.mange(h) && !h.dort && this.libre(a.lieux[0], h)) h.commencer(a, a.lieux[0], 90)
    }
  }

  /** À table, on se parle sans se lever : l'autre tourne la tête, et répond. */
  private parlerATable(h: Habitant) {
    this.echange = { h, t: 2.6 }
    if (!dire(h, 'repas')) jouerSon('rire', h.genre)
    this.signes.lancer('coeur', new Vector3(h.x, h.y + h.corps.hauteur * 0.8, h.z), 0.32)
  }
  private seRegarder(dt: number) {
    const e = this.echange
    if (e && (e.t -= dt) < 0) this.echange = null
    const enfant = this.pantin.groupe
    const vers = (de: { position: Vector3; rotation: { y: number } }, a: Vector3) => {
      const v = Math.atan2(a.x - de.position.x, a.z - de.position.z) - de.rotation.y
      return Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(v), Math.cos(v))))
    }
    const k = Math.min(1, dt * 6)
    const assis = this.prise === 'table1'
    this.pantin.regard += ((assis && this.echange ? vers(enfant, this.echange.h.corps.groupe.position) : 0) - this.pantin.regard) * k
    for (const h of this.habitants) if (this.mange(h)) h.corps.regard += ((assis && this.echange?.h === h ? vers(h.corps.groupe, enfant.position) : 0) - h.corps.regard) * k
  }

  /** L'enfant touche quelqu'un : il va le voir. */
  aborder(h: Habitant) {
    if (this.rencontre?.h === h) return
    if (this.prise === 'table1' && this.mange(h) && h.etat === 'fait') return this.parlerATable(h)
    this.quitter()
    if (this.scene2?.membres.includes(h)) this.finirScene()
    if (h.activite?.dort && !estPetit(h)) {
      // On ne réveille personne : un petit cœur suffit.
      this.signes.lancer('coeur', new Vector3(h.x, h.y + 0.9, h.z), 0.36)
      this.signes.lancer('zzz', new Vector3(h.x, h.y + 0.7, h.z), 0.32)
      return
    }
    this.rencontre = { h, etape: 'approche', t: 0, jeu: null, place: { x: this.joueur.x, z: this.joueur.z }, dernierSon: 0, parle: false }
    h.faireFace()
  }

  /** L'enfant s'en va : chacun reprend sa vie. */
  quitter() {
    const r = this.rencontre
    if (!r) return
    this.rencontre = null
    this.partie?.finir?.()
    if (this.partie) this.surVue(null)
    this.partie = null
    this.pantin.faire()
    r.h.hausse = 0
    r.h.corps.regard = 0
    this.balle.visible = false
    r.h.reprendre()
    this.prevenir(null)
  }

  choisir(jeu: Jeu) {
    const r = this.rencontre
    if (!r || r.etape !== 'menu') return
    this.prevenir(null)
    if (jeu.ouvrir) {
      this.quitter()
      jeu.ouvrir()
      return
    }
    if (jeu.concert) {
      this.quitter()
      this.surConcert()
      return
    }
    r.jeu = jeu
    r.t = 0
    r.dernierSon = -9
    // La voix répond au geste de l'enfant ; sinon, ce sont les petits sons du jeu.
    r.parle = jeu.id === 'parler' ? dire(r.h, r.h.activite?.id) || dire(r.h, 'bonjour') : jeu.id === 'calin' || jeu.id === 'avion' || jeu.id === 'merci' ? dire(r.h, jeu.id) : false
    if (jeu.mini) {
      r.etape = 'mini'
      r.place = this.placeAutour(r.h, jeu.distance)
      r.h.corps.faire(jeu.eux, jeu.objetsEux)
      this.pantin.faire(jeu.enfant)
      this.partie = new MINIS[jeu.mini]({ h: r.h, joueur: this.joueur, pantin: this.pantin, signes: this.signes, niveau: this.niveau, montrer: (v) => this.surVue(v) })
      this.prevenir({ qui: r.h.id, jeux: [] })
      return
    }
    if (jeu.id === 'nourrir') {
      // On va ensemble à la gamelle.
      r.etape = 'trajet'
      const repas = r.h.activites.find((a) => a.id === 'repas')!
      r.h.commencer(repas, 'gamelle', 25)
      this.joueur.aller({ x: 4.42, z: 1.55 }, true)
      return
    }
    r.etape = 'jeu'
    r.place = this.placeAutour(r.h, jeu.distance)
    if (jeu.aide) r.h.seRasseoir()
    else r.h.corps.faire(jeu.eux, jeu.objetsEux)
    this.pantin.faire(jeu.enfant, jeu.objetsEnfant)
  }

  /** Un point libre à la bonne distance, à côté de la personne : vus d'en haut, aucun des deux ne cache l'autre (et derrière Alma, qui est toute petite). */
  private placeAutour(h: Habitant, distance: number): Point {
    const ici = this.joueur.x < h.marcheur.x ? -1 : 1
    for (const marge of [0.24, 0.12])
      for (const ecart of estPetit(h) ? [0.8, 1.1, 0.5, 0.2, 1.5] : [0, 0.3, 0.6, 0.9, 1.2, 1.5])
        for (const cote of [ici, -ici])
          for (const sens of ecart ? [1, -1] : [1]) {
            const a = cote * (Math.PI / 2 + sens * ecart)
            const p = { x: h.marcheur.x + Math.sin(a) * distance, z: h.marcheur.z + Math.cos(a) * distance }
            if (estLibre(p.x, p.z, marge) && (distance < 0.7 || toutDroit(h.marcheur, p))) return p
          }
    return { x: this.joueur.x, z: this.joueur.z }
  }

  private avecLui(dt: number) {
    const r = this.rencontre!
    const { h } = r
    const j = this.joueur
    r.t += dt
    // De trois quarts plutôt que de profil : on voit les deux visages.
    const vers = Math.atan2(h.x - j.x, h.z - j.z) * (r.jeu?.id === 'calin' ? 0.9 : 0.6)
    const seTourner = (angle: number, vite = 8) => (j.angle += Math.atan2(Math.sin(angle - j.angle), Math.cos(angle - j.angle)) * Math.min(1, dt * vite))
    if (r.etape === 'approche') {
      if (h.etat !== 'face') return
      if (h.lieu === 'table4' && !r.sorti) {
        // Derrière la table, on est trop serrés : il en fait le tour pour venir parler.
        r.sorti = true
        h.corps.faire()
        h.marcheur.aller(DEVANT_LA_TABLE, true)
      }
      if (r.t < 90) {
        if (!h.marcheur.arrive && r.t < 9) return
        if (r.sorti) h.corps.faire('saluer')
        // Première image où il est debout : on choisit où se mettre.
        r.t = 90
        r.place = this.placeAutour(h, estPetit(h) ? 0.75 : 1)
        j.aller(r.place, true)
      }
      h.regarderVers(j, dt)
      if (j.arrive || r.t > 105) {
        r.etape = 'menu'
        r.t = 0
        const cadeau = this.surArrivee(h)
        if (cadeau) return this.choisir(cadeau)
        // Papa et Maman disent bonjour, ou parlent de ce qu'ils font.
        if (!dire(h, 'bonjour', h.activite?.id)) this.crier(h, h.genre === 'chat' ? 'miaou' : 'pop')
        const jeux = h.jeux ?? h.proposer?.() ?? jeuxAvec(h.genre, h.activite)
        this.prevenir({ qui: h.id, jeux, verrous: jeux.map((q) => q.id).filter((id) => !this.permis(id)) })
      }
      return
    }
    if (r.etape === 'menu') {
      h.regarderVers(j, dt)
      seTourner(vers)
      if (r.t > 1.6) h.corps.faire(estPetit(h) ? 'assise' : undefined)
      if (r.t > 25) this.quitter()
      return
    }
    if (r.etape === 'mini') {
      if (this.partie!.surPlace) {
        const k = Math.min(1, dt * 7)
        j.x += (r.place.x - j.x) * k
        j.z += (r.place.z - j.z) * k
        seTourner(vers)
        h.regarderVers(j, dt)
      }
      if (!this.partie!.image(dt)) {
        this.quitter()
        this.surFini(h, r.jeu!)
      }
      return
    }
    const jeu = r.jeu!
    if (r.etape === 'trajet') {
      if ((j.arrive && h.etat === 'fait') || r.t > 14) {
        r.etape = 'jeu'
        r.t = 0
        r.place = { x: j.x, z: j.z }
        this.pantin.faire(jeu.enfant, jeu.objetsEnfant)
      }
      return
    }
    // Le jeu lui-même
    const k = Math.min(1, dt * 7)
    j.x += (r.place.x - j.x) * k
    j.z += (r.place.z - j.z) * k
    if (jeu.id === 'nourrir') seTourner(Math.atan2(4.9 - j.x, 2.18 - j.z))
    else if (jeu.aide && h.lieu && h.activite?.lieux.length) seTourner(h.corps.assise && h.y !== 0 ? vers : h.marcheur.angle)
    else if (jeu.porte) seTourner(h.corps.groupe.rotation.y + Math.sin(r.t * 1.2) * 0.3)
    else seTourner(vers)
    if (!jeu.aide && jeu.id !== 'nourrir' && !jeu.porte) h.regarderVers(j, dt)
    if (jeu.porte) h.marcheur.angle += dt * 0.9
    this.hausse = jeu.porte ? jeu.porte * Math.min(1, r.t * 2, (jeu.duree - r.t) * 2.5) : 0
    if (jeu.porte) {
      // Porté au-dessus de Papa, l'enfant tourne avec lui.
      const a = h.marcheur.angle
      j.x = h.x + Math.sin(a) * 0.22
      j.z = h.z + Math.cos(a) * 0.22
    }
    if (jeu.id === 'balle') {
      const v = (r.t % 2) / 2
      const aller = v < 0.5 ? v * 2 : 2 - v * 2
      this.balle.visible = true
      this.balle.position.set(j.x + (h.x - j.x) * (0.18 + aller * 0.64), 0.75 + Math.sin((v % 0.5) * 2 * Math.PI) * 0.6, j.z + (h.z - j.z) * (0.18 + aller * 0.64))
      this.balle.rotation.x += dt * 6
    }
    if (r.t - r.dernierSon > (jeu.rythme ?? 99)) {
      r.dernierSon = r.t
      if (jeu.son === 'ronron') this.crier(h, 'ronron')
      else if (!r.parle || jeu.son !== 'mots') jouerSon(jeu.son as Son, h.genre)
    }
    if (jeu.signe && Math.random() < dt * 3) this.signes.lancer(jeu.signe, new Vector3((h.x + j.x) / 2, Math.max(h.corps.hauteur + h.y, 1) + 0.05 + this.hausse * 0.5, (h.z + j.z) / 2 + 0.1))
    if (r.t < jeu.duree) return
    // Fini : Alma est ravie si c'était son envie.
    this.hausse = 0
    if (jeu.porte) {
      const p = this.placeAutour(h, 0.7)
      j.x = p.x
      j.z = p.z
    }
    if (h.genre === 'chat' && this.envie?.jeu === jeu.id) {
      this.envie = null
      this.prochaineEnvie = entre(ENTRE_ENVIES)
      this.envieBulle.montrer(null)
      for (let i = 0; i < 7; i++) this.signes.lancer(i % 2 ? 'etoile' : 'coeur', new Vector3(h.x + (Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.5, h.z), 0.4)
      jouerSon('ronron')
    }
    this.quitter()
    this.surFini(h, jeu)
  }

  /** Hauteur ajoutée à l'enfant qui joue (quand Papa le porte). */
  hausse = 0

  // ---------- À chaque image ----------
  image(dt: number, temps: number) {
    const p = periode(this.heure())
    if (p !== this.moment) {
      this.moment = p
      // Un nouveau moment de la journée : chacun change d'activité, à quelques secondes d'écart.
      this.habitants.forEach((h, i) => (h.reste = Math.min(h.reste, i * 1.5)))
    }

    if (this.scene2) {
      const s = this.scene2
      if (!s.commencee) {
        s.t += dt
        if (s.pret()) {
          s.commencee = true
          s.t = 0
        } else if (s.t > 40) this.finirScene()
      } else {
        s.t += dt
        s.jouer?.(s.t, dt)
        if (s.t > s.duree) this.finirScene()
      }
    } else if (!this.rencontre) {
      this.prochaineScene -= dt
      if (this.prochaineScene < 0) {
        this.prochaineScene = entre(ENTRE_SCENES)
        if (this.moment === 'jour') this.lancerScene()
      }
    }

    this.compagnie.image(dt)
    this.visites.image(dt, this.heure(), this.rencontre?.h)
    for (const h of this.habitants) {
      const occupe = h === this.rencontre?.h || this.scene2?.membres.includes(h)
      if (!occupe && h.reste <= 0 && h.etat === 'fait') this.changer(h)
    }

    this.couverts.visible = this.repas || this.prise === 'table1'
    // Tant que l'enfant est à table, personne ne se lève avant la fin du repas.
    if (this.prise === 'table1') for (const h of this.habitants) if (this.mange(h) && (this.repas || h.activite!.id === 'gouter')) h.reste = Math.max(h.reste, 5)
    this.seRegarder(dt)
    const chasse = this.habitants.find((h) => h.activite?.bouge === 'balle' && h.etat === 'fait' && h !== this.rencontre?.h)
    if (chasse && this.proie) this.balle.visible = false
    else if (chasse) this.rouler(dt, chasse)
    else if (this.rencontre?.jeu?.id !== 'balle') this.balle.visible = false
    if (!chasse) this.proie = null

    for (const h of this.habitants) h.image(dt, temps, this.joueur, chasse ? (this.proie ?? this.roule) : null, this.habitants)
    if (this.rencontre) this.avecLui(dt)
    else this.hausse = 0

    this.rythme += dt
    if (this.rythme > 1.3) {
      this.rythme = 0
      const ici = pieceEn(this.joueur.x, this.joueur.z)
      for (const h of this.habitants) {
        const s = h.activite?.signe
        if (!s || (h.etat !== 'fait' && h.etat !== 'mene') || h === this.rencontre?.h) continue
        const couche = h.dort && !estPetit(h)
        this.signes.lancer(s, new Vector3(h.x + (couche ? Math.sin(h.corps.groupe.rotation.y) * -1.2 : 0), h.y + (couche ? 0.75 : h.corps.hauteur * 0.85), h.z + (couche ? Math.cos(h.corps.groupe.rotation.y) * -1.2 : 0)), 0.26)
        // On entend Papa jouer quand on est dans la même pièce.
        if (h.activite?.objets?.includes('guitare') && pieceEn(h.x, h.z) === ici) jouerSon('guitare')
      }
    }
    const guitare = this.membre('papa')
    baisserMusique(this.rencontre?.etape === 'jeu' && ['parler', 'aider', 'danser', 'merci'].includes(this.rencontre.jeu!.id) || (guitare.activite?.id === 'guitare' && guitare.etat === 'fait' && pieceEn(guitare.x, guitare.z) === pieceEn(this.joueur.x, this.joueur.z)))
    this.envies(dt, temps)
    this.signes.animer(dt)
  }

  /** La balle roule, ralentit et rebondit ; Alma la repousse quand elle l'attrape. */
  private rouler(dt: number, alma: Habitant) {
    const b = this.roule
    if (!this.balle.visible) {
      const p = pointAuHasard(alma.marcheur, 1.5)
      Object.assign(b, { x: p.x, z: p.z, vx: 0, vz: 0 })
      this.balle.visible = true
    }
    const d = Math.hypot(b.x - alma.x, b.z - alma.z)
    if (d < 0.6 && Math.hypot(b.vx, b.vz) < 0.15 && Math.random() < dt * 1.5) {
      const p = pointAuHasard(b, 2.2)
      const l = Math.hypot(p.x - b.x, p.z - b.z) || 1
      Object.assign(b, { vx: ((p.x - b.x) / l) * 3, vz: ((p.z - b.z) / l) * 3 })
    }
    if (!estLibre(b.x + b.vx * dt, b.z, 0.12)) b.vx *= -0.7
    if (!estLibre(b.x, b.z + b.vz * dt, 0.12)) b.vz *= -0.7
    b.x += b.vx * dt
    b.z += b.vz * dt
    const f = Math.exp(-dt * 1.1)
    b.vx *= f
    b.vz *= f
    this.balle.position.set(b.x, 0.12, b.z)
    this.balle.rotation.x += b.vz * dt * 9
    this.balle.rotation.z -= b.vx * dt * 9
  }

  /** De petites envies, montrées par une bulle. Si l'on n'y répond pas, elle passe à autre chose. */
  private envies(dt: number, temps: number) {
    const alma = this.membre('alma')
    const avec = this.rencontre?.h === alma
    if (this.almaDemande) {
      this.envie = null
      this.envieBulle.montrer(null)
      this.prochaineEnvie = Math.max(this.prochaineEnvie, 15)
    }
    if (this.envie) {
      this.envie.reste -= avec ? 0 : dt
      if (this.envie.reste <= 0) {
        this.envie = null
        this.envieBulle.montrer(null)
        this.prochaineEnvie = entre(ENTRE_ENVIES)
      }
    } else if (!alma.activite?.dort) {
      this.prochaineEnvie -= dt
      if (this.prochaineEnvie < 0) {
        const [jeu, dessin] = ([['nourrir', 'gamelle'], ['plumeau', 'plumeau'], ['caresser', 'calin']] as [string, ImageId][])[Math.floor(Math.random() * 3)]
        this.envie = { jeu, reste: 28 }
        this.envieBulle.montrer(dessin)
        if (pieceEn(alma.x, alma.z) === pieceEn(this.joueur.x, this.joueur.z)) jouerSon('miaou')
      }
    }
    // Pendant qu'on est avec elle, les grosses images prennent la place de la bulle.
    this.envieBulle.animer(dt, temps, alma.x, alma.y + (avec ? -50 : 0.62), alma.z)
  }

  /** Dans quelles pièces y a-t-il quelqu'un ? (pour les essais) */
  ou(): Record<string, [PieceId | null, string | undefined, string]> {
    return Object.fromEntries(this.habitants.map((h) => [h.id, [pieceEn(h.x, h.z), h.activite?.id, h.etat]]))
  }

  liberer() {
    this.compagnie.liberer()
    this.finirScene()
    this.quitter()
    for (const h of this.habitants) if (h.activite && !h.jeux && h.genre !== 'animal' && !h.activite.id.startsWith('ami') && h.activite.bouge !== 'suivre') souvenirs.set(h.id, { activite: h.activite.id, lieu: h.lieu, reste: Math.max(10, h.reste), x: h.marcheur.x, z: h.marcheur.z })
    this.signes.liberer()
    baisserMusique(false)
  }
}
