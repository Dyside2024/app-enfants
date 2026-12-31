import { Group, Mesh, Vector3, type MeshBasicMaterial, type Object3D } from 'three'
import { GRAIN_BOUTIQUE, oublierFormes } from '../../animaux/bete'
import { meteoDe } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import type { Point } from '../../appartement/deplacement'
import { prevoirObjets } from '../../appartement/famille/pantin'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import { bille, type Pieces } from '../../appartement/decor/formes'
import { Particules } from '../../modules/jeux/scene3d/base'
import { boitesDe } from '../../rendu/volume'
import { souderMatieres } from '../../rendu/matieres'
import type { Profil } from '../../stockage/db'
import { jouerBravo, jouerCarte, jouerDing } from '../../ui/bruitages'
import { Atelier } from '../../velo/atelier'
import { oublierFeuilles } from '../../velo/decor'
import { oublierMatieres, villeSous } from '../../velo/matieres'
import { Passant, type Poste } from '../base/gens'
import { MondeLibre, type Ecran } from '../base/monde'
import { inviter } from '../base/proches'
import type { Cadre, Coin, Partie } from '../base/types'
import { arbre, banc, place } from '../decor/nature'
import type { ImageId } from '../images'
import { fabriquerCopain, PRENOMS } from '../personnages/camarades'
import { ENTRE_ENFANTS } from '../personnages/echanges'
import { auto, camion, feu, interieur, perche } from './decor'
import { alentours, colonne, cour, facade } from './facades'
import { fabriquerGens, FICHES_GENS } from './gens'
import { Adopter } from './adoption'
import { Animalerie } from './animalerie'
import { ACTIVITES, type ActiviteId } from './activites'
import { garnir } from './associer'
import { ascenseurMaison, fresque, MonterChezNous } from './jeuxMaisons'
import { nichoir, oiseau } from './objets'
import { ARBRE_CHAT, ASCENSEUR, CABINE, ARBRES, BANCS, CAMION, FILES, LAMPES, LIEUX, lieuDe, milieu, MUR, ou, PASSAGE, PERCHE, PLAFOND, PLAN_RUE, type LieuId } from './plan'
import { Quetes } from './quetes'
import { plaque } from './vignettes'

/*
 * Une rue de Paris : la maison, le magasin, la boulangerie, un immeuble haussmannien, le bricolage, la pharmacie, la caserne et l'animalerie.
 * On entre partout : quand l'enfant passe une porte, la façade se soulève comme celle d'une maison de poupée (`changerLieu`).
 */

const PI = Math.PI
/** De combien une façade monte pour laisser voir la pièce. */
const LEVEE = 20
const doux = (k: number) => k * k * (3 - 2 * k)

interface Facade {
  id: LieuId
  g: Group
  leve: number
}
interface Voiture {
  o: Mesh
  x: number
  v: number
  sens: 1 | -1
}
interface Vol {
  o: Object3D
  de: Vector3
  a: Vector3
  t: number
  duree: number
  haut: number
  fin?: () => void
}
type CoinRue = Coin & { lieu: LieuId | null }

