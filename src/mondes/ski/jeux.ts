import { CircleGeometry, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry } from 'three'
import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { contraste } from '../../personnage/dessin'
import { jouerBravo, jouerGorgee, jouerNeige, jouerPas, jouerPatin, jouerPop, jouerRire, jouerSaut, jouerSerie } from '../../ui/bruitages'
import { vers, type Passant } from '../base/gens'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { serie } from '../decor/nature'
import { boule, etoile, NEIGE } from './decor'
import { tasseChaude } from './gestes'
import { ANGE, BATAILLE, BONHOMME, CHALET, PATINOIRE } from './plan'
import type { Station } from './ski'

/* Les jeux du village : le bonhomme de neige, les boules de neige, la patinoire, le chocolat chaud, les anges. */

const PI = Math.PI
const doux = (k: number) => k * k * (3 - 2 * k)
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const oter = (o?: Mesh | null) => {
  o?.removeFromParent()
  o?.geometry.dispose()
}

// ---------- Le bonhomme de neige ----------
const COULEURS_LAINE = ['#e8483f', '#3a8ee6', '#ffc531', '#1fb3a6', '#e85d9e', '#8e6cef']
type Deco = 'carotte' | 'bonnet' | 'echarpe' | 'branches' | 'boutons'
const RAYONS = [0.56, 0.42, 0.31]
const HAUTS = [0.46, 1.18, 1.72]
/** Ce que l'on ajoute au bonhomme, tout fait autour de ses trois boules. */
function deco(d: Deco, i: number): Pieces {
  const c = COULEURS_LAINE[i % 6]
  if (d === 'carotte') return [cone(0.06, 0.4, '#f0803c', 0, 1.51, 0.46, { rx: PI / 2 })]
  if (d === 'branches') return [-1, 1].flatMap((s) => [tube(0.022, 0.032, 0.72, '#6b4a32', s * 0.36, 1.22, 0.02, { rz: -s * 0.95 }, 7), ...[0.3, 1.5].map((a) => tube(0.012, 0.018, 0.22, '#6b4a32', s * (0.58 + Math.sin(a) * 0.1), 1.62 + Math.cos(a) * 0.1, 0.02, { rz: -s * a }, 6))])
  if (d === 'boutons') return [...[-1, 1].map((s) => bille('#23262b', s * 0.115, 1.8, 0.283, 0.036)), ...serie(6, (k) => bille('#23262b', (k - 2.5) * 0.05, 1.6 + Math.abs(k - 2.5) * 0.014, Math.sqrt(0.312 ** 2 - ((k - 2.5) * 0.05) ** 2 - (0.12 - Math.abs(k - 2.5) * 0.014) ** 2), 0.021)), ...serie(3, (k) => bille('#23262b', 0, 1.34 - k * 0.14, 0.385 + (k === 1 ? 0.035 : 0), 0.036))]
  if (d === 'echarpe') return [tube(0.285, 0.315, 0.13, c, 0, 1.44, 0, {}, 24), boite(0.14, 0.42, 0.06, c, 0.17, 1.08, 0.37, { rx: -0.16, rz: 0.1 }, 0.025), ...[0, 0.12].map((y) => boite(0.146, 0.045, 0.066, contraste(c), 0.172, 1.14 + y, 0.382 - y * 0.1, { rx: -0.16, rz: 0.1 }, 0.01))]
  return [tube(0.21, 0.305, 0.22, c, 0, 1.87, 0, {}, 24), bille(c, 0, 2.08, 0, [0.21, 0.13, 0.21]), tube(0.32, 0.32, 0.09, contraste(c), 0, 1.86, 0, {}, 24), bille('#ffffff', 0, 2.24, 0, 0.1)]
}
/** Une boule que l'on roule : quelques bosses, pour voir qu'elle tourne. */
const grosse = (): Pieces => [bille(NEIGE, 0, 0, 0, 1), ...serie(16, (i) => {
  const y = 1 - ((i + 0.5) / 16) * 2
  const r = Math.sqrt(1 - y * y)
  return bille(i % 2 ? '#dde8f4' : '#ffffff', Math.sin(i * 2.4) * r * 0.9, y * 0.9, Math.cos(i * 2.4) * r * 0.9, 0.135)
})]

