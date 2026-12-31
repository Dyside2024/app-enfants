import { CanvasTexture, CircleGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type Fog, type Texture } from 'three'
import type { Moment } from '../../app/moment'
import { bille, boite } from '../../appartement/decor/formes'
import type { Point } from '../../appartement/deplacement'
import { fabriquerMaman } from '../../appartement/famille/maman'
import { fabriquerPapa } from '../../appartement/famille/papa'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import { Particules } from '../../modules/jeux/scene3d/base'
import { tenueDe, type Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { jouerClapotis, jouerDauphin, jouerGrosPlouf, jouerMouette, jouerPlouf, jouerSable } from '../../ui/bruitages'
import { Passant, vers, type Poste } from '../base/gens'
import type { Ecran } from '../base/monde'
import { inviter } from '../base/proches'
import type { Cadre, Coin, Doigt } from '../base/types'
import { banc, buisson, serie } from '../decor/nature'
import { auvent, chariot } from '../parc/decor'
import { Glace } from '../parc/jeux'
import { PRENOMS, fabriquerCopain } from '../personnages/camarades'
import { AVEC_MAMAN, AVEC_PAPA, ENTRE_ENFANTS } from '../personnages/echanges'
import { vieilleVille } from './antibes'
import { aileMouette, aileRepliee, barque, bouee, bourrelet, cabine, chaiseSauveteur, crabe, dauphin, echelle, fanion, glaciere, matiereTrace, mouette, palmier, parasol, pin, pince, ponton, poisson, rocher, seauEtPelle, serviette, tas, voilierDuLarge } from './decor'
import { Baignade, Plongeon } from './eau'
import { Ballon, Crabes } from './jeux'
import { EAU, Mer } from './mer'
import { BALLON, BARQUE, CABINES, CHATEAU, CRABES, DESSIN, ENFOUIR, GLACIER, IMAGE_L, IMAGE_P, LAMPES, LARGE, PALMIERS, PARASOLS, PINS, PLAN_PLAGE, PONTON, rive, SAUVETEUR, TRESOR } from './plan'
import { ChateauDePlage, premierDessin, Dessin, Enfouir, Tresor } from './sable'
import { MondeAQuetes } from '../quetes'

/* La plage d'Antibes : la mer où l'on se baigne, les jeux dans le sable, et la vieille ville en face. */

const PI = Math.PI

/** À la plage, tout le monde est en tenue légère : t-shirt, short, pieds nus. Les cheveux et les lunettes ne changent pas. */
function enTenueDePlage(p: Profil): Profil {
  const t = tenueDe(p)
  const rien = { forme: 'rien', couleur: '#ffffff' }
  const leger = ['tshirt', 'etoile', 'coeur', 'dinosaure', 'foot', 'robe', 'robepois'].includes(t.haut.forme)
  const tenue: Tenue = {
    ...t, deguisement: rien, plus: rien, pieds: { forme: 'chaussons', couleur: t.peau },
    haut: leger ? t.haut : { forme: 'tshirt', couleur: t.haut.couleur }, bas: ['jupe', 'tutu'].includes(t.bas.forme) ? t.bas : { forme: 'short', couleur: t.bas.couleur },
    tete: ['bonnet', 'casque', 'fete'].includes(t.tete.forme) ? { forme: 'paille', couleur: t.tete.couleur } : t.tete,
  }
  return { ...p, tenue }
}

interface Mouette {
  g: Group
  ailes: Mesh[]
  repliee: Mesh
  ou: Vector3
  /** 0 à 1 pendant le vol, puis posée. */
  vol: number
  de: Vector3
  vers: Vector3
  attente: number
}
/** Où les mouettes se posent. */
const PERCHOIRS: [number, number, number][] = [[10.2, 0, 10.3], [24.9, 0, 10.4], [BARQUE.x + 0.75, 0.9, BARQUE.z + 1.25], [16.6, 0, 12.2], [33.6, 0, 9.9], [PONTON.x - 0.83, 1.02, 1.15], [29.8, 0, 17.4], [8.9, 0, 18.4], [CRABES.x - 0.8, 0.72, CRABES.z - 1.2]]

/** Deux personnes assises sous un parasol. */
const sousParasol = (n: number): Poste[] => {
  const [x, z] = PARASOLS[n]
  return [-0.65, 0.65].map((d, i) => ({ ou: [x + d, z + 2.3], angle: 0, geste: i ? 'assis' : 'parler', siege: { x: x + d, y: 0.09, z: z + 0.55 } }))
}

export class Plage extends MondeAQuetes {
  protected readonly monde = 'plage'
  chateau: { o: Mesh; x: number; z: number; y: number; pose: number }[] = []
  mer!: Mer
  papa!: Passant
  maman!: Passant
  /** Le grand ballon, et les crabes des rochers. */
  crabes: { o: Group; pinces: Mesh[] }[] = []
  /** Le dessin dans le sable reste là tant que la vague n'est pas passée. */
  toileSable!: CanvasRenderingContext2D
  textureSable!: Texture
  readonly grains = new Particules(150, false, 0.95)
  private mouettes: Mouette[] = []
  private rondes: Mouette[] = []
  private dauphin!: Mesh
  private saut = { t: 9, x: 0, z: 0, sens: 1 }
  private attenteDauphin = 9
  private voiliers: { o: Mesh; v: number }[] = []
  private balises: Mesh[] = []
  private poissons: { o: Mesh; a: number; x: number; z: number }[] = []
  private nageur!: Passant
  private boueeNageur!: Mesh
  private traces!: InstancedMesh
  private numero = 0
  private dernierPas: Point = { x: 0, z: 0 }
  private pied = 1
  private fondent: { o: Mesh; t: number }[] = []
  /** Au début, on découvre la baie avant de rejoindre l'enfant. */
  private arrivee: number

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_PLAGE, enTenueDePlage(profil), depart, prevenir)
    this.arrivee = depart ? 0 : 3.2
    this.construire()
    this.peupler(autres.map(enTenueDePlage))
    this.coins = this.activites()
    this.pret(moment)
  }

  private activites(): Coin[] {
    const c = (id: string, nom: string, image: Coin['image'], couleur: string, objet: Coin['objet'], devant: Coin['devant'], ouvrir: Coin['ouvrir']): Coin => ({ id, nom, image, couleur, objet, devant, ouvrir })
    return [
      c('baignade', 'Se baigner', 'nager', '#2f9fd0', [17, 1.1, 5.6], [17, 8.5], () => new Baignade(this)),
      c('plongeon', 'Plonger du ponton', 'plonger', '#3a6fc4', [PONTON.x, 2, 5.4], [PONTON.x, 9.7], () => new Plongeon(this)),
      c('chateau', 'Le château de sable', 'chateau', '#d9a441', [CHATEAU.x, 1.1, CHATEAU.z], [CHATEAU.x - CHATEAU.l / 2 - 0.65, CHATEAU.z + 0.3], () => new ChateauDePlage(this)),
      c('dessin', 'Dessiner dans le sable', 'dessinSable', '#c98a3c', [DESSIN.x, 0.7, DESSIN.z], [DESSIN.x + DESSIN.l / 2 + 0.55, DESSIN.z + 0.3], () => new Dessin(this)),
      c('tresor', 'Creuser pour trouver des trésors', 'pelle', '#3a8ee6', [TRESOR.x, 1, TRESOR.z], [TRESOR.x, TRESOR.z + TRESOR.p / 2 + 0.5], () => new Tresor(this)),
      c('enfouir', 'Enterrer Papa dans le sable', 'enfouir', '#a8763c', [ENFOUIR.x, 2.1, ENFOUIR.z], [ENFOUIR.x - 0.1, ENFOUIR.z + 1.5], () => new Enfouir(this)),
      c('ballon', 'Jouer au ballon avec Maman', 'ballonPlage', '#e8483f', [BALLON.x, 1.9, BALLON.z], [BALLON.x - BALLON.ecart, BALLON.z + 0.3], () => new Ballon(this)),
      c('crabes', 'Les crabes des rochers', 'crabe', '#e8593a', [CRABES.x, 1.5, CRABES.z], [CRABES.x + 2.5, CRABES.z + 1.7], () => new Crabes(this)),
      c('glace', 'Une glace', 'glace', '#f07f9f', [GLACIER.x, 1.9, GLACIER.z + 0.6], [GLACIER.x - 0.4, GLACIER.z + 1.35], () => new Glace(this, GLACIER)),
      c('sortir', 'Rentrer à la maison', 'maison', '#5fae9a', [19, 1.7, 25.9], [19, 24.9], () => 'sortir'),
    ]
  }

  private construire() {
    this.mer = new Mer(this.eclairage)
    // Les gouttes et le sable volent devant l'eau, qui est transparente elle aussi.
    this.grains.mesh.renderOrder = 6
    this.scene.add(this.mer.groupe, this.grains.mesh)
    this.scene.add(Object.assign(this.objet(vieilleVille()), { receiveShadow: false }))

    // La promenade : un muret clair, ouvert au milieu
    for (const [a, b] of [[-3, 17.8], [20.2, LARGE + 3]]) this.poser([boite(b - a, 0.42, 0.42, '#efe3cb', (a + b) / 2, 0, 26.45, {}, 0.05), boite(b - a + 0.05, 0.09, 0.56, '#fbf3e2', (a + b) / 2, 0.42, 26.45, {}, 0.03)])
    for (const x of [17.8, 20.2]) this.poser([boite(0.5, 0.75, 0.5, '#efe3cb', x, 0, 26.45, {}, 0.05), bille('#f39ab5', x, 0.9, 26.45, [0.34, 0.26, 0.34]), bille('#e85d9e', x + 0.12, 1.02, 26.52, [0.18, 0.14, 0.18])])
    serie(7, (i) => this.poser(buisson(i, 1, ['#e85d9e', '#ffc531', '#ffffff'][i % 3]), [2.6, 7.4, 11.6, 24.6, 28.6, 31.2, 36][i], 0, 27.2))
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    this.poser(banc(1.7, '#3a8fc4'), 12.4, 0, 25.6, PI)
    this.poser(banc(1.7, '#3a8fc4'), 30, 0, 25.6, PI)

    PALMIERS.forEach(([x, z, t], i) => this.planter(palmier(i * 1.9 + 1, t), x, z))
    PINS.forEach(([x, z, t], i) => this.planter(pin(i * 2.7, t), x, z))
    CABINES.forEach((z, i) => this.poser(cabine(['#e8483f', '#2f9fd0', '#ffb52e', '#2fb380', '#e85d9e'][i]), 1.2, 0, z, PI / 2))
    PARASOLS.forEach(([x, z, c], i) => {
      this.poserHaut(parasol(c), x, 0, z, [x - 1.6, z - 6.5, x + 1.6, z - 0.1])
      ;[-0.65, 0.65].forEach((d, k) => this.poser(serviette([c, '#7cc7ee', '#ffc531', '#f39ab5', '#8fd0a0'][k ? (i + 2) % 5 : 0]), x + d, 0.01, z + 0.95))
      if (i % 2 === 0) this.poser(glaciere(), x, 0, z - 0.55)
    })
    this.poser(barque(), BARQUE.x, 0, BARQUE.z, BARQUE.angle)
    this.poser(chaiseSauveteur(), SAUVETEUR.x, 0, SAUVETEUR.z, -0.25)
    const flamme = this.objet(fanion(), SAUVETEUR.x - 0.62, 2.75, SAUVETEUR.z - 0.3)
    flamme.name = 'fanion'
    this.voiliers.push({ o: flamme, v: 0 })
    this.poser(chariot(), GLACIER.x, 0, GLACIER.z)
    this.poserHaut(auvent(), GLACIER.x, 0, GLACIER.z, [GLACIER.x - 1.8, GLACIER.z - 2.4, GLACIER.x + 1.8, GLACIER.z - 0.3])

    // Le ponton et son échelle
    this.poser(ponton(PONTON.z0, PONTON.z1, PONTON.large, PONTON.haut), PONTON.x, 0, 0)
    this.poser(echelle(), PONTON.x + PONTON.large / 2 + 0.1, 0, 2)

    // Les rochers des crabes, et quelques autres dans l'eau
    ;([[0.2, -0.9, 1.35], [-1.1, -0.6, 1.1], [1.25, -0.7, 1.05], [-1.7, 0.4, 0.9], [-0.55, 0.1, 0.7], [0.6, 0.15, 0.75], [1.75, 0.25, 0.7], [0.4, -2.2, 1.2], [-1.4, -2, 1.3]] as const).forEach(([x, z, t], i) => this.poser(rocher(i * 3, t), CRABES.x + x, 0, CRABES.z + z, i))
    ;([[1.6, 2.6, 1.3], [3, 1.2, 1], [36.2, 4.5, 1.6], [34.8, 2.8, 1.1], [37.5, 7.4, 1.2]] as const).forEach(([x, z, t], i) => this.poser(rocher(i * 5 + 2, t), x, 0, z, i))
    this.crabes = serie(5, (i) => {
      const o = new Group()
      const corps = this.objet(crabe(['#e8593a', '#f0803c', '#e0503a', '#e8593a', '#c9553f'][i]))
      const pinces = [-1, 1].map((s) => this.objet(pince(s), s * 0.2, 0.2, 0.08))
      o.add(corps, ...pinces)
      o.visible = false
      this.scene.add(o)
      return { o, pinces }
    })

    // Le coin des châteaux, le dessin et les bosses de sable
    this.poser([...bourrelet(CHATEAU.l, CHATEAU.p)], CHATEAU.x, 0, CHATEAU.z)
    this.poser(seauEtPelle(), CHATEAU.x + CHATEAU.l / 2 + 0.6, 0, CHATEAU.z + 1.3, 0.7)
    this.poser(tas(0.8, 1), CHATEAU.x + CHATEAU.l / 2 + 0.75, 0, CHATEAU.z + 0.2)
    this.poser(seauEtPelle(), TRESOR.x + TRESOR.l / 2 + 0.55, 0, TRESOR.z + 0.8, -0.5)
    this.toileSable = Object.assign(document.createElement('canvas'), { width: IMAGE_L, height: IMAGE_P }).getContext('2d')!
    const t = (this.textureSable = new CanvasTexture(this.toileSable.canvas))
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    this.lisser()
    premierDessin(this.toileSable)
    const feuille = new Mesh(new PlaneGeometry(DESSIN.l, DESSIN.p).rotateX(-PI / 2), new MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }))
    feuille.position.set(DESSIN.x, 0.012, DESSIN.z)
    feuille.receiveShadow = true
    this.scene.add(feuille)

    // Les traces de pas
    this.traces = new InstancedMesh(new CircleGeometry(0.09, 10).rotateX(-PI / 2).scale(0.75, 1, 1.35), matiereTrace(), 90)
    this.traces.frustumCulled = false
    const vide = new Matrix4().makeScale(0, 0, 0)
    for (let i = 0; i < 90; i++) this.traces.setMatrixAt(i, vide)
    this.scene.add(this.traces)

    // La baie : voiliers, bouées, poissons, dauphin et mouettes
    this.voiliers.push(...([['#ffffff', '#ffffff', '#3a8ee6', 14, -24, 2.6], ['#2f4f86', '#fff8ea', '#ffc531', 21, -34, 3.4], ['#e8483f', '#ffffff', '#e8483f', 34, -20, 2.4], ['#ffffff', '#ffe3c0', '#f0803c', 47, -40, 4], ['#ffffff', '#ffffff', '#2fb380', 9, -52, 4.6]] as const).map(([c, v, b, x, z, t], i) => {
      const o = this.objet(voilierDuLarge(c, v, b), x, EAU, z)
      o.scale.setScalar(t)
      o.rotation.y = i % 2 ? PI / 2 : -PI / 2
      return { o, v: i % 2 ? 0.22 : -0.18 }
    }))
    this.balises = serie(9, (i) => this.objet([bille('#ffc531', 0, 0.06, 0, 0.19), bille('#fffdf8', 0, 0.22, 0, 0.05)], 3.5 + i * 2.8, 0, -6 + Math.sin(i) * 0.3))
    this.poissons = serie(7, (i) => {
      const [c, d] = [['#ffc531', '#3a6fc4'], ['#f0803c', '#ffffff'], ['#7cc7ee', '#2f5f9f']][i % 3]
      const o = this.objet(poisson(c, d))
      return { o, a: i * 0.9, x: [12, 21.5][i % 2], z: 6.6 }
    })
    this.dauphin = this.objet(dauphin())
    this.dauphin.visible = false
    const oiseau = (x: number, y: number, z: number): Mouette => {
      const g = new Group()
      const corps = this.objet(mouette())
      const ailes = [-1, 1].map((s) => this.objet(aileMouette(s), s * 0.08, 0.33, 0))
      const repliee = this.objet(aileRepliee())
      g.add(corps, ...ailes, repliee)
      g.position.set(x, y, z)
      this.scene.add(g)
      return { g, ailes, repliee, ou: new Vector3(x, y, z), vol: 1, de: new Vector3(), vers: new Vector3(), attente: 8 + Math.random() * 20 }
    }
    this.mouettes = PERCHOIRS.slice(0, 6).map(([x, y, z], i) => {
      const m = oiseau(x, y, z)
      m.g.rotation.y = i * 1.3
      return m
    })
    this.rondes = serie(3, () => oiseau(0, 6, 0))
  }

  /** Remet le sable du dessin bien plat : un rectangle humide, aux bords fondus. */
  lisser() {
    const c = this.toileSable
    c.clearRect(0, 0, IMAGE_L, IMAGE_P)
    c.save()
    c.filter = 'none'
    // Des bords doux, sans filtre : iOS ne les connaît pas partout.
    for (let i = 0; i < 9; i++) {
      c.fillStyle = 'rgba(178,134,72,0.085)'
      c.beginPath()
      c.roundRect(10 + i * 5, 10 + i * 5, IMAGE_L - 20 - i * 10, IMAGE_P - 20 - i * 10, 70)
      c.fill()
    }
    c.restore()
    this.textureSable.needsUpdate = true
  }

  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    this.papa = new Passant({ id: 'papa', nom: 'Papa', corps: fabriquerPapa(true), terrain, echanges: () => AVEC_PAPA, hauteur: 0.62 }, scene)
    this.maman = new Passant({ id: 'maman', nom: 'Maman', corps: fabriquerMaman(true), terrain, echanges: () => AVEC_MAMAN, hauteur: 1.1 }, scene)
    this.reunir([this.papa], [[{ ou: [ENFOUIR.x, ENFOUIR.z + 1], angle: 0, geste: 'lire', objets: ['livre'], siege: { x: ENFOUIR.x, y: 0.07, z: ENFOUIR.z - 0.25 } }]])
    this.reunir([this.maman], [[{ ou: [BALLON.x + BALLON.ecart, BALLON.z], angle: -0.75, geste: 'saluer' }]])

    const enfants = autres.filter((p) => p.id !== this.profil.id).slice(0, 2).map((p) => new Passant({ id: p.id, nom: p.prenom, corps: fabriquerEnfant(p), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const copains = [3, 6].map((i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: fabriquerCopain(i), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const jeux: Poste[][] = [
      [{ ou: [13.6, 7.6], angle: 0.3, geste: 'eclabousser' }], [{ ou: [22.4, 10.6], angle: 0.2, geste: 'accroupi' }], [{ ou: [9.4, 11.4], angle: 0.5, geste: 'danser' }], [{ ou: [21.4, 7.9], angle: -0.6, geste: 'encourager' }],
      [{ ou: [16.6, 21.6], angle: 0.4, geste: 'lecher', objets: ['glace'] }], [{ ou: [25, 7.6], angle: 0.4, geste: 'eclabousser' }], [{ ou: [26.7, 11.6], angle: -2.4, geste: 'saluer' }], [{ ou: [9, 23], angle: 0.9, geste: 'rire' }], [{ ou: [31.7, 22.9], angle: 0.5, geste: 'lecher', objets: ['glace'] }],
    ]
    for (const e of [...enfants, ...copains]) this.reunir([e], jeux)
    // Un copain barbote plus loin, dans sa bouée.
    this.nageur = new Passant({ id: 'nageur', nom: PRENOMS[1], corps: fabriquerCopain(1), terrain, vitesse: 1 }, scene)
    this.nageur.etat = 'mene'
    this.nageur.muet = true
    this.nageur.corps.faire('flotter')
    this.passants.push(this.nageur)
    this.boueeNageur = this.objet(bouee('requin'))

    const deux = (x: number, z: number, a: number, g1: string, g2: string, e = 0.42): Poste[] => [-1, 1].map((s, i) => ({ ou: [x + s * e * Math.cos(a), z - s * e * Math.sin(a)], angle: a - s * 0.35, geste: i ? g2 : g1 }))
    inviter(this, {
      deux: [sousParasol(0), sousParasol(1), sousParasol(2), sousParasol(3), deux(8.7, 8.4, 0.2, 'parler', 'ecouter'), deux(26, 13.6, -0.4, 'parler', 'rire'), deux(28.2, 24.2, 0.3, 'saluer', 'parler')],
      musique: [[{ ou: [14.6, 23.9], angle: 0.15, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, { ou: [13.5, 23.9], angle: 0.4, geste: 'chanter', objets: ['micro'] }]],
      seul: [[{ ou: [11.2, 9.9], angle: 0.4, geste: 'gym' }], [{ ou: [34.3, 17], angle: -0.7, geste: 'saluer' }], [{ ou: [20.6, 21.4], angle: 0.4, geste: 'encourager' }]],
    }, true)
  }

  /** La hauteur sous les pieds : le ponton monte, le fond de l'eau descend. */
  hauteurDuSol(x: number, z: number): number {
    if (Math.abs(x - PONTON.x) < PONTON.large / 2 + 0.05 && z < PONTON.z1) return PONTON.haut * Math.min(1, (PONTON.z1 - z) / 1.6)
    return -Math.min(0.42, Math.max(0, rive(x) - z) * 0.16)
  }

  /** Son animal nage à la surface. */
  protected override solAnimal(x: number, z: number) {
    return Math.max(-0.1, this.hauteurDuSol(x, z))
  }

  // ---------- Ce qui vole ----------
  eclabousser(x: number, z: number, n: number, force = 1, y = EAU) {
    for (let i = 0; i < n; i++) {
      const [a, v] = [Math.random() * PI * 2, (0.5 + Math.random()) * force]
      this.grains.lancer({ x: x + Math.sin(a) * 0.2, y, z: z + Math.cos(a) * 0.2, vx: Math.sin(a) * v, vy: (1.6 + Math.random() * 1.8) * force, vz: Math.cos(a) * v, duree: 0.55 + force * 0.25, taille: 0.05 + Math.random() * 0.05 * force, grossit: 0, gravite: 7 }, ['#ffffff', '#d9f4f8', '#a5e2ea'][i % 3])
    }
    this.mer.rond(x, z, 0.5 + force * 0.8)
  }
  volerSable(x: number, y: number, z: number, n: number, force = 1) {
    for (let i = 0; i < n; i++) {
      const [a, v] = [Math.random() * PI * 2, (0.3 + Math.random() * 0.8) * force]
      this.grains.lancer({ x, y, z, vx: Math.sin(a) * v, vy: (1 + Math.random() * 1.6) * force, vz: Math.cos(a) * v, duree: 0.7, taille: 0.035 + Math.random() * 0.045, grossit: 0, gravite: 6.5 }, ['#e6c88e', '#f3dcaa', '#cfa865'][i % 3])
    }
    jouerSable()
  }
  /** Le dauphin saute par là. */
  sauterDauphin(x: number, z: number) {
    this.saut = { t: 0, x, z, sens: x > 16 ? -1 : 1 }
    this.attenteDauphin = 14 + Math.random() * 10
    jouerDauphin()
  }
  /** La vague emporte tout ce qui était en sable. */
  fondreChateau() {
    for (const c of this.chateau) this.fondent.push({ o: c.o, t: 0 })
    this.chateau = []
  }
  override changerMoment(moment: Moment) {
    super.changerMoment(moment)
    // Au bord de la mer, l'air est clair : on voit jusqu'aux montagnes.
    Object.assign(this.scene.fog as Fog, { near: 90, far: 330 })
  }

  // ---------- La caméra ----------
  protected override cadreMarche(): Cadre {
    // Appelé une première fois avant que la plage soit construite.
    if (this.arrivee > 0) return { x: 17, y: 3.3, z: 2, haut: 13, pente: 0.13 }
    const c = super.cadreMarche()
    const k = Math.max(0, Math.min(1, (20.5 - c.z) / 9))
    // Plus on approche de l'eau, plus on lève les yeux vers la baie.
    const doux = k * k * (3 - 2 * k)
    return { ...c, y: 0.6 + doux * 0.9, z: Math.max(3, Math.min(21.5, c.z - 0.6 - doux * 0.6)), pente: 0.54 - doux * 0.29 }
  }
  override toucher(sorte: Doigt['sorte'], x: number, y: number) {
    this.arrivee = 0
    super.toucher(sorte, x, y)
  }

  // ---------- À chaque image ----------
  protected override reflet() {
    return { y: EAU, force: 0.75, flou: 1.2 }
  }

  protected vivre(dt: number) {
    if (this.arrivee > 0) this.arrivee -= dt
    this.mer.animer(dt)
    this.grains.animer(dt)
    const g = this.joueur.groupe
    const { x, z } = this.marcheur
    if (!this.partie) {
      const sol = this.hauteurDuSol(x, z)
      this.hausse = sol
      this.vitesse = sol < -0.05 ? 2.5 : 3.6
      this.marquer(x, z, sol)
    }
    for (const p of this.passants) if (p.etat !== 'mene') p.hausse = this.hauteurDuSol(p.x, p.z)
    this.barboter(dt)
    this.naviguer(dt)
    this.mouettes.forEach((m) => this.voler(m, dt, g.position))
    this.rondes.forEach((m, i) => {
      const a = this.temps * (0.22 + i * 0.03) + i * 2.1
      m.g.position.set(19 + Math.sin(a) * (11 + i * 3), 5.6 + i * 0.8 + Math.sin(a * 3) * 0.4, 1 + Math.cos(a) * 6)
      m.g.rotation.set(0, a + PI / 2, -0.25)
      this.battre(m, 0.25 + 0.3 * Math.max(0, Math.sin(this.temps * 0.8 + i * 2)))
    })
    for (const f of this.fondent) {
      f.t = Math.min(1, f.t + dt / 0.7)
      f.o.scale.set(1 + f.t * 0.6, Math.max(0.01, 1 - f.t), 1 + f.t * 0.6)
      f.o.position.y *= 1 - f.t
      if (f.t === 1) f.o.removeFromParent()
    }
    this.fondent = this.fondent.filter((f) => f.t < 1)
    this.crabes.forEach(({ pinces }, i) => pinces.forEach((p, k) => (p.rotation.z = Math.sin(this.temps * 7 + i + k * 2) * 0.22)))
    if (!(this.partie instanceof Crabes)) {
      // Un petit crabe se promène de travers, au pied des rochers.
      const [c, k] = [this.crabes[0].o, Math.sin(this.temps * 0.35)]
      c.visible = true
      c.position.set(CRABES.x + k * 1.5, Math.abs(Math.sin(this.temps * 9)) * 0.025, CRABES.z + 1.25)
      c.rotation.y = 0
      c.scale.setScalar(0.85)
    }
  }

  /** Des pas dans le sable, des gouttes dans l'eau. */
  private marquer(x: number, z: number, sol: number) {
    const d = Math.hypot(x - this.dernierPas.x, z - this.dernierPas.z)
    if (d < 0.42) return
    this.pied = -this.pied
    const a = this.marcheur.angle
    this.dernierPas = { x, z }
    if (sol < -0.02) {
      this.eclabousser(x, z, 4, 0.5)
      if (this.pied > 0) jouerClapotis()
    } else if (sol === 0 && d < 2) {
      this.traces.setMatrixAt(this.numero++ % 90, new Matrix4().compose(new Vector3(x + Math.cos(a) * this.pied * 0.11, 0.014, z - Math.sin(a) * this.pied * 0.11), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a), new Vector3(1, 1, 1)))
      this.traces.instanceMatrix.needsUpdate = true
    }
  }

  private barboter(dt: number) {
    // Le copain dans sa bouée laisse la place à l'enfant.
    const n = this.nageur.corps.groupe
    const j = this.joueur.groupe.position
    const a = this.temps * 0.16
    let [x, z] = [10 + Math.sin(a) * 2.6, 3 + Math.sin(a * 2) * 1.2]
    const d = Math.hypot(x - j.x, z - j.z) || 1
    if (d < 1.9) {
      x += ((x - j.x) / d) * (1.9 - d)
      z += ((z - j.z) / d) * (1.9 - d)
    }
    const k = Math.min(1, dt * 1.6)
    const [dx, dz] = [(x - n.position.x) * k, (z - n.position.z) * k]
    if (Math.hypot(dx, dz) > 1) n.position.set(x, 0, z)
    else n.position.set(n.position.x + dx, this.mer.houle(n.position.x, n.position.z) - 0.42, n.position.z + dz)
    n.rotation.y = vers(n.rotation.y, 0.4 + Math.sin(a * 1.3) * 0.7, dt * 2)
    this.boueeNageur.position.set(n.position.x, n.position.y + 0.5, n.position.z)
    this.boueeNageur.rotation.set(Math.sin(this.temps * 1.7) * 0.05, n.rotation.y, Math.sin(this.temps * 1.3) * 0.06)
    if (Math.floor(this.temps / 1.6) !== Math.floor((this.temps - dt) / 1.6)) this.mer.rond(n.position.x, n.position.z, 0.9, 1.5)
    this.boueeNageur.visible = n.visible

    this.poissons.forEach((p) => {
      const b = this.temps * 0.5 + p.a
      p.o.position.set(p.x + Math.sin(b) * 1.7, 0.035, p.z + Math.sin(b * 2) * 0.35 + Math.sin(p.a * 5) * 0.4)
      p.o.rotation.set(0, Math.atan2(Math.cos(b) * 1.7, Math.cos(b * 2) * 0.7) + Math.sin(this.temps * 9 + p.a) * 0.18, 0)
    })
  }

  private naviguer(dt: number) {
    this.voiliers.forEach(({ o, v }, i) => {
      if (!v) return void (o.rotation.y = Math.sin(this.temps * 2.3) * 0.25)
      o.position.x += v * dt
      if (o.position.x > 70) o.position.x = -40
      if (o.position.x < -40) o.position.x = 70
      o.position.y = EAU + Math.sin(this.temps + i) * 0.05
      o.rotation.z = Math.sin(this.temps * 0.9 + i) * 0.05
    })
    this.balises.forEach((b, i) => {
      b.position.y = this.mer.houle(b.position.x, b.position.z)
      b.rotation.z = Math.sin(this.temps * 1.8 + i) * 0.15
    })
    const s = this.saut
    if ((this.attenteDauphin -= dt) < 0 && !this.partie) this.sauterDauphin(8 + Math.random() * 14, -9.5)
    this.dauphin.visible = s.t < 1
    if (s.t >= 1) return
    const avant = s.t
    s.t = Math.min(1, s.t + dt / 1.5)
    const k = s.t * 2 - 1
    this.dauphin.position.set(s.x + s.sens * k * 2.1, -0.7 + (1 - k * k) * 2.3, s.z)
    this.dauphin.rotation.set(k * 1.05, (s.sens * PI) / 2, 0, 'YXZ')
    const passe = (t: number) => avant < t && s.t >= t
    if (passe(0.12)) this.eclabousser(s.x - s.sens * 1.7, s.z, 14, 1)
    if (passe(0.86)) {
      this.eclabousser(s.x + s.sens * 1.6, s.z, 22, 1.3)
      jouerPlouf()
    }
  }

  private battre(m: Mouette, force: number) {
    const b = Math.sin(this.temps * 11 + m.ou.x) * force
    m.ailes[0].rotation.z = -b
    m.ailes[1].rotation.z = b
    m.repliee.visible = false
    for (const a of m.ailes) a.visible = true
  }
  private voler(m: Mouette, dt: number, enfant: Vector3) {
    if (m.vol >= 1) {
      m.repliee.visible = true
      for (const a of m.ailes) a.visible = false
      m.g.position.set(m.ou.x, m.ou.y + Math.max(0, Math.sin(this.temps * 2 + m.ou.x) - 0.8) * 0.05, m.ou.z)
      m.g.rotation.x = Math.max(0, Math.sin(this.temps * 0.9 + m.ou.z) - 0.75) * 1.6
      m.g.rotation.z = 0
      m.attente -= dt
      const peur = Math.hypot(enfant.x - m.ou.x, enfant.z - m.ou.z) < 1.7
      if (!peur && m.attente > 0) return
      // Elle s'envole et se pose ailleurs, loin de l'enfant et des autres.
      const libres = PERCHOIRS.filter(([x, , z]) => Math.hypot(x - enfant.x, z - enfant.z) > 4 && !this.mouettes.some((o) => Math.hypot(o.ou.x - x, o.ou.z - z) < 1))
      const ou = libres[Math.floor(Math.random() * libres.length)]
      m.attente = 12 + Math.random() * 25
      if (!ou) return
      m.de.copy(m.ou)
      m.vers.set(...ou)
      m.ou.copy(m.vers)
      m.vol = 0
      if (peur) jouerMouette()
      return
    }
    m.vol = Math.min(1, m.vol + dt / 3.4)
    const k = m.vol * m.vol * (3 - 2 * m.vol)
    const avant = m.g.position.clone()
    m.g.position.lerpVectors(m.de, m.vers, k)
    m.g.position.y += Math.sin(m.vol * PI) * 3.4
    m.g.position.z -= Math.sin(m.vol * PI) * 2.5
    m.g.rotation.set(0, vers(m.g.rotation.y, Math.atan2(m.g.position.x - avant.x, m.g.position.z - avant.z), dt * 8), 0)
    this.battre(m, 0.75)
  }

  /** Un grand plouf, pour les plongeons. */
  grosPlouf(x: number, z: number, force: number) {
    this.eclabousser(x, z, Math.round(26 * force), 1.2 * force)
    this.mer.rond(x, z, 2.6 * force, 1.5)
    jouerGrosPlouf()
  }

  override liberer() {
    this.textureSable.dispose()
    super.liberer()
  }
}
