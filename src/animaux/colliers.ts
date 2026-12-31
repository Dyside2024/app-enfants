import { BufferAttribute, CatmullRomCurve3, Color, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { anneau, boule, cone, etoile, perle, serie } from '../appartement/personnages/formes'
import { habiller } from '../rendu/matieres'
import type { Dessin } from './animaux'
import { COLLIERS } from './dessinsColliers'

/*
 * Les colliers des animaux. Chacun épouse le cou de l'animal : on cherche la vraie peau tout autour.
 * Six couleurs sont offertes dès le départ ; les autres se gagnent avec des quêtes (etat.ts).
 */

/** L'épaisseur du collier, et ce qui pend devant, dessiné autour de (0, 0, 0) : une unité = l'épaisseur du collier. */
interface Forme {
  epais?: number
  bijou: () => BufferGeometry[]
}
const or = (...g: BufferGeometry[]) => g.map((q) => habiller(q, 'or'))
const cuir = (...g: BufferGeometry[]) => g.map((q) => habiller(q, 'cuir'))
const medaille = () => or(boule('#ffc531', 0, -1.9, 0.5, [1.45, 1.45, 0.5]))
const fleur = (c: string, x: number, y: number, z: number, r: number) => [...serie(5, (i) => boule(c, x + Math.sin(i * 1.257) * r, y + Math.cos(i * 1.257) * r, z, [r * 0.72, r * 0.72, r * 0.4])), boule('#ffd84d', x, y, z + r * 0.35, r * 0.5)]

const FORMES: Record<string, Forme> = {
  grelot: { epais: 1.25, bijou: () => or(boule('#ffc531', 0, -2.6, 0.9, 2.1), boule('#7a4c14', 0, -3.6, 2.4, [1.1, 0.35, 0.6]), anneau('#e8a81c', 2.02, 0.22, { y: -2.5, z: 0.9, rx: Math.PI / 2 })) },
  foulard: { epais: 1.15, bijou: () => cuir(cone('#e0342f', 3.5, 5, { y: -2.6, z: 0.5, rx: Math.PI + 0.12, t: [1, 1, 0.2] }), ...[[-1.2, -1.5], [1.2, -1.5], [0, -2.9]].map(([x, y]) => boule('#ffffff', x, y, 1.25, [0.42, 0.42, 0.2]))) },
  coeur: { bijou: () => cuir(...[-1, 1].map((s) => boule('#ef3f6f', s * 0.95, -2, 0.7, [1.25, 1.2, 0.6])), cone('#ef3f6f', 2, 2.7, { y: -3.5, z: 0.7, rx: Math.PI, t: [1, 1, 0.3] })) },
  perles: { epais: 1.3, bijou: () => [] },
  fleurs: { epais: 0.8, bijou: () => cuir(...fleur('#ff7fb0', 0, -1.6, 1.2, 1.35), ...fleur('#ffffff', -3, -0.7, 0.4, 1.1), ...fleur('#c79bff', 3, -0.7, 0.4, 1.1)) },
  noeud: { bijou: () => cuir(...[-1, 1].map((s) => cone('#2f7fe0', 1.8, 3, { x: s * 1.9, y: -1.1, z: 1, rz: s * Math.PI / 2, t: [1, 1, 0.5] })), boule('#ffc531', 0, -1.1, 1.2, [0.85, 0.95, 0.8]), ...[-1, 1].flatMap((s) => [-0.6, 0.6].map((d) => boule('#ffffff', s * 2.4, -1.1 + d, 1.8, [0.32, 0.32, 0.2])))) },
  etoiles: { epais: 1.2, bijou: () => or(etoile('#ffc531', 2.5, { y: -2.5, z: 0.9 }), etoile('#ffe08a', 1.1, { x: -3, y: -0.4, z: 0.7 }), etoile('#ffe08a', 1.1, { x: 3, y: -0.4, z: 0.7 })) },
  royal: { epais: 1.35, bijou: () => [...or(boule('#ffc531', 0, -2.4, 0.6, [2.1, 2.4, 0.7])), ...[habiller(boule('#e0204f', 0, -2.4, 1.2, [1.35, 1.6, 0.7]), 'oeil')]] },
}

export function formeCollier(id: string, { f, cou }: Dessin): BufferGeometry[] {
  const c = { ...(COLLIERS[id] ?? COLLIERS.rouge), ...(FORMES[id] ?? { bijou: medaille }) }
  const { y, z, penche, boule: gros } = cou
  const l = cou.l * (c.epais ?? 1)
  const o = new Vector3(0, y, z)
  const axe = new Vector3(1, 0, 0)
  const pts = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2
    const d = new Vector3(Math.sin(a), 0, Math.cos(a)).applyAxisAngle(axe, penche)
    return f.sortir(o, d).addScaledVector(d, l * 0.35)
  })
  for (let r = 0; r < 3; r++) {
    const q = pts.map((p) => p.clone())
    pts.forEach((p, i) => p.addScaledVector(q[(i + 39) % 40], 0.5).addScaledVector(q[(i + 1) % 40], 0.5).multiplyScalar(0.5))
  }
  const courbe = new CatmullRomCurve3(pts, true)
  const pieces: BufferGeometry[] = []
  if (c.perles) for (let i = 0; i < c.perles; i++) pieces.push(habiller(perle(c.couleurs[i % c.couleurs.length], ...(courbe.getPointAt(i / c.perles).toArray() as [number, number, number]), l * 1.05), id === 'royal' ? 'or' : 'laque'))
  else {
    const g = new TubeGeometry(courbe, 40, l, 7, true).toNonIndexed()
    g.deleteAttribute('uv')
    const [n, t, k] = [g.getAttribute('position').count, new Color(c.couleurs[0]), new Float32Array(g.getAttribute('position').count * 3)]
    for (let i = 0; i < n; i++) t.toArray(k, i * 3)
    g.setAttribute('color', new BufferAttribute(k, 3))
    pieces.push(habiller(g, 'cuir'))
  }
  // Le bijou pend devant, juste sous le collier, et jamais dans la peau.
  const devant = pts[0].clone()
  const bas = f.sortir(new Vector3(0, devant.y - l * 2.2, z), new Vector3(0, 0, 1))
  const pz = penche < 0.7 ? Math.max(devant.z, bas.z) : devant.z
  for (const g of c.bijou()) pieces.push(g.scale(l, l, l).rotateX(penche < 0.7 ? 0 : -penche * 0.35).translate(0, devant.y, pz + l * (gros ? 0.6 : 0.3)))
  return pieces
}
