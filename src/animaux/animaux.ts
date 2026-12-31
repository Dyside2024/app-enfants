import { BufferAttribute, CatmullRomCurve3, Color, ConeGeometry, Group, Mesh, MeshPhysicalMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3, BufferGeometry } from 'three'
import { habiller } from '../rendu/matieres'
import { boudin as B, oeuf as O, ouvrirChantier, paire, Forme, type Bout, type Peinture } from './forme'
/* Les dix compagnons. Ils regardent vers les z positifs, les pattes en y = 0. */
export type Teinte = { p: string; q: string; r: string; oeil?: string; motif?: string }
const Z = new Vector3(0, 0, 1), Y = new Vector3(0, 1, 0)
const BOULE = new SphereGeometry(1, 14, 10)
const mats = new Map<string, MeshPhysicalMaterial>()
const mat = (c: string, r = 0.5, metal = 0, vernis = 0) => { const k = c + r + metal + vernis; if (!mats.has(k)) mats.set(k, new MeshPhysicalMaterial({ color: c, roughness: r, metalness: metal, clearcoat: vernis })); return mats.get(k)! }
const PELAGE = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new Color('#fff2e0') })
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** Une queue bien courbe, du corps vers le bout. */
const queue = (pts: [number, number, number][], a: number, b: number, k = 0.03): Bout[] => {
  const c = new CatmullRomCurve3(pts.map((p) => v(...p))), n = 9, q = c.getSpacedPoints(n).map((p) => p.toArray() as [number, number, number]), e = (i: number) => a + (b - a) * (i / n)
  return q.slice(1).map((p, i) => B(q[i], p, e(i), e(i + 1), i ? 0.012 : k))
}
/** Le grain du maillage : 1 = très fin (planches) ; plus grand = plus léger. */
let finesse = 1
export interface Cou { y: number; z: number; penche: number; l: number; boule: boolean }
export class Dessin {
  g = new Group()
  cou!: Cou
  /** Le milieu d'un œil : les paupières se ferment autour. */
  oeil!: Vector3
  readonly f: Forme
  constructor(f: Forme) {
    this.f = f
  }
  corps(c: string, p: Peinture[], poil?: number) { this.g.add(new Mesh(this.f.maillage(c, p, 0.0085 * finesse, poil), PELAGE)); return this }
  objet(geo: BufferGeometry, m: any, p = v(0, 0, 0)) { const o = new Mesh(geo, m); o.position.copy(p); this.g.add(o); return o }
  /** Une pastille posée sur la peau, vue de face en (x, y). `e` : son épaisseur. */
  pose(x: number, y: number, a: number, b: number, e: number, m: any, sortie = 0, dx = 0, dy = 0) {
    const p = this.f.face(x, y), n = this.f.n(p, 0.012), o = this.objet(BOULE, m, p)
    o.quaternion.setFromUnitVectors(Z, n); o.translateX(dx); o.translateY(dy); o.translateZ(sortie); o.scale.set(a, b, e); return o
  }
  yeux(x: number, y: number, r: number, iris = '#4a2a16', o: { fente?: boolean; bord?: string; haut?: number } = {}) {
    const h = o.haut ?? 1.12
    const avant = this.g.children.length
    for (const s of [1, -1]) {
      this.pose(s * x, y, r * 1.1, r * h * 1.08, r * 0.42, mat(o.bord ?? '#17100d', 0.35), 0)
      this.pose(s * x, y, r, r * h, r * 0.45, mat(iris, 0.12, 0, 1), r * 0.05)
      this.pose(s * x, y, r * (o.fente ? 0.42 : 0.66), r * (o.fente ? 0.86 : 0.74), r * 0.3, mat('#0c0809', 0.08, 0, 1), r * 0.26)
      this.pose(s * x, y, r * 0.27, r * 0.29, r * 0.12, mat('#ffffff', 0.2), r * 0.5, r * 0.28, r * 0.36)
      this.pose(s * x, y, r * 0.13, r * 0.14, r * 0.08, mat('#ffffff', 0.2), r * 0.52, -r * 0.3, -r * 0.34)
    }
    for (const q of this.g.children.slice(avant)) q.name = 'oeil'
    this.oeil = this.g.children[avant].position
    return this
  }
  joues(x: number, y: number, r: number, c = '#f39a8c') { for (const s of [1, -1]) this.pose(s * x, y, r, r * 0.68, 0.004, mat(c, 0.8), 0); return this }
  trait(pts: [number, number][], e = 0.0042, c = '#4a2c22') { this.objet(new TubeGeometry(new CatmullRomCurve3(pts.map(([x, y]) => { const p = this.f.face(x, y); return p.addScaledVector(this.f.n(p), e * 0.3) })), pts.length < 3 ? 1 : 8, e, 5), mat(c, 0.6)); return this }
  /** Le petit sourire en « w » sous le nez. */
  sourire(y: number, l = 0.03, h = 0.018, c?: string) { this.trait([[0, y + h * 0.9], [0, y]], 0.004, c); for (const s of [1, -1]) this.trait([[0, y], [s * l * 0.5, y - h * 0.75], [s * l, y - h * 0.15]], 0.004, c); return this }
  moustaches(x: number, y: number, c = '#fffaf0') { for (const s of [1, -1]) for (const i of [-1, 0, 1]) { const p = this.f.face(s * x, y + i * 0.014); const q = p.clone().add(v(s * 0.1, i * 0.03 - 0.004, 0.01)); this.objet(new TubeGeometry(new CatmullRomCurve3([p, p.clone().lerp(q, 0.5).add(v(0, 0.01, 0.012)), q]), 3, 0.0024, 3), mat(c, 0.5)).name = 'fin' } return this }
  /** Où passe le collier (colliers.ts le dessine). */
  collier(y: number, z: number, penche: number, l = 0.017, boule = false) { this.cou = { y, z, penche, l, boule }; return this }
}
const nez = (b: Dessin, y: number, r: number, c: string, h = 0.72) => { b.pose(0, y, r, r * h, r * 0.62, mat(c, 0.22, 0, 1), r * 0.15); b.pose(0, y, r * 0.28, r * 0.13, r * 0.1, mat('#ffffff', 0.4), r * 0.72, -r * 0.25, r * h * 0.4); return b }
const pattes = (x: number, z: number, zr: number, h: number, r: number, k = 0.035): Bout[] => paire((s) => [
  B([s * x, h, z], [s * x, 0.05, z], r * 1.05, r * 0.92, k), O(s * x, 0.036, z + 0.022, r * 1.08, 0.036, r * 1.35, 0.02),
  O(s * x * 1.05, h * 0.86, zr, r * 1.25, r * 1.8, r * 1.65, k), B([s * x * 1.05, h * 0.6, zr], [s * x * 1.05, 0.05, zr - 0.01], r, r * 0.9, k), O(s * x * 1.05, 0.036, zr + 0.015, r * 1.08, 0.036, r * 1.35, 0.02)])
