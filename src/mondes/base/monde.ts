import { AdditiveBlending, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, PlaneGeometry, PointLight, Raycaster, RingGeometry, Sprite, SpriteMaterial, Vector2, Vector3, type BufferGeometry, type Material, type Object3D, type Texture } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { presser } from '../../animaux/bete'
import { Compagnon } from '../../animaux/compagnon'
import { compagnonDe, suivreAnimaux } from '../../animaux/etat'
import type { Meteo } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import { Marcheur, Terrain, type Point, type Rond } from '../../appartement/deplacement'
import type { Pantin } from '../../appartement/famille/pantin'
import { Signes } from '../../appartement/famille/signes'
import { oublierAttendus } from '../../appartement/famille/adultes'
import { avancerReserve } from '../../appartement/famille/reserve'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import type { Rect } from '../../appartement/plan'
import { imagePeinte, souder } from '../../modules/jeux/course3d/outils'
import { imageHalo, Monde3D, reglage } from '../../modules/jeux/scene3d/base'
import { ombreContact } from '../../modules/jeux/scene3d/textures'
import { Eclairage, type Reglage } from '../../rendu/eclairage'
import { Averse, type Abri } from '../../rendu/averse'
import { eclairerSelon } from '../../rendu/temps'
import { S_EFFACE } from '../../rendu/preparation'
import { estFeuilles, matiereFeuilles, semerHerbe } from '../../rendu/feuillage'
import { STYLE, type Style } from '../../rendu/finition'
import { souderMatieres } from '../../rendu/matieres'
import { boitesDe, Volume, type Boite, type Lampe } from '../../rendu/volume'
import type { Profil } from '../../stockage/db'
import { baisserMusique } from '../../ui/musique'
import { Airs } from '../decor/airs'
import { Horizon } from '../decor/horizon'
import { bonhommeDeNeige, lampadaire, place, type Arbre } from '../decor/nature'
import '../gestes'
import { Groupe, vers, type Echange, type Passant, type Poste } from './gens'
import { Rencontre } from './rencontre'
import type { Bouton, Cadre, Coin, Doigt, Indice, Partie, VueQuete } from './types'

/*
 * Un monde en plein air : l'enfant s'y promène comme dans l'appartement, croise des gens et lance des activités.
 * L'école, le parc et le poney-club en héritent : chacun pose son décor dans `construire()` et vit dans `vivre()`.
 * Même repère que l'appartement : x vers la droite, z vers nous, y vers le haut ; un enfant mesure environ 1,5.
 */

const VITESSE = 3.6
const PORTEE = 1.35
const PENTE = 0.72

interface Lumiere extends Reglage {
  lampes: number
  brume: string
}
const LUMIERES: Record<Moment, Lumiere> = {
  jour: {
    soleil: '#fff0d2', puissance: 3.3, position: [-10, 17, 9], ciel: '#cfe4ff', sol: '#b7ab84', force: 1.35,
    ambiance: 0.75, haut: '#5fb0ea', horizon: '#f4fbff', eclat: 14, fenetres: 0, rebond: 0.9, lampe: '#ffc67d', exposition: 1.0, nuages: 0.5, lampes: 0, brume: '#d8eef7',
  },
  soir: {
    soleil: '#ffb070', puissance: 3, position: [-17, 11, 7], ciel: '#b9a9e8', sol: '#a57a66', force: 1.25,
    ambiance: 0.7, haut: '#6a62b8', horizon: '#ffb98a', eclat: 12, fenetres: 0, rebond: 1.6, lampe: '#ffb765', exposition: 0.98, nuages: 0.35, lampes: 6, brume: '#f0b39c',
  },
  nuit: {
    soleil: '#b9c4ff', puissance: 1.2, position: [-8, 19, 10], ciel: '#a9b2ec', sol: '#50527a', force: 1.2,
    ambiance: 0.55, haut: '#1b2358', horizon: '#5a68b8', eclat: 5, fenetres: 0, rebond: 3.4, lampe: '#ffc27c', exposition: 1.14, visage: 0.55, lampes: 8, brume: '#39427f',
  },
}

/** Les couleurs de l'image finale et la lumière qu'on voit dans l'air, à chaque moment. */
const STYLES: Record<Moment, Partial<Style>> = {
  jour: { rayons: 0.025, couleurRayons: [1, 0.95, 0.8], halo: 0.28 },
  soir: { rayons: 0.07, couleurRayons: [1, 0.66, 0.42], halo: 0.4, ombres: [0.004, -0.004, 0.022], clairs: [0.016, 0.004, -0.014], saturation: 1.1 },
  nuit: { rayons: 0.035, couleurRayons: [0.6, 0.7, 1], halo: 0.55, ombres: [-0.004, 0, 0.022], clairs: [0.014, 0.006, -0.01], contraste: 0.14 },
}

export interface PlanMonde {
  taille: [large: number, profond: number]
  /** Peint le sol : le crayon est déjà à l'échelle, une unité = une unité du monde. */
  sol: (ctx: CanvasRenderingContext2D) => void
  /** La couleur du sol au-delà. */
  autour: string
  /** Les morceaux de terre ferme, quand le reste du rectangle est de l'eau ou du vide. Sinon, tout le rectangle. */
  terre?: Rect[]
  /** La hauteur du sol au-delà (le fond de l'eau, par exemple). */
  fond?: number
  horizon: 'paris' | 'campagne' | 'mer' | 'large'
  /** Où l'on peut marcher, et ce qui gêne. */
  zones: Rect[]
  murs: Rect[]
  ronds: Rond[]
  depart: [x: number, z: number, angle: number]
  /** Ce qui est sous un toit, ou balayé pour jouer : ni neige ni pluie. */
  abris?: Abri[]
  /** Où sont les bonshommes de neige, quand il a neigé. */
  bonshommes?: [x: number, z: number, angle: number][]
}

