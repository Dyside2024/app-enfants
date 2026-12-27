import { Group, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import { GESTES, type Geste, type Pose } from '../appartement/famille/gestes'
import { fabriquerPapa } from '../appartement/famille/papa'
import type { Pantin } from '../appartement/famille/pantin'
import { PEAU, visagePapa, yeuxPapa } from '../appartement/famille/visagePapa'
import { fabriquerEnfant } from '../appartement/personnages/enfant'
import { habitsDe, MANCHES_COURTES } from '../appartement/personnages/habits'
import { tenueDe } from '../personnage/tenue'
import { souderMatieres } from '../rendu/matieres'
import type { Profil } from '../stockage/db'
import { casque } from './casque'
import { M, PEDALIER, PRISES } from './longtail'
import { anneauxBras, anneauxJambe, chaussure, mainFermee, mainOuverte, Membre, V } from './membres'

/*
 * Papa et ses deux passagers, assis sur le vélo. Ils sont posés DANS le vélo : tout ce qui suit est dans son repère
 * (z vers l'avant, y vers le haut, x positif du côté du trottoir). Les bras et les jambes sont refaits à chaque image.
 */

const { sin, cos } = Math
const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
/** Les vraies jambes sont cachées, mais une jupe ou une cape suit leur position. */
const ASSISE = { jd: -1.2, jg: -1.2, jz: 0.3 }
const gestes: Record<string, Geste> = {
  veloPedale: (t, p) => mettre(p, { bx: 0.06, bz: sin(t * 3.4) * 0.018, tx: -0.08, ty: 0, tz: sin(t * 3.4) * 0.02, y: 0 }),
  veloRit: (t, p) => mettre(p, { bx: -0.02, bz: 0.08 * sin(t * 9), tx: -0.32 + sin(t * 18) * 0.03, ty: -0.45, tz: 0.12 * sin(t * 9), y: 0 }),
  veloAssis: (t, p) => mettre(p, { ...ASSISE, tx: -0.15, ty: sin(t * 0.7) * 0.35 - 0.2, tz: sin(t * 1.3) * 0.05, bz: sin(t * 1.7) * 0.02, y: 0 }),
  veloCoucou: (t, p) => mettre(p, { ...ASSISE, tx: -0.2, ty: -0.45 + sin(t * 2) * 0.1, tz: sin(t * 7) * 0.05, bz: sin(t * 7) * 0.03, y: 0 }),
  veloTend: (t, p) => mettre(p, { ...ASSISE, tx: -0.42, ty: -0.6, tz: sin(t * 4) * 0.04, bz: -0.05, y: 0 }),
  veloHaut: (t, p) => mettre(p, { ...ASSISE, tx: -0.36 + sin(t * 9) * 0.04, ty: -0.4 + sin(t * 3) * 0.15, tz: sin(t * 9) * 0.07, bz: sin(t * 9) * 0.04, y: 0 }),
  veloChatouille: (t, p) => mettre(p, { ...ASSISE, bx: 0.1, tx: -0.16, ty: -0.5, tz: sin(t * 12) * 0.08, y: 0 }),
}
Object.assign(GESTES, gestes)

export type Action = 'assis' | 'coucou' | 'tend' | 'haut' | 'chatouille'
const POSE: Record<Action, string> = { assis: 'veloAssis', coucou: 'veloCoucou', tend: 'veloTend', haut: 'veloHaut', chatouille: 'veloChatouille' }

/** Le sens d'une main ouverte : `haut` vers le bout des doigts, `paume` vers ce qu'elle regarde. */
function sens(haut: Vector3, paume: Vector3): Quaternion {
  const y = haut.normalize()
  const z = paume.addScaledVector(y, -paume.dot(y)).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z))
}
const casquer = (p: Pantin, coque: string, bord: string, x = 0, y = 0) => {
  const o = new Mesh(souderMatieres(casque(coque, bord)), p.sansMembres().matiere)
  const tour = p.casquer(o)
  o.scale.setScalar(tour > 1.05 ? 1.1 : 1)
  o.position.y = y
  o.rotation.x = x
}

/** Où sont les épaules et les hanches, vues du vélo. */
class Attaches {
  readonly bras = [new Vector3(), new Vector3()]
  readonly jambes = [new Vector3(), new Vector3()]
  private de: { bras: Object3D[]; jambes: Object3D[] }
  constructor(p: Pantin) {
    this.de = p.sansMembres()
  }
  lire(velo: Group) {
    for (const quoi of ['bras', 'jambes'] as const)
      this.de[quoi].forEach((o, i) => {
        o.updateWorldMatrix(true, false)
        const v = velo.worldToLocal(this[quoi][i].setFromMatrixPosition(o.matrixWorld))
        if (quoi === 'bras') v.set(v.x * 0.9, v.y - 0.012, v.z)
      })
  }
}

const COTES = [-1, 1]

