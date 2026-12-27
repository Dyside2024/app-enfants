import { BoxGeometry, BufferAttribute, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Group, Matrix4, Mesh, Path, PlaneGeometry, Quaternion, Euler, Shape, SphereGeometry, Vector2, Vector3, type BufferGeometry, type MeshStandardMaterial, type Texture } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gonfler } from '../modules/jeux/course3d/outils'
import { mat, matieres, PAS, type Nom } from './matieres'

/* On pose des pièces, l'atelier les soude par matière : très peu d'objets à afficher, beaucoup de détails. */
export interface Plus { rx?: number; ry?: number; rz?: number }
export type Trou = { x: number; y: number; l: number; h: number; arc?: number }
export class Atelier {
  static nuit = false
  private tas = new Map<string, BufferGeometry[]>()
  /** Enseignes, vitrines, affiches : une seule fois pour toute la balade. */
  private static autres = new Map<string, MeshStandardMaterial>()
  static oublier() { for (const m of Atelier.autres.values()) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose() } Atelier.autres.clear() }
  private m = new Matrix4()
  sansOmbre = new Set(['bitume', 'paves', 'granit', 'dalle', 'herbe', 'eau', 'pierre', 'refend', 'quai', 'ardoise', 'zinc', 'fenetre', 'or', 'lueur', 'terre', 'uni'])
  /** Déplace et tourne tout ce que fait `f`. */
  dans(x: number, y: number, z: number, ry: number, f: () => void, k = 1) {
    const avant = this.m.clone()
    this.m.multiply(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(k, k, k))); f(); this.m.copy(avant)
  }
  /** Une image à part (enseigne, vitrine, affiche). */
  avec(cle: string, faire: () => { map: Texture; emissif?: number; rugueux?: number; lueurs?: Texture }): string {
    if (!Atelier.autres.has(cle)) { const { map, emissif = 0, rugueux = 0.5, lueurs } = faire(); Atelier.autres.set(cle, mat({ map, roughness: rugueux, ...(emissif ? { emissiveMap: map, emissive: new Color('#ffffff'), emissiveIntensity: emissif } : {}), ...(lueurs ? { emissiveMap: lueurs, emissive: new Color('#ffffff'), emissiveIntensity: Atelier.nuit ? 1.3 : 0 } : {}) })) }
    return cle
  }
  geo(nom: Nom | string, g0: BufferGeometry, couleur: string, x = 0, y = 0, z = 0, p: Plus = {}, uv: 'auto' | 'garde' = 'auto', ombre: [bas: number, haut: number] = [1, 1]) {
    const g = g0.index ? g0.toNonIndexed() : g0
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), k = 1 / (PAS[nom] ?? 1)
    if (uv === 'auto') {
      const t = new Float32Array(pos.count * 2)
      for (let i = 0; i < pos.count; i++) {
        const [a, b, c] = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))], [X, Y, Z] = [pos.getX(i) + x, pos.getY(i) + y, pos.getZ(i) + z]
        const [u, v] = b > a && b > c ? [X, -Z] : a > c ? [Z, Y] : [X, Y]; t[i * 2] = u * k; t[i * 2 + 1] = v * k
      }
      g.setAttribute('uv', new BufferAttribute(t, 2))
    }
    const c = new Color(couleur), cs = new Float32Array(pos.count * 3)
    g.computeBoundingBox(); const { min, max } = g.boundingBox!
    for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) - min.y) / Math.max(0.001, max.y - min.y), o = ombre[0] + (ombre[1] - ombre[0]) * v; cs[i * 3] = c.r * o; cs[i * 3 + 1] = c.g * o; cs[i * 3 + 2] = c.b * o }
    g.setAttribute('color', new BufferAttribute(cs, 3))
    g.applyMatrix4(this.m.clone().multiply(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), new Vector3(1, 1, 1))))
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n)
    if (!this.tas.has(nom)) this.tas.set(nom, [])
    this.tas.get(nom)!.push(g)
  }
  /** Une boîte posée : `y` est le dessous. */
  boite(nom: string, l: number, h: number, p: number, c: string, x = 0, y = 0, z = 0, plus: Plus = {}, ombre?: [number, number]) { this.geo(nom, new BoxGeometry(...gonfler(nom + c, l, h, p)), c, x, y + h / 2, z, plus, 'auto', ombre) }
  tube(nom: string, r1: number, r0: number, h: number, c: string, x = 0, y = 0, z = 0, plus: Plus = {}, n = 12) { this.geo(nom, new CylinderGeometry(r1, r0, h, n), c, x, y + h / 2, z, plus) }
  bille(nom: string, c: string, x: number, y: number, z: number, r: number | [number, number, number], n = 12) { const g = new SphereGeometry(1, n, Math.ceil(n * 0.7)); const t = typeof r === 'number' ? [r, r, r] : r; g.scale(t[0], t[1], t[2]); this.geo(nom, g, c, x, y, z) }
  /** Un profil [rayon, hauteur] qu'on fait tourner : lampadaire, dôme, fontaine. */
  tour(nom: string, profil: [number, number][], c: string, x = 0, y = 0, z = 0, n = 20) { this.geo(nom, new LatheGeometry(profil.map(([a, b]) => new Vector2(a, b)), n), c, x, y, z) }
  plan(nom: string, l: number, h: number, c: string, x = 0, y = 0, z = 0, plus: Plus = {}, uv?: [u0: number, v0: number, u1: number, v1: number]) {
    const g = new PlaneGeometry(l, h)
    if (uv) { const t = g.getAttribute('uv'); for (let i = 0; i < 4; i++) t.setXY(i, uv[0] + (uv[2] - uv[0]) * t.getX(i), uv[1] + (uv[3] - uv[1]) * t.getY(i)) }
    this.geo(nom, g, c, x, y, z, plus, 'garde')
  }
  /** Un rond tourné vers les z positifs, pour une image. */
  disque(nom: string, r: number, c: string, x: number, y: number, z: number) { this.geo(nom, new CircleGeometry(r, 40), c, x, y, z, {}, 'garde') }
  /** Un mur épais percé de trous, le bas en y = 0, la face en z = 0. Une porte ouverte jusqu'au sol passe un peu dessous : son seuil ne se bat pas avec le trottoir. */
  mur(nom: string, l: number, h: number, p: number, c: string, trous: Trou[], x = 0, y = 0, z = 0, ombre?: [number, number]) {
    const sol = trous.some((t) => t.y <= 0) ? -0.05 : 0
    const s = new Shape([new Vector2(-l / 2, sol), new Vector2(l / 2, sol), new Vector2(l / 2, h), new Vector2(-l / 2, h)])
    for (const t of trous) { const q = new Path(), a = t.arc ?? 0, bas = t.y <= 0 ? t.y + sol : t.y; q.moveTo(t.x - t.l / 2, bas); q.lineTo(t.x + t.l / 2, bas); q.lineTo(t.x + t.l / 2, t.y + t.h - a); if (a) q.quadraticCurveTo(t.x, t.y + t.h + a, t.x - t.l / 2, t.y + t.h - a); else q.lineTo(t.x - t.l / 2, t.y + t.h); q.closePath(); s.holes.push(q) }
    const g = new ExtrudeGeometry(s, { depth: p, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -p); this.geo(nom, g, c, x, y, z, {}, 'auto', ombre)
  }
  finir(): { groupe: Group; triangles: number } {
    const groupe = new Group(); let triangles = 0; const base = matieres() as Record<string, MeshStandardMaterial>
    for (const [nom, l] of this.tas) {
      const g = mergeGeometries(l)!; triangles += g.getAttribute('position').count / 3
      const o = new Mesh(g, base[nom] ?? Atelier.autres.get(nom)); o.name = nom
      o.receiveShadow = true; o.castShadow = !this.sansOmbre.has(nom) && !Atelier.autres.has(nom); groupe.add(o)
    }
    this.tas.clear(); return { groupe, triangles }
  }
}
