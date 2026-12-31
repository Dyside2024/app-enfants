import { Group, Mesh, MeshStandardMaterial, RingGeometry, Vector3, type MeshBasicMaterial, type Object3D } from 'three'
import type { Moment } from '../../app/moment'
import { bille, boite, type Pieces } from '../../appartement/decor/formes'
import type { Point } from '../../appartement/deplacement'
import { fabriquerMaman } from '../../appartement/famille/maman'
import { fabriquerPapa } from '../../appartement/famille/papa'
import { prevoirObjets } from '../../appartement/famille/pantin'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import { Particules } from '../../modules/jeux/scene3d/base'
import { souderMatieres } from '../../rendu/matieres'
import { boitesDe } from '../../rendu/volume'
import type { Profil } from '../../stockage/db'
import { jouerBravo, jouerCarte, jouerMouette, jouerVague } from '../../ui/bruitages'
import { Passant, type Poste } from '../base/gens'
import { MondeLibre, type Ecran } from '../base/monde'
import { Quetes } from '../base/quetes'
import type { Cadre, Coin, Doigt, Partie } from '../base/types'
import { banc, serie } from '../decor/nature'
import type { ImageId } from '../images'
import { matiereOnde } from '../parc/decor'
import { fabriquerCopain, PRENOMS } from '../personnages/camarades'
import { AVEC_MAMAN, AVEC_PAPA, echangesAvec, ENTRE_ENFANTS } from '../personnages/echanges'
import { fabriquerProche, VOIX } from '../personnages/proches'
import { aileMouette, aileRepliee, mouette, voilierDuLarge } from '../plage/decor'
import { plaque } from '../rue/vignettes'
import { auLoin, auventEtal, bitte, cabineBlanche, caisse, canot, casier, chalutier, etal, jetee, lanterne, mer, murDuQuai, phare, rayon, ROUGE_BLEU, socleGalets, tasDeFilets, tonneau } from './decor'
import { fabriquerGens, type GensId } from './gens'
import { Allumer, CAISSES, CerfVolant, Concert, crepes, Peche, Ricochets, SortieEnMer, TourDeGalets, Tri } from './jeux'
import { facade, hortensias, interieur, piedMicro, vitresAllumees } from './maison'
import './objets'
import { BANCS, BITTES, CABINES, CERF, CHALUTIER, dansMaison, EAU, ETAL, FILETS, GALETS, hauteur, LAMPES, LARGE, MAISON, MUR, PECHE, PHARE, PLAN_DIEPPE, RICOCHETS, SCENE, TABLE, TAS_CASIERS } from './plan'
import { LIEUX_JEUX, QUETES_DIEPPE } from './quetes'

/*
 * Dieppe : la maison de Papi Guitare et Fanny, le port et ses bateaux de pêche, le phare, la plage de galets.
 * Quand l'enfant passe la porte de la maison, sa façade se soulève, comme dans la rue de Paris.
 */

const PI = Math.PI
const LEVEE = 20
const doux = (k: number) => k * k * (3 - 2 * k)
interface Vol { o: Object3D; de: Vector3; a: Vector3; t: number; duree: number; haut: number; fin?: () => void }
interface Mouette { g: Group; ailes: Mesh[]; repliee: Mesh }

