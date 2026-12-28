import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Scene } from 'three'
import { jouerBille, jouerBip, jouerEcroule, jouerInterrupteur, jouerNote, jouerPop, jouerRebond, jouerRugir, jouerSaut, jouerSerie, jouerTchou, jouerTic, jouerVroum } from '../../ui/bruitages'
import { estLibre, type Marcheur, type Point } from '../deplacement'
import type { Famille } from '../famille/famille'
import type { ImageId } from '../famille/images'
import type { Pantin } from '../famille/pantin'
import { pieceEn } from '../plan'
import { COULEURS_CUBES, formeJouet, formeRails, RAILS, surRails } from './formes'

/*
 * Les jouets qui traînent. On touche un jouet : l'enfant y va et le prend, ou joue avec tout de suite (ballon, cubes, train).
 * Quand il en tient un, deux boutons : s'en servir, ou le poser. Les jouets restent là où on les laisse.
 * Pour en ajouter un : sa forme dans formes.ts, et une ligne dans DEPARTS.
 */

/** Une chose que l'on peut toucher dans l'appartement : un jouet, ou un objet de la maison (maison.ts). */
export interface Chose {
  id: string
  x: number
  y: number
  z: number
  /** Où l'enfant se met ; sinon juste à côté. */
  devant?: Point
  /** Encore verrouillé : le cadeau à gagner. */
  verrou?: string
  /** Une lampe ou la télé : allumée ? */
  allume?: () => boolean
  agir: () => void
}

/** Ce que l'enfant tient, pour les boutons. */
export interface Tenu {
  id: string
  image: ImageId
  nom: string
}

interface Depart {
  x: number
  z: number
  /** Sa hauteur au repos : 0, ou son rayon s'il est rond. */
  y?: number
  angle?: number
  tenir?: { image: ImageId; nom: string }
}
const DEPARTS: Record<string, Depart> = {
  ballon: { x: 3.1, z: 6.7, y: 0.2 },
  voitureRouge: { x: 10.6, z: 6.1, angle: 0.8, tenir: { image: 'voiture', nom: 'Faire rouler la voiture' } },
  voitureVerte: { x: 7, z: 9.9, angle: -0.9, tenir: { image: 'voiture', nom: 'Faire rouler la voiture' } },
  doudou: { x: 11.75, z: 2.45, angle: -0.5, tenir: { image: 'calin', nom: 'Faire un câlin au doudou' } },
  dino: { x: 13.4, z: 6.2, angle: -0.6, tenir: { image: 'dino', nom: 'Faire rugir le dinosaure' } },
  avionPapier: { x: 3.7, z: 1.4, angle: 0.7, tenir: { image: 'avionPapier', nom: "Lancer l'avion en papier" } },
  bulles: { x: 13.3, z: 13, tenir: { image: 'savon', nom: 'Souffler des bulles' } },
  xylo: { x: 4.3, z: 6, angle: 0.2 },
  // Gagnés avec les quêtes
  toupie: { x: 11.9, z: 1.2 },
  robot: { x: 10.6, z: 6.9, angle: 0.6, tenir: { image: 'robot', nom: 'Faire marcher le robot' } },
}
const CUBES = { x: 12.1, z: 5.95 }
const COTE = 0.24

interface Jouet extends Depart {
  id: string
  corps: Mesh
  y: number
  sol: number
  angle: number
  vx: number
  vy: number
  vz: number
  /** Secondes pendant lesquelles la toupie tourne, ou le robot marche. */
  anime: number
}
interface Cube {
  corps: Mesh
  /** Sa place, une fois arrivé. */
  but: Vector3
  v: Vector3
  tombe: number
}
interface Bulle {
  corps: Mesh
  age: number
  duree: number
  v: Vector3
}

/** Où l'on a laissé les jouets, tant que l'app reste ouverte. */
const laisses = new Map<string, { x: number; z: number; angle: number }>()

