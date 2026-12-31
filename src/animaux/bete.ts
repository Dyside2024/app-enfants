import { Bone, BufferAttribute, Group, MeshStandardMaterial, Skeleton, SkinnedMesh, Vector3, type BufferGeometry } from 'three'
import type { Personnage } from '../appartement/famille/pantin'
import { petitAPetit, Travail, type Etapes } from '../appartement/famille/reserve'
import { souderMatieres } from '../rendu/matieres'
import { dessiner, piecesDe, type Dessin } from './animaux'
import { formeCollier } from './colliers'

/*
 * L'animal de l'enfant, articulé : une seule peau, sans couture, tirée par quelques os (tête, pattes, queue, ailes).
 * Il regarde vers les z positifs, les pattes en y = 0. Mêmes gestes que Alma (famille/chat.ts), chacun à sa façon.
 */

/** Le grain des animaux : assez fin pour l'animal de l'enfant, plus léger pour ceux de la boutique. */
export const GRAIN = 1.7
export const GRAIN_BOUTIQUE = 2.1

type P = [x: number, y: number, z: number]
export type Allure = 'trotte' | 'trottine' | 'dandine' | 'bondit' | 'vole' | 'rampe'
interface Plan {
  allure: Allure
  /** Hauteur du sommet de la tête. */
  haut: number
  /** Le cou : d'où à où la peau passe du corps à la tête [y, z, y, z], et le pivot [y, z]. */
  cou: [number, number, number, number]
  pivot: [number, number]
  /** Les pattes : hauteur de la hanche, puis x et z devant et derrière. */
  pattes?: { h: number; av: [number, number]; ar: [number, number] }
  /** De combien il peut se baisser quand il se couche (d'habitude : la hauteur des pattes). */
  baisse?: number
  /** La queue : sa base et son milieu [y, z] ; `haute` : seulement ce qui est au-dessus de cette hauteur. */
  queue?: { a: [number, number]; b: [number, number]; haute?: number }
  oreilles?: number
  coque?: 'carapace' | 'piquants'
  ailes?: boolean
}
const PLANS: Record<string, Plan> = {
  chien: { allure: 'trotte', haut: 0.7, cou: [0.33, 0.09, 0.42, 0.125], pivot: [0.4, 0.12], pattes: { h: 0.16, av: [0.072, 0.1], ar: [0.076, -0.17] }, queue: { a: [0.3, -0.2], b: [0.44, -0.34], haute: 0.2 } },
  chat: { allure: 'trotte', haut: 0.71, cou: [0.31, 0.09, 0.39, 0.125], pivot: [0.38, 0.12], pattes: { h: 0.15, av: [0.062, 0.1], ar: [0.065, -0.16] }, queue: { a: [0.28, -0.2], b: [0.47, -0.35], haute: 0.2 } },
  renard: { allure: 'trotte', haut: 0.74, cou: [0.31, 0.09, 0.39, 0.125], pivot: [0.38, 0.12], pattes: { h: 0.15, av: [0.06, 0.1], ar: [0.063, -0.155] }, queue: { a: [0.28, -0.22], b: [0.38, -0.42], haute: 0.18 } },
  lapin: { allure: 'bondit', haut: 0.78, cou: [0.27, 0.05, 0.32, 0.07], pivot: [0.29, 0.05], pattes: { h: 0.1, av: [0.05, 0.13], ar: [0.115, -0.03] }, baisse: 0.02, oreilles: 0.5 },
  cochon: { allure: 'trottine', haut: 0.43, cou: [0.2, 0.05, 0.24, 0.13], pivot: [0.2, 0.07], pattes: { h: 0.075, av: [0.075, 0.11], ar: [0.09, -0.145] } },
  herisson: { allure: 'trottine', coque: 'piquants', haut: 0.36, cou: [0.2, 0.08, 0.21, 0.15], pivot: [0.19, 0.06], pattes: { h: 0.08, av: [0.07, 0.09], ar: [0.08, -0.125] } },
  tortue: { allure: 'dandine', coque: 'carapace', haut: 0.45, cou: [0.16, 0.1, 0.24, 0.17], pivot: [0.17, 0.09], pattes: { h: 0.09, av: [0.13, 0.09], ar: [0.13, -0.18] }, queue: { a: [0.11, -0.2], b: [0.09, -0.27] } },
  crocodile: { allure: 'dandine', haut: 0.43, cou: [0.2, 0.07, 0.27, 0.17], pivot: [0.21, 0.08], pattes: { h: 0.09, av: [0.125, 0.09], ar: [0.13, -0.16] }, queue: { a: [0.16, -0.2], b: [0.1, -0.37] } },
  perroquet: { allure: 'vole', haut: 0.7, cou: [0.38, 0.02, 0.45, 0.035], pivot: [0.41, 0.03], queue: { a: [0.17, -0.06], b: [0.08, -0.24] }, ailes: true },
  serpent: { allure: 'rampe', haut: 0.6, cou: [0.24, -0.05, 0.42, 0.05], pivot: [0.28, -0.03] },
}
/** Le serpent qui avance : une chaîne de petits os le long du dos. */
const ANNEAUX = [-0.12, -0.26, -0.4, -0.54, -0.68, -0.82]

