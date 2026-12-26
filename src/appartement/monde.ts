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
  type Material,
  type Texture,
} from 'three'
import type { Moment } from '../app/moment'
import { imageHalo, Monde3D } from '../modules/jeux/scene3d/base'
import { ombreContact } from '../modules/jeux/scene3d/textures'
import type { Profil } from '../stockage/db'
import { Dehors, ombreMaison } from './decor/dehors'
import { animerMurs, fabriquerMurs, formeSocle, type MurVivant } from './decor/murs'
import { mobilier, objetDe, type Objet } from './decor/pieces'
import { formeSol, imageSolAppartement } from './decor/sol'
import { Marcheur, type Point } from './deplacement'
import { Coins } from './coins'
import { Famille, type Rencontre } from './famille/famille'
import type { Habitant } from './famille/habitant'
import type { Pantin } from './famille/pantin'
import { fabriquerEnfant } from './personnages/enfant'
import { ACCES, COINS, pieceEn, PIECES, type Acces, type Coin, type CoinId, type Meuble, type PieceId } from './plan'

/*
 * L'appartement en 3D : il assemble le décor, l'enfant, la caméra et la lumière de l'heure.
 * Le plan est dans plan.ts, les règles de marche dans deplacement.ts.
 */

const VITESSE = 3.2
/** L'inclinaison de la caméra (en radians) : assez haute pour voir les pièces, assez basse pour voir les visages. */
const PENTE = 0.8
/** À partir de quand un objet propose sa bulle. */
const PORTEE = 1.15