/** Le sol peint : tout le rectangle, ou seulement ses morceaux de terre. */
function sols({ taille: [l, p], terre = [[0, 0, l, p]] }: PlanMonde): BufferGeometry {
  return mergeGeometries(terre.map(([x0, z0, x1, z1]) => {
    const g = new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
    const [o, uv] = [g.attributes.position, g.attributes.uv]
    for (let i = 0; i < o.count; i++) uv.setXY(i, o.getX(i) / l, 1 - o.getZ(i) / p)
    return g
  }))
}

/** Ce que l'écran doit montrer par-dessus la 3D. */
export interface Ecran {
  partie: boolean
  boutons: Bouton[]
  actif: string | null
  compteur: boolean
  echanges: Echange[] | null
  /** L'enfant est avec quelqu'un : les bulles se cachent. */
  avec: boolean
  /** La quête en cours, dans les mondes qui en ont. */
  quete?: VueQuete | null
}

interface Haut {
  objet: Mesh
  matiere: MeshStandardMaterial
  /** L'enfant est derrière quand il est dans ce rectangle. */
  derriere: Rect
  /** Ce qu'on en voit encore quand l'enfant est derrière (0 = plus rien). */
  voile: number
  /** Toujours là, même quand une activité écarte les arbres. */
  reste?: boolean
}
export interface Voisin {
  p: Passant
  x: number
  y: number
  /** Le haut de sa tête (`y` : le plus haut des deux). */
  tete: number
  bas: number
  avec: boolean
  /** L'enfant l'a rejoint. */
  ensemble: boolean
}

export abstract class MondeLibre extends Monde3D {
  readonly plan: PlanMonde
  readonly profil: Profil
  readonly terrain: Terrain
  readonly marcheur: Marcheur
  readonly joueur: Pantin
  readonly signes: Signes
  coins: Coin[] = []
  passants: Passant[] = []
  /** Son animal, quand il vient avec lui (animaux/compagnon.ts). À part : les listes de gens changent d'une boutique à l'autre. */
  compagnon: Compagnon | null = null
  /** Une activité montre elle-même l'animal. */
  sansCompagnon = false
  private oublierAnimal = suivreAnimaux((id) => id === this.profil.id && this.accorder())
  protected groupes: Groupe[] = []
  /** Les gens ne changent plus de place tout seuls (tout le monde est en classe…). */
  protected figes = false
  private pris = new Set<Poste[]>()
  partie: Partie | null = null
  rencontre: Rencontre | null = null
  temps = 0
  /** Hauteur ajoutée à l'enfant. */
  hausse = 0
  /** Pendant une activité : à quel point l'enfant marche ou court (0 à 1). */
  elan = 0
  pas = 0
  vitesse = VITESSE
  /** Où est l'enfant quand il n'est pas à pied (sur un poney). */
  proche: Coin | null = null