const doigts = (b: Dessin, x: number, y = 0.03, c = '#6b4a3a') => { for (const s of [1, -1]) for (const i of [-1, 1]) b.trait([[s * x + i * 0.016, y + 0.012], [s * x + i * 0.017, y - 0.012]], 0.0028, c); return b }

/** Le serpent : lové sur deux tours quand il se repose, étiré derrière lui quand il rampe. Le cou et la tête ne changent pas. */
function serpent(t: Teinte, rampe: boolean): Dessin {
  const pts: Vector3[] = rampe ? [v(0, 0.022, -1.02), v(0, 0.035, -0.85), v(0, 0.047, -0.6), v(0, 0.048, -0.35), v(0, 0.06, -0.16)] : [v(-0.27, 0.022, 0.13), v(-0.225, 0.03, 0.06)]
  if (!rampe) for (let i = 0; i <= 26; i++) { const k = i / 26, a = -Math.PI / 2 - 0.15 - k * Math.PI * 3.75, R = 0.175 - 0.075 * k; pts.push(v(Math.sin(a) * R, 0.047 + 0.105 * Math.max(0, (k - 0.3) / 0.7), Math.cos(a) * R - 0.03)) }
  pts.push(...(rampe ? [v(0, 0.15, -0.09)] : [v(0.045, 0.2, -0.06)]), v(0.0, 0.27, -0.035), v(0, 0.35, 0.02), v(0, 0.43, 0.055))
  const N = rampe ? 70 : 110, q = new CatmullRomCurve3(pts).getSpacedPoints(N), e = (i: number) => 0.012 + 0.038 * Math.min(1, i / (N * 0.25)) + 0.004 * Math.min(1, i / (N * 0.9))
  const arr = (p: Vector3) => p.toArray() as [number, number, number]
  const f = new Forme([...q.slice(1).map((p, i) => B(arr(q[i]), arr(p), e(i), e(i + 1), 0.006)), O(0, 0.5, 0.1, 0.122, 0.1, 0.115, 0.03), O(0, 0.472, 0.175, 0.092, 0.058, 0.075, 0.04)])
  const taches = q.map((p, i) => ({ p, i })).filter(({ i }) => i > N * 0.08 && i < N * 0.94 && i % (rampe ? 5 : 6) === 0).map(({ p, i }) => ({ ou: O(p.x * (i < N * 0.75 ? 1.08 : 1), p.y + (i < N * 0.75 ? e(i) * 0.85 : 0.005), p.z - (i < N * 0.75 ? 0 : e(i)), 0.034, 0.03, 0.034), c: t.r, flou: 0.012 }))
  const b = new Dessin(f).corps(t.p, [...taches, { ou: O(0, 0.36, 0.08, 0.04, 0.12, 0.05), c: t.q, flou: 0.02 }, { ou: O(0, 0.435, 0.2, 0.1, 0.038, 0.12), c: t.q, flou: 0.025 }, { ou: O(0, 0.6, 0.08, 0.03, 0.05, 0.06), c: t.r, flou: 0.015 }, ...paire((s) => [O(s * 0.072, 0.585, 0.05, 0.018, 0.04, 0.05)]).map((ou) => ({ ou, c: t.r, flou: 0.015 }))], 0.015)
  b.yeux(0.066, 0.52, 0.033, '#3a2616'); for (const s of [1, -1]) b.pose(s * 0.014, 0.488, 0.0035, 0.0045, 0.003, mat('#4a3328', 0.6), 0)
  b.trait([[-0.056, 0.468], [-0.03, 0.453], [0, 0.449], [0.03, 0.453], [0.056, 0.468]], 0.004, '#4a3328').joues(0.09, 0.48, 0.017, '#f59a86')
  const l = f.face(0, 0.449), M = mat('#e8384f', 0.4), T = (p: Vector3[], a: number) => b.objet(new TubeGeometry(new CatmullRomCurve3(p), 4, a, 5), M)
  const m = l.clone().add(v(0, -0.012, 0.045)); T([l.clone().add(v(0, 0, -0.01)), l.clone().add(v(0, -0.002, 0.02)), m], 0.005)
  for (const s of [1, -1]) T([m, m.clone().add(v(s * 0.007, -0.004, 0.012)), m.clone().add(v(s * 0.018, -0.003, 0.024))], 0.0036)
  return b.collier(0.385, 0.036, 0.35, 0.012)
    }

