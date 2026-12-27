import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Quaternion, SRGBColorSpace, Vector3,
  type MeshStandardMaterial,
} from 'three'
import type { Eclairage } from './eclairage'

/*
 * Ce qui pousse : de vraies petites feuilles posées en cartes autour des boules d'un arbre, et des brins d'herbe en relief.
 * Une carte est un simple carré avec l'image d'un rameau découpé : très peu de triangles pour beaucoup de détails.
 * Le vent est calculé par la carte graphique (`VENT` dans eclairage.ts).
 */

const alea = (i: number) => {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453
  return s - Math.floor(s)
}

/** Un rameau de feuilles, en gris clair : la couleur vient de l'arbre. */
function peindreRameau(ctx: CanvasRenderingContext2D, cote: number) {
  const m = cote / 2
  const feuille = (x: number, y: number, a: number, r: number, ton: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    const g = ctx.createLinearGradient(0, -r * 0.45, 0, r * 0.45)
    g.addColorStop(0, `hsl(70 30% ${ton + 8}%)`)
    g.addColorStop(0.49, `hsl(80 26% ${ton}%)`)
    g.addColorStop(0.51, `hsl(100 26% ${ton - 12}%)`)
    g.addColorStop(1, `hsl(100 22% ${ton - 20}%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(r * 0.25, -r * 0.62, r * 0.8, -r * 0.42, r * 1.12, 0)
    ctx.bezierCurveTo(r * 0.8, r * 0.42, r * 0.25, r * 0.62, 0, 0)
    ctx.fill()
    ctx.strokeStyle = `hsl(75 40% ${ton + 12}%)`
    ctx.lineWidth = cote / 170
    ctx.beginPath()
    ctx.moveTo(r * 0.06, 0)
    ctx.lineTo(r * 0.95, 0)
    ctx.stroke()
    ctx.restore()
  }
  // Du dessous vers le dessus, de plus en plus clair.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996
    const d = Math.sqrt(1 - i / 26) * m * 0.62
    feuille(m + Math.cos(a) * d, m + Math.sin(a) * d, a + (alea(i) - 0.5) * 1.1, m * (0.34 + alea(i + 40) * 0.12), 66 + (i / 26) * 20 + alea(i + 80) * 8)
  }
}

let rameau: CanvasTexture | null = null
export function imageRameau(): CanvasTexture {
  if (rameau) return rameau
  const cote = 256
  const c = document.createElement('canvas')
  c.width = c.height = cote
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  peindreRameau(ctx, cote)
  // Autour des feuilles, la même couleur en transparent : sinon un liseré sombre apparaît de loin.
  const d = ctx.getImageData(0, 0, cote, cote)
  for (let i = 0; i < d.data.length; i += 4)
    if (d.data[i + 3] < 8) [d.data[i], d.data[i + 1], d.data[i + 2], d.data[i + 3]] = [196, 204, 178, 0]
  ctx.putImageData(d, 0, 0)
  rameau = new CanvasTexture(c)
  rameau.colorSpace = SRGBColorSpace
  rameau.minFilter = LinearMipmapLinearFilter
  rameau.anisotropy = 4
  rameau.premultiplyAlpha = false
  return rameau
}

export interface Boule {
  x: number
  y: number
  z: number
  r: number
  couleur: string
  /** Écrasement en hauteur (1 = ronde). */
  plat?: number
}

const q = new Quaternion()
const q2 = new Quaternion()
const n = new Vector3()
const bord = new Vector3()
const face = new Vector3(0, 0, 1)

/** Les cartes de feuilles posées sur des boules. `taille` : côté d'une carte ; `dense` : cartes par unité de surface. */
export function cartes(boules: Boule[], taille = 0.62, dense = 7, graine = 0): BufferGeometry {
  const [pos, nor, uv, col]: number[][] = [[], [], [], []]
  const c = new Color()
  const milieu = boules.reduce((t, b) => t.add(new Vector3(b.x, b.y, b.z)), new Vector3()).divideScalar(boules.length)
  const [bas, haut] = [Math.min(...boules.map((b) => b.y - b.r)), Math.max(...boules.map((b) => b.y + b.r))]
  boules.forEach((b, k) => {
    const nombre = Math.max(6, Math.round(b.r * b.r * 12.6 * dense))
    for (let i = 0; i < nombre; i++) {
      const g = graine * 31 + k * 97 + i
      // Des points bien répartis sur la boule.
      const y = 1 - ((i + 0.5) / nombre) * 2
      const [a, r] = [i * 2.39996 + k, Math.sqrt(1 - y * y)]
      n.set(Math.cos(a) * r, y, Math.sin(a) * r)
      const [x0, y0, z0] = [b.x + n.x * b.r * 0.97, b.y + n.y * b.r * 0.97 * (b.plat ?? 1), b.z + n.z * b.r * 0.97]
      // Caché dans une boule voisine : inutile.
      if (boules.some((o) => o !== b && Math.hypot(x0 - o.x, (y0 - o.y) / (o.plat ?? 1), z0 - o.z) < o.r * 0.82)) continue
      q.setFromUnitVectors(face, n)
      q2.setFromAxisAngle(face, alea(g) * 6.283)
      q.multiply(q2)
      q2.setFromAxisAngle(bord.set(1, 0, 0), (alea(g + 7) - 0.5) * 1.1)
      q.multiply(q2)
      const t = taille * (0.42 + alea(g + 3) * 0.2)
      // La lumière suit la forme de tout le feuillage, pas chaque petite carte.
      n.set(x0 - milieu.x, (y0 - milieu.y) * 1.2, z0 - milieu.z).normalize().multiplyScalar(0.62).addScaledVector(bord.set(Math.cos(a) * r, y, Math.sin(a) * r), 0.5).normalize()
      const ombre = 0.85 + 0.75 * ((y0 - bas) / (haut - bas))
      c.set(b.couleur).multiplyScalar(ombre * (0.92 + alea(g + 11) * 0.34))
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        bord.set(u * 2 - 1, v * 2 - 1, 0).multiplyScalar(t).applyQuaternion(q)
        pos.push(x0 + bord.x, y0 + bord.y, z0 + bord.z)
        nor.push(n.x, n.y, n.z)
        uv.push(u, v)
        col.push(c.r, c.g, c.b)
      }
    }
  })
  const g = new BufferGeometry()
  for (const [nom, l, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(nom, new BufferAttribute(new Float32Array(l), t))
  g.userData.feuilles = true
  return g
}
export const estFeuilles = (g: BufferGeometry) => !!g.userData.feuilles

export const matiereFeuilles = (e: Eclairage): MeshStandardMaterial =>
  e.matiere('feuilles', { map: imageRameau(), vertexColors: true, roughness: 0.75, side: DoubleSide, alphaTest: 0.5, alphaToCoverage: true })

/** Une touffe : quelques brins courbés, larges au pied. */
function touffe(brins: number, haut: number): BufferGeometry {
  const [pos, nor, col]: number[][] = [[], [], []]
  for (let k = 0; k < brins; k++) {
    const a = k * 2.39996
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    const d = 0.02 + alea(k) * 0.07
    const h = haut * (0.6 + alea(k + 5) * 0.55)
    const l = 0.016
    const [x, z] = [dx * d, dz * d]
    const [mx, mz] = [x + dx * h * 0.18, z + dz * h * 0.18]
    const [px, pz] = [x + dx * h * 0.55, z + dz * h * 0.55]
    const points = [[x - dz * l, 0, z + dx * l, 0.5], [x + dz * l, 0, z - dx * l, 0.5], [mx + dz * l * 0.7, h * 0.6, mz - dx * l * 0.7, 0.95], [mx - dz * l * 0.7, h * 0.6, mz + dx * l * 0.7, 0.95], [px, h, pz, 1.3]]
    for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) {
      const [px2, py, pz2, v] = points[i]
      pos.push(px2, py, pz2)
      nor.push(dx * 0.25, 0.94, dz * 0.25)
      col.push(v, v, v * 0.92)
    }
  }
  const g = new BufferGeometry()
  for (const [nom, t] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(nom, new BufferAttribute(new Float32Array(t), 3))
  return g
}

/**
 * De l'herbe partout où le sol est peint en vert. `toile` : l'image du sol, qui couvre `l` sur `p` unités.
 * `libre` : faux là où il ne faut rien planter.
 */
export function semerHerbe(e: Eclairage, toile: HTMLCanvasElement, l: number, p: number, libre: (x: number, z: number) => boolean, maximum = 6500): InstancedMesh | null {
  const px = 8
  const petit = document.createElement('canvas')
  petit.width = Math.round(l * px)
  petit.height = Math.round(p * px)
  const ctx = petit.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(toile, 0, 0, petit.width, petit.height)
  const d = ctx.getImageData(0, 0, petit.width, petit.height).data
  const lire = (x: number, z: number) => (Math.min(petit.height - 1, Math.floor(z * px)) * petit.width + Math.min(petit.width - 1, Math.floor(x * px))) * 4
  const vert = (x: number, z: number) => {
    if (x < 0 || z < 0 || x >= l || z >= p) return false
    const i = lire(x, z)
    // Un vert d'herbe, tirant sur le jaune : ni l'eau, ni les tapis de jeu.
    return d[i + 1] > d[i] + 14 && d[i] > d[i + 2] + 10
  }
  const ou: [number, number][] = []
  const pas = 0.17
  for (let z = pas / 2, r = 0; z < p; z += pas, r++)
    for (let x = pas / 2; x < l; x += pas) {
      const g = r * 977 + Math.round(x / pas)
      const [a, b] = [x + (alea(g) - 0.5) * pas * 1.7, z + (alea(g + 0.5) - 0.5) * pas * 1.7]
      if (vert(a, b) && vert(a + 0.09, b) && vert(a - 0.09, b) && vert(a, b + 0.09) && libre(a, b)) ou.push([a, b])
    }
  if (!ou.length) return null
  const saut = Math.max(1, ou.length / maximum)
  const nombre = Math.floor(ou.length / saut)
  const o = new InstancedMesh(touffe(6, 0.17), e.matiere('herbe', { vertexColors: true, roughness: 0.8, side: DoubleSide }), nombre)
  const [m, c] = [new Matrix4(), new Color()]
  const haut = new Vector3(0, 1, 0)
  for (let k = 0; k < nombre; k++) {
    const [x, z] = ou[Math.floor(k * saut)]
    const i = lire(x, z)
    const t = 0.75 + alea(k) * 0.6
    m.compose(n.set(x, 0, z), q.setFromAxisAngle(haut, alea(k + 0.3) * 6.283), bord.set(t, t * (0.8 + alea(k + 0.7) * 0.5), t))
    o.setMatrixAt(k, m)
    c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, SRGBColorSpace).multiplyScalar(0.62 + alea(k + 0.9) * 0.3)
    o.setColorAt(k, c)
  }
  o.receiveShadow = true
  o.userData.branche = true
  o.computeBoundingSphere()
  return o
}