const { sin, cos, abs, max, min } = Math
const doux = (a: number, b: number, v: number) => {
  const k = max(0, min(1, (v - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

interface Pose {
  /** Le corps : hauteur, bascule (négatif = l'avant se lève), roulis, et tassement. */
  y: number; rx: number; rz: number; sy: number
  tx: number; ty: number; tz: number
  /** La tête rentrée (tortue, hérisson) : 0 à 1. */
  rentre: number
  av: number; ar: number; lav: number; lar: number
  /** La patte avant droite seule. */
  pat: number
  qx: number; qy: number
  /** Les ailes : ouvertes (0 à 1), et combien elles battent. */
  ailes: number; bat: number
}
const REPOS: Pose = { y: 0, rx: 0, rz: 0, sy: 1, tx: 0, ty: 0, tz: 0, rentre: 0, av: 0, ar: 0, lav: 1, lar: 1, pat: 0, qx: 0, qy: 0, ailes: 0, bat: 0 }
const CLES = Object.keys(REPOS) as (keyof Pose)[]
const mettre = (p: Pose, q: Partial<Pose>) => void Object.assign(p, q)
type Geste = (t: number, p: Pose, b: Plan) => void
/** Les pattes repliées sous le ventre, plus ou moins. */
const replier = (b: Plan, k: number): Partial<Pose> => {
  const h = b.baisse ?? b.pattes?.h ?? 0
  return b.pattes ? { y: -h * k, lav: 1 - (h / b.pattes.h) * k, lar: 1 - (h / b.pattes.h) * k } : {}
}
/** Assis : le chien, le chat et le renard sur leur derrière ; les autres se posent sur le ventre. */
const asseoir: Geste = (_, p, b) => {
  if (b.allure === 'trotte') mettre(p, { y: -0.035, rx: -0.6, av: 0.6, ar: -0.65, lar: 0.45, lav: 1.12, tx: 0.42, qx: 0.9 })
  else if (b.pattes) mettre(p, replier(b, 0.45))
  else if (b.ailes) mettre(p, { y: -0.03, sy: 0.96 })
}
const avec = (base: Geste, plus: (t: number) => Partial<Pose>): Geste => (t, p, b) => {
  base(t, p, b)
  mettre(p, plus(t))
}
const GESTES: Record<string, Geste> = {
  assise: avec(asseoir, (t) => ({ ty: sin(t * 0.6) * 0.45, tz: sin(t * 0.9) * 0.08, qy: sin(t * 1.4) * 0.35 })),
  saluer: avec(asseoir, (t) => ({ ty: 0, tz: sin(t * 2.2) * 0.16, qy: sin(t * 7) * 0.5, ailes: max(0, sin(t * 1.6)) * 0.4 })),
  dormir: (t, p, b) => {
    const r = replier(b, 0.82)
    mettre(p, { ...r, y: (r.y ?? 0) + sin(t * 1.5) * 0.004, sy: 1 + sin(t * 1.5) * 0.015, tx: b.ailes ? 0.5 : 0.32, ty: 0.35, tz: 0.18, qy: 0.9 })
  },
  laver: avec(asseoir, (t) => ({ pat: -1.1 + sin(t * 6) * 0.2, tx: 0.55 + sin(t * 6) * 0.1, ty: -0.25, ailes: 0.25 + sin(t * 9) * 0.1 })),
  ronronner: avec(asseoir, (t) => ({ tx: 0.1 + sin(t * 2.4) * 0.1, tz: sin(t * 2.4) * 0.28, qy: sin(t * 6) * 0.6, rz: sin(t * 2.4) * 0.04 })),
  content: (t, p) => mettre(p, { y: abs(sin(t * 7)) * 0.1, tz: sin(t * 7) * 0.16, qy: sin(t * 13) * 0.7, ailes: 0.55, bat: 0.5 }),
  jouer: (t, p, b) => {
    if (b.allure === 'trotte' && t % 5 < 2.4) mettre(p, { y: -0.13, rz: 2.75 + sin(t * 3) * 0.25, av: -0.3 + sin(t * 9) * 0.5, pat: sin(t * 9 + 1) * -0.6, ar: 0.4 - sin(t * 7) * 0.4, tx: 0.2, qy: sin(t * 5) * 0.8 })
    else mettre(p, { y: abs(sin(t * 5)) * 0.12, rx: 0.1 - abs(sin(t * 5)) * 0.35, av: -0.4, pat: sin(t * 10) * -0.6, tz: sin(t * 5) * 0.15, qy: sin(t * 11) * 0.6, ailes: 0.5, bat: 0.5 })
  },
  guetter: (t, p, b) => mettre(p, { y: -0.04, rx: 0.16, av: -0.4, lav: b.pattes ? 0.75 : 1, tx: -0.25, rz: sin(t * 9) * 0.04, qy: sin(t * 8) * 0.6 }),
  manger: (t, p, b) => mettre(p, { rx: b.allure === 'trotte' ? 0.26 : 0.1, av: -0.2, ar: -0.2, tx: 0.55 + sin(t * 7) * 0.12, qy: sin(t * 3) * 0.3 }),
  attraper: (t, p) => {
    const k = max(0, sin(t * 3.4))
    mettre(p, { y: k * 0.3, rx: -0.55 * k, av: -0.8 * k, pat: sin(t * 13) * -0.5, ar: 0.5 * k, tx: -0.2, ty: sin(t * 2.1) * 0.3, qy: sin(t * 6) * 0.6, ailes: k * 0.8, bat: k * 0.5 })
  },
  /** Il se cache : la tortue dans sa carapace, le hérisson en boule. */
  cachee: (t, p, b) => {
    mettre(p, { ...replier(b, 0.82), rz: sin(t * 14) * 0.015, tx: 0.5, qx: -0.3, qy: 0 })
    if (b.coque) mettre(p, b.coque === 'carapace' ? { rentre: 1, tx: 0 } : { rentre: 0.3, tx: 0.95 })
  },
  sentir: (t, p) => mettre(p, { rx: 0.08, tx: 0.2 + sin(t * 8) * 0.07, ty: sin(t * 1.3) * 0.25, qy: sin(t * 5) * 0.4 }),
  peur: (t, p, b) => mettre(p, { ...replier(b, 0.4), tx: 0.25, rz: sin(t * 34) * 0.02, qx: -0.5 }),
}

interface Forme { peau: BufferGeometry; dessin: Dessin }
const formes = new Map<string, Travail<Forme>>()
function* fabriquer(id: string, teinte: number, grain: number): Etapes<Forme> {
  const dessin = yield* dessiner(id, teinte, grain)
  const pieces = yield* piecesDe(dessin)
  // Les pièces se suivent dans l'ordre : on sait encore laquelle est une aile ou une carapace.
  const noms = pieces.flatMap(({ g, nom }) => Array<string>(g.getAttribute('position').count).fill(nom))
  yield
  const peau = souderMatieres(pieces.map((p) => p.g))
  yield
  yield* peser(peau, id, noms)
  return { peau, dessin }
}
function travailDe(id: string, teinte: number, grain: number) {
  const cle = `${id} ${teinte} ${grain}`
  let t = formes.get(cle)
  if (!t) formes.set(cle, (t = new Travail(() => fabriquer(id, teinte, grain))))
  return t
}
/** La forme d'un animal, fabriquée une seule fois. */
export const formeDe = (id: string, teinte: number, grain = GRAIN) => travailDe(id, teinte, grain).tout
/** Prépare un animal sans figer l'image (famille/reserve.ts). Vrai quand il est prêt. */
export function prevoirBete(id: string, teinte: number, grain = GRAIN): boolean {
  const l = (id === 'serpent' ? ['serpent', 'rampe'] : [id]).map((x) => [formes.has(`${x} ${teinte} ${grain}`), travailDe(x, teinte, grain)] as const)
  for (const [connu, t] of l) if (!connu) petitAPetit(t)
  return l.every(([, t]) => t.pret)
}
/** L'enfant l'attend devant l'écran : sa préparation passe devant tout le reste, `ms` millisecondes par image. Vrai quand il est prêt. */
export function presser(id: string, teinte: number, ms = 7): boolean {
  const debut = performance.now()
  for (const x of id === 'serpent' ? ['serpent', 'rampe'] : [id]) {
    const t = travailDe(x, teinte, GRAIN)
    while (!t.pret) {
      if (performance.now() - debut > ms) return false
      t.avancer()
    }
  }
  return true
}
/** Rend la mémoire des animaux de la boutique. */
export function oublierFormes(grain: number) {
  for (const [cle, t] of formes) if (cle.endsWith(` ${grain}`)) {
    if (t.pret) t.tout.peau.dispose()
    formes.delete(cle)
  }
}

const OS = ['corps', 'tete', 'yeux', 'avd', 'avg', 'ard', 'arg', 'queue', 'bout', 'oreilles', 'aileG', 'aileD', 'pieds'] as const
type NomOs = (typeof OS)[number]
const rang = Object.fromEntries(OS.map((n, i) => [n, i])) as Record<NomOs, number>
const plan = (id: string) => PLANS[id === 'rampe' ? 'serpent' : id]

/** À quels os tient chaque point de la peau. */
function* peser(g: BufferGeometry, id: string, noms?: string[]): Etapes<void> {
  const b = plan(id)
  const pos = g.getAttribute('position')
  const [os, forces] = [new Uint16Array(pos.count * 4), new Float32Array(pos.count * 4)]
  const [y0, z0, y1, z1] = b.cou
  const l = (y1 - y0) ** 2 + (z1 - z0) ** 2
  for (let i = 0; i < pos.count; i++) {
    if (i % 1500 === 0) yield
    const [x, y, z, nom] = [pos.getX(i), pos.getY(i), pos.getZ(i), noms?.[i] ?? '']
    const liens: [number, number][] = []
    const seul = nom === 'aileG' || nom === 'aileD' || nom === 'pieds' ? rang[nom] : nom === 'oeil' ? rang.yeux : nom === 'carapace' ? rang.corps : -1
    if (seul >= 0) liens.push([seul, 1])
    else {
      let reste = 1
      const prendre = (n: number, k: number) => {
        if (k * reste < 0.001) return
        liens.push([n, k * reste])
        reste *= 1 - k
      }
      if (b.pattes) {
        const devant = z > (b.pattes.av[1] + b.pattes.ar[1]) / 2
        const [px, pz] = devant ? b.pattes.av : b.pattes.ar
        const pres = doux(0.13, 0.075, Math.hypot(abs(x) - px, z - pz))
        prendre(rang[devant ? (x < 0 ? 'avd' : 'avg') : x < 0 ? 'ard' : 'arg'], pres * doux(b.pattes.h + 0.03, b.pattes.h - 0.03, y))
      }
      if (b.queue && !(b.queue.haute && y < b.queue.haute)) {
        const { a, b: m } = b.queue
        const q = doux(a[1] + 0.02, a[1] - 0.05, z) * (b.queue.haute ? doux(b.queue.haute, b.queue.haute + 0.04, y) : 1)
        const loin = ((y - a[0]) * (m[0] - a[0]) + (z - a[1]) * (m[1] - a[1])) / ((m[0] - a[0]) ** 2 + (m[1] - a[1]) ** 2)
        const bout = q * doux(0.7, 1.3, loin)
        prendre(rang.bout, bout)
        if (bout < 1) prendre(rang.queue, (q - bout) / (1 - bout))
      }
      if (b.oreilles) prendre(rang.oreilles, doux(b.oreilles, b.oreilles + 0.06, y))
      prendre(rang.tete, doux(0, 1, ((y - y0) * (y1 - y0) + (z - z0) * (z1 - z0)) / l))
      if (id === 'rampe') ANNEAUX.forEach((a, n) => prendre(OS.length + ANNEAUX.length - 1 - n, doux(ANNEAUX.at(-1 - n)! + 0.05, ANNEAUX.at(-1 - n)! - 0.05, z) * (a < 1 ? 1 : 0)))
      prendre(rang.corps, 1)
    }
    liens.sort((p, q) => q[1] - p[1])
    const total = liens.slice(0, 4).reduce((s, q) => s + q[1], 0)
    liens.slice(0, 4).forEach(([n, k], j) => {
      os[i * 4 + j] = n
      forces[i * 4 + j] = k / total
    })
  }
  g.setAttribute('skinIndex', new BufferAttribute(os, 4))
  g.setAttribute('skinWeight', new BufferAttribute(forces, 4))
}

/** Un corps et ses os. Le serpent en a deux : lové, et étiré. */
class Corps {
  readonly os: Bone[]
  readonly anneaux: Bone[]
  readonly racine = new Group()
  readonly peau: SkinnedMesh
  private collier: SkinnedMesh | null = null
  private squelette: Skeleton
  private id: string
  private forme: Forme
  private matiere: MeshStandardMaterial

  constructor(id: string, teinte: number, matiere: MeshStandardMaterial, grain: number) {
    this.id = id
    this.matiere = matiere
    this.forme = formeDe(id, teinte, grain)
    const b = plan(id)
    const o = this.forme.dessin.oeil
    const [ph, av, ar] = [b.pattes?.h ?? 0, b.pattes?.av ?? [0, 0], b.pattes?.ar ?? [0, 0]]
    const q = b.queue ?? { a: [0, 0], b: [0, 0] }
    const H = ph * 1.25
    const places: Record<NomOs, P> = {
      corps: [0, b.pattes ? H : 0.02, b.pattes ? (av[1] + ar[1]) / 2 : 0], tete: [0, ...b.pivot], yeux: [0, o.y, o.z], avd: [-av[0], H, av[1]], avg: [av[0], H, av[1]], ard: [-ar[0], H, ar[1]], arg: [ar[0], H, ar[1]],
      queue: [0, ...(q.a as [number, number])], bout: [0, ...(q.b as [number, number])], oreilles: [0, b.oreilles ?? 0, b.pivot[1]], aileG: [0.115, 0.385, 0.02], aileD: [-0.115, 0.385, 0.02], pieds: [0, 0.1, 0.03],
    }
    const parent: Partial<Record<NomOs, NomOs>> = { yeux: 'tete', oreilles: 'tete', bout: 'queue' }
    this.os = OS.map(() => new Bone())
    OS.forEach((n, i) => {
      const p = n === 'corps' ? null : (parent[n] ?? 'corps')
      const [x, y, z] = places[n]
      const [a, c, d] = p ? places[p] : [0, 0, 0]
      this.os[i].position.set(x - a, y - c, z - d)
      this.os[i].userData.pose = this.os[i].position.clone()
      if (p) this.os[rang[p]].add(this.os[i])
    })
    this.racine.add(this.os[0])
    this.anneaux = id === 'rampe' ? ANNEAUX.map(() => new Bone()) : []
    this.anneaux.forEach((a, i) => {
      a.position.set(0, i ? 0 : 0.03, ANNEAUX[i] - (ANNEAUX[i - 1] ?? 0))
      ;(this.anneaux[i - 1] ?? this.os[0]).add(a)
    })
    this.racine.updateMatrixWorld(true)
    this.squelette = new Skeleton([...this.os, ...this.anneaux])
    this.peau = this.vetir(this.forme.peau)
  }

  private vetir(g: BufferGeometry) {
    const o = new SkinnedMesh(g, this.matiere)
    o.receiveShadow = true
    o.frustumCulled = false
    this.racine.add(o)
    o.bind(this.squelette, this.racine.matrixWorld.clone().identity())
    return o
  }

  porter(collier: string | null) {
    this.collier?.removeFromParent()
    this.collier?.geometry.dispose()
    this.collier = null
    if (!collier) return
    const g = souderMatieres(formeCollier(collier, this.forme.dessin))
    for (const t = peser(g, this.id); !t.next().done; );
    this.collier = this.vetir(g)
    this.collier.userData.sansOmbre = true
  }

  liberer() {
    this.squelette.dispose()
    this.collier?.geometry.dispose()
  }

  poser(q: Pose, paupiere: number, elan: number, phase: number, b: Plan, temps: number) {
    const os = (n: NomOs) => this.os[rang[n]]
    const depart = (n: NomOs) => os(n).userData.pose as Vector3
    const c = os('corps')
    const fuite = b.pattes ? elan : 0
    let [saut, tangue, roule] = [0, 0, 0]
    if (b.allure === 'bondit') {
      saut = max(0, sin(phase)) * 0.16 * elan
      tangue = -cos(phase) * 0.22 * elan
    } else if (b.allure === 'dandine') roule = sin(phase) * 0.07 * elan
    else if (b.allure !== 'vole') saut = abs(sin(phase)) * 0.022 * elan
    c.position.copy(depart('corps')).y += q.y + saut
    c.rotation.set(q.rx + tangue, b.allure === 'dandine' ? sin(phase) * 0.1 * elan : 0, q.rz + roule)
    c.scale.set(1 / Math.sqrt(q.sy), q.sy, 1 / Math.sqrt(q.sy))
    const t = os('tete')
    t.position.copy(depart('tete'))
    t.position.y -= q.rentre * 0.03
    t.position.z -= q.rentre * 0.13
    t.scale.setScalar(1 - q.rentre * 0.42)
    t.rotation.set(q.tx - tangue * 0.6, q.ty, q.tz)
    os('yeux').scale.y = paupiere
    if (b.pattes) {
      const pattes: [NomOs, number, boolean][] = [['avd', 0, true], ['avg', Math.PI, true], ['ard', Math.PI, false], ['arg', 0, false]]
      for (const [n, d, avant] of pattes) {
        const pas = b.allure === 'bondit' ? sin(phase + (avant ? 0.6 : Math.PI)) * 0.7 : sin(phase + d) * (b.allure === 'dandine' ? 0.42 : 0.6)
        os(n).rotation.x = (avant ? q.av + (n === 'avd' ? q.pat : 0) : q.ar) + pas * fuite
        os(n).scale.y = avant ? q.lav : q.lar
      }
    }
    if (b.queue) {
      const remue = b.allure === 'dandine' ? sin(phase + 1) * 0.3 * elan : b.allure === 'trotte' ? sin(phase * 0.5) * 0.25 * elan : 0
      os('queue').rotation.set(q.qx, q.qy * 0.55 + remue, 0)
      os('bout').rotation.set(q.qx * 0.4, q.qy * 0.7 + remue * 1.3 + sin(temps * 1.9) * 0.08, 0)
    }
    if (b.oreilles) os('oreilles').rotation.set(-tangue * 1.2 + max(0, sin(temps * 0.9) - 0.9) * 2.5, 0, sin(temps * 0.7) * 0.06)
    if (b.ailes) {
      const bat = sin(temps * 17) * q.bat
      for (const [n, s] of [['aileG', 1], ['aileD', -1]] as const) os(n).rotation.set(0, 0, s * (q.ailes * 1.45 + bat * 0.75))
      os('pieds').position.copy(depart('pieds')).y += min(1, q.bat * 2) * 0.045
    }
    this.anneaux.forEach((a, i) => (a.rotation.y = cos(phase - i * 1.05) * 0.5 * (0.25 + 0.75 * elan)))
  }
}

export class Bete implements Personnage {
  readonly groupe = new Group()
  readonly assise = 0
  readonly hauteur: number
  readonly id: string
  regard = 0
  /** À quelle hauteur il vole (le perroquet) : 0 = posé. */
  vol = 0
  private plan: Plan
  private corps: Corps
  private etire: Corps | null = null
  private etirement = 0
  private matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
  private geste: Geste | null = null
  private nom = ''
  private debut = -1
  private pose: Pose = { ...REPOS }
  private avant: Pose = { ...REPOS }
  private passage = 1
  private dort = false
  private phase = 0
  private ou = new Vector3()
  private collier: string | null = null
  private decalage = Math.random() * 5

  constructor(id: string, teinte = 0, collier: string | null = null, grain = GRAIN) {
    this.id = id
    this.plan = PLANS[id]
    this.hauteur = this.plan.haut
    this.corps = new Corps(id, teinte, this.matiere, grain)
    this.groupe.add(this.corps.racine)
    if (this.plan.allure === 'rampe') {
      this.etire = new Corps('rampe', teinte, this.matiere, grain)
      this.etire.racine.visible = false
      this.groupe.add(this.etire.racine)
    }
    this.porter(collier)
  }

  get allure() {
    return this.plan.allure
  }

  porter(collier: string | null) {
    if (collier === this.collier) return
    this.collier = collier
    this.corps.porter(collier)
    this.etire?.porter(collier)
  }

  /** Il part pour de bon : sa forme reste gardée, pour la prochaine fois. */
  liberer() {
    this.groupe.removeFromParent()
    this.corps.liberer()
    this.etire?.liberer()
    this.matiere.dispose()
  }

  faire(nom = '') {
    if (nom === this.nom) return
    this.nom = nom
    this.geste = GESTES[nom] ?? null
    this.avant = { ...this.pose }
    this.passage = 0
    this.debut = -1
  }

  coucher(oui: boolean) {
    this.dort = oui
  }

  animer(dt: number, temps: number, _pas: number, elan: number) {
    if (this.debut < 0) this.debut = temps
    // Les pas suivent le chemin vraiment parcouru.
    const g = this.groupe.position
    const d = Math.hypot(g.x - this.ou.x, g.z - this.ou.z)
    this.ou.copy(g)
    const b = this.plan
    if (d < 1) this.phase += d * (b.allure === 'dandine' ? 13 : b.allure === 'trottine' ? 17 : b.allure === 'bondit' ? 7 : b.allure === 'rampe' ? 9 : 11)
    const calme = 1 - elan
    const p: Pose = { ...REPOS, sy: 1 + sin(temps * 2 + this.decalage) * 0.008, ty: sin(temps * 0.8 + this.decalage) * 0.3 * calme, tz: sin(temps * 0.55 + this.decalage) * 0.07 * calme, qy: sin(temps * 2.2) * 0.35 }
    if (this.geste) this.geste(temps - this.debut, p, b)
    if (b.ailes) {
      const but = elan > 0.15 ? 1 : 0
      this.vol += (but - this.vol) * Math.min(1, dt * (but ? 3 : 2.2))
      if (this.vol > 0.03) {
        const v = Math.min(1, this.vol * 1.6)
        p.ailes += (0.9 - p.ailes) * v
        p.bat += (0.85 - p.bat) * v
        p.rx += 0.35 * this.vol * elan
        p.tx -= 0.3 * this.vol * elan
        p.y += this.vol * (0.85 + sin(temps * 2.6) * 0.06)
      }
    }
    this.passage = Math.min(1, this.passage + dt / 0.3)
    const k = this.passage * this.passage * (3 - 2 * this.passage)
    for (const c of CLES) this.pose[c] = this.avant[c] + (p[c] - this.avant[c]) * k
    const paupiere = this.dort ? 0.1 : Math.max(0.1, Math.min(1, abs(((temps + this.decalage) % 4.3) - 0.12) * 11))
    this.pose.ty += this.regard
    this.corps.poser(this.pose, paupiere, elan, this.phase, b, temps)
    this.pose.ty -= this.regard
    if (!this.etire) return
    // Le serpent se déroule pour avancer, puis se love de nouveau.
    this.etirement = max(0, min(1, this.etirement + (elan > 0.12 ? dt : -dt) / 0.35))
    const e = this.etirement > 0.5
    this.corps.racine.visible = !e
    this.etire.racine.visible = e
    const n = 0.72 + 0.28 * abs(this.etirement * 2 - 1)
    this.corps.racine.scale.set(n, 1, n)
    this.etire.racine.scale.set(1, 1, n)
    this.etire.poser({ ...this.pose, y: 0 }, paupiere, elan, this.phase, b, temps)
  }
}
