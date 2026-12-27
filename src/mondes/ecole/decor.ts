import type { CanvasTexture } from 'three'
import { bille, boite, tube, type Pieces } from '../../appartement/decor/formes'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import { alea, pave, serie } from '../decor/nature'

/* L'école : une vraie école de Paris du temps de Jules Ferry, en briques et en pierre, avec sa cour et une classe ouverte. */

export const LARGE = 29
export const PROFOND = 19
/** La classe : son coin en haut à droite. */
export const CLASSE = { x0: 18.8, x1: 28.8, z1: 9.2 }
export const TABLEAU = { x: 23.5, y: 1.82, l: 5, h: 1.75, z: 0.2 }
export const HAUT_FACADE = 5.9
const [PIERRE, BRIQUE, ZINC] = ['#efe3cb', '#c9714f', '#7c8a99']

export function peindreSol(ctx: CanvasRenderingContext2D) {
  const fond = ctx.createLinearGradient(0, 0, 0, PROFOND)
  fond.addColorStop(0, '#b9b3aa')
  fond.addColorStop(1, '#c4beb4')
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, LARGE, PROFOND)
  // Le bitume : des grains et de vieilles réparations.
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? '#0000000d' : '#ffffff1c'
    ctx.fillRect(alea(i) * LARGE, alea(i + 5000) * PROFOND, 0.05 + alea(i + 9) * 0.05, 0.05)
  }
  ctx.fillStyle = '#a7a198'
  for (const [x, z, l, p] of [[1.4, 15.2, 2.4, 1.2], [16.6, 10.4, 1.5, 2], [22.5, 16.5, 2.4, 0.9]]) ctx.fillRect(x, z, l, p)
  // Le terrain de ballon
  ctx.strokeStyle = '#ffffffd0'
  ctx.lineWidth = 0.09
  ctx.strokeRect(20.6, 11.4, 7.9, 6.4)
  ctx.beginPath()
  ctx.arc(28.5, 14.6, 2.6, Math.PI / 2, (Math.PI * 3) / 2)
  ctx.moveTo(23.4, 13.8)
  ctx.lineTo(23.4, 15.4)
  ctx.stroke()
  // Un soleil et des ronds de couleur peints par les enfants
  ;['#f2c14e', '#e8745a', '#5fae9a', '#6f8fd8'].forEach((c, i) => {
    ctx.strokeStyle = c + 'cc'
    ctx.lineWidth = 0.13
    ctx.beginPath()
    ctx.arc(7.6, 4.6, 0.45 + i * 0.3, 0, 7)
    ctx.stroke()
  })
  // Une chenille de l'alphabet, qui serpente
  'ABCDEFGHIJKLM'.split('').forEach((l, i) => {
    const [x, z] = [1.6 + i * 0.62, 17.2 + Math.sin(i * 0.8) * 0.3]
    ctx.fillStyle = ['#e8483f', '#f0803c', '#f2c14e', '#5fae6f', '#3a8ee6', '#8e6cef'][i % 6] + 'd0'
    ctx.beginPath()
    ctx.arc(x, z, 0.36, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 0.42px "Avenir Next", Nunito, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(l, x, z + 0.03)
  })
  // Les grilles rondes au pied des arbres
  for (const [x, z] of ARBRES) {
    ctx.fillStyle = '#6f6257'
    ctx.beginPath()
    ctx.arc(x, z, 0.95, 0, 7)
    ctx.fill()
    ctx.strokeStyle = '#4d463f'
    ctx.lineWidth = 0.06
    for (const r of [0.5, 0.72, 0.95]) {
      ctx.beginPath()
      ctx.arc(x, z, r, 0, 7)
      ctx.stroke()
    }
  }
  // Le parquet de la classe, en point de Hongrie
  const { x0, x1, z1 } = CLASSE
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, 0, x1 - x0, z1)
  ctx.clip()
  ctx.fillStyle = '#c4935f'
  ctx.fillRect(x0, 0, x1 - x0, z1)
  for (let i = -1; i < 14; i++)
    for (let j = -2; j < 40; j++) {
      const [x, z, s] = [x0 + i * 0.8, j * 0.26, i % 2 ? 1 : -1]
      ctx.fillStyle = ['#c79a68', '#b98a58', '#cfa473', '#bd9060'][Math.floor(alea(i * 41 + j) * 4)]
      ctx.beginPath()
      ctx.moveTo(x, z)
      ctx.lineTo(x + 0.8, z + s * 0.5)
      ctx.lineTo(x + 0.8, z + s * 0.5 + 0.245)
      ctx.lineTo(x, z + 0.245)
      ctx.fill()
      // Les veines du bois, et le chant éclairé de chaque lame
      for (let k = 0; k < 4; k++) {
        const [a, b] = [0.03 + alea(i * 17 + j * 5 + k) * 0.19, alea(i + j * 3 + k * 7) * 0.5]
        ctx.strokeStyle = k % 2 ? '#7a4d2430' : '#fff0d022'
        ctx.lineWidth = 0.014
        ctx.beginPath()
        ctx.moveTo(x + b * 0.8, z + s * b * 0.5 + a)
        ctx.lineTo(x + (b + 0.5) * 0.8, z + s * (b + 0.5) * 0.5 + a)
        ctx.stroke()
      }
      ctx.strokeStyle = '#ffe9c833'
      ctx.lineWidth = 0.02
      ctx.beginPath()
      ctx.moveTo(x, z + 0.02)
      ctx.lineTo(x + 0.8, z + s * 0.5 + 0.02)
      ctx.stroke()
    }
  const ombre = ctx.createLinearGradient(0, 0, 0, 1)
  ombre.addColorStop(0, '#3a221266')
  ombre.addColorStop(1, '#3a221200')
  ctx.fillStyle = ombre
  ctx.fillRect(x0, 0, x1 - x0, 1)
  ctx.restore()
  // L'ombre au pied de la façade
  const pied = ctx.createLinearGradient(0, 0, 0, 1.1)
  pied.addColorStop(0, '#2b1c1480')
  pied.addColorStop(1, '#2b1c1400')
  ctx.fillStyle = pied
  ctx.fillRect(0, 0, x0, 1.1)
}