  readonly matiere: MeshStandardMaterial
  protected readonly eclairage: Eclairage
  protected volume: Volume
  private halos: Sprite[] = []
  readonly lueur = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 })
  protected moment: Moment = 'jour'
  private fixes: BufferGeometry[] = []
  private lumieres: BufferGeometry[] = []
  /** Les feuillages posés pour de bon, et leur matière. */
  private rameaux: BufferGeometry[] = []
  private feuilles: MeshStandardMaterial
  /** L'image du sol, pour savoir où pousse l'herbe. */
  private imageSol: HTMLCanvasElement
  /** Ce qui couvre le sol : pas d'herbe dans une écurie ni sous un socle. */
  private couvert: Boite[] = []
  private hauts: Haut[] = []
  protected lampes: Point[] = []
  /** Des lampes sans lampadaire (dans une pièce) : à remplir avant `pret()`. */
  protected plafonniers: Lampe[] = []
  private feux: PointLight[] = []
  private forceLampes = 0
  private ombre: Mesh
  private ronds: Mesh<RingGeometry, MeshBasicMaterial>[] = []
  protected jour = new DirectionalLight('#ffffff', 1)
  private ciel = new HemisphereLight('#ffffff', '#ffffff', 1)
  protected horizon: Horizon
  /** Le pollen, les feuilles qui tombent, les lucioles. */
  protected airs: Airs
  /** La pluie ou la neige, à la place du pollen. */
  protected averse: Averse | null = null
  /** Le temps qu'il fait, choisi en entrant. */
  protected readonly meteo: Meteo
  private doigt: Vector2 | null = null
  private nouveau = false
  private vise: Required<Cadre>
  private rayon = new Raycaster()
  private plancher = new Plane(new Vector3(0, 1, 0), 0)
  private prevenir: (e: Ecran) => void
  private dernier = ''
  /** L'enfant va tout seul vers un coin qu'il a touché de loin. */
  private vaVers: Coin | null = null
  private essais = 0
  onDemande: (quoi: 'devoirs' | 'sortir') => void = () => {}
  /** L'exercice d'une quête, proposé par quelqu'un : l'app le montre par-dessus, le monde attend. */
  onExercice: (q: VueQuete) => void = () => {}
  /** L'exercice est réussi. */
  exerciceReussi() {}
  /** Ce que l'on peut faire avec quelqu'un. */
  echangesDe(p: Passant): Echange[] {
    return p.echanges()
  }

  constructor(plan: PlanMonde, profil: Profil, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void, meteo: Meteo = 'soleil') {
    super(27, 0.4, true, null)
    this.meteo = meteo
    const neige = meteo === 'neige'
    const bonshommes = neige ? (plan.bonshommes ?? []) : []
    this.plan = plan
    this.profil = profil
    this.prevenir = prevenir
    const [l, p] = plan.taille
    const [dx, dz, da] = plan.depart
    const d = depart ?? { x: dx, z: dz, angle: da }
    this.terrain = new Terrain(plan.zones, plan.murs, [...plan.ronds, ...bonshommes.map(([x, z]) => ({ x, z, r: 0.5 }))], 0.25)
    this.marcheur = new Marcheur(d, d.angle, this.terrain)

    this.volume = new Volume(new Vector3(-1.2, 0, -1.2), new Vector3(l + 1.2, 5.6, p + 1.2), 0.4)
    const e = (this.eclairage = new Eclairage(this.rendu, this.scene, this.jour, this.ciel, this.volume, 8, 6.5, true, meteo, plan.abris))
    if (reglage.simple) this.simplifier(true)
    if (meteo !== 'soleil') this.averse = new Averse(meteo, plan.abris)
    if (reglage.sobre) this.alleger()
    this.matiere = e.matiere('objet', { vertexColors: true, roughness: 0.7 })

    // Le sol, puis ce qu'il y a au-delà.
    const px = Math.min(64, 3800 / l, 2600 / p)
    const image = imagePeinte(Math.round(l * px), Math.round(p * px), (ctx) => {
      ctx.scale(px, px)
      plan.sol(ctx)
    })
    const sol = new Mesh(sols(plan), e.matiere('terrain', { map: image, roughness: 0.95 }))
    sol.receiveShadow = true
    this.volume.peindreSol(image.image as HTMLCanvasElement, l, p)
    if (neige) this.volume.enneigerSol((x, z) => (plan.abris ?? []).some(({ zone: [x0, z0, x1, z1] }) => x > x0 && x < x1 && z > z0 && z < z1))
    const loin = new Mesh(new PlaneGeometry(260, 260).rotateX(-Math.PI / 2).translate(l / 2, plan.fond ?? -0.03, p / 2), e.matiere('terrain', { color: plan.autour, roughness: 1 }))
    loin.receiveShadow = true
    this.imageSol = image.image as HTMLCanvasElement
    this.feuilles = matiereFeuilles(e)
    this.horizon = new Horizon(plan.horizon, l / 2, p / 2, meteo)
    this.airs = new Airs(plan.horizon === 'mer' || plan.horizon === 'large' ? 0 : 0.14)
    for (const [x, z, a] of bonshommes) this.poser(bonhommeDeNeige(), x, 0, z, a)
    this.scene.add(this.averse?.objet ?? this.airs.points, sol, loin, this.horizon.groupe, this.jour, this.jour.target, this.ciel)

    this.lueur.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
    }
    this.signes = new Signes(this.scene)
    this.joueur = fabriquerEnfant(profil)
    this.ombre = ombreContact(1, 0.9, 0.5)
    this.scene.add(this.joueur.groupe, this.ombre)
    Eclairage.cacherDuReflet(sol, loin, this.ombre)
    if (this.finition) {
      this.finition.soleil = this.jour
      this.finition.couche.set(6, 11)
    }

    this.jour.castShadow = true
    const demi = Math.max(l, p) / 2 + 4
    this.jour.shadow.mapSize.set(2048, 2048)
    Object.assign(this.jour.shadow.camera, { left: -demi, right: demi, top: demi, bottom: -demi, near: 1, far: 70 })
    this.jour.shadow.normalBias = 0.07
    this.jour.shadow.radius = 3
    this.jour.target.position.set(l / 2, 0, p / 2)
    this.rendu.shadowMap.autoUpdate = false
    // Une seule vraie lampe, la plus proche : la lueur de toutes les autres est calculée d'avance (rendu/volume.ts).
    for (let i = 0; i < 1; i++) {
      const f = new PointLight('#ffb765', 0, 9, 1.2)
      this.feux.push(f)
      this.scene.add(f)
    }
    this.vise = { ...this.cadreMarche(), large: 0, tour: 0 } as Required<Cadre>
  }

  /** À appeler à la fin du constructeur de chaque monde, quand tout est posé. */
  protected pret(moment: Moment) {
    const [l, p] = this.plan.taille
    // Sous la neige, l'herbe ne se voit plus : autant de moins à dessiner.
    const herbe = this.meteo === 'neige' ? null : semerHerbe(this.eclairage, this.imageSol, l, p, (x, z) => !this.plan.ronds.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 0.05) && !this.couvert.some((b) => x > b.a[0] && x < b.b[0] && z > b.a[2] && z < b.b[2]))
    if (herbe) {
      this.scene.add(herbe)
      Eclairage.cacherDuReflet(herbe)
    }
    this.couvert = []
    if (this.fixes.length) {
      const o = new Mesh(souderMatieres(this.fixes), this.matiere)
      o.castShadow = o.receiveShadow = true
      this.scene.add(o)
      this.fixes = []
    }
    if (this.rameaux.length) {
      const o = new Mesh(souder(this.rameaux), this.feuilles)
      o.castShadow = o.receiveShadow = true
      this.scene.add(o)
      this.rameaux = []
      Eclairage.cacherDuReflet(o)
    }
    if (this.lumieres.length) this.scene.add(new Mesh(souderMatieres(this.lumieres), this.lueur))
    for (const c of this.coins) {
      const rond = new Mesh(new RingGeometry(0.36, 0.5, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: c.couleur, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
      rond.position.set(c.devant[0], 0.03, c.devant[1])
      this.ronds.push(rond)
      this.scene.add(rond)
    }
    // Un halo doux autour de chaque lampadaire, le soir.
    this.eclairage.lampes = [...this.lampes.map(({ x, z }) => ({ x, y: 2.9, z, force: 1 })), ...this.plafonniers]
    if (this.lampes.length) {
      const lueur = new SpriteMaterial({ map: imageHalo(), color: '#ffc27c', blending: AdditiveBlending, transparent: true, opacity: 0.6, depthWrite: false, fog: false })
      this.halos = this.lampes.map(({ x, z }) => {
        const h = new Sprite(lueur)
        h.position.set(x, 2.95, z)
        h.scale.setScalar(2.6)
        this.scene.add(h)
        return h
      })
    }
    this.eclairage.adopter(this.scene)
    this.changerMoment(moment)
  }

  /** Son animal vient, reste à la maison, laisse la place à un autre ou change de collier. */
  private accorder() {
    const a = this.sansCompagnon ? undefined : compagnonDe(this.profil.id)
    if (this.compagnon && this.compagnon.bete.id !== a?.id) {
      if (this.rencontre?.p === this.compagnon) this.quitterRencontre()
      this.compagnon.oter()
      this.compagnon = null
    }
    if (!a) return
    if (this.compagnon) this.compagnon.bete.porter(a.collier)
    else if (presser(a.id, a.teinte)) this.compagnon = new Compagnon(this, a, (x, z) => this.solAnimal(x, z))
  }

  // ---------- Poser le décor ----------
  /** Ce qui ne bouge jamais : tout est soudé en un seul objet. */
  protected poser(g: BufferGeometry[], x = 0, y = 0, z = 0, ry = 0) {
    const toutes = place(g, x, y, z, ry)
    this.rameaux.push(...toutes.filter(estFeuilles))
    const pieces = toutes.filter((q) => !estFeuilles(q))
    const boites = boitesDe(pieces)
    this.volume.occuper(boites)
    this.couvert.push(...boites.filter((b) => b.a[1] < 2.6 && b.b[0] - b.a[0] > 0.5 && b.b[2] - b.a[2] > 0.5))
    this.fixes.push(...pieces)
  }
  protected eclairer(g: BufferGeometry[], x = 0, y = 0, z = 0) {
    this.lumieres.push(...place(g, x, y, z))
  }
  /** Un objet qui bouge : à garder et à animer soi-même. */
  objet(g: BufferGeometry[], x = 0, y = 0, z = 0, ombre = false, matiere: Material = this.matiere): Mesh {
    const o = new Mesh(souderMatieres(g), matiere)
    o.position.set(x, y, z)
    o.receiveShadow = true
    o.castShadow = ombre
    this.scene.add(o)
    this.faits.add(o)
    return o
  }
  /** Tout ce que `objet` a fabriqué et qui n'a pas encore été rangé. */
  private faits = new Set<Mesh>()
  private balai = 0
  /** Les objets retirés de la scène (graines, boules de neige, glaces…) rendent leur mémoire. S'ils reviennent un jour, la carte graphique les relit. */
  private balayer() {
    this.balai = 0
    for (const o of this.faits) {
      let haut: Object3D = o
      while (haut.parent) haut = haut.parent
      if (haut === this.scene) continue
      o.geometry.dispose()
      this.faits.delete(o)
    }
  }
  /** Quelque chose de haut : il devient transparent quand l'enfant passe derrière. */
  protected poserHaut(g: BufferGeometry[], x: number, y: number, z: number, derriere: Rect, vent = false, voile = 0.3, reste = false) {
    const [pieces, rameaux] = [g.filter((q) => !estFeuilles(q)), g.filter(estFeuilles)]
    const matiere = this.eclairage.matiere('objet', { vertexColors: true, roughness: 0.7 })
    matiere.userData[S_EFFACE] = true
    matiere.defines!.NEIGE_PARTOUT = ''
    if (vent) matiere.defines!.VENT = ''
    this.volume.occuper(boitesDe(pieces), x, y, z)
    this.hauts.push({ objet: this.objet(pieces, x, y, z, true, matiere), matiere, derriere, voile, reste })
    if (!rameaux.length) return
    const feuilles = matiereFeuilles(this.eclairage)
    feuilles.defines!.NEIGE_PARTOUT = ''
    feuilles.userData[S_EFFACE] = true
    const o = new Mesh(souder(rameaux), feuilles)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    this.scene.add(o)
    this.hauts.push({ objet: o, matiere: feuilles, derriere, voile })
  }
  protected planter(a: Arbre, x: number, z: number, derriere: Rect = [x - a.rayon - 0.5, z - a.rayon * 4.2, x + a.rayon + 0.5, z - 0.2], voile = 0.3) {
    this.poserHaut([...a.tronc, ...a.feuilles], x, 0, z, derriere, true, voile)
  }
  protected poserLampe(x: number, z: number) {
    const { corps, lumiere } = lampadaire()
    this.poser(corps, x, 0, z)
    this.eclairer(lumiere, x, 0, z)
    this.lampes.push({ x, z })
  }
  /** Un petit halo d'ombre sous un objet qui bouge. */
  ombreSous(l: number, p: number, force = 0.4): Mesh {
    const o = ombreContact(l, p, force)
    this.scene.add(o)
    return o
  }
  reunir(membres: Passant[], arrets: Poste[][]) {
    this.passants.push(...membres)
    this.groupes.push(new Groupe(membres, arrets, this.pris))
  }

  changerMoment(moment: Moment) {
    this.moment = moment
    const l = eclairerSelon(LUMIERES[moment], this.meteo, moment)
    this.scene.background = new Color(l.brume)
    this.scene.fog = new Fog(l.brume, 45, 130)
    for (const x of this.eclairage.lampes) x.force = moment === 'jour' ? 0 : 1
    this.eclairage.regler(l)
    if (this.finition) this.finition.style = { ...STYLE, creux: 0.55, rayonCreux: 0.5, ...STYLES[moment], ...(this.meteo === 'pluie' ? { rayons: 0 } : {}) }
    for (const h of this.halos) h.visible = moment !== 'jour'
    this.jour.position.set(...l.position).multiplyScalar(1.5).add(this.jour.target.position)
    this.lueur.emissiveIntensity = moment === 'jour' ? 0 : moment === 'soir' ? 0.7 : 1
    this.forceLampes = l.lampes
    for (const f of this.feux) f.visible = l.lampes > 0
    this.horizon.changerMoment(moment)
    this.airs.changerMoment(moment)
    this.averse?.changerMoment(moment)
    this.rendu.shadowMap.needsUpdate = true
  }

  // ---------- Le doigt ----------
  private pointSous(doigt: Vector2): Point {
    this.rayon.setFromCamera(doigt, this.camera)
    const p = this.rayon.ray.intersectPlane(this.plancher, new Vector3())
    // Au-dessus de l'horizon, on vise loin devant.
    if (!p) return { x: this.marcheur.x + this.rayon.ray.direction.x * 20, z: this.marcheur.z - 20 }
    return { x: p.x, z: p.z }
  }
  /** Le point touché sur un objet, et sa place dans l'image de l'objet. */
  viser(ecran: Vector2, ...objets: Object3D[]) {
    this.rayon.setFromCamera(ecran, this.camera)
    return this.rayon.intersectObjects(objets, true)[0] ?? null
  }
  /** Le point sous le doigt, sur un plan debout ou couché. */
  surPlan(ecran: Vector2, plan: Plane): Vector3 | null {
    this.rayon.setFromCamera(ecran, this.camera)
    return this.rayon.ray.intersectPlane(plan, new Vector3())
  }
  /** Le doigt est-il à moins de `d` (en unités du monde) d'un point ? */
  pres(ecran: Vector2, x: number, y: number, z: number, d: number): boolean {
    this.rayon.setFromCamera(ecran, this.camera)
    return this.rayon.ray.distanceToPoint(new Vector3(x, y, z)) < d
  }

  /** Où est le doigt posé, sur l'écran. */
  private tenu: Vector2 | null = null
  toucher(sorte: Doigt['sorte'], x: number, y: number) {
    const ecran = new Vector2(x * 2 - 1, 1 - y * 2)
    this.tenu = sorte === 'leve' ? null : ecran
    if (this.partie && !this.partie.marche) {
      this.partie.toucher?.({ sorte, ecran, sol: this.pointSous(ecran) })
      return
    }
    if (sorte === 'leve') {
      // Un bouton touché entre-temps le fait marcher ailleurs : on ne l'arrête pas.
      if (!this.doigt) return
      this.doigt = null
      this.marcheur.arreter()
      return
    }
    this.vaVers = null
    if (this.rencontre) this.quitterRencontre()
    this.doigt = ecran
    this.nouveau = true
  }

  /** Ce que fait un petit toucher ici : aller voir quelqu'un, ou se servir de ce qu'on touche. */
  sousLeDoigt(px: number, py: number): (() => void) | null {
    if (this.partie) return null
    const u = this.largeur / this.vueLarge()
    let [mieux, distance] = [null as Passant | null, Infinity]
    for (const p of this.compagnon ? [...this.passants, this.compagnon] : this.passants) {
      if (p.muet || !p.corps.groupe.visible) continue
      const e = this.surEcran(p.x, p.y + p.corps.hauteur * 0.55, p.z)
      const d = Math.hypot(px - e.x, py - e.y)
      if (d < Math.max(38, u * 0.75) && d < distance) [mieux, distance] = [p, d]
    }
    if (mieux) {
      const p = mieux
      return () => this.aborder(p)
    }
    const coin = this.coins.find((c) => {
      if (!c.zone || c.cache?.()) return false
      const [x0, y0, x1, y1, z] = c.zone
      const [a, b] = [this.surEcran(x0, y1, z), this.surEcran(x1, y0, z)]
      return px > a.x && px < b.x && py > a.y && py < b.y
    })
    return coin ? () => this.allerVers(coin) : null
  }

  aborder(p: Passant) {
    if (this.partie || this.rencontre?.p === p) return
    this.quitterRencontre()
    this.rencontre = new Rencontre(this, p)
  }
  quitterRencontre() {
    const r = this.rencontre
    if (!r) return
    this.rencontre = null
    r.finir()
  }

  /** Touché de loin : l'enfant y va tout seul, puis cela s'ouvre. */
  allerVers(c: Coin) {
    if (this.partie) return
    this.quitterRencontre()
    this.doigt = null
    if (Math.hypot(this.marcheur.x - c.devant[0], this.marcheur.z - c.devant[1]) < PORTEE) this.ouvrir(c)
    else {
      this.vaVers = c
      this.essais = 0
      this.marcheur.aller({ x: c.devant[0], z: c.devant[1] }, true)
    }
  }

  ouvrir(c: Coin) {
    this.vaVers = null
    this.quitterRencontre()
    this.marcheur.arreter()
    const quoi = c.ouvrir()
    if (quoi === 'devoirs' || quoi === 'sortir') this.onDemande(quoi)
    else if (quoi) this.commencer(quoi)
  }
  commencer(p: Partie) {
    this.arreterPartie()
    this.doigt = this.tenu = null
    this.elan = 0
    this.partie = p
    this.arrive = true
  }
  arreterPartie() {
    const p = this.partie
    if (!p) return
    this.partie = this.tenu = null
    try {
      p.finir()
    } catch (panne) {
      console.warn("L'activité s'est mal finie", panne) // on en sort quand même
    }
    this.balayer()
    this.hausse = 0
    this.joueur.faire()
    this.joueur.coucher(false)
    this.joueur.groupe.visible = true
    this.joueur.groupe.rotation.set(0, this.marcheur.angle, 0)
    this.marcheur.arreter()
    baisserMusique(false)
  }

  /** Pose l'enfant quelque part en quittant un jeu. */
  placer(x: number, z: number) {
    this.marcheur.x = x
    this.marcheur.z = z
    this.marcheur.angle = this.joueur.groupe.rotation.y
  }
  feter(p: { x: number; z: number }, n: number, y = 1.2) {
    for (let i = 0; i < n; i++) this.signes.lancer('etoile', new Vector3(p.x + (Math.random() - 0.5) * 1.2, y + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.4), 0.34)
  }

  /** Vrai à la première image d'une activité. */
  private arrive = false
  /** Amène l'enfant à sa place : tout de suite au début (il ne traverse ni mur ni poney), puis en douceur. */
  glisser(x: number, y: number, z: number, angle: number, dt: number, vite = 9) {
    const g = this.joueur.groupe
    const k = this.arrive ? 1 : Math.min(1, dt * vite)
    this.arrive = false
    g.position.set(g.position.x + (x - g.position.x) * k, g.position.y + (y - g.position.y) * k, g.position.z + (z - g.position.z) * k)
    g.rotation.y = vers(g.rotation.y, angle, k)
  }

  // ---------- À chaque image ----------
  /** La vie propre à chaque monde. */
  protected abstract vivre(dt: number): void

  protected override echantillons(): Object3D[] {
    return this.signes.echantillons()
  }

  /** Ceux qui viendront jouer se préparent pendant que l'enfant marche vers l'activité. */
  private prevoir() {
    avancerReserve()
    if (!this.compagnon) this.accorder()
    if (this.partie || ++this.compteImages % 20) return
    const { x, z } = this.marcheur
    for (const c of this.coins) if (c.prevoir && (c === this.vaVers || (!c.cache?.() && Math.hypot(c.devant[0] - x, c.devant[1] - z) < 7))) c.prevoir()
  }
  private compteImages = 0

  protected override get enMarche() {
    return !this.marcheur.arrive || this.marcheur.elan > 0.05
  }
  protected override get enJeu() {
    return !!this.partie
  }

  image(dt: number, l: number, h: number) {
    this.temps += dt
    if (this.enPlace) this.prevoir()
    const neuf = this.dimensionner(l, h)
    const m = this.marcheur
    const g = this.joueur.groupe
    const libre = !this.partie || !!this.partie.marche
    if (libre) {
      if (this.doigt && (this.nouveau || m.arrive)) {
        m.aller(this.pointSous(this.doigt))
        this.nouveau = false
      }
      const [ax, az] = [m.x, m.z]
      m.avancer(dt, this.vitesse)
      this.pas += Math.hypot(m.x - ax, m.z - az) * 4.4
      this.elan = m.elan
      if (this.vaVers && m.arrive) {
        const c = this.vaVers
        if (Math.hypot(m.x - c.devant[0], m.z - c.devant[1]) < PORTEE) this.ouvrir(c)
        // Quelque chose l'a arrêté en route : il repart, sans qu'il faille toucher encore.
        else if (this.essais++ < 4) m.aller({ x: c.devant[0], z: c.devant[1] }, true)
        else this.vaVers = null
      }
    }
    if (this.rencontre && !this.rencontre.image(dt)) this.quitterRencontre()
    if (!this.partie || this.partie.marche) {
      g.position.set(m.x, this.hausse, m.z)
      g.rotation.y = m.angle
    }
    // Le doigt tenu guide toujours vers ce qu'il montre, même quand la caméra avance.
    if (this.partie?.suivi && this.tenu) this.partie.toucher?.({ sorte: 'bouge', ecran: this.tenu, sol: this.pointSous(this.tenu) })
    this.partie?.image(dt)
    if (this.partie && (this.balai += dt) > 6) this.balayer()
    if (!this.figes && !this.partie) for (const q of this.groupes) q.image(dt, this.pris)
    // Ils se poussent de là où est vraiment l'enfant, même pendant une activité.
    for (const p of this.passants) p.image(dt, this.temps, g.position)
    this.compagnon?.image(dt, this.temps)
    this.vivre(dt)
    this.joueur.animer(dt, this.temps, this.pas, this.elan)
    this.ombre.visible = g.visible
    const sol = this.solSous(g.position.x, g.position.z)
    this.ombre.position.set(g.position.x, sol + 0.035, g.position.z)
    ;(this.ombre.material as MeshBasicMaterial).opacity = 0.5 * Math.max(0.25, 1 - Math.max(0, g.position.y - sol) * 0.35)

    this.signes.animer(dt)
    this.eclaircir(dt)
    this.reperer()
    this.allumer(dt)
    this.horizon.animer(dt)
    ;(this.averse ?? this.airs).animer(dt, g.position.x, g.position.z, this.rendu.domElement.height * 0.5 * this.camera.projectionMatrix.elements[5])
    this.cadrer(neuf && this.temps < 0.1 ? 1 : Math.min(1, dt * (this.partie && !this.partie.marche ? 3.5 : 5)))
    this.annoncer()
    this.eclairage.image(dt, g.position.x, g.position.z, [g, ...this.vivants()])
    const r = this.reflet()
    this.eclairage.cirer(r?.zone)
    this.airs.points.visible = !r?.zone && !reglage.sobre // rien ne tombe des arbres dans une pièce
    if (this.averse) this.averse.objet.visible = !this.enfermee
    if (this.enPlace) this.eclairage.refleter(this.camera, r?.y ?? 0, r?.force ?? 0, r?.flou ?? 0)
    this.finition?.net.set(g.position.x, g.position.y + 0.8, g.position.z, 1.2)
    this.afficher()
  }

  /** L'enfant est entré dans une boutique : on ne voit plus le ciel. */
  protected get enfermee() {
    return false
  }

  /** La hauteur du sol, là où il monte (la piste de ski) : l'ombre de l'enfant s'y pose. */
  protected solSous(_x: number, _z: number): number {
    return 0
  }

  /** La hauteur du sol sous l'animal de l'enfant. */
  protected solAnimal(x: number, z: number): number {
    return this.solSous(x, z)
  }

  /** L'eau ou le sol lisse que l'on voit d'ici, à la hauteur `y` : le décor s'y reflète. `zone` : le sol ciré d'une pièce. */
  protected reflet(): { y: number; force: number; flou: number; zone?: Rect } | null {
    return null
  }

  /** Ceux qui bougent et font une ombre, en plus de l'enfant. */
  protected vivants(): Object3D[] {
    const l = this.passants.map((p) => p.corps.groupe)
    return this.compagnon ? [...l, this.compagnon.corps.groupe] : l
  }

  /** Prévient l'écran quand il doit changer. */
  private annoncer() {
    const p = this.partie
    const e: Ecran = { partie: !!p, boutons: p?.boutons ?? [], actif: this.actif, compteur: !!p?.compte, echanges: this.rencontre?.echanges ?? null, avec: !!this.rencontre, quete: this.quete }
    const cle = JSON.stringify([e.partie, e.boutons, e.actif, e.compteur, e.echanges?.map((x) => x.id), this.rencontre?.p.id, e.quete])
    if (cle === this.dernier) return
    this.dernier = cle
    this.prevenir(e)
  }
  /** La quête à montrer en haut de l'écran. */
  quete: VueQuete | null = null
  /** L'enfant touche la carte de la quête : lui montrer le chemin. */
  guider(): void {}
  /** La flèche de retour : vrai si le monde s'en est occupé (sortir d'une boutique), faux pour rentrer à la maison. */
  reculer(): boolean {
    return false
  }
  /** Sort d'une pièce à pied. Pas de chemin, ou deuxième appui sur la flèche avant d'être dehors : il y est tout de suite. */
  protected sortirVers(but: Point) {
    this.quitterRencontre()
    this.doigt = this.vaVers = null
    const m = this.marcheur
    if (this.temps - this.sortie < 6 || !this.terrain.chemin(m, but).length) {
      m.arreter()
      this.placer(but.x, but.z)
      this.sortie = -Infinity
      return
    }
    this.sortie = this.temps
    m.aller(but, true)
  }
  private sortie = -Infinity
  /** Le bouton choisi, à montrer enfoncé. */
  actif: string | null = null

  private effaces = new Set<Passant>()
  /** Est-ce que ce point est devant la caméra, sur le chemin du regard ? */
  private gene(x: number, z: number, large: number, jusque: number): boolean {
    const { x: cx, z: cz } = this.camera.position
    const [dx, dz] = [this.vise.x - cx, this.vise.z - cz]
    const l = Math.hypot(dx, dz)
    const k = ((x - cx) * dx + (z - cz) * dz) / (l * l)
    if (k < -0.15 || k > jusque) return false
    // Le champ s'élargit en s'éloignant de la caméra.
    return Math.abs((x - cx) * dz - (z - cz) * dx) / l < large + Math.max(0, k) * this.vueLarge() * 0.42
  }

  private eclaircir(dt: number) {
    const { x, z } = this.joueur.groupe.position
    // Pendant un jeu, rien ne doit se mettre entre la caméra et l'enfant.
    const scene = !!this.partie?.cadre
    for (const p of this.compagnon ? [...this.passants, this.compagnon] : this.passants) {
      const cache = scene && this.gene(p.x, p.z, 0.75, 0.8)
      if (cache || this.effaces.has(p)) p.corps.groupe.visible = !cache
      if (cache) this.effaces.add(p)
      else this.effaces.delete(p)
    }
    this.finition?.voile.set(0, -99, 0, 0)
    for (const { objet, matiere, derriere: [x0, z0, x1, z1], voile, reste } of this.hauts) {
      objet.visible = !(scene && ((this.partie?.degage && !reste) || this.gene(objet.position.x, objet.position.z, 1.9, 0.9)))
      const but = x > x0 && x < x1 && z > z0 && z < z1 ? voile : 1
      if (matiere.alphaTest && matiere.opacity < 1) this.finition?.voile.set(objet.position.x, 3.2, objet.position.z, 2.6)
      if (matiere.opacity === but) continue
      matiere.opacity += (but - matiere.opacity) * Math.min(1, dt * 7)
      if (Math.abs(but - matiere.opacity) < 0.01) matiere.opacity = but
      const transparent = matiere.opacity < 1
      if (matiere.transparent !== transparent) {
        matiere.transparent = transparent
        if (!matiere.alphaTest) matiere.depthWrite = !transparent // sinon les coins sombres se dessinent sur ce qu'on ne voit presque plus
        if (matiere.alphaTest) matiere.alphaToCoverage = !transparent
        matiere.needsUpdate = true
      }
    }
  }

  private reperer() {
    const { x, z } = this.marcheur
    const loin = (c: Coin) => Math.hypot(c.devant[0] - x, c.devant[1] - z) - (c === this.proche ? 0.2 : 0)
    this.proche = this.partie || this.rencontre ? null : (this.coins.filter((c) => !c.cache?.() && loin(c) < PORTEE).sort((a, b) => loin(a) - loin(b))[0] ?? null)
    this.ronds.forEach((r, i) => {
      const onde = 0.5 + 0.5 * Math.sin(this.temps * 2.6 + i)
      r.visible = !this.partie && !this.coins[i].cache?.()
      r.material.opacity = 0.4 + onde * 0.35
      r.scale.setScalar(1 + onde * 0.12)
    })
  }

  /** Le soir, les lampadaires les plus proches éclairent vraiment. */
  private allumer(dt: number) {
    if (!this.forceLampes || !this.lampes.length) return
    const { x, z } = this.joueur.groupe.position
    const tri = [...this.lampes].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, this.feux.length)
    for (const f of this.feux) {
      const garde = tri.some((t) => t.x === f.position.x && t.z === f.position.z)
      if (!garde && f.intensity < 0.05) {
        const t = tri.find((q) => !this.feux.some((o) => o.position.x === q.x && o.position.z === q.z))
        if (t) f.position.set(t.x, 2.9, t.z)
      }
      f.intensity += ((garde ? this.forceLampes : 0) - f.intensity) * Math.min(1, dt * 5)
    }
  }

  // ---------- La caméra ----------
  /** Ce que l'on voit en marchant. La plage regarde plus loin, vers la mer. */
  protected cadreMarche(): Cadre {
    const { x, z } = this.joueur ? this.joueur.groupe.position : { x: this.marcheur.x, z: this.marcheur.z }
    const aspect = this.camera.aspect
    const haut = Math.max(9, Math.min(7.6 / aspect, 14))
    const [l, p] = this.plan.taille
    const demi = (haut * aspect) / 2
    const cx = Math.max(Math.min(l / 2, demi - 1.2), Math.min(Math.max(l / 2, l + 1.2 - demi), x))
    // Près du fond, on lève un peu les yeux pour voir la façade.
    const fond = Math.max(0, Math.min(1, (6.5 - z) / 5.5))
    return { x: cx, y: 0.5 + fond * 0.75, z: Math.max(1.4, Math.min(p - 3.6, z - 0.5)), haut, pente: PENTE - fond * 0.1 }
  }
  private cadrer(part: number) {
    const c = this.partie?.cadre?.() ?? this.cadreMarche()
    const v = this.vise
    if (this.couper) part = 1
    this.couper = false
    const haut = Math.max(c.haut, (c.large ?? 0) / this.camera.aspect)
    const but = { x: c.x, y: c.y, z: c.z, haut, pente: c.pente ?? PENTE, tour: c.tour ?? 0 }
    for (const cle of ['x', 'y', 'z', 'haut', 'pente', 'tour'] as const) v[cle] += (but[cle] - v[cle]) * part
    const d = v.haut / (2 * Math.tan((this.camera.fov * Math.PI) / 360))
    const plat = Math.cos(v.pente) * d
    this.camera.position.set(v.x + Math.sin(v.tour) * plat, v.y + Math.sin(v.pente) * d, v.z + Math.cos(v.tour) * plat)
    this.camera.lookAt(v.x, v.y, v.z)
    this.viserA(d)
    this.camera.updateMatrixWorld()
  }
  /** La caméra saute d'un coup à sa nouvelle place, sans traverser le décor (en haut de la piste de ski). */
  protected couper = false
  private vueLarge() {
    return this.vise.haut * this.camera.aspect
  }
  surEcran(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.largeur, y: ((1 - p.y) / 2) * this.hauteur }
  }

  /** Où dessiner la bulle de chaque coin. */
  reperes(): { coin: Coin; x: number; y: number; proche: boolean }[] {
    return this.coins.filter((c) => !c.cache?.()).map((coin) => ({ coin, ...this.surEcran(...coin.objet), proche: coin === this.proche }))
  }
  /** Celui à qui l'on peut parler, ou celui avec qui l'on est. */
  voisin(): Voisin | null {
    if (this.partie) return null
    const r = this.rencontre
    const { x, z } = this.marcheur
    const d = (p: Passant) => Math.hypot(p.x - x, p.z - z)
    const p = r?.p ?? (this.proche ? null : (this.passants.filter((q) => !q.muet && q.corps.groupe.visible && d(q) < 1.6).sort((a, b) => d(a) - d(b))[0] ?? null))
    if (!p) return null
    const e = this.surEcran(p.x, p.y + p.corps.hauteur + 0.1, p.z)
    const tete = e.y
    if (r) e.y = Math.min(e.y, this.surEcran(x, this.joueur.hauteur + 0.1, z).y)
    return { ...e, tete, bas: this.surEcran(p.x, p.y, p.z + 0.3).y, p, avec: !!r, ensemble: !!r?.ensemble }
  }
  indice(): { de: { x: number; y: number }; vers: { x: number; y: number } | null } | null {
    const i: Indice | null = this.partie?.indice?.() ?? null
    return i && { de: this.surEcran(...i.de), vers: i.vers ? this.surEcran(...i.vers) : null }
  }

  protected override simplifier(oui: boolean) {
    this.eclairage.sansMiroir(oui || reglage.sobre)
  }
  protected override prechauffer() {
    this.eclairage.preparerMiroir(this.camera)
  }
  protected override alleger() {
    this.eclairage.sansOmbresMobiles()
    this.averse?.alleger()
  }

  liberer() {
    this.oublierAnimal()
    oublierAttendus()
    this.quitterRencontre()
    this.arreterPartie()
    baisserMusique(false)
    this.signes.liberer()
    this.horizon.liberer()
    this.scene.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      const matiere = m.material as (Material & { map?: Texture | null }) | undefined
      matiere?.map?.dispose()
      matiere?.dispose()
    })
    this.jour.dispose()
    this.eclairage.liberer()
    super.liberer()
  }
}
