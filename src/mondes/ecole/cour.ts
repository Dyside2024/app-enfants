import { CanvasTexture, CatmullRomCurve3, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3 } from 'three'
import type { Point } from '../../appartement/deplacement'
import { anneau, bille, boite } from '../../appartement/decor/formes'
import { imagePeinte, piece } from '../../modules/jeux/course3d/outils'
import { jouerBille, jouerBravo, jouerClic, jouerJuste, jouerPaire, jouerRebond, jouerRire, jouerSaut, jouerSerie, jouerTape } from '../../ui/bruitages'
import type { Passant, Poste } from '../base/gens'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import type { Ecole } from './ecole'
import { BILLES, CORDE, MARELLE, PANIER } from './plan'

/* Les jeux de la cour : marelle, corde à sauter, chat, billes et panier. Personne ne perd : on continue tant qu'on s'amuse. */

const PI = Math.PI
/** Un saut de 0 à 1 : la hauteur suit une cloche. */
const cloche = (k: number) => 4 * k * (1 - k)

// ---------- La marelle ----------
/** Les cases, de la terre au ciel : [x, z] à partir du bas. 4-5 et 7-8 vont par deux. */
const CASES: { n: number; x: number; z: number; c: string }[] = [
  { n: 1, x: 0, z: 0, c: '#e8483f' }, { n: 2, x: 0, z: -1, c: '#f0803c' }, { n: 3, x: 0, z: -2, c: '#f2b92e' },
  { n: 4, x: -0.5, z: -3, c: '#5fae6f' }, { n: 5, x: 0.5, z: -3, c: '#2fa39a' }, { n: 6, x: 0, z: -4, c: '#3a8ee6' },
  { n: 7, x: -0.5, z: -5, c: '#6f62d8' }, { n: 8, x: 0.5, z: -5, c: '#b05fc9' },
]
/** Les bonds : une case à cloche-pied, ou deux cases d'un coup. Le dernier est le ciel. */
const BONDS = [[1], [2], [3], [4, 5], [6], [7, 8], [9]]