export class Dieppe extends MondeLibre {
  /** L'enfant est dans la maison. */
  dedans = false
  papi!: Passant
  fany!: Passant
  /** Le chalutier rouge et bleu, et la hauteur de son pont. */
  bateau!: Mesh
  readonly pont = 0.62
  /** La lampe du phare tourne toute seule. */
  tourLampe = true
  readonly quetes: Quetes
  readonly grains = new Particules(120, false, 0.9)
  private mer: ReturnType<typeof mer>
  private facade: Mesh
  private leve = 0
  private rayons: ReturnType<typeof rayon>[] = []
  private eclat = 0
  private piece: Group
  private lampe!: Mesh
  private flotte: { o: Mesh; y: number; a: number }[] = []
  private voiliers: { o: Mesh; v: number }[] = []
  private vagues: { o: Mesh<RingGeometry, MeshBasicMaterial>; t: number; taille: number; duree: number }[]
  private vols: Vol[] = []
  private posees: Mouette[] = []
  private rondes: Mouette[] = []
  private bruit = 3
  private arrivee: number

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_DIEPPE, profil, depart, prevenir)
    this.arrivee = depart ? 0 : 3.4
    this.grains.mesh.renderOrder = 6
    this.mer = mer(this.eclairage)
    this.scene.add(this.grains.mesh, ...this.mer.objets)
    this.facade = this.objet(facade(), 0, 0, 0, true)
    this.piece = this.meubler()
    this.construire()
    this.vagues = serie(10, () => {
      const o = new Mesh(new RingGeometry(0.86, 1, 32).rotateX(-PI / 2), matiereOnde())
      o.visible = false
      o.renderOrder = 3
      this.scene.add(o)
      return { o, t: 1, taille: 1, duree: 1 }
    })
    const gens = this.peupler(autres)
    this.coins = this.lesCoins()
    this.quetes = new Quetes(this, 'dieppe', {
      quetes: QUETES_DIEPPE, gens, lieux: LIEUX_JEUX,
      // Quelque chose de l'autre côté de la porte : la bulle montre la porte.
      relais: (x, z) => (dansMaison(x, z, false) === this.dedans ? null : [MAISON.porte, this.dedans ? 2 : 3.4, this.dedans ? MUR - 0.3 : MUR + 0.5]),
    })
    prevoirObjets('guitareSeche', 'micro')
    this.pret(moment)
    if (moment !== 'jour') {
      // Le soir, les fenêtres s'allument et les deux rayons du phare tournent.
      this.facade.add(new Mesh(souderMatieres(vitresAllumees()), this.lueur))
      this.eclat = moment === 'soir' ? 0.1 : 0.17
      this.rayons = [0, PI].map((a) => {
        const o = rayon(0)
        o.position.y = PHARE.balcon + 0.85
        o.rotation.set(-0.12, a, 0, 'YXZ')
        this.lampe.add(o)
        return o
      })
    }
    this.eclairage.lampes.forEach((x) => (x.force = moment === 'jour' ? 0 : 1))
    this.entrer(dansMaison(this.marcheur.x, this.marcheur.z, false), true)
  }

  // ---------- Le décor ----------
  private meubler(): Group {
    const g = new Group()
    // Le feu garde ses couleurs, même la nuit.
    const feu = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#ff9a3c', emissiveIntensity: 0.35 })
    const { pieces, lueurs } = interieur()
    this.volume.occuper(boitesDe(pieces))
    const o = new Mesh(souderMatieres(pieces), this.matiere)
    o.castShadow = o.receiveShadow = true
    g.add(o, new Mesh(souderMatieres(lueurs), this.lueur), this.objet([bille('#ffb52e', 0, 0.16, 0, [0.16, 0.24, 0.1]), bille('#f0803c', -0.14, 0.1, 0, [0.1, 0.16, 0.08]), bille('#ffe08a', 0.05, 0.1, 0.05, [0.08, 0.13, 0.06])], 6.3, 0.12, 5.42, false, feu), this.objet(piedMicro(), SCENE.x - 1.75, 0, SCENE.z + 0.85))
    this.scene.add(g)
    for (const p of [SCENE, TABLE]) this.plafonniers.push({ x: p.x, y: MAISON.haut - 0.5, z: p.z, force: 1 })
    return g
  }
  private construire() {
    this.poser(hortensias())
    this.poser(murDuQuai())
    this.poser(jetee())
    this.poser(phare(), PHARE.x, 0, PHARE.z)
    this.lampe = this.objet(lanterne(), PHARE.x, 0, PHARE.z, false, this.lueur)
    const loin = this.objet(auLoin())
    loin.receiveShadow = false
    for (const x of BITTES) this.poser(bitte(), x, 0, MUR + 0.45)
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    for (const [x, z] of BANCS) this.poser(banc(1.75, '#2f6fae'), x, 0, z, PI)
    this.poser(tasDeFilets(), FILETS.x, 0, FILETS.z)
    this.poser(tonneau(), 13.9, 0, 13.1)
    ;([[-0.42, 0, 0], [0.42, 0, 0.05], [0, 0.31, 0.02]] as const).forEach(([x, y, z], i) => this.poser(casier(['#3f8f86', '#e08a3c', '#2f6fae'][i]), TAS_CASIERS.x + x, y, TAS_CASIERS.z + z, i * 0.06))
    // L'étal, son auvent et ses trois caisses, avec l'image de ce que l'on y met
    this.poser(etal(), ETAL.x, 0, ETAL.z)
    this.poserHaut(auventEtal(), ETAL.x, 0, ETAL.z, [ETAL.x - 2.2, ETAL.z - 3.4, ETAL.x + 2.2, ETAL.z - 0.4])
    CAISSES.forEach((c, i) => {
      this.poser([...caisse(['#3a8ee6', '#e8483f', '#ffb52e'][i]).map((g) => g.translate(0, c.y, 0)), boite(0.9, c.y, 0.5, '#b98a5b', 0, 0, 0, {}, 0.02)], c.x, 0, c.z)
      this.scene.add(plaque((['poisson', 'crabe', 'coquillage'] as ImageId[])[i], 0.42, c.x, c.y + 0.06, c.z + 0.335))
    })
    CABINES.forEach((z, i) => this.poser(cabineBlanche(['#2f6fae', '#e0342c', '#2fb380'][i]), 50.95, 0, z, -PI / 2))
    this.poser(socleGalets(), GALETS.x, 0, GALETS.z)
    this.poser([...canot('#2fb380'), boite(1.1, 0.14, 0.2, '#8a6b49', 0, -0.4, 0.5, {}, 0.02)].map((g) => g.rotateZ(0.22)), 47.6, 0.36, 12.3, 0.9)

    // Les bateaux de pêche, amarrés au quai
    const amarre = (g: Pieces, x: number, z: number, a: number, t = 1) => {
      const o = this.objet(g, x, EAU, z, true)
      o.rotation.y = a
      o.scale.setScalar(t)
      this.flotte.push({ o, y: EAU, a })
      return o
    }
    this.bateau = amarre(chalutier(ROUGE_BLEU, 5.2, 0, false), CHALUTIER.x, CHALUTIER.z, PI / 2)
    amarre(chalutier({ coque: '#2f8f6b', bande: '#ffc531', cabine: '#fdfaf0', toit: '#2f8f6b' }, 4.4, 1), 21.4, 10.45, PI / 2)
    amarre(chalutier({ coque: '#f4efe2', bande: '#2f6fae', cabine: '#ffffff', toit: '#2f6fae' }, 4.1, 2), 25.8, 10.5, -PI / 2)
    amarre(chalutier({ coque: '#e08a2c', bande: '#ffffff', cabine: '#fdfaf0', toit: '#8a3a2a' }, 4.2, 3), 14.6, 6.2, 0)
    amarre(canot('#e0342c'), 18, 6.4, 0.7)
    amarre(canot('#ffc531'), 34.7, 6.6, 0.15)
    this.voiliers = ([['#ffffff', '#ffffff', '#e0342c', 14, -26, 3], ['#2f4f86', '#fff8ea', '#2f6fae', 30, -40, 3.8], ['#e0342c', '#ffffff', '#ffc531', 46, -30, 2.8]] as const).map(([c, v, b, x, z, t], i) => {
      const o = this.objet(voilierDuLarge(c, v, b), x, EAU, z)
      o.scale.setScalar(t)
      o.rotation.y = i % 2 ? PI / 2 : -PI / 2
      return { o, v: i % 2 ? 0.25 : -0.2 }
    })
    const oiseau = (): Mouette => {
      const g = new Group()
      const ailes = [-1, 1].map((s) => this.objet(aileMouette(s), s * 0.08, 0.33, 0))
      const repliee = this.objet(aileRepliee())
      g.add(this.objet(mouette()), ...ailes, repliee)
      this.scene.add(g)
      return { g, ailes, repliee }
    }
    this.posees = ([[28.4, 0.41, MUR + 0.45], [34.5, 0, 14.8], [38.72, 0.87, 7.8], [43.4, -0.2, 10.5]] as const).map((p, i) => {
      const m = oiseau()
      m.g.position.set(p[0], p[1], p[2])
      m.g.rotation.y = i * 1.7
      for (const a of m.ailes) a.visible = false
      return m
    })
    this.rondes = serie(4, () => {
      const m = oiseau()
      m.repliee.visible = false
      return m
    })
  }

  // ---------- Les gens ----------
  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    const nouveau = (id: string, nom: string, corps: Passant['corps'], echanges: Passant['echanges'], voix: number, poste: Poste) => {
      const p = new Passant({ id, nom, corps, terrain, echanges, hauteur: voix, recul: 1.15 }, scene)
      p.aller(poste, true)
      this.passants.push(p)
      return p
    }
    const [porte, z] = [MAISON.porte, MUR + 1.35]
    this.papi = nouveau('papiGuitare', 'Papi Guitare', fabriquerProche('papiGuitare'), () => echangesAvec('papiGuitare'), VOIX.papiGuitare, { ou: [porte - 1.45, z], angle: 0.2, geste: 'saluer' })
    this.fany = nouveau('fany', 'Fanny', fabriquerProche('fany'), () => echangesAvec('fany'), VOIX.fany, { ou: [porte + 1.45, z], angle: -0.2, geste: 'saluer' })
    const papa = nouveau('papa', 'Papa', fabriquerPapa(), () => AVEC_PAPA, 0.62, { ou: [44.4, 17.4], angle: 0.5, geste: 'photo' })
    const maman = nouveau('maman', 'Maman', fabriquerMaman(), () => AVEC_MAMAN, 1.1, { ou: [32.6, 17.9], angle: PI, geste: 'assis', siege: { x: 32.6, y: 0.48, z: 18.76 } })
    const e = echangesAvec('maylis')
    const metier = (id: GensId, nom: string, voix: number, poste: Poste) => nouveau(id, nom, fabriquerGens(id), () => e, voix, poste)
    const pecheur = metier('pecheur', 'Le pêcheur', 0.58, { ou: [FILETS.x + 1.6, FILETS.z + 0.4], angle: 0.1, geste: 'saluer' })
    const poissonniere = metier('poissonniere', 'La poissonnière', 1.05, { ou: [ETAL.x + 0.6, ETAL.z - 1.35], angle: 0, geste: 'choisir' })
    const gardienne = metier('gardienne', 'La gardienne du phare', 0.95, { ou: [PHARE.x + 0.7, PHARE.z + 3.4], angle: -0.2, geste: 'saluer' })

    const seul = (x: number, zz: number, angle: number, geste: string, objets?: readonly string[]): Poste[] => [{ ou: [x, zz], angle, geste, objets }]
    const jeux = [seul(18.9, 15.6, 0.3, 'danser'), seul(44.6, 12.8, 0.4, 'accroupi'), seul(35, 16.2, -0.4, 'encourager'), seul(12.6, 17.6, 0.6, 'saluer'), seul(48, 16.6, -0.3, 'rire'), seul(24.8, 15.7, PI, 'encourager')]
    const enfants = autres.filter((p) => p.id !== this.profil.id).slice(0, 2).map((p) => new Passant({ id: p.id, nom: p.prenom, corps: fabriquerEnfant(p), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const copains = [6].map((i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: fabriquerCopain(i), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    for (const p of [...enfants, ...copains]) this.reunir([p], jeux)
    return new Map<string, { p: Passant; image: ImageId }>([
      ['papi', { p: this.papi, image: 'papi' }], ['fany', { p: this.fany, image: 'fany' }], ['papa', { p: papa, image: 'papa' }], ['maman', { p: maman, image: 'maman' }],
      ['pecheur', { p: pecheur, image: 'pecheur' }], ['poissonniere', { p: poissonniere, image: 'poissonniere' }], ['gardienne', { p: gardienne, image: 'gardienPhare' }],
    ])
  }
  /** Papi Guitare et Fanny reçoivent l'enfant : dans le salon, ou devant leur porte. */
  recevoir() {
    const [porte, z] = [MAISON.porte, MUR + 1.35]
    if (this.dedans) {
      this.papi.aller({ ou: [SCENE.x - 0.6, SCENE.z - 0.5], angle: 0.35, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, true)
      this.fany.aller({ ou: [TABLE.x - 0.2, TABLE.z - 1], angle: -0.2, geste: 'remuer', objets: ['cuillere'] }, true)
    } else {
      this.papi.aller({ ou: [porte - 1.45, z], angle: 0.2, geste: 'saluer' }, true)
      this.fany.aller({ ou: [porte + 1.45, z], angle: -0.2, geste: 'saluer' }, true)
    }
  }

  // ---------- Les bulles ----------
  private lesCoins(): Coin[] {
    const c = (id: string, nom: string, image: ImageId, couleur: string, objet: Coin['objet'], devant: Coin['devant'], ouvrir: Coin['ouvrir'], dedans = false): Coin => ({ id, nom, image, couleur, objet, devant, ouvrir, cache: () => this.dedans !== dedans })
    const { porte } = MAISON
    return [
      c('porte', 'Chez Papi Guitare et Fanny', 'maisonDieppe', '#c56a49', [porte, 2.5, MUR + 0.4], [porte, MUR + 1.05], () => this.marcheur.aller({ x: porte, z: MUR - 1.9 }, true)),
      c('dehors', 'Sortir sur le quai', 'pharePort', '#3f86b5', [porte, 0.9, MUR], [porte, MUR - 0.75], () => void this.reculer(), true),
      c('concert', 'Le concert avec Papi Guitare', 'guitare', '#8e6cef', [SCENE.x + 0.9, 1.5, SCENE.z + 0.9], [SCENE.x + 0.5, SCENE.z + 1.1], () => new Concert(this), true),
      c('crepes', 'Faire des crêpes avec Fanny', 'crepe', '#e6a23c', [TABLE.x + 0.2, 1.35, TABLE.z + 0.2], [TABLE.x, TABLE.z + 1.1], () => crepes(this), true),
      c('peche', 'Pêcher au bord du quai', 'canne', '#2fa3a0', [PECHE.x, 1.5, PECHE.z], [PECHE.x, PECHE.z + 0.6], () => new Peche(this)),
      c('chalutier', 'Partir sur le bateau de pêche', 'chalutier', '#2458a6', [CHALUTIER.x, 2.9, CHALUTIER.z + 0.6], [CHALUTIER.x, 13.4], () => new SortieEnMer(this)),
      c('tri', 'Trier la pêche', 'trier', '#3a8ee6', [ETAL.x, 2.2, ETAL.z + 0.9], [ETAL.x - 2.5, ETAL.z + 1.3], () => new Tri(this)),
      c('phare', 'Allumer le phare', 'pharePort', '#e0342c', [PHARE.x, 2.3, PHARE.z + 1.2], [PHARE.x - 0.2, PHARE.z + 1.9], () => new Allumer(this)),
      c('ricochets', 'Faire des ricochets', 'ricochet', '#4a9fa8', [RICOCHETS.x, 1, RICOCHETS.z], [RICOCHETS.x, RICOCHETS.z + 0.3], () => new Ricochets(this)),
      c('galets', 'La tour de galets', 'galets', '#8b8c8e', [GALETS.x, 1.2, GALETS.z], [GALETS.x - 1.35, GALETS.z + 0.35], () => new TourDeGalets(this)),
      c('cerfVolant', 'Le cerf-volant', 'cerfVolant', '#e85d9e', [CERF.x, 2, CERF.z], [CERF.x, CERF.z], () => new CerfVolant(this)),
      c('sortir', 'Rentrer à la maison', 'maison', '#5fae9a', [3, 1.7, 19.6], [3, 18.8], () => 'sortir'),
    ]
  }
  override guider() {
    this.quetes.guider()
  }
  /** La flèche fait d'abord sortir sur le quai. */
  override reculer(): boolean {
    if (!this.dedans) return false
    this.sortirVers({ x: MAISON.porte, z: MUR + 2.3 })
    return true
  }
  /** Une activité est réussie. */
  reussir(id: string, x: number, z: number, y = 1.4) {
    jouerBravo()
    this.feter({ x, z }, 12, y)
    this.quetes.reussi(id)
  }
  override commencer(p: Partie) {
    super.commencer(p)
    this.quetes.poser()
  }
  override arreterPartie() {
    if (!this.partie) return
    super.arreterPartie()
    this.quetes?.reprendre()
  }
  amarrer() {
    this.bateau.position.set(CHALUTIER.x, EAU, CHALUTIER.z)
    this.bateau.rotation.set(0, PI / 2, 0)
  }

  // ---------- Entrer et sortir ----------
  private entrer(la: boolean, direct = false) {
    if (la === this.dedans && !direct) return
    this.dedans = la
    if (!direct) jouerCarte()
    this.recevoir()
    this.facade.castShadow = !la
    if (direct) this.leve = la ? 1 : 0
    // Ceux qui sont dehors ne se voient plus depuis la pièce.
    for (const p of this.passants) p.corps.groupe.visible = !la || p === this.papi || p === this.fany
    this.rendu.shadowMap.needsUpdate = true
  }
  override changerMoment(moment: Moment) {
    super.changerMoment(moment)
    // Au bord de la mer, l'air est clair : on voit loin.
    Object.assign(this.scene.fog!, { near: 60, far: 260 })
  }

  // ---------- Ce qui vole et ce qui flotte ----------
  voler(o: Object3D, a: [number, number, number], duree = 0.55, haut = 0.6, fin?: () => void) {
    this.vols.push({ o, de: o.position.clone(), a: new Vector3(...a), t: 0, duree, haut, fin })
  }
  oter(...objets: Object3D[]) {
    for (const o of objets) {
      o.removeFromParent()
      o.traverse((q) => (q as Mesh).geometry?.dispose())
    }
    this.vols = this.vols.filter((v) => !objets.includes(v.o))
  }
  rond(x: number, z: number, taille = 0.8, duree = 1.1) {
    const r = this.vagues.find((q) => q.t >= 1) ?? this.vagues[0]
    Object.assign(r, { t: 0, taille, duree })
    r.o.position.set(x, EAU + 0.03, z)
  }
  eclabousser(x: number, z: number, n: number, force = 1) {
    for (let i = 0; i < n; i++) {
      const [a, v] = [Math.random() * PI * 2, (0.5 + Math.random()) * force]
      this.grains.lancer({ x: x + Math.sin(a) * 0.2, y: EAU, z: z + Math.cos(a) * 0.2, vx: Math.sin(a) * v, vy: (1.6 + Math.random() * 1.8) * force, vz: Math.cos(a) * v, duree: 0.8, taille: 0.05 + Math.random() * 0.05 * force, grossit: 0, gravite: 7 }, ['#ffffff', '#d9f4f8', '#a5e2ea'][i % 3])
    }
    this.rond(x, z, 0.5 + force * 0.8)
  }

  // ---------- La caméra ----------
  protected override cadreMarche(): Cadre {
    const { x, z } = this.joueur ? this.joueur.groupe.position : this.marcheur
    const { aspect } = this.camera
    if (this.dedans) {
      const haut = Math.max(6.6, Math.min(5 / aspect, 9.4))
      const jeu = Math.max(0, (MAISON.x1 - MAISON.x0) / 2 - (haut * aspect) / 2 + 0.5)
      return { x: MAISON.milieu + Math.max(-jeu, Math.min(jeu, x - MAISON.milieu)), y: 1, z: Math.max(7, Math.min(9.8, z - 0.4)), haut, pente: 0.6 }
    }
    // En arrivant, on découvre le port avant de rejoindre l'enfant.
    if (this.arrivee > 0) return { x: 17, y: 3.4, z: 11, haut: 13.5, pente: 0.2 }
    const c = super.cadreMarche()
    // Près de l'eau, on lève les yeux vers les bateaux et la mer ; devant la maison, vers sa façade.
    const k = doux(Math.max(0, Math.min(1, (18.5 - z) / 6)))
    const maison = doux(Math.max(0, Math.min(1, (14.5 - x) / 3)))
    return { ...c, x: Math.max((c.haut * aspect) / 2 - 3, Math.min(LARGE + 4 - (c.haut * aspect) / 2, c.x)), y: 0.7 + k * 1.1 + maison * 1.1, z: Math.max(4, Math.min(19, z - 0.5 - k * 0.5)), haut: c.haut + maison * 1.4, pente: 0.58 - k * 0.32 - maison * 0.1 * (1 - k) }
  }
  override toucher(sorte: Doigt['sorte'], x: number, y: number) {
    this.arrivee = 0
    super.toucher(sorte, x, y)
  }

  // ---------- À chaque image ----------
  protected override get enfermee() {
    return this.dedans
  }
  protected override reflet() {
    return this.dedans ? { y: 0.02, force: 0.8, flou: 2.4, zone: [MAISON.x0, MAISON.z0, MAISON.x1, MUR] as [number, number, number, number] } : { y: EAU, force: 0.75, flou: 1.4 }
  }
  protected override solAnimal(x: number, z: number) {
    return hauteur(x, z)
  }
  protected vivre(dt: number) {
    if (this.arrivee > 0) this.arrivee -= dt
    const g = this.joueur.groupe.position
    if (!this.partie || this.partie.marche) {
      this.hausse = hauteur(this.marcheur.x, this.marcheur.z)
      this.entrer(dansMaison(g.x, g.z, this.dedans))
    }
    for (const p of this.passants) if (p.etat !== 'mene') p.hausse = hauteur(p.x, p.z)
    const but = this.dedans ? 1 : 0
    const avant = this.leve
    this.leve += Math.sign(but - this.leve) * Math.min(Math.abs(but - this.leve), dt / 0.55)
    this.facade.position.y = doux(this.leve) * LEVEE
    this.facade.visible = this.leve < 1
    this.piece.visible = this.leve > 0
    if (avant !== this.leve && this.leve === 0) this.rendu.shadowMap.needsUpdate = true
    for (const v of [...this.vols]) {
      v.t += dt
      const k = Math.min(1, v.t / v.duree)
      v.o.position.lerpVectors(v.de, v.a, doux(k))
      v.o.position.y += Math.sin(k * PI) * v.haut
      if (k < 1) continue
      this.vols = this.vols.filter((q) => q !== v)
      v.fin?.()
    }
    this.grains.animer(dt)
    for (const r of this.vagues) {
      r.t = Math.min(1, r.t + dt / r.duree)
      r.o.visible = r.t < 1
      r.o.scale.setScalar(0.2 + r.t * r.taille)
      r.o.material.opacity = (1 - r.t) * 0.65
    }
    this.mer.animer(this.temps)
    this.flotter(dt)
    this.quetes.image(dt)
  }
  private flotter(dt: number) {
    const t = this.temps
    this.flotte.forEach(({ o, a }, i) => {
      o.position.y = EAU + Math.sin(t * 1.1 + i * 1.7) * 0.035
      // Le chalutier en promenade est mené par son jeu.
      if (o === this.bateau && this.partie instanceof SortieEnMer) return
      o.rotation.set(Math.sin(t * 0.9 + i) * 0.012, a, Math.sin(t * 1.2 + i * 2) * 0.022)
    })
    for (const { o, v } of this.voiliers) {
      o.position.x += v * dt
      if (o.position.x > 75) o.position.x = -30
      if (o.position.x < -30) o.position.x = 75
      o.rotation.z = Math.sin(t * 0.9 + v) * 0.05
    }
    if (this.tourLampe) this.lampe.rotation.y = t * 0.5
    this.rayons.forEach((o, i) => {
      // Surtout vers le large : jamais de grand voile de lumière devant la caméra.
      const k = Math.cos(this.lampe.rotation.y + i * PI)
      o.visible = this.tourLampe && k > 0
      o.material.opacity = this.eclat * Math.min(1, Math.max(0, k) * 1.6)
    })
    this.posees.forEach(({ g }, i) => (g.rotation.x = Math.max(0, Math.sin(t * 0.9 + i * 2) - 0.75) * 1.4))
    this.rondes.forEach(({ g, ailes }, i) => {
      const a = t * (0.2 + i * 0.03) + i * 1.7
      g.position.set(27 + Math.sin(a) * (13 + i * 3), 6.4 + i * 0.7 + Math.sin(a * 3) * 0.4, 3 + Math.cos(a) * 6)
      g.rotation.set(0, a + PI / 2, -0.25)
      const b = Math.sin(t * 11 + i) * (0.2 + 0.3 * Math.max(0, Math.sin(t * 0.8 + i * 2)))
      ailes[0].rotation.z = -b
      ailes[1].rotation.z = b
    })
    if ((this.bruit -= dt) > 0) return
    this.bruit = 5 + Math.random() * 5
    if (this.dedans) return
    if (Math.random() < 0.4) jouerMouette()
    else jouerVague(0.6)
  }

  override liberer() {
    this.quetes.liberer()
    super.liberer()
  }
}
