import { BufferAttribute, MathUtils, Mesh, type BufferGeometry, type Material } from 'three'
import type { Pieces } from '../personnages/formes'

/*
 * Ce qui pend d'un habit : jupes, robes, capes et queues de costume. Elles suivent les jambes, sinon les pieds
 * passeraient à travers en marchant ou en s'asseyant. Une pièce est marquée avec `souple` dans habits.ts ; `separer` la met
 * à part du corps, et `Etoffe.poser` replace ses points quand les jambes ont bougé (quelques centaines, donc rien à ralentir).
 */

const SORTES = { jupe: 1, cape: 2, queue: 3, tutu: 4 }
export type Sorte = keyof typeof SORTES

/** Marque des pièces qui doivent suivre les jambes. */
export const souple = (sorte: Sorte, pieces: Pieces): Pieces =>
  pieces.map((g) => {
    g.userData.souple = sorte
    return g
  })

/** Sépare le corps, qui ne se plie pas, et ce qui suit les jambes. */
export function separer(pieces: Pieces): { fixes: Pieces; souples: Pieces } {
  const souples = pieces.filter((g) => g.userData.souple)
  for (const g of souples) {
    const n = g.getAttribute('position').count
    g.setAttribute('souple', new BufferAttribute(new Float32Array(n).fill(SORTES[g.userData.souple as Sorte]), 1))
  }
  return { fixes: pieces.filter((g) => !g.userData.souple), souples }
}

const doux = MathUtils.smoothstep
const { sin, cos, abs, max, min, sign } = Math

/** Les triangles se partagent leurs coins : pour chaque point, le premier qui est au même endroit. On ne calcule que ceux-là. */
const pareils = new WeakMap<BufferGeometry, Int32Array>()
function premiers(g: BufferGeometry): Int32Array {
  let r = pareils.get(g)
  if (r) return r
  const [p, n] = [g.getAttribute('position').array, g.getAttribute('normal').array]
  const vus = new Map<string, number>()
  r = new Int32Array(p.length / 3)
  for (let i = 0; i < r.length; i++) {
    const k = i * 3
    const cle = `${p[k]},${p[k + 1]},${p[k + 2]},${n[k]},${n[k + 1]},${n[k + 2]}`
    const j = vus.get(cle)
    if (j === undefined) vus.set(cle, i)
    r[i] = j ?? i
  }
  pareils.set(g, r)
  return r
}

export class Etoffe {
  readonly mesh: Mesh
  private repos: Float32Array
  private normales: Float32Array
  private sortes: Float32Array
  private premiers: Int32Array
  private hanche: number
  private derniere = [9, 9, 9, 9]

  /** `hanche` : la hauteur des hanches, vue du corps. */
  constructor(g: BufferGeometry, matiere: Material, hanche: number) {
    const forme = g.clone()
    this.repos = g.getAttribute('position').array as Float32Array
    this.normales = g.getAttribute('normal').array as Float32Array
    this.sortes = g.getAttribute('souple').array as Float32Array
    this.hanche = hanche
    this.premiers = premiers(g)
    this.mesh = new Mesh(forme, matiere)
    this.mesh.receiveShadow = true
    // La forme change : elle est toujours affichée avec le corps.
    this.mesh.frustumCulled = false
  }

  /** L'angle de chaque jambe vu du corps (négatif = devant), leur écart, et `elan` de 0 à 1 quand il marche. */
  poser(jd: number, jg: number, ecart: number, elan: number) {
    const d = this.derniere
    if (abs(d[0] - jd) + abs(d[1] - jg) + abs(d[2] - ecart) + abs(d[3] - elan) < 0.004) return
    this.derniere = [jd, jg, ecart, elan]
    const { repos, normales, sortes, hanche } = this
    const pos = this.mesh.geometry.getAttribute('position')
    const nor = this.mesh.geometry.getAttribute('normal')
    const assis = doux(-max(jd, jg), 0.65, 1.25)
    const { premiers } = this
    const [p, n] = [pos.array, nor.array]
    for (let i = 0; i < pos.count; i++) {
      const j = premiers[i]
      if (j !== i) {
        p.copyWithin(i * 3, j * 3, j * 3 + 3)
        n.copyWithin(i * 3, j * 3, j * 3 + 3)
        continue
      }
      const [x, y, z] = [repos[i * 3], repos[i * 3 + 1], repos[i * 3 + 2]]
      if (sortes[i] === SORTES.jupe || sortes[i] === SORTES.tutu) {
        const tutu = sortes[i] === SORTES.tutu
        const a = MathUtils.lerp(jd, jg, doux(x, -0.17, 0.17))
        const leve = doux(-a, 0.65, 1.25)
        // Un tutu, large et raide, bouge à peine quand il marche ; assis, il s'étale à plat sur les genoux.
        // Devant, le tissu suit la jambe qui avance ; derrière, celle qui recule ; assis, il suit partout.
        const cote = a < 0 ? max(leve, doux(z, -0.16, 0.1)) : 1 - doux(z, -0.1, 0.16)
        const t = a * cote * (1 - doux(y, hanche - 0.02, hanche + 0.16)) * (tutu ? 0.2 * (1 - leve) : 1)
        const [h, c, s] = [y - hanche, cos(t), sin(t)]
        let haut = h * c - z * s
        const avant = h * s + z * c
        const pend = max(0, -h)
        if (tutu) haut = MathUtils.lerp(haut, 0.12 + h * 0.15, assis)
        else if (leve > 0 && h < 0.02) haut = MathUtils.lerp(haut, min(0.19, max(-0.14, haut)), leve)
        pos.setXYZ(i, x * (1 - (tutu ? 0 : 0.16) * leve) + sign(x) * doux(abs(x), 0, 0.15) * sin(ecart) * pend * 0.9, hanche + haut, avant)
        const [ny, nz] = [normales[i * 3 + 1], normales[i * 3 + 2]]
        nor.setXYZ(i, normales[i * 3], ny * c - nz * s, ny * s + nz * c)
      } else if (sortes[i] === SORTES.cape) {
        // La cape est repoussée par la jambe qui recule, flotte un peu quand il marche, et s'arrête au siège.
        const a = max(0, MathUtils.lerp(jd, jg, doux(x, -0.17, 0.17)))
        const pend = max(0, 0.25 - y)
        const bas = hanche - 0.1
        const trop = y < bas ? (bas - y) * assis : 0
        pos.setXYZ(i, x * (1 - trop * 0.5), y + trop, z - max(0, hanche - y + 0.08) * a * 0.95 - pend * elan * 0.16 + pend * assis * 0.06 - trop * 0.12)
      } else pos.setXYZ(i, x, y, z < -0.28 ? -0.28 + (z + 0.28) * (1 - 0.68 * assis) : z)
    }
    pos.needsUpdate = nor.needsUpdate = true
  }
}