export const ANIMAUX: Record<string, { nom: string; teintes: [string, Teinte][]; faire: (t: Teinte) => Dessin }> = {
  chien: { nom: 'Chien', teintes: [['Doré', { p: '#e3a457', q: '#fff0d8', r: '#b8732f' }], ['Chocolat', { p: '#7a4a2e', q: '#e8c096', r: '#55301d' }], ['Noir et blanc', { p: '#fbf7f0', q: '#ffffff', r: '#33303a', motif: 'tache' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.265, -0.07, 0.122, 0.12, 0.19), O(0, 0.28, 0.07, 0.112, 0.125, 0.11), B([0, 0.33, 0.09], [0, 0.44, 0.13], 0.088, 0.085), O(0, 0.545, 0.16, 0.168, 0.152, 0.15), O(0, 0.492, 0.29, 0.078, 0.06, 0.075, 0.035), O(0, 0.47, 0.27, 0.06, 0.045, 0.06, 0.03),
        ...pattes(0.072, 0.1, -0.17, 0.22, 0.045), ...paire((s) => [O(s * 0.178, 0.53, 0.12, 0.034, 0.115, 0.066, 0.02, [0.12, 0, s * 0.24])]), ...queue([[0, 0.3, -0.22], [0, 0.37, -0.315], [0, 0.46, -0.345], [0, 0.54, -0.3]], 0.038, 0.02, 0.05)])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.27, 0.17, 0.085, 0.13, 0.09), c: t.q, flou: 0.03 }, { ou: O(0, 0.475, 0.32, 0.1, 0.066, 0.12), c: t.q, flou: 0.03 }, { ou: O(0, 0.6, 0.31, 0.022, 0.12, 0.09), c: t.q, flou: 0.025 }, { ou: O(0, 0.55, -0.29, 0.05, 0.06, 0.05), c: t.q, flou: 0.02 },
        ...paire((s) => [O(s * 0.2, 0.52, 0.12, 0.052, 0.14, 0.09, 0, [0.12, 0, s * 0.24])]).map((ou) => ({ ou, c: t.r, flou: 0.02 })), ...paire((s) => [O(s * 0.075, 0, 0.12, 0.09, 0.06, 0.09), O(s * 0.075, 0, -0.16, 0.09, 0.06, 0.09)]).map((ou) => ({ ou, c: t.q, flou: 0.02 })),
        ...(t.motif ? [{ ou: O(0.09, 0.6, 0.26, 0.075, 0.095, 0.12), c: t.r, flou: 0.02 }, { ou: O(0.05, 0.36, -0.14, 0.15, 0.1, 0.11), c: t.r, flou: 0.02 }] : [])])
      b.yeux(0.072, 0.572, 0.033, '#5a3218'); nez(b, 0.523, 0.027, '#2a1d1c').sourire(0.482, 0.034, 0.02)
      const l = b.pose(0, 0.452, 0.017, 0.026, 0.008, mat('#f0808a', 0.4), 0.002); l.rotation.x += 0.2
      return doigts(b, 0.072).collier(0.405, 0.115, 0.3)
    } },
  chat: { nom: 'Chat', teintes: [['Gris tigré', { p: '#9aa0ac', q: '#f6f3ee', r: '#646a78', oeil: '#8fd45a', motif: 'tigre' }], ['Siamois', { p: '#f0dfc6', q: '#f6e9d6', r: '#5c4236', oeil: '#5ab4f0', motif: 'siamois' }], ['Noir', { p: '#35323d', q: '#4a4654', r: '#2a2731', oeil: '#ffc93a' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.255, -0.06, 0.105, 0.108, 0.19), O(0, 0.27, 0.07, 0.095, 0.11, 0.1), B([0, 0.31, 0.09], [0, 0.4, 0.13], 0.075, 0.075), O(0, 0.505, 0.15, 0.172, 0.143, 0.138), ...paire((s) => [O(s * 0.034, 0.462, 0.268, 0.042, 0.033, 0.035, 0.025), O(s * 0.09, 0.46, 0.2, 0.075, 0.06, 0.06, 0.03), B([s * 0.096, 0.605, 0.14], [s * 0.135, 0.71, 0.13], 0.052, 0.01, 0.025)]),
        ...pattes(0.062, 0.1, -0.16, 0.21, 0.037), ...queue([[0, 0.28, -0.22], [0, 0.36, -0.32], [0.01, 0.49, -0.35], [0.03, 0.6, -0.3], [0.04, 0.63, -0.23]], 0.031, 0.026, 0.05)])
      const raies: Peinture[] = t.motif === 'tigre' ? [...[0, 1, 2, 3].map((i) => ({ ou: O(0, 0.36, 0.04 - i * 0.075, 0.14, 0.09, 0.014), c: t.r, flou: 0.014 })), { ou: O(0, 0.64, 0.2, 0.012, 0.07, 0.09), c: t.r, flou: 0.012 }, ...paire((s) => [O(s * 0.048, 0.635, 0.2, 0.012, 0.055, 0.09, 0, [0, 0, -s * 0.25]), O(s * 0.18, 0.5, 0.14, 0.05, 0.011, 0.07), O(s * 0.17, 0.465, 0.14, 0.05, 0.01, 0.07)]).map((ou) => ({ ou, c: t.r, flou: 0.012 })), ...[0.44, 0.5, 0.56].map((y) => ({ ou: O(0.01, y, -0.35, 0.06, 0.012, 0.06), c: t.r, flou: 0.012 }))] : []
      const siam: Peinture[] = t.motif === 'siamois' ? [{ ou: O(0, 0.48, 0.29, 0.098, 0.082, 0.09), c: t.r, flou: 0.05 }, ...paire((s) => [O(s * 0.125, 0.69, 0.13, 0.07, 0.075, 0.09), O(s * 0.065, 0.02, 0.1, 0.09, 0.1, 0.1), O(s * 0.065, 0.02, -0.15, 0.09, 0.1, 0.1)]).map((ou) => ({ ou, c: t.r, flou: 0.05 })), { ou: O(0, 0.52, -0.34, 0.1, 0.17, 0.12), c: t.r, flou: 0.05 }] : [{ ou: O(0, 0.455, 0.28, 0.075, 0.045, 0.08), c: t.q, flou: 0.025 }, { ou: O(0, 0.27, 0.16, 0.07, 0.12, 0.08), c: t.q, flou: 0.03 }, ...paire((s) => [O(s * 0.062, 0, 0.12, 0.09, 0.055, 0.09), O(s * 0.065, 0, -0.15, 0.09, 0.055, 0.09)]).map((ou) => ({ ou, c: t.q, flou: 0.02 }))]
      const b = new Dessin(f).corps(t.p, [...raies, ...siam, ...paire((s) => [O(s * 0.112, 0.638, 0.19, 0.026, 0.05, 0.03, 0, [0, 0, -s * 0.33])]).map((ou) => ({ ou, c: '#f2a3a0', flou: 0.012 }))])
      b.yeux(0.075, 0.518, 0.037, t.oeil, { fente: true }); nez(b, 0.488, 0.016, '#e98088', 0.7).sourire(0.459, 0.03, 0.016, t.motif === 'siamois' || t.p === '#35323d' ? '#1d1518' : undefined).moustaches(0.066, 0.462)
      return doigts(b, 0.062).collier(0.372, 0.115, 0.3, 0.015, true)
    } },
  lapin: { nom: 'Lapin', teintes: [['Blanc et brun', { p: '#fbf6ee', q: '#ffffff', r: '#a5734c', motif: 'tache' }], ['Gris', { p: '#a3a3ad', q: '#f1efec', r: '#8b8b97' }], ['Caramel', { p: '#d39a5e', q: '#fff0d8', r: '#b97d44' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.19, -0.07, 0.14, 0.145, 0.165), O(0, 0.21, 0.05, 0.105, 0.13, 0.09), O(0, 0.41, 0.09, 0.148, 0.138, 0.137, 0.03), ...paire((s) => [O(s * 0.034, 0.372, 0.205, 0.045, 0.036, 0.035, 0.025), O(s * 0.075, 0.375, 0.15, 0.07, 0.06, 0.06, 0.03), O(s * 0.075, 0.64, 0.045, 0.043, 0.15, 0.024, 0.02, [-0.12, -s * 0.15, -s * 0.16]),
        O(s * 0.115, 0.13, -0.09, 0.06, 0.1, 0.105, 0.03), O(s * 0.115, 0.033, 0.0, 0.043, 0.033, 0.1, 0.02), B([s * 0.052, 0.18, 0.1], [s * 0.05, 0.05, 0.125], 0.036, 0.032, 0.025), O(s * 0.05, 0.032, 0.14, 0.036, 0.032, 0.046, 0.015)]), O(0, 0.17, -0.25, 0.062, 0.062, 0.055, 0.015)])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.18, 0.15, 0.085, 0.13, 0.08), c: t.q, flou: 0.03 }, { ou: O(0, 0.17, -0.27, 0.085, 0.085, 0.07), c: t.q, flou: 0.02 }, { ou: O(0, 0.365, 0.22, 0.078, 0.047, 0.06), c: t.q, flou: 0.025 },
        ...(t.motif ? [{ ou: O(0.085, 0.45, 0.17, 0.07, 0.085, 0.1), c: t.r, flou: 0.02 }, { ou: O(-0.085, 0.45, 0.17, 0.07, 0.085, 0.1), c: t.r, flou: 0.02 }, ...paire((s) => [O(s * 0.085, 0.67, 0.04, 0.09, 0.18, 0.08)]).map((ou) => ({ ou, c: t.r, flou: 0.02 })), { ou: O(0.05, 0.3, -0.12, 0.15, 0.08, 0.12), c: t.r, flou: 0.02 }] : []),
        ...paire((s) => [O(s * 0.077, 0.645, 0.075, 0.024, 0.11, 0.022, 0, [-0.12, -s * 0.15, -s * 0.16])]).map((ou) => ({ ou, c: '#f5b3b0', flou: 0.012 }))])
      b.yeux(0.074, 0.428, 0.034, '#4a2a1c'); nez(b, 0.396, 0.016, '#ef8f97', 0.7).sourire(0.366, 0.028, 0.016).moustaches(0.066, 0.37, '#efe6da'); b.joues(0.112, 0.385, 0.02, '#f6b0a6')
      for (const s of [1, -1]) b.pose(s * 0.0085, 0.343, 0.0085, 0.013, 0.006, mat('#ffffff', 0.35), 0.001)
      return b.collier(0.298, 0.055, 0.28, 0.015)
    } },
  cochon: { nom: 'Cochon d’Inde', teintes: [['Trois couleurs', { p: '#fbf4e8', q: '#e39a4e', r: '#3f322e' }], ['Roux', { p: '#d98544', q: '#fff1dc', r: '#d98544' }], ['Noir', { p: '#38343d', q: '#38343d', r: '#38343d' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.17, -0.08, 0.15, 0.14, 0.205), O(0, 0.2, 0.05, 0.12, 0.13, 0.12), O(0, 0.255, 0.16, 0.135, 0.125, 0.125, 0.04), O(0, 0.225, 0.25, 0.075, 0.062, 0.05, 0.035), ...paire((s) => [O(s * 0.128, 0.315, 0.12, 0.05, 0.036, 0.02, 0.012, [0.35, s * 0.35, -s * 0.55]), B([s * 0.07, 0.13, 0.08], [s * 0.075, 0.045, 0.1], 0.045, 0.034, 0.03), O(s * 0.075, 0.03, 0.12, 0.036, 0.03, 0.05, 0.02), B([s * 0.085, 0.12, -0.15], [s * 0.09, 0.045, -0.15], 0.05, 0.036, 0.03), O(s * 0.09, 0.03, -0.135, 0.038, 0.03, 0.058, 0.02)]),
        ...[-1, 0, 1].map((i) => B([i * 0.02, 0.36, 0.15], [i * 0.055, 0.43 - Math.abs(i) * 0.012, 0.13], 0.024, 0.008, 0.015))])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0.13, 0.31, 0.18, 0.11, 0.12, 0.13), c: t.q, flou: 0.02 }, { ou: O(-0.13, 0.31, 0.18, 0.11, 0.12, 0.13), c: t.r, flou: 0.02 }, { ou: O(0, 0.24, -0.2, 0.2, 0.2, 0.12), c: t.q, flou: 0.025 }, { ou: O(0.1, 0.24, -0.03, 0.11, 0.1, 0.08), c: t.r, flou: 0.025 }, ...(t.p === '#d98544' ? [{ ou: O(0, 0.29, 0.28, 0.035, 0.13, 0.09), c: t.q, flou: 0.02 }, { ou: O(0, 0.21, 0.3, 0.085, 0.05, 0.08), c: t.q, flou: 0.02 }] : [{ ou: O(0, 0.29, 0.28, 0.03, 0.15, 0.09), c: t.p, flou: 0.02 }, ...(t.p === '#38343d' ? [{ ou: O(0, 0.21, 0.3, 0.075, 0.04, 0.08), c: '#6d6672', flou: 0.03 }] : [])]),
        ...paire((s) => [O(s * 0.075, 0.018, 0.14, 0.05, 0.03, 0.06), O(s * 0.09, 0.018, -0.13, 0.05, 0.03, 0.07)]).map((ou) => ({ ou, c: '#f3b5a5', flou: 0.015 })), ...paire((s) => [O(s * 0.135, 0.316, 0.142, 0.036, 0.025, 0.014, 0, [0.35, s * 0.35, -s * 0.55])]).map((ou) => ({ ou, c: '#f0a99c', flou: 0.01 }))], 0.08)
      b.yeux(0.074, 0.274, 0.029, '#3a2018', { haut: 1.05 }); nez(b, 0.248, 0.015, '#ee9a98', 0.7).sourire(0.22, 0.026, 0.015).moustaches(0.055, 0.222, '#efe4d4')
      return b.collier(0.225, 0.062, 1.0, 0.014)
    } },
  renard: { nom: 'Renard', teintes: [['Roux', { p: '#e8752e', q: '#fff6ea', r: '#3a2a28' }], ['Polaire', { p: '#f3f5f8', q: '#ffffff', r: '#c3ccd8' }], ['Argenté', { p: '#5a5f6e', q: '#dfe3ea', r: '#2b2c36' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.255, -0.06, 0.102, 0.105, 0.18), O(0, 0.27, 0.07, 0.095, 0.112, 0.1), B([0, 0.31, 0.09], [0, 0.4, 0.13], 0.078, 0.078), O(0, 0.505, 0.14, 0.165, 0.138, 0.135), B([0, 0.475, 0.24], [0, 0.455, 0.335], 0.052, 0.026, 0.045), ...paire((s) => [B([s * 0.08, 0.475, 0.17], [s * 0.168, 0.478, 0.12], 0.06, 0.02, 0.04), B([s * 0.098, 0.6, 0.125], [s * 0.14, 0.745, 0.11], 0.06, 0.012, 0.025)]),
        ...pattes(0.06, 0.1, -0.155, 0.21, 0.035), B([0, 0.27, -0.22], [0, 0.31, -0.33], 0.035, 0.06, 0.03), O(0, 0.375, -0.42, 0.085, 0.085, 0.13, 0.05, [0.65, 0, 0]), B([0, 0.44, -0.48], [0, 0.55, -0.53], 0.06, 0.012, 0.05)])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.26, 0.16, 0.08, 0.14, 0.09), c: t.q, flou: 0.03 }, ...paire((s) => [O(s * 0.1, 0.44, 0.22, 0.092, 0.062, 0.12, 0, [0, 0, s * 0.35])]).map((ou) => ({ ou, c: t.q, flou: 0.02 })), { ou: O(0, 0.425, 0.3, 0.06, 0.04, 0.1), c: t.q, flou: 0.02 }, ...paire((s) => [O(s * 0.06, 0.02, 0.11, 0.09, 0.115, 0.1), O(s * 0.063, 0.02, -0.15, 0.09, 0.115, 0.1), O(s * 0.146, 0.765, 0.11, 0.06, 0.065, 0.07)]).map((ou) => ({ ou, c: t.r, flou: 0.02 })), { ou: O(0, 0.555, -0.54, 0.12, 0.105, 0.09), c: t.q, flou: 0.025 },
        ...paire((s) => [O(s * 0.115, 0.635, 0.182, 0.03, 0.06, 0.03, 0, [0, 0, -s * 0.28])]).map((ou) => ({ ou, c: t.p === '#f3f5f8' ? '#f3c3c0' : '#fff0e2', flou: 0.012 }))])
      b.yeux(0.074, 0.522, 0.032, t.p === '#e8752e' ? '#a85a14' : '#3f86c4'); nez(b, 0.468, 0.021, '#241a1c').sourire(0.437, 0.022, 0.012)
      return b.collier(0.372, 0.115, 0.3, 0.015)
    } },
  herisson: { nom: 'Hérisson', teintes: [['Brun', { p: '#f3d9b4', q: '#fff0da', r: '#7a5640' }], ['Miel', { p: '#fbe8cc', q: '#fff6e6', r: '#cf9a55' }], ['Neige', { p: '#fdf3ea', q: '#ffffff', r: '#cfcdd6' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.185, -0.06, 0.15, 0.145, 0.175), O(0, 0.215, 0.09, 0.125, 0.12, 0.105, 0.04), B([0, 0.205, 0.17], [0, 0.2, 0.262], 0.06, 0.022, 0.05), ...paire((s) => [O(s * 0.108, 0.302, 0.1, 0.036, 0.036, 0.018, 0.012, [0, s * 0.4, 0]), B([s * 0.065, 0.13, 0.06], [s * 0.07, 0.045, 0.08], 0.045, 0.034, 0.03), O(s * 0.07, 0.032, 0.1, 0.036, 0.032, 0.048, 0.02), B([s * 0.075, 0.12, -0.13], [s * 0.08, 0.045, -0.13], 0.05, 0.036, 0.03), O(s * 0.08, 0.032, -0.115, 0.037, 0.032, 0.052, 0.02)])])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.27, -0.17, 0.3, 0.24, 0.225), c: t.r, flou: 0.02 }, { ou: O(0, 0.17, 0.24, 0.07, 0.04, 0.1), c: t.q, flou: 0.03 }, ...paire((s) => [O(s * 0.112, 0.303, 0.118, 0.023, 0.023, 0.014)]).map((ou) => ({ ou, c: '#f2a99c', flou: 0.01 }))])
      // Les piquants, serrés et couchés vers l'arrière ; le bout est plus clair.
      const o = v(0, 0.17, -0.06), q = new Quaternion(), gros = finesse > 1.3 ? 1.35 : 1
      const [fonce, clair] = [new Color(t.r).multiplyScalar(0.8), new Color(t.r).lerp(new Color('#fff3df'), 0.6)], N = finesse > 1.3 ? 330 : 620
      const cone = new ConeGeometry(0.0125 * gros, 0.082, 5, 1, true).toNonIndexed().translate(0, 0.03, 0)
      const cp = cone.getAttribute('position'), cc = new Float32Array(cp.count * 3)
      for (let i = 0; i < cp.count; i++) (cp.getY(i) > 0.03 ? clair : fonce).toArray(cc, i * 3)
      cone.setAttribute('color', new BufferAttribute(cc, 3))
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / N) * 1.3, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = v(Math.cos(a) * r, y, Math.sin(a) * r), p = f.sortir(o, d)
        if (p.z > 0.035 + Math.max(0, p.y - 0.2) * 0.28 || p.y < 0.095) continue
        const n = f.n(p).add(v(0, 0.12, -0.42)).normalize()
        b.objet(cone, PELAGE, p).quaternion.copy(q.setFromUnitVectors(Y, n))
      }
      b.yeux(0.062, 0.243, 0.027, '#33201a', { haut: 1.08 }); nez(b, 0.212, 0.021, '#2b1e1e').sourire(0.18, 0.024, 0.013); b.joues(0.098, 0.205, 0.018, '#f5ab98')
      return b.collier(0.195, 0.085, 0.85, 0.013)
    } },
  tortue: { nom: 'Tortue', teintes: [['Verte', { p: '#9fce6a', q: '#e7f2b4', r: '#4f8f4a', motif: '#83bb55' }], ['Terre', { p: '#d9b777', q: '#f7e8bf', r: '#8a5a34', motif: '#c48b4c' }], ['Lagon', { p: '#8fd6cc', q: '#e2f7ef', r: '#2f7f9a', motif: '#58b4c6' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.125, -0.05, 0.15, 0.06, 0.19), B([0, 0.16, 0.1], [0, 0.265, 0.2], 0.05, 0.05), O(0, 0.34, 0.235, 0.115, 0.105, 0.108, 0.03), O(0, 0.312, 0.3, 0.075, 0.055, 0.05, 0.03), ...paire((s) => [B([s * 0.11, 0.12, 0.07], [s * 0.135, 0.045, 0.09], 0.045, 0.045), B([s * 0.11, 0.12, -0.17], [s * 0.135, 0.045, -0.185], 0.045, 0.045)]), B([0, 0.11, -0.22], [0, 0.085, -0.3], 0.028, 0.008)])
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.28, 0.33, 0.1, 0.042, 0.1), c: t.q, flou: 0.03 }, { ou: O(0, 0.18, 0.2, 0.05, 0.1, 0.06), c: t.q, flou: 0.03 }], 0.02)
      // La carapace : de grosses écailles bombées, séparées par des sillons, et un rebord clair.
      const dome = new Forme([{ ...O(0, 0.135, -0.055, 0.19, 0.175, 0.225), d: ((e) => (x: number, y: number, z: number) => Math.max(e.d(x, y, z), 0.125 - y))(O(0, 0.135, -0.055, 0.19, 0.175, 0.225)) }])
      const centres = [[0, 0.31, -0.055], [0, 0.275, 0.085], [0, 0.275, -0.195], ...[1, -1].flatMap((s) => [[s * 0.125, 0.255, 0.02], [s * 0.125, 0.255, -0.13], [s * 0.105, 0.2, 0.125], [s * 0.105, 0.2, -0.235]])].map((p) => v(...(p as [number, number, number])))
      const lisse = dome.d, w = v(0, 0, 0)
      const voisin = (x: number, y: number, z: number) => { let [a, d] = [9, 9]; for (const k of centres) { const e = w.set(x, y, z).distanceTo(k); if (e < a) { d = a; a = e } else if (e < d) d = e } return d - a }
      const S = new Forme([{ ...dome.bouts[0], d: (x, y, z) => lisse(x, y, z) - (y > 0.15 ? 0.011 * Math.min(1, voisin(x, y, z) / 0.035) : 0) }])
      const sillon: Bout = { k: 0, b: [[0, 0, 0], [0, 0, 0]], d: (x, y, z) => voisin(x, y, z) - 0.013 }
      b.g.add(new Mesh(S.maillage(t.motif!, [{ ou: sillon, c: t.r, flou: 0.012 }, ...centres.map((k) => ({ ou: O(k.x, k.y, k.z, 0.03, 0.03, 0.03), c: t.q, flou: 0.05 })).map((p) => ({ ...p, c: '#' + new Color(t.motif!).lerp(new Color(t.q), 0.45).getHexString() }))], 0.0065 * finesse, 0.01), mat2)); b.g.children.at(-1)!.name = 'carapace'
      const bord = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return v(Math.sin(a) * 0.192, 0.137, -0.055 + Math.cos(a) * 0.226) })
      b.objet(new TubeGeometry(new CatmullRomCurve3(bord, true), 40, 0.0215, 7, true), mat(t.r, 0.45, 0, 0.3)).name = 'carapace'
      b.yeux(0.056, 0.362, 0.031, '#3a2616'); for (const s of [1, -1]) b.pose(s * 0.013, 0.328, 0.0035, 0.0045, 0.003, mat('#4a6a35', 0.6), 0)
      b.trait([[-0.045, 0.306], [-0.02, 0.293], [0, 0.29], [0.02, 0.293], [0.045, 0.306]], 0.004, '#3f5a30').joues(0.079, 0.317, 0.016, '#f2a184')
      return b.collier(0.248, 0.19, 0.5, 0.012)
    } },
  perroquet: { nom: 'Perroquet', teintes: [['Rouge', { p: '#e23b34', q: '#fff6ec', r: '#2f7fe0', motif: '#ffc62e' }], ['Bleu et or', { p: '#2f8fe0', q: '#fff6ec', r: '#1f5fb8', motif: '#ffc62e' }], ['Vert', { p: '#4fb84a', q: '#f4f6d8', r: '#2a8a6a', motif: '#f2574a' }]],
    faire: (t) => {
      const f = new Forme([O(0, 0.265, 0, 0.128, 0.16, 0.12, 0.04, [0.18, 0, 0]), B([0, 0.38, 0.02], [0, 0.45, 0.035], 0.082, 0.085, 0.04), O(0, 0.525, 0.045, 0.135, 0.128, 0.128, 0.03), B([0, 0.18, -0.07], [0, 0.075, -0.25], 0.055, 0.034, 0.05), B([0, 0.075, -0.25], [0, 0.05, -0.36], 0.034, 0.014, 0.03), ...[-1, 0, 1].map((i) => B([i * 0.012, 0.64, 0.03], [i * 0.03, 0.72 - Math.abs(i) * 0.018, -0.03], 0.02, 0.009, 0.015)), ...paire((s) => [O(s * 0.045, 0.115, 0.03, 0.042, 0.055, 0.045, 0.03)])])
      const b = new Dessin(f).corps(t.p, [...(t.p === '#2f8fe0' ? [{ ou: O(0, 0.25, 0.12, 0.1, 0.2, 0.09), c: t.motif!, flou: 0.02 }] : []), ...paire((s) => [O(s * 0.078, 0.533, 0.155, 0.062, 0.066, 0.075)]).map((ou) => ({ ou, c: t.q, flou: 0.012 })), { ou: O(0, 0.05, -0.36, 0.08, 0.08, 0.1), c: t.r, flou: 0.03 }], 0.03)
      for (const s of [1, -1] as const) {
        // L'aile, en trois rangs de plumes de couleurs.
        const a = new Forme([O(s * 0.13, 0.315, 0.0, 0.036, 0.095, 0.092, 0.02, [0.3, 0, s * 0.1]), ...[0, 1, 2, 3].map((i) => B([s * 0.138, 0.29, 0.045 - i * 0.034], [s * (0.13 - i * 0.008), 0.165 - i * 0.016, -0.015 - i * 0.045], 0.028, 0.015, 0.008))])
        b.g.add(new Mesh(a.maillage(t.p, [{ ou: O(s * 0.12, 0.215, -0.05, 0.1, 0.085, 0.19, 0, [0.35, 0, 0]), c: t.motif!, flou: 0.012 }, { ou: O(s * 0.12, 0.155, -0.07, 0.1, 0.085, 0.21, 0, [0.35, 0, 0]), c: t.r, flou: 0.012 }], 0.006 * finesse, 0.02), PELAGE)); b.g.children.at(-1)!.name = s > 0 ? 'aileG' : 'aileD'
        // Les pattes : deux doigts devant, un derrière.
        const p = new Forme([B([s * 0.045, 0.09, 0.03], [s * 0.045, 0.02, 0.035], 0.016, 0.015, 0.01), ...[-1, 1].map((i) => B([s * 0.045, 0.016, 0.035], [s * 0.045 + i * 0.02, 0.012, 0.09], 0.015, 0.011, 0.01)), B([s * 0.045, 0.016, 0.035], [s * 0.045, 0.012, -0.01], 0.014, 0.01, 0.01)])
        b.g.add(new Mesh(p.maillage('#6f6a78', [], 0.005 * finesse, 0), PELAGE)); b.g.children.at(-1)!.name = 'pieds'
      }
      const bec = new Forme([O(0, 0.525, 0.175, 0.042, 0.044, 0.05, 0.03), B([0, 0.52, 0.205], [0, 0.468, 0.222], 0.03, 0.007, 0.03)]), bas = new Forme([O(0, 0.482, 0.168, 0.03, 0.02, 0.032, 0.01)])
      b.g.add(new Mesh(bec.maillage(t.p === '#e23b34' ? '#fbe9cf' : '#3a3540', [{ ou: O(0, 0.465, 0.23, 0.04, 0.026, 0.05), c: '#2d2830', flou: 0.02 }], 0.005 * finesse, 0), mat2)); b.g.add(new Mesh(bas.maillage('#2d2830', [], 0.005 * finesse, 0), mat2))
      b.yeux(0.077, 0.545, 0.028, '#5a3a18', { haut: 1.04 })
      return b.collier(0.41, 0.028, 0.16, 0.014)
    } },
  serpent: { nom: 'Serpent', teintes: [['Vert', { p: '#7cc751', q: '#f4f3bd', r: '#3f8f45' }], ['Corail', { p: '#f2704e', q: '#ffe9d2', r: '#8f2f3a' }], ['Violet', { p: '#9a7be0', q: '#f3e6ff', r: '#ffd257' }]],
    faire: (t) => {
      return serpent(t, false)
    } },
  crocodile: { nom: 'Crocodile', teintes: [['Vert', { p: '#5fae55', q: '#f1efb6', r: '#3b7f43' }], ['Des sables', { p: '#c9a565', q: '#fbeecb', r: '#8d6a38' }], ['Bleu', { p: '#4f9fc9', q: '#e2f4f2', r: '#2c6b9a' }]],
    faire: (t) => {
      const dos: [number, number, number][] = [[0.05, 0.268, -0.035], [0.05, 0.264, -0.1], [0.045, 0.248, -0.165], [0.034, 0.215, -0.23], [0.024, 0.18, -0.295], [0.014, 0.15, -0.36]]
      const f = new Forme([O(0, 0.175, -0.07, 0.132, 0.098, 0.19), B([0, 0.19, 0.06], [0, 0.265, 0.13], 0.088, 0.085, 0.05), O(0, 0.3, 0.16, 0.122, 0.095, 0.11, 0.03), O(0, 0.262, 0.29, 0.085, 0.05, 0.13, 0.045), O(0, 0.262, 0.375, 0.07, 0.045, 0.05, 0.03),
        ...queue([[0, 0.165, -0.2], [0, 0.13, -0.31], [0.02, 0.085, -0.42], [0.07, 0.055, -0.51], [0.14, 0.045, -0.55]], 0.085, 0.014, 0.05),
        ...paire((s) => [O(s * 0.062, 0.385, 0.165, 0.045, 0.045, 0.045, 0.025), O(s * 0.03, 0.302, 0.385, 0.02, 0.016, 0.022, 0.018), B([s * 0.1, 0.14, 0.06], [s * 0.125, 0.045, 0.08], 0.05, 0.042), O(s * 0.127, 0.032, 0.1, 0.046, 0.032, 0.056, 0.02), B([s * 0.1, 0.14, -0.17], [s * 0.13, 0.045, -0.17], 0.055, 0.044), O(s * 0.132, 0.032, -0.15, 0.047, 0.032, 0.058, 0.02)])])
      const ventre: Bout = { k: 0, b: [[0, 0, 0], [0, 0, 0]], d: (_x, y, z) => (z > 0.19 ? y - 0.248 : 1) }
      const b = new Dessin(f).corps(t.p, [{ ou: O(0, 0.12, 0.03, 0.09, 0.09, 0.2), c: t.q, flou: 0.03 }, { ou: O(0, 0.19, 0.14, 0.07, 0.08, 0.07), c: t.q, flou: 0.03 }, { ou: ventre, c: t.q, flou: 0.014 }, ...[-0.02, -0.1, -0.18].flatMap((z) => paire((s) => [O(s * 0.125, 0.215, z, 0.024, 0.02, 0.024)])).map((ou) => ({ ou, c: t.r, flou: 0.014 }))], 0.02)
      // Les écailles pointues, deux rangs sur le dos, puis la queue.
      const ec = new ConeGeometry(0.021, 0.042, 8).translate(0, 0.012, 0), Q = new Quaternion()
      for (const [x, , z] of dos) for (const s of [1, -1]) { const p = f.viser(v(s * x, 0.6, z), v(0, -1, 0)); b.objet(ec, mat(t.r, 0.55), p).quaternion.copy(Q.setFromUnitVectors(Y, f.n(p).add(v(0, 0.4, -0.35)).normalize())) }
      for (const [x, z] of [[0.012, -0.42], [0.04, -0.465]]) { const p = f.viser(v(x, 0.6, z), v(0, -1, 0)), o = b.objet(ec, mat(t.r, 0.55), p); o.scale.setScalar(0.75) }
      // La bouche fait le tour du museau, avec un sourire, et des petites dents rondes.
      const tour = Array.from({ length: 41 }, (_, i) => { const a = (i / 40 - 0.5) * Math.PI * 1.06, o = v(0, 0.248 + Math.pow(Math.abs(i / 20 - 1), 6) * 0.022, 0.29), d = v(Math.sin(a), 0, Math.cos(a) * 1.25).normalize(), p = f.sortir(o, d); return p.addScaledVector(f.n(p), 0.001) })
      b.objet(new TubeGeometry(new CatmullRomCurve3(tour), 40, 0.0042, 5), mat('#3d4a2c', 0.6))
      const dent = new ConeGeometry(0.0095, 0.024, 7).rotateX(Math.PI)
      for (const i of [7, 11, 15, 25, 29, 33]) b.objet(dent, mat('#ffffff', 0.3), tour[i].clone().add(v(0, -0.01, 0)))
      for (const s of [1, -1]) b.pose(s * 0.03, 0.304, 0.006, 0.005, 0.003, mat('#26351f', 0.6), 0)
      b.yeux(0.064, 0.39, 0.032, '#7a5a12', { haut: 1.08 })
      return b.collier(0.225, 0.085, 0.75, 0.014)
    } },
}
const mat2 = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.4 })

