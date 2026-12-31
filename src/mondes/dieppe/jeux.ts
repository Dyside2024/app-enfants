import { AdditiveBlending, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, Plane, Shape, Sprite, SpriteMaterial, Vector3 } from 'three'
import { bille, boite, tube, type Pieces } from '../../appartement/decor/formes'
import { anneau, capsule } from '../../appartement/personnages/formes'
import { piece } from '../../modules/jeux/course3d/outils'
import { imageHalo } from '../../modules/jeux/scene3d/base'
import { jouerApplaudir, jouerBonk, jouerClapotis, jouerCorde, jouerCorne, jouerDing, jouerEau, jouerEcroule, jouerFlamme, jouerInterrupteur, jouerJuste, jouerPlouf, jouerPop, jouerRire, jouerSaut, jouerSerie, jouerTape } from '../../ui/bruitages'
import { baisserMusique } from '../../ui/musique'
import { Etapes } from '../base/etapes'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import { alea, pave, serie } from '../decor/nature'
import { canot, galet, poissonPlat, rayon } from './decor'
import type { Dieppe } from './dieppe'
import { coquilleSaintJacques, crabeEntier } from './objets'
import { CERF, CHALUTIER, EAU, ETAL, GALETS, hauteur, PECHE, PHARE, RICOCHETS, RIVE, SCENE, TABLE } from './plan'

/* Les jeux de Dieppe. Personne ne perd : on continue tant qu'on s'amuse, et la flèche fait sortir du jeu. */

const PI = Math.PI
const doux = (k: number) => k * k * (3 - 2 * k)
const HAUT = new Vector3(0, 1, 0)
/** Tend un fil (un cylindre haut de 1) entre deux points. */
function tendre(o: Mesh, a: Vector3, b: Vector3) {
  const d = b.clone().sub(a)
  const l = d.length() || 0.001
  o.position.copy(a).addScaledVector(d, 0.5)
  o.quaternion.setFromUnitVectors(HAUT, d.divideScalar(l))
  o.scale.set(1, l, 1)
}
const fil = (c = '#f4f1ea', r = 0.008): Pieces => [tube(r, r, 1, c, 0, -0.5, 0, {}, 5)]