/** On roule trois boules, on habille le bonhomme, et il se met à danser. Il reste ensuite dans le village. */
export class Bonhomme implements Partie {
  readonly degage = true
  private m: Station
  private boules: Mesh[] = []
  private decos = new Map<Deco, { o: Mesh; i: number }>()
  private etape: 'roule' | 'pose' | 'habille' | 'vit' = 'roule'
  private t = 0
  private x = BONHOMME.x + 2.4
  private z = BONHOMME.z + 2.6
  private r = 0.14
  private sens = -PI / 2
  private but: { x: number; z: number } | null = null
  private tourne = new Quaternion()
  constructor(m: Station) {
    this.m = m
    // On en refait un tout neuf.
    m.bonhomme?.children.forEach((o) => (o as Mesh).geometry.dispose())
    m.bonhomme?.removeFromParent()
    m.bonhomme = null
    this.nouvelle()
  }
  get boutons(): Bouton[] {
    return this.etape === 'habille' || this.etape === 'vit' ? [{ id: 'carotte', nom: 'Le nez', image: 'carotte' }, { id: 'boutons', nom: 'Les yeux et les boutons', image: 'charbon' }, { id: 'bonnet', nom: 'Le bonnet', image: 'bonnetSki' }, { id: 'echarpe', nom: "L'écharpe", image: 'echarpe' }, { id: 'branches', nom: 'Les bras', image: 'branches' }] : []
  }
  private nouvelle() {
    this.etape = 'roule'
    this.r = 0.14
    this.but = null
    this.tourne.identity()
    this.boules.push(this.m.objet(grosse(), this.x, this.r, this.z, true))
  }
  cadre = (): Cadre => (this.etape === 'roule' || this.etape === 'pose' ? { x: BONHOMME.x, y: 0.75, z: BONHOMME.z + 1.4, haut: 5.2, large: 6.4, pente: 0.5 } : { x: BONHOMME.x + 0.5, y: 1.2, z: BONHOMME.z, haut: 3.6, large: 3.1, pente: 0.16 })
  toucher(d: Doigt) {
    if (this.etape === 'roule') {
      if (d.sorte === 'leve') this.but = null
      else this.but = { x: borne(d.sol.x, BONHOMME.x - 3, BONHOMME.x + 3), z: borne(d.sol.z, BONHOMME.z - 0.6, BONHOMME.z + 4.2) }
    } else if (d.sorte === 'pose' && this.etape === 'vit' && this.m.pres(d.ecran, BONHOMME.x, 1.1, BONHOMME.z, 0.9)) {
      // On le chatouille.
      this.t = 0
      jouerRire(0.8)
      this.m.poudre(BONHOMME.x, 1.6, BONHOMME.z + 0.3, 12, 0.7)
    }
  }
  choisir(id: string) {
    const d = id as Deco
    const avant = this.decos.get(d)
    const i = avant ? avant.i + 1 : Math.floor(Math.random() * 6)
    if (avant && (d === 'carotte' || d === 'branches' || d === 'boutons')) {
      // Déjà là : il gigote, et l'on entend que ça a répondu.
      this.gigote = 0
      return jouerPop()
    }
    oter(avant?.o)
    const o = this.m.objet(deco(d, i), 0, 0, 0, true)
    o.removeFromParent()
    this.boules[0].parent!.add(o)
    o.position.set(BONHOMME.x, 0.05, BONHOMME.z)
    this.decos.set(d, { o, i })
    this.gigote = 0
    jouerSerie(this.decos.size)
    this.m.feter({ x: BONHOMME.x, z: BONHOMME.z + 0.5 }, 3, { carotte: 1.7, boutons: 1.4, bonnet: 2.1, echarpe: 1.4, branches: 1.4 }[d])
    if (this.decos.size < 5 || this.etape === 'vit') return
    this.etape = 'vit'
    this.t = 0
    jouerBravo()
    this.m.feter({ x: BONHOMME.x, z: BONHOMME.z + 0.6 }, 16, 1.2)
    this.m.joueur.faire('danser')
    this.m.reussi('bonhomme')
  }
  private gigote = 9