export function peindreMarelle(): Mesh {
  const px = 110
  const image: CanvasTexture = imagePeinte(2.4 * px, 7.4 * px, (ctx) => {
    ctx.scale(px, px)
    ctx.translate(1.2, 6.55)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 0.055
    ctx.strokeStyle = '#ffffff'
    ctx.lineJoin = 'round'
    for (const { n, x, z, c } of CASES) {
      ctx.fillStyle = c + 'd8'
      ctx.beginPath()
      ctx.roundRect(x - 0.47, z - 0.47, 0.94, 0.94, 0.06)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 0.66px "Avenir Next", Nunito, sans-serif'
      ctx.fillText(String(n), x, z + 0.05)
    }
    ctx.fillStyle = '#7cc7eee0'
    ctx.beginPath()
    ctx.arc(0, -5.5, 1, PI, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 0.4px "Avenir Next", Nunito, sans-serif'
    ctx.fillText('CIEL', 0, -5.86)
    ctx.fillStyle = '#ffd84d'
    ctx.beginPath()
    ctx.arc(0.62, -5.78, 0.13, 0, 7)
    ctx.fill()
  })
  const o = new Mesh(new PlaneGeometry(2.4, 7.4).rotateX(-PI / 2), new MeshStandardMaterial({ map: image, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }))
  o.position.set(MARELLE.x, 0.012, MARELLE.bas - 6.55 + 3.7)
  o.receiveShadow = true
  return o
}

const lieuDe = (n: number): Point => {
  if (n === 0) return { x: MARELLE.x, z: MARELLE.bas + 1 }
  if (n === 9) return { x: MARELLE.x, z: MARELLE.bas - 5.9 }
  const c = CASES[n - 1]
  return { x: MARELLE.x + c.x, z: MARELLE.bas + c.z }
}

export class Marelle implements Partie {
  private m: Ecole
  private palet: Mesh
  private lueur: Mesh<PlaneGeometry, MeshBasicMaterial>
  private caillou = 1
  private bond = -1
  /** 1 : vers le ciel ; -1 : il redescend tout seul. */
  private sens = 1
  private de: Point
  private vers: Point | null = null
  private k = 1
  private attente = 0
  private lance = 0
  private essais = 0
  private angle = PI

  constructor(m: Ecole) {
    this.m = m
    this.palet = m.objet([bille('#8d95a8', 0, 0, 0, [0.13, 0.05, 0.11]), bille('#c3c8d0', -0.02, 0.03, 0.01, [0.07, 0.025, 0.06])], MARELLE.x, 0.06, MARELLE.bas + 1)
    this.lueur = new Mesh(new PlaneGeometry(0.9, 0.9).rotateX(-PI / 2), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }))
    m.scene.add(this.lueur)
    this.de = lieuDe(0)
  }
  cadre = (): Cadre => ({ x: MARELLE.x, y: 0.4, z: MARELLE.bas - 2.5, haut: 7.2, large: 4, pente: 0.98 })

  /** Les cases du prochain bond, sans celle du palet : on ne marche jamais dessus. */
  private suivant(): { i: number; cases: number[] } {
    let i = this.bond + this.sens
    while (BONDS[i] && BONDS[i].every((n) => n === this.caillou)) i += this.sens
    return { i, cases: (BONDS[i] ?? [0]).filter((n) => n !== this.caillou) }
  }
  private milieu(cases: number[]): Point {
    const p = cases.map(lieuDe)
    return { x: p.reduce((s, q) => s + q.x, 0) / p.length, z: p.reduce((s, q) => s + q.z, 0) / p.length }
  }

  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.vers || this.lance < 1 || this.sens < 0) return
    const { cases } = this.suivant()
    if (cases.some((n) => Math.hypot(d.sol.x - lieuDe(n).x, d.sol.z - lieuDe(n).z) < (n === 9 ? 1.1 : 0.75))) this.sauter()
    else {
      this.essais++
      jouerClic()
    }
  }
  private sauter() {
    const { i, cases } = this.suivant()
    this.de = { ...this.m.joueur.groupe.position }
    this.vers = this.milieu(cases)
    this.bond = i
    this.k = 0
    this.essais = 0
    this.m.joueur.faire(cases.length > 1 || i < 0 || cases[0] === 9 ? 'sauter' : 'clochePied')
    jouerSerie(i < 0 ? 0 : i)
  }

  image(dt: number) {
    const { m } = this
    const g = m.joueur.groupe
    // Le palet s'envole vers sa case.
    if (this.lance < 1) {
      this.lance = Math.min(1, this.lance + dt / 0.9)
      const [a, b] = [lieuDe(0), lieuDe(this.caillou)]
      m.glisser(a.x, 0, a.z, PI, dt)
      // Il part de la main, devant l'enfant.
      const [x0, z0] = [a.x + 0.3, a.z - 0.5]
      this.palet.position.set(x0 + (b.x + 0.2 - x0) * this.lance, 0.06 + 0.7 * (1 - this.lance) + cloche(this.lance) * 0.8, z0 + (b.z + 0.2 - z0) * this.lance)
      if (this.lance === 1) jouerClic()
    }
    if (this.vers) {
      this.k = Math.min(1, this.k + dt / 0.38)
      g.position.set(this.de.x + (this.vers.x - this.de.x) * this.k, cloche(this.k) * 0.55, this.de.z + (this.vers.z - this.de.z) * this.k)
      g.rotation.y += Math.atan2(Math.sin(this.angle - g.rotation.y), Math.cos(this.angle - g.rotation.y)) * Math.min(1, dt * 14)
      if (this.k === 1) {
        this.vers = null
        this.arriver()
      }
    } else if (this.sens < 0 || this.attente > 0) {
      this.attente -= dt
      if (this.attente <= 0) {
        if (this.bond === 6) {
          this.sens = -1
          this.angle = 0
        }
        if (this.sens < 0) this.sauter()
      }
    }
    const montre = this.lance === 1 && !this.vers && this.sens > 0 && this.attente <= 0
    const { cases } = this.suivant()
    const p = this.milieu(cases)
    this.lueur.visible = montre
    this.lueur.position.set(p.x, 0.03, p.z)
    this.lueur.scale.set(cases.length > 1 ? 2.1 : cases[0] === 9 ? 1.6 : 1, 1, 1)
    this.lueur.material.opacity = 0.25 + 0.25 * Math.sin(m.temps * 6)
  }
  private arriver() {
    const { m } = this
    if (this.bond === 6) {
      // Le ciel !
      this.attente = 1.4
      m.joueur.faire('encourager')
      m.feter(m.joueur.groupe.position, 8)
      jouerJuste()
    } else if (this.bond < 0) {
      // Revenu sur terre : le palet avance d'une case.
      this.sens = 1
      this.angle = PI
      this.caillou = this.caillou === 8 ? 1 : this.caillou + 1
      this.lance = 0
      m.joueur.faire('lancer')
      m.reussir('marelle')
      if (this.caillou === 1) {
        jouerBravo()
        m.feter(m.joueur.groupe.position, 14)
      }
    } else if (this.sens < 0) this.attente = 0.01
    else m.joueur.faire()
  }
  indice(): Indice | null {
    if (this.lance < 1 || this.vers || this.sens < 0 || this.attente > 0 || (this.caillou > 1 && this.essais < 2)) return null
    const p = this.milieu(this.suivant().cases)
    return { de: [p.x, 0, p.z] }
  }
  finir() {
    this.palet.removeFromParent()
    this.lueur.removeFromParent()
    this.m.placer(MARELLE.x + 1.6, MARELLE.bas - 1)
  }
}

