import { AdditiveBlending, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type Material, type Object3D } from 'three'
import { Bete, presser } from '../animaux/bete'
import { animalDe, type Animal } from '../animaux/etat'
import { meteoDe } from '../app/meteo'
import type { Moment } from '../app/moment'
import { Averse } from '../rendu/averse'
import { eclairerSelon } from '../rendu/temps'
import { STYLE, type Style } from '../rendu/finition'
import { fabriquerMaman } from '../appartement/famille/maman'
import type { Personnage } from '../appartement/famille/pantin'
import { Signes, type Bulle } from '../appartement/famille/signes'
import { tube } from '../appartement/decor/formes'
import '../mondes/gestes'
import { oublierAttendus } from '../appartement/famille/adultes'
import { avancerReserve, finirReserve, plusTard } from '../appartement/famille/reserve'
import { fabriquerCopain, prevoirCopains, PRENOMS } from '../mondes/personnages/camarades'
import { fabriquerPoney } from '../mondes/personnages/poney'
import { fabriquerProche, NOMS, prevoirProches, VOIX, type ProcheId } from '../mondes/personnages/proches'
import { imageHalo, Monde3D, reglage } from '../modules/jeux/scene3d/base'
import { ombreContact } from '../modules/jeux/scene3d/textures'
import { Eclairage, type Reglage } from '../rendu/eclairage'
import { souderMatieres } from '../rendu/matieres'
import { Volume } from '../rendu/volume'
import type { Profil } from '../stockage/db'
import { jouerArrivee, jouerMots, jouerPaves, jouerPhoto, jouerPop, jouerRire, jouerSabot, jouerSerie, jouerTape, jouerTimbre } from '../ui/bruitages'
import { Atelier } from './atelier'
import { ciel, oublierFeuilles } from './decor'
import { Passager, Pilote } from './equipage'
import { M, pedale, pedalier, PEDALIER, roue, ROUES, velo } from './longtail'
import { matieres, oublierMatieres, souffler as faireVent, villeSous } from './matieres'
import { Pigeons } from './pigeons'
import { auBout, butte, champ, copie, EN_TRAIN, oublierFormes, place, quai, rue, RUE, type But, type Section } from './sections'

/*
 * La balade à vélo : Papa pédale tout seul, les enfants sont passagers. On touche les gens pour leur faire coucou, les
 * bulles de savon pour les éclater, et trois boutons : accélérer, la sonnette et les chatouilles. Rien à réussir, rien à perdre.
 * La ville ne bouge pas : le vélo avance vraiment vers les x positifs, et la caméra le suit.
 */

const ROUTE = 9 // le z du vélo
const VITESSE = 4.1
/** Moins vite quand quelqu'un attend un coucou : les petits ont le temps de viser. */
const DOUCEMENT = 2.5
/** Ce que gagne la vitesse quand l'enfant appuie sans arrêt sur l'éclair. */
const ELAN = 8.4
/** Où commence le premier bout de rue : le vélo part de x = 0, devant le café. */
const DEBUT = -15.4
/** Les plus longs doivent tenir dans le panier. */
const DANS_PANIER: Record<string, number> = { crocodile: 0.66, tortue: 0.72, renard: 0.72 }
/** Le trottoir est un peu plus haut que la route. */
const TROTTOIR = 0.14
const hauteurSol = (z: number) => (z < 5.4 ? TROTTOIR : 0)

interface Lumiere extends Reglage {
  brume: string
  loin: [number, number]
}
const LUMIERES: Record<Moment, Lumiere> = {
  jour: { soleil: '#ffdca6', puissance: 4.3, position: [4, 12, 13], ciel: '#a9cdf5', sol: '#c9a982', force: 0.95, ambiance: 0.62, haut: '#5aa4e6', horizon: '#fff0d6', eclat: 16, fenetres: 0, rebond: 0.5, lampe: '#ffc67d', exposition: 1.04, brume: '#f1e6d6', loin: [28, 160] },
  soir: { soleil: '#ffb27a', puissance: 3.1, position: [7, 9, 13], ciel: '#b7a6e6', sol: '#b07f68', force: 1.05, ambiance: 0.6, haut: '#6a62b8', horizon: '#ffb98a', eclat: 12, fenetres: 0, rebond: 0.7, lampe: '#ffb765', exposition: 1.05, visage: 0.25, brume: '#edb79c', loin: [32, 170] },
  nuit: { soleil: '#c6c4ff', puissance: 1.3, position: [9, 14, 9], ciel: '#8f9be8', sol: '#6a5a6f', force: 1.25, ambiance: 0.5, haut: '#1b2460', horizon: '#a0708f', eclat: 4, fenetres: 0, rebond: 1, lampe: '#ffc27c', exposition: 1.25, visage: 0.75, brume: '#5a5088', loin: [44, 200] },
}

/** Les couleurs de l'image à chaque moment, comme dans les autres mondes. */
const STYLES: Record<Moment, Partial<Style>> = {
  jour: { rayons: 0.04, couleurRayons: [1, 0.94, 0.78], halo: 0.28 },
  soir: { rayons: 0.09, couleurRayons: [1, 0.68, 0.45], halo: 0.4, ombres: [0.004, -0.004, 0.02], clairs: [0.014, 0.004, -0.012] },
  nuit: { rayons: 0.04, couleurRayons: [0.6, 0.7, 1], halo: 0.5, ombres: [-0.004, 0, 0.02], clairs: [0.012, 0.006, -0.008], contraste: 0.14 },
}