  image(dt: number) {
    const { m } = this
    this.t += dt
    this.gigote += dt
    if (this.etape === 'roule') return this.rouler(dt)
    if (this.etape === 'pose') {
      const n = this.boules.length - 1
      const k = Math.min(1, this.t / 0.75)
      const o = this.boules[n]
      o.position.set(this.x + (BONHOMME.x - this.x) * doux(k), this.r + (HAUTS[n] - this.r) * k + Math.sin(k * PI) * 0.8, this.z + (BONHOMME.z - this.z) * doux(k))
      if (k < 1) return
      m.eclater(BONHOMME.x, HAUTS[n] - RAYONS[n] * 0.7, BONHOMME.z + 0.3, 16)
      jouerSerie(n * 3)
      this.x = m.joueur.groupe.position.x
      this.z = borne(m.joueur.groupe.position.z, BONHOMME.z + 1.3, BONHOMME.z + 4)
      if (n < 2) return this.nouvelle()
      this.etape = 'habille'
      this.t = 0
      m.joueur.faire()
      return
    }
    m.glisser(BONHOMME.x + 1.25, 0, BONHOMME.z + 0.3, -0.25, dt, 5)
    // Il gigote quand on lui met quelque chose, et danse quand il est fini.
    const vit = this.etape === 'vit'
    const g = Math.max(0, 1 - this.gigote / 0.5)
    const tangue = vit ? Math.sin(m.temps * 5) * 0.09 : Math.sin(this.gigote * 26) * 0.05 * g
    const saut = vit ? Math.abs(Math.sin(m.temps * 5)) * 0.1 : 0
    this.boules.forEach((o, i) => this.pencher(o, HAUTS[i], tangue, saut))
    for (const { o } of this.decos.values()) this.pencher(o, 0, tangue, saut)
  }
  /** Tout penche autour des pieds. */
  private pencher(o: Mesh, y: number, a: number, saut: number) {
    o.position.set(BONHOMME.x - Math.sin(a) * y, 0.05 + Math.cos(a) * y - (y ? 0.05 : 0) + saut, BONHOMME.z)
    if (y) o.rotation.set(0, 0, a)
    else o.rotation.z = a
  }
  private rouler(dt: number) {
    const { m } = this
    const n = this.boules.length - 1
    const o = this.boules[n]
    let v = 0
    if (this.but) {
      const [dx, dz] = [this.but.x - this.x, this.but.z - this.z]
      const d = Math.hypot(dx, dz)
      if (d > 0.12) {
        v = Math.min(3.4, d * 5)
        this.sens = vers(this.sens, Math.atan2(dx, dz), dt * 9)
        const [ax, az] = [this.x, this.z]
        this.x += (dx / d) * v * dt
        this.z += (dz / d) * v * dt
        // Elle contourne le bonhomme commencé.
        const [bx, bz] = [this.x - BONHOMME.x, this.z - BONHOMME.z]
        const [b, mini] = [Math.hypot(bx, bz) || 1, n ? 0.62 + this.r : 0]
        if (b < mini) [this.x, this.z] = [BONHOMME.x + (bx / b) * mini, BONHOMME.z + (bz / b) * mini]
        const pas = Math.hypot(this.x - ax, this.z - az)
        this.r = Math.min(RAYONS[n], this.r + pas * (0.055 - n * 0.006))
        this.tourne.premultiply(new Quaternion().setFromAxisAngle(new Vector3(dz / d, 0, -dx / d), pas / this.r))
        jouerPas()
        if (Math.random() < dt * 16) m.poudre(this.x, 0.05, this.z, 2, 0.5)
      }
    }
    o.position.set(this.x, this.r * 0.94, this.z)
    o.scale.setScalar(this.r)
    o.quaternion.copy(this.tourne)
    // L'enfant pousse derrière.
    const recul = this.r + 0.42
    m.glisser(this.x - Math.sin(this.sens) * recul, 0, this.z - Math.cos(this.sens) * recul, this.sens, dt, 14)
    m.joueur.faire(v > 0.3 ? 'roulerBoule' : 'saluer')
    if (this.r < RAYONS[n]) return
    this.etape = 'pose'
    this.t = 0
    m.joueur.faire('encourager')
    jouerSaut()
  }
  indice(): Indice | null {
    if (this.etape !== 'roule' || this.but || this.boules.length > 1) return null
    return { de: [this.x, this.r, this.z], vers: [this.x - 2.6, 0.2, this.z + 0.7] }
  }
  finir() {
    const { m } = this
    if (this.etape === 'habille' || this.etape === 'vit') {
      // Fini ou presque : il reste au village.
      const tout = m.garder([...this.boules, ...[...this.decos.values()].map((d) => d.o)])
      this.boules.forEach((o, i) => this.pencher(o, HAUTS[i], 0, 0))
      for (const { o } of this.decos.values()) this.pencher(o, 0, 0, 0)
      m.bonhomme = tout
    } else this.boules.forEach(oter)
    m.placer(BONHOMME.x + 0.6, BONHOMME.z + 1.7)
  }
}

