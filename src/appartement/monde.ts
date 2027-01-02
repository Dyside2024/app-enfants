import {
  AdditiveBlending,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  PointLight,
  Raycaster,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Material,
  type Object3D,
  type Texture,
} from 'three'
import { animauxDe } from '../animaux/etat'
import { meteoDe } from '../app/meteo'
import type { Moment } from '../app/moment'
import { jouerMiaou, jouerPlouf } from '../ui/bruitages'
import { imageHalo, Monde3D, reglage } from '../modules/jeux/scene3d/base'
import { ombreContact } from '../modules/jeux/scene3d/textures'
import { Eclairage, type Reglage } from '../rendu/eclairage'
import { eclairerSelon } from '../rendu/temps'
import { S_EFFACE } from '../rendu/preparation'
import { STYLE, type Style } from '../rendu/finition'
import { souderMatieres } from '../rendu/matieres'
import { Volume } from '../rendu/volume'
import { formePortee } from '../mondes/rue/objets'
import { enMains } from '../mondes/rue/porte'
import { ficheCadeau, neufs, servi } from '../personnage/neufs'
import { aCadeau } from '../personnage/verrous'
import type { Profil } from '../stockage/db'
import { Dehors, ombreMaison } from './decor/dehors'
import { Souffle } from './decor/souffle'
import { animerMurs, fabriquerMurs, formeSocle, type MurVivant } from './decor/murs'
import { mobilier, objetDe, type Objet } from './decor/pieces'
import { formeSol, imageSolAppartement } from './decor/sol'
import { oublierAttendus } from './famille/adultes'
import { avancerReserve } from './famille/reserve'
import { estLibre, Marcheur, type Point } from './deplacement'
import { Coins } from './coins'
import { Famille, type Rencontre } from './famille/famille'
import { Chat } from './famille/chat'
import type { Habitant } from './famille/habitant'
import type { Pantin } from './famille/pantin'
import { Balles } from './jouets/balles'
import { Jouets, type Chose, type Tenu } from './jouets/jouets'
import { Maison } from './maison'
import type { Vue } from './minijeux/partie'
import { Neufs, type Neuf } from './neufs'
import { Decos, type DecoId } from './quetes/deco'
import type { Quete } from './quetes/catalogue'
import { BULLE, Quetes, type VueQuete } from './quetes/quetes'
import { fabriquerEnfant } from './personnages/enfant'
import { Cadenas, type Verrouille } from './verrouilles'
import { ACCES, coinsDe, pieceEn, PIECES, TABLE, type Acces, type Coin, type CoinId, type Meuble, type PieceId } from './plan'

/*
 * L'appartement en 3D : il assemble le décor, l'enfant, la caméra et la lumière de l'heure.
 * Le plan est dans plan.ts, les règles de marche dans deplacement.ts.
 */

/** Chaque pièce, un rectangle à la fois : pour allumer ses lampes à elle. */
const ZONES = PIECES.flatMap((p) => p.zones.map((zone) => ({ id: p.id, zone })))
const VITESSE = 3.2
/** L'inclinaison de la caméra (en radians) : assez haute pour voir les pièces, assez basse pour voir les visages. */
const PENTE = 0.8
/** À partir de quand un objet propose sa bulle. */
const PORTEE = 1.15

interface Lumiere extends Reglage {
  fond: string
  lampes: number
}
/** Les couleurs de l'image finale et la lumière qu'on voit dans l'air, à chaque moment. */
const STYLES: Record<Moment, Partial<Style>> = {
  jour: { rayons: 0.07, couleurRayons: [1, 0.9, 0.7], halo: 0.3 },
  soir: { rayons: 0.08, couleurRayons: [1, 0.62, 0.34], halo: 0.3, ombres: [0.004, -0.004, 0.02], clairs: [0.016, 0.004, -0.014], saturation: 1.1 },
  nuit: { rayons: 0.06, couleurRayons: [0.55, 0.66, 1], halo: 0.5, ombres: [-0.004, 0, 0.022], clairs: [0.014, 0.006, -0.01], contraste: 0.14 },
}
const LUMIERES: Record<Moment, Lumiere> = {
  jour: {
    fond: '#cfe9f5', soleil: '#fff0d6', puissance: 3.3, position: [-7, 15, 6], ciel: '#e6f0ff', sol: '#cbb79c', force: 1.6,
    ambiance: 0.6, haut: '#a9d2f2', horizon: '#ffffff', eclat: 9, fenetres: 2.6, rebond: 1.1, lampe: '#ffc67d', exposition: 1.0, lampes: 0,
  },
  soir: {
    fond: '#c98f96', soleil: '#ffa25e', puissance: 2.4, position: [-13, 9, 5], ciel: '#c9b4e6', sol: '#a9785e', force: 0.95,
    ambiance: 0.5, haut: '#7d6fb8', horizon: '#ffb98c', eclat: 9, fenetres: 1.6, rebond: 2.4, lampe: '#ffb765', exposition: 1.12, lampes: 4,
  },
  nuit: {
    fond: '#232a5c', soleil: '#93a6f5', puissance: 0.7, position: [-6, 15, 7], ciel: '#8c98e6', sol: '#4a4470', force: 0.8,
    ambiance: 0.35, haut: '#26306e', horizon: '#6a70b0', eclat: 3, fenetres: 0.35, rebond: 4.6, lampe: '#ffbe78', exposition: 1.12, visage: 0.3, lampes: 5,
  },
}

/** Un écran posé sur l'appartement : le miroir ou le xylophone. */
export type Panneau = 'miroir' | 'xylo'
/** Ce que l'appartement dit à l'écran. */
export interface Ecran {
  rencontre: (r: Rencontre | null) => void
  coin: (id: CoinId | null) => void
  tenu: (t: Tenu | null) => void
  panneau: (p: Panneau) => void
  mini: (v: Vue | null) => void
  /** Papa et l'enfant vont jouer de la guitare. */
  concert: () => void
  quete: (v: VueQuete | null) => void
  /** Une quête est réussie. */
  gagne: (q: Quete, cadeau: boolean) => void
}

export interface Place extends Point {
  angle: number
}