// ---------- La corde à sauter ----------
export function fabriquerCorde(m: Ecole): Mesh {
  const points = Array.from({ length: 13 }, (_, i) => {
    const u = (i / 12) * 2 - 1
    return new Vector3(u * (CORDE.demi - 0.32), -0.83 * (1 - u * u) ** 0.8, 0)
  })
  const o = m.objet([piece(new TubeGeometry(new CatmullRomCurve3(points), 30, 0.028, 6), '#e85d9e')], CORDE.x, 0.85, CORDE.z)
  return o
}

export class Corde implements Partie {
  private m: Ecole
  private sauts = 0
  private y = 0
  private vy = 0
  private pause = 2.2
  private rates = 0
  private demande = false

  constructor(m: Ecole) {
    this.m = m
    m.tournerCorde(true)
  }
  cadre = (): Cadre => ({ x: CORDE.x, y: 0.95, z: CORDE.z, haut: 3.9, large: 5, pente: 0.32 })
  compte = () => this.sauts

  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    if (this.y <= 0.001) this.sauter()
    else if (this.vy < 0) this.demande = true // un tout petit peu trop tôt : il sautera en touchant le sol
  }
  private sauter() {
    this.vy = 3.7
    this.y = 0.002
    this.m.joueur.faire('sauter')
    jouerSaut()
  }
  image(dt: number) {
    const { m } = this
    if (!m.cordePrete()) this.pause = Math.max(this.pause, 0.6)
    const avant = m.angleCorde
    this.pause -= dt
    // Un peu plus vite tous les cinq sauts, sans jamais devenir trop dur.
    const vitesse = this.pause > 0 ? 0 : 3.1 + Math.min(1.6, Math.floor(this.sauts / 5) * 0.22)
    m.angleCorde += vitesse * dt
    if (this.y > 0) {
      this.y += this.vy * dt
      this.vy -= 13 * dt
      if (this.y <= 0) {
        this.y = 0
        m.joueur.faire()
        if (this.demande) this.sauter()
        this.demande = false
      }
    }
    // La corde passe sous les pieds à chaque tour complet.
    if (Math.floor(avant / (2 * PI)) !== Math.floor(m.angleCorde / (2 * PI))) {
      if (this.y > 0.05) {
        this.sauts++
        this.rates = 0
        jouerSerie((this.sauts - 1) % 10)
        m.feter({ x: CORDE.x, z: CORDE.z }, this.sauts % 5 ? 1 : 9)
        if (this.sauts % 10 === 0) jouerBravo()
        if (this.sauts >= 3) m.reussir('corde')
      } else {
        // Prise dans les pieds : on rit, et on recommence.
        this.rates++
        this.pause = 1.1
        m.angleCorde = 0.6
        m.joueur.faire('rire')
        jouerRire(1.45)
      }
    }
    m.glisser(CORDE.x, this.y, CORDE.z, 0, dt, 30)
    m.joueur.groupe.position.y = this.y
  }
  indice(): Indice | null {
    const a = m2(this.m.angleCorde)
    return (this.sauts < 3 || this.rates > 1) && this.pause <= 0 && this.y === 0 && a > 4.6 ? { de: [CORDE.x, 0.7, CORDE.z] } : null
  }
  finir() {
    this.m.tournerCorde(false)
    this.m.placer(CORDE.x, CORDE.z + 1.5)
  }
}
const m2 = (a: number) => ((a % (2 * PI)) + 2 * PI) % (2 * PI)

