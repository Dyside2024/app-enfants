import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

/*
 * Le grain des matières : UNE seule petite image grise pour toute l'app, calculée à l'ouverture (aucun fichier).
 * Ses quatre couches portent chacune une matière, donc une seule lecture suffit à l'affichage :
 * rouge = bois, vert = tissu, bleu = plâtre, pierre et sable, opacité = feuillage et herbe.
 */

const COTE = 512

/** Un bruit doux qui se répète sans couture. Le hasard est tiré d'avance : c'est bien plus rapide que des sinus. */
const HASARD = (() => {
  const t = new Float32Array(65536)
  let g = 20261226
  for (let i = 0; i < t.length; i++) t[i] = (g = (g * 48271) % 2147483647) / 2147483647
  return t
})()
function bruit(x: number, y: number, nx: number, ny: number, graine: number): number {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = x - i
  const v = y - j
  const fu = u * u * (3 - 2 * u)
  const fv = v * v * (3 - 2 * v)
  const [i0, i1] = [((i % nx) + nx) % nx, (((i + 1) % nx) + nx) % nx]
  const [j0, j1] = [(((j % ny) + ny) % ny) * 257 + graine * 7919, ((((j + 1) % ny) + ny) % ny) * 257 + graine * 7919]
  const a = HASARD[(i0 + j0) & 65535]
  const b = HASARD[(i1 + j0) & 65535]
  const c = HASARD[(i0 + j1) & 65535]
  const d = HASARD[(i1 + j1) & 65535]
  return a + (b - a) * fu + (c + (d - c) * fu - a - (b - a) * fu) * fv
}

const borne = (v: number) => Math.max(0, Math.min(255, v * 255))

/** Des petites feuilles qui se chevauchent : la plus proche du dessus l'emporte, claire au milieu. */
function feuillage(): Float32Array {
  const t = new Float32Array(COTE * COTE).fill(0.12)
  for (let n = 0; n < 1500; n++) {
    const h = (k: number) => HASARD[(n * 7 + k) & 65535]
    const [x, y, a, r] = [h(0) * COTE, h(1) * COTE, h(2) * 6.283, 11 + h(3) * 13]
    const [c, s, teinte] = [Math.cos(a), Math.sin(a), 0.3 + (n / 1500) * 0.36 + h(4) * 0.18]
    const b = Math.ceil(r)
    for (let dy = -b; dy <= b; dy++)
      for (let dx = -b; dx <= b; dx++) {
        const u = (dx * c + dy * s) / r
        const v = (-dx * s + dy * c) / (r * 0.5)
        const bord = Math.abs(v) - (1 - u * u)
        if (Math.abs(u) > 1 || bord > 0) continue
        const i = (((Math.round(y) + dy) % COTE) + COTE) % COTE
        const j = (((Math.round(x) + dx) % COTE) + COTE) % COTE
        // Une nervure au milieu, un bord plus sombre.
        t[i * COTE + j] = teinte + (Math.abs(v) < 0.1 ? 0.1 : 0) - Math.max(0, bord + 0.35) * 0.5 + u * 0.08
      }
  }
  return t
}

let image: DataTexture | null = null
export function imageGrain(): DataTexture {
  if (image) return image
  const d = new Uint8Array(COTE * COTE * 4)
  const feuilles = feuillage()
  for (let y = 0, o = 0; y < COTE; y++) {
    const v = y / COTE
    for (let x = 0; x < COTE; x++, o += 4) {
      const u = x / COTE
      const gros = bruit(u * 4, v * 4, 4, 4, 1)
      // Le bois : des veines longues qui ondulent, et des fibres très fines.
      const vague = bruit(u * 3, v * 7, 3, 7, 2)
      const veine = Math.sin((v * 9 + vague * 2.6) * 6.2832)
      const fibre = bruit(u * 10, v * 170, 10, 170, 3)
      d[o] = borne(0.5 + veine * 0.13 + (fibre - 0.5) * 0.5 + (gros - 0.5) * 0.2 - Math.max(0, bruit(u * 14, v * 128, 14, 128, 4) - 0.8) * 1.1)
      // Le tissu : des fils qui passent dessus, dessous.
      const [fx, fy] = [u * 64, v * 64]
      const croise = (Math.floor(fx) + Math.floor(fy)) % 2
      const [px, py] = [Math.abs((fx % 1) - 0.5), Math.abs((fy % 1) - 0.5)]
      d[o + 1] = borne(0.62 - (croise ? px * px * 1.5 + py * py * 0.5 : py * py * 1.5 + px * px * 0.5) + (croise ? 0.05 : -0.05) + (bruit(u * 150, v * 150, 150, 150, 5) - 0.5) * 0.3 + (gros - 0.5) * 0.14)
      // Le plâtre, la pierre, le sable : des grains de toutes les tailles.
      d[o + 2] = borne(0.5 + (bruit(u * 9, v * 9, 9, 9, 6) - 0.5) * 0.34 + (bruit(u * 38, v * 38, 38, 38, 7) - 0.5) * 0.36 + (bruit(u * 170, v * 170, 170, 170, 8) - 0.5) * 0.6)
      d[o + 3] = borne(feuilles[y * COTE + x])
    }
  }
  image = new DataTexture(d, COTE, COTE, RGBAFormat)
  image.wrapS = image.wrapT = RepeatWrapping
  image.magFilter = LinearFilter
  image.minFilter = LinearMipmapLinearFilter
  image.generateMipmaps = true
  image.anisotropy = 2
  image.needsUpdate = true
  return image
}