/** Où dessiner la bulle d'un objet, en points de l'écran. */
export interface Repere {
  acces: Acces | Coin
  x: number
  y: number
  proche: boolean
  /** Hors de l'écran, ou dans une autre pièce pour un coin : pas de bulle. */
  visible: boolean
}

interface Haut {
  meuble: Meuble
  matiere: MeshStandardMaterial
}
interface Vedette {
  acces: Acces
  matiere: MeshStandardMaterial
  ecran: MeshBasicMaterial
  halo: Sprite
  rond: Mesh<RingGeometry, MeshBasicMaterial>
  eclat: number
}

export class Appartement3D extends Monde3D {
  readonly marcheur: Marcheur
  readonly famille: Famille
  readonly coins: Coins
  readonly jouets: Jouets
  readonly maison: Maison
  readonly quetes: Quetes
  private decos: Decos
  private cadenas: Cadenas
  private profil: Profil
  private balles: Balles
  /** Les coins de cet enfant. */
  private listeCoins: Coin[]
  /** Ce que l'enfant va toucher, dès qu'il y sera. */
  private neufs: Neufs
  private listeNeufs: string[]
  /** Un cadeau vers lequel l'enfant doit aller en arrivant. */
  aMontrer: string | null = null
  private presDuNeuf = 0
  private envie: { id: string; t: number; acces?: Acces | Coin; ouvrir?: () => void } | null = null
  private clin = 2
  private plongeAlma = 0
  private enfant: Pantin
  private ombre: Mesh
  private murs: MurVivant[]
  private hauts: Haut[] = []
  private vedettes: Vedette[] = []
  private piece: PieceId | null
  private temps = 0
  private pres = 0
  private plongee = 0
  private pas = 0
  private doigt: Vector2 | null = null
  private nouveau = false
  private vise = new Vector3()
  private rayon = new Raycaster()
  private plancher = new Plane(new Vector3(0, 1, 0), 0)
  private proche: Acces | Coin | null = null
  private distance = 20