type Phase = 'depart' | 'route' | 'photo' | 'fini'
interface Cadre {
  x: number
  y: number
  z: number
  haut: number
  large: number
  pente: number
  tour: number
}
const CLES = ['x', 'y', 'z', 'haut', 'pente', 'tour'] as const

/** Quelqu'un sur le trottoir. */
interface Ami {
  corps: Personnage
  nom: string
  voix: number
  poney: boolean
  x: number
  z: number
  salue: boolean
  /** Temps qu'il lui reste à saluer. */
  reste: number
  geste: string
  bulle: Bulle
}
interface Savon {
  o: Sprite
  vie: number
  phase: number
  taille: number
  vx: number
}
interface Pose {
  s: Section
  x: number
}

/** Ce que l'enfant a déjà réussi une fois : on ne lui montre plus. */
const appris = { coucou: false, savon: false }
const FAMILLE: ProcheId[] = ['fany', 'guy', 'corinne', 'cathy', 'tristan', 'sabine', 'papiGuitare']
const ATTENTE = ['parler', 'encourager', 'photo', 'boire']
const melanger = <T,>(l: T[]): T[] => l.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v)

/** Une bulle de savon, irisée sur le bord. */
function imageSavon(): CanvasTexture {
  const e = document.createElement('canvas')
  e.width = e.height = 192
  const c = e.getContext('2d')!
  const g = c.createRadialGradient(96, 96, 30, 96, 96, 90)
  for (const [k, f] of [[0, '#ffffff10'], [0.6, '#d9f2ff26'], [0.82, '#ff9ad859'], [0.9, '#8fd0ffa6'], [0.96, '#ffe48fd9'], [1, '#ffffff00']] as const) g.addColorStop(k, f)
  c.fillStyle = g
  c.fillRect(0, 0, 192, 192)
  c.lineCap = 'round'
  for (const [f, a, b] of [['#ff6fc4', 0.4, 1.7], ['#6cc4ff', 2, 3.4], ['#ffd45e', 4.9, 6.1]] as const) {
    c.strokeStyle = f + 'cc'
    c.lineWidth = 6
    c.beginPath()
    c.arc(96, 96, 84, a, b)
    c.stroke()
  }
  c.fillStyle = '#ffffffee'
  c.beginPath()
  c.ellipse(64, 56, 20, 11, -0.8, 0, 7)
  c.fill()
  c.beginPath()
  c.arc(130, 136, 6, 0, 7)
  c.fill()
  const t = new CanvasTexture(e)
  t.colorSpace = SRGBColorSpace
  return t
}

export class Balade extends Monde3D {
  phase: Phase = 'depart'
  /** Prévient l'écran : la phase a changé, ou l'on est arrivé quelque part. */
  onPhase: (p: Phase) => void = () => {}
  onArriver: (ou: But) => void = () => {}
  private but: But | null = null
  private moment: Moment
  /** Le même temps que par les fenêtres de l'appartement. */
  private meteo = meteoDe('paris')
  private averse = this.meteo === 'soleil' ? null : new Averse(this.meteo, [], [40, 15, 22])
  private temps = 0
  private x = 0
  private vitesse = 0
  /** De 0 à 1 : monte à chaque appui sur l'éclair, redescend tout seul. */
  private elan = 0
  private arret = Infinity
  private sections: Pose[] = []
  /** Ce qui reste à fabriquer. */
  private taches: (() => void)[] = []
  private fin = 0

  private jour = new DirectionalLight('#ffffff', 1)
  private hemi = new HemisphereLight('#ffffff', '#ffffff', 1)
  private volume = new Volume(new Vector3(-1, 0, -1), new Vector3(3, 6, 3), 1)
  private eclairage: Eclairage
  private voute: Mesh
  private feu = new PointLight('#ffb765', 0, 14, 1.6)
  private halos: Sprite[] = []
  private ombreFaite = -Infinity

