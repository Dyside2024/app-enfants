import { BufferAttribute, BufferGeometry, PlaneGeometry } from 'three'
import type { Atelier } from './atelier'
import { alea, image, serie, toile } from './matieres'

/* Les immeubles haussmanniens : la boutique, cinq étages, les deux balcons filants, la corniche, l'ardoise et le zinc. Façade en z = 0, vers nous. */
const PIERRES = ['#f0dfbf', '#ead6b2', '#f4e6cb', '#e6d3b4']
const [FER, MOUL] = ['#23262b', '#f8ecd4']
type C = CanvasRenderingContext2D
export interface Boutique { id: string; nom: string; couleur: string; toile: string; dessin: (c: C) => void }
export const R = (c: C, f: string, x: number, y: number, l: number, h: number, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, l, h, r); c.fill() }
export const O = (c: C, f: string, x: number, y: number, a: number, b = a, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill() }
export function fond(c: C, haut: string, bas: string) {
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, haut); g.addColorStop(1, bas); c.fillStyle = g; c.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 4; i++) { const x = 128 + i * 256; R(c, '#3a2b22', x - 2, 0, 4, 60); const q = c.createRadialGradient(x, 82, 4, x, 100, 190); q.addColorStop(0, '#fff3cfee'); q.addColorStop(0.2, '#ffdf9a77'); q.addColorStop(1, '#ffdf9a00'); c.fillStyle = q; c.fillRect(x - 190, 0, 380, 320); O(c, '#fff6dc', x, 74, 22, 17) }
}
export const etagere = (c: C, y: number, f = '#7a4e2c') => { R(c, f, 0, y, 1024, 14); R(c, '#00000040', 0, y + 14, 1024, 9) }
const pain = (c: C, x: number, y: number, l: number, h: number, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); O(c, '#a8642a', 0, 3, l, h); O(c, '#d9954a', 0, 0, l, h); c.strokeStyle = '#f4d398'; c.lineWidth = 5; for (let k = -2; k < 3; k++) { c.beginPath(); c.moveTo(k * l * 0.33 - 6, -h * 0.6); c.lineTo(k * l * 0.33 + 6, h * 0.5); c.stroke() } c.restore() }
const livres = (c: C, y: number, g: number) => { let x = 6; for (let i = 0; x < 1016; i++) { const [l, h] = [13 + alea(i + g) * 17, 78 + alea(i + g + 50) * 42]; R(c, ['#b5493c', '#2f5f8a', '#d9a441', '#efe3c8', '#3f7d5f', '#6f4f8f', '#23303f', '#c9724a'][Math.floor(alea(i * 3 + g) * 8)], x, y - h, l, h, 2); R(c, '#ffffff66', x + 3, y - h + 14, l - 6, 5); x += l + 2 } }
const bouquets = (c: C, y: number, g: number) => serie(13, (i) => { const x = 40 + i * 79; R(c, ['#8d95a0', '#c9b18a', '#6f8f88'][i % 3], x - 25, y - 62, 50, 62, 6); for (let k = 0; k < 26; k++) { const [a, r] = [alea(i * 40 + k + g) * 6.28, Math.sqrt(alea(k + i * 9)) * 44]; O(c, k < 10 ? '#4f8a4a' : [['#e8483f', '#f7847a'], ['#f2b8cf', '#e85d9e'], ['#ffd84d', '#f0a03c'], ['#ffffff', '#efe3f7'], ['#8e6cef', '#c9b0ee']][(i + g) % 5][k % 2], x + Math.cos(a) * r, y - 92 + Math.sin(a) * r * 0.8, 11) } })
export const BOUTIQUES: Boutique[] = [
  { id: 'boulangerie', nom: 'Boulangerie · Pâtisserie', couleur: '#7d2a26', toile: '#a8332c', dessin: (c) => { fond(c, '#e9b872', '#a8642e'); serie(24, (i) => pain(c, 24 + i * 43, 150 + (i % 3) * 5, 15, 84, 0.06 * (i % 3) - 0.06)); etagere(c, 236); serie(11, (i) => pain(c, 50 + i * 93, 286, 42, 28)); etagere(c, 318); serie(18, (i) => { const x = 34 + i * 57; c.strokeStyle = '#b8702c'; c.lineWidth = 21; c.lineCap = 'round'; c.beginPath(); c.arc(x, 384, 17, 3.3, 6.1); c.stroke(); c.strokeStyle = '#eab160'; c.lineWidth = 10; c.beginPath(); c.arc(x, 381, 17, 3.4, 6); c.stroke() }); etagere(c, 398, '#e9e2d6'); serie(15, (i) => { const x = 36 + i * 68; R(c, '#fff', x - 28, 482, 56, 7, 3); R(c, ['#f3c6d3', '#6b3f28', '#f7e3a8'][i % 3], x - 21, 446, 42, 36, 6); R(c, '#fff8ec', x - 21, 440, 42, 12, 6); O(c, '#d8283a', x, 434, 9) }) } },
  { id: 'fleuriste', nom: 'Au Jardin de Paris', couleur: '#29493a', toile: '#3a6b50', dessin: (c) => { fond(c, '#a9bd9a', '#4a5f45'); bouquets(c, 226, 0); etagere(c, 226); bouquets(c, 374, 2); etagere(c, 374); bouquets(c, 512, 4) } },
  { id: 'cafe', nom: 'Café des Amis', couleur: '#1f3f3a', toile: '#8f2f2c', dessin: (c) => { fond(c, '#d99a58', '#6b3a22'); serie(3, (i) => { R(c, '#c99a4a', 60 + i * 330, 96, 250, 170, 10); R(c, '#f0d6a0', 72 + i * 330, 108, 226, 146, 6); R(c, '#ffffff33', 90 + i * 330, 108, 40, 146) }); serie(30, (i) => { const x = 20 + i * 34; R(c, ['#2f5f3f', '#a8432f', '#d9a441', '#3a5f8a'][i % 4], x, 296, 17, 48, 5); R(c, '#e9dcc0', x + 5, 282, 7, 18, 2) }); etagere(c, 344, '#5a341e'); R(c, '#4a2a1a', 0, 400, 1024, 112); serie(9, (i) => R(c, '#6b4228', 14 + i * 114, 414, 98, 98, 4)); R(c, '#d9b26a', 0, 394, 1024, 9) } },
  { id: 'librairie', nom: 'Librairie du Passage', couleur: '#1f3a5a', toile: '#2f5580', dessin: (c) => { fond(c, '#c9a46a', '#5f4228'); livres(c, 170, 0); etagere(c, 170); livres(c, 296, 30); etagere(c, 296); livres(c, 418, 70); etagere(c, 418); serie(10, (i) => { R(c, ['#d8483f', '#f2c14e', '#3a8ee6', '#5fae6f', '#efe3c8'][i % 5], 24 + i * 102, 440, 66, 72, 3); O(c, '#ffffffbb', 57 + i * 102, 470, 15) }) } },
  { id: 'jouets', nom: 'Le Bois des Jouets', couleur: '#5a3f7a', toile: '#d9a441', dessin: (c) => { fond(c, '#f0cfa0', '#8f5f7a'); serie(8, (i) => { const x = 66 + i * 128; O(c, '#a8703f', x, 190, 34, 40); O(c, '#a8703f', x, 132, 29); O(c, '#a8703f', x - 23, 108, 11); O(c, '#a8703f', x + 23, 108, 11); O(c, '#e9cfa8', x, 142, 13, 10); O(c, '#22160f', x - 10, 127, 3.5); O(c, '#22160f', x + 10, 127, 3.5); R(c, ['#e8483f', '#3a8ee6'][i % 2], x - 16, 158, 32, 9, 4) }); etagere(c, 230); serie(9, (i) => { const x = 60 + i * 114; ['#e8483f', '#ffc531', '#2fb380', '#3a8ee6'].forEach((f, k) => R(c, f, x - 40 + k * 10, 350 - k * 26, 80 - k * 20, 25, 8)) }); etagere(c, 376); serie(8, (i) => { const x = 66 + i * 128; R(c, ['#e8483f', '#2fb380', '#3a8ee6'][i % 3], x - 46, 446, 92, 34, 9); R(c, ['#e8483f', '#2fb380', '#3a8ee6'][i % 3], x - 24, 424, 48, 30, 9); O(c, '#22232a', x - 26, 484, 14); O(c, '#22232a', x + 26, 484, 14) }) } },
  { id: 'fromagerie', nom: 'Fromagerie Maison', couleur: '#8a6a2a', toile: '#e0b04a', dessin: (c) => { fond(c, '#f2d9a0', '#94703f'); for (const [y, g] of [[206, 0], [336, 4], [474, 8]]) { serie(10, (i) => { const x = 54 + i * 102; const f = ['#f2d27a', '#f7efdc', '#e6b45a', '#ddd3bc'][(i + g) % 4]; R(c, '#00000022', x - 42, y - 52, 86, 56, 12); R(c, f, x - 42, y - 58, 84, 54, 14); O(c, '#ffffff66', x, y - 58, 42, 12) }); etagere(c, y) } } },
]
export function vitrine(at: Atelier, b: Boutique) {
  return at.avec('v-' + b.id, () => ({ map: image(toile(1024, 512, b.dessin)), emissif: 0.3, rugueux: 0.12 }))
}
export function enseigne(at: Atelier, b: Boutique) {
  return at.avec('e-' + b.id, () => ({ rugueux: 0.45, map: image(toile(1536, 128, (c) => { c.fillStyle = b.couleur; c.fillRect(0, 0, 1536, 128); c.strokeStyle = '#d9b25a'; c.lineWidth = 4; c.strokeRect(12, 12, 1512, 104); c.font = '700 74px "Playfair Display", "DejaVu Serif", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2b1a0c'; c.fillText(b.nom, 771, 70, 1400); c.fillStyle = '#f2cf7a'; c.fillText(b.nom, 768, 66, 1400) })) }))
}

