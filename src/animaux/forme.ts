import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Vector3 } from 'three'
/* Une bête toute douce : des œufs et des boudins fondus les uns dans les autres, d'un seul tenant, sans couture. */
type V3 = [number, number, number]
export interface Bout { d: (x: number, y: number, z: number) => number; k: number; b: [V3, V3] }
/** Un œuf, tourné de `rot`. `k` : à quel point il se fond dans le reste. */
export function oeuf(x: number, y: number, z: number, a: number, b: number, c: number, k = 0.04, rot: V3 = [0, 0, 0]): Bout {
  const e = new Matrix4().makeRotationFromEuler(new Euler(...rot)).transpose().elements
  const m = Math.max(a, b, c)
  return { k, b: [[x - m, y - m, z - m], [x + m, y + m, z + m]], d: (X, Y, Z) => {
    const [u, v, w] = [X - x, Y - y, Z - z]
    const p = (e[0] * u + e[4] * v + e[8] * w) / a, q = (e[1] * u + e[5] * v + e[9] * w) / b, r = (e[2] * u + e[6] * v + e[10] * w) / c
    const k0 = Math.hypot(p, q, r), k1 = Math.hypot(p / a, q / b, r / c)
    return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1
  } }
}
/** Un boudin de A à B, d'épaisseur ra puis rb. */
export function boudin(A: V3, B: V3, ra: number, rb: number, k = 0.03): Bout {
  const [bx, by, bz] = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = bx * bx + by * by + bz * bz, r = Math.max(ra, rb)
  return { k, b: [[0, 1, 2].map((i) => Math.min(A[i], B[i]) - r) as V3, [0, 1, 2].map((i) => Math.max(A[i], B[i]) + r) as V3], d: (x, y, z) => {
    const h = Math.max(0, Math.min(1, ((x - A[0]) * bx + (y - A[1]) * by + (z - A[2]) * bz) / l))
    return Math.hypot(x - A[0] - h * bx, y - A[1] - h * by, z - A[2] - h * bz) - ra - (rb - ra) * h
  } }
}
/** Les peaux à calculer du dessin en cours (voir `dessiner`). */
let chantier: Generator<undefined, void>[] | null = null
export function ouvrirChantier<T>(dessiner: () => T): [T, Generator<undefined, void>[]] {
  const travaux = (chantier = [])
  try {
    return [dessiner(), travaux]
  } finally {
    chantier = null
  }
}
export const paire = (f: (s: 1 | -1) => Bout[]): Bout[] => [...f(1), ...f(-1)]
export type Peinture = { ou: Bout; c: string; flou?: number }
export class Forme {
  readonly bouts: Bout[]
  constructor(bouts: Bout[]) {
    this.bouts = bouts
  }
  d = (x: number, y: number, z: number) => {
    let r = 1e3
    for (const b of this.bouts) { const e = b.d(x, y, z), k = b.k, h = Math.max(k - Math.abs(r - e), 0) / k; r = Math.min(r, e) - h * h * k * 0.25 }
    return r
  }
  n(p: Vector3, h = 0.004) { const { d } = this, { x, y, z } = p; return new Vector3(d(x + h, y, z) - d(x - h, y, z), d(x, y + h, z) - d(x, y - h, z), d(x, y, z + h) - d(x, y, z - h)).normalize() }
  /** Le premier point de la peau en partant de `o` vers `v`. */
  viser(o: Vector3, v: Vector3) { const p = o.clone(); for (let i = 0; i < 160; i++) { const e = this.d(p.x, p.y, p.z); if (e < 0.0004) break; p.addScaledVector(v, e * 0.7) } return p }
  /** Vu de face : le point de la peau en (x, y). */
  face(x: number, y: number) { return this.viser(new Vector3(x, y, 1), new Vector3(0, 0, -1)) }
  /** De l'intérieur vers le dehors. */
  sortir(o: Vector3, v: Vector3) { const p = o.clone(); for (let i = 0; i < 400; i++) { const e = this.d(p.x, p.y, p.z); if (e > -0.0005) break; p.addScaledVector(v, Math.max(0.0008, -e * 0.5)) } return p }
  /** La peau peinte. Pendant un `chantier`, elle ne se calcule que plus tard, par petits bouts. */
  maillage(couleur: string, peintures: Peinture[], pas = 0.009, poil = 0.05): BufferGeometry {
    const g = new BufferGeometry()
    const travail = this.mailler(g, couleur, peintures, pas, poil)
    if (chantier) chantier.push(travail)
    else while (!travail.next().done);
    return g
  }
  private *mailler(g: BufferGeometry, couleur: string, peintures: Peinture[], pas: number, poil: number): Generator<undefined, void> {
    const lo = [0, 1, 2].map((i) => Math.min(...this.bouts.map((b) => b.b[0][i])) - pas * 3), hi = [0, 1, 2].map((i) => Math.max(...this.bouts.map((b) => b.b[1][i])) + pas * 3)
    const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / pas) + 1)
    const v = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
    // Par petits cubes : loin de la peau, on ne calcule rien ; près d'elle, seulement avec les morceaux voisins.
    const C = 6, rayon = (C / 2) * pas * 1.7321
    const pres: (Forme | null)[] = [], cube = (i: number, j: number, k: number) => Math.floor(i / C) + mx * (Math.floor(j / C) + my * Math.floor(k / C))
    const [mx, my, mz] = [nx, ny, nz].map((n) => Math.ceil(n / C))
    for (let c = 0; c < mz; c++) for (let b = 0; b < my; b++) { yield; for (let a = 0; a < mx; a++) {
      const [x, y, z] = [lo[0] + (a + 0.5) * C * pas, lo[1] + (b + 0.5) * C * pas, lo[2] + (c + 0.5) * C * pas]
      const ds = this.bouts.map((q) => q.d(x, y, z)), min = Math.min(...ds), vide = min > rayon * 1.6 + 0.03
      const f = vide ? null : new Forme(this.bouts.filter((q, i) => ds[i] < min + rayon * 2.4 + q.k + 0.02))
      pres.push(f)
      for (let k = c * C; k < Math.min(nz, (c + 1) * C); k++) for (let j = b * C; j < Math.min(ny, (b + 1) * C); j++) for (let i = a * C; i < Math.min(nx, (a + 1) * C); i++) v[id(i, j, k)] = f ? f.d(lo[0] + i * pas, lo[1] + j * pas, lo[2] + k * pas) : 1
    } }
    const pts: Vector3[] = [], nor: Vector3[] = [], ou = new Int32Array(v.length).fill(-1)
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { if (j % 12 === 0) yield; for (let i = 0; i < nx - 1; i++) {
      let [sx, sy, sz, n] = [0, 0, 0, 0]
      const c = (a: number) => v[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]
      for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const [p, q] = [c(a), c(a | b)]; if (p < 0 === q < 0) continue; const t = p / (p - q); sx += (a & 1) + (b === 1 ? t : 0); sy += ((a >> 1) & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); n++ }
      if (!n) continue
      const ici = pres[cube(i, j, k)] ?? this
      const p = new Vector3(lo[0] + (i + sx / n) * pas, lo[1] + (j + sy / n) * pas, lo[2] + (k + sz / n) * pas)
      for (let r = 0; r < 2; r++) p.addScaledVector(ici.n(p, 0.002), -ici.d(p.x, p.y, p.z) * 0.8)
      ou[id(i, j, k)] = pts.length; pts.push(p); nor.push(ici.n(p))
    } }
    const base = new Color(couleur), c2 = new Color(), P = peintures.map((p) => ({ ...p, col: new Color(p.c) }))
    const col: Color[] = []
    for (let i = 0; i < pts.length; i++) {
      if (i % 250 === 0) yield
      const p = pts[i]
      const c = base.clone()
      for (const q of P) { const f = q.flou ?? 0.012, e = q.ou.d(p.x, p.y, p.z); let t = Math.max(0, Math.min(1, 0.5 - e / f)); t = t * t * (3 - 2 * t); if (t) c.lerp(q.col, t) }
      const s = Math.sin(p.x * 190 + Math.sin(p.y * 60) * 3) * Math.sin(p.z * 170 + Math.sin(p.x * 70) * 3) * Math.sin(p.y * 80)
      const n = nor[i]; col.push(c2.copy(c).multiplyScalar((1 + s * poil) * (0.84 + 0.16 * Math.max(0, Math.min(1, (n.y + 0.9) / 1)))).clone())
    }
    yield
    const tri: number[] = []
    const quad = (a: number, b: number, c: number, d: number, inv: boolean) => inv ? tri.push(a, c, b, a, d, c) : tri.push(a, b, c, a, c, d)
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = v[id(i, j, k)] < 0
      if (s !== v[id(i + 1, j, k)] < 0) quad(ou[id(i, j - 1, k - 1)], ou[id(i, j, k - 1)], ou[id(i, j, k)], ou[id(i, j - 1, k)], !s)
      if (s !== v[id(i, j + 1, k)] < 0) quad(ou[id(i - 1, j, k - 1)], ou[id(i - 1, j, k)], ou[id(i, j, k)], ou[id(i, j, k - 1)], !s)
      if (s !== v[id(i, j, k + 1)] < 0) quad(ou[id(i - 1, j - 1, k)], ou[id(i, j - 1, k)], ou[id(i, j, k)], ou[id(i - 1, j, k)], !s)
    }
    yield
    const n = tri.length, [a, b, c] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)]
    tri.forEach((t, i) => { pts[t].toArray(a, i * 3); nor[t].toArray(b, i * 3); col[t].toArray(c, i * 3) })
    g.setAttribute('position', new BufferAttribute(a, 3)); g.setAttribute('normal', new BufferAttribute(b, 3)); g.setAttribute('color', new BufferAttribute(c, 3))
  }
}