export class Jouets {
  tenu: Jouet | null = null
  private liste: Jouet[]
  private cubes: Cube[]
  private pile = 0
  private train: Mesh[]
  private u = 0
  private marche = false
  private elanTrain = 0
  private ticTrain = 0
  private bulles: Bulle[]
  private rails: Mesh
  /** Les jouets pas encore gagnés : gris, avec un cadenas (verrouilles.ts), on ne peut pas les prendre. */
  private absents = new Set<string>()
  private matiere: MeshStandardMaterial
  private geste = 0
  private scene: Scene
  private joueur: Marcheur
  private pantin: Pantin
  private famille: Famille
  private prevenir: (t: Tenu | null) => void
  private ouvrirXylo: () => void

  constructor(scene: Scene, joueur: Marcheur, pantin: Pantin, famille: Famille, prevenir: (t: Tenu | null) => void, ouvrirXylo: () => void, ouvert: (id: string) => boolean, gris: MeshStandardMaterial) {
    this.scene = scene
    this.joueur = joueur
    this.pantin = pantin
    this.famille = famille
    this.prevenir = prevenir
    this.ouvrirXylo = ouvrirXylo
    const matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
    const montrer = (id: string, m = matiere) => {
      const o = new Mesh(formeJouet(id), m)
      o.receiveShadow = true
      scene.add(o)
      return o
    }
    this.rails = new Mesh(formeRails(), matiere)
    scene.add(this.rails)
    this.liste = Object.entries(DEPARTS).map(([id, d]) => {
      const l = laisses.get(id)
      const sol = d.y ?? 0.01
      return { ...d, ...l, id, corps: montrer(id), sol, y: sol, angle: l?.angle ?? d.angle ?? 0, vx: 0, vy: 0, vz: 0, anime: 0 }
    })
    this.matiere = matiere
    this.cubes = COULEURS_CUBES.map((couleur, i) => {
      const corps = montrer('cube', new MeshStandardMaterial({ color: couleur, roughness: 0.6 }))
      const but = this.placeCube(i)
      corps.position.copy(but)
      corps.rotation.y = i * 0.7
      return { corps, but, v: new Vector3(), tombe: 0 }
    })
    this.train = ['loco', 'wagonBleu', 'wagonVert'].map((id) => montrer(id))
    for (const id of [...this.liste.map((j) => j.id), 'train']) {
      if (ouvert(id)) continue
      this.absents.add(id)
      for (const o of this.corpsDe(id)) o.material = gris
    }
    const bulle = new SphereGeometry(1, 16, 12)
    const savon = new MeshStandardMaterial({ color: '#eafaff', emissive: '#8fdcff', emissiveIntensity: 0.6, roughness: 0.05, transparent: true, opacity: 0.42, depthWrite: false })
    this.bulles = Array.from({ length: 16 }, () => {
      const corps = new Mesh(bulle, savon)
      corps.visible = false
      scene.add(corps)
      return { corps, age: 0, duree: 0, v: new Vector3() }
    })
  }

  private corpsDe(id: string): Mesh[] {
    return id === 'train' ? [this.rails, ...this.train] : this.liste.filter((j) => j.id === id).map((j) => j.corps)
  }

  /** Les jouets encore verrouillés, et où ils attendent. */
  get verrouilles() {
    return [...this.absents].map((id) => {
      const j = this.liste.find((q) => q.id === id)
      return { cadeau: 'jouet:' + id, x: j?.x ?? RAILS.x, y: (j?.y ?? 0) + 0.15, z: j?.z ?? RAILS.z }
    })
  }

  /** Les cubes éparpillés autour de la tour. */
  private placeCube(i: number) {
    const a = i * 1.26 + 0.4
    return new Vector3(CUBES.x + Math.sin(a) * 0.42, COTE / 2 + 0.01, CUBES.z + Math.cos(a) * 0.36)
  }