// ---------- La bataille de boules de neige ----------
interface Rival {
  p: Passant
  x: number
  z: number
  t: number
  etat: 'cache' | 'sort' | 'vise' | 'touche'
  duree: number
  bas: number
}
interface Vol {
  o: Mesh
  de: Vector3
  a: Vector3
  t: number
  duree: number
  cible: Rival | null
  aMoi: boolean
}
const MOI = { x: BATAILLE.x, z: BATAILLE.z + 0.95 }
export class Bataille implements Partie {
  readonly degage = true
  private m: Station
  private rivaux: Rival[]
  private vols: Vol[] = []
  private touches = 0
  private geste = 0
  private recu = 0
  private munitions: Mesh
  constructor(m: Station) {
    this.m = m
    const gens = [m.papa, ...m.copains.slice(0, 2)]
    this.rivaux = gens.map((p, i) => {
      const [x, z] = BATAILLE.murs[[1, 0, 2][i]]
      p.etat = 'mene'
      p.allure = 0
      return { p, x, z: z - 0.55, t: -0.4 - i * 0.7, etat: 'cache', duree: 1, bas: p.corps.hauteur + 0.1 }
    })
    this.munitions = m.objet(serie(6, (i) => bille(NEIGE, (i % 3) * 0.2 - 0.2 + (i > 2 ? 0.1 : 0), i > 2 ? 0.25 : 0.1, i > 2 ? 0 : 0.03, 0.11)), MOI.x + 0.85, 0.05, MOI.z, true)
    this.image(0)
  }
  compte = () => this.touches
  cadre = (): Cadre => ({ x: BATAILLE.x, y: 1.25, z: BATAILLE.z - 2.2, haut: 5.6, large: 7.8, pente: 0.27 })
  private lancer(de: Vector3, a: Vector3, duree: number, cible: Rival | null, aMoi = false) {
    this.vols.push({ o: this.m.objet(boule(0.14), de.x, de.y, de.z, true), de, a, t: 0, duree, cible, aMoi })
  }
  toucher(d: Doigt) {
    // Le temps de refaire une boule : on ne tapote pas plus vite que ça.
    if (d.sorte !== 'pose' || this.recu > 0.7 || this.geste > 0.27) return
    const { m } = this
    const r = this.rivaux.filter((q) => q.etat !== 'touche' && m.pres(d.ecran, q.x, 1.25, q.z, 0.85)).sort((a, b) => Number(a.etat === 'cache') - Number(b.etat === 'cache'))[0]
    const a = r ? new Vector3(r.x, r.etat === 'cache' ? 0.95 : 1.3, r.etat === 'cache' ? r.z + 0.7 : r.z + 0.3) : new Vector3(borne(d.sol.x, 1.5, 15), 0.1, borne(d.sol.z, 11, BATAILLE.z - 1))
    this.geste = 0.45
    m.joueur.faire('lancerBoule')
    m.joueur.groupe.rotation.y = Math.atan2(a.x - MOI.x, a.z - MOI.z)
    jouerPop()
    this.lancer(new Vector3(MOI.x + 0.2, 1.15, MOI.z - 0.35), a, 0.42, r ?? null)
  }
  image(dt: number) {
    const { m } = this
    m.glisser(MOI.x, 0, MOI.z, m.joueur.groupe.rotation.y, dt)
    if (!this.pose) {
      m.joueur.groupe.rotation.y = PI
      this.pose = true
    }
    this.recu -= dt
    this.geste -= dt
    if (this.recu <= 0 && this.geste <= 0) {
      m.joueur.faire('viserBoule', ['bouleMain'])
      m.joueur.groupe.rotation.y = vers(m.joueur.groupe.rotation.y, PI, dt * 4)
    }
    const dehors = this.rivaux.filter((r) => r.etat !== 'cache').length
    for (const r of this.rivaux) {
      r.t += dt
      const corps = r.p.corps
      if (r.etat === 'cache' && r.t > r.duree && dehors < 2) {
        r.etat = 'sort'
        r.t = 0
        r.duree = Math.max(1.5, 2.6 - this.touches * 0.05)
        corps.faire('saluer')
        jouerMotCourt(r.p.hauteur)
      } else if (r.etat === 'sort' && r.t > r.duree) {
        r.etat = 'vise'
        r.t = 0
        corps.faire('viserBoule', ['bouleMain'])
      } else if (r.etat === 'vise' && r.t > 0.9) {
        // La plupart s'écrasent sur notre mur ; de temps en temps, on en reçoit une, et l'on rit.
        const surMoi = this.recu < -4 && Math.random() < 0.4
        corps.faire('lancerBoule')
        this.lancer(new Vector3(r.x, 1.5, r.z + 0.4), surMoi ? new Vector3(MOI.x, 0.95, MOI.z - 0.3) : new Vector3(BATAILLE.x + (Math.random() - 0.5) * 2, 0.72, BATAILLE.z - 0.2), 0.85, null, surMoi)
        this.cacher(r, 0.35)
      } else if (r.etat === 'touche' && r.t > 1.25) this.cacher(r)
      const but = r.etat === 'cache' && r.t > 0 ? -r.bas : 0
      r.p.corps.groupe.position.set(r.x, corps.groupe.position.y + (but - corps.groupe.position.y) * (dt ? Math.min(1, dt * 9) : 1), r.z)
      corps.groupe.rotation.set(0, 0, 0)
      // Baissé derrière son mur, on ne le voit plus du tout.
      corps.groupe.visible = corps.groupe.position.y > -r.bas + 0.12
    }
    for (const v of [...this.vols]) {
      v.t += dt
      const k = Math.min(1, v.t / v.duree)
      // Elle suit celui qu'elle vise.
      v.o.position.lerpVectors(v.de, v.a, k)
      v.o.position.y += Math.sin(k * PI) * (v.aMoi || !v.cible ? 0.9 : 0.6)
      if (k < 1) continue
      oter(v.o)
      this.vols = this.vols.filter((q) => q !== v)
      m.eclater(v.a.x, v.a.y, v.a.z, 18)
      if (v.aMoi) {
        this.recu = 1.2
        m.joueur.faire('recevoirBoule')
        jouerRire(1.45)
      }
      const r = v.cible
      if (!r || r.etat === 'cache' || r.etat === 'touche') continue
      r.etat = 'touche'
      r.t = 0
      r.p.corps.faire('recevoirBoule')
      jouerRire(r.p.hauteur)
      this.touches++
      jouerSerie((this.touches - 1) % 10)
      m.feter({ x: r.x, z: r.z + 0.6 }, 5, 1.7)
      if (this.touches % 6) continue
      jouerBravo()
      m.feter({ x: MOI.x, z: MOI.z - 0.4 }, 12, 1.4)
      m.reussi('bataille')
    }
  }
  private pose = false
  private cacher(r: Rival, retard = 0) {
    r.etat = 'cache'
    r.t = -retard
    r.duree = 0.6 + Math.random() * 1.1
  }
  indice(): Indice | null {
    const r = this.rivaux.find((q) => q.etat === 'sort' && q.t > 0.5)
    return this.touches < 2 && r ? { de: [r.x, 1.25, r.z + 0.3] } : null
  }
  finir() {
    oter(this.munitions)
    this.vols.forEach((v) => oter(v.o))
    for (const { p } of this.rivaux) {
      p.corps.groupe.visible = true
      p.corps.groupe.position.y = 0
      if (p.poste) p.aller(p.poste, true)
    }
    this.m.placer(MOI.x, MOI.z + 0.2)
  }
}
const jouerMotCourt = (h: number) => jouerRire(h * 1.05)