/** Papa : les mains sur le guidon, les pieds qui suivent les pédales. */
export class Pilote {
  readonly corps = fabriquerPapa()
  private attaches: Attaches
  private bras: Membre[]
  private jambes: Membre[]
  private pieds: Mesh[]
  private poignets: Vector3[]
  private pedales: Mesh[]
  private visages = [false, true].map((rit) => [visagePapa(rit), yeuxPapa(rit)] as const)
  private rire = 0
  private rit = false
  private velo: Group

  constructor(velo: Group, pedales: Mesh[]) {
    this.velo = velo
    this.pedales = pedales
    const p = this.corps
    const { matiere } = p.sansMembres()
    casquer(p, '#e9e4d8', '#3b4150', -0.09, 0.045)
    p.groupe.position.set(0, M.selle + 0.04 - p.assise, M.papa)
    this.attaches = new Attaches(p)
    const mains = COTES.map((s, i) => mainFermee(PEAU, V(...PRISES[i].o), V(...PRISES[i].axe), V(s * 0.75, 0.75, 0), 0.03, 1.12, 1))
    this.poignets = mains.map((m) => m.poignet)
    const poings = new Mesh(souderMatieres(mains.flatMap((m) => m.pieces)), matiere)
    this.bras = COTES.map(() => new Membre(anneauxBras('#3f74ad', PEAU, 0.083, false), 0.62, matiere))
    this.jambes = COTES.map(() => new Membre(anneauxJambe('#2f3d5c', 0.118, false), 0.86, matiere))
    const forme = souderMatieres(chaussure('#f4f1ea', 0.92))
    this.pieds = COTES.map((s) => {
      const o = new Mesh(forme, matiere)
      o.rotation.set(0, s * 0.06, 0, 'YXZ')
      return o
    })
    velo.add(p.groupe, poings, ...[...this.bras, ...this.jambes].map((m) => m.mesh), ...this.pieds)
  }

  /** Il éclate de rire pendant `duree` secondes. */
  rigoler(duree: number) {
    this.rire = duree
  }

  image(dt: number, temps: number, tour: number) {
    const p = this.corps
    this.rire -= dt
    const rit = this.rire > 0
    if (rit !== this.rit) {
      this.rit = rit
      p.grimace(...this.visages[rit ? 1 : 0])
    }
    p.faire(rit ? 'veloRit' : 'veloPedale')
    p.animer(dt, temps, 0, 0)
    this.attaches.lire(this.velo)
    COTES.forEach((s, i) => {
      const a = tour + (i ? 0 : Math.PI)
      const [py, pz] = [PEDALIER.y - cos(a) * PEDALIER.r, PEDALIER.z - sin(a) * PEDALIER.r]
      this.pedales[i].position.set(s * PEDALIER.x, py, pz)
      const pente = 0.08 + sin(a) * 0.16
      const cheville = CHEVILLE.set(s * PEDALIER.x, py + 0.128, pz - 0.085)
      this.pieds[i].position.copy(cheville)
      this.pieds[i].rotation.x = pente
      this.jambes[i].placer(this.attaches.jambes[i], cheville, VERS.set(s * 0.12, 0.2, 1))
      this.bras[i].placer(this.attaches.bras[i], this.poignets[i], VERS.set(s * 0.8, -0.75, -0.1))
    })
  }
}
const CHEVILLE = new Vector3()
const VERS = new Vector3()

interface Main {
  /** Le poignet quand il tient la rambarde. */
  tenue: Vector3
  poing: Mesh
  ouverte: Mesh
  place: Vector3
  sens: Quaternion
}

/** Un enfant sur le porte-bagages : il se tient, fait coucou, attrape, chatouille. */
export class Passager {
  readonly corps: Pantin
  readonly prenom: string
  action: Action = 'assis'
  /** Ce qu'il essaie d'attraper, dans le repère du vélo. */
  readonly cible = new Vector3()
  private reste = 0
  private rang: number
  private attaches: Attaches
  private bras: Membre[]
  private jambes: Membre[]
  private pieds: Vector3[]
  private mains: Main[]
  private velo: Group