// ---------- Jouer à chat ----------
export class Chat implements Partie {
  marche = true
  private m: Ecole
  private libres: Passant[]
  private pris: Passant[] = []
  private pause = new Map<Passant, number>()
  private fin = 0

  constructor(m: Ecole) {
    this.m = m
    this.libres = m.appeler(4)
    for (const p of this.libres) {
      p.muet = true
      p.vitesse = 2.7
      p.poste = null
      p.etat = 'route'
      this.pause.set(p, 0)
    }
    m.vitesse = 4.3
  }
  compte = () => this.pris.length
  image(dt: number) {
    const { m } = this
    const j = m.marcheur
    for (const p of [...this.libres]) {
      const d = Math.hypot(p.x - j.x, p.z - j.z)
      if (d < 0.85) {
        this.libres = this.libres.filter((q) => q !== p)
        this.pris.push(p)
        p.marcheur.arreter()
        p.etat = 'face'
        p.corps.faire('rire')
        jouerTape()
        jouerSerie(this.pris.length)
        jouerRire(1.45)
        m.feter(p, 6)
        continue
      }
      const reste = this.pause.get(p)! - dt
      this.pause.set(p, reste)
      if (reste > 0 && !p.marcheur.arrive) {
        p.corps.faire(d < 4 ? 'courir' : '')
        continue
      }
      // Il fuit : parmi quelques endroits au hasard, le plus loin de l'enfant. Il se fatigue un peu à la longue.
      this.pause.set(p, 0.7 + Math.random() * 0.8)
      if (d > 5.5 && Math.random() < 0.6) {
        p.marcheur.arreter()
        p.corps.faire('grimace')
        continue
      }
      let [mieux, note] = [p.marcheur as Point, -Infinity]
      for (let i = 0; i < 7; i++) {
        const q = m.terrain.pointAuHasard(p.marcheur, 4.5)
        if (q.x > 18.4 && q.z < 9.6) continue // pas dans la classe
        const v = Math.hypot(q.x - j.x, q.z - j.z) + Math.random() * 2.5
        if (v > note) [mieux, note] = [q, v]
      }
      p.vitesse = Math.max(1.9, p.vitesse - 0.02)
      p.marcheur.aller(mieux, true)
    }
    // Ceux qui sont pris suivent en sautillant.
    if (!this.libres.length) {
      if (!this.fin) {
        jouerBravo()
        for (const p of this.pris) p.corps.faire('danser')
        m.joueur.faire('danser')
        m.feter(j, 16)
        m.reussir('chat')
      }
      this.fin += dt
      if (this.fin > 4) m.arreterPartie()
    }
  }
  finir() {
    this.m.vitesse = 3.6
    for (const p of [...this.libres, ...this.pris]) {
      p.muet = false
      p.vitesse = 1.9
      p.marcheur.arreter()
    }
    this.m.renvoyer()
  }
}