export const ARBRES: [number, number][] = [[5, 8], [16, 14.6], [24.6, 10.9]]

/** La façade peinte : briques, chaînes de pierre, grandes fenêtres, l'horloge et le nom de l'école. */
export function imageFacade(): CanvasTexture {
  const px = 74
  return imagePeinte(LARGE * px, Math.round(HAUT_FACADE * px), (ctx) => {
    ctx.scale(px, px)
    const H = HAUT_FACADE
    const y = (haut: number) => H - haut
    ctx.fillStyle = '#b9654a'
    ctx.fillRect(0, 0, LARGE, H)
    for (let j = 0; j < H / 0.12; j++)
      for (let i = -1; i < LARGE / 0.3; i++) {
        ctx.fillStyle = [BRIQUE, '#d07b58', '#bf6848', '#d58562', '#c46d4d'][Math.floor(alea(i * 7 + j * 131) * 5)]
        ctx.fillRect(i * 0.3 + (j % 2) * 0.15, j * 0.12, 0.28, 0.104)
      }
    const pierre = (x: number, haut: number, l: number, h: number, c = PIERRE) => {
      ctx.fillStyle = c
      ctx.fillRect(x, y(haut), l, h)
      ctx.fillStyle = '#00000014'
      ctx.fillRect(x, y(haut) + h - 0.04, l, 0.04)
    }
    // Soubassement, bandeau et corniche
    pierre(0, 0.62, LARGE, 0.62, '#ddd0b7')
    ctx.strokeStyle = '#0000001c'
    ctx.lineWidth = 0.03
    for (let x = 0.9; x < LARGE; x += 0.9) ctx.strokeRect(x, y(0.62), 0.9, 0.62)
    pierre(0, 3.55, LARGE, 0.62)
    pierre(0, H, LARGE, 0.34)
    // Les chaînes de pierre
    for (const x of [0, 6.6, 8.35, 12.0, 13.75, 18.5, 28.55])
      for (let h = 0.62; h < H; h += 0.24) {
        const l = Math.round(h / 0.24) % 2 ? 0.44 : 0.3
        ctx.fillStyle = Math.round(h / 0.24) % 2 ? '#f3e9d5' : '#e8dabf'
        ctx.fillRect(x + (0.44 - l) / 2, y(h + 0.225), l, 0.225)
      }
    const fenetre = (x: number, bas: number, l: number, h: number, arc: boolean) => {
      const sommet = y(bas + h)
      const forme = (m: number) => {
        ctx.beginPath()
        ctx.moveTo(x - l / 2 - m, y(bas - m))
        ctx.lineTo(x - l / 2 - m, sommet)
        if (arc) ctx.quadraticCurveTo(x, sommet - 0.42 - m * 1.6, x + l / 2 + m, sommet)
        else {
          ctx.lineTo(x - l / 2 - m, sommet - m)
          ctx.lineTo(x + l / 2 + m, sommet - m)
        }
        ctx.lineTo(x + l / 2 + m, y(bas - m))
        ctx.closePath()
      }
      ctx.fillStyle = PIERRE
      forme(0.16)
      ctx.fill()
      ctx.save()
      forme(0)
      ctx.clip()
      const g = ctx.createLinearGradient(x - l / 2, sommet, x + l / 2, y(bas))
      ;[[0, '#6d9cb8'], [0.45, '#a9d2e6'], [0.55, '#d6eef7'], [1, '#7fb0ca']].forEach(([k, c]) => g.addColorStop(k as number, c as string))
      ctx.fillStyle = g
      ctx.fillRect(x - l / 2, sommet - 0.5, l, h + 0.5)
      ctx.fillStyle = '#fbf7ee'
      for (const k of [0, 0.5, 1]) ctx.fillRect(x - l / 2 + k * l - 0.045, sommet - 0.5, 0.09, h + 0.5)
      for (let q = 0; q <= 3; q++) ctx.fillRect(x - l / 2, sommet + (q * h) / 3 - 0.035, l, 0.07)
      ctx.restore()
      // Des dessins d'enfants collés aux carreaux
      if (alea(x * 3 + bas) > 0.35) {
        ctx.fillStyle = ['#f2c14e', '#e85d9e', '#5fae6f', '#8e6cef'][Math.floor(alea(x + 2) * 4)]
        ctx.beginPath()
        ctx.arc(x - l * 0.24, y(bas + 0.32), 0.15, 0, 7)
        ctx.arc(x + l * 0.24, y(bas + 0.5), 0.13, 0, 7)
        ctx.fill()
      }
    }
    for (const x of [1.7, 3.5, 5.3, 7.7, 14.95, 16.9]) fenetre(x, 0.95, 1.12, 1.55, true)
    for (const x of [1.7, 3.5, 5.3, 7.7, 14.95, 16.9, 20.2, 22.1, 24, 25.9, 27.6]) fenetre(x, 3.95, 1.12, 1.2, false)
    // La porte
    ctx.fillStyle = PIERRE
    ctx.fillRect(9.05, y(2.95), 2.5, 2.95)
    ctx.fillStyle = '#e2d3b4'
    for (const x of [9.05, 11.2]) ctx.fillRect(x, y(2.95), 0.35, 2.95)
    ctx.fillStyle = '#2f6b5a'
    ctx.fillRect(9.5, y(2.3), 1.6, 2.3)
    ctx.fillStyle = '#3d8571'
    for (const x of [9.62, 10.38]) for (const [b, h] of [[0.2, 0.75], [1.15, 0.95]]) ctx.fillRect(x, y(b + h), 0.6, h)
    ctx.fillStyle = '#a9d2e6'
    ctx.fillRect(9.5, y(2.72), 1.6, 0.36)
    ctx.fillStyle = '#e8c766'
    ctx.beginPath()
    ctx.arc(10.24, y(1.05), 0.05, 0, 7)
    ctx.arc(10.36, y(1.05), 0.05, 0, 7)
    ctx.fill()
    // Le nom et la devise
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#5b4a3d'
    ctx.font = '800 0.42px "Avenir Next", Nunito, Georgia, serif'
    ctx.fillText('É C O L E', 10.3, y(3.22))
    ctx.font = '700 0.25px "Avenir Next", Nunito, Georgia, serif'
    ctx.fillText('LIBERTÉ · ÉGALITÉ · FRATERNITÉ', 4, y(3.23))
    ctx.fillText('LIBERTÉ · ÉGALITÉ · FRATERNITÉ', 16.1, y(3.23))
    // L'horloge, dans son fronton
    ctx.fillStyle = PIERRE
    ctx.beginPath()
    ctx.moveTo(8.7, y(3.6))
    ctx.lineTo(8.7, y(5.1))
    ctx.quadraticCurveTo(10.3, y(6.5), 11.9, y(5.1))
    ctx.lineTo(11.9, y(3.6))
    ctx.fill()
    ctx.fillStyle = '#5b4a3d'
    ctx.beginPath()
    ctx.arc(10.3, y(4.6), 0.72, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#fffaf0'
    ctx.beginPath()
    ctx.arc(10.3, y(4.6), 0.63, 0, 7)
    ctx.fill()
    const d = new Date()
    ctx.strokeStyle = '#3a2f28'
    ctx.lineCap = 'round'
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      ctx.lineWidth = i % 3 ? 0.03 : 0.06
      ctx.beginPath()
      ctx.moveTo(10.3 + Math.sin(a) * 0.5, y(4.6) - Math.cos(a) * 0.5)
      ctx.lineTo(10.3 + Math.sin(a) * 0.57, y(4.6) - Math.cos(a) * 0.57)
      ctx.stroke()
    }
    for (const [a, l, e] of [[((d.getHours() % 12) + d.getMinutes() / 60) / 12, 0.3, 0.08], [d.getMinutes() / 60, 0.46, 0.05]]) {
      ctx.lineWidth = e
      ctx.beginPath()
      ctx.moveTo(10.3, y(4.6))
      ctx.lineTo(10.3 + Math.sin(a * Math.PI * 2) * l, y(4.6) - Math.cos(a * Math.PI * 2) * l)
      ctx.stroke()
    }
    // Le mur de la classe, vu de l'intérieur
    const { x0, x1 } = CLASSE
    ctx.fillStyle = '#f6eedb'
    ctx.fillRect(x0, y(3.05), x1 - x0, 3.05)
    ctx.fillStyle = '#9cc4b2'
    ctx.fillRect(x0, y(0.85), x1 - x0, 0.85)
    ctx.fillStyle = '#c98d52'
    ctx.fillRect(x0, y(0.9), x1 - x0, 0.06)
    // La carte de France
    const [fx, fy] = [27.35, y(2)]
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(fx - 0.72, fy - 0.78, 1.44, 1.56)
    ctx.fillStyle = '#bfe0ef'
    ctx.fillRect(fx - 0.66, fy - 0.72, 1.32, 1.44)
    ctx.fillStyle = '#8dc07a'
    ctx.beginPath()
    ;[[0.08, -0.6], [0.3, -0.42], [0.55, -0.3], [0.47, 0], [0.36, 0.06], [0.44, 0.38], [0.28, 0.46], [0.05, 0.42], [0, 0.58], [-0.36, 0.48], [-0.28, 0.1], [-0.33, -0.1], [-0.6, -0.2], [-0.56, -0.3], [-0.26, -0.28], [-0.24, -0.42], [-0.08, -0.38]].forEach(([a, b], i) => (i ? ctx.lineTo(fx + a, fy + b) : ctx.moveTo(fx + a, fy + b)))
    ctx.fill()
    ctx.fillStyle = '#e8483f'
    ctx.beginPath()
    ctx.arc(fx + 0.06, fy - 0.27, 0.06, 0, 7)
    ctx.fill()
    // Les chiffres et des dessins, à gauche du tableau
    ;[1, 2, 3, 4, 5, 6].forEach((n, i) => {
      const [cx, cy] = [19.35 + (i % 3) * 0.48, y(2.35) + Math.floor(i / 3) * 0.55]
      ctx.fillStyle = ['#e8483f', '#f0803c', '#ffc531', '#2fb380', '#3a8ee6', '#8e6cef'][i]
      ctx.beginPath()
      ctx.roundRect(cx - 0.2, cy - 0.22, 0.4, 0.46, 0.07)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = '800 0.36px "Avenir Next", Nunito, sans-serif'
      ctx.fillText(String(n), cx, cy + 0.03)
    })
  })
}