interface Lumiere {
  fond: string
  ciel: string
  sol: string
  ambiance: number
  force: number
  soleil: string
  puissance: number
  position: [number, number, number]
  lampes: number
}
const LUMIERES: Record<Moment, Lumiere> = {
  jour: { fond: '#cfe9f5', ciel: '#ffffff', sol: '#d9c3a4', ambiance: 0.3, force: 0.8, soleil: '#fff0d8', puissance: 1.75, position: [-7, 15, 6], lampes: 0 },
  soir: { fond: '#c98f96', ciel: '#ffd9c0', sol: '#a9785e', ambiance: 0.26, force: 0.62, soleil: '#ffab6b', puissance: 1.25, position: [-13, 9, 5], lampes: 5.5 },
  nuit: { fond: '#232a5c', ciel: '#8f9ee6', sol: '#4a4470', ambiance: 0.13, force: 0.62, soleil: '#93a6f5', puissance: 0.5, position: [-6, 15, 7], lampes: 9 },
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
  private bois = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
  private lampe = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 })
  private dehors = new Dehors()
  private jour = new DirectionalLight('#ffffff', 1)
  private ciel = new HemisphereLight('#ffffff', '#ffffff', 1)
  private lampes: { lumiere: PointLight; piece: PieceId | null }[] = []
  private forceLampes = 0

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: Place, surRencontre: (r: Rencontre | null) => void, surCoin: (id: CoinId | null) => void) {
    super(27, 0.4, true)
    this.marcheur = new Marcheur(depart, depart.angle)
    this.piece = pieceEn(depart.x, depart.z)

    const sol = new Mesh(formeSol(), new MeshStandardMaterial({ map: imageSolAppartement(), roughness: 0.62 }))
    sol.receiveShadow = true
    this.scene.add(sol, new Mesh(formeSocle(), this.bois), ombreMaison(), this.jour, this.jour.target, this.ciel)

    // Les lampes éclairent la couleur propre de chaque pièce allumée.
    this.lampe.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
    }
    this.murs = fabriquerMurs({ mur: this.bois, lumiere: this.lampe, vue: this.dehors.matiere })
    this.scene.add(...this.murs.map((m) => m.groupe))

    const poser = (o: Objet, matiere: Material) => {
      const corps = new Mesh(o.corps, matiere)
      corps.castShadow = corps.receiveShadow = true
      this.scene.add(corps)
      if (o.lumieres) this.scene.add(new Mesh(o.lumieres, this.lampe))
    }
    const { pieces, hauts } = mobilier()
    for (const o of pieces) poser(o, this.bois)
    for (const o of hauts) {
      const matiere = this.bois.clone()
      poser(o, matiere)
      this.hauts.push({ meuble: o.meuble!, matiere })
    }
    this.poserVedettes()

    this.enfant = fabriquerEnfant(profil)
    this.ombre = ombreContact(1, 0.9, 0.5)
    this.scene.add(this.enfant.groupe, this.ombre)
    this.famille = new Famille(this.scene, profil, autres, this.marcheur, this.enfant, surRencontre)
    this.coins = new Coins(this.scene, this.marcheur, this.enfant, this.famille.signes, surCoin)

    // Le soleil : l'ombre des meubles ne se recalcule que quand un mur bouge.
    this.jour.castShadow = true
    this.jour.shadow.mapSize.set(2048, 2048)
    Object.assign(this.jour.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 })
    this.jour.shadow.normalBias = 0.05
    this.jour.shadow.radius = 3
    this.jour.target.position.set(7, 0, 11)
    this.rendu.shadowMap.autoUpdate = false
    for (let i = 0; i < 3; i++) {
      const lumiere = new PointLight('#ffc67d', 0, 7.5, 1.3)
      this.scene.add(lumiere)
      this.lampes.push({ lumiere, piece: null })
    }

    this.changerMoment(moment)
    animerMurs(this.murs, this.piece, depart.z, 10)
    this.rendu.shadowMap.needsUpdate = true
    this.vise.set(depart.x, 0, depart.z)
  }

  /** Les objets à ouvrir : chacun a sa matière (il brille), son halo et un rond au sol. */
  private poserVedettes() {
    vedettes ??= ACCES.map((a) => objetDe([a.meuble], a.meuble))
    const halo = imageHalo()
    ACCES.forEach((acces, i) => {
      const matiere = this.bois.clone()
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
      if (cache) this.hauts.push({ meuble: acces.meuble, matiere })
      this.vedettes.push({ acces, matiere, ecran, halo: lueur, rond, eclat: 0 })
    })
  }

  /** Jour, soir ou nuit. */
  changerMoment(moment: Moment) {
    const l = LUMIERES[moment]
    this.scene.background = new Color(l.fond)
    this.scene.environmentIntensity = l.ambiance
    this.ciel.color.set(l.ciel)
    this.ciel.groundColor.set(l.sol)
    this.ciel.intensity = l.force
    this.jour.color.set(l.soleil)
    this.jour.intensity = l.puissance
    this.jour.position.set(...l.position).add(this.jour.target.position)
    this.lampe.emissiveIntensity = moment === 'jour' ? 0 : moment === 'soir' ? 0.8 : 1.05
    this.forceLampes = l.lampes
    for (const x of this.lampes) {
      x.lumiere.visible = l.lampes > 0
      x.piece = null
    }
    this.dehors.changerMoment(moment)
    this.rendu.shadowMap.needsUpdate = true
  }

  /** Le doigt posé sur l'écran (de 0 à 1 en largeur et en hauteur), ou `null` quand il se lève. */
  toucher(doigt: { x: number; y: number } | null) {
    if (!doigt) {
      this.doigt = null
      this.marcheur.arreter()
      return
    }
    this.famille.quitter()
    this.coins.quitter()
    this.doigt = new Vector2(doigt.x * 2 - 1, 1 - doigt.y * 2)
    this.nouveau = true
  }

  /** Pose l'enfant devant un objet, tourné vers lui : c'est là qu'il sera en revenant. */
  placerDevant(a: Acces) {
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

  /** La personne (ou Alma) sous ce point de l'écran. */
  touchePersonne(x: number, y: number): Habitant | null {
    const u = this.largeur / this.vueLarge()
    let [mieux, distance] = [null as Habitant | null, Infinity]
    for (const h of this.famille.habitants) {
      const p = this.surEcran(h.x, h.y + h.corps.hauteur * (h.dort ? 0.3 : 0.55), h.z)
      let d = Math.hypot(x - p.x, y - p.y)
      if (h.genre === 'chat' && this.famille.envieVisible) {
        // Sa bulle compte aussi : on a envie de la toucher.
        const b = this.surEcran(h.x, h.y + 1, h.z)
        d = Math.min(d, Math.hypot(x - b.x, y - b.y))
      }
      if (d < Math.max(38, u * (h.genre === 'chat' ? 0.55 : 0.75)) && d < distance) [mieux, distance] = [h, d]
    }
    return mieux
  }

  private surEcran(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.largeur, y: ((1 - p.y) / 2) * this.hauteur }
  }

  /** Où montrer les images d'une rencontre, ou la petite bulle de celui à qui l'on peut parler. */
  reperePersonne(): { x: number; y: number; bas: number; h: Habitant; avec: boolean } | null {
    const avec = this.famille.occupe
    const h = avec ? avec.h : this.proche ? null : this.famille.proche()
    if (!h || (h.genre === 'chat' && this.famille.envieVisible)) return null
    const p = this.surEcran(h.x, h.y + h.corps.hauteur + 0.1, h.z)
    // Les images passent au-dessus des deux têtes.
    if (avec) p.y = Math.min(p.y, this.surEcran(this.marcheur.x, this.enfant.hauteur + 0.1, this.marcheur.z).y)
    return { ...p, bas: this.surEcran(h.x, h.y, h.z + 0.3).y, h, avec: !!avec }
  }

  private vueLarge() {
    return 2 * this.distance * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect
  }

  image(dt: number, l: number, h: number) {
    this.temps += dt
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
    this.ombre.visible = e.groupe.position.y < 0.3 && e.groupe.position.y > -0.05
    this.ombre.position.set(m.x, 0.05, m.z)

    if (animerMurs(this.murs, this.piece, m.z, dt)) this.rendu.shadowMap.needsUpdate = true
    this.eclaircir(dt)
    this.briller(dt)
    this.allumer(dt)

    const neuf = this.dimensionner(l, h)
    this.cadrer(neuf ? 1 : Math.min(1, dt * 5))
    this.dehors.animer(dt, this.camera, m)
    this.afficher(dt)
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
        matiere.needsUpdate = true
      }
    }
  }

  /** L'objet le plus proche s'allume pour de bon ; les autres scintillent doucement, pour se repérer de loin. */
  private briller(dt: number) {
    const { x, z } = this.marcheur
    const loin = (a: Acces | Coin) => Math.hypot(a.devant[0] - x, a.devant[1] - z) - (a === this.proche ? 0.2 : 0)
    const candidats = [...ACCES.filter((a) => a.meuble.piece === this.piece), ...COINS.filter((c) => c.piece === this.piece && this.coinLibre(c))]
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

  /** Le soir, trois vraies lumières suivent l'enfant de pièce en pièce ; elles s'éteignent avant de changer de place. */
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
      const but = l.piece && voulues.includes(l.piece) ? this.forceLampes : 0
      l.lumiere.intensity += (but - l.lumiere.intensity) * Math.min(1, dt * 5)
    }
  }

  private cadrer(part: number) {
    // Occupé dans un coin, l'enfant est vu de plus près, et de plus haut dans le bain, par-dessus l'armoire.
    this.pres += ((this.coins.installe ? 1 : 0) - this.pres) * Math.min(1, part * 0.7)
    this.plongee += ((this.coins.installe && this.coins.coin?.id === 'bain' ? 0.14 : 0) - this.plongee) * Math.min(1, part * 0.7)
    const pente = PENTE + this.plongee
    const { x, z } = this.pres > 0.02 ? this.enfant.groupe.position : this.marcheur
    const aspect = this.camera.aspect
    // Assez large pour voir une pièce, même sur un téléphone debout.
    const haut = Math.max(7.6, Math.min(6.6 / aspect, 12.5)) * (1 - 0.42 * this.pres)
    this.distance = haut / (2 * Math.tan((this.camera.fov * Math.PI) / 360))
    // L'enfant reste près du milieu, même dans les pièces du bord : la caméra va jusqu'au centre des chambres.
    const demi = (haut * aspect) / 2
    const bx = Math.max(Math.min(3.1, demi - 0.9), Math.min(Math.max(11.5, 14.9 - demi), x))
    const bz = Math.max(2.4, Math.min(20.6, z - 0.35))
    this.vise.x += (bx - this.vise.x) * part
    this.vise.z += (bz - this.vise.z) * part
    this.camera.position.set(this.vise.x, Math.sin(pente) * this.distance + 0.4, this.vise.z + Math.cos(pente) * this.distance)
    this.camera.lookAt(this.vise.x, 0.4, this.vise.z)
  }

  /** On ne saute pas sur le lit quand quelqu'un y dort. */
  private coinLibre(c: Coin) {
    return c.id !== 'sauter' || !this.famille.endormi('litPapa', 'litMaman')
  }

  /** On sonne : l'enfant va jusqu'à la porte d'entrée. */
  allerPorte() {
    this.famille.quitter()
    this.coins.quitter()
    const [x, z] = ACCES.find((a) => a.id === 'sortir')!.devant
    this.marcheur.aller({ x, z }, true)
  }

  /** L'enfant va sauter sur le lit, se laver les dents ou prendre son bain. */
  faireCoin(c: Coin) {
    this.famille.quitter()
    if (c.id === 'sauter') this.famille.faireSortir('litDesParents')
    this.coins.commencer(c)
  }

  /** La place des bulles à l'écran, relue à chaque image. */
  reperes(): Repere[] {
    return [...ACCES, ...COINS].map((acces) => {
      const p = new Vector3(acces.objet[0], acces.objet[1] + (acces.bulle === 'dessus' ? 0.25 : -0.45), acces.objet[2]).project(this.camera)
      const [x, y] = [((p.x + 1) / 2) * this.largeur, ((1 - p.y) / 2) * this.hauteur]
      const proche = acces === this.proche
      const ici = !('piece' in acces) || (acces.piece === this.piece && this.coinLibre(acces))
      return { acces, x, y, proche, visible: proche || (ici && x > 34 && x < this.largeur - 34 && y > 34 && y < this.hauteur - 34) }
    })
  }

  liberer() {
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
    this.dehors.liberer()
    super.liberer()
  }
}

let vedettes: Objet[] | null = null