// ---------- Les billes ----------
interface Bille {
  o: Mesh
  x: number
  z: number
  vx: number
  vz: number
  r: number
  dehors: boolean
}
const COULEURS_BILLES = [['#3a8ee6', '#ffc531'], ['#e85d9e', '#ffffff'], ['#2fb380', '#fff3b8'], ['#8e6cef', '#7cc7ee'], ['#f0803c', '#ffffff'], ['#e8483f', '#ffc531'], ['#4bb7d8', '#e85d9e']]
const formeBille = (r: number, [a, b]: string[]) => [bille(a, 0, 0, 0, r), bille(b, r * 0.1, 0, 0, [r * 0.95, r * 0.32, r * 0.97], { rz: 0.5 }), bille('#ffffff', -r * 0.42, r * 0.66, r * 0.42, r * 0.17)]
const ROND = 1.3

export class Billes implements Partie {
  private m: Ecole
  private billes: Bille[] = []
  private calot: Bille
  private gagnees: Mesh[] = []
  private fil: Mesh
  private tire: { x: number; z: number } | null = null
  private roule = false
  private reste = 0
  private essais = 0
  private depart = { x: BILLES.x, z: BILLES.z + 1.75 }

  constructor(m: Ecole) {
    this.m = m
    this.calot = this.creer(0.17, ['#fff3dc', '#e8483f'], this.depart.x, this.depart.z)
    this.fil = m.objet([boite(0.09, 0.02, 1, '#ffffff', 0, 0, 0.5, {}, 0.01)], 0, 0.03, 0)
    this.fil.visible = false
    this.poser()
  }
  private creer(r: number, c: string[], x: number, z: number): Bille {
    return { o: this.m.objet(formeBille(r, c), x, r, z), x, z, vx: 0, vz: 0, r, dehors: false }
  }
  private poser() {
    this.billes = COULEURS_BILLES.map((c, i) => {
      const a = (i / 6) * PI * 2
      return this.creer(0.11, c, BILLES.x + (i < 6 ? Math.sin(a) * 0.36 : 0), BILLES.z + (i < 6 ? Math.cos(a) * 0.36 : 0))
    })
  }
  cadre = (): Cadre => ({ x: BILLES.x, y: 0, z: BILLES.z + 0.35, haut: 4.3, large: 3.5, pente: 1.02 })
  compte = () => this.gagnees.length

