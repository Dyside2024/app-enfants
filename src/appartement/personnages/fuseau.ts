import { BufferAttribute, BufferGeometry, Vector3, type Curve } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'

/** Un tube souple dont l'épaisseur change : `r` donne le rayon de 0 (début) à 1 (fin). Bouts ronds. */
export function fuseau(c: string, courbe: Curve<Vector3>, r: (k: number) => number, n = 26, m = 16): BufferGeometry {
  const { normals, binormals, tangents } = courbe.computeFrenetFrames(n, false), pos: number[] = [], ind: number[] = [], rangs: [Vector3, number, number][] = []
  const [r0, r1] = [r(0), r(1)], bout = [0.02, 0.38, 0.71, 0.92]
  for (const q of bout) rangs.push([courbe.getPointAt(0).addScaledVector(tangents[0], -r0 * Math.sqrt(1 - q * q)), r0 * q, 0])
  for (let i = 0; i <= n; i++) rangs.push([courbe.getPointAt(i / n), r(i / n), i])
  for (const q of [...bout].reverse()) rangs.push([courbe.getPointAt(1).addScaledVector(tangents[n], r1 * Math.sqrt(1 - q * q)), r1 * q, n])
  rangs.forEach(([p, e, i], k) => { for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, [u, v] = [Math.cos(a) * e, Math.sin(a) * e]; pos.push(p.x + normals[i].x * u + binormals[i].x * v, p.y + normals[i].y * u + binormals[i].y * v, p.z + normals[i].z * u + binormals[i].z * v); if (k) { const [A, B, C, D] = [(k - 1) * m + j, (k - 1) * m + ((j + 1) % m), k * m + j, k * m + ((j + 1) % m)]; ind.push(A, B, C, B, D, C) } } })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ind); g.computeVertexNormals()
  return piece(g, c)
}
/** Adoucit les reflets d'une forme : les points confondus partagent la même normale. */
export function lisser(g: BufferGeometry): BufferGeometry {
  g.computeVertexNormals()
  const [p, N] = [g.getAttribute('position'), g.getAttribute('normal')], n = new Map<string, Vector3>(), cle = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`
  for (let i = 0; i < p.count; i++) { const k = cle(i), v = n.get(k) ?? new Vector3(); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); n.set(k, v) }
  for (const v of n.values()) v.normalize()
  for (let i = 0; i < p.count; i++) { const v = n.get(cle(i))!; N.setXYZ(i, v.x, v.y, v.z) }
  return g
}