  constructor(profil: Profil, rang: number, velo: Group) {
    this.rang = rang
    this.velo = velo
    this.prenom = profil.prenom
    const z = rang ? M.chloe : M.liam
    const p = (this.corps = fabriquerEnfant(profil))
    const { matiere } = p.sansMembres()
    const t = tenueDe(profil)
    const h = habitsDe(t)
    casquer(p, ...((rang ? ['#e85d9e', '#ffffff'] : ['#ffc531', '#e8483f']) as [string, string]))
    p.groupe.position.set(0, M.pont + 0.02 - p.assise, z)
    this.attaches = new Attaches(p)
    const [g, k] = rang ? [1.08, 0.92] : [1, 0.86]
    const nue = h.bas.forme === 'short' || h.bas.forme === 'jupe'
    this.bras = COTES.map(() => new Membre(anneauxBras(h.haut.couleur, t.peau, 0.064 * g, MANCHES_COURTES.includes(h.haut.forme)), 0.36 * g, matiere))
    this.jambes = COTES.map(() => new Membre(anneauxJambe(nue ? t.peau : h.bas.couleur, 0.082 * (rang ? 1.05 : 1), nue), rang ? 0.56 : 0.54, matiere))
    this.pieds = COTES.map((s) => V(s * 0.33, 0.523, z + (rang ? 0.24 : 0.2)))
    const forme = souderMatieres(chaussure(h.pieds.couleur, 0.74))
    const souliers = COTES.map((s, i) => {
      const o = new Mesh(forme, matiere)
      o.position.copy(this.pieds[i])
      o.rotation.y = s * 0.12
      return o
    })
    this.mains = COTES.map((s) => {
      const f = mainFermee(t.peau, V(s * 0.3, 1.07, z + 0.2), V(0, 0, -s), V(s * 0.25, 1, -0.1), 0.02, k, -s)
      return { tenue: f.poignet, poing: new Mesh(souderMatieres(f.pieces), matiere), ouverte: new Mesh(souderMatieres(mainOuverte(t.peau, k * 1.08, -s, 1.3)), matiere), place: f.poignet.clone(), sens: sens(V(s * 0.2, 0.3, 1), V(0, -1, 0.2)) }
    })
    velo.add(p.groupe, ...souliers, ...[...this.bras, ...this.jambes].map((m) => m.mesh), ...this.mains.flatMap((m) => [m.poing, m.ouverte]))
  }

  /** Fait quelque chose pendant `duree` secondes, puis se tient de nouveau. */
  faire(action: Action, duree: number) {
    this.action = action
    this.reste = duree
  }

  /** Où va la main, et comment elle est tournée. Rien : elle tient la rambarde. */
  private vise(i: number, t: number): { place: Vector3; sens: Quaternion } | null {
    const s = COTES[i]
    const a = this.attaches.bras[i]
    const k = this.rang ? 1.05 : 0.94
    const agite = sin(t * 10 + i * 2 + this.rang)
    switch (this.action) {
      case 'coucou':
        // Une main salue, l'autre tient : c'est plus sûr sur un vélo.
        if (i !== (this.rang ? 1 : 0)) return null
        return { place: a.clone().add(V(s * (0.42 + agite * 0.05), 0.33, 0.06).multiplyScalar(k)), sens: sens(V(s * (0.35 + agite * 0.4), 1, 0.1), V(s * 0.5, 0, 1)) }
      case 'haut':
        return { place: a.clone().add(V(s * (0.41 + agite * 0.04), 0.35 + agite * 0.03, 0.05).multiplyScalar(k)), sens: sens(V(s * (0.4 + agite * 0.25), 1, 0.1), V(s * 0.4, 0, 1)) }
      case 'tend': {
        if (i !== 0) return null
        const vers = this.cible.clone().sub(a)
        // Jamais à travers sa tête : la main reste sur le côté.
        vers.x = Math.min(vers.x, -0.5 * Math.abs(vers.y))
        vers.setLength(0.52 * k)
        vers.x = Math.min(vers.x, -0.38 * k)
        return { place: a.clone().add(vers), sens: sens(vers.clone(), V(0.2, -0.2, 1)) }
      }
      case 'chatouille':
        if (this.rang) return { place: a.clone().add(V(s * 0.41, 0.35, 0.05).multiplyScalar(k)), sens: sens(V(s * (0.4 + agite * 0.25), 1, 0.1), V(s * 0.4, 0, 1)) }
        return { place: V(s * (0.17 + sin(t * 16 + i) * 0.03), 1.3 + cos(t * 16 + i * 2) * 0.03, -0.46), sens: sens(V(s * (0.25 + sin(t * 20) * 0.2), 0.75, 0.62), V(0, -0.4, 1)) }
    }
    return null
  }

  image(dt: number, temps: number) {
    this.reste -= dt
    if (this.reste <= 0 && this.action !== 'assis') this.faire('assis', 0)
    const p = this.corps
    p.faire(POSE[this.action])
    p.animer(dt, temps + this.rang, 0, 0)
    this.attaches.lire(this.velo)
    COTES.forEach((s, i) => {
      const m = this.mains[i]
      const but = this.vise(i, temps)
      const k = 1 - Math.exp(-dt * 13)
      m.place.lerp(but ? but.place : m.tenue, k)
      if (but) m.sens.slerp(but.sens, k)
      // Le poing se referme quand la main est revenue sur la barre.
      const tient = !but && m.place.distanceTo(m.tenue) < 0.03
      if (tient) m.place.copy(m.tenue)
      m.poing.visible = tient
      m.ouverte.visible = !tient
      m.ouverte.position.copy(m.place)
      m.ouverte.quaternion.copy(m.sens)
      this.bras[i].placer(this.attaches.bras[i], m.place, tient ? VERS.set(s, 0.55, -0.6) : this.action === 'chatouille' && !this.rang ? VERS.set(s, -0.35, 0) : VERS.set(s, -0.9, 0))
      this.jambes[i].placer(this.attaches.jambes[i], this.pieds[i], VERS.set(s * 0.5, 0.55, 1))
    })
  }
}
