import { Color, Data3DTexture, LinearFilter, RGBAFormat, Vector3, type BufferGeometry } from 'three'

/*
 * La lumière qui rebondit. L'espace est découpé en petits cubes ; on y range les objets, puis on calcule une seule fois,
 * à l'ouverture et quand le jour change :
 *  - la place laissée à la lumière du ciel (sombre dans les coins et sous les meubles),
 *  - la couleur que les objets éclairés renvoient autour d'eux,
 *  - le soir, la lumière de chaque lampe, arrêtée par les murs.
 * La carte graphique n'a ensuite qu'une image à lire : c'est presque gratuit, même avec beaucoup de lampes.
 */

export interface Lampe {
  x: number
  y: number
  z: number
  /** De 0 (éteinte) à 1. */
  force: number
}
export interface Eclairement {
  /** D'où vient le soleil (ou la lune). */
  soleil: Vector3
  couleurSoleil: Color
  puissance: number
  couleurCiel: Color
  ciel: number
  lampes: Lampe[]
  couleurLampe: Color
  porteeLampe: number
}

/** Une pièce réduite à la boîte qui l'entoure, et sa couleur. */
export interface Boite {
  a: [number, number, number]
  b: [number, number, number]
  c: [number, number, number]
}
export const boitesDe = (pieces: BufferGeometry[]): Boite[] =>
  pieces.map((g) => {
    if (!g.boundingBox) g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const t = g.getAttribute('color')
    return { a: min.toArray(), b: max.toArray(), c: t ? [t.getX(0), t.getY(0), t.getZ(0)] : [0.6, 0.6, 0.6] }
  })

const c = new Color()

export class Volume {
  readonly min: Vector3
  readonly taille: Vector3
  readonly pas: number
  readonly image: Data3DTexture
  private n: [number, number, number]
  private plein: Float32Array
  private teinte: Float32Array
  /** La couleur du sol, case par case. */
  private sol: Float32Array
  private dernieres = new Map<string, { debut: [number, number, number]; fin: [number, number, number]; force: Float32Array }>()

  constructor(min: Vector3, max: Vector3, pas: number) {
    this.min = min
    this.pas = pas
    this.n = [Math.ceil((max.x - min.x) / pas), Math.ceil((max.y - min.y) / pas), Math.ceil((max.z - min.z) / pas)]
    const [a, b, d] = this.n
    this.taille = new Vector3(a, b, d).multiplyScalar(pas)
    this.plein = new Float32Array(a * b * d)
    this.teinte = new Float32Array(a * b * d * 3)
    this.sol = new Float32Array(a * d * 3).fill(0.3)
    this.image = new Data3DTexture(new Uint8Array(a * b * d * 4), a, b, d)
    this.image.format = RGBAFormat
    this.image.minFilter = this.image.magFilter = LinearFilter
    this.image.unpackAlignment = 1
  }

  /** Range des pièces dans les cases, décalées de (dx, dy, dz). */
  occuper(boites: Boite[], dx = 0, dy = 0, dz = 0) {
    const [nx, ny, nz] = this.n
    const { pas, min } = this
    for (const { a, b, c: [r, v, bl] } of boites) {
      const [x0, x1] = [(a[0] + dx - min.x) / pas, (b[0] + dx - min.x) / pas]
      const [y0, y1] = [(a[1] + dy - min.y) / pas, (b[1] + dy - min.y) / pas]
      const [z0, z1] = [(a[2] + dz - min.z) / pas, (b[2] + dz - min.z) / pas]
      for (let k = Math.max(0, Math.floor(z0)); k < Math.min(nz, z1); k++) {
        const pz = Math.min(k + 1, z1) - Math.max(k, z0)
        for (let j = Math.max(0, Math.floor(y0)); j < Math.min(ny, y1); j++) {
          const py = Math.min(j + 1, y1) - Math.max(j, y0)
          for (let i = Math.max(0, Math.floor(x0)); i < Math.min(nx, x1); i++) {
            const part = (Math.min(i + 1, x1) - Math.max(i, x0)) * py * pz
            if (part <= 0) continue
            const q = i + nx * (j + ny * k)
            const avant = this.plein[q]
            const somme = avant + part
            for (const [e, w] of [[0, r], [1, v], [2, bl]] as const) this.teinte[q * 3 + e] = (this.teinte[q * 3 + e] * avant + w * part) / somme
            this.plein[q] = Math.min(1, somme)
          }
        }
      }
    }
  }

