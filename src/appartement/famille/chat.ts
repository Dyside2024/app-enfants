import { Group, Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import { souderMatieres } from '../../rendu/matieres'
import { anneau, boule, capsule, cone, deux, etoile, perle, serie } from '../personnages/formes'
import { en } from '../personnages/soin'
import type { Personnage } from './pantin'

/* Alma, la petite chatte rousse : son dessin et ses poses. Elle regarde vers les z positifs, les pattes en y = 0. */

const ROUX = '#e8904a'
const RAYURE = '#c96a2c'
const CREME = '#fff1dd'
const ROSE = '#f08c94'

interface PoseChat {
  /** Hauteur du corps, bascule avant/arrière (négatif = l'avant se lève), roulis. */
  y: number; rx: number; rz: number
  /** Pattes avant et arrière, et leur longueur. */
  av: number; ar: number; lav: number; lar: number
  /** Patte avant droite seule. */
  pat: number
  tx: number; ty: number; tz: number
  /** Queue : levée, sur le côté, et recourbée. */
  qx: number; qy: number; qc: number
}
const DEBOUT: PoseChat = { y: 0.27, rx: 0, rz: 0, av: 0, ar: 0, lav: 1, lar: 1, pat: 0, tx: -0.1, ty: 0, tz: 0, qx: 0.9, qy: 0, qc: -0.35 }
const ASSISE: Partial<PoseChat> = { y: 0.255, rx: -0.72, av: 0.72, ar: -0.75, lar: 0.45, lav: 1.12, tx: 0.45, qx: -0.65, qy: 1.1, qc: 0.35 }
const { sin, cos, abs, max } = Math

type Geste = (t: number, p: PoseChat) => void
const mettre = (p: PoseChat, q: Partial<PoseChat>) => Object.assign(p, q)

const GESTES: Record<string, Geste> = {
  dormir: (t, p) => mettre(p, { y: 0.13 + sin(t * 1.5) * 0.008, lav: 0.25, lar: 0.25, av: -0.5, ar: 0.5, rz: 0.12, tx: 0.42, ty: 0.75, tz: 0.25, qx: -0.12, qy: 1.5, qc: 0.75 }),
  assise: (t, p) => mettre(p, { ...ASSISE, ty: sin(t * 0.6) * 0.5, tz: sin(t * 0.9) * 0.08, qy: 1.1 + sin(t * 1.4) * 0.2 }),
  cachee: (t, p) => mettre(p, { ...ASSISE, y: 0.2 + max(0, sin(t * 0.7)) * 0.08, ty: sin(t * 0.9) * 0.7 }),
  laver: (t, p) => mettre(p, { ...ASSISE, pat: -1.75 + sin(t * 5) * 0.12, tx: 0.62 + sin(t * 5) * 0.12, ty: -0.25, tz: -0.15 }),
  griffer: (t, p) => mettre(p, { y: 0.36, rx: -1.05, av: -0.35 + sin(t * 8) * 0.28, pat: sin(t * 8) * -0.55, ar: 1, lar: 1.1, tx: 0.55, qx: 0.3 + sin(t * 3) * 0.2 }),
  jouer: (t, p) => {
    if (t % 6 < 3) mettre(p, { y: 0.17, rz: 2.7 + sin(t * 3) * 0.25, av: -0.3 + sin(t * 9) * 0.5, pat: sin(t * 9 + 1) * -0.7, ar: 0.4 - sin(t * 7) * 0.4, tx: 0.35, qy: sin(t * 5) * 0.8 })
    else mettre(p, { y: 0.2 + abs(sin(t * 5)) * 0.18, rx: 0.12 - abs(sin(t * 5)) * 0.45, av: -0.6, pat: sin(t * 10) * -0.8, qy: sin(t * 9) * 0.5 })
  },
  guetter: (t, p) => mettre(p, { y: 0.2, rx: 0.2, av: -0.6, lav: 0.75, ar: 0.25, rz: sin(t * 9) * 0.06, tx: -0.35, qx: 0.3, qy: sin(t * 6) * 0.6 }),
  manger: (t, p) => mettre(p, { y: 0.235, rx: 0.3, av: -0.3, ar: -0.3, tx: 0.55 + sin(t * 7) * 0.1, qx: 0.6, qy: sin(t * 2) * 0.35 }),
  ronronner: (t, p) => mettre(p, { ...ASSISE, y: 0.255 + sin(t * 22) * 0.003, tx: 0.15 + sin(t * 2.4) * 0.12, tz: sin(t * 2.4) * 0.32, ty: 0, qx: 0.2, qy: sin(t * 1.8) * 0.7 }),
  attraper: (t, p) => {
    const k = max(0, sin(t * 3.4))
    mettre(p, { y: 0.27 + k * 0.42, rx: -0.95 * k, av: -0.9 * k, pat: sin(t * 13) * -0.6, ar: 0.6 * k, tx: -0.2, ty: sin(t * 2.1) * 0.3, qy: sin(t * 6) * 0.6 })
  },
  content: (t, p) => mettre(p, { y: 0.27 + abs(sin(t * 7)) * 0.14, tz: sin(t * 7) * 0.2, qx: 1.3, qy: sin(t * 8) * 0.4 }),
  /** Le dos rond, la queue toute droite : elle se fait plus grande. */
  grosdos: (t, p) => mettre(p, { y: 0.33 + sin(t * 26) * 0.004, rx: 0.04, av: 0.22, ar: -0.22, lav: 1.18, lar: 1.18, tx: 0.2, tz: sin(t * 3) * 0.08, qx: 1.75, qy: sin(t * 20) * 0.1, qc: 0.05 }),
  sentir: (t, p) => mettre(p, { y: 0.25, rx: 0.16, av: -0.15, tx: 0.3 + sin(t * 8) * 0.07, ty: sin(t * 1.3) * 0.2, qx: 0.5, qy: sin(t * 3) * 0.4 }),
  clavier: (t, p) => mettre(p, { y: 0.27, av: sin(t * 6) * 0.25, pat: sin(t * 6) * -0.5, tx: 0.35, ty: sin(t * 0.8) * 0.6, qx: 1.2, qy: sin(t * 2.2) * 0.5 }),
}

const souder = (p: BufferGeometry[]) => souderMatieres(p, 'pelage')
let formes: Record<'corps' | 'tete' | 'yeux' | 'patte' | 'queue' | 'bout', BufferGeometry> | null = null

function dessiner() {
  return {
    corps: souder([
      boule(ROUX, 0, 0, 0, [0.14, 0.135, 0.25]), boule(CREME, 0, -0.03, 0.12, [0.1, 0.1, 0.14]),
      ...serie(4, (i) => boule(RAYURE, 0, 0.055, 0.1 - i * 0.09, [0.115, 0.088, 0.018])),
    ]),
    tete: souder([
      boule(ROUX, 0, 0, 0, [0.175, 0.155, 0.15]), boule(CREME, 0, -0.055, 0.1, [0.085, 0.06, 0.07]), perle(ROSE, 0, -0.02, 0.165, [0.02, 0.014, 0.012]),
      ...deux((s) => [
        cone(ROUX, 0.068, 0.13, { x: s * 0.1, y: 0.155, rz: -s * 0.22, t: [1, 1, 0.6] }), cone(ROSE, 0.04, 0.085, { x: s * 0.1, y: 0.15, z: 0.022, rz: -s * 0.22, t: [1, 1, 0.5] }),
        capsule('#8a5a36', 0.006, 0.03, { x: s * 0.017, y: -0.055, z: 0.17, rz: -s * 0.95 }), ...[0, 1].map((i) => capsule('#fff8ec', 0.0035, 0.13, { x: s * 0.15, y: -0.04 - i * 0.03, z: 0.11, rz: Math.PI / 2 + s * (i * 0.25 - 0.1), ry: -s * 0.4 })),
        boule(RAYURE, s * 0.045, 0.115, 0.09, [0.013, 0.045, 0.02], { rx: -0.6, rz: -s * 0.15 }), boule(RAYURE, s * 0.16, 0.01, 0.03, [0.02, 0.016, 0.05]),
      ]),
      boule(RAYURE, 0, 0.12, 0.092, [0.013, 0.05, 0.02], { rx: -0.6 }),
      // Ses joues, et son collier bleu avec sa médaille
      ...deux((s) => [boule('#f2a07a', s * 0.118, -0.045, 0.095, [0.03, 0.02, 0.02])]), ...en('cuir', [anneau('#3f7fd6', 0.108, 0.016, { y: -0.125, z: -0.03, rx: Math.PI / 2 + 0.35 }, Math.PI * 2, 24)]), ...en('or', [boule('#f2c14e', 0, -0.165, 0.085, 0.026)]),
    ]),
    yeux: souder(en('oeil', deux((s) => [
      boule('#1f3a1a', s * 0.075, 0, 0.125, [0.041, 0.047, 0.02], { ry: s * 0.4 }), boule('#8fd45a', s * 0.075, 0, 0.129, [0.036, 0.042, 0.02], { ry: s * 0.4 }), boule('#15131a', s * 0.076, 0, 0.142, [0.016, 0.034, 0.014], { ry: s * 0.4 }),
      perle('#ffffff', s * 0.076 + 0.012, 0.016, 0.154, 0.0095), perle('#ffffff', s * 0.076 - 0.01, -0.014, 0.153, 0.005),
    ]))),
    patte: souder([capsule(ROUX, 0.043, 0.13, { y: -0.1 }), boule(CREME, 0, -0.2, 0.018, [0.05, 0.037, 0.062])]),
    queue: souder([capsule(ROUX, 0.034, 0.15, { z: -0.09, rx: Math.PI / 2 }), anneauQueue(-0.1)]),
    bout: souder([capsule(ROUX, 0.033, 0.15, { z: -0.08, rx: Math.PI / 2 }), anneauQueue(-0.06), boule(CREME, 0, 0, -0.18, [0.034, 0.034, 0.05])]),
  }
}
const anneauQueue = (z: number) => boule(RAYURE, 0, 0, z, [0.037, 0.037, 0.02])

/** Les colliers gagnés avec les quêtes : plus larges que le bleu, qu'ils cachent. */
const COL = { y: -0.125, z: -0.03, rx: Math.PI / 2 + 0.35 }
const COLLIERS: Record<string, () => BufferGeometry[]> = {
  grelot: () => [anneau('#d8304a', 0.112, 0.027, COL), ...en('or', [boule('#ffc531', 0, -0.175, 0.1, 0.045), boule('#8a5a1c', 0, -0.198, 0.128, [0.022, 0.008, 0.012])])],
  etoile: () => [
    ...serie(16, (i) => {
      const [a, b] = [(i / 16) * Math.PI * 2, 0.118]
      const [y, z] = [Math.sin(a) * b * Math.cos(COL.rx), Math.sin(a) * b * Math.sin(COL.rx)]
      return boule(['#e85d9e', '#ffd84d', '#5aa9e6', '#a78be8'][i % 4], Math.cos(a) * b, COL.y + y, COL.z + z, 0.029)
    }),
    ...en('or', [etoile('#ffc531', 0.07, { y: -0.185, z: 0.1 })]),
  ],
}
const colliers: Record<string, BufferGeometry> = {}

export class Chat implements Personnage {
  readonly groupe = new Group()
  readonly hauteur = 0.62
  readonly assise = 0
  regard = 0
  private corps = new Group()
  private tete = new Group()
  private pattes: Mesh[]
  private queue: Group[] = []
  private yeux: Mesh
  private geste: Geste | null = null
  private nom = ''
  private debut = -1
  private pose: PoseChat = { ...DEBOUT }
  private avant: PoseChat = { ...DEBOUT }
  private passage = 1
  private dort = false
  private matiere: MeshStandardMaterial
  private bijou: Mesh | null = null

  constructor() {
    formes ??= dessiner()
    const f = formes
    const matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
    this.matiere = matiere
    const montrer = (g: BufferGeometry, parent: Group, x = 0, y = 0, z = 0) => {
      const o = new Mesh(g, matiere)
      o.receiveShadow = true
      o.position.set(x, y, z)
      parent.add(o)
      return o
    }
    this.groupe.add(this.corps)
    this.groupe.scale.setScalar(1.12)
    montrer(f.corps, this.corps)
    this.tete.position.set(0, 0.13, 0.25)
    this.corps.add(this.tete)
    montrer(f.tete, this.tete)
    this.yeux = montrer(f.yeux, this.tete, 0, 0.02)
    // Avant droite, avant gauche, arrière droite, arrière gauche.
    this.pattes = [[-0.075, 0.15], [0.075, 0.15], [-0.08, -0.15], [0.08, -0.15]].map(([x, z]) => montrer(f.patte, this.corps, x, -0.05, z))
    let parent = this.corps
    for (let i = 0; i < 3; i++) {
      const g = new Group()
      g.position.set(0, i ? 0 : 0.05, i ? -0.17 : -0.22)
      montrer(i < 2 ? f.queue : f.bout, g)
      parent.add(g)
      this.queue.push(g)
      parent = g
    }
  }

  /** Un collier gagné, par-dessus le bleu. */
  porter(id: string) {
    if (!COLLIERS[id]) return
    this.bijou?.removeFromParent()
    this.bijou = new Mesh((colliers[id] ??= souderMatieres(COLLIERS[id](), 'cuir')), this.matiere)
    this.bijou.receiveShadow = true
    this.tete.add(this.bijou)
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

  animer(dt: number, temps: number, pas: number, elan: number) {
    if (this.debut < 0) this.debut = temps
    const p: PoseChat = { ...DEBOUT, ty: sin(temps * 0.8) * 0.3 * (1 - elan), qy: sin(temps * 2) * 0.35 }
    if (this.geste) this.geste(temps - this.debut, p)
    this.passage = Math.min(1, this.passage + dt / 0.3)
    const k = this.passage * this.passage * (3 - 2 * this.passage)
    for (const c of Object.keys(p) as (keyof PoseChat)[]) this.pose[c] = this.avant[c] + (p[c] - this.avant[c]) * k
    const q = this.pose
    this.corps.position.y = q.y + abs(sin(pas * 1.6)) * 0.025 * elan
    this.corps.rotation.set(q.rx, 0, q.rz)
    this.tete.rotation.set(q.tx, q.ty + this.regard, q.tz)
    this.pattes.forEach((o, i) => {
      const avant = i < 2
      const marche = sin(pas * 1.6 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.65 * elan
      o.rotation.x = (avant ? q.av + (i === 0 ? q.pat : 0) : q.ar) + marche
      o.scale.y = avant ? q.lav : q.lar
    })
    this.queue[0].rotation.set(q.qx, q.qy, 0)
    this.queue[1].rotation.set(q.qc, q.qy * 0.5, 0)
    this.queue[2].rotation.set(q.qc, q.qy * 0.5 + cos(temps * 2.4) * 0.15, 0)
    this.yeux.scale.y = this.dort ? 0.08 : Math.max(0.1, Math.min(1, abs((temps % 4.7) - 0.12) * 11))
  }
}
