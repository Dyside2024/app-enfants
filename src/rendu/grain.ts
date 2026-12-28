import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

/*
 * Le grain des matières : UNE seule image pour toute l'app, calculée à l'ouverture (aucun fichier).
 * Elle a six pages, une par sorte de surface (voir PAGES). Chaque point d'une page porte tout ce qu'il faut savoir :
 * rouge = la hauteur (aussi la nuance de couleur), vert et bleu = la pente (la carte de relief),
 * opacité = l'usure (plus c'est haut, plus c'est mat). Une seule lecture suffit donc pour la couleur, le relief et la brillance.
 */
export const PAGES = { bois: 0, tissu: 1, platre: 2, feuille: 3, pierre: 4, poil: 5 }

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
  // x et y ne sont jamais négatifs ici : un simple reste suffit.
  const i0 = i % nx
  const i1 = (i + 1) % nx
  const j0 = (j % ny) * 257 + graine * 7919
  const j1 = ((j + 1) % ny) * 257 + graine * 7919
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

/** Les petits trous ronds de la pierre, de toutes les tailles. */
function piqures(): Float32Array {
  const t = new Float32Array(COTE * COTE)
  for (let n = 0; n < 700; n++) {
    const h = (k: number) => HASARD[(n * 5 + k + 9000) & 65535]
    const [x, y, r] = [h(0) * COTE, h(1) * COTE, 1.4 + h(2) ** 5 * 8]
    const b = Math.ceil(r)
    for (let dy = -b; dy <= b; dy++)
      for (let dx = -b; dx <= b; dx++) {
        const i = ((Math.round(y) + dy + COTE) % COTE) * COTE + ((Math.round(x) + dx + COTE) % COTE)
        t[i] = Math.max(t[i], (1 - (dx * dx + dy * dy) / (r * r)) * (0.5 + h(3) * 0.5))
      }
  }
  return t
}