const BAIE = 2.1
/** Une grille ouvragée, avec sa main courante. */
function garde(at: Atelier, l: number, x: number, y: number, z: number, h = 0.72, cotes = 0) {
  const k = Math.max(1, Math.round(l / 0.7))
  at.plan('balcon', l, h, FER, x, y + h / 2, z, {}, [0, 0, k, 1]); at.boite('fer', l + 0.05, 0.045, 0.07, FER, x, y + h, z)
  if (cotes) for (const s of [-1, 1]) at.plan('balcon', cotes, h, FER, x + (s * l) / 2, y + h / 2, z - cotes / 2, { ry: Math.PI / 2 }, [0, 0, Math.max(1, Math.round(cotes / 0.7)), 1])
}
function croisee(at: Atelier, x: number, y: number, l: number, h: number, z: number, i: number) {
  const v = Math.floor(alea(i) * 8)
  at.plan('fenetre', l, h, '#ffffff', x, y + h / 2, z, {}, [v / 8 + 0.004, 0, (v + 1) / 8 - 0.004, 1])
  const b = '#f6f1e6'
  for (const s of [-1, 1]) { at.boite('bois', 0.07, h, 0.07, b, x + s * (l / 2 - 0.035), y, z + 0.03); at.boite('bois', 0.05, h, 0.06, b, x + s * 0.028, y, z + 0.035); at.boite('bois', l / 2, 0.3, 0.05, b, x + (s * l) / 4, y, z + 0.025) }
  for (const k of [0.36, 0.6, 0.83]) at.boite('bois', l, 0.035, 0.05, b, x, y + h * k, z + 0.025)
  at.boite('bois', l, 0.07, 0.07, b, x, y + h - 0.07, z + 0.03)
}
function console_(at: Atelier, c: string, x: number, y: number, z: number, h = 0.42, p = 0.42) {
  at.boite('moulure', 0.2, h * 0.45, p, c, x, y - h * 0.45, z + p / 2); at.boite('moulure', 0.17, h * 0.4, p * 0.6, c, x, y - h * 0.82, z + p * 0.3); at.bille('moulure', c, x, y - h * 0.4, z + p, [0.1, 0.1, 0.07], 5)
}
export interface Options { n?: number; i: number; boutique?: Boutique; porte?: number; sobre?: boolean }
/** `n` travées. Rend la largeur. */
export function immeuble(at: Atelier, x0: number, { n = 4, i, boutique, porte = -1, sobre = false }: Options): number {
  const l = n * BAIE + 0.5, P = PIERRES[i % 4]
  const X = (k: number) => (k - (n - 1) / 2) * BAIE
  at.dans(x0, 0, 0, 0, () => {
    const RDC = 3.7, E = 2.75, ETAGES = 5
    const prof = 5
    // Le corps, derrière la façade
    at.boite('pierre', l - 0.04, RDC + ETAGES * E, prof - 0.35, P, 0, -0.05, -prof / 2 - 0.2)
    // ---------- Le rez-de-chaussée ----------
    const baies = serie(n, (k) => ({ x: X(k), y: k === porte ? 0 : 0.0, l: k === porte ? 1.45 : 1.72, h: k === porte ? 3.05 : 3.0, arc: k === porte ? 0.3 : 0 }))
    at.mur('refend', l, RDC, 0.4, P, baies, 0, 0, 0, [0.72, 1])
    at.boite('granit', l, 0.34, 0.1, '#a79c8d', 0, 0, 0.02)
    baies.forEach((b, k) => {
      if (k === porte) {
        // La porte cochère
        at.boite('bois', 1.45, 3, 0.08, '#1f4a3c', b.x, 0, -0.3)
        for (const s of [-1, 1]) { for (const [y, h] of [[0.25, 0.7], [1.1, 0.95]]) { at.boite('bois', 0.52, h, 0.05, '#2a5c4b', b.x + s * 0.35, y, -0.25); at.boite('bois', 0.38, h - 0.16, 0.05, '#1f4a3c', b.x + s * 0.35, y + 0.08, -0.22) } at.bille('or', '#d9b25a', b.x + s * 0.09, 1.22, -0.2, 0.045) }
        at.plan('fenetre', 1.3, 0.62, '#ffffff', b.x, 2.5, -0.25, {}, [0.27, 0.3, 0.36, 0.7]); at.plan('balcon', 1.3, 0.62, FER, b.x, 2.5, -0.23, {}, [0, 0, 2, 1])
        for (const s of [-1, 1]) at.boite('moulure', 0.2, 3.1, 0.12, MOUL, b.x + s * 0.84, 0, 0.04)
        at.boite('moulure', 2, 0.16, 0.3, MOUL, b.x, 3.12, 0.1); at.boite('moulure', 0.34, 0.55, 0.22, MOUL, b.x, 2.75, 0.08); at.boite('granit', 1.5, 0.12, 0.5, '#b5ab9d', b.x, 0, 0.1)
      } else if (!boutique) {
        croisee(at, b.x, 0.7, 1.3, 2.1, -0.28, i * 50 + k)
        at.boite('refend', 1.75, 0.7, 0.3, P, b.x, 0, -0.18)
        at.plan('balcon', 1.3, 0.95, FER, b.x, 1.2, -0.12, {}, [0, 0, 2, 1])
      }
    })
    if (boutique) {
      const de = porte === 0 ? 1 : 0, a = porte === n - 1 ? n - 2 : n - 1
      const [g, d] = [X(de) - 1.0, X(a) + 1.0], L = d - g, m = (g + d) / 2, col = boutique.couleur, nv = a - de + 1, entree = Math.floor(nv / 2)
      const v = vitrine(at, boutique)
      for (let k = 0; k < nv; k++) {
        const x = X(de + k)
        if (k === entree) {
          at.boite('bois', 1.8, 2.75, 0.06, col, x, 0, -0.34, {}, [0.7, 1]); at.plan(v, 0.86, 1.95, '#ffffff', x, 1.4, -0.28, {}, [0.42, 0.05, 0.62, 1]); at.boite('or', 0.04, 0.6, 0.06, '#d9b25a', x + 0.34, 1.05, -0.24)
          for (const s of [-1, 1]) at.boite('bois', 0.1, 2.5, 0.1, col, x + s * 0.48, 0, -0.26); at.boite('bois', 1, 0.1, 0.1, col, x, 2.4, -0.26); at.boite('dalle', 1.7, 0.1, 0.5, '#cfc4b2', x, 0, 0.02)
        } else {
          at.plan(v, 1.82, 1.9, '#ffffff', x, 1.65, 0.06, {}, [(k + 0.5) / (nv + 1) - 0.18, 0, (k + 0.5) / (nv + 1) + 0.18, 1])
          at.boite('bois', 1.9, 0.72, 0.2, col, x, 0, 0.06, {}, [0.65, 1]); at.boite('bois', 1.55, 0.44, 0.05, col, x, 0.14, 0.18); at.boite('or', 1.4, 0.02, 0.02, '#c9a24a', x, 0.55, 0.21); at.boite('bois', 1.9, 0.09, 0.3, col, x, 0.7, 0.1); at.boite('bois', 0.045, 1.9, 0.07, col, x, 0.75, 0.1); at.boite('bois', 1.85, 0.045, 0.07, col, x, 2.15, 0.1)
        }
      }
      for (let k = 0; k <= nv; k++) { const x = g - 0.04 + (k * (L + 0.08)) / nv; at.boite('bois', 0.2, 2.75, 0.3, col, x, 0, 0.06, {}, [0.7, 1]); at.boite('bois', 0.11, 1.8, 0.04, col, x, 0.85, 0.23); at.boite('or', 0.24, 0.045, 0.34, '#c9a24a', x, 2.62, 0.07) }
      at.boite('bois', L + 0.3, 0.72, 0.3, col, m, 2.72, 0.08); at.plan(enseigne(at, boutique), Math.min(L, 5.6), Math.min(L, 5.6) / 12, '#ffffff', m, 3.08, 0.24)
      at.boite('bois', L + 0.5, 0.12, 0.5, col, m, 3.42, 0.14); at.boite('or', L + 0.44, 0.03, 0.46, '#c9a24a', m, 3.4, 0.14)
      // Le store, avec son lambrequin
      if (!sobre) store(at, L - 0.1, m, 2.76, 0.24, boutique.toile)
      for (let k = 0; k <= nv; k++) { const x = g + (k * L) / nv; at.boite('fer', 0.03, 0.03, 0.34, FER, x, 3.5, 0.36); at.tour('lueur', [[0, 0], [0.07, 0.02], [0.09, 0.14], [0.03, 0.2]], '#ffe9bd', x, 3.28, 0.52, 10); at.tour('fer', [[0.11, 0], [0.04, 0.08], [0, 0.1]], FER, x, 3.47, 0.52, 10) }
    }
    at.boite('moulure', l + 0.06, 0.14, 0.24, MOUL, 0, RDC - 0.14, 0.08); at.boite('moulure', l + 0.12, 0.1, 0.34, MOUL, 0, RDC, 0.1)
    // ---------- Les étages ----------
    for (let f = 0; f < ETAGES; f++) {
      const y = RDC + 0.1 + f * E, filant = f === 1 || f === 4, hf = f === 4 ? 1.75 : f === 0 ? 1.8 : 2.12, b0 = filant ? 0.14 : 0.24
      at.mur('pierre', l, E, 0.34, P, serie(n, (k) => ({ x: X(k), y: b0, l: 1.02, h: hf, arc: f === 3 ? 0.12 : 0 })), 0, y, 0, [1, filant ? 0.92 : 0.86])
      if (filant) {
        const av = f === 1 ? 0.72 : 0.6
        at.boite('moulure', l - 0.1, 0.13, av + 0.1, MOUL, 0, y, av / 2); at.boite('moulure', l - 0.16, 0.07, av, MOUL, 0, y - 0.07, av / 2)
        for (let k = 0; k <= n; k++) console_(at, MOUL, X(k) - BAIE / 2 + (k === 0 ? 0.35 : k === n ? -0.35 : 0), y - 0.05, 0, 0.55, av * 0.8)
        garde(at, l - 0.2, 0, y + 0.13, av, 0.72, av)
      } else at.boite('moulure', l + 0.04, 0.09, 0.1, MOUL, 0, y - 0.02, 0.04)
      for (let k = 0; k < n; k++) {
        const x = X(k), q = i * 97 + f * 13 + k
        croisee(at, x, y + b0, 1.02, hf, -0.26, q)
        // L'encadrement
        for (const s of [-1, 1]) { at.boite('moulure', 0.17, hf + 0.1, 0.1, MOUL, x + s * 0.6, y + b0 - 0.02, 0.04); at.boite('moulure', 0.09, hf + 0.04, 0.05, MOUL, x + s * 0.61, y + b0, 0.1) }
        at.boite('moulure', 1.4, 0.16, 0.12, MOUL, x, y + b0 + hf, 0.05)
        if (f === 1 || f === 2) {
          at.boite('moulure', 1.62, 0.1, 0.32, MOUL, x, y + b0 + hf + 0.26, 0.13); for (const s of [-1, 1]) console_(at, MOUL, x + s * 0.62, y + b0 + hf + 0.27, 0.02, 0.38, 0.24)
          if (f === 1 && (k + i) % 2 === 0) for (const s of [-1, 1]) at.boite('moulure', 0.86, 0.08, 0.28, MOUL, x + s * 0.38, y + b0 + hf + 0.44, 0.12, { rz: -s * 0.36 })
        } else { at.boite('moulure', 0.26, 0.34, 0.2, MOUL, x, y + b0 + hf - 0.1, 0.06); at.bille('moulure', MOUL, x, y + b0 + hf + 0.07, 0.17, [0.1, 0.13, 0.06], 8) }
        if (!filant) { at.boite('moulure', 1.36, 0.1, 0.3, MOUL, x, y + b0 - 0.1, 0.1); garde(at, 1.16, x, y + b0, 0.2, 0.62, 0.18); for (const s of [-1, 1]) console_(at, MOUL, x + s * 0.5, y + b0 - 0.08, 0, 0.2, 0.18) }
        // Des volets repliés, des jardinières
        if (f >= 2 && f !== 4 && (i + f) % 2 === 0) for (const s of [-1, 1]) { at.boite('bois', 0.3, hf - 0.02, 0.05, '#d9dfdd', x + s * 0.86, y + b0, 0.05); for (let r = 0; r < 8; r++) at.boite('bois', 0.25, 0.06, 0.035, '#aeb8b6', x + s * 0.86, y + b0 + 0.08 + (r * (hf - 0.16)) / 8, 0.075, { rx: 0.5 }) }
        if (alea(q + 3) > (f === 1 ? 0.45 : 0.66)) jardiniere(at, x, y + b0 + (filant ? 0.04 : 0), filant ? 0.52 : 0.3, q)
      }
      // Les pilastres des bords
      if (f < 4) for (const s of [-1, 1]) { at.boite('refend', 0.42, E, 0.1, P, s * (l / 2 - 0.21), y, 0.04) }
    }
    // ---------- La corniche et le toit ----------
    const H = RDC + 0.1 + ETAGES * E
    at.boite('moulure', l + 0.05, 0.2, 0.18, MOUL, 0, H - 0.2, 0.07); at.boite('moulure', l + 0.16, 0.14, 0.5, MOUL, 0, H + 0.16, 0.2); at.boite('moulure', l + 0.24, 0.12, 0.64, MOUL, 0, H + 0.3, 0.26)
    for (let k = 0; k < l / 0.4; k++) at.boite('moulure', 0.17, 0.17, 0.32, MOUL, -l / 2 + 0.2 + k * 0.4, H - 0.01, 0.2)
    at.boite('ardoise', l, 2.3, 0.12, '#59616d', 0, H + 0.4, -0.42, { rx: -0.3 }); at.boite('zinc', l, 0.14, 0.3, '#8d98a5', 0, H + 2.56, -0.8)
    at.boite('zinc', l, 0.1, 2.6, '#9ba6b2', 0, H + 2.85, -2, { rx: 0.16 }); at.boite('pierre', l - 0.1, 2.3, 3.6, P, 0, H + 0.2, -2.9)
    for (let k = 0; k < n; k++) {
      const x = X(k); at.boite('ardoise', 1.06, 1.6, 0.9, '#59616d', x, H + 0.5, -0.5); croisee(at, x, H + 0.56, 0.72, 1.3, -0.02, i * 31 + k + 700)
      for (const s of [-1, 1]) at.boite('moulure', 0.17, 1.42, 0.12, MOUL, x + s * 0.44, H + 0.5, 0.0); at.boite('moulure', 1.2, 0.12, 0.26, MOUL, x, H + 1.9, 0.0)
      at.geo('zinc', demiLune(0.6, 1.05), '#8d98a5', x, H + 2.0, -0.5)
    }
    for (const s of i % 2 ? [-1, 1] : [1]) { at.boite('refend', 0.7, 2.2, 2.2, P, s * (l / 2 - 0.36), H + 2, -2); at.boite('moulure', 0.84, 0.12, 2.34, MOUL, s * (l / 2 - 0.36), H + 4.2, -2); serie(6, (k) => at.tube('uni', 0.1, 0.13, 0.55 + alea(k + i) * 0.2, ['#c06a42', '#cf7d55', '#a9593a'][k % 3], s * (l / 2 - 0.36), H + 4.3, -1.1 - k * 0.36, {}, 8)) }
  })
  return l
}
function demiLune(r: number, p: number) { const n = 10, pts: number[] = []; const a = (k: number) => [Math.cos((k * Math.PI) / n) * r, Math.sin((k * Math.PI) / n) * r * 0.75]; for (let k = 0; k < n; k++) { const [[x0, y0], [x1, y1]] = [a(k), a(k + 1)]; pts.push(0, 0, p / 2, x0, y0, p / 2, x1, y1, p / 2, 0, 0, -p / 2, x1, y1, -p / 2, x0, y0, -p / 2); pts.push(x0, y0, p / 2, x0, y0, -p / 2, x1, y1, -p / 2, x0, y0, p / 2, x1, y1, -p / 2, x1, y1, p / 2) } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); g.computeVertexNormals(); return g }
export function jardiniere(at: Atelier, x: number, y: number, z: number, q: number, l = 0.86) {
  at.boite('uni', l, 0.2, 0.22, ['#8a4a32', '#3b4540', '#cfc4b2'][q % 3], x, y, z); const f = ['#d8343a', '#e85d9e', '#ffffff', '#f28a3c'][q % 4]
  for (let k = 0; k < 11; k++) { const [a, b] = [(alea(q + k) - 0.5) * l, alea(q + k + 40)]; at.bille('terre', k % 5 < 2 ? (k % 2 ? '#4f8a3f' : '#6ba552') : f, x + a, y + 0.22 + b * 0.2, z + (alea(q + k + 80) - 0.3) * 0.26, 0.07 + alea(k) * 0.05, 5) }
}
export function store(at: Atelier, l: number, x: number, y: number, z: number, c: string) {
  const n = Math.round(l / 0.32), d = l / n
  for (let k = 0; k < n; k++) {
    const f = k % 2 ? '#fbf3e2' : c, X = x - l / 2 + (k + 0.5) * d
    const g = new PlaneGeometry(d, 1.5); at.geo('tissu', g, f, X, y - 0.3, z + 0.7, { rx: -1.17 })
    const v = new PlaneGeometry(d, 0.24, 6, 1), p = v.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, -0.03 - Math.sqrt(Math.max(0, 1 - (p.getX(i) / (d / 2)) ** 2)) * 0.1); at.geo('tissu', v, f, X, y - 0.71, z + 1.39)
  }
  for (const s of [-1, 1]) at.boite('fer', 0.03, 0.03, 1.5, FER, x + (s * l) / 2, y - 0.32, z + 0.7, { rx: 0.4 })
}
/** De loin : la même façade, peinte. */
export function auLoin(at: Atelier, l: number, i: number, h = 17) {
  const m = at.avec('loin', () => ({ rugueux: 0.8, lueurs: image(toile(512, 512, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); for (let f = 0; f < 6; f++) for (let k = 0; k < 6; k++) if (alea(f * 7 + k * 3) > 0.45) { c.fillStyle = ['#ffc56a', '#ffb04f', '#ffdf9a'][(f + k) % 3]; c.fillRect(k * 85.3 + 27, f * 80 + 10, 32, 56) } })), map: image(toile(1024, 1024, (c) => {
    c.fillStyle = '#ecd9b6'; c.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 1024; y += 24) { c.fillStyle = '#b79f7a55'; c.fillRect(0, y, 1024, 2) }
    for (let f = 0; f < 6; f++) for (let k = 0; k < 6; k++) { const [x, y] = [k * 170.7 + 85, f * 160 + 20], hh = 112; R(c, '#fbf0da', x - 46, y - 10, 92, hh + 14); R(c, '#a89370', x - 46, y - 12, 92, 5); const w = c.createLinearGradient(0, y, 0, y + hh); w.addColorStop(0, '#7d97a8'); w.addColorStop(1, '#3f4f5d'); c.fillStyle = f === 5 ? ['#7d2a26', '#1f3f3a', '#1f3a5a'][k % 3] : w; c.fillRect(x - 32, y, 64, hh); if (f < 5) { R(c, '#f4eee0', x - 3, y, 6, hh); R(c, '#f4eee0', x - 32, y + 34, 64, 4); c.strokeStyle = '#2a2c30'; c.lineWidth = 3; for (let q = 0; q < 9; q++) { c.beginPath(); c.moveTo(x - 38 + q * 9.5, y + 78); c.lineTo(x - 38 + q * 9.5, y + 116); c.stroke() } R(c, '#2a2c30', x - 42, y + 76, 84, 5) } }
    for (const f of [0, 3]) { R(c, '#a08a66', 0, f * 160 + 138, 1024, 9); R(c, '#2a2c30', 0, f * 160 + 96, 1024, 5); c.strokeStyle = '#2a2c30'; c.lineWidth = 3; for (let q = 0; q < 1024; q += 10) { c.beginPath(); c.moveTo(q, f * 160 + 98); c.lineTo(q, f * 160 + 138); c.stroke() } }
  })) }))
  const t = PIERRES[i % 4], k = Math.max(1, Math.round((l / 12.6) * 6)) / 6
  at.plan(m, l, h, t, 0, h / 2, 0, {}, [0, 0, k, 1]); for (const s of [-1, 1]) at.plan('pierre', 6, h, t, (s * l) / 2, h / 2, -3, { ry: (s * Math.PI) / 2 }, [0, 0, 3, 8])
  at.boite('moulure', l + 0.2, 0.3, 0.6, MOUL, 0, h, 0.15); at.boite('ardoise', l, 2.4, 0.15, '#59616d', 0, h + 0.2, -0.45, { rx: -0.3 }); at.boite('zinc', l, 0.15, 3, '#9ba6b2', 0, h + 2.8, -2.2, { rx: 0.15 })
  for (let q = 0; q < l / 2.1 - 0.5; q++) { const x = -l / 2 + 1.2 + q * 2.1; at.boite('moulure', 1, 1.5, 0.7, MOUL, x, h + 0.3, -0.35); at.plan('fenetre', 0.66, 1.15, '#ffffff', x, h + 1, 0.01, {}, [(q % 8) / 8, 0, (q % 8) / 8 + 0.12, 1]) }
  for (const s of [-1, 1]) { at.boite('refend', 0.7, 2.4, 2, t, s * (l / 2 - 0.4), h + 1.8, -2.2); serie(5, (q) => at.tube('uni', 0.11, 0.13, 0.6, '#c06a42', s * (l / 2 - 0.4), h + 4.2, -1.4 - q * 0.38, {}, 6)) }
}