  toucher(d: Doigt) {
    if (this.roule) return
    if (d.sorte === 'leve') {
      const t = this.tire
      this.tire = null
      this.fil.visible = false
      if (!t) return
      const [dx, dz] = [t.x - this.calot.x, t.z - this.calot.z]
      const l = Math.hypot(dx, dz)
      if (l < 0.25) return
      // On lance vers là où le doigt est allé, d'autant plus fort qu'il est allé loin.
      const force = Math.min(l, 2.4) * 2.6 + 0.8
      this.calot.vx = (dx / l) * force
      this.calot.vz = (dz / l) * force
      this.roule = true
      this.essais++
      this.m.joueur.faire('lancer')
      jouerBille(0.6)
      return
    }
    this.tire = { ...d.sol }
  }
  image(dt: number) {
    const { m } = this
    m.glisser(BILLES.x - 0.75, 0, BILLES.z + 1.95, PI - 0.7, dt)
    if (this.tire) {
      const [dx, dz] = [this.tire.x - this.calot.x, this.tire.z - this.calot.z]
      const l = Math.min(2.4, Math.hypot(dx, dz))
      this.fil.visible = l > 0.25
      this.fil.position.set(this.calot.x, 0.03, this.calot.z)
      this.fil.rotation.y = Math.atan2(dx, dz)
      this.fil.scale.set(1 + l * 0.5, 1, l)
    }
    if (!this.roule) return
    const toutes = [this.calot, ...this.billes.filter((b) => !b.dehors)]
    for (let pas = 0; pas < 4; pas++) {
      const h = dt / 4
      for (const b of toutes) {
        b.x += b.vx * h
        b.z += b.vz * h
        const v = Math.hypot(b.vx, b.vz)
        const f = v > 0.001 ? Math.max(0, v - 1.25 * h) / v : 0
        b.vx *= f
        b.vz *= f
      }
      for (let i = 0; i < toutes.length; i++)
        for (let j = i + 1; j < toutes.length; j++) {
          const [a, b] = [toutes[i], toutes[j]]
          const [dx, dz] = [b.x - a.x, b.z - a.z]
          const d = Math.hypot(dx, dz) || 1e-4
          if (d > a.r + b.r) continue
          const [nx, nz] = [dx / d, dz / d]
          const trop = (a.r + b.r - d) / 2
          a.x -= nx * trop
          a.z -= nz * trop
          b.x += nx * trop
          b.z += nz * trop
          const choc = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
          if (choc <= 0) continue
          const [ma, mb] = [a.r ** 3, b.r ** 3]
          const q = (1.92 * choc) / (ma + mb)
          a.vx -= q * mb * nx
          a.vz -= q * mb * nz
          b.vx += q * ma * nx
          b.vz += q * ma * nz
          jouerBille(Math.min(1, choc / 3))
        }
    }
    for (const b of toutes) {
      b.o.position.set(b.x, b.r, b.z)
      b.o.rotation.x += (b.vz * dt) / b.r
      b.o.rotation.z -= (b.vx * dt) / b.r
      if (b !== this.calot && Math.hypot(b.x - BILLES.x, b.z - BILLES.z) > ROND + 0.05) this.gagner(b)
    }
    this.reste = toutes.every((b) => Math.hypot(b.vx, b.vz) < 0.05) ? this.reste + dt : 0
    if (this.reste < 0.25) return
    this.roule = false
    this.reste = 0
    Object.assign(this.calot, { x: this.depart.x, z: this.depart.z, vx: 0, vz: 0 })
    this.calot.o.position.set(this.depart.x, this.calot.r, this.depart.z)
    m.joueur.faire('accroupi')
    if (this.billes.every((b) => b.dehors)) {
      jouerBravo()
      m.feter(BILLES, 16)
      this.poser()
    }
  }
  private gagner(b: Bille) {
    b.dehors = true
    b.vx = b.vz = 0
    const n = this.gagnees.length
    this.gagnees.push(b.o)
    if (n >= 2) this.m.reussir('billes')
    // Rangée à côté, bien alignée.
    b.x = BILLES.x + 1.62 + (Math.floor(n / 7) % 3) * 0.28
    b.z = BILLES.z + 1.2 - (n % 7) * 0.3
    b.o.position.set(b.x, b.r, b.z)
    if (n >= 21) this.gagnees[n - 21].visible = false
    jouerPaire()
    this.m.feter(b, 4)
  }
  indice(): Indice | null {
    return this.roule || this.tire || this.essais > 1 ? null : { de: [this.calot.x, 0.1, this.calot.z], vers: [BILLES.x, 0, BILLES.z - 0.6] }
  }
  finir() {
    for (const o of [this.calot.o, this.fil, ...this.billes.map((b) => b.o), ...this.gagnees]) o.removeFromParent()
    this.m.placer(BILLES.x, BILLES.z + 2)
  }
}

// ---------- Le panier ----------
export class Panier implements Partie {
  readonly degage = true
  private m: Ecole
  private ballon: Mesh
  private points: Mesh[]
  private phase = 0
  private vol: { t: number; force: number; reussi: boolean } | null = null
  private paniers = 0
  private rates = 0
  private pause = 0.6

  constructor(m: Ecole) {
    this.m = m
    m.joueur.faire('viser')
    this.ballon = m.objet([bille('#f0803c', 0, 0, 0, 0.17), anneau(0.168, 0.007, '#7a3a1c', {}), anneau(0.168, 0.007, '#7a3a1c', { ry: PI / 2 }), anneau(0.168, 0.007, '#7a3a1c', { rx: PI / 2 })], PANIER.tir + 0.3, 1.4, PANIER.z)
    this.points = Array.from({ length: 11 }, (_, i) => {
      const o = m.objet([bille('#ffffff', 0, 0, 0, 0.075 - i * 0.002)], 0, 0, 0, false, new MeshBasicMaterial({ color: '#ffffff' }))
      return o
    })
  }
  cadre = (): Cadre => ({ x: (PANIER.tir + PANIER.x) / 2, y: 1.75, z: PANIER.z, haut: 4.6, large: 5.6, pente: 0.24 })
  compte = () => this.paniers