  // Matières communes à tout le décor.
  private bois: MeshStandardMaterial
  private lampe = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 })
  private eclairage: Eclairage
  private forces = { value: ZONES.map(() => 0) }
  private dehors = new Dehors()
  private souffle?: Souffle
  private jour = new DirectionalLight('#ffffff', 1)
  private ciel = new HemisphereLight('#ffffff', '#ffffff', 1)
  private lampes: { lumiere: PointLight; piece: PieceId | null }[] = []
  private forceLampes = 0

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: Place, ecran: Ecran) {
    super(27, 0.4, true, null)
    this.marcheur = new Marcheur(depart, depart.angle)
    this.profil = profil
    this.listeCoins = this.coinsOuverts()
    this.piece = pieceEn(depart.x, depart.z)

    const volume = new Volume(new Vector3(-0.6, 0, -0.6), new Vector3(14.6, 3.2, 22.9), 0.2)
    const e = (this.eclairage = new Eclairage(this.rendu, this.scene, this.jour, this.ciel, volume, 6, 6))
    if (reglage.simple) this.simplifier(true)
    if (reglage.sobre) this.alleger()
    this.bois = e.matiere('objet', { vertexColors: true, roughness: 0.6 })
    const sol = new Mesh(formeSol(), e.matiere('sol', { map: imageSolAppartement(), roughness: 0.42 }))
    sol.receiveShadow = true
    this.scene.add(sol, new Mesh(formeSocle(), this.bois), ombreMaison(), this.jour, this.jour.target, this.ciel)

    // Les lampes éclairent la couleur propre de chaque pièce allumée.
    this.lampe.onBeforeCompile = (s) => {
      // Et chaque pièce s'allume à part : on regarde dans laquelle se trouve la lampe.
      Object.assign(s.uniforms, { uZones: { value: ZONES.map((z) => new Vector4(...z.zone)) }, uForces: this.forces })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOu = (modelMatrix * vec4(position, 1.0)).xz;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vOu;\nuniform vec4 uZones[${ZONES.length}];\nuniform float uForces[${ZONES.length}];`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float force = 0.0;
          for (int i = 0; i < ${ZONES.length}; i++) if (vOu.x >= uZones[i].x && vOu.y >= uZones[i].y && vOu.x < uZones[i].z && vOu.y < uZones[i].w) force = uForces[i];
          totalEmissiveRadiance *= vColor.rgb * force;`)
    }
    this.murs = fabriquerMurs({ mur: e.matiere('mur', { vertexColors: true, roughness: 0.9 }), objet: this.bois, lumiere: this.lampe, vue: this.dehors.matiere })
    this.scene.add(...this.murs.map((m) => m.groupe))
    for (const m of this.murs) volume.occuper(m.boites)
    for (const p of PIECES) for (const z of p.zones) volume.teindreSol(p.sol === 'noir' ? '#2a2a32' : '#c49763', z)

    const poser = (o: Objet, matiere: Material) => {
      const corps = new Mesh(o.corps, matiere)
      corps.castShadow = corps.receiveShadow = true
      this.scene.add(corps)
      if (o.lumieres) this.scene.add(new Mesh(o.lumieres, this.lampe))
    }
    const { pieces, hauts } = mobilier()
    for (const o of [...pieces, ...hauts]) volume.occuper(o.boites)
    for (const o of pieces) poser(o, this.bois)
    for (const o of hauts) {
      const matiere = e.matiere('objet', { vertexColors: true, roughness: 0.6 })
      matiere.userData[S_EFFACE] = true
      poser(o, matiere)
      this.hauts.push({ meuble: o.meuble!, matiere })
    }
    this.poserVedettes()
    for (const v of vedettes!) volume.occuper(v.boites)
    e.lampes = PIECES.map(({ lampe: [x, y, z] }) => ({ x, y, z, force: 1 }))

    this.enfant = fabriquerEnfant(profil)
    this.ombre = ombreContact(1, 0.9, 0.5)
    this.scene.add(this.enfant.groupe, this.ombre)
    this.famille = new Famille(this.scene, profil, autres, this.marcheur, this.enfant, ecran.rencontre)
    this.famille.surVue = ecran.mini
    this.famille.surConcert = ecran.concert
    this.famille.attendu = (h) => !!this.quetes?.demandeur(h)
    this.balles = new Balles(this.scene)
    this.coins = new Coins(this.scene, this.marcheur, this.enfant, this.famille.signes, this.balles, profil.niveau === 'cp', (id) => {
      this.famille.prise = id === 'balles' ? 'piscine' : id === 'table' ? 'table1' : id === 'sauter' ? 'litDesParents' : id === 'fenetre' ? 'fenetre' : id === 'lit' ? (profil.niveau === 'cp' ? 'litHaut' : 'litBas') : null
      this.plongeAlma = 7
      ecran.coin(id)
    })
    // Ce qui n'est pas encore gagné est là, mais tout gris.
    const gris = new MeshStandardMaterial({ color: '#a39db5', roughness: 0.9, transparent: true, opacity: 0.85 })
    this.jouets = new Jouets(this.scene, this.marcheur, this.enfant, this.famille, ecran.tenu, () => ecran.panneau('xylo'), (id) => this.a('jouet:' + id), gris)
    // Ce qu'il rapporte de la rue attend près de la porte, pour repartir avec.
    const rapporte = enMains.get(profil.id)
    if (rapporte) {
      const o = new Mesh(souderMatieres(formePortee(rapporte)()), new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }))
      o.position.set(4.5, 0.02, 10.95)
      o.scale.setScalar(1.25)
      o.castShadow = o.receiveShadow = true
      this.scene.add(o)
    }
    this.maison = new Maison(this.scene, this.famille, () => this.reglerLampes(), () => ecran.panneau('miroir'))

    this.famille.permis = (jeu) => this.a('geste:' + jeu)
    this.decos = new Decos(this.scene, (id) => this.a(id), gris)
    this.cadenas = new Cadenas(this.scene, this.famille.signes.dansBulle, () => this.verrouilles())
    this.neufs = new Neufs(this.scene, this.famille.signes.dansBulle)
    this.listeNeufs = neufs(profil)
    for (const id of ['grelot', 'etoile']) if (this.a('collier:' + id)) this.mettreCollier(id)
    this.quetes = new Quetes(this.scene, profil.id, {
      a: (id) => this.a(id),
      chose: (id) => [...this.jouets.choses, ...this.maison.choses].find((c) => c.id === id),
      coin: (id) => this.listeCoins.find((c) => c.id === id && this.coinLibre(c)),
      allerAuCoin: (c) => this.faireCoin(c),
      faire: (c) => this.allerFaire(c),
    }, this.marcheur, this.enfant, this.famille, ecran.quete, ecran.gagne)

    // Le soleil : l'ombre des meubles ne se recalcule que quand un mur bouge.
    this.jour.castShadow = true
    this.jour.shadow.mapSize.set(2048, 2048)
    Object.assign(this.jour.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 })
    this.jour.shadow.normalBias = 0.05
    this.jour.shadow.radius = 3
    this.jour.target.position.set(7, 0, 11)
    this.rendu.shadowMap.autoUpdate = false
    // Une seule vraie lampe, dans la pièce de l'enfant : les autres pièces sont éclairées par la lumière calculée d'avance.
    for (let i = 0; i < 1; i++) {
      const lumiere = new PointLight('#ffb765', 0, 7.5, 1.3)
      this.scene.add(lumiere)
      this.lampes.push({ lumiere, piece: null })
    }

    this.souffle = new Souffle(this.scene, e)
    if (reglage.sobre) this.souffle.alleger()
    this.eclairage.adopter(this.scene)
    Eclairage.cacherDuReflet(sol, this.ombre, ...this.vedettes.flatMap((v) => [v.halo, v.rond]))
    if (this.finition) {
      this.finition.soleil = this.jour
      this.finition.couche.set(2.5, 3.4)
    }
    this.changerMoment(moment)
    animerMurs(this.murs, this.piece, depart.z, 10)
    this.rendu.shadowMap.needsUpdate = true
    this.vise.set(depart.x, 0, depart.z)
  }

  private verrouilles(): Verrouille[] {
    const fermes = coinsDe(this.profil.niveau).filter((c) => !this.a('geste:' + c.id))
    return [...this.jouets.verrouilles, ...this.decos.verrouilles, ...fermes.map((c) => ({ cadeau: 'geste:' + c.id, x: c.objet[0], y: c.objet[1], z: c.objet[2] }))]
  }

  /** Débloqué ? Ce qui n'est pas dans la liste des cadeaux l'est toujours. */
  private a(id: string) {
    return aCadeau(this.profil, id)
  }

  private coinsOuverts() {
    return coinsDe(this.profil.niveau).filter((c) => this.a('geste:' + c.id))
  }

  private mettreCollier(id: string) {
    const alma = this.famille.habitants.find((h) => h.genre === 'chat')?.corps
    if (alma instanceof Chat) alma.porter(id)
  }

  /** Un cadeau vient d'être ouvert : il apparaît, et des étoiles y mènent. */
  recevoir(profil: Profil, cadeau: string) {
    this.profil = profil
    this.listeNeufs = neufs(profil)
    this.listeCoins = this.coinsOuverts()
    const [sorte, id] = cadeau.split(':')
    const chez = (qui: string) => this.famille.habitants.find((h) => h.id === qui)
    if (sorte === 'jouet') {
      const p = this.jouets.donner(id)
      if (id === 'train') this.quetes.guider(p)
    } else if (sorte === 'deco') {
      this.decos.donner(id as DecoId)
      this.quetes.guider(Decos.OU[id as DecoId])
    } else if (sorte === 'collier') {
      this.mettreCollier(id)
      this.quetes.guider(chez('alma'))
    } else if (sorte === 'geste') {
      const c = this.listeCoins.find((q) => q.id === id)
      this.quetes.guider(c ? { x: c.devant[0], z: c.devant[1] } : chez(id === 'musique' ? 'papa' : id === 'sport' ? 'maman' : 'alma'))
    }
  }

  private habitant = (cadeau: string) => {
    const qui = ficheCadeau(cadeau)?.ou
    return this.famille.habitants.find((h) => h.id === qui)
  }

  /** L'enfant va tout droit à son cadeau et s'en sert : il sait alors où le retrouver. */
  montrerCadeau(cadeau: string) {
    const [sorte, id] = cadeau.split(':')
    const h = this.habitant(cadeau)
    const coin = this.listeCoins.find((c) => 'geste:' + c.id === cadeau)
    const chose = this.choses().find((c) => c.id === id)
    if (h) {
      this.quetes.guider({ x: h.x, z: h.z })
      // On ne réveille personne : les étoiles et la bulle montrent qui c'est.
      if (!h.activite?.dort || h.genre === 'chat') this.famille.aborder(h)
    } else if (coin && this.coinLibre(coin)) this.faireCoin(coin)
    else if (coin) this.quetes.guider({ x: coin.devant[0], z: coin.devant[1] })
    else if (chose) this.allerFaire(chose)
    else if (sorte === 'deco') {
      this.envie = null
      this.famille.quitter()
      this.coins.quitter()
      this.quetes.guider(Decos.OU[id as DecoId])
      this.marcheur.aller(Decos.OU[id as DecoId], true)
    }
  }

  /** L'enfant s'est servi de son cadeau : sa bulle dorée s'en va. */
  servi(cadeau: string) {
    if (!this.listeNeufs.includes(cadeau)) return
    servi(this.profil, cadeau)
    this.listeNeufs = neufs(this.profil)
  }

  /** Les cadeaux neufs de cette pièce, et où flotte leur bulle. */
  private lesNeufs(): Neuf[] {
    if (this.famille.occupe || this.coins.coin) return []
    return this.listeNeufs.flatMap((cadeau) => {
      const f = ficheCadeau(cadeau)
      if (!f) return []
      const [sorte, id] = cadeau.split(':')
      const h = this.habitant(cadeau)
      let p: { x: number; y: number; z: number } | undefined
      if (h) p = this.quetes.demandeur(h) ? undefined : { x: h.x, y: h.y + (h.genre === 'chat' ? 1 : h.corps.hauteur + 0.5), z: h.z }
      else if (sorte === 'deco') p = { ...Decos.place(id as DecoId), y: id === 'lampeLune' ? 1.75 : 2.25 }
      else if (sorte === 'jouet') {
        const c = this.choses().find((q) => q.id === id)
        p = c && { x: c.x, y: c.y + 0.75, z: c.z }
      }
      return p && pieceEn(p.x, p.z) === this.piece ? [{ cadeau, image: f.image, ...p }] : []
    })
  }

  /** La bulle dorée sous ce point de l'écran. */
  toucheNeuf(x: number, y: number): string | null {
    const u = this.largeur / this.vueLarge()
    const loin = (n: Neuf) => {
      const p = this.surEcran(n.x, n.y, n.z)
      return Math.hypot(x - p.x, y - p.y)
    }
    return this.lesNeufs().filter((n) => loin(n) < Math.max(36, u * 0.45)).sort((a, b) => loin(a) - loin(b))[0]?.cadeau ?? null
  }

  private suivreNeufs(dt: number) {
    if (this.aMontrer && this.enPlace && this.temps > 1) {
      const c = this.aMontrer
      this.aMontrer = null
      this.montrerCadeau(c)
    }
    const liste = this.lesNeufs()
    this.neufs.image(dt, liste)
    // Un poster ou un collier se regarde : en être tout près suffit.
    const { x, z } = this.marcheur
    const vu = liste.find((n) => /^collier|^deco:poster/.test(n.cadeau) && Math.hypot(n.x - x, n.z - z) < 1.6)
    this.presDuNeuf = vu && this.marcheur.arrive ? this.presDuNeuf + dt : 0
    if (vu && this.presDuNeuf > 2.5) this.servi(vu.cadeau)
  }

  /** Une pluie de balles tout autour de l'enfant. */
  pluie() {
    const { x, z } = this.marcheur
    const ici = PIECES.flatMap((p) => p.zones).find(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
    if (ici) this.balles.pleuvoir(ici)
    jouerPlouf()
  }

  /** Les objets à ouvrir : chacun a sa matière (il brille), son halo et un rond au sol. */
  private poserVedettes() {
    vedettes ??= ACCES.map((a) => objetDe([a.meuble], a.meuble))
    const halo = imageHalo()
    ACCES.forEach((acces, i) => {
      const matiere = this.eclairage.matiere('objet', { vertexColors: true, roughness: 0.6 })
      matiere.emissive.set(acces.couleur)
      const ecran = new MeshBasicMaterial({ vertexColors: true })
      const corps = new Mesh(vedettes![i].corps, matiere)
      corps.castShadow = corps.receiveShadow = true
      this.scene.add(corps)
      if (vedettes![i].lumieres) this.scene.add(new Mesh(vedettes![i].lumieres!, ecran))
      const lueur = new Sprite(new SpriteMaterial({ map: halo, color: acces.couleur, blending: AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }))
      lueur.position.set(...acces.objet)
      const rond = new Mesh(new RingGeometry(0.34, 0.46, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: acces.couleur, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
      rond.position.set(acces.devant[0], 0.045, acces.devant[1])
      this.scene.add(lueur, rond)
      const cache = acces.meuble.cache
      if (cache) {
        matiere.userData[S_EFFACE] = true
        this.hauts.push({ meuble: acces.meuble, matiere })
      }
      this.vedettes.push({ acces, matiere, ecran, halo: lueur, rond, eclat: 0 })
    })
  }

  /** Jour, soir ou nuit. */
  changerMoment(moment: Moment) {
    // Le ciel couvert se sent dedans aussi, mais les pièces restent claires.
    const meteo = meteoDe('paris')
    const clair = LUMIERES[moment]
    const dehors = eclairerSelon(clair, meteo, moment)
    const l = { ...clair, soleil: dehors.soleil, puissance: (clair.puissance + dehors.puissance) / 2, haut: dehors.haut, horizon: dehors.horizon }
    this.scene.background = new Color(l.fond)
    this.jour.position.set(...l.position).add(this.jour.target.position)
    this.lampe.emissiveIntensity = moment === 'jour' ? 0.9 : moment === 'soir' ? 0.8 : 1.05
    this.maison.changerMoment(moment)
    this.compterLampes()
    this.eclairage.regler(l)
    if (this.finition) this.finition.style = { ...STYLE, ...STYLES[moment] }
    this.forceLampes = l.lampes
    for (const x of this.lampes) {
      x.lumiere.visible = l.lampes > 0
      x.piece = null
    }
    this.dehors.changerMoment(moment, meteo)
    this.souffle?.changerMoment(moment, meteo === 'pluie' ? 0.2 : meteo === 'neige' ? 0.7 : 1)
    this.rendu.shadowMap.needsUpdate = true
  }

  /** Les lampes de chaque pièce, allumées ou éteintes. */
  private compterLampes() {
    this.forces.value = ZONES.map((z) => (this.maison.allumee(z.id) ? 1 : 0))
    PIECES.forEach((p, i) => (this.eclairage.lampes[i].force = this.maison.allumee(p.id) ? 1 : 0))
  }

  private reglerLampes() {
    this.compterLampes()
    this.eclairage.rallumer()
  }

  /** Le doigt posé sur l'écran (de 0 à 1 en largeur et en hauteur), ou `null` quand il se lève. `pose` : il vient de se poser, il ne fait pas que glisser. */
  toucher(doigt: { x: number; y: number } | null, pose = false) {
    if (!doigt) {
      // Un bouton touché entre-temps le fait marcher ailleurs : on ne l'arrête pas.
      if (this.doigt) this.marcheur.arreter()
      this.doigt = null
      return
    }
    const vers = new Vector2(doigt.x * 2 - 1, 1 - doigt.y * 2)
    const partie = this.famille.partie
    // Il est en train de rendre un objet : on le laisse finir. Mais tant qu'il s'approche, il peut changer d'avis.
    if (this.quetes.donne && !(pose && this.quetes.laisser())) return
    this.envie = null
    // Pendant un petit jeu, le doigt déplace la lumière, ou fait marcher pour chercher ; il n'arrête jamais le jeu.
    if (partie?.viser) {
      const p = this.pointSous(vers)
      if (p) partie.viser(p)
      return
    }
    if (partie?.surPlace) return
    // À table, toucher quelqu'un, c'est lui parler : l'enfant reste assis.
    if (this.aTable && this.touchePersonne(doigt.x * this.largeur, doigt.y * this.hauteur)?.lieu?.startsWith('table')) return
    if (!partie) this.famille.quitter()
    this.coins.quitter()
    this.doigt = vers
    this.nouveau = true
  }

  /** L'enfant mange avec la famille. */
  private get aTable() {
    return this.coins.installe && this.coins.coin?.id === 'table'
  }

  /** Pose l'enfant devant un objet, tourné vers lui : c'est là qu'il sera en revenant. */
  placerDevant(a: Acces | Coin) {
    const m = this.marcheur
    ;[m.x, m.z] = a.devant
    m.angle = Math.atan2(a.objet[0] - m.x, a.objet[2] - m.z)
  }

  private pointSous(doigt: Vector2): Point | null {
    this.rayon.setFromCamera(doigt, this.camera)
    const p = this.rayon.ray.intersectPlane(this.plancher, new Vector3())
    return p && { x: p.x, z: p.z }
  }

  /** L'objet tout près est-il sous ce point de l'écran ? */
  toucheObjet(x: number, y: number): Acces | Coin | null {
    if (!this.proche) return null
    const r = this.reperes().find((q) => q.proche)!
    const u = this.largeur / this.vueLarge()
    const p = new Vector3(...this.proche.objet).project(this.camera)
    const [px, py] = [((p.x + 1) / 2) * this.largeur, ((1 - p.y) / 2) * this.hauteur]
    return Math.hypot(x - px, y - py) < u * 0.7 ? r.acces : null
  }

  /** Pendant que l'on mange : toucher la table, la chaise libre ou quelqu'un d'assis, c'est venir s'asseoir avec eux. */
  toucheTable(x: number, y: number, h: Habitant | null): Coin | null {
    if (this.piece !== 'sejour' || this.coins.installe || !this.famille.aTable) return null
    if (h && (!this.famille.attable(h) || this.quetes.demandeur(h))) return null
    const coin = this.listeCoins.find((c) => c.id === 'table')
    if (!coin) return null
    const u = this.largeur / this.vueLarge()
    const pres = ([a, b, c]: readonly [number, number, number], r: number) => {
      const p = this.surEcran(a, b, c)
      return Math.hypot(x - p.x, y - p.y) < r
    }
    return h || pres([TABLE.x, TABLE.dessus, TABLE.z], u * 0.75) || pres(coin.objet, Math.max(38, u * 0.5)) ? coin : null
  }

  /** La personne (ou Alma) sous ce point de l'écran. */
  touchePersonne(x: number, y: number): Habitant | null {
    const u = this.largeur / this.vueLarge()
    let [mieux, distance] = [null as Habitant | null, Infinity]
    for (const h of this.famille.habitants) {
      const p = this.surEcran(h.x, h.y + h.corps.hauteur * (h.dort ? 0.3 : 0.55), h.z)
      let d = Math.hypot(x - p.x, y - p.y)
      if ((h.genre === 'chat' && this.famille.envieVisible) || this.quetes.demandeur(h)) {
        // Sa bulle compte aussi : on a envie de la toucher.
        const b = this.surEcran(h.x, h.y + (h.genre === 'chat' ? 1 : h.corps.hauteur + 0.45), h.z)
        d = Math.min(d, Math.hypot(x - b.x, y - b.y))
      }
      if (d < Math.max(h.genre === 'animal' ? 30 : 38, u * (h.genre === 'animal' ? 0.42 : h.genre === 'chat' ? 0.55 : 0.75)) && d < distance) [mieux, distance] = [h, d]
    }
    return mieux
  }

  /** Le jouet ou l'objet de la maison sous ce point de l'écran. */
  toucheChose(x: number, y: number): Chose | null {
    if (this.famille.partie) return null
    const u = this.largeur / this.vueLarge()
    const portee = Math.max(36, u * 0.42)
    const loin = (c: Chose) => {
      const p = this.surEcran(c.x, c.y, c.z)
      return Math.hypot(x - p.x, y - p.y)
    }
    const pris = (liste: Chose[]) => liste.filter((c) => loin(c) < portee).sort((a, b) => loin(a) - loin(b))[0] ?? null
    // Ce que cherche la quête passe devant : un jouet posé à côté ne le cache pas. Sa bulle et son rond doré comptent aussi.
    const q = this.quetes
    const ici = (c: Chose) => pieceEn((c.devant ?? c).x, (c.devant ?? c).z) === this.piece
    const bulle = q.enCours?.chose && q.choses.find((c) => ici(c) && loin({ ...c, y: c.y + BULLE + 0.45 }) < portee)
    const rond = (q.enCours?.chose || q.enCours?.coin) && q.choses.find((c) => c.devant && ici(c) && loin({ ...c, ...c.devant, y: 0 }) < portee)
    return bulle || rond || (pris(this.quetes.choses) ?? pris(this.choses()) ?? pris(this.cadenas.choses.filter((c) => pieceEn(c.x, c.z) === this.piece)))
  }

  private choses() {
    return [...this.quetes.choses, ...this.jouets.choses, ...this.maison.choses, ...this.decos.choses]
  }

  /** L'enfant va jusqu'à cette chose, puis s'en sert. */
  allerFaire(c: Chose) {
    this.famille.quitter()
    this.coins.quitter()
    this.doigt = null
    this.envie = { id: c.id, t: 0 }
    this.marcheur.aller(c.devant ?? this.aCote(c), true)
  }

  /** Tout près de cet objet ? */
  estPres = (a: Acces | Coin) => this.proche === a

  /** Une bulle touchée de loin : l'enfant y va tout seul, puis cela s'ouvre. */
  allerOuvrir(acces: Acces | Coin, ouvrir: () => void) {
    this.quetes.laisser()
    this.famille.quitter()
    this.coins.quitter()
    this.doigt = null
    this.envie = { id: '', t: 0, acces, ouvrir }
    this.marcheur.aller({ x: acces.devant[0], z: acces.devant[1] }, true)
  }

  /** Juste à côté d'un jouet, du côté où l'on arrive. */
  private aCote(c: Point): Point {
    const m = this.marcheur
    const a0 = Math.atan2(m.x - c.x, m.z - c.z)
    for (const d of [0, 0.7, -0.7, 1.4, -1.4, 2.3, -2.3, 3.1]) {
      const p = { x: c.x + Math.sin(a0 + d) * 0.6, z: c.z + Math.cos(a0 + d) * 0.6 }
      if (estLibre(p.x, p.z)) return p
    }
    return c
  }

  private suivreEnvie(dt: number) {
    const e = this.envie
    const m = this.marcheur
    // Quelqu'un lui parle en route : il repart ensuite, sauf s'il l'a voulu lui-même.
    if (e && this.famille.occupe) {
      if (!this.quetes.donne) this.envie = null
    } else if (e?.acces) {
      const [x, z] = e.acces.devant
      e.t += dt
      const d = Math.hypot(x - m.x, z - m.z)
      if (e.t > 16) this.envie = null
      else if (d < 0.3 || (m.arrive && d < PORTEE)) {
        m.arreter()
        this.envie = null
        e.ouvrir!()
      } else if (m.arrive && e.t > 0.3) m.aller({ x, z }, true)
    } else if (e) {
      const c = this.choses().find((q) => q.id === e.id)
      e.t += dt
      if (!c || e.t > 14) this.envie = null
      else {
        const but = c.devant ?? c
        const d = Math.hypot(but.x - m.x, but.z - m.z)
        if (d < (c.devant ? 0.3 : 0.75) || (m.arrive && e.t > 0.3 && d < 1.5)) {
          m.arreter()
          m.angle = Math.atan2(c.x - m.x, c.z - m.z)
          this.envie = null
          c.agir()
          this.quetes.aFait(c)
          this.servi((c.id === 'lampeLune' ? 'deco:' : 'jouet:') + c.id)
        } else if (m.arrive && e.t > 0.3) m.aller(c.devant ?? this.aCote(c), true)
      }
    }
    // De temps en temps, une petite étoile sur ce qu'on peut toucher tout près.
    this.clin -= dt
    if (this.clin > 0) return
    this.clin = 2.6
    if (this.famille.occupe || this.coins.coin || this.jouets.tenu) return
    const pres = this.choses().filter((c) => Math.hypot((c.devant ?? c).x - m.x, (c.devant ?? c).z - m.z) < 2.6 && pieceEn((c.devant ?? c).x, (c.devant ?? c).z) === this.piece)
    const c = pres[Math.floor(Math.random() * pres.length)]
    if (c) this.famille.signes.lancer('etoile', new Vector3(c.x, c.y + 0.15, c.z), 0.17)
  }

  /** Alma plonge aussi dans la piscine, de temps en temps. */
  private jouerAvecAlma(dt: number) {
    if (this.coins.coin?.id !== 'balles' || !this.coins.installe) return
    this.plongeAlma -= dt
    if (this.plongeAlma > 0) return
    this.plongeAlma = 25
    if (this.famille.almaPlonge()) jouerMiaou()
  }

  private surEcran(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.largeur, y: ((1 - p.y) / 2) * this.hauteur }
  }

  /** Où montrer les images d'une rencontre, ou la petite bulle de celui à qui l'on peut parler. */
  reperePersonne(): { x: number; y: number; tete: number; bas: number; h: Habitant; avec: boolean; ensemble: boolean } | null {
    const avec = this.famille.occupe
    const h = avec ? avec.h : this.proche ? null : this.famille.proche()
    if (!h || (h.genre === 'chat' && this.famille.envieVisible) || (!avec && this.quetes.demandeur(h))) return null
    const p = this.surEcran(h.x, h.y + h.corps.hauteur + 0.1, h.z)
    const tete = p.y
    // Les images passent au-dessus des deux têtes.
    if (avec) p.y = Math.min(p.y, this.surEcran(this.marcheur.x, this.enfant.hauteur + 0.1, this.marcheur.z).y)
    return { ...p, tete, bas: this.surEcran(h.x, h.y, h.z + 0.3).y, h, avec: !!avec, ensemble: !!avec && avec.etape !== 'approche' }
  }

  private vueLarge() {
    return 2 * this.distance * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect
  }

  protected override echantillons(): Object3D[] {
    return this.famille.signes.echantillons()
  }

  protected override get enMarche() {
    return !this.marcheur.arrive || this.marcheur.elan > 0.05
  }
  protected override get enJeu() {
    return !!this.coins.installe || !!this.famille.partie
  }

  image(dt: number, l: number, h: number) {
    this.temps += dt
    avancerReserve()
    const m = this.marcheur
    // Le doigt : on vise un point du sol, et on le garde jusqu'à y être. Doigt immobile, on repart alors plus loin.
    if (this.doigt && !this.coins.installe && (this.nouveau || m.arrive)) {
      const p = this.pointSous(this.doigt)
      if (p) m.aller(p)
      this.nouveau = false
    }
    const [ax, az] = [m.x, m.z]
    m.avancer(dt, VITESSE)
    this.pas += Math.hypot(m.x - ax, m.z - az) * 4.4
    this.piece = pieceEn(m.x, m.z) ?? this.piece

    const e = this.enfant
    this.famille.image(dt, this.temps)
    e.groupe.position.set(m.x, this.famille.hausse, m.z)
    e.groupe.rotation.y = m.angle
    e.animer(dt, this.temps, this.pas, m.elan)
    this.coins.image(dt)
    // Le repas est fini : il se lève avec tout le monde.
    if (this.aTable && !this.famille.onMange) this.coins.quitter()
    this.suivreEnvie(dt)
    this.jouets.image(dt, !this.famille.occupe && !this.coins.coin)
    this.maison.image(dt, this.piece)
    this.decos.image(dt, this.piece)
    this.cadenas.image(dt, this.famille.occupe || this.coins.coin ? null : this.piece)
    this.suivreNeufs(dt)
    if (this.quetes.donne) this.doigt = null
    this.famille.almaDemande = this.quetes.demandeur(this.famille.habitants.find((h) => h.genre === 'chat')!)
    this.quetes.image(dt, this.piece, !this.famille.occupe && !this.coins.coin, !this.jouets.tenu, this.coins.installe ? this.coins.coin!.id : null)
    this.balles.image(dt, this.piece === 'enfants' || this.balles.pleut)
    this.jouerAvecAlma(dt)
    this.ombre.visible = !(this.coins.installe && this.coins.coin?.id === 'balles') && e.groupe.position.y < 0.3 && e.groupe.position.y > -0.05
    this.ombre.position.set(m.x, 0.05, m.z)

    if (animerMurs(this.murs, this.piece, m.z, dt)) this.rendu.shadowMap.needsUpdate = true
    this.eclaircir(dt)
    this.briller(dt)
    this.allumer(dt)

    const neuf = this.dimensionner(l, h)
    this.cadrer(neuf ? 1 : Math.min(1, dt * 5))
    this.dehors.animer(dt, this.camera, m)
    this.souffle?.image(this.temps, this.piece)
    this.eclairage.image(dt, m.x, m.z, [e.groupe, ...this.famille.habitants.map((q) => q.corps.groupe)])
    if (this.enPlace) this.eclairage.refleter(this.camera, 0.04, 0.55, 2.4)
    this.finition?.net.set(m.x, 0.8, m.z, 1.1)
    this.afficher()
  }

  /** Un grand meuble devient transparent quand l'enfant passe derrière. */
  private eclaircir(dt: number) {
    const { x, z } = this.marcheur
    for (const { meuble: { zone: [x0, z0, x1], cache = 0 }, matiere } of this.hauts) {
      const derriere = x > x0 - 0.4 && x < x1 + 0.4 && z < z0 + 0.1 && z > z0 - cache
      const but = derriere ? (this.coins.installe ? 0.12 : 0.4) : 1
      if (matiere.opacity === but) continue
      matiere.opacity += (but - matiere.opacity) * Math.min(1, dt * 7)
      if (Math.abs(but - matiere.opacity) < 0.01) matiere.opacity = but
      const transparent = matiere.opacity < 1
      if (matiere.transparent !== transparent) {
        matiere.transparent = transparent
        matiere.depthWrite = !transparent // sinon les coins sombres se dessinent sur ce qu'on ne voit presque plus
        matiere.needsUpdate = true
      }
    }
  }

  /** L'objet le plus proche s'allume pour de bon ; les autres scintillent doucement, pour se repérer de loin. */
  private briller(dt: number) {
    const { x, z } = this.marcheur
    const loin = (a: Acces | Coin) => Math.hypot(a.devant[0] - x, a.devant[1] - z) - (a === this.proche ? 0.2 : 0)
    const candidats = [...ACCES.filter((a) => a.meuble.piece === this.piece), ...this.listeCoins.filter((c) => c.piece === this.piece && this.coinLibre(c))]
    this.proche = candidats.filter((a) => loin(a) < PORTEE).sort((a, b) => loin(a) - loin(b))[0] ?? null
    this.vedettes.forEach((v, i) => {
      const pres = v.acces === this.proche
      v.eclat += ((pres ? 1 : 0) - v.eclat) * Math.min(1, dt * 6)
      const onde = 0.5 + 0.5 * Math.sin(this.temps * (pres ? 5 : 2.6) + i * 1.3)
      v.matiere.emissiveIntensity = 0.07 + onde * 0.1 + v.eclat * (0.12 + onde * 0.2)
      v.halo.scale.setScalar(2 + onde * 0.3 + v.eclat * 0.9)
      v.halo.visible = v.acces.meuble.piece === this.piece // jamais à travers un mur
      v.halo.material.opacity = 0.26 + onde * 0.12 + v.eclat * 0.22
      v.rond.material.opacity = (0.4 + onde * 0.35) * (1 - v.eclat * 0.5)
      v.rond.scale.setScalar(1 + onde * 0.12)
    })
  }

  /** Le soir, une vraie lumière suit l'enfant de pièce en pièce ; elle s'éteint avant de changer de place. */
  private allumer(dt: number) {
    if (!this.forceLampes) return
    const { x, z } = this.marcheur
    const d = (id: PieceId) => {
      const [lx, , lz] = PIECES.find((p) => p.id === id)!.lampe
      return Math.hypot(lx - x, lz - z) - (id === this.piece ? 50 : 0)
    }
    const voulues = PIECES.map((p) => p.id).sort((a, b) => d(a) - d(b)).slice(0, this.lampes.length)
    for (const l of this.lampes) {
      const garde = l.piece !== null && voulues.includes(l.piece)
      if (!garde && l.lumiere.intensity < 0.05) {
        l.piece = voulues.find((v) => !this.lampes.some((o) => o.piece === v)) ?? null
        if (l.piece) l.lumiere.position.set(...PIECES.find((p) => p.id === l.piece)!.lampe)
      }
      const but = l.piece && voulues.includes(l.piece) && this.maison.allumee(l.piece) ? this.forceLampes : 0
      l.lumiere.intensity += (but - l.lumiere.intensity) * Math.min(1, dt * 5)
    }
  }

  private cadrer(part: number) {
    // Occupé dans un coin, l'enfant est vu de plus près, et de plus haut dans le bain, par-dessus l'armoire.
    const dehors = this.coins.installe && this.coins.coin?.id === 'fenetre'
    this.pres += ((this.coins.installe ? 1 : this.famille.partie?.surPlace ? 0.7 : 0) - this.pres) * Math.min(1, part * 0.7)
    this.plongee += ((this.coins.installe && this.coins.coin?.id === 'bain' ? 0.14 : dehors ? -0.42 : this.aTable ? -0.14 : 0) - this.plongee) * Math.min(1, part * 0.7)
    const pente = PENTE + this.plongee
    const { x, z } = this.aTable ? TABLE : this.pres > 0.02 ? this.enfant.groupe.position : this.marcheur
    const aspect = this.camera.aspect
    // Assez large pour voir une pièce, même sur un téléphone debout.
    const haut = Math.max(7.6, Math.min(6.6 / aspect, 12.5)) * (1 - 0.42 * this.pres)
    this.distance = haut / (2 * Math.tan((this.camera.fov * Math.PI) / 360))
    // L'enfant reste près du milieu, même dans les pièces du bord : la caméra va jusqu'au centre des chambres.
    const demi = (haut * aspect) / 2
    const bx = Math.max(Math.min(3.1, demi - 0.9), Math.min(Math.max(11.5, 14.9 - demi), x))
    const bz = dehors ? 0.6 : this.aTable ? 1.5 : Math.max(2.4, Math.min(20.6, z - 0.35))
    this.vise.x += (bx - this.vise.x) * part
    this.vise.z += (bz - this.vise.z) * part
    this.camera.position.set(this.vise.x, Math.sin(pente) * this.distance + 0.4, this.vise.z + Math.cos(pente) * this.distance)
    this.camera.lookAt(this.vise.x, 0.4, this.vise.z)
    this.viserA(this.distance)
  }

  /** On ne saute pas sur le lit quand quelqu'un y dort. */
  private coinLibre(c: Coin) {
    if (c.id === 'table') return this.famille.aTable
    if (c.id === 'animaux') return animauxDe(this.profil.id).length > 1
    if (c.id === 'lit') return !this.famille.endormi(this.listeCoins.some((q) => q.id === 'lit' && q.objet[1] > 1) ? 'litHaut' : 'litBas')
    return c.id !== 'sauter' || !this.famille.endormi('litPapa', 'litMaman')
  }

  /** On sonne : l'enfant va jusqu'à la porte d'entrée. */
  allerPorte() {
    this.quetes.laisser()
    this.envie = this.doigt = null
    this.famille.quitter()
    this.coins.quitter()
    const [x, z] = ACCES.find((a) => a.id === 'sortir')!.devant
    this.marcheur.aller({ x, z }, true)
  }

  /** L'enfant va sauter sur le lit, se laver les dents ou prendre son bain. */
  faireCoin(c: Coin) {
    this.quetes.laisser()
    this.envie = this.doigt = null
    this.famille.quitter()
    this.servi('geste:' + c.id)
    if (c.id === 'sauter') this.famille.faireSortir('litDesParents')
    if (c.id === 'table') this.famille.passerATable()
    if (c.id === 'balles') this.famille.faireSortir('piscine')
    if (c.id === 'fenetre') this.famille.faireSortir('fenetre')
    this.coins.commencer(c)
  }

  /** La place des bulles à l'écran, relue à chaque image. */
  reperes(): Repere[] {
    return [...ACCES, ...this.listeCoins].map((acces) => {
      const p = new Vector3(acces.objet[0], acces.objet[1] + (acces.bulle === 'dessus' ? 0.25 : -0.45), acces.objet[2]).project(this.camera)
      const [x, y] = [((p.x + 1) / 2) * this.largeur, ((1 - p.y) / 2) * this.hauteur]
      const proche = acces === this.proche
      const ici = !('piece' in acces) || (acces.piece === this.piece && this.coinLibre(acces))
      return { acces, x, y, proche, visible: proche || (ici && x > 34 && x < this.largeur - 34 && y > 34 && y < this.hauteur - 34) }
    })
  }

  protected override simplifier(oui: boolean) {
    this.eclairage.sansMiroir(oui || reglage.sobre)
  }
  protected override prechauffer() {
    this.eclairage.preparerMiroir(this.camera)
  }
  protected override alleger() {
    this.eclairage.sansOmbresMobiles()
    this.souffle?.alleger()
  }

  liberer() {
    oublierAttendus()
    this.quetes.liberer()
    this.jouets.liberer()
    this.balles.liberer()
    this.famille.liberer()
    // Tout ce qui est sur la carte graphique est rendu ; les formes restent en mémoire pour revenir vite.
    this.scene.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      const matiere = m.material as (Material & { map?: Texture | null }) | undefined
      matiere?.map?.dispose()
      matiere?.dispose()
    })
    this.jour.dispose()
    this.eclairage.liberer()
    this.dehors.liberer()
    super.liberer()
  }
}

let vedettes: Objet[] | null = null