// ---------- La patinoire ----------
const GLACE = { x0: PATINOIRE.x - PATINOIRE.l / 2 + 0.55, x1: PATINOIRE.x + PATINOIRE.l / 2 - 0.55, z0: PATINOIRE.z - PATINOIRE.p / 2 + 0.55, z1: PATINOIRE.z + PATINOIRE.p / 2 - 0.55 }
const TRAITS = 130
export class Patinoire implements Partie {
  readonly degage = true
  readonly suivi = true
  private m: Station
  private x = PATINOIRE.x
  private z = PATINOIRE.z + 1
  private vx = 0
  private vz = 0
  private angle = 0
  private but: { x: number; z: number } | null = null
  private tour = 0
  private pris = 0
  private etoiles: { o: Mesh; vue: number }[]
  private traits: InstancedMesh
  private numero = 0
  private dernier = { x: this.x, z: this.z }
  private lames: Mesh[]
  constructor(m: Station) {
    this.m = m
    this.etoiles = serie(4, (i) => ({ o: m.objet(etoile(), [28, 33.6, 34.4, 28.8][i], 0.6, [12.4, 15.6, 12, 15.8][i]), vue: 0 }))
    // Deux lames sous ses bottes, et la trace fine qu'elles laissent.
    this.lames = [0, 1].map(() => m.objet([boite(0.035, 0.05, 0.36, '#c3ccd8', 0, 0, 0.03, {}, 0.01), boite(0.05, 0.03, 0.26, '#8d95a8', 0, 0.045, 0.02, {}, 0.01)], 0, 0.05, 0))
    this.traits = new InstancedMesh(new PlaneGeometry(0.035, 1).rotateX(-PI / 2) as BufferGeometry, new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), TRAITS)
    this.traits.frustumCulled = false
    const vide = new Matrix4().makeScale(0, 0, 0)
    serie(TRAITS, (i) => this.traits.setMatrixAt(i, vide))
    m.scene.add(this.traits)
    // Maman patine aussi, tranquillement.
    m.maman.etat = 'mene'
    m.maman.allure = 0
  }
  compte = () => this.pris
  cadre = (): Cadre => ({ x: PATINOIRE.x + (this.x - PATINOIRE.x) * 0.35, y: 0.75, z: PATINOIRE.z + 0.3 + (this.z - PATINOIRE.z) * 0.3, haut: 5.4, large: 6.2, pente: 0.42 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.but = null
      return
    }
    if (d.sorte === 'pose' && this.tour <= 0 && this.m.pres(d.ecran, this.x, 0.75, this.z, 0.6)) {
      // Une pirouette !
      this.tour = 1.7
      this.but = null
      this.m.joueur.faire('pirouette')
      jouerSaut()
      return
    }
    if (this.tour <= 0) this.but = { x: borne(d.sol.x, GLACE.x0, GLACE.x1), z: borne(d.sol.z, GLACE.z0, GLACE.z1) }
  }
  image(dt: number) {
    const { m } = this
    if (this.but) {
      const [dx, dz] = [this.but.x - this.x, this.but.z - this.z]
      const d = Math.hypot(dx, dz)
      if (d > 0.25) {
        const f = 6 * Math.min(1, d / 1.2)
        this.vx += (dx / d) * f * dt
        this.vz += (dz / d) * f * dt
      }
    }
    // Ça glisse : on continue longtemps sans pousser.
    const frein = Math.exp(-dt * 0.95)
    this.vx *= frein
    this.vz *= frein
    const v = Math.hypot(this.vx, this.vz)
    if (v > 3.6) [this.vx, this.vz] = [(this.vx / v) * 3.6, (this.vz / v) * 3.6]
    this.x += this.vx * dt
    this.z += this.vz * dt
    // Au bord, on rebondit doucement.
    if (this.x < GLACE.x0 || this.x > GLACE.x1) {
      this.x = borne(this.x, GLACE.x0, GLACE.x1)
      this.vx *= -0.45
    }
    if (this.z < GLACE.z0 || this.z > GLACE.z1) {
      this.z = borne(this.z, GLACE.z0, GLACE.z1)
      this.vz *= -0.45
    }
    if (this.tour > 0) {
      this.tour -= dt
      const vite = Math.min(1, this.tour / 0.5, (1.75 - this.tour) / 0.25)
      this.angle += vite * 17 * dt
      if (Math.random() < dt * 30) m.poudre(this.x, 0.04, this.z, 1, 0.5)
      if (this.tour <= 0) {
        jouerBravo()
        m.feter({ x: this.x, z: this.z }, 8, 1.4)
        m.joueur.faire('encourager')
        this.salut = 0.8
      }
    } else {
      this.salut -= dt
      this.angle = vers(this.angle, v > 0.4 ? Math.atan2(this.vx, this.vz) : 0, dt * (v > 0.4 ? 6 : 1.6))
      if (this.salut <= 0) m.joueur.faire(this.but && v > 0.3 ? 'patiner' : 'glisserPied')
      if (this.but && v > 0.6) jouerPatin()
    }
    const g = m.joueur.groupe
    g.position.set(this.x, 0.085, this.z)
    g.rotation.set(0, this.angle, 0)
    this.lames.forEach((o, i) => {
      const s = i ? 1 : -1
      const pas = this.but && this.tour <= 0 ? Math.sin(m.temps * 4.4) * s * 0.12 : 0
      const c = [Math.cos(this.angle), Math.sin(this.angle)]
      o.position.set(this.x + c[0] * s * 0.12 + c[1] * pas, 0.05, this.z - c[1] * s * 0.12 + c[0] * pas)
      o.rotation.y = this.angle
    })
    this.tracer()
    // Maman fait le tour.
    const a = m.temps * 0.5
    const p = m.maman.corps
    const [mx, mz] = [PATINOIRE.x + Math.sin(a) * 3.9, PATINOIRE.z + Math.cos(a) * 2.3]
    const [ex, ez] = [this.x - mx, this.z - mz]
    const e = Math.hypot(ex, ez) || 1
    const pousse = Math.max(0, 1 - e) * 0.9
    p.groupe.position.set(mx - (ex / e) * pousse, 0.03, mz - (ez / e) * pousse)
    p.groupe.rotation.y = Math.atan2(Math.cos(a) * 3.9, -Math.sin(a) * 2.3)
    p.faire(Math.sin(m.temps * 0.8) > 0.2 ? 'patiner' : 'glisserPied')

    for (const q of this.etoiles) {
      q.vue = Math.min(1, q.vue + dt * 2.5)
      const o = q.o.position
      o.y = 0.72 + Math.sin(m.temps * 2 + o.x) * 0.07
      q.o.scale.setScalar(Math.max(0.001, q.vue * 1.25))
      q.o.rotation.y = m.temps * 1.8 + o.x
      if (q.vue < 1 || Math.hypot(o.x - this.x, o.z - this.z) > 0.75) continue
      this.pris++
      jouerSerie((this.pris - 1) % 10)
      m.feter(o, 5, 0.9)
      q.vue = 0
      let essais = 0
      do {
        o.x = GLACE.x0 + 0.3 + Math.random() * (GLACE.x1 - GLACE.x0 - 0.6)
        o.z = GLACE.z0 + 0.2 + Math.random() * (GLACE.z1 - GLACE.z0 - 0.4)
      } while (++essais < 30 && (Math.hypot(o.x - this.x, o.z - this.z) < 2 || this.etoiles.some((w) => w !== q && Math.hypot(w.o.position.x - o.x, w.o.position.z - o.z) < 1.4)))
      if (this.pris % 5) continue
      jouerBravo()
      m.feter({ x: this.x, z: this.z }, 10, 1.4)
      m.reussi('patin')
    }
  }
  private salut = 0
  private tracer() {
    const { x, z } = this.dernier
    const l = Math.hypot(this.x - x, this.z - z)
    if (l < 0.22) return
    const a = Math.atan2(this.x - x, this.z - z)
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
    for (const s of [-1, 1]) this.traits.setMatrixAt(this.numero++ % TRAITS, new Matrix4().compose(new Vector3((x + this.x) / 2 + Math.cos(a) * s * 0.1, 0.012, (z + this.z) / 2 - Math.sin(a) * s * 0.1), q, new Vector3(1, 1, l * 1.05)))
    this.traits.instanceMatrix.needsUpdate = true
    this.dernier = { x: this.x, z: this.z }
  }
  indice(): Indice | null {
    if (this.pris > 1 || this.but) return null
    const o = [...this.etoiles].sort((a, b) => Math.hypot(a.o.position.x - this.x, a.o.position.z - this.z) - Math.hypot(b.o.position.x - this.x, b.o.position.z - this.z))[0].o.position
    return { de: [this.x, 0.3, this.z], vers: [o.x, 0.5, o.z] }
  }
  finir() {
    const { m } = this
    this.etoiles.forEach((e) => oter(e.o))
    this.lames.forEach(oter)
    this.traits.removeFromParent()
    this.traits.geometry.dispose()
    m.maman.allure = 0
    if (m.maman.poste) m.maman.aller(m.maman.poste, true)
    m.joueur.groupe.position.y = 0
    m.placer(PATINOIRE.x - PATINOIRE.l / 2 - 1.1, PATINOIRE.z + 1.2)
  }
}

