import { BufferAttribute, Color, SphereGeometry } from 'three'
import { type Pieces } from '../appartement/personnages/formes'
import { lisser } from '../appartement/personnages/fuseau'
import { en } from '../appartement/personnages/soin'
import { habiller } from '../rendu/matieres'
import { ligne } from './longtail'

/** Les aérations, creusées dans la coque : [x, z, demi-largeur, demi-longueur]. */
const FENTES = [
  [0, 0.45, 0.06, 0.2], [0, -0.1, 0.06, 0.2], [0.3, 0.5, 0.055, 0.19], [-0.3, 0.5, 0.055, 0.19], [0.3, -0.05, 0.055, 0.21], [-0.3, -0.05, 0.055, 0.21],
  [0.56, 0.3, 0.05, 0.19], [-0.56, 0.3, 0.05, 0.19], [0.3, -0.58, 0.055, 0.15], [-0.3, -0.58, 0.055, 0.15], [0, -0.62, 0.055, 0.15],
]
const entre01 = (v: number) => Math.min(1, Math.max(0, v))
function creux(x: number, y: number, z: number): number {
  if (y < 0.3) return 0
  return Math.max(...FENTES.map(([cx, cz, l, h]) => entre01((1.25 - ((x - cx) / l) ** 4 - ((z - cz) / h) ** 4) * 3)))
}

/** Un casque de vélo : une vraie coque, ses aérations, sa visière et sa sangle. Sa place : le milieu de la tête. */
export function casque(coque: string, bord: string): Pieces {
  const g = new SphereGeometry(1, 104, 62, 0, Math.PI * 2, 0, 1.72).toNonIndexed()
  const p = g.getAttribute('position')
  const teintes = new Float32Array(p.count * 3)
  const [A, B, noir] = [new Color(coque), new Color(bord), new Color('#1c1e24')]
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const m = creux(x, y, z)
    ;(m > 0.5 || y < 0.02 ? noir : y < 0.1 ? B : A).toArray(teintes, i * 3)
    const r = 1 - m * 0.05 - entre01((0.16 - y) * 9) * 0.012 + (y > 0.02 && y < 0.1 ? 0.012 : 0)
    // Plus plat dessus, avancé en visière, et plus bas sur la nuque.
    const haut = y * 0.7 + 0.075 + (z > 0 ? 0.2 * z * Math.max(0, 0.35 - y * 0.7 - 0.075) : 0.12 * z * Math.max(0, 0.45 - y * 0.7 - 0.075))
    p.setXYZ(i, x * r * 0.648, haut + (r - 1) * 0.6, z * r * 0.665 - 0.015)
  }
  lisser(g)
  g.deleteAttribute('uv')
  g.setAttribute('color', new BufferAttribute(teintes, 3))
  const sangles = [
    [[0.49, 0.1, 0.27], [0.535, -0.05, 0.2], [0.505, -0.22, 0.11]],
    [[0.55, 0.1, -0.14], [0.55, -0.08, -0.08], [0.505, -0.22, 0.11]],
    [[0.505, -0.22, 0.11], [0.4, -0.4, 0.17], [0.14, -0.565, 0.17], [0, -0.58, 0.17]],
  ]
  return [habiller(g, 'laque'), ...en('plastique', [-1, 1].flatMap((s) => sangles.map((l) => ligne('#1c1e24', 0.015, l.map(([x, y, z]) => [s * x, y, z] as [number, number, number])))))]
}