/** Une pièce habillée pour l'app, et son nom (aile, carapace, pieds…) quand elle bouge à part. */
export interface Piece { g: BufferGeometry; nom: string }
/** Dessine un animal (`rampe` : le serpent qui avance). `grain` : 1 = très fin, 1.8 = léger, pour les lieux. */
export function* dessiner(id: string, teinte: number, grain: number): Generator<undefined, Dessin> {
  const [d, travaux] = ouvrirChantier(() => croquis(id, teinte, grain))
  yield
  for (const t of travaux) yield* t
  return d
}
function croquis(id: string, teinte: number, grain: number): Dessin {
  finesse = grain
  const a = ANIMAUX[id === 'rampe' ? 'serpent' : id]
  if (id === 'rampe') return serpent((a.teintes[teinte] ?? a.teintes[0])[1], true)
  return a.faire((a.teintes[teinte] ?? a.teintes[0])[1])
}
export function* piecesDe(d: Dessin): Generator<undefined, Piece[]> {
  d.g.updateMatrixWorld(true)
  const l: Piece[] = []
  for (const m of d.g.children as Mesh[]) {
    yield
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld)
    g.deleteAttribute('uv')
    const mt = m.material as MeshPhysicalMaterial
    if (!g.getAttribute('color')) {
      const n = g.getAttribute('position').count, t = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) mt.color.toArray(t, i * 3)
      g.setAttribute('color', new BufferAttribute(t, 3))
    }
    l.push({ g: habiller(g, mt.roughness < 0.25 ? 'oeil' : mt === mat2 ? 'laque' : 'pelage'), nom: m.name })
  }
  return l
}