// ---------- Les meubles de la classe ----------
const [BOIS, PIED, METAL] = ['#d6a566', '#4a6b8c', '#aab1bd']
/** Un pupitre et sa chaise ; l'élève regarde vers le tableau. */
export const pupitre = (c = '#4b9bd6'): Pieces => [
  boite(1.1, 0.07, 0.6, BOIS, 0, 0.62, 0, { rx: 0.06 }), pave(1, 0.14, 0.5, '#c08f52', 0, 0.48, 0), ...[-1, 1].flatMap((s) => [pave(0.06, 0.6, 0.06, PIED, s * 0.46, 0, -0.2), pave(0.06, 0.6, 0.06, PIED, s * 0.46, 0, 0.2)]),
  boite(0.46, 0.06, 0.42, c, 0, 0.38, 0.72), boite(0.46, 0.34, 0.06, c, 0, 0.5, 0.93, { rx: 0.1 }), ...[-1, 1].flatMap((s) => [pave(0.045, 0.38, 0.045, METAL, s * 0.18, 0, 0.55), pave(0.045, 0.5, 0.045, METAL, s * 0.18, 0, 0.9)]),
]
export const affaires = (i: number): Pieces => [
  boite(0.32, 0.025, 0.24, ['#fffaf0', '#bfe0fb', '#ffe1ea'][i % 3], -0.12, 0.685, 0.02, { ry: 0.1 }, 0.008), pave(0.02, 0.02, 0.2, ['#e8483f', '#2fb380', '#8e6cef'][i % 3], 0.2, 0.69, 0.02, { ry: 0.4 }), boite(0.26, 0.07, 0.09, ['#e85d9e', '#ffc531', '#3a8ee6'][i % 3], 0.3, 0.68, -0.16, {}, 0.03),
]
export const bureau = (): Pieces => [
  boite(1.9, 0.08, 0.8, '#b9793f', 0, 0.78, 0), boite(0.5, 0.74, 0.7, '#a5682f', -0.62, 0.02, 0), boite(0.5, 0.74, 0.7, '#a5682f', 0.62, 0.02, 0), pave(0.9, 0.5, 0.04, '#a5682f', 0, 0.26, -0.3),
  // Le pied du globe (il tourne : voir vie.ts), une pomme et des cahiers
  tube(0.09, 0.13, 0.04, '#8a5a36', 0.62, 0.86, 0), tube(0.018, 0.018, 0.1, '#c9a24a', 0.62, 0.89, 0), ...serie(4, (i) => boite(0.42, 0.045, 0.32, ['#e8483f', '#3a8ee6', '#ffc531', '#2fb380'][i], -0.55, 0.86 + i * 0.045, 0.02, { ry: i * 0.12 }, 0.01)), bille('#d8402f', 0.05, 0.93, 0.12, 0.08), pave(0.015, 0.07, 0.015, '#6b4a2e', 0.05, 1, 0.12),
]
/** Un porte-manteau, avec les manteaux et les cartables des élèves (le long de l'axe x). */
export const manteaux = (n: number): Pieces => [
  boite(n * 0.5, 0.08, 0.06, BOIS, 0, 1.22, 0), ...serie(n, (i) => {
    const x = (i - (n - 1) / 2) * 0.5
    return [boite(0.34, 0.62, 0.16, ['#e8685a', '#4b9bd6', '#f2c14e', '#6fae7a', '#b88be0'][i % 5], x, 0.58, 0.1, {}, 0.08), boite(0.3, 0.32, 0.18, ['#2c74c4', '#e85d9e', '#5fae6f'][i % 3], x, 0, 0.12, {}, 0.06)]
  }).flat(),
]
export const cloche = (): Pieces => [
  boite(0.12, 0.5, 0.1, '#5b4a3d', 0, 2.1, -0.02), boite(0.1, 0.1, 0.6, '#5b4a3d', 0, 2.55, 0.25), bille('#e0a52e', 0, 2.42, 0.48, 0.06),
]
export const clocheSeule = (): Pieces => [
  tube(0.11, 0.17, 0.2, '#ffc531', 0, -0.3, 0), tube(0.17, 0.24, 0.1, '#eab024', 0, -0.4, 0), bille('#ffd86b', 0, -0.1, 0, [0.11, 0.07, 0.11]), bille('#b9832a', 0, -0.44, 0, 0.06), tube(0.016, 0.016, 1.05, '#e9dcc3', 0, -1.5, 0, {}, 8), bille('#e8483f', 0, -1.5, 0, 0.055),
]
export const panneau = (): Pieces => [
  tube(0.07, 0.09, 2.5, '#4a6b8c', 0.55, 0, 0, {}, 14), boite(0.55, 0.08, 0.08, '#4a6b8c', 0.28, 2.35, 0), boite(0.07, 1.05, 1.5, '#ffffff', 0, 1.95, 0), boite(0.075, 0.5, 0.65, '#e8483f', -0.005, 2.1, 0), boite(0.08, 0.38, 0.53, '#ffffff', -0.008, 2.16, 0),
]
export const TOIT = ZINC