  /** La couleur du sol, prise dans l'image qui le peint (`echelle` : points par unité ; `ox`, `oz` : coin de l'image). */
  peindreSol(toile: HTMLCanvasElement, large: number, profond: number, ox = 0, oz = 0) {
    const [nx, , nz] = this.n
    const petit = document.createElement('canvas')
    petit.width = nx
    petit.height = nz
    const ctx = petit.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(toile, (ox - this.min.x) / this.pas, (oz - this.min.z) / this.pas, large / this.pas, profond / this.pas)
    const d = ctx.getImageData(0, 0, nx, nz).data
    for (let i = 0; i < nx * nz; i++) {
      if (d[i * 4 + 3] < 128) continue
      c.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, 'srgb').toArray(this.sol, i * 3)
    }
  }
  /** Sous la neige, le sol renvoie une lumière blanche ; `couvert` : à l'abri. */
  enneigerSol(couvert: (x: number, z: number) => boolean) {
    const [nx, , nz] = this.n
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) if (!couvert(this.min.x + (i + 0.5) * this.pas, this.min.z + (k + 0.5) * this.pas)) this.sol.set([0.6, 0.65, 0.74], (i + nx * k) * 3)
  }
  /** Un sol d'une seule couleur. */
  teindreSol(couleur: string, [x0, z0, x1, z1]: readonly [number, number, number, number]) {
    const [nx, , nz] = this.n
    c.set(couleur)
    for (let k = Math.max(0, Math.floor((z0 - this.min.z) / this.pas)); k < Math.min(nz, (z1 - this.min.z) / this.pas); k++)
      for (let i = Math.max(0, Math.floor((x0 - this.min.x) / this.pas)); i < Math.min(nx, (x1 - this.min.x) / this.pas); i++) c.toArray(this.sol, (i + nx * k) * 3)
  }

  /** Moyenne avec les cases voisines, dans les trois sens. */
  private etaler(t: Float32Array, n: number, tours: number) {
    const [nx, ny, nz] = this.n
    const tampon = new Float32Array(Math.max(nx, ny, nz) + 2)
    const sens: [number, number, number, number][] = [[1, nx, ny, nz], [nx, ny, nx, nz], [nx * ny, nz, nx, ny]]
    for (let k = 0; k < tours; k++)
      for (const [saut, long] of sens) {
        const total = nx * ny * nz
        for (let e = 0; e < n; e++)
          for (let d = 0; d < total; d++) {
            // `d` est le début d'une rangée : sa coordonnée dans ce sens vaut zéro.
            if (Math.floor(d / saut) % long) {
              d += saut * (long - 1) - 1
              continue
            }
            for (let i = 0; i < long; i++) tampon[i + 1] = t[(d + i * saut) * n + e]
            tampon[0] = tampon[1]
            tampon[long + 1] = tampon[long]
            for (let i = 0; i < long; i++) t[(d + i * saut) * n + e] = (tampon[i] + tampon[i + 1] * 2 + tampon[i + 2]) * 0.25
          }
      }
  }

  /** Reste-t-il de la lumière entre deux points ? 1 = rien ne gêne. */
  private passe(x: number, y: number, z: number, dx: number, dy: number, dz: number, longueur: number): number {
    const [nx, ny, nz] = this.n
    let reste = 1
    for (let s = 1.6; s < longueur - 1.2; s += 1.1) {
      const [i, j, k] = [Math.floor(x + dx * s), Math.floor(y + dy * s), Math.floor(z + dz * s)]
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) break
      reste *= 1 - Math.min(1, this.plein[i + nx * (j + ny * k)] * 1.5)
      if (reste < 0.03) return 0
    }
    return reste
  }

  /** La lumière d'une lampe dans toutes les cases autour d'elle. Gardée : l'allumer ou l'éteindre est immédiat. */
  private rayonner(l: Lampe, portee: number) {
    const cle = `${l.x} ${l.y} ${l.z}`
    const deja = this.dernieres.get(cle)
    if (deja) return deja
    const [nx, ny, nz] = this.n
    const { pas, min } = this
    const [cx, cy, cz] = [(l.x - min.x) / pas, (l.y - min.y) / pas, (l.z - min.z) / pas]
    const r = portee / pas
    const debut: [number, number, number] = [Math.max(0, Math.floor(cx - r)), Math.max(0, Math.floor(cy - r)), Math.max(0, Math.floor(cz - r))]
    const fin: [number, number, number] = [Math.min(nx, Math.ceil(cx + r)), Math.min(ny, Math.ceil(cy + r)), Math.min(nz, Math.ceil(cz + r))]
    const force = new Float32Array((fin[0] - debut[0]) * (fin[1] - debut[1]) * (fin[2] - debut[2]))
    let o = 0
    for (let k = debut[2]; k < fin[2]; k++)
      for (let j = debut[1]; j < fin[1]; j++)
        for (let i = debut[0]; i < fin[0]; i++, o++) {
          const [dx, dy, dz] = [cx - i - 0.5, cy - j - 0.5, cz - k - 0.5]
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
          if (d >= r) continue
          const q = 1 - (d / r) ** 2
          const m = d * pas
          force[o] = (q * q * this.passe(i + 0.5, j + 0.5, k + 0.5, dx / d, dy / d, dz / d, d)) / (0.55 + m * m * 0.3)
        }
    const f = { debut, fin, force }
    this.dernieres.set(cle, f)
    return f
  }

  calculer(e: Eclairement) {
    const [nx, ny, nz] = this.n
    const total = nx * ny * nz
    // La place laissée à la lumière.
    const ouvert = new Float32Array(total)
    for (let i = 0; i < total; i++) ouvert[i] = this.plein[i]
    this.etaler(ouvert, 1, 2)

    // Ce que chaque surface éclairée renvoie.
    const rebond = new Float32Array(total * 3)
    const { soleil: s, couleurSoleil: cs, puissance, couleurCiel: cc, ciel } = e
    for (let k = 0, q = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++, q++) {
          const p = this.plein[q]
          const auSol = j === 0 && p < 0.5
          if (p < 0.12 && !auSol) continue
          const direct = this.passe(i + 0.5, j + 0.5, k + 0.5, s.x, s.y, s.z, 40) * puissance
          const [t, r] = auSol ? [this.sol, (i + nx * k) * 3] : [this.teinte, q * 3]
          const part = auSol ? 0.8 : Math.min(1, p * 1.4)
          rebond[q * 3] = t[r] * (cs.r * direct + cc.r * ciel) * part
          rebond[q * 3 + 1] = t[r + 1] * (cs.g * direct + cc.g * ciel) * part
          rebond[q * 3 + 2] = t[r + 2] * (cs.b * direct + cc.b * ciel) * part
        }
    this.etaler(rebond, 3, 4)

    // Les lampes.
    if (e.lampes.some((l) => l.force > 0)) {
      const feu = new Float32Array(total)
      for (const l of e.lampes) {
        if (l.force <= 0) continue
        const { debut, fin, force } = this.rayonner(l, e.porteeLampe)
        let o = 0
        for (let k = debut[2]; k < fin[2]; k++)
          for (let j = debut[1]; j < fin[1]; j++) for (let i = debut[0]; i < fin[0]; i++, o++) feu[i + nx * (j + ny * k)] += force[o] * l.force
      }
      this.etaler(feu, 1, 1)
      for (let q = 0; q < total; q++) {
        rebond[q * 3] += feu[q] * e.couleurLampe.r
        rebond[q * 3 + 1] += feu[q] * e.couleurLampe.g
        rebond[q * 3 + 2] += feu[q] * e.couleurLampe.b
      }
    }

    // Racine carrée : les ombres gardent des dégradés fins.
    const d = this.image.image.data as unknown as Uint8Array
    for (let q = 0; q < total; q++) {
      d[q * 4] = Math.min(255, Math.sqrt(rebond[q * 3] * 0.5) * 255)
      d[q * 4 + 1] = Math.min(255, Math.sqrt(rebond[q * 3 + 1] * 0.5) * 255)
      d[q * 4 + 2] = Math.min(255, Math.sqrt(rebond[q * 3 + 2] * 0.5) * 255)
      d[q * 4 + 3] = (1 - Math.min(1, ouvert[q] * 1.05)) * 255
    }
    this.image.needsUpdate = true
  }

  liberer() {
    this.image.dispose()
  }
}