  /** La courbe du ballon : `force` = 0 tombe pile dans le panier. */
  private courbe(t: number, force: number): [number, number, number] {
    const { x: x0, y: y0, z: z0 } = this.mains
    const portee = PANIER.x - 0.62 - x0 + force
    return [x0 + portee * t, y0 + (PANIER.y - y0) * t + 6.4 * t * (1 - t), z0 + (PANIER.z - z0) * t]
  }
  /** Entre les deux mains, devant la poitrine : là où est le ballon avant de partir. */
  private mains = new Vector3()
  private tenir() {
    const g = this.m.joueur.groupe
    g.updateMatrixWorld()
    g.localToWorld(this.mains.set(0, 1.08, 0.6))
  }
  private get force() {
    return Math.sin(this.phase) * 1.35
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.vol || this.pause > 0) return
    const f = this.force
    const reussi = Math.abs(f) < 0.36
    this.vol = { t: 0, force: reussi ? f * 0.15 : f, reussi }
    this.m.joueur.faire('tirer')
    jouerSaut()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(PANIER.tir, 0, PANIER.z, PI / 2 - 0.35, dt)
    this.pause -= dt
    const v = this.vol
    const bon = Math.abs(this.force) < 0.36
    if (!v) {
      if (this.pause <= 0) {
        this.phase += dt * (1.5 + Math.min(1, this.paniers * 0.06))
        m.joueur.faire('viser')
      }
      this.tenir()
      this.ballon.position.copy(this.mains)
    } else {
      v.t += dt / 0.95
      const [x, y, z] = this.courbe(Math.min(v.t, 1), v.force)
      if (v.t <= 1) this.ballon.position.set(x, y, z)
      else {
        // Il traverse le filet, ou rebondit par terre.
        const s = v.t - 1
        const [cx] = this.courbe(1, v.force)
        const haut = PANIER.y - 5.5 * s * s
        const sol = 0.17
        this.ballon.position.set(v.reussi ? cx : cx - s * 1.1, haut > sol ? haut : sol + Math.abs(Math.sin((s - 0.6) * 5)) * 0.5 * Math.max(0, 1.6 - s), PANIER.z + (v.reussi ? 0 : s * 0.5))
        if (s - dt / 0.95 <= 0) {
          if (v.reussi) {
            this.paniers++
            this.rates = 0
            jouerSerie((this.paniers - 1) % 10)
            jouerPaire()
            m.feter({ x: PANIER.x - 0.6, z: PANIER.z }, 9, 2)
            m.joueur.faire('encourager')
            if (this.paniers % 5 === 0) jouerBravo()
            m.reussir('panier')
          } else {
            this.rates++
            jouerRebond()
          }
        }
        if (s > 1.5) {
          this.vol = null
          this.pause = 0.25
        }
      }
      this.ballon.rotation.z -= dt * 7
    }
    this.points.forEach((o, i) => {
      o.visible = !v && this.pause <= 0
      const [x, y, z] = this.courbe((i + 1.6) / 12, this.force)
      o.position.set(x, y, z)
      ;(o.material as MeshBasicMaterial).color.set(bon ? '#5fe08a' : '#ffffff')
    })
  }
  indice(): Indice | null {
    return !this.vol && Math.abs(this.force) < 0.4 && (this.paniers < 1 || this.rates > 1) ? { de: [PANIER.tir + 0.9, 1, PANIER.z] } : null
  }
  finir() {
    for (const o of [this.ballon, ...this.points]) o.removeFromParent()
    this.m.placer(PANIER.tir, PANIER.z)
  }
}

export const POSTES_CORDE: Poste[] = [
  { ou: [CORDE.x - CORDE.demi, CORDE.z], angle: PI / 2, geste: 'tournerCorde' },
  { ou: [CORDE.x + CORDE.demi, CORDE.z], angle: -PI / 2, geste: 'tournerCorde' },
]