const N = 6
let image: DataArrayTexture | null = null
/** Comment chaque page se dessine ; (u, v) de 0 à 1. Rend la hauteur, puis l'usure. */
const POINTS: ((u: number, v: number, i: number) => [number, number])[] = [
  // Le bois : des veines longues qui se tordent autour de quelques nœuds, des fibres très fines, des pores creusés.
  (u, v) => {
    const vague = bruit(u * 3, v * 7, 3, 7, 2)
    const tord = bruit(u * 6 + vague * 1.5, v * 12, 6, 12, 9)
    const veine = Math.sin((v * 9 + vague * 2.6 + tord * 0.5) * 6.2832)
    const fibre = bruit(u * 10, v * 170, 10, 170, 3)
    const pore = Math.max(0, bruit(u * 14, v * 128, 14, 128, 4) - 0.78)
    return [0.52 + veine * 0.13 + (fibre - 0.5) * 0.46 + (vague - 0.5) * 0.18 - pore * 1.5, 0.5 - veine * 0.16 + pore * 2 + (tord - 0.5) * 0.5]
  },
  // Le tissu : des fils ronds qui passent dessus, dessous, jamais tout à fait pareils.
  (u, v) => {
    const [fx, fy] = [u * 64, v * 64]
    const croise = (Math.floor(fx) + Math.floor(fy)) % 2
    const [px, py] = [Math.abs((fx % 1) - 0.5), Math.abs((fy % 1) - 0.5)]
    const fil = croise ? px * px * 1.7 + py * py * 0.6 : py * py * 1.7 + px * px * 0.6
    const brin = bruit(u * 150, v * 150, 150, 150, 5) - 0.5
    const gros = bruit(u * 5, v * 5, 5, 5, 1) - 0.5
    return [0.66 - fil + (croise ? 0.05 : -0.05) + brin * 0.3 + gros * 0.16, 0.55 + fil * 0.8 + gros * 0.4]
  },
  // Le plâtre et le sable : des grains de toutes les tailles.
  (u, v) => {
    const [a, b, c] = [bruit(u * 9, v * 9, 9, 9, 6) - 0.5, bruit(u * 38 + 0.3, v * 38, 38, 38, 7) - 0.5, bruit(u * 170, v * 170, 170, 170, 8) - 0.5]
    return [0.5 + a * 0.34 + b * 0.36 + c * 0.6, 0.5 + a * 0.7 - b * 0.4]
  },
  (_u, _v, i) => [feuilles![i], 0.75 - feuilles![i] * 0.7],
  // La pierre : une peau piquée de petits trous, des taches, quelques fentes fines.
  (u, v, i) => {
    const [tx, ty] = [bruit(u * 5, v * 5, 5, 5, 12), bruit(u * 5, v * 5, 5, 5, 13)]
    const large = bruit(u * 6 + tx * 1.4, v * 6 + ty * 1.4, 6, 6, 14)
    const moyen = bruit(u * 22 + ty, v * 22 + tx, 22, 22, 15)
    const fin = bruit(u * 110, v * 110, 110, 110, 16)
    const trou = trous![i] * 0.22
    const fente = Math.max(0, 1 - Math.abs(bruit(u * 4 + tx, v * 4 + ty, 4, 4, 18) - 0.5) * 42)
    return [0.54 + (large - 0.5) * 0.4 + (moyen - 0.5) * 0.36 + (fin - 0.5) * 0.3 - trou * 1.9 - fente * 0.16, 0.5 + (large - 0.5) * 0.9 + trou * 1.5]
  },
  // Les cheveux et le pelage : des mèches souples et des poils fins.
  (u, v) => {
    const onde = bruit(u * 4, v * 5, 4, 5, 20)
    const meche = bruit(u * 5, v * 26 + onde * 2, 5, 26, 21)
    const poil = bruit(u * 9, v * 150 + onde * 2, 9, 150, 22)
    return [0.5 + (meche - 0.5) * 0.55 + (poil - 0.5) * 0.6, 0.62 - (meche - 0.5) * 0.7]
  },
]
let feuilles: Float32Array | null = null
let trous: Float32Array | null = null

export function imageGrain(): DataArrayTexture {
  if (image) return image
  const total = COTE * COTE
  const d = new Uint8Array(total * 4 * N)
  const haut = new Float32Array(total)
  feuilles = feuillage()
  trous = piqures()
  for (let p = 0; p < N; p++) {
    const base = p * total * 4
    for (let y = 0, i = 0; y < COTE; y++)
      for (let x = 0; x < COTE; x++, i++) {
        const [h, usure] = POINTS[p](x / COTE, y / COTE, i)
        haut[i] = h
        d[base + i * 4] = borne(h)
        d[base + i * 4 + 3] = borne(usure)
      }
    // La pente, d'un voisin à l'autre : c'est elle que la lumière accroche.
    for (let y = 0, i = 0; y < COTE; y++) {
      const [ligne, dessus, dessous] = [y * COTE, ((y + 1) % COTE) * COTE, ((y + COTE - 1) % COTE) * COTE]
      for (let x = 0; x < COTE; x++, i++) {
        d[base + i * 4 + 1] = borne(0.5 + (haut[ligne + ((x + 1) % COTE)] - haut[ligne + ((x + COTE - 1) % COTE)]) * 0.9)
        d[base + i * 4 + 2] = borne(0.5 + (haut[dessus + x] - haut[dessous + x]) * 0.9)
      }
    }
  }
  feuilles = trous = null
  image = new DataArrayTexture(d, COTE, COTE, N)
  image.format = RGBAFormat
  image.wrapS = image.wrapT = RepeatWrapping
  image.magFilter = LinearFilter
  image.minFilter = LinearMipmapLinearFilter
  image.generateMipmaps = true
  image.anisotropy = 4
  image.needsUpdate = true
  return image
}