// ---------- Le concert ----------
/** Do, ré, mi, fa, sol : une corde de couleur pour chaque note. */
const NOTES = [[261.6, '#e8483f'], [293.7, '#ffb52e'], [329.6, '#2fb380'], [349.2, '#3a8ee6'], [392, '#8e6cef']] as const
/** Frère Jacques, la chanson que tout le monde connaît. */
const AIR = [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4]
const noteEn3D = (c: string): Pieces => [bille(c, -0.05, 0, 0, [0.13, 0.1, 0.07], { rz: 0.35 }), pave(0.035, 0.42, 0.04, c, 0.055, 0.02, 0), boite(0.16, 0.09, 0.04, c, 0.13, 0.34, 0, { rz: -0.45 }, 0.02)]
export class Concert implements Partie {
  private m: Dieppe
  private notes: Mesh[]
  private n = 0
  private saute = NOTES.map(() => 9)
  private repos = 0
  private reste = 0
  constructor(m: Dieppe) {
    this.m = m
    this.notes = NOTES.map(([, c], i) => m.objet(noteEn3D(c), this.x(i), 2.5, SCENE.z + 0.35))
    m.papi.aller({ ou: [SCENE.x - 1.12, SCENE.z - 0.3], angle: 0.25, geste: 'guitareDebout', objets: ['guitareSeche'] }, true)
    m.fany.aller({ ou: [SCENE.x + 1.12, SCENE.z - 0.3], angle: -0.25, geste: 'chanter', objets: ['micro'] }, true)
    m.joueur.faire('chanter', ['micro'])
    baisserMusique(true)
  }
  private x = (i: number) => SCENE.x + (i - 2) * 0.56
  cadre = (): Cadre => ({ x: SCENE.x, y: 1.42, z: SCENE.z, haut: 3.7, large: 3.7, pente: 0.12 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.reste) return
    const { m } = this
    const i = NOTES.findIndex((_, k) => m.pres(d.ecran, this.x(k), 2.6, SCENE.z + 0.35, 0.3))
    if (i < 0) return
    jouerCorde(NOTES[i][0])
    this.saute[i] = 0
    this.repos = 0
    m.signes.lancer('note', new Vector3(this.x(i), 2.75, SCENE.z + 0.4), 0.26)
    if (i !== AIR[this.n]) return
    if (++this.n < AIR.length) return
    this.reste = 3.4
    jouerApplaudir()
    m.papi.corps.faire('encourager')
    m.fany.corps.faire('applaudirDebout')
    m.joueur.faire('danser')
    m.reussir('concert', SCENE.x, SCENE.z)
  }
  image(dt: number) {
    const { m } = this
    m.glisser(SCENE.x, 0, SCENE.z + 0.15, 0, dt)
    this.repos += dt
    this.notes.forEach((o, i) => {
      this.saute[i] += dt
      const a = !this.reste && i === AIR[this.n]
      const s = Math.max(0, 1 - this.saute[i] / 0.35)
      o.position.y = 2.5 + Math.sin(s * PI) * 0.16
      o.scale.setScalar((a ? 1.12 + Math.sin(m.temps * 7) * 0.1 : 0.72) + s * 0.25)
      o.rotation.z = Math.sin(m.temps * 2 + i) * 0.08
    })
    if (this.reste && (this.reste -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    return !this.reste && this.repos > (this.n ? 2.5 : 0.6) ? { de: [this.x(AIR[this.n]), 2.6, SCENE.z + 0.35] } : null
  }
  finir() {
    this.m.oter(...this.notes)
    this.m.recevoir()
    this.m.placer(SCENE.x, SCENE.z + 0.4)
  }
}

// ---------- Les crêpes ----------
const crepe = (r = 0.36): Pieces => [tube(r, r, 0.018, '#f0c777', 0, 0, 0, {}, 32), tube(r * 0.93, r * 0.93, 0.02, '#e6b25a', 0, 0.002, 0, {}, 32), ...serie(12, (i) => tube(0.03, 0.03, 0.022, '#cf9443', Math.sin(i * 2.4) * r * 0.75 * Math.sqrt(i / 12), 0.003, Math.cos(i * 2.4) * r * 0.75 * Math.sqrt(i / 12), {}, 10))]
export function crepes(m: Dieppe): Partie {
  const { x, z, haut: y } = TABLE
  const [px, ax] = [x + 0.12, x + 0.86]
  const o = (g: Pieces, a: number, b: number, c: number) => m.objet(g, a, b, c, true)
  const bol = o([tube(0.27, 0.17, 0.2, '#2f6fae', 0, 0, 0, {}, 28), anneau('#ffffff', 0.262, 0.018, { y: 0.2, rx: PI / 2 }), tube(0.255, 0.255, 0.012, '#f7e3a8', 0, 0.194, 0, {}, 28)], x - 0.76, y, z)
  const louche = o([capsule('#c3c8d0', 0.016, 0.42, { x: 0.12, y: 0.24, rz: -0.6 }), bille('#c3c8d0', 0, 0.04, 0, [0.075, 0.05, 0.075])], x - 0.76, y + 0.17, z)
  const poele = o([tube(0.44, 0.4, 0.07, '#2b2c35', 0, 0, 0, {}, 36), tube(0.4, 0.4, 0.01, '#3d3f4a', 0, 0.066, 0, {}, 36), capsule('#6b4226', 0.032, 0.34, { x: 0, y: 0.05, z: 0.6, rx: PI / 2 })], px, y + 0.03, z)
  const galette = o(crepe(), px, y + 0.112, z)
  galette.scale.setScalar(0.001)
  const assiette = o([tube(0.36, 0.22, 0.035, '#fdfaf2', 0, 0, 0, {}, 32), tube(0.365, 0.365, 0.012, '#2f6fae', 0, 0.03, 0, {}, 32)], ax, y + 0.02, z)
  const fruits: Mesh[] = []
  m.fany.aller({ ou: [x + 0.62, z - 0.98], angle: -0.35, geste: 'encourager' }, true)
  m.papi.aller({ ou: [SCENE.x, SCENE.z - 0.3], angle: 0.6, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, true)
  let tourne = 1
  return new Etapes(m, 'crepes', { x: x - 0.02, y: 1.02, z, haut: 2.9, large: 3.3, pente: 0.5 }, [x - 0.62, 0, z - 0.96, 0], [
    { ou: [x - 0.76, y + 0.2, z], vers: [x - 0.55, y + 0.2, z + 0.12], rayon: 0.42, sorte: 'frotte', combien: 2, geste: 'melanger', coup: () => jouerTape(), pendant: () => (louche.rotation.y = m.temps * 7), fin: jouerJuste },
    { ou: [px, y + 0.12, z], vers: [px + 0.28, y + 0.12, z + 0.1], rayon: 0.5, sorte: 'frotte', combien: 2, geste: 'frotter', place: [x - 0.25, 0, z - 0.96, 0], debut: () => { louche.position.set(px, y + 0.13, z); jouerFlamme() }, coup: () => jouerEau(),
      pendant: (k) => { const s = Math.max(0.001, k); galette.scale.set(s, 1, s); louche.position.set(px + Math.sin(m.temps * 6) * 0.25 * k, y + 0.13, z + Math.cos(m.temps * 6) * 0.25 * k) }, fin: () => { jouerJuste(); louche.position.set(x - 0.76, y + 0.17, z) } },
    { ou: [px, y + 0.15, z], rayon: 0.55, sorte: 'tape', combien: 1, geste: 'tenir', debut: () => louche.position.set(x - 0.76, y + 0.17, z), coup: () => { tourne = 0; jouerSaut() }, pause: 1.5,
      pendant: (_, dt) => { if (tourne >= 1) return; tourne = Math.min(1, tourne + dt / 0.95); galette.position.y = y + 0.112 + Math.sin(tourne * PI) * 0.95; galette.rotation.x = tourne * PI; if (tourne === 1) { galette.rotation.x = 0; jouerTape(); jouerRire(1.45); m.feter({ x: px, z }, 4, 1.2) } } },
    { ou: [ax, y + 0.1, z], rayon: 0.6, sorte: 'tape', combien: 1, geste: 'servir', debut: () => {}, coup: () => jouerPop(), place: [x + 0.02, 0, z - 0.96, 0], pause: 0.9, fin: () => m.voler(galette, [ax, y + 0.062, z], 0.6, 0.5, () => jouerTape()) },
    { ou: [ax, y + 0.14, z], rayon: 0.6, sorte: 'tape', combien: 5, geste: 'donner', coup: (n) => { const a = n * 1.257; const f = o([bille('#e8343f', 0, 0.035, 0.02, [0.042, 0.036, 0.062]), bille('#e8343f', 0, 0.035, -0.015, [0.052, 0.04, 0.045]), bille('#4f9d4a', 0, 0.04, -0.055, [0.04, 0.03, 0.014])], ax + Math.sin(a) * 0.17, y + 0.5, z + Math.cos(a) * 0.17); fruits.push(f); m.voler(f, [ax + Math.sin(a) * 0.17, y + 0.082, z + Math.cos(a) * 0.17], 0.3, 0); jouerSerie(n) }, fin: jouerDing },
  ], () => {
    m.oter(bol, louche, poele, galette, assiette, ...fruits)
    m.recevoir()
  })
}

// ---------- La pêche à la ligne ----------
const COULEURS = ['#e88a3c', '#7fa3bd', '#e8d05a', '#d9708a', '#6fae8f']
export class Peche implements Partie {
  private m: Dieppe
  private canne: Mesh
  private ligne: Mesh
  private bouchon: Mesh
  private seau: Mesh
  private poisson: Mesh | null = null
  private pris: Mesh[] = []
  private t = 0
  private mord = 0
  private monte = 0
  constructor(m: Dieppe) {
    this.m = m
    const { x, z } = PECHE
    this.canne = m.objet([tube(0.008, 0.024, 2, '#8a5a36', 0, 0, 0, {}, 8), tube(0.03, 0.03, 0.3, '#2b2c35', 0, -0.05, 0, {}, 10), tube(0.045, 0.045, 0.05, '#d9b25a', 0.03, 0.3, 0, { rz: PI / 2 }, 12)], x + 0.04, 0.62, z - 0.5)
    this.canne.rotation.x = -0.95
    this.ligne = m.objet(fil())
    this.bouchon = m.objet([bille('#e8483f', 0, 0.05, 0, 0.085), bille('#ffffff', 0, -0.02, 0, 0.078), tube(0.012, 0.012, 0.12, '#ffc531', 0, 0.11, 0, {}, 6)])
    this.seau = m.objet([tube(0.24, 0.18, 0.34, '#3a8ee6', 0, 0, 0, {}, 22), anneau('#ffffff', 0.235, 0.02, { y: 0.34, rx: PI / 2 }), tube(0.225, 0.225, 0.02, '#8fd0e6', 0, 0.325, 0, {}, 22)], x + 0.85, 0, z + 0.05, true)
    this.t = 1.6
    m.joueur.faire('pecherAssis')
  }
  cadre = (): Cadre => ({ x: PECHE.x + 0.1, y: 0.35, z: PECHE.z - 1, haut: 4, large: 4, pente: 0.42, tour: 0.72 })
  compte = () => this.pris.length
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.monte > 0) return
    if (this.mord <= 0) {
      jouerClapotis()
      this.m.rond(PECHE.x, PECHE.z - 2.2, 0.6)
      return
    }
    this.mord = 0
    this.monte = 0.001
    this.poisson = this.m.objet(poissonPlat(COULEURS[this.pris.length % 5]).map((g) => g.scale(1.25, 1.25, 1.25)))
    jouerPlouf()
    this.m.eclabousser(PECHE.x, PECHE.z - 2.2, 14, 1)
    this.m.joueur.faire('pecherTire')
  }
  image(dt: number) {
    const { m } = this
    const { x, z } = PECHE
    m.glisser(x, 0.02 - m.joueur.assise, z, PI, dt)
    this.canne.rotation.x = -0.95 + (this.monte > 0 ? Math.sin(Math.min(1, this.monte * 2) * PI) * 0.5 : this.mord > 0 ? Math.sin(m.temps * 30) * 0.03 : 0)
    if (this.monte > 0) {
      this.monte = Math.min(1, this.monte + dt / 1.1)
      const k = doux(this.monte)
      const p = this.poisson!
      p.position.set(x + 0.85 * k, EAU + (0.36 - EAU) * k + Math.sin(k * PI) * 1.5, z - 2.2 + 2.25 * k)
      p.rotation.set(0, m.temps * 5, Math.sin(m.temps * 18) * 0.4)
      if (this.monte === 1) {
        this.monte = 0
        const n = this.pris.push(p)
        p.position.set(x + 0.85 + Math.sin(n * 2) * 0.09, 0.3 + (n % 3) * 0.035, z + 0.05 + Math.cos(n * 2) * 0.08)
        p.rotation.set(0, n * 1.3, 1.1)
        p.scale.setScalar(0.62)
        if (n > 6) m.oter(this.pris[n - 7])
        this.poisson = null
        this.t = 1.2 + Math.random() * 1.6
        jouerSerie((n - 1) % 9)
        m.feter({ x: x + 0.85, z }, 4, 0.7)
        m.joueur.faire('pecherAssis')
        if (n % 4 === 0) m.reussir('peche', x, z)
      }
    } else if (this.mord > 0) this.mord -= dt
    else if ((this.t -= dt) <= 0) {
      // Il mord longtemps : on a tout le temps de tirer. Sinon, il revient.
      this.mord = 3.2
      this.t = 1 + Math.random()
      jouerClapotis()
    }
    const tire = this.mord > 0 ? -0.09 + Math.sin(m.temps * 22) * 0.06 : Math.sin(m.temps * 2) * 0.02
    if (this.mord > 0 && Math.floor(m.temps * 2.5) !== Math.floor((m.temps - dt) * 2.5)) m.rond(x, z - 2.2, 0.7)
    const a = this.monte > 0 ? this.poisson!.position.clone() : new Vector3(x, EAU + tire, z - 2.2)
    this.bouchon.position.copy(a)
    this.bouchon.visible = this.monte <= 0
    const bout = new Vector3(0, 2, 0).applyEuler(this.canne.rotation).add(this.canne.position)
    tendre(this.ligne, bout, a)
  }
  indice(): Indice | null {
    return this.mord > 0 && this.pris.length < 2 ? { de: [PECHE.x, EAU, PECHE.z - 2.2] } : null
  }
  finir() {
    this.m.oter(this.canne, this.ligne, this.bouchon, this.seau, ...this.pris, ...(this.poisson ? [this.poisson] : []))
    this.m.placer(PECHE.x, PECHE.z + 0.35)
  }
}

// ---------- Le chalutier ----------
/** Le bord gauche et le bord droit de l'eau libre pour le chalutier : plus près du quai, les barques amarrées prennent de la place. */
const rampe = (z: number, de: number, a: number) => doux(Math.max(0, Math.min(1, (z - de) / (a - de))))
const bordGauche = (z: number) => 15.6 + rampe(z, 0.4, 3.6) * 6.9
const bordDroit = (z: number) => 31.8 + rampe(z, 7, 9) * 1.8
/** Où passent les bancs de poissons. */
const BANCS: [number, number][] = [[24, 4], [18, 1], [30, -2], [21, -5], [29.5, 4], [26, -6]]
export class SortieEnMer implements Partie {
  readonly degage = true
  readonly suivi = true
  private m: Dieppe
  private but = { x: BANCS[0][0] + 5, z: 5 }
  private v = 0
  private angle: number
  private n = 0
  private banc: Mesh[]
  private filet: Mesh
  private prise = 0
  private touche = false
  private sillage = 0
  constructor(m: Dieppe) {
    this.m = m
    this.angle = m.bateau.rotation.y
    this.banc = serie(4, (i) => m.objet(poissonPlat(COULEURS[i]).map((g) => g.scale(1.7, 1.7, 1.7).rotateY(-PI / 2))))
    this.filet = m.objet([...serie(3, (i) => bille('#f0803c', (i - 1) * 0.55, 0.05, -Math.abs(i - 1) * -0.12, 0.11)), pave(1.3, 0.03, 0.03, '#3f8f86', 0, 0.04, 0), ...serie(7, (i) => pave(0.02, 0.02, 0.9, '#3f8f86', -0.55 + i * 0.18, 0, 0.45))])
    m.joueur.faire('regarderDehors')
    jouerCorne()
  }
  private get place() {
    return BANCS[this.n % BANCS.length]
  }
  cadre = (): Cadre => ({ x: this.m.bateau.position.x, y: 0.6, z: this.m.bateau.position.z - 0.6, haut: 7.6, large: 6.4, pente: 0.5 })
  compte = () => this.n
  toucher(d: Doigt) {
    if (d.sorte === 'leve') return
    const z = Math.max(-8, Math.min(6.9, d.sol.z))
    this.but = { x: Math.max(bordGauche(z) + 0.2, Math.min(bordDroit(z) - 0.2, d.sol.x)), z }
    this.touche = true
  }
  image(dt: number) {
    const { m } = this
    const b = m.bateau
    const [dx, dz] = [this.but.x - b.position.x, this.but.z - b.position.z]
    const d = Math.hypot(dx, dz)
    this.v += ((d > 0.7 ? Math.min(3.4, d * 1.4) : 0) - this.v) * Math.min(1, dt * 1.6)
    if (d > 0.7) {
      const e = Math.atan2(Math.sin(Math.atan2(dx, dz) - this.angle), Math.cos(Math.atan2(dx, dz) - this.angle))
      this.angle += Math.max(-1.9, Math.min(1.9, e * 2.6)) * dt
      // Il tourne presque sur place avant d'avancer : il va toujours là où l'on touche.
      this.v *= Math.abs(e) > 1 ? 1 - Math.min(1, dt * 3) : 1
    }
    const av = { x: Math.sin(this.angle), z: Math.cos(this.angle) }
    b.position.z = Math.max(-8.4, Math.min(CHALUTIER.z, b.position.z + av.z * this.v * dt))
    b.position.x = Math.max(bordGauche(b.position.z), Math.min(bordDroit(b.position.z), b.position.x + av.x * this.v * dt))
    b.rotation.set(Math.sin(m.temps * 1.7) * 0.025 - this.v * 0.012, this.angle, Math.sin(m.temps * 1.3) * 0.035, 'YXZ')
    // L'enfant est debout derrière la cabine, bien visible.
    const g = m.joueur.groupe
    const p = b.localToWorld(new Vector3(0, m.pont, -0.72))
    g.position.copy(p)
    g.rotation.set(0, this.angle, 0)
    const arriere = b.localToWorld(new Vector3(0, 0, -2.9))
    this.filet.position.set(arriere.x, EAU + 0.05, arriere.z)
    this.filet.rotation.y = this.angle + PI
    if ((this.sillage -= dt * this.v) < 0) {
      this.sillage = 0.8
      m.rond(arriere.x, arriere.z, 1.1, 1.6)
    }
    const [x, z] = this.place
    this.prise = Math.max(0, this.prise - dt / 0.9)
    this.banc.forEach((o, i) => {
      if (this.prise > 0) {
        const k = doux(1 - this.prise)
        const c = b.localToWorld(new Vector3((i - 1.5) * 0.2, m.pont + 0.15, -1.5))
        const [ax, az] = BANCS[(this.n + BANCS.length - 1) % BANCS.length]
        o.position.set(ax + (c.x - ax) * k, EAU + (c.y - EAU) * k + Math.sin(k * PI) * 1.5, az + (c.z - az) * k)
        o.rotation.set(k * 5, 0, 0)
        return
      }
      const t = (m.temps * 0.85 + i * 0.25) % 1
      const a = i * 1.57 + Math.floor(m.temps * 0.85 + i * 0.25) * 0.7
      o.position.set(x + Math.sin(a) * 0.9, EAU - 0.35 + Math.sin(t * PI) * 1.05, z + Math.cos(a) * 0.5 + (t - 0.5) * 0.9)
      o.rotation.set((t - 0.5) * 2.4, 0, 0)
      if (t < dt * 1.3) m.rond(o.position.x, o.position.z, 0.6)
    })
    if (!this.prise && Math.hypot(x - b.position.x, z - b.position.z) < 1.7) {
      this.n++
      this.prise = 1
      jouerSerie((this.n - 1) % 9)
      jouerPlouf()
      m.eclabousser(x, z, 18, 1.2)
      m.joueur.faire('brasHaut')
      setTimeout(() => m.partie === this && m.joueur.faire('regarderDehors'), 1300)
      if (this.n % 5 === 0) {
        jouerCorne()
        m.reussir('chalutier', g.position.x, g.position.z)
      }
    }
  }
  indice(): Indice | null {
    const [x, z] = this.place
    return !this.touche || (this.n < 1 && this.v < 0.3) ? { de: [x, 0, z] } : null
  }
  finir() {
    this.m.oter(this.filet, ...this.banc)
    this.m.amarrer()
    this.m.joueur.groupe.rotation.set(0, 0, 0)
    this.m.placer(CHALUTIER.x, 13.4)
  }
}

// ---------- Trier la pêche ----------
const SORTES: (() => Pieces)[] = [() => poissonPlat('#6f9fc4').map((g) => g.scale(1.5, 1.5, 1.5)), () => crabeEntier(), () => coquilleSaintJacques(1.05)]
/** Les trois caisses devant l'étal. */
export const CAISSES = [-1.25, 0, 1.25].map((d) => ({ x: ETAL.x + d, z: ETAL.z + 1.2, y: 0.42 }))
export class Tri implements Partie {
  private m: Dieppe
  private n = 0
  private sorte = 0
  private o!: Mesh
  private poses: Mesh[] = []
  private pose = 1
  private vole = false
  private repos = 0
  private suite = [2, 0, 1, 0, 2, 1, 1, 0, 2]
  private reste = 0
  constructor(m: Dieppe) {
    this.m = m
    this.sortir()
    m.joueur.faire('encourager')
  }
  private ici: [number, number, number] = [ETAL.x, 0.98, ETAL.z + 0.14]
  private sortir() {
    this.sorte = this.suite[this.n]
    this.o = this.m.objet(SORTES[this.sorte](), ...this.ici, true)
    this.pose = 0
    this.repos = 0
    jouerPop()
  }
  cadre = (): Cadre => ({ x: ETAL.x, y: 1.1, z: ETAL.z + 0.6, haut: 3.7, large: 4.3, pente: 0.1 })
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.vole || this.reste) return
    const { m } = this
    const i = CAISSES.findIndex((c) => m.pres(d.ecran, c.x, c.y + 0.15, c.z, 0.55))
    if (i < 0) return
    this.vole = true
    const c = CAISSES[i]
    const o = this.o
    if (i !== this.sorte) {
      // Pas la bonne caisse : il rebondit et revient sur l'étal.
      jouerSaut()
      m.voler(o, [c.x, c.y + 0.75, c.z - 0.1], 0.35, 0.3, () => { jouerBonk(); m.voler(o, this.ici, 0.4, 0.3, () => (this.vole = false)) })
      return
    }
    const k = this.poses.filter((_, j) => this.suite[j] === i).length
    m.voler(o, [c.x + (k - 1) * 0.24, c.y + 0.1 + k * 0.05, c.z + (k % 2 ? 0.08 : -0.06)], 0.5, 0.45, () => {
      o.scale.setScalar(0.8)
      this.vole = false
      this.poses.push(o)
      jouerSerie(this.n)
      if (++this.n < this.suite.length) return this.sortir()
      this.reste = 2.6
      m.joueur.faire('danser')
      m.reussir('tri', ETAL.x - 2.6, ETAL.z + 1)
    })
  }
  image(dt: number) {
    const { m } = this
    m.glisser(ETAL.x - 2.45, 0, ETAL.z + 1.25, 0.6, dt)
    this.repos += dt
    this.pose = Math.min(1, this.pose + dt / 0.35)
    if (!this.vole && !this.reste) {
      this.o.scale.setScalar(this.pose + Math.sin(this.pose * PI) * 0.3)
      this.o.rotation.y = Math.sin(m.temps * 2) * 0.25
      this.o.position.y = this.ici[1] + Math.abs(Math.sin(m.temps * 3)) * 0.06
    }
    if (this.reste && (this.reste -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    const c = CAISSES[this.sorte]
    return !this.vole && !this.reste && this.repos > (this.n < 2 ? 0.6 : 4) ? { de: this.ici, vers: [c.x, c.y + 0.1, c.z] } : null
  }
  finir() {
    this.m.oter(this.o, ...this.poses)
    this.m.placer(ETAL.x - 2.45, ETAL.z + 1.25)
  }
}

// ---------- Le phare ----------
/** Les trois bateaux perdus dans la brume. */
const PERDUS: [number, number][] = [[29.5, -9], [41.6, -13], [46.5, -8]]
export class Allumer implements Partie {
  readonly degage = true
  private m: Dieppe
  private faisceau: Mesh
  private bateaux: { g: Group; brume: Sprite[]; vu: number; feu: Sprite }[]
  private t = 0
  private angle = 0
  private but = -0.12
  private touche = false
  private reste = 0
  constructor(m: Dieppe) {
    this.m = m
    this.faisceau = rayon(0.2)
    this.faisceau.position.set(PHARE.x, PHARE.balcon + 0.85, PHARE.z)
    this.faisceau.renderOrder = 8
    this.faisceau.visible = false
    m.scene.add(this.faisceau)
    this.bateaux = PERDUS.map(([x, z], i) => {
      const g = new Group()
      g.add(m.objet([...canot(['#e8483f', '#2fb380', '#ffb52e'][i]), pave(0.05, 1.5, 0.05, '#8a5a36', 0, 0.2, 0.1), ...voile(['#ffffff', '#ffd9a0', '#ffffff'][i])]))
      g.position.set(x, EAU, z)
      g.rotation.y = 1.2 + i
      g.scale.setScalar(1.5)
      const brume = serie(5, (k) => {
        const s = new Sprite(new SpriteMaterial({ map: imageHalo(), color: '#eef3f6', transparent: true, opacity: 0.85, depthWrite: false, fog: false }))
        s.position.set(x + Math.sin(k * 2.2 + i) * 1.1, EAU + 0.8 + (k % 3) * 0.5, z + 0.9 + Math.cos(k * 2) * 0.5)
        s.scale.set(5.6, 4.2, 1)
        s.renderOrder = 7
        return s
      })
      const feu = new Sprite(new SpriteMaterial({ map: imageHalo(), color: '#ffd35a', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
      feu.position.set(x, EAU + 2.4, z)
      feu.scale.setScalar(1.6)
      feu.visible = false
      feu.renderOrder = 7
      m.scene.add(g, feu, ...brume)
      return { g, brume, vu: 0, feu }
    })
    m.joueur.groupe.visible = false
    jouerTape()
  }
  cadre = (): Cadre => (this.t < 1.1 ? { x: PHARE.x, y: 3.2, z: PHARE.z, haut: 8, large: 5, pente: 0.12 } : { x: PHARE.x + 0.6, y: 3.6, z: PHARE.z - 4.5, haut: 10.5, large: 17.5, pente: 0.3 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve' || this.t < 1.3) return
    const p = this.m.surPlan(d.ecran, new Plane(HAUT, -EAU))
    if (!p) return
    this.touche = true
    // Vers le large seulement : à gauche, à droite, jamais vers la ville.
    this.but = Math.max(-1.25, Math.min(1.25, Math.atan2(p.x - PHARE.x, Math.max(0.5, PHARE.z - p.z))))
  }
  image(dt: number) {
    const { m } = this
    const avant = this.t
    this.t += dt
    // Il monte l'escalier, puis apparaît sur le balcon.
    if (avant < 0.5 && this.t >= 0.5) jouerTape()
    if (avant < 1.1 && this.t >= 1.1) {
      m.joueur.groupe.visible = true
      m.joueur.faire('regarderDehors')
      this.faisceau.visible = true
      jouerInterrupteur()
    }
    m.glisser(PHARE.x - 0.05, this.t < 1.1 ? 0 : PHARE.balcon + 0.07, PHARE.z + (this.t < 1.1 ? 1.6 : 0.78), PI - this.angle, dt, 30)
    m.tourLampe = false
    this.angle += (this.but - this.angle) * Math.min(1, dt * 5)
    this.faisceau.rotation.set(-0.3, -this.angle, 0, 'YXZ')
    this.bateaux.forEach((b, i) => {
      const [x, z] = PERDUS[i]
      const a = Math.atan2(x - PHARE.x, PHARE.z - z)
      if (this.t > 1.4 && this.touche && b.vu < 1 && Math.abs(a - this.angle) < 0.17) {
        b.vu = Math.min(1, b.vu + dt / 0.8)
        if (b.vu === 1) {
          b.feu.visible = true
          jouerCorne()
          jouerSerie(this.bateaux.filter((q) => q.vu === 1).length)
          m.feter({ x, z }, 6, 2)
          if (this.bateaux.every((q) => q.vu === 1)) {
            this.reste = 4
            m.joueur.faire('saluer')
            m.reussir('phare', PHARE.x, PHARE.z + 0.8, PHARE.balcon + 1.6)
          }
        }
      }
      b.g.position.y = EAU + Math.sin(m.temps * 1.5 + i) * 0.06
      b.g.rotation.z = Math.sin(m.temps * 1.1 + i) * 0.06
      b.brume.forEach((s, k) => {
        s.material.opacity = 0.85 * (1 - b.vu) * (0.85 + Math.sin(m.temps + k) * 0.15)
        s.visible = b.vu < 1
        s.position.x += Math.sin(m.temps * 0.5 + k) * dt * 0.1
      })
    })
    if (this.reste && (this.reste -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    if (this.t < 1.6 || this.reste) return null
    const i = this.bateaux.findIndex((b) => b.vu < 1)
    return i >= 0 && !this.touche ? { de: [PHARE.x, EAU, PHARE.z - 9], vers: [PERDUS[i][0], 0, PERDUS[i][1]] } : null
  }
  finir() {
    const { m } = this
    for (const b of this.bateaux) {
      for (const s of [...b.brume, b.feu]) { s.removeFromParent(); s.material.dispose() }
      m.oter(b.g)
    }
    this.faisceau.geometry.dispose()
    ;(this.faisceau.material as MeshBasicMaterial).dispose()
    this.faisceau.removeFromParent()
    m.tourLampe = true
    m.placer(PHARE.x, PHARE.z + 1.75)
  }
}
const triangle = (c: string, pts: [number, number][], x: number, y: number, ry = PI / 2): Pieces => {
  const s = new Shape()
  pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)))
  return [piece(new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), c, { x, y, ry })]
}
const voile = (c: string): Pieces => triangle(c, [[0, 0], [0.75, 0], [0, 1.15]], -0.01, 0.45)

// ---------- Les ricochets ----------
export class Ricochets implements Partie {
  private m: Dieppe
  private n = 0
  private pierre: Mesh | null = null
  private t = 0
  private sauts = 0
  private sens = 0
  private rond = 0
  private meilleur = 0
  constructor(m: Dieppe) {
    this.m = m
    m.joueur.faire('viserEau')
  }
  cadre = (): Cadre => ({ x: RICOCHETS.x + 0.5, y: 0.2, z: RICOCHETS.z - 3, haut: 5, large: 4.4, pente: 0.32 })
  compte = () => this.meilleur
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.pierre) return
    const p = this.m.surPlan(d.ecran, new Plane(HAUT, -EAU))
    this.sens = p ? Math.max(-0.5, Math.min(0.5, Math.atan2(p.x - RICOCHETS.x, Math.max(1, RICOCHETS.z - p.z)))) : 0
    this.n++
    // De mieux en mieux : la pierre rebondit de plus en plus loin.
    this.sauts = Math.min(8, 1 + this.n + Math.floor(Math.random() * 2))
    this.pierre = this.m.objet([galet('#8f8a86', 0.12, 0.045)])
    this.t = this.rond = 0
    this.m.joueur.faire('tirer')
    jouerTape()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(RICOCHETS.x, hauteur(RICOCHETS.x, RICOCHETS.z), RICOCHETS.z, PI + 0.25 - this.sens, dt)
    if (!this.pierre) return
    this.t += dt
    // Chaque saut dure un peu moins longtemps que le précédent.
    const D = (i: number) => 0.46 * 0.93 ** i
    let [reste, i, loin] = [this.t, 0, 0]
    while (i <= this.sauts && reste > D(i)) { reste -= D(i); loin += 1.7 * 0.93 ** i; i++ }
    if (i > this.rond) {
      this.rond = i
      const [x, z] = this.ou(loin)
      m.rond(x, z, 0.7 + i * 0.05, 1.5)
      m.eclabousser(x, z, 7, 0.7)
      if (i <= this.sauts) { jouerSerie(i - 1); jouerClapotis() }
    }
    if (i > this.sauts) {
      m.oter(this.pierre)
      this.pierre = null
      jouerPlouf()
      m.joueur.faire('viserEau')
      this.meilleur = Math.max(this.meilleur, this.sauts)
      if (this.n % 4 === 0) m.reussir('ricochets', RICOCHETS.x, RICOCHETS.z)
      return
    }
    const k = reste / D(i)
    const [x, z] = this.ou(loin + 1.7 * 0.93 ** i * k)
    const y0 = i ? EAU : 0.55
    this.pierre.position.set(x, y0 + (EAU - y0) * k + Math.sin(k * PI) * (i ? 0.5 * 0.88 ** i : 0.1) + 0.03, z)
    this.pierre.rotation.y += dt * 20
  }
  private ou = (d: number): [number, number] => [RICOCHETS.x + 0.2 + Math.sin(this.sens) * (d + 0.4), RICOCHETS.z - 0.4 - Math.cos(this.sens) * (d + 0.2)]
  indice(): Indice | null {
    return !this.pierre && this.n < 2 ? { de: [RICOCHETS.x + 0.5, EAU, RIVE - 3] } : null
  }
  finir() {
    if (this.pierre) this.m.oter(this.pierre)
    this.m.placer(RICOCHETS.x, RICOCHETS.z + 0.3)
  }
}

// ---------- La tour de galets ----------
const TAILLES = [0.4, 0.36, 0.33, 0.29, 0.25, 0.21, 0.16]
const GRIS = ['#a9a5a0', '#8b8c8e', '#c4b39b', '#d8d5cf', '#9a8f86', '#b9b8b5', '#eeebe4']
export class TourDeGalets implements Partie {
  private m: Dieppe
  private poses: { o: Mesh; x: number }[] = []
  private o!: Mesh
  private y = 0.16
  private chute = 0
  private roule = 0
  private de = 0
  private repos = 0
  private reste = 0
  constructor(m: Dieppe) {
    this.m = m
    this.suivant()
    m.joueur.faire('encourager')
  }
  private get h() {
    return TAILLES[this.poses.length] * 0.38
  }
  private suivant() {
    const i = this.poses.length
    this.o = this.m.objet([galet(GRIS[i], TAILLES[i], this.h)], GALETS.x, this.y + 0.9, GALETS.z, true)
    this.chute = this.roule = 0
  }
  cadre = (): Cadre => ({ x: GALETS.x - 0.45, y: 0.95, z: GALETS.z, haut: 3.1, large: 3.1, pente: 0.16 })
  compte = () => this.poses.length
  toucher(d: Doigt) {
    if (d.sorte !== 'pose' || this.chute || this.roule || this.reste) return
    this.chute = 0.001
    this.repos = 0
    this.de = this.o.position.x - GALETS.x
    jouerSaut()
  }
  image(dt: number) {
    const { m, o } = this
    m.glisser(GALETS.x - 1.45, 0, GALETS.z + 0.25, 0.95, dt)
    this.repos += dt
    if (this.reste) {
      this.poses.forEach((p, i) => (p.o.rotation.z = Math.sin(m.temps * 3 + i) * 0.03))
      if ((this.reste -= dt) <= 0) m.arreterPartie()
      return
    }
    const sommet = this.poses.at(-1)?.x ?? 0
    const pose = this.y + this.h
    if (this.roule) {
      // Trop loin du milieu : il roule par terre, et on recommence avec le même.
      this.roule = Math.min(1, this.roule + dt / 0.7)
      const s = Math.sign(this.de - sommet) || 1
      o.position.set(GALETS.x + this.de + s * this.roule * 0.75, pose + (0.08 - pose) * this.roule ** 2, GALETS.z + this.roule * 0.35)
      o.rotation.z = -s * this.roule * 5
      if (this.roule === 1) { m.oter(o); this.suivant() }
      return
    }
    if (!this.chute) {
      o.position.set(GALETS.x + Math.sin(m.temps * 1.7) * 0.75, this.y + 0.85, GALETS.z)
      return
    }
    this.chute = Math.min(1, this.chute + dt / 0.32)
    o.position.y = this.y + 0.85 + (pose - this.y - 0.85) * this.chute ** 2
    if (this.chute < 1) return
    const ecart = this.de - sommet
    if (Math.abs(ecart) > 0.36) {
      this.roule = 0.001
      jouerBonk()
      jouerEcroule()
      return
    }
    // Il se recale doucement vers le milieu : la tour tient toujours debout.
    const x = Math.max(-0.12, Math.min(0.12, sommet * 0.5 + ecart * 0.3))
    m.voler(o, [GALETS.x + x, pose, GALETS.z], 0.12, 0)
    this.poses.push({ o, x })
    this.y = pose + this.h * 0.86
    jouerSerie(this.poses.length)
    jouerTape()
    if (this.poses.length < TAILLES.length) return this.suivant()
    this.reste = 3.2
    m.joueur.faire('danser')
    m.reussir('galets', GALETS.x, GALETS.z)
  }
  indice(): Indice | null {
    return !this.reste && !this.chute && !this.roule && this.repos > (this.poses.length ? 5 : 0.8) ? { de: [GALETS.x, this.y + 0.5, GALETS.z] } : null
  }
  finir() {
    this.m.oter(...this.poses.map((p) => p.o), ...(this.reste ? [] : [this.o]))
    this.m.placer(GALETS.x - 1.45, GALETS.z + 0.25)
  }
}

// ---------- Le cerf-volant ----------
export const cerfVolant = (): Pieces => {
  const part = (c: string, pts: [number, number][]): Pieces => triangle(c, pts, 0, 0, 0)
  return [...part('#e8483f', [[0, 0], [0, 0.6], [-0.5, 0]]), ...part('#ffc531', [[0, 0], [0.5, 0], [0, 0.6]]), ...part('#3a8ee6', [[0, 0], [-0.5, 0], [0, -0.95]]), ...part('#2fb380', [[0, 0], [0, -0.95], [0.5, 0]]), pave(0.03, 1.55, 0.02, '#fdfaf2', 0, -0.95, 0.025), pave(1, 0.03, 0.02, '#fdfaf2', 0, -0.015, 0.025), bille('#ffffff', -0.15, 0.15, 0.03, [0.06, 0.07, 0.02]), bille('#ffffff', 0.15, 0.15, 0.03, [0.06, 0.07, 0.02]), bille('#22232a', -0.14, 0.15, 0.045, 0.03), bille('#22232a', 0.16, 0.15, 0.045, 0.03)]
}
const etoile3D = (): Pieces => [...serie(5, (i) => { const a = (i / 5) * PI * 2; return bille('#ffd13d', Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0, [0.1, 0.18, 0.07], { rz: -a }) }), bille('#ffe27a', 0, 0, 0, [0.17, 0.17, 0.09])]
export class CerfVolant implements Partie {
  readonly degage = true
  private m: Dieppe
  private o: Mesh
  private corde: Mesh
  private queue: Mesh[]
  private etoiles: { o: Mesh; t: number }[]
  private p = new Vector3(CERF.x, 3.2, CERF.z - 2.5)
  private but = this.p.clone()
  private n = 0
  private touche = false
  constructor(m: Dieppe) {
    this.m = m
    this.o = m.objet(cerfVolant())
    this.corde = m.objet(fil('#ffffff', 0.012))
    this.queue = serie(6, (i) => m.objet([bille(COULEURS[i % 5], -0.09, 0, 0, [0.1, 0.055, 0.03]), bille(COULEURS[i % 5], 0.09, 0, 0, [0.1, 0.055, 0.03])], this.p.x, this.p.y - 1 - i * 0.25, this.p.z))
    this.etoiles = serie(3, () => ({ o: m.objet(etoile3D()), t: 0 }))
    this.etoiles.forEach((_, i) => this.poser(i))
    m.joueur.faire('tenirCerf')
  }
  private poser(i: number) {
    const k = this.n * 3 + i * 7
    this.etoiles[i].o.position.set(CERF.x + (alea(k + 1) - 0.5) * 6.4, 3.4 + ((i + this.n) % 3) * 1.25 + alea(k + 2) * 0.7, this.p.z)
    this.etoiles[i].t = 0
  }
  cadre = (): Cadre => ({ x: CERF.x, y: 3.35, z: CERF.z - 1, haut: 8.4, large: 7.8, pente: 0.03 })
  compte = () => this.n
  toucher(d: Doigt) {
    if (d.sorte === 'leve') return
    const q = this.m.surPlan(d.ecran, new Plane(new Vector3(0, 0, 1), -this.p.z))
    if (!q) return
    this.touche = true
    this.but.set(Math.max(CERF.x - 6, Math.min(CERF.x + 6, q.x)), Math.max(2.6, Math.min(7, q.y)), this.p.z)
  }
  image(dt: number) {
    const { m, p } = this
    m.glisser(CERF.x, 0, CERF.z, PI, dt)
    const [dx, dy] = [this.but.x - p.x, this.but.y - p.y]
    const v = Math.min(1, dt * 2.6)
    p.x += dx * v
    p.y += dy * v
    this.o.position.set(p.x + Math.sin(m.temps * 1.3) * 0.12, p.y + Math.sin(m.temps * 1.9) * 0.1, p.z)
    this.o.rotation.z = -Math.max(-0.7, Math.min(0.7, dx * 0.35)) + Math.sin(m.temps * 2.3) * 0.07
    let avant = new Vector3(0, -0.95, 0).applyEuler(this.o.rotation).add(this.o.position)
    this.queue.forEach((q, i) => {
      // Chaque nœud suit le précédent, et le vent le fait onduler.
      const la = avant.clone().add(new Vector3(Math.sin(m.temps * 5 - i * 0.8) * 0.07, -0.23, 0))
      q.position.lerp(la, Math.min(1, dt * 13))
      q.rotation.z = Math.sin(m.temps * 5 - i) * 0.4
      avant = q.position
    })
    tendre(this.corde, new Vector3(CERF.x + 0.02, 1.05, CERF.z - 0.42), this.o.position)
    this.etoiles.forEach((e, i) => {
      e.t = Math.min(1, e.t + dt / 0.4)
      e.o.scale.setScalar(Math.max(0.01, e.t) * (1 + Math.sin(m.temps * 4 + i) * 0.08))
      e.o.rotation.y = Math.sin(m.temps * 1.8 + i) * 0.6
      if (e.t < 1 || Math.hypot(e.o.position.x - this.o.position.x, e.o.position.y - this.o.position.y) > 0.72) return
      m.feter({ x: e.o.position.x, z: e.o.position.z }, 5, e.o.position.y - 0.3)
      jouerSerie(this.n % 9)
      this.n++
      this.poser(i)
      if (this.n % 8 === 0) m.reussir('cerfVolant', CERF.x, CERF.z)
    })
  }
  indice(): Indice | null {
    if (this.touche && this.n > 0) return null
    const { x, y, z } = this.etoiles[0].o.position
    return { de: [this.o.position.x, this.o.position.y, z], vers: [x, y, z] }
  }
  finir() {
    this.m.oter(this.o, this.corde, ...this.queue, ...this.etoiles.map((e) => e.o))
    this.m.placer(CERF.x, CERF.z)
  }
}