export class Rue extends MondeLibre {
  /** Où est l'enfant : dans un des lieux, ou dehors. */
  lieu: LieuId | null = null
  /** Une activité décide elle-même du lieu à montrer. */
  force: LieuId | null | undefined
  readonly pieces = new Map<LieuId, Group>()
  readonly gens = new Map<string, Passant>()
  readonly eau = new Particules(110, false, 0.75)
  readonly etincelles = new Particules(70, true, 0.9)
  readonly cour: Group
  /** Le camion des pompiers, dans son garage. */
  camion!: Mesh
  readonly colonne = colonne()
  etals!: ReturnType<typeof garnir>
  /** L'ascenseur de la maison : ses portes et ses lumières. */
  ascenseur!: ReturnType<typeof ascenseurMaison>
  readonly quetes: Quetes
  readonly animalerie: Animalerie
  private facades: Facade[] = []
  private dedans = new Map<LieuId, Passant[]>()
  private dehors: Passant[] = []
  private voitures: Voiture[] = []
  private vols: Vol[] = []
  private bonshommes: { rouge: Mesh; vert: Mesh }[] = []
  /** Le temps qu'il reste aux piétons pour traverser. */
  pietons = 0
  private cadeau: Group
  private oiseau: Mesh
  private soleil = new Vector3()

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_RUE, profil, depart, prevenir, meteoDe('rue'))
    Atelier.nuit = moment !== 'jour'
    villeSous(this.meteo, [FILES.ouest, FILES.est], [MUR + 0.05, MUR + 1.3])
    this.scene.add(this.eau.mesh, this.etincelles.mesh)
    this.cour = cour()
    this.cour.visible = false
    this.scene.add(this.cour)
    this.construire()
    // Le nichoir fabriqué par l'enfant, accroché à l'arbre.
    this.cadeau = new Group()
    this.cadeau.position.set(ARBRE_CHAT.x, 1.55, ARBRE_CHAT.z + 0.28)
    this.cadeau.add(this.objet(nichoir('#ffc531', '#e8483f'), 0, 0, 0, true))
    this.oiseau = this.objet(oiseau(), 0, 0.52, 0)
    this.cadeau.add(this.oiseau)
    this.cadeau.visible = nichoirs.has(profil.id)
    this.scene.add(this.cadeau)
    this.peupler(autres)
    this.quetes = new Quetes(this)
    this.animalerie = new Animalerie(this)
    this.coins = this.lesCoins()
    prevoirObjets('guitareSeche', 'lanceMain', 'casquePompier')
    this.pret(moment)
    this.eclairage.lampes.forEach((x) => (x.force = moment === 'jour' ? 0 : 1))
    this.suivreSoleil(true)
    this.changerLieu(ou(this.marcheur.x, this.marcheur.z, null), true)
  }

  // ---------- Le décor ----------
  private construire() {
    for (const l of LIEUX) {
      const f = facade(l.id)
      this.facades.push({ id: l.id, g: f.groupe, leve: 0 })
      this.scene.add(f.groupe)
      this.pieces.set(l.id, this.meubler(l.id))
    }
    this.scene.add(alentours(), this.colonne)
    const a = arbre(5, 1.02)
    this.planter(a, ARBRE_CHAT.x, ARBRE_CHAT.z, [ARBRE_CHAT.x - 1.6, MUR, ARBRE_CHAT.x + 1.6, ARBRE_CHAT.z - 0.1])
    ARBRES.forEach(([x, z], i) => this.planter(arbre(i * 3 + 1, 1), x, z, [x - 5, 0, x + 5, z - 0.2]))
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    for (const [x, z] of BANCS) this.poser(banc(1.75), x, 0, z)
    for (const [x, z, ry] of [[PASSAGE.x - 2, 10.2, 0], [PASSAGE.x + 2, 16.2, PI]] as const) {
      this.poser(feu(), x, 0, z, ry)
      const s = ry ? -1 : 1
      const lampe = (c: string, y: number) => {
        const o = this.objet([bille(c, 0, 0, 0, [0.1, 0.1, 0.05])], x, y, z + s * 0.11, false, this.lueur.clone())
        ;(o.material as typeof this.lueur).emissiveIntensity = 1.2
        return o
      }
      this.bonshommes.push({ rouge: lampe('#ff3b30', 2.33), vert: lampe('#35d06a', 2.06) })
    }
    fresque(this)
    this.ascenseur = ascenseurMaison(this)
    this.etals = garnir(this)
    this.camion = this.mobile('caserne', camion(), CAMION.x, 0, CAMION.z, true)
    this.mobile('caserne', perche(PERCHE.haut), PERCHE.x, 0, PERCHE.z, true)
    this.voitures = ([['#e8685a', 'auto', 1], ['#5aa7d8', 'camionnette', -1], ['#f4f1ea', 'taxi', 1], ['#7fbf8a', 'auto', -1]] as const).map(([c, sorte, sens], i) => {
      const o = this.objet(auto(c, sorte), 0, 0, sens > 0 ? FILES.est : FILES.ouest, true)
      o.rotation.y = sens > 0 ? 0 : PI
      return { o, x: 9 + i * 17, v: 0, sens }
    })
  }

  /** L'intérieur d'un lieu : soudé, et montré seulement quand sa façade est ouverte. */
  private meubler(id: LieuId): Group {
    const g = new Group()
    const x = milieu(id)
    const { pieces, lueurs, plaques } = interieur(id)
    const p = place(pieces, x, 0, 0)
    this.volume.occuper(boitesDe(p))
    const o = new Mesh(souderMatieres(p), this.matiere)
    o.castShadow = o.receiveShadow = true
    g.add(o, new Mesh(souderMatieres(place(lueurs, x, 0, 0)), this.lueur))
    for (const [image, t, px, py, pz] of plaques) g.add(plaque(image, t, x + px, py, pz))
    g.visible = false
    this.scene.add(g)
    // Deux lampes par pièce, pour le soir.
    const l = lieuDe(id)
    for (const k of [0.28, 0.72]) this.plafonniers.push({ x: l.x0 + (l.x1 - l.x0) * k, y: PLAFOND - 0.5, z: 3.2, force: 1 })
    return g
  }
  /** Un objet qui bouge, dans un lieu : il se cache avec lui. */
  mobile(id: LieuId, g: Pieces, x: number, y: number, z: number, ombre = false): Mesh {
    const o = this.objet(g, x, y, z, ombre)
    this.pieces.get(id)!.add(o)
    return o
  }
  afficherPlaque(id: LieuId, image: ImageId, t: number, x: number, y: number, z: number, fond?: string, bord?: string): Mesh {
    const o = plaque(image, t, x, y, z, fond, bord)
    this.pieces.get(id)!.add(o)
    return o
  }
  oter(...objets: Object3D[]) {
    for (const o of objets) {
      o.removeFromParent()
      o.traverse((q) => {
        const m = q as Mesh
        m.geometry?.dispose()
        const matiere = m.material as MeshBasicMaterial | undefined
        if (matiere && (matiere as unknown) !== this.matiere && matiere.map) {
          matiere.map.dispose()
          matiere.dispose()
        }
      })
    }
    this.vols = this.vols.filter((v) => !objets.includes(v.o))
  }
  /** Fait voler un objet en arc. */
  voler(o: Object3D, a: [number, number, number], duree = 0.55, haut = 0.6, fin?: () => void) {
    this.vols.push({ o, de: o.position.clone(), a: new Vector3(...a), t: 0, duree, haut, fin })
  }

  // ---------- Les gens ----------
  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    for (const f of FICHES_GENS) {
      const p = new Passant({ id: f.id, nom: f.nom, corps: fabriquerGens(f.id), terrain, echanges: () => this.quetes.echanges(f.id), hauteur: f.voix, recul: 1.15 }, scene)
      p.aller({ ou: [milieu(f.lieu) + f.ou[0], f.ou[1]], angle: f.ou[2], geste: f.geste, objets: f.objets }, true)
      p.corps.groupe.visible = false
      p.image(0, 0, this.marcheur)
      this.gens.set(f.id, p)
      this.dedans.set(f.lieu, [...(this.dedans.get(f.lieu) ?? []), p])
    }
    const enfants = autres.filter((p) => p.id !== this.profil.id).slice(0, 2).map((p) => new Passant({ id: p.id, nom: p.prenom, corps: fabriquerEnfant(p), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const copains = [0, 2].map((i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: fabriquerCopain(i), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const seul = (x: number, z: number, angle: number, geste: string, objets?: readonly string[]): Poste[] => [{ ou: [x, z], angle, geste, objets }]
    const jeux = [seul(7.2, 9.6, 0.4, 'saluer'), seul(15.6, 9.7, PI, 'porterObjet', ['porte-croissant']), seul(20.4, 8.6, PI, 'encourager'), seul(38.8, 9.6, 0.2, 'danser'), seul(50.6, 9.4, -0.5, 'lecher', ['glace']), seul(24.6, 18.2, 0, 'danser'), seul(48.4, 17.6, 0.4, 'saluer')]
    for (const e of [...enfants, ...copains]) this.reunir([e], jeux)
    const deux = (x: number, z: number, a: number, g1: string, g2: string, e = 0.42): Poste[] => [-1, 1].map((s, i) => ({ ou: [x + s * e * Math.cos(a), z - s * e * Math.sin(a)], angle: a - s * 0.35, geste: i ? g2 : g1 }))
    const surBanc = ([x, z]: [number, number]): Poste[] => [-0.42, 0.42].map((d, i) => ({ ou: [x + d, z + 0.72], angle: 0, geste: i ? 'assis' : 'parler', siege: { x: x + d, y: 0.48, z: z + 0.04 } }))
    inviter(this, {
      deux: [...BANCS.map(surBanc), deux(10.6, 9.6, 0.2, 'parler', 'ecouter'), deux(33.8, 9.4, 0.3, 'parler', 'rire'), deux(44.6, 9.5, -0.2, 'parler', 'ecouter')],
      musique: [[{ ou: [28.6, 17.8], angle: 0.2, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, { ou: [27.6, 17.8], angle: 0.4, geste: 'chanter', objets: ['micro'], signe: 'note' }]],
      seul: [seul(40.8, 9.7, 0.3, 'photo'), seul(5.6, 17.8, 0, 'saluer'), seul(49, 9.6, PI, 'encourager')],
    })
    this.dehors = [...this.passants]
  }
  /** Ajoute quelqu'un dans la pièce, le temps d'une activité. */
  accueillir(p: Passant) {
    this.passants.push(p)
  }
  renvoyer(p: Passant) {
    this.passants = this.passants.filter((q) => q !== p)
    p.corps.groupe.visible = false
    p.image(0, 0, this.marcheur)
    p.corps.groupe.removeFromParent()
  }

  // ---------- Les bulles ----------
  private lesCoins(): Coin[] {
    const coins: CoinRue[] = []
    for (const l of LIEUX) {
      coins.push({ id: 'porte-' + l.id, lieu: null, nom: l.nom, image: l.id, couleur: l.couleur, objet: [l.porte, 2.2, MUR + 0.3], devant: [l.porte, MUR + 1], ouvrir: () => this.marcheur.aller({ x: l.porte, z: MUR - 2.5 }, true) })
      coins.push({ id: 'rue-' + l.id, lieu: l.id, nom: 'Sortir dans la rue', image: 'rue', couleur: '#e0a030', objet: [l.porte, 0.9, MUR], devant: [l.porte, MUR - 0.75], ouvrir: () => void this.reculer() })
    }
    for (const a of ACTIVITES) coins.push({ id: a.id, lieu: a.lieu, nom: a.nom, image: a.image, couleur: a.couleur, objet: a.objet, devant: a.devant, zone: a.id === 'ascenseur' ? [CABINE.x - 0.95, 0, CABINE.x + 0.95, 2.9, CABINE.z + 0.75] : undefined, ouvrir: () => a.jouer(this), prevoir: a.prevoir && (() => a.prevoir!(this)) })
    coins.push(...this.animalerie.coins().map((c) => ({ ...c, lieu: 'animalerie' as const })))
    coins.push({ id: 'sortir', lieu: 'maison', nom: "Rentrer dans l'appartement", image: 'maison', couleur: '#b5703a', objet: [ASCENSEUR.x, 1.45, ASCENSEUR.devant], devant: [ASCENSEUR.x, ASCENSEUR.devant + 0.65], zone: [ASCENSEUR.x - 0.95, 0, ASCENSEUR.x + 0.95, 2.9, ASCENSEUR.devant], ouvrir: () => new MonterChezNous(this) })
    coins.push({ id: 'feu', lieu: null, nom: 'Traverser la rue', image: 'feuPieton', couleur: '#35b860', objet: [PASSAGE.x - 2, 2.9, 10.2], devant: [PASSAGE.x - 1.4, 9.8], ouvrir: () => this.traverser() })
    coins.push({ id: 'feu2', lieu: null, nom: 'Traverser la rue', image: 'feuPieton', couleur: '#35b860', objet: [PASSAGE.x + 2, 2.9, 16.2], devant: [PASSAGE.x + 1.4, 16.7], ouvrir: () => this.traverser() })
    for (const c of coins) {
      const avant = c.cache
      c.cache = () => c.lieu !== this.lieu || !!avant?.()
    }
    return coins
  }
  /** Le petit bonhomme passe au vert : les voitures s'arrêtent, et l'enfant traverse. */
  private traverser() {
    this.pietons = 8
    jouerDing()
    const nord = this.marcheur.z < 13
    this.marcheur.aller({ x: PASSAGE.x, z: nord ? 17 : 9.2 }, true)
    this.reussir('feu', this.marcheur.x, this.marcheur.z, false)
  }
  override guider() {
    this.quetes.guider()
  }
  override sousLeDoigt(px: number, py: number) {
    return this.animalerie.toucher(px, py) ?? super.sousLeDoigt(px, py)
  }
  protected override vivants() {
    return [...super.vivants(), ...this.animalerie.vivants, ...(this.partie instanceof Adopter ? this.partie.vivants() : [])]
  }
  /** La flèche fait d'abord sortir dans la rue. */
  override reculer(): boolean {
    if (!this.lieu) return false
    const l = lieuDe(this.lieu)
    this.sortirVers({ x: l.porte, z: MUR + 1.7 })
    return true
  }

  /** Une activité est réussie. */
  reussir(id: ActiviteId | 'feu', x: number, z: number, fete = true) {
    if (fete) {
      jouerBravo()
      this.feter({ x, z }, 12, 1.4)
    }
    this.quetes.reussi(id)
  }
  coeur(x: number, y: number, z: number) {
    this.signes.lancer('coeur', new Vector3(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.3, z), 0.34)
  }
  accrocherNichoir() {
    nichoirs.add(this.profil.id)
    this.cadeau.visible = true
  }
  override commencer(p: Partie) {
    this.quetes.poser()
    super.commencer(p)
  }
  override arreterPartie() {
    if (!this.partie) return
    super.arreterPartie()
    this.force = undefined
    this.quetes?.reprendre()
  }

  // ---------- Entrer et sortir ----------
  private changerLieu(la: LieuId | null, direct = false) {
    if (la === this.lieu && !direct) return
    this.lieu = la
    if (!direct) jouerCarte()
    for (const p of this.passants) {
      p.corps.groupe.visible = false
      p.image(0, this.temps, this.marcheur)
    }
    this.passants = la ? [...(this.dedans.get(la) ?? [])] : [...this.dehors]
    for (const p of this.passants) p.corps.groupe.visible = true
    // Dedans, les façades voisines ne font plus d'ombre sur la pièce.
    for (const f of this.facades) for (const o of f.g.children) o.castShadow = !la && !SANS_OMBRE.has(o.name)
    if (direct) for (const f of this.facades) f.leve = f.id === la ? 1 : 0
    this.rendu.shadowMap.needsUpdate = true
  }
  /** Les ombres restent fines : le soleil n'éclaire que les environs de l'enfant. */
  private suivreSoleil(direct = false) {
    const { x } = this.joueur.groupe.position
    const t = this.jour.target.position
    if (direct) {
      this.soleil.copy(this.jour.position).sub(t)
      const c = this.jour.shadow.camera
      Object.assign(c, { left: -21, right: 21, top: 21, bottom: -21 })
      c.updateProjectionMatrix()
      t.setX(x || this.marcheur.x)
    } else if (Math.abs(x - t.x) < 8) return
    else t.setX(x)
    this.jour.position.copy(t).add(this.soleil)
    this.jour.target.updateMatrixWorld()
    this.rendu.shadowMap.needsUpdate = true
  }
  override changerMoment(moment: Moment) {
    super.changerMoment(moment)
    this.soleil?.copy(this.jour.position).sub(this.jour.target.position)
  }

  protected override get enfermee() {
    return !!this.lieu
  }
  /** Le carrelage du lieu où l'on est entré. */
  protected override reflet() {
    const l = this.lieu && lieuDe(this.lieu)
    return l ? { y: 0.02, force: 1, flou: 2.2, zone: [l.x0, 0, l.x1, MUR] as [number, number, number, number] } : null
  }

  protected vivre(dt: number) {
    const g = this.joueur.groupe.position
    this.changerLieu(this.force !== undefined ? this.force : ou(g.x, g.z, this.lieu))
    let ouvert = false
    for (const f of this.facades) {
      const but = f.id === this.lieu ? 1 : 0
      const avant = f.leve
      f.leve += Math.sign(but - f.leve) * Math.min(Math.abs(but - f.leve), dt / 0.55)
      f.g.position.y = doux(f.leve) * LEVEE
      f.g.visible = f.leve < 1
      this.pieces.get(f.id)!.visible = f.leve > 0
      ouvert ||= f.leve > 0
      if (avant !== f.leve && f.leve === 0) this.rendu.shadowMap.needsUpdate = true
    }
    this.cour.visible = ouvert
    this.suivreSoleil()
    for (const v of [...this.vols]) {
      v.t += dt
      const k = Math.min(1, v.t / v.duree)
      v.o.position.lerpVectors(v.de, v.a, doux(k))
      v.o.position.y += Math.sin(k * PI) * v.haut
      if (k < 1) continue
      this.vols = this.vols.filter((q) => q !== v)
      v.fin?.()
    }
    this.eau.animer(dt)
    this.etincelles.animer(dt)
    this.rouler(dt)
    this.quetes.image(dt)
    this.quetes.apres(dt)
    this.animalerie.image(dt)
    if (this.cadeau.visible) this.oiseau.position.y = 0.52 + Math.max(0, Math.sin(this.temps * 5)) * (Math.sin(this.temps * 0.6) > 0.4 ? 0.05 : 0)
  }

  /** Quelques voitures, qui s'arrêtent toujours pour laisser passer. */
  private rouler(dt: number) {
    this.pietons = Math.max(0, this.pietons - dt)
    const vert = this.pietons > 0
    for (const f of this.bonshommes) {
      f.rouge.visible = !vert
      f.vert.visible = vert && (this.pietons > 2 || Math.sin(this.temps * 12) > 0)
    }
    const camionDehors = this.force === null && this.camion.position.z > 7
    const gens = [this.joueur.groupe.position, ...super.vivants().map((g) => g.position)]
    for (const v of this.voitures) {
      const z = v.o.position.z
      v.o.visible = !this.lieu && !camionDehors
      const devant = (x: number) => (x - v.x) * v.sens
      let libre = 9
      for (const p of gens) if (Math.abs(p.z - z) < 1.6 && devant(p.x) > -1 && devant(p.x) < 9) libre = Math.min(libre, devant(p.x) - 2.6)
      for (const w of this.voitures) if (w !== v && w.sens === v.sens && devant(w.x) > 0) libre = Math.min(libre, devant(w.x) - 4.4)
      const ligne = devant(PASSAGE.x) - 1.5 - PASSAGE.l / 2
      if (vert && ligne > 0) libre = Math.min(libre, ligne)
      const but = Math.max(0, Math.min(3.4, libre * 1.3))
      v.v += (but - v.v) * Math.min(1, dt * (but < v.v ? 7 : 1.6))
      v.x += v.sens * v.v * dt
      // Elle disparaît au bout de la rue et revient de l'autre côté.
      const L = this.plan.taille[0]
      if (v.x > L + 14) v.x = -14
      if (v.x < -14) v.x = L + 14
      v.o.position.x = v.x
      v.o.position.y = Math.sin(this.temps * 9 + v.x) * 0.008 * v.v
    }
    // Une voiture est solide : on en fait le tour, comme d'un banc.
    this.terrain.mobiles = this.voitures.filter((v) => v.o.visible).map(({ x, o: { position: { z } } }) => [x - 1.42, z - 0.68, x + 1.42, z + 0.68])
  }

  // ---------- La caméra ----------
  protected override cadreMarche(): Cadre {
    const { x, z } = this.joueur ? this.joueur.groupe.position : this.marcheur
    const aspect = this.camera.aspect
    if (this.lieu) {
      const l = lieuDe(this.lieu)
      const c = (l.x0 + l.x1) / 2
      const haut = Math.max(6.6, Math.min(5 / aspect, 9.4))
      const jeu = Math.max(0, (l.x1 - l.x0) / 2 - (haut * aspect) / 2 + 0.5)
      return { x: c + Math.max(-jeu, Math.min(jeu, x - c)), y: 1.05, z: Math.max(2.2, Math.min(4.6, z - 0.4)), haut, pente: 0.6 }
    }
    const [L] = this.plan.taille
    const sud = Math.max(0, Math.min(1, (z - 14) / 3))
    // En arrivant, on découvre d'abord les façades.
    const arrivee = Math.max(0, Math.min(1, (3.4 - this.temps) / 1.6))
    const k = Math.max(sud, arrivee)
    const haut = Math.max(9.4 + k * 2.6, Math.min(7 / aspect, 15))
    const demi = (haut * aspect) / 2
    return { x: Math.max(Math.min(L / 2, demi - 2), Math.min(Math.max(L / 2, L + 2 - demi), x)), y: 1.9 + k * 2.4, z: Math.max(8.4, Math.min(14, z)), haut, pente: 0.36 - k * 0.24 }
  }

  override liberer() {
    this.quetes.liberer()
    this.animalerie.liberer()
    super.liberer()
    oublierFormes(GRAIN_BOUTIQUE)
    Atelier.oublier()
    oublierMatieres()
    oublierFeuilles()
  }
}
/** Les enfants qui ont déjà fabriqué un nichoir : il reste dans l'arbre jusqu'à ce que l'app se ferme. */
const nichoirs = new Set<string>()
const SANS_OMBRE = new Set(['bitume', 'paves', 'granit', 'dalle', 'pierre', 'refend', 'ardoise', 'zinc', 'fenetre', 'or', 'lueur', 'terre', 'uni'])