  private velo = new Group()
  private roues: Mesh[]
  private pedalier: Mesh
  private matiereVelo = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })
  private papa: Pilote
  private passagers: Passager[]
  /** Son animal, s'il l'accompagne : assis dans le panier, devant. */
  private animal: Animal | null
  private bete: Bete | null = null
  private tour = 0
  private zigzag = 0
  private secousse = 0
  private bond = 0
  private signes: Signes
  private amis: Ami[] = []
  private pigeons: Pigeons[] = []
  private matierePigeon: MeshStandardMaterial
  private savons: Savon[] = []
  private prochainSavon = 0
  private nom: { ami: Ami; reste: number } | null = null
  private photoDans = Infinity
  private vise: Cadre = { x: -3.4, y: 5.4, z: 7, haut: 14.5, large: 0, pente: 0, tour: 1 }

  /** `profil` est l'enfant qui joue ; le plus petit s'assoit devant. */
  constructor(profil: Profil, autres: Profil[], moment: Moment) {
    super(36, 0.4, true, null)
    this.moment = moment
    this.camera.far = 600
    Atelier.nuit = moment !== 'jour'
    villeSous(this.meteo, [7.2, 10.9], [0.5, 2.2])
    this.eclairage = new Eclairage(this.rendu, this.scene, this.jour, this.hemi, this.volume, 8, 6)
    if (reglage.simple) this.simplifier(true)
    if (reglage.sobre) this.alleger()
    this.brancherSols()
    this.matierePigeon = this.eclairage.matiere('objet', { vertexColors: true, roughness: 0.7 })
    this.signes = new Signes(this.scene)

    this.voute = ciel(moment, this.meteo)
    if (this.averse) {
      this.averse.changerMoment(moment)
      this.scene.add(this.averse.objet)
    }
    this.scene.add(this.voute, this.jour, this.jour.target, this.hemi, this.velo, this.feu)

    // Le vélo : le cadre d'un bloc ; les roues, le pédalier et les pédales tournent.
    const cadre = new Mesh(souderMatieres(velo({ cadre: '#2a2c31', bois: '#e3c293', coussin: '#3b3f4c' })), this.matiereVelo)
    cadre.userData.sansOmbre = true
    const r = (rayon: number, z: number) => {
      const o = new Mesh(souderMatieres(roue(rayon)), this.matiereVelo)
      o.position.set(0, rayon, z)
      return o
    }
    this.roues = [r(ROUES[0], M.arriere), r(ROUES[1], M.avant)]
    this.pedalier = new Mesh(souderMatieres(pedalier()), this.matiereVelo)
    this.pedalier.position.set(0, PEDALIER.y, PEDALIER.z)
    const forme = souderMatieres(pedale())
    const pedales = [0, 1].map(() => new Mesh(forme, this.matiereVelo))
    // Pour l'ombre au sol, le cadre est remplacé par deux formes simples, jamais affichées.
    const cache = new MeshBasicMaterial({ visible: false })
    const plateau = new Mesh(souderMatieres([tube(0.42, 0.42, 0.06, '#000000', 0, 0, 0)]), cache)
    plateau.scale.set(0.8, 1, 2.2)
    plateau.position.set(0, M.pont, -1.25)
    const barre = new Mesh(souderMatieres([tube(0.07, 0.07, 1.5, '#000000', 0, 0, 0)]), cache)
    barre.rotation.x = 0.75
    barre.position.set(0, 0.35, 0.1)
    this.velo.add(cadre, ...this.roues, this.pedalier, ...pedales, plateau, barre)

    this.papa = new Pilote(this.velo, pedales)
    // Le plus petit s'assoit devant, contre Papa.
    const qui = [profil, ...autres.slice(0, 1)].sort((a, b) => Number(a.niveau === 'cp') - Number(b.niveau === 'cp'))
    const a = animalDe(profil.id)
    this.animal = a?.suit ? a : null
    this.passagers = qui.map((p, i) => new Passager(p, i, this.velo))
    const ombre = ombreContact(4.6, 1.2, 0.5)
    ombre.rotation.y = Math.PI / 2
    ombre.scale.set(1.3, 1, 4.4)
    ombre.position.set(0, 0.03, -0.4)
    ombre.rotation.y = 0
    this.velo.add(ombre)

    this.eclairer()
    this.batir()
  }

  // ---------- Fabriquer la ville ----------
  /** Le sol reçoit aussi les ombres de ceux qui bougent. */
  private brancherSols() {
    const m = matieres() as unknown as Record<string, MeshStandardMaterial>
    for (const nom of ['bitume', 'paves', 'dalle', 'granit']) this.eclairage.brancher(m[nom], 'objet')
    const allume = this.moment === 'nuit' ? 1.5 : this.moment === 'soir' ? 1.15 : 0
    m.lueur.emissiveIntensity = allume || 0.35
    m.fenetre.emissiveIntensity = allume || 0.16
  }
  private eclairer() {
    const l = eclairerSelon(LUMIERES[this.moment], this.meteo, this.moment)
    if (this.meteo === 'neige') l.force *= 1.7 // le sol blanc éclaire toute la rue
    this.eclairage.regler(l)
    if (this.finition) {
      this.finition.soleil = this.jour
      this.finition.couche.set(7, 14)
      this.finition.style = { ...STYLE, creux: 0.6, rayonCreux: 0.55, ...STYLES[this.moment], ...(this.meteo === 'pluie' ? { rayons: 0 } : {}) }
    }
    this.scene.background = new Color(l.brume)
    this.scene.fog = new Fog(l.brume, ...l.loin)
    const j = this.jour
    const d = 25
    j.castShadow = true
    Object.assign(j.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 2, far: 95 })
    j.shadow.mapSize.set(2048, 2048)
    j.shadow.normalBias = 0.04
    j.shadow.bias = -0.0004
    j.shadow.radius = 2.4
    // L'ombre de la ville est dessinée de temps en temps seulement, quand le vélo a assez avancé.
    this.rendu.shadowMap.autoUpdate = false
  }
  /** Pose un morceau à la suite des autres, ou en `x`. Rend l'endroit où il finit. */
  private poser(s: Section, x: number): number {
    s.groupe.position.x = x
    s.groupe.visible = false
    this.scene.add(s.groupe)
    this.sections.push({ s, x })
    if (this.moment !== 'jour' && s.lampes.length) this.scene.add(...s.lampes.map(([a, b, c]) => this.halo(x + a, b + 0.12, c)))
    if (s.pigeons.length && x > -20) {
      const p = new Pigeons(s.pigeons.map(([a, b]) => [x + a, b]), hauteurSol, this.matierePigeon)
      this.pigeons.push(p)
      this.scene.add(p.groupe)
    }
    return x + s.long
  }
  private matiereHalo: SpriteMaterial | null = null
  private halo(x: number, y: number, z: number): Sprite {
    this.matiereHalo ??= new SpriteMaterial({ map: imageHalo(), color: '#ffc27c', blending: AdditiveBlending, transparent: true, opacity: 0.6, depthWrite: false, fog: false })
    const h = new Sprite(this.matiereHalo)
    h.position.set(x, y, z)
    h.scale.setScalar(2.8)
    this.halos.push(h)
    return h
  }
  private batir() {
    const rues = [rue(0), rue(1), rue(2, true)]
    this.poser(auBout(), DEBUT - RUE)
    this.poser(copie(rues[2]), DEBUT - RUE)
    let x = this.poser(rues[0], DEBUT)
    const libres = melanger(FAMILLE)
    const copains = melanger([0, 1, 2, 3, 4, 5, 6])
    /** Quelqu'un du trottoir : une fois de la famille, une fois un copain. */
    const suivant = (cx: number, cz: number) => {
      const i = this.amis.length
      const id = i % 2 ? undefined : libres.pop()
      if (id) this.inviter(fabriquerProche(id), NOMS[id], VOIX[id], cx, cz, ATTENTE[(i / 2) % ATTENTE.length])
      else {
        const k = copains.pop() ?? 0
        this.inviter(fabriquerCopain(k), PRENOMS[k], 1.5, cx, cz, i % 4 === 1 ? 'sauterHaut' : 'encourager')
      }
    }
    // Maman dit au revoir devant la porte.
    const maman = this.inviter(fabriquerMaman(), 'Maman', 1.05, -4.9, 4.4, 'saluer')
    maman.salue = true
    maman.bulle.montrer(null)
    suivant(DEBUT + 25, 4.3)

    const [a, b] = [x, x + RUE]
    x = b + RUE
    const [deux, trois] = melanger([() => quai(this.moment !== 'jour'), butte])
    this.taches.push(
      () => void this.poser(rues[1], a),
      () => void this.poser(rues[2], b),
      () => suivant(a + 15.6, 4.3),
      () => suivant(b + 6.4, 4.3),
      ...[deux, trois].map((faire) => () => {
        const s = faire()
        const debut = x
        x = this.poser(s, x)
        // On ne s'arrête pas : quelques personnes seulement, bien espacées.
        s.gens.slice(0, 2).forEach(([gx, gz]) => this.taches.unshift(() => suivant(debut + gx, gz)))
      }),
    )
    this.poserFin = () => {
      const but = this.but!
      const s = but === 'tour' ? champ(this.moment) : place(but)
      const debut = x
      this.poser(s, debut)
      this.arret = debut + s.arret!
      // Ceux qui attendent là-bas se préparent en route, petit à petit.
      const copain = copains.pop() ?? 0
      const proche: ProcheId | null = but === 'ecole' ? 'maitresse' : but === 'poneys' || but === 'tour' ? 'maylis' : null
      if (proche) prevoirProches(proche)
      const seul = but === 'ecole' || (!proche && !EN_TRAIN.includes(but))
      if (seul) prevoirCopains(copain)
      type Attend = [corps: () => Personnage, nom: string, voix: number, geste: string]
      const attendent: Attend[] = []
      if (proche) attendent.push([() => fabriquerProche(proche), NOMS[proche], VOIX[proche], but === 'tour' ? 'photo' : 'saluer'])
      if (EN_TRAIN.includes(but)) attendent.push([() => fabriquerMaman(but === 'plage'), 'Maman', 1.1, 'saluer'])
      if (seul) attendent.push([() => fabriquerCopain(copain), '', 1.5, 'sauterHaut'])
      attendent.forEach(([corps, nom, voix, geste], i) => plusTard(() => this.inviter(corps(), nom, voix, debut + s.gens[i + 1 < s.gens.length ? i + 1 : i][0], s.gens[1][1], geste)))
      if (but === 'poneys') plusTard(() => this.inviter(fabriquerPoney('caramel'), 'Caramel', 1, debut + 27.6, -1.6, 'content', true))
    }
  }
  private poserFin = () => {}

  private inviter(corps: Personnage, nom: string, voix: number, x: number, z: number, geste: string, poney = false): Ami {
    const g = corps.groupe
    g.position.set(x, z < -0.6 ? 0 : TROTTOIR, z)
    g.visible = false
    const o = ombreContact(1, 0.9, 0.45)
    o.position.y = 0.025
    o.scale.multiplyScalar(1 / g.scale.x)
    g.add(o)
    this.scene.add(g)
    const ami: Ami = { corps, nom, voix, poney, x, z, salue: false, reste: 0, geste, bulle: this.signes.bulle() }
    ami.bulle.montrer('main')
    this.amis.push(ami)
    return ami
  }

  // ---------- Ce que fait l'enfant ----------
  /** On part ! */
  choisir(but: But) {
    if (this.phase !== 'depart') return
    this.but = but
    this.taches.push(() => this.poserFin())
    this.changer('route')
    this.sonner()
    for (const p of this.passagers) p.faire('coucou', 2.6)
  }
  /** La barre du trajet : on arrive tout de suite. */
  arriver() {
    if (this.phase !== 'route' || this.but === null) return
    if (this.but !== 'tour') return this.finir()
    // Un voile passe, le temps d'aller devant la tour. Toucher encore la barre ne le relance pas.
    if (!this.fin && this.arret - this.x > 3) this.fin = 0.001
  }
  /** L'éclair : plus on appuie, plus Papa pédale vite. */
  accelerer() {
    if (this.phase !== 'route') return
    const avant = this.elan
    this.elan = Math.min(1, avant + 0.2)
    jouerSerie(Math.round(this.elan * 5) - 1)
    if (avant < 0.75 && this.elan >= 0.75) {
      for (const p of this.passagers) p.faire('haut', 1.8)
      this.dans(() => jouerRire(1.4), 150)
    }
  }
  /** L'élan, de 0 à 1, pour la jauge autour du bouton. */
  force(): number {
    return this.elan
  }
  sonner() {
    jouerTimbre()
    const n = this.pigeons.reduce((t, p) => t + p.effrayer(this.x + 1, 7.5), 0)
    if (n) {
      this.dans(() => jouerTape(), 120)
      this.passagers.forEach((p) => p.faire('haut', 1.5))
      this.dans(() => jouerRire(1.35), 250)
    }
    // Les passants se retournent.
    for (const a of this.amis) if (Math.abs(a.x - this.x - 1) < 9) a.reste = Math.max(a.reste, 1.4)
  }
  chatouiller() {
    if (this.phase !== 'route') return
    this.papa.rigoler(2.3)
    this.zigzag = 2.6
    for (const p of this.passagers) p.faire('chatouille', 2.2)
    jouerRire(0.62)
    this.dans(() => jouerRire(1.4), 420)
    this.dans(() => jouerRire(0.66), 900)
  }
  private saluer(a: Ami) {
    a.reste = 3
    a.salue = true
    a.bulle.montrer(null)
    appris.coucou = true
    for (const p of this.passagers) p.faire('coucou', 2.2)
    this.nom = { ami: a, reste: 2.2 }
    const tete = new Vector3(a.x, a.corps.hauteur + 0.2, a.z)
    this.signes.lancer('coeur', tete, 0.42)
    this.dans(() => this.signes.lancer('coeur', tete, 0.32), 260)
    if (a.poney) jouerSabot()
    else jouerMots(a.voix)
    this.dans(() => jouerRire(1.45), 380)
  }
  private eclater(s: Savon) {
    appris.savon = true
    jouerPop()
    for (let i = 0; i < 4; i++) this.signes.lancer(i ? 'savon' : 'etoile', s.o.position, i ? 0.12 : 0.34)
    s.vie = 0
    s.o.visible = false
    // L'enfant le plus proche tend la main vers elle.
    const ici = this.velo.worldToLocal(s.o.position.clone())
    const pres = [...this.passagers].sort((a, b) => Math.abs(a.corps.groupe.position.z - ici.z) - Math.abs(b.corps.groupe.position.z - ici.z))[0]
    pres.cible.copy(ici)
    pres.faire('tend', 0.8)
  }

  /** Le doigt, en points de l'écran. `pose` : il vient de se poser ; sinon il glisse. */
  toucher(px: number, py: number, pose: boolean) {
    if (this.phase === 'depart' || this.phase === 'fini') return
    const u = this.hauteur / this.vise.haut
    const pres = (p: { x: number; y: number }, d: number) => Math.hypot(px - p.x, py - p.y) < d
    for (const s of this.savons) {
      if (!s.vie) continue
      const { x, y, z } = s.o.position
      if (pres(this.surEcran(x, y, z), Math.max(38, s.taille * u * 0.75))) return this.eclater(s)
    }
    if (!pose) return
    let [mieux, distance] = [null as Ami | null, Infinity]
    for (const a of this.amis) {
      if (!a.corps.groupe.visible) continue
      const h = a.corps.hauteur
      for (const y of [h * 0.45, h * 0.85, h + 0.5]) {
        const e = this.surEcran(a.x, y + TROTTOIR, a.z)
        const d = Math.hypot(px - e.x, py - e.y)
        if (d < Math.max(46, u * 0.5) && d < distance) [mieux, distance] = [a, d]
      }
    }
    if (mieux) return this.saluer(mieux)
    const surVelo = (z: number, y: number) => {
      const v = this.velo.localToWorld(new Vector3(0, y, z))
      return this.surEcran(v.x, v.y, v.z)
    }
    if (pres(surVelo(M.papa + 0.05, 1.9), u * 0.62)) return this.chatouiller()
    const enfant = this.passagers.find((p) => pres(surVelo(p.corps.groupe.position.z, 1.45), u * 0.5))
    if (enfant) {
      enfant.faire('haut', 1.6)
      jouerRire(1.4)
      return
    }
    // N'importe où ailleurs : les enfants font coucou à Paris.
    for (const p of this.passagers) p.faire('coucou', 1.3)
  }

  // ---------- À chaque image ----------
  private changer(p: Phase) {
    this.phase = p
    this.onPhase(p)
  }
  /** Un petit rendez-vous dans `ms` millisecondes, oublié si l'enfant s'en va avant. */
  private dans(f: () => void, ms: number) {
    const id = window.setTimeout(() => {
      this.rendezVous.delete(id)
      f()
    }, ms)
    this.rendezVous.add(id)
  }
  private rendezVous = new Set<number>()
  private finir() {
    if (this.phase === 'fini' || !this.but) return
    this.changer('fini')
    this.onArriver(this.but)
  }
  /** Où l'on en est, de 0 (la maison) à 1 (le but). */
  progres(): number {
    return this.arret === Infinity ? Math.min(0.2, this.x / 260) : Math.min(1, this.x / this.arret)
  }
  /** L'opacité du voile blanc, quand on saute jusqu'à la tour Eiffel ou quand on arrive. */
  voile(): number {
    return this.fin ? Math.max(0, 1 - Math.abs(this.fin - 0.5) / 0.5) : 0
  }

  protected override echantillons(): Object3D[] {
    return this.signes.echantillons()
  }

  image(dt: number, l: number, h: number) {
    this.temps += dt
    const neuf = this.dimensionner(l, h)
    // Toute la ville se fabrique avant la première image, un morceau à la fois : rien ne se fige ensuite.
    if (!this.enPlace && this.taches.length) {
      const debut = performance.now()
      while (this.taches.length && performance.now() - debut < 50) this.taches.shift()!()
      return
    }
    this.taches.shift()?.()
    avancerReserve()
    faireVent(dt)
    this.avancer(dt)
    this.papa.image(dt, this.temps, this.tour)
    for (const p of this.passagers) p.image(dt, this.temps)
    this.promener(dt)
    this.vivre(dt)
    this.souffler(dt)
    this.signes.animer(dt)
    this.montrer()
    this.cadrer(neuf && this.temps < 0.1 ? 1 : 1 - Math.exp(-dt * (this.phase === 'photo' ? 1.8 : 1.5)))
    this.voute.position.set(this.x, -2, 0)
    this.velo.updateMatrixWorld(true)
    this.eclairage.image(dt, this.x, ROUTE - 1, [this.velo, ...this.amis.filter((a) => a.corps.groupe.visible).map((a) => a.corps.groupe)])
    this.averse?.animer(dt, this.x, 8, this.rendu.domElement.height * 0.5 * this.camera.projectionMatrix.elements[5])
    this.finition?.net.set(this.x, 1.1, ROUTE, 2.5)
    this.afficher()
  }

  private avancer(dt: number) {
    if (this.fin) {
      const avant = this.fin
      this.fin += dt * 1.1
      if (avant < 0.5 && this.fin >= 0.5) {
        // Sous le voile : on a tout fabriqué, on est devant la tour.
        while (this.taches.length) this.taches.shift()!()
        finirReserve()
        this.x = this.arret - 3
        this.sauter = true
      }
      if (this.fin >= 1) this.fin = 0
    }
    const reste = this.arret - this.x
    this.elan = Math.max(0, this.elan - dt * 0.12)
    // Avec de l'élan, on ne ralentit plus pour les coucous et on freine plus tard.
    const attend = this.elan < 0.1 && this.amis.some((a) => !a.salue && !a.poney && a.x - this.x < 5.5 && a.x - this.x > -5)
    const roule = this.phase === 'route' ? Math.min(attend ? DOUCEMENT : VITESSE + this.elan * ELAN, Math.max(0.25, Math.sqrt(Math.max(0, reste) * (1.5 + this.elan * 3)))) : 0
    this.vitesse += (roule - this.vitesse) * (1 - Math.exp(-dt * (roule > this.vitesse ? 1.3 : 2.6)))
    const pas = reste > 0 ? Math.min(reste, this.vitesse * dt) : 0
    this.x += pas
    this.tour += pas * 1.05
    this.pedalier.rotation.x = this.tour
    this.roues.forEach((r, i) => (r.rotation.x += pas / ROUES[i]))
    if (this.phase === 'route' && reste < 0.06) {
      if (this.but === 'tour') {
        this.changer('photo')
        this.photoDans = 2.1
        for (const p of this.passagers) p.faire('haut', 60)
      } else if (!this.arrivee) {
        this.arrivee = true
        jouerArrivee()
        for (const p of this.passagers) p.faire('haut', 3)
        this.dans(() => this.finir(), 1700)
      }
    }
    if (this.phase === 'photo' && this.photoDans < Infinity) {
      this.photoDans -= dt
      if (this.photoDans <= 0) {
        this.photoDans = Infinity
        jouerPhoto()
        this.onFlash()
      }
    }

    // Les pavés secouent, Papa chatouillé zigzague.
    const pave = this.sections.some(({ s, x }) => s.paves && this.x > x && this.x < x + s.long)
    const fort = pave ? Math.min(1, this.vitesse / 3) : 0
    if (fort > 0.4 && this.secousse < 0.4) {
      for (const p of this.passagers) p.faire('haut', 2.4)
      jouerRire(1.4)
    }
    this.secousse += (fort - this.secousse) * Math.min(1, dt * 3)
    if (this.secousse > 0.4) jouerPaves()
    this.bond = this.secousse * (Math.abs(Math.sin(this.temps * 17)) * 0.035 + Math.sin(this.temps * 29) * 0.008)
    this.zigzag = Math.max(0, this.zigzag - dt)
    const z = Math.min(1, this.zigzag) * Math.min(1, (2.6 - this.zigzag) * 2)
    const cote = Math.sin(this.temps * 4.2) * z
    this.velo.position.set(this.x, this.bond, ROUTE + cote * 0.45)
    this.velo.rotation.set(this.secousse * Math.sin(this.temps * 17) * 0.012, Math.PI / 2 - Math.cos(this.temps * 4.2) * z * 0.2, -Math.cos(this.temps * 4.2) * z * 0.09 + Math.sin(this.temps * 1.7) * 0.008, 'YXZ')
    this.velo.updateMatrixWorld(true)
  }
  private arrivee = false
  private sauter = false
  onFlash: () => void = () => {}

  /** Les gens, les pigeons, la péniche. */
  private vivre(dt: number) {
    for (const a of this.amis) {
      const g = a.corps.groupe
      const d = a.x - this.x
      g.visible = d > -26 && d < 13
      if (!g.visible) {
        a.bulle.montrer(null)
        a.bulle.animer(1, 0, 0, -50, 0)
        continue
      }
      a.reste -= dt
      // Il suit le vélo des yeux.
      const angle = a.poney ? 0.5 : Math.atan2(this.x + 0.5 - a.x, ROUTE - a.z)
      g.rotation.y = Math.max(-1.25, Math.min(1.25, angle))
      const proche = Math.abs(d) < 7
      a.corps.faire(a.reste > 0 || (proche && !a.poney && a.salue) ? 'saluer' : a.geste)
      a.corps.animer(dt, this.temps + a.x, 0, 0)
      a.bulle.montrer(!a.salue && this.phase === 'route' && d < 7 && d > -7 ? 'main' : null)
      a.bulle.animer(dt, this.temps, a.x, (a.poney ? 1.95 : a.corps.hauteur) + TROTTOIR + 0.12, a.z)
    }
    for (const p of this.pigeons) p.image(dt, this.temps, this.x)
    for (const { s } of this.sections) if (s.groupe.visible) s.animer?.(this.temps)
    if (this.nom && (this.nom.reste -= dt) <= 0) this.nom = null
    if (this.moment !== 'jour') {
      this.feu.intensity = this.moment === 'nuit' ? 46 : 22
      this.feu.position.set(this.x + 3, 4.2, ROUTE + 3.4)
    }
  }

  /** Les bulles de savon, au bord de la Seine et devant la tour Eiffel. */
  private souffler(dt: number) {
    const ici = this.sections.find(({ s, x }) => s.animer && this.x > x + 6 && this.x < x + s.long - 4)
    this.prochainSavon -= dt
    if (ici && this.phase === 'route' && this.prochainSavon <= 0) {
      this.prochainSavon = 0.8 + Math.random() * 0.6
      let s = this.savons.find((q) => !q.vie)
      if (!s && this.savons.length < 12) {
        this.matiereSavon ??= new SpriteMaterial({ map: imageSavon(), transparent: true, depthWrite: false })
        s = { o: new Sprite(this.matiereSavon), vie: 0, phase: 0, taille: 0.5, vx: 0 }
        this.savons.push(s)
        this.scene.add(s.o)
      }
      if (s) {
        s.vie = 0.001
        s.phase = Math.random() * 6
        s.taille = 0.42 + Math.random() * 0.34
        // Le vent les emporte dans le même sens que le vélo, un peu moins vite.
        s.vx = Math.max(VITESSE, this.vitesse) * (0.6 + Math.random() * 0.14)
        s.o.position.set(this.x + 4.6 + Math.random(), 1.5 + Math.random() * 1.9, ROUTE - 0.4 + Math.random() * 2.2)
      }
    }
    for (const s of this.savons) {
      if (!s.vie) continue
      s.vie += dt
      const p = s.o.position
      p.x += s.vx * dt
      p.y += (0.08 + Math.sin(this.temps * 1.7 + s.phase) * 0.22) * dt
      p.z += Math.sin(this.temps * 1.1 + s.phase * 2) * 0.12 * dt
      if (p.x < this.x - 12 || s.vie > 12) s.vie = 0
      s.o.visible = s.vie > 0
      const k = Math.min(1, s.vie * 3)
      s.o.scale.set(s.taille * k * (1 + Math.sin(this.temps * 5 + s.phase) * 0.04), s.taille * k * (1 - Math.sin(this.temps * 5 + s.phase) * 0.04), 1)
    }
  }
  private matiereSavon: SpriteMaterial | null = null

  /** Seuls les morceaux proches du vélo sont dessinés ; l'ombre de la ville est refaite quand il a assez avancé. */
  private montrer() {
    let change = false
    for (const { s, x } of this.sections) {
      const vu = x < this.x + 17 && x + s.long > this.x - s.traine
      if (vu !== s.groupe.visible) {
        s.groupe.visible = vu
        change = true
      }
    }
    for (const h of this.halos) h.visible = h.position.x < this.x + 14 && h.position.x > this.x - 60
    if (!change && Math.abs(this.x - this.ombreFaite) < 5) return
    this.ombreFaite = this.x
    const j = this.jour
    const c = this.x + (this.phase === 'depart' ? -9 : -4)
    j.target.position.set(c, 0, 5)
    j.position.set(...LUMIERES[this.moment].position).multiplyScalar(2.2).add(j.target.position)
    j.target.updateMatrixWorld()
    this.rendu.shadowMap.needsUpdate = true
  }

  // ---------- La caméra ----------
  private cadre(): Cadre {
    const { x } = this
    const large = this.camera.aspect < 0.8 ? 6 : 7.4
    if (this.phase === 'depart') return { x: x - 3, y: 4.4, z: 7.2, haut: 12.4, large: this.camera.aspect < 0.8 ? 7.4 : 13, pente: 0.02, tour: 0.98 }
    if (this.phase === 'photo' || (this.but === 'tour' && this.arret - x < 14)) {
      // Le cadre de la photo couvre le bas de l'écran : on remonte un peu la scène, sauf debout où il y a la place.
      const debout = this.camera.aspect < 0.8
      return { x: x - 0.8, y: debout ? 2.8 : 2.55, z: 7.4, haut: debout ? 7.2 : 8.4, large, pente: 0, tour: debout ? 0.36 : 0.48 }
    }
    // Sur la route, le regard tourne tout doucement : on voit tantôt la façade, tantôt la rue qui s'éloigne.
    const tour = 0.62 + Math.sin(this.temps * 0.13) * 0.13
    return { x: x + (this.camera.aspect < 0.8 ? 0.05 : -0.1), y: 2.3, z: 7.9, haut: 6.9 + this.elan, large: large * (1 + this.elan * 0.12), pente: 0.09, tour }
  }
  private cadrer(part: number) {
    const c = this.cadre()
    const v = this.vise
    const k = this.sauter ? 1 : part
    this.sauter = false
    // La caméra ne prend pas de retard sur le vélo : seul l'écart au vélo change en douceur.
    const haut = Math.max(c.haut, c.large / this.camera.aspect)
    const but = { ...c, haut, x: c.x - this.x }
    const ecart = this.ecart ?? but.x
    this.ecart = ecart + (but.x - ecart) * k
    for (const cle of CLES) if (cle !== 'x') v[cle] += (but[cle] - v[cle]) * k
    v.x = this.x + this.ecart
    const d = v.haut / (2 * Math.tan((this.camera.fov * Math.PI) / 360))
    const plat = Math.cos(v.pente) * d
    this.camera.position.set(v.x + Math.sin(v.tour) * plat, Math.max(0.4, v.y + Math.sin(v.pente) * d), v.z + Math.cos(v.tour) * plat)
    this.camera.lookAt(v.x, v.y, v.z)
    this.viserA(d)
    this.camera.updateMatrixWorld()
  }
  private ecart: number | null = null
  surEcran(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.largeur, y: ((1 - p.y) / 2) * this.hauteur }
  }

  /** Le nom de celui que l'on vient de saluer, et où l'écrire. */
  etiquette(): { nom: string; x: number; y: number; tete: number; bas: number } | null {
    const a = this.nom?.ami
    if (!a?.nom || !a.corps.groupe.visible) return null
    const e = this.surEcran(a.x, a.corps.hauteur + TROTTOIR + 0.1, a.z)
    return { nom: a.nom, ...e, tete: e.y, bas: e.y + 100 }
  }
  /** La main animée, tant que l'enfant n'a pas encore essayé. */
  indice(): { x: number; y: number } | null {
    if (this.phase !== 'route') return null
    if (!appris.coucou) {
      const a = this.amis.find((q) => !q.salue && Math.abs(q.x - this.x) < 5.5)
      if (a) return this.surEcran(a.x, a.corps.hauteur * 0.6, a.z)
    }
    if (!appris.savon) {
      const s = this.savons.find((q) => q.vie > 0.8 && q.o.position.x - this.x < 2 && q.o.position.x > this.x - 3)
      if (s) return this.surEcran(s.o.position.x, s.o.position.y, s.o.position.z)
    }
    return null
  }

  protected override simplifier(oui: boolean) {
    this.eclairage.sansMiroir(oui || reglage.sobre)
  }
  protected override alleger() {
    this.eclairage.sansOmbresMobiles()
  }

  /** Il regarde passer la ville, et se redresse aux coucous. */
  private promener(dt: number) {
    const a = this.animal
    if (!a) return
    if (!this.bete) {
      if (!presser(a.id, a.teinte)) return
      this.bete = new Bete(a.id, a.teinte, a.collier)
      this.bete.groupe.position.set(0, 1.09, 1.17)
      this.bete.groupe.scale.setScalar(DANS_PANIER[a.id] ?? 0.8)
      this.velo.add(this.bete.groupe)
    }
    const t = this.temps % 14
    this.bete.faire(t < 9 ? 'assise' : t < 12 ? 'saluer' : 'ronronner')
    this.bete.animer(dt, this.temps, 0, 0)
  }

  liberer() {
    this.bete?.liberer()
    this.rendezVous.forEach((id) => clearTimeout(id))
    oublierAttendus()
    this.signes.liberer()
    this.taches = []
    const matieresVues = new Set<Material>()
    this.scene.traverse((o: Object3D) => {
      const m = (o as Mesh).material as Material | undefined
      if (m) matieresVues.add(m)
    })
    oublierFormes(this.scene)
    for (const p of this.pigeons) p.liberer()
    for (const m of matieresVues) {
      ;(m as MeshStandardMaterial).map?.dispose()
      m.dispose()
    }
    Atelier.oublier()
    oublierMatieres()
    oublierFeuilles()
    this.jour.dispose()
    this.eclairage.liberer()
    super.liberer()
  }
}