// ---------- Le chocolat chaud ----------
const TABLE = { x: CHALET.x + 0.5, z: CHALET.z + CHALET.p / 2 + 1.75 }
export class Chocolat implements Partie {
  private m: Station
  private dessus: string[] = []
  private tasse!: Mesh
  private table: Mesh
  private boit = -1
  private saut = 1
  private fume = 0
  constructor(m: Station) {
    this.m = m
    // Un petit tonneau pour poser la tasse.
    this.table = m.objet([tube(0.3, 0.3, 0.62, '#a8764a', 0, 0, 0, {}, 18), ...[0.1, 0.5].map((y) => tube(0.312, 0.312, 0.05, '#6b7686', 0, y, 0, {}, 18)), tube(0.4, 0.4, 0.05, '#c98d52', 0, 0.62, 0, {}, 22)], TABLE.x + 0.45, 0.05, TABLE.z + 0.15, true)
    this.refaire()
  }
  get boutons(): Bouton[] {
    return this.boit >= 0 ? [] : [{ id: 'chantilly', nom: 'La chantilly', image: 'chantilly' }, { id: 'guimauves', nom: 'Les guimauves', image: 'guimauves' }, { id: 'pepites', nom: 'Les pépites de couleur', image: 'pepites' }, { id: 'sucre', nom: "Le sucre d'orge", image: 'sucreOrge' }, { id: 'boire', nom: 'Boire le chocolat', image: 'chocolat' }]
  }
  cadre = (): Cadre => ({ x: TABLE.x, y: 0.98, z: TABLE.z, haut: 2.5, large: 2.35, pente: 0.17 })
  private refaire(plein = 1) {
    const avant = this.tasse
    // La chantilly va dessous, le reste par-dessus.
    this.tasse = this.m.objet(tasseChaude(1.55, this.dessus, plein), TABLE.x + 0.45, 0.72, TABLE.z + 0.15, true)
    if (avant) this.tasse.position.copy(avant.position)
    oter(avant)
  }
  choisir(id: string) {
    if (this.boit >= 0) return
    if (id === 'boire') {
      this.boit = 0
      this.m.joueur.faire('boireChaud')
      return jouerPop()
    }
    // Touché une deuxième fois, on l'enlève.
    if (this.dessus.includes(id)) this.dessus = this.dessus.filter((d) => d !== id)
    else this.dessus.push(id)
    this.refaire()
    this.saut = 0
    jouerSerie(this.dessus.length)
    jouerPop()
  }
  image(dt: number) {
    const { m, tasse } = this
    m.glisser(TABLE.x - 0.35, 0, TABLE.z, 0.12, dt)
    this.saut = Math.min(1, this.saut + dt / 0.35)
    const k = 1 + Math.sin(this.saut * PI * 2) * 0.13 * (1 - this.saut)
    tasse.scale.set(2 - k, k, 2 - k)
    // La vapeur monte.
    if ((this.fume -= dt) < 0) {
      this.fume = 0.16
      const p = tasse.position
      m.grains.lancer({ x: p.x + (Math.random() - 0.5) * 0.12, y: p.y + 0.42, z: p.z, vx: Math.sin(m.temps * 2) * 0.06, vy: 0.34, vz: 0, duree: 0.9, taille: 0.016, grossit: 0.035, gravite: -0.05 }, '#ffffff')
    }
    if (this.boit < 0) {
      if (this.salut > 0) this.salut -= dt
      else m.joueur.faire('saluer')
      tasse.rotation.y = -0.5 + Math.sin(m.temps * 0.8) * 0.2
      return
    }
    const avant = Math.floor(this.boit / 1.15)
    this.boit += dt
    // La tasse vient dans ses mains, puis elle monte vers la bouche à chaque gorgée.
    const taille = m.joueur.groupe.scale.y
    const gorge = Math.max(0, Math.sin(((this.boit % 1.15) / 1.15) * PI))
    const cible = [TABLE.x - 0.29, taille * (0.66 + gorge * 0.15), TABLE.z + taille * 0.66]
    const p = tasse.position
    p.set(p.x + (cible[0] - p.x) * Math.min(1, dt * 8), p.y + (cible[1] - p.y) * Math.min(1, dt * 8), p.z + (cible[2] - p.z) * Math.min(1, dt * 8))
    tasse.scale.setScalar(0.72)
    tasse.rotation.set(-gorge * 0.4, 0, 0)
    const la = Math.floor(this.boit / 1.15)
    if (la === avant) return
    jouerGorgee()
    if (la < 3) {
      // Il en reste un peu moins à chaque fois.
      this.dessus = this.dessus.slice(1)
      this.refaire(1 - la * 0.3)
      m.signes.lancer('coeur', new Vector3(TABLE.x - 0.3, 1.75, TABLE.z + 0.2), 0.32)
      return
    }
    // Tout bu : une belle moustache, et une nouvelle tasse.
    this.boit = -1
    this.dessus = []
    oter(this.tasse)
    this.tasse = m.objet(tasseChaude(1.55, []), TABLE.x + 0.45, 0.72, TABLE.z + 0.15, true)
    this.saut = 0
    this.salut = 3.4
    jouerBravo()
    jouerRire(1.45)
    m.feter({ x: TABLE.x - 0.3, z: TABLE.z }, 10)
    m.joueur.faire('encourager', ['moustacheChocolat'])
    m.reussi('chocolat')
  }
  private salut = 0
  finir() {
    oter(this.tasse)
    oter(this.table)
    this.m.placer(TABLE.x - 0.3, TABLE.z + 0.2)
  }
}