  get choses(): Chose[] {
    const loco = this.train[0].position
    return [
      ...this.liste.filter((j) => j !== this.tenu && !this.absents.has(j.id)).map((j) => ({ id: j.id, x: j.x, y: j.y + 0.15, z: j.z, agir: () => this.prendre(j) })),
      { id: 'cubes', x: CUBES.x, y: 0.2 + this.pile * 0.12, z: CUBES.z, agir: () => this.empiler() },
      ...(this.absents.has('train') ? [] : [{ id: 'train', x: this.marche ? loco.x : RAILS.x, y: 0.1, z: this.marche ? loco.z : RAILS.z, devant: { x: RAILS.x, z: RAILS.z + 0.95 }, agir: () => this.lancerTrain() }]),
    ]
  }

  /** Un jouet vient d'être gagné : il apparaît devant l'enfant (le train, sur ses rails). Rend sa place. */
  donner(id: string): Point {
    this.absents.delete(id)
    for (const o of this.corpsDe(id)) o.material = this.matiere
    const j = this.liste.find((q) => q.id === id)
    if (!j) return { x: RAILS.x, z: RAILS.z + 0.95 }
    const { x, z, angle } = this.joueur
    for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1]) {
      const p = { x: x + Math.sin(angle + a) * 0.95, z: z + Math.cos(angle + a) * 0.95 }
      if (!estLibre(p.x, p.z, 0.2) || pieceEn(p.x, p.z) !== pieceEn(x, z)) continue
      Object.assign(j, p)
      break
    }
    j.angle = 0
    j.y = 1.2
    return j
  }

  // ---------- Ce qu'on fait avec ----------
  private prendre(j: Jouet) {
    if (j.id === 'xylo') return this.ouvrirXylo()
    if (j.id === 'ballon') {
      const [dx, dz] = [j.x - this.joueur.x, j.z - this.joueur.z]
      const d = Math.hypot(dx, dz) || 1
      this.pousser(j, dx / d, dz / d, 5.2)
      j.vy = 2.2
      jouerRebond()
      this.famille.almaCourt(j)
      return
    }
    if (j.id === 'toupie') {
      j.anime = 5.5
      this.pousser(j, Math.random() - 0.5, Math.random() - 0.5, 0.9)
      jouerSerie(4)
      this.famille.almaCourt(j)
      return
    }
    this.poser()
    this.tenu = j
    j.anime = 0
    this.geste = 0
    j.vx = j.vy = j.vz = 0
    jouerPop()
    this.prevenir({ id: j.id, ...j.tenir! })
  }

  /** Le repose par terre, devant lui. */
  poser() {
    const j = this.tenu
    if (!j) return
    this.tenu = null
    const { x, z, angle } = this.joueur
    for (const [d, a] of [[0.6, 0], [0.6, 0.8], [0.6, -0.8], [0.45, 1.6], [0.45, -1.6], [0, 0]]) {
      const p = { x: x + Math.sin(angle + a) * d, z: z + Math.cos(angle + a) * d }
      if (d && !estLibre(p.x, p.z, 0.15)) continue
      Object.assign(j, p)
      break
    }
    j.angle = angle
    this.pantin.faire()
    jouerBille(0.6)
    this.prevenir(null)
  }

  /** S'en servir. */
  jouer() {
    const j = this.tenu
    if (!j) return
    const { x, z, angle } = this.joueur
    const devant = (y: number, d = 0.5) => new Vector3(x + Math.sin(angle) * d, y, z + Math.cos(angle) * d)
    if (j.id === 'doudou') {
      this.geste = 1.8
      for (let i = 0; i < 5; i++) this.famille.signes.lancer('coeur', devant(1 + i * 0.08, 0.2), 0.3)
      jouerPop()
    } else if (j.id === 'dino') {
      this.geste = 1
      jouerRugir()
      this.famille.signes.lancer('etoile', devant(0.9), 0.3)
    } else if (j.id === 'robot') {
      this.poser()
      j.anime = 6
      jouerBip(true)
      this.famille.almaCourt(j)
    } else if (j.id === 'bulles') {
      this.geste = 1.4
      let n = 0
      for (const b of this.bulles) {
        if (b.corps.visible || n > 8) continue
        n++
        b.corps.visible = true
        b.corps.position.copy(devant(0.75, 0.45))
        b.corps.scale.setScalar(0.01)
        b.age = -n * 0.13
        b.duree = 3.5 + Math.random() * 3
        const a = angle + (Math.random() - 0.5) * 1.3
        const v = 0.5 + Math.random() * 0.6
        b.v.set(Math.sin(a) * v, 0.18 + Math.random() * 0.22, Math.cos(a) * v)
      }
      jouerSaut()
      this.famille.almaCourt({ x: x + Math.sin(angle) * 1.2, z: z + Math.cos(angle) * 1.2 })
    } else {
      // La voiture file, l'avion plane.
      this.poser()
      if (j.id === 'avionPapier') {
        j.y = 0.9
        j.vy = 1.5
        this.pousser(j, Math.sin(angle), Math.cos(angle), 2.7)
        jouerSaut()
      } else {
        this.pousser(j, Math.sin(angle), Math.cos(angle), 4.2)
        jouerVroum()
      }
      this.famille.almaCourt(j)
    }
  }

  private pousser(j: Jouet, dx: number, dz: number, v: number) {
    j.vx = dx * v
    j.vz = dz * v
  }

  private empiler() {
    if (this.cubes.some((c) => c.tombe > 0)) return
    if (this.pile === this.cubes.length) return this.renverser()
    const c = this.cubes[this.pile]
    c.but.set(CUBES.x, COTE / 2 + 0.01 + this.pile * COTE, CUBES.z)
    this.pile++
    jouerSerie(this.pile)
    if (this.pile === this.cubes.length) for (let i = 0; i < 5; i++) this.famille.signes.lancer('etoile', new Vector3(CUBES.x, 1.3, CUBES.z), 0.3)
  }

  private renverser() {
    for (const [i, c] of this.cubes.entries()) {
      const a = Math.random() * 6.3
      c.v.set(Math.sin(a) * (0.5 + i * 0.22), 0.6 + i * 0.25, Math.cos(a) * (0.5 + i * 0.22))
      c.tombe = 2.2
    }
    this.pile = 0
    jouerEcroule()
  }

  private lancerTrain() {
    this.marche = !this.marche
    if (this.marche) {
      jouerTchou()
      this.famille.almaCourt(this.train[2].position)
    } else jouerInterrupteur()
  }

  // ---------- À chaque image ----------
  image(dt: number, libre: boolean) {
    // Occupé avec quelqu'un ou dans un coin : il lâche son jouet.
    if (this.tenu && !libre) this.poser()
    const { x, z, angle, elan } = this.joueur
    for (const j of this.liste) {
      if (j === this.tenu) {
        const d = this.geste > 0 && j.id === 'doudou' ? 0.24 : 0.36
        Object.assign(j, { x: x + Math.sin(angle) * d, z: z + Math.cos(angle) * d, y: 0.4, angle })
        const t = j.id === 'dino' && this.geste > 0 ? 1.35 + Math.sin(this.geste * 40) * 0.05 : 1
        j.corps.scale.setScalar(t)
      } else {
        j.corps.scale.setScalar(1)
        this.bouger(j, dt, elan)
      }
      j.corps.position.set(j.x, j.y, j.z)
      if (j.id !== 'ballon') j.corps.rotation.y = j.angle
      if (j.anime > 0 && j !== this.tenu) this.animerJouet(j, dt)
    }
    if (this.tenu) {
      this.geste -= dt
      this.pantin.faire(this.geste > 0 && this.tenu.id === 'doudou' ? 'calin' : 'tenir')
    }
    this.animerCubes(dt)
    this.animerTrain(dt)
    this.animerBulles(dt)
  }

  /** La toupie tourne en penchant de plus en plus ; le robot avance en clignotant. */
  private animerJouet(j: Jouet, dt: number) {
    const avant = j.anime
    j.anime = Math.max(0, j.anime - dt)
    const pile = (tous: number) => Math.floor(avant / tous) !== Math.floor(j.anime / tous)
    if (j.id === 'toupie') {
      const penche = 0.05 + 0.3 * (1 - Math.min(1, j.anime / 3))
      j.angle += dt * (4 + j.anime * 4)
      j.corps.rotation.set(Math.sin(j.anime * 5) * penche, j.angle, Math.cos(j.anime * 5) * penche, 'YXZ')
      if (!j.anime) j.corps.rotation.set(0, j.angle, 0)
      if (pile(0.5)) this.famille.signes.lancer('etoile', new Vector3(j.x, 0.45, j.z), 0.2)
      if (pile(0.35)) jouerNote(520 + j.anime * 70)
      return
    }
    // Contre un mur, il fait demi-tour.
    if (!estLibre(j.x + Math.sin(j.angle) * 0.25, j.z + Math.cos(j.angle) * 0.25, 0.15)) j.angle += 2.2
    this.pousser(j, Math.sin(j.angle), Math.cos(j.angle), j.anime ? 0.75 : 0)
    j.corps.rotation.set(0, j.angle, Math.sin(j.anime * 11) * 0.12)
    if (!j.anime) j.corps.rotation.z = 0
    if (pile(0.7)) jouerBip(pile(1.4))
  }

  private bouger(j: Jouet, dt: number, elan: number) {
    const vole = j.id === 'avionPapier' && j.y > j.sol + 0.01
    // Le ballon se pousse du pied en marchant, et Alma lui donne un coup de patte.
    if (j.id === 'ballon')
      for (const [px, pz, r, force] of [[this.joueur.x, this.joueur.z, 0.48, elan > 0.4 ? 3.4 : 0.4], ...this.famille.habitants.filter((h) => h.y < 0.2).map((h) => [h.x, h.z, h.genre === 'chat' ? 0.38 : 0.45, h.genre === 'chat' ? 1.6 : 0.9])]) {
        const [dx, dz] = [j.x - px, j.z - pz]
        const d = Math.hypot(dx, dz) || 0.01
        if (d > r || j.vx * dx + j.vz * dz > force * d) continue
        this.pousser(j, dx / d, dz / d, force)
        if (force > 1.5) jouerRebond()
      }
    const v = Math.hypot(j.vx, j.vz)
    if (v < 0.03 && j.y <= j.sol) {
      j.vx = j.vz = 0
      return
    }
    const r = j.id === 'ballon' ? 0.2 : 0.17
    // S'il a été posé trop près d'un mur, il peut quand même en sortir.
    const passe = (nx: number, nz: number) => estLibre(nx, nz, r) || !estLibre(j.x, j.z, r)
    if (!passe(j.x + j.vx * dt, j.z)) {
      j.vx *= -0.65
      if (v > 1) jouerBille(0.5)
    }
    if (!passe(j.x, j.z + j.vz * dt)) {
      j.vz *= -0.65
      if (v > 1) jouerBille(0.5)
    }
    const [nx, nz] = [j.x + j.vx * dt, j.z + j.vz * dt]
    if (pieceEn(nx, nz)) {
      j.x = nx
      j.z = nz
    } else j.vx = j.vz = 0
    if (vole) {
      // L'avion plane en tournant un peu, puis se pose.
      const a = dt * 0.55
      ;[j.vx, j.vz] = [j.vx * Math.cos(a) + j.vz * Math.sin(a), j.vz * Math.cos(a) - j.vx * Math.sin(a)]
      j.vy += (-0.45 - j.vy) * Math.min(1, dt * 1.8)
      j.corps.rotation.set(-j.vy * 0.35, j.angle, 0.3, 'YXZ')
    } else {
      j.vy -= 9 * dt
      const f = Math.exp(-dt * (j.id === 'ballon' ? 0.85 : j.id === 'avionPapier' ? 5 : 1.5))
      j.vx *= f
      j.vz *= f
      if (j.id === 'avionPapier') j.corps.rotation.set(0, j.angle, 0)
    }
    j.y += j.vy * dt
    if (j.y < j.sol) {
      j.y = j.sol
      if (j.id === 'ballon' && j.vy < -1) {
        j.vy *= -0.55
        jouerRebond()
      } else j.vy = 0
    }
    if (j.id === 'ballon') j.corps.rotateOnWorldAxis(new Vector3(j.vz, 0, -j.vx).normalize(), (v * dt) / 0.2)
    else if (v > 0.2) j.angle = Math.atan2(j.vx, j.vz)
  }

  private animerCubes(dt: number) {
    // Marcher dans la tour la fait tomber.
    if (this.pile > 1 && this.joueur.elan > 0.5 && Math.hypot(this.joueur.x - CUBES.x, this.joueur.z - CUBES.z) < 0.42) this.renverser()
    this.cubes.forEach((c, i) => {
      const p = c.corps.position
      if (c.tombe > 0) {
        c.tombe -= dt
        c.v.y -= 9 * dt
        p.addScaledVector(c.v, dt)
        c.corps.rotation.x += c.v.z * dt * 4
        c.corps.rotation.z -= c.v.x * dt * 4
        if (p.y < COTE / 2 + 0.01) {
          p.y = COTE / 2 + 0.01
          if (c.v.y < -1) jouerBille(0.7)
          c.v.set(c.v.x * 0.5, c.v.y * -0.35, c.v.z * 0.5)
        }
        if (c.tombe <= 0) c.but = this.placeCube(i)
        return
      }
      const k = Math.min(1, dt * 7)
      // Il passe par-dessus la tour avant de s'y poser.
      const loin = Math.hypot(c.but.x - p.x, c.but.z - p.z)
      p.x += (c.but.x - p.x) * k
      p.z += (c.but.z - p.z) * k
      p.y += (c.but.y + Math.min(0.35, loin) - p.y) * Math.min(1, dt * 11)
      c.corps.rotation.x += (0 - c.corps.rotation.x) * k
      c.corps.rotation.z += (0 - c.corps.rotation.z) * k
      c.corps.rotation.y += ((i < this.pile ? i * 0.14 : i * 0.7) - c.corps.rotation.y) * k
    })
  }

  private animerTrain(dt: number) {
    this.elanTrain += ((this.marche ? 1 : 0) - this.elanTrain) * Math.min(1, dt * 2)
    this.u = (this.u + dt * 0.17 * this.elanTrain) % 1
    this.train.forEach((o, i) => {
      const p = surRails((this.u - i * 0.068 + 1) % 1)
      o.position.set(p.x, 0.045, p.z)
      o.rotation.y = p.angle
    })
    if (!this.marche || pieceEn(this.joueur.x, this.joueur.z) !== 'entree') return
    this.ticTrain -= dt
    if (this.ticTrain > 0) return
    this.ticTrain = 0.42
    jouerTic()
  }

  private animerBulles(dt: number) {
    for (const b of this.bulles) {
      if (!b.corps.visible) continue
      b.age += dt
      if (b.age < 0) continue
      const p = b.corps.position
      b.v.x *= Math.exp(-dt * 0.8)
      b.v.z *= Math.exp(-dt * 0.8)
      p.addScaledVector(b.v, dt)
      p.x += Math.sin(b.age * 2 + b.duree * 9) * dt * 0.12
      b.corps.scale.setScalar(Math.min(1, b.age * 3) * (0.07 + (b.duree % 1) * 0.08))
      if (b.age < b.duree) continue
      b.corps.visible = false
      this.famille.signes.lancer('savon', p, 0.12)
      if (pieceEn(p.x, p.z) === pieceEn(this.joueur.x, this.joueur.z)) jouerBille(0.3)
    }
  }

  liberer() {
    this.poser()
    for (const j of this.liste) laisses.set(j.id, { x: j.x, z: j.z, angle: j.angle })
    for (const b of this.bulles) this.scene.remove(b.corps)
  }
}