// ---------- Un ange dans la neige ----------
/** Couché dans la neige, on balaie avec le doigt : les bras et les jambes dessinent les ailes et la robe. */
export class Ange implements Partie {
  readonly degage = true
  private m: Station
  private n = 0
  private fait = 0
  private pousse = 0
  private sens = 1
  private dernier: number | null = null
  private etape: 'balaie' | 'debout' = 'balaie'
  private t = 0
  private trace!: Mesh[]
  constructor(m: Station) {
    this.m = m
    this.n = m.anges.length % 3
    this.nouveau()
  }
  private get ou() {
    return { x: ANGE.x + [0, 2.3, -2.3][this.n], z: ANGE.z }
  }
  private nouveau() {
    const { m } = this
    m.anges[this.n]?.forEach(oter)
    this.fait = this.t = 0
    this.etape = 'balaie'
    // Des creux bleutés, qui apparaissent quand on balaie : la tête, la robe, les deux ailes.
    const { x, z } = this.ou
    const creux = (g: BufferGeometry, dx: number, dz: number, i: number) => {
      const o = new Mesh(g.rotateX(-PI / 2), new MeshBasicMaterial({ color: '#8fadd6', transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 - i }))
      o.position.set(x + dx, 0.012 + i * 0.004, z + dz)
      m.scene.add(o)
      return o
    }
    const aile = (s: number) => new CircleGeometry(0.72, 22, s > 0 ? -0.75 : PI - 0.45, 1.2)
    this.trace = [creux(new CircleGeometry(0.33, 24), 0, -0.62, 0), creux(new CircleGeometry(0.98, 22, -PI / 2 - 0.62, 1.24), 0, -0.05, 1), creux(aile(1), 0.08, -0.12, 2), creux(aile(-1), -0.08, -0.12, 3)]
    m.anges[this.n] = this.trace
    m.joueur.faire('ange')
    m.joueur.coucher(true)
    jouerNeige()
    m.poudre(x, 0.1, z, 26, 1)
  }
  cadre = (): Cadre => ({ x: this.ou.x, y: 0.3, z: this.ou.z, haut: 3.3, large: 2.9, pente: this.etape === 'debout' ? 0.75 : 1.12 })
  toucher(d: Doigt) {
    if (this.etape === 'debout') {
      if (d.sorte === 'pose' && this.t > 1.6) {
        this.n = (this.n + 1) % 3
        this.nouveau()
      }
      return
    }
    if (d.sorte === 'leve') {
      this.dernier = null
      return
    }
    // Un simple toucher balaie aussi.
    if (d.sorte === 'pose') {
      this.dernier = d.ecran.x
      return this.balayer(0.35)
    }
    if (this.dernier === null) return
    const e = d.ecran.x - this.dernier
    if (Math.abs(e) < 0.05) return
    this.dernier = d.ecran.x
    if (Math.sign(e) !== this.sens) this.balayer(0.3)
    this.sens = Math.sign(e)
    this.balayer(Math.min(0.3, Math.abs(e) * 0.9))
  }
  private balayer(force: number) {
    this.pousse = Math.min(1, this.pousse + force * 1.6)
    this.fait = Math.min(1, this.fait + force * 0.22)
    jouerPas()
    const { x, z } = this.ou
    for (const s of [-1, 1]) this.m.poudre(x + s * (0.7 + Math.random() * 0.2), 0.06, z - 0.3 + Math.random() * 0.8, 2, 0.4)
  }
  image(dt: number) {
    const { m } = this
    const { x, z } = this.ou
    this.t += dt
    if (this.etape === 'balaie') {
      m.glisser(x, 0.1, z + 0.62, 0, dt)
      this.pousse = Math.max(0, this.pousse - dt * 0.9)
      m.joueur.faire(this.pousse > 0.08 ? 'angeBalaie' : 'ange')
      this.trace.forEach((o, i) => ((o.material as MeshBasicMaterial).opacity = (i ? Math.min(1, this.fait * 1.3) : 1) * 0.42))
      if (this.fait < 1) return
      this.etape = 'debout'
      this.t = 0
      m.joueur.coucher(false)
      m.joueur.faire('encourager')
      jouerBravo()
      m.feter({ x, z }, 14, 0.6)
      m.reussi('ange')
      return
    }
    m.glisser(x + 1.05, 0, z + 0.7, -0.5, dt, 4)
  }
  indice(): Indice | null {
    const { x, z } = this.ou
    if (this.etape === 'debout') return this.t > 2.6 ? { de: [x, 0.2, z] } : null
    return this.fait < 0.35 ? { de: [x - 0.8, 0.2, z + 0.1], vers: [x + 0.8, 0.2, z + 0.1] } : null
  }
  finir() {
    const { x, z } = this.ou
    this.trace.forEach((o) => ((o.material as MeshBasicMaterial).opacity = Math.max(0.2, this.fait) * 0.42))
    this.m.joueur.coucher(false)
    this.m.placer(x + 1.05, z + 0.7)
  }
}
