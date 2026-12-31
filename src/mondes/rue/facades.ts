import type { Group } from 'three'
import { Atelier } from '../../velo/atelier'
import { morris, wallace } from '../../velo/decor'
import { auLoin, BOUTIQUES, etagere, fond, immeuble, jardiniere, O, R, type Boutique } from '../../velo/haussmann'
import { alea, image, serie, toile } from '../../velo/matieres'
import { LARGE, lieuDe, milieu, MUR, ROUTE, type LieuId } from './plan'

/* Les cinq façades, vues de la rue, et ce qu'il y a au bout de la rue. Même atelier que la balade à vélo. */

const NEUVES: Boutique[] = [
  {
    id: 'courses', nom: 'Le Panier du Quartier', couleur: '#2f6b3a', toile: '#4f9d4a',
    dessin: (c) => {
      fond(c, '#f3ecd0', '#9db37c')
      const tas = (y: number, l: string[][]) => serie(12, (i) => {
        const x = 44 + i * 85
        R(c, '#b98a52', x - 38, y - 26, 76, 28, 4)
        const f = l[i % l.length]
        for (let k = 0; k < 12; k++) { const [X, Y] = [x - 30 + (k % 6) * 12, y - 30 - Math.floor(k / 6) * 13]; O(c, f[k % 2], X, Y, 11); O(c, '#ffffff66', X - 3, Y - 4, 3) }
      })
      tas(200, [['#e8343f', '#ff8a70'], ['#ffc531', '#ffdc6a'], ['#5fae4e', '#8fd06a']])
      etagere(c, 200)
      serie(15, (i) => { const x = 36 + i * 68; R(c, ['#3a8ee6', '#e8483f', '#ffffff', '#f0a03c', '#8e6cef'][i % 5], x - 24, 262, 48, 66, i % 2 ? 4 : 14); O(c, '#ffffffcc', x, 296, 13) })
      etagere(c, 330)
      tas(500, [['#f0803c', '#ffa862'], ['#8e4fb0', '#b06fd0'], ['#4f9d5b', '#74c06a'], ['#e8343f', '#c92d34']])
    },
  },
  {
    id: 'bricolage', nom: 'Bricolage · Quincaillerie', couleur: '#24507f', toile: '#e0902c',
    dessin: (c) => {
      fond(c, '#d9b48a', '#6f5a48')
      // Les outils accrochés
      serie(12, (i) => {
        const x = 44 + i * 85
        if (i % 3 === 0) { R(c, '#c98d52', x - 6, 120, 12, 108, 4); R(c, '#5d6475', x - 30, 104, 60, 28, 6) }
        else if (i % 3 === 1) { R(c, '#e8483f', x - 10, 110, 20, 52, 9); R(c, '#d5dae1', x - 4, 160, 8, 66, 2) }
        else { c.strokeStyle = '#c3c8d0'; c.lineWidth = 13; c.beginPath(); c.arc(x, 126, 20, 0.9, 5.4); c.stroke(); R(c, '#c3c8d0', x - 8, 146, 16, 80, 6) }
      })
      etagere(c, 238)
      serie(15, (i) => { const x = 36 + i * 68; R(c, '#d5dae1', x - 25, 280, 50, 66, 5); R(c, ['#e8483f', '#ffc531', '#2fb37c', '#3a8ee6', '#e85d9e'][i % 5], x - 25, 296, 50, 34); O(c, '#9aa0aa', x, 280, 25, 7) })
      etagere(c, 350)
      serie(9, (i) => { const x = 60 + i * 114; R(c, ['#c98d52', '#e0902c', '#5fae6f'][i % 3], x - 44, 420, 88, 92, 6); for (let k = 0; k < 14; k++) O(c, ['#e4e8ed', '#aab1bd'][k % 2], x - 34 + alea(i * 20 + k) * 68, 416 - alea(k + i) * 16, 8) })
    },
  },
  {
    id: 'pharmacie', nom: 'Pharmacie', couleur: '#1f6b45', toile: '#2fb35f',
    dessin: (c) => {
      fond(c, '#f2fbf5', '#9fc7b0')
      for (const y of [222, 352, 486]) {
        serie(17, (i) => {
          const [x, h] = [34 + i * 60, 56 + alea(i + y) * 34]
          if (i % 4 === 3) { R(c, '#ffffff', x - 17, y - h, 34, h, 10); R(c, ['#7cc7ee', '#e85d9e', '#ffc531'][i % 3], x - 17, y - h * 0.7, 34, h * 0.36); R(c, '#2f8f5f', x - 9, y - h - 13, 18, 14, 4) }
          else { R(c, ['#ffffff', '#dff3e6', '#eaf4fb'][i % 3], x - 23, y - h, 46, h, 3); R(c, ['#2fb35f', '#3a8ee6', '#e8483f', '#f0a03c'][(i + y) % 4], x - 23, y - h * 0.45, 46, 11); R(c, '#2fb35f', x - 3, y - h + 8, 6, 18); R(c, '#2fb35f', x - 9, y - h + 14, 18, 6) }
        })
        etagere(c, y, '#dfe9e3')
      }
    },
  },
  {
    id: 'animalerie', nom: 'Animalerie · Les Petits Compagnons', couleur: '#b5501f', toile: '#f0a03c',
    dessin: (c) => {
      fond(c, '#fbe7c4', '#d9a878')
      // Les bocaux des poissons
      serie(8, (i) => { const x = 66 + i * 128; O(c, '#bfe6f2', x, 158, 44, 40); R(c, '#7cc7ee', x - 41, 158, 82, 22, 6); O(c, '#7cc7ee', x, 172, 40, 26); R(c, '#ffffffaa', x - 26, 112, 52, 8, 4); O(c, ['#ff7a2a', '#ffc531', '#e85d9e'][i % 3], x - 4, 166, 13, 8); O(c, ['#ff7a2a', '#ffc531', '#e85d9e'][i % 3], x + 11, 166, 6, 9) })
      etagere(c, 204)
      // Les peluches : un chien, un chat, un lapin
      serie(9, (i) => {
        const [x, y, s] = [58 + i * 113, 312, i % 3]
        const f = ['#c98a4a', '#8d93a0', '#fff6ea'][s]
        if (s === 0) for (const k of [-1, 1]) O(c, '#8a5a30', x + k * 32, y - 8, 10, 24, -k * 0.25)
        if (s === 1) for (const k of [-1, 1]) { c.fillStyle = f; c.beginPath(); c.moveTo(x + k * 30, y - 10); c.lineTo(x + k * 27, y - 52); c.lineTo(x + k * 4, y - 26); c.fill() }
        if (s === 2) for (const k of [-1, 1]) { O(c, f, x + k * 13, y - 50, 9, 30, k * 0.15); O(c, '#f5b3b0', x + k * 13, y - 48, 4, 20, k * 0.15) }
        O(c, f, x, y, 33, 29); O(c, '#fff3df', x, y + 11, 15, 11); O(c, '#2a1c18', x - 13, y - 7, 5, 9); O(c, '#2a1c18', x + 13, y - 7, 5, 9); O(c, '#2a1c18', x, y + 9, 5, 6)
      })
      etagere(c, 344)
      serie(9, (i) => { const x = 58 + i * 113; if (i % 2) { O(c, ['#e8483f', '#3a8ee6', '#ffc531', '#2fb37c'][(i >> 1) % 4], x, 472, 34); O(c, '#ffffff66', x - 10, 460, 9) } else { R(c, ['#3a8ee6', '#2fa39a', '#e85d9e'][(i >> 1) % 3], x - 38, 392, 76, 118, 10); O(c, '#fff6e2', x, 460, 19, 15); for (const [k, q] of [[-20, 436], [-7, 427], [7, 427], [20, 436]]) O(c, '#fff6e2', x + k, q, 6, 8) } })
    },
  },
]
const boutique = (id: string) => NEUVES.find((b) => b.id === id) ?? BOUTIQUES.find((b) => b.id === id)

/** La croix verte de la pharmacie, qui dépasse du mur. */
function croix(at: Atelier, x: number, y: number) {
  at.boite('fer', 0.06, 0.06, 0.9, '#23262b', x, y + 0.45, 0.5)
  for (const [l, h] of [[0.98, 0.36], [0.36, 0.98]]) at.boite('uni', l, h, 0.16, '#1c7d40', x, y + 0.49 - h / 2, 1.0)
  for (const [l, h] of [[0.86, 0.24], [0.24, 0.86]]) at.boite('lueur', l, h, 0.19, '#4dff9a', x, y + 0.49 - h / 2, 1.0)
}
/** Une enseigne en fer forgé avec son image ronde. */
function pendue(at: Atelier, x: number, y: number, cle: string, couleur: string, dessin: (c: CanvasRenderingContext2D) => void) {
  at.boite('fer', 0.05, 0.05, 1, '#23262b', x, y + 1.12, 0.5)
  for (const s of [-1, 1]) at.boite('fer', 0.02, 0.22, 0.02, '#23262b', x + s * 0.2, y + 0.92, 0.9)
  at.tube('bois', 0.52, 0.52, 0.1, couleur, x, y + 0.4, 0.9, { rx: Math.PI / 2 }, 28)
  at.disque(at.avec('pendue ' + cle, () => ({ map: image(toile(256, 256, (c) => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 256, 256); dessin(c) })) })), 0.45, '#ffffff', x, y + 0.45, 0.96)
}

function caserne(at: Atelier, l: number) {
  const [BRIQUE, PIERRE] = ['#d98a68', '#f8ecd4']
  const H = [4.6, 3.3, 3.1]
  const portes = [-3.4, 2.9].map((x) => ({ x, y: 0, l: 3.5, h: 3.7, arc: 0.45 }))
  at.boite('pierre', l, 11, 4.4, BRIQUE, 0, 0, -2.6)
  at.mur('refend', l, H[0], 0.45, '#ecd9b6', portes, 0, 0, 0.05, [0.75, 1])
  for (const p of portes) {
    // Le fond du garage et la porte relevée
    at.boite('uni', 3.5, 4.1, 0.05, '#4b4148', p.x, 0, -0.32)
    for (let k = 0; k < 4; k++) at.boite('bois', 3.4, 0.27, 0.1, k % 2 ? '#d8362c' : '#c92d24', p.x, 3.05 + k * 0.28, -0.22)
    for (const s of [-1, 1]) { at.boite('moulure', 0.3, 3.5, 0.16, PIERRE, p.x + s * 1.92, 0, 0.08); at.tube('uni', 0.12, 0.12, 0.7, s > 0 ? '#e0352b' : '#ffffff', p.x + s * 1.92, 0, 0.34) }
    at.boite('moulure', 0.5, 0.6, 0.26, PIERRE, p.x, 3.9, 0.12)
  }
  // Le nez du camion, dans la pénombre
  at.boite('uni', 1.9, 1.5, 0.2, '#e0352b', portes[0].x, 0.5, -0.24); at.boite('uni', 1.6, 0.6, 0.06, '#9fc4d6', portes[0].x, 1.45, -0.12); at.boite('or', 1.9, 0.12, 0.08, '#e8c766', portes[0].x, 0.8, -0.1)
  for (const s of [-1, 1]) at.bille('lueur', '#fff3cf', portes[0].x + s * 0.7, 1.1, -0.1, 0.13)
  at.boite('bois', 7.6, 0.7, 0.16, '#a8271f', 0, 4.45, 0.16)
  at.plan(at.avec('sapeurs', () => ({ emissif: 0.12, map: image(toile(1536, 142, (c) => { c.fillStyle = '#a8271f'; c.fillRect(0, 0, 1536, 142); c.strokeStyle = '#f2cf7a'; c.lineWidth = 5; c.strokeRect(12, 12, 1512, 118); c.font = '800 88px "Avenir Next", "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff3d6'; c.fillText('SAPEURS · POMPIERS', 768, 76, 1420) })) })), 7.4, 0.62, '#ffffff', 0, 4.8, 0.26)
  at.boite('moulure', l + 0.1, 0.16, 0.36, PIERRE, 0, H[0] + 0.55, 0.1)
  let y = H[0] + 0.7
  for (const h of H.slice(1)) {
    const xs = serie(5, (k) => (k - 2) * 2.25)
    at.mur('refend', l, h, 0.35, BRIQUE, xs.map((x) => ({ x, y: 0.55, l: 1.2, h: 1.9, arc: 0.2 })), 0, y, 0)
    xs.forEach((x, k) => {
      at.plan('fenetre', 1.2, 2.1, '#ffffff', x, y + 1.6, -0.2, {}, [((k * 3) % 8) / 8 + 0.004, 0, (((k * 3) % 8) + 1) / 8 - 0.004, 1])
      for (const s of [-1, 0, 1]) at.boite('bois', 0.07, 2.1, 0.07, '#f6f1e6', x + s * 0.56, y + 0.55, -0.15)
      at.boite('bois', 1.2, 0.06, 0.07, '#f6f1e6', x, y + 1.7, -0.15)
      for (const s of [-1, 1]) at.boite('moulure', 0.17, 2.05, 0.1, PIERRE, x + s * 0.7, y + 0.5, 0.04)
      at.boite('moulure', 1.7, 0.14, 0.26, PIERRE, x, y + 0.42, 0.1); at.boite('moulure', 1.75, 0.2, 0.2, PIERRE, x, y + 2.72, 0.06)
    })
    at.boite('moulure', l + 0.06, 0.14, 0.24, PIERRE, 0, y + h - 0.14, 0.08)
    y += h
  }
  at.boite('moulure', l + 0.2, 0.3, 0.7, PIERRE, 0, y, 0.15)
  at.boite('ardoise', l, 2.2, 0.14, '#59616d', 0, y + 0.3, -0.45, { rx: -0.3 }); at.boite('zinc', l, 0.14, 3.4, '#9ba6b2', 0, y + 2.4, -2.4)
  // Trois drapeaux
  for (const x of [-0.8, 0, 0.8]) { at.tube('fer', 0.025, 0.025, 1.5, '#e8c766', x, 5.5, 0.85, { rx: 0.7 }, 8); ['#2f55a4', '#ffffff', '#e8483f'].forEach((f, k) => at.boite('tissu', 0.2, 0.62, 0.02, f, x + 0.1 + k * 0.2, 5.75, 1.28)) }
}

/** L'immeuble de la maison : crépi clair, grandes baies, balcons, bois orangé, hall vitré entre deux colonnes de granit. */
function maison(at: Atelier, l: number) {
  const [CREPI, DALLE, BOIS, LAITON] = ['#f3e2cc', '#dccdb6', '#b9662c', '#c2a45c']
  const [RDC, E] = [3.6, 2.7]
  const [G, D] = [-2.85, 2.85]
  at.boite('moulure', l, 6 * E, 4.6, CREPI, 0, RDC, -2.7)
  for (const k of [-1, 1]) at.boite('moulure', 0.3, RDC, 4.6, CREPI, k * (l / 2 - 0.15), 0, -2.7)
  const vitre = (x: number, y: number, large: number, h: number, i: number, vantaux: number) => {
    serie(vantaux, (k) => {
      const [L, X, v] = [large / vantaux, x + (k + 0.5 - vantaux / 2) * (large / vantaux), Math.floor(alea(i + k * 3) * 8)]
      at.plan('fenetre', L, h, '#ffffff', X, y + h / 2, -0.26, {}, [v / 8 + 0.004, 0, (v + 1) / 8 - 0.004, 1])
      for (const s of [-1, 1]) at.boite('bois', 0.06, h, 0.08, BOIS, X + s * (L / 2 - 0.03), y, -0.2)
      for (const q of [0, h - 0.08]) at.boite('bois', L, 0.08, 0.08, BOIS, X, y + q, -0.2)
    })
  }
  const garde = (x: number, y: number, large: number, av: number) => {
    at.boite('moulure', large, 0.2, av + 0.05, DALLE, x, y - 0.16, av / 2)
    for (const s of [-1, 1]) at.boite('moulure', 0.1, 0.72, av, CREPI, x + s * (large / 2 - 0.05), y, av / 2)
    at.boite('fer', large, 0.05, 0.05, '#2b2c30', x, y + 0.82, av)
    at.boite('fer', large, 0.03, 0.03, '#2b2c30', x, y + 0.1, av)
    serie(Math.round(large / 0.16), (k) => at.boite('fer', 0.022, 0.74, 0.022, '#2b2c30', x - large / 2 + 0.08 + k * 0.16, y + 0.1, av))
  }
  // ---------- Le rez-de-chaussée ----------
  const [hx, hl] = [0.35, 3.9]
  at.mur('moulure', l, RDC, 0.4, CREPI, [{ x: hx, y: 0, l: hl, h: 2.75 }, { x: -3.3, y: 0.95, l: 1.5, h: 1.6 }, { x: 3.55, y: 0.95, l: 1.35, h: 1.6 }], 0, 0, 0, [0.82, 1])
  at.boite('granit', l, 0.3, 0.08, '#a79c8d', 0, 0, 0.02)
  // Des volets de bois, fermés
  for (const [x, large] of [[-3.3, 1.5], [3.55, 1.35]]) {
    const n = 4
    serie(n, (k) => {
      const X = x + (k + 0.5 - n / 2) * (large / n)
      at.boite('bois', large / n - 0.02, 1.6, 0.07, k % 2 ? '#c4762f' : '#bb6c2a', X, 0.95, -0.12)
      serie(4, (q) => at.boite('bois', large / n - 0.12, 0.035, 0.03, '#94521f', X, 2.2 + q * 0.07, -0.08))
    })
    at.boite('moulure', large + 0.2, 0.1, 0.24, DALLE, x, 0.86, 0.06)
  }
  // Le hall vitré : la porte est à sa place habituelle, entre les colonnes
  at.boite('uni', hl, 2.75, 0.04, '#6e5a42', hx, 0, -0.62)
  at.plan('fenetre', hl, 2.7, '#fff3dc', hx, 1.36, -0.58, {}, [0.27, 0.05, 0.36, 0.95])
  for (const x of [-1.55, -1.05, 0.4, 1.72, 2.25]) at.boite('or', 0.07, 2.72, 0.1, LAITON, x, 0, -0.42)
  for (const y of [0, 0.95, 2.64]) at.boite('or', hl, 0.08, 0.1, LAITON, hx, y, -0.42)
  // Le rideau du hall, et la poignée ronde
  serie(12, (k) => at.tube('tissu', 0.045, 0.055, 2.5, k % 2 ? '#f6ead0' : '#e9d9b8', -0.95 + k * 0.115, 0.1, -0.52, {}, 6))
  at.disque('or', 0.13, LAITON, 0.62, 1.12, -0.34)
  at.boite('or', 0.16, 0.6, 0.07, '#a88a44', 0.4, 1.1, -0.34)
  serie(4, (k) => at.bille('lueur', ['#7cc7ee', '#8fe0a0', '#ffd27a', '#f5a3c4'][k], 0.4, 1.2 + k * 0.12, -0.29, 0.032, 8))
  for (const x of [-1.3, 1.98]) { at.tube('granit', 0.2, 0.2, 2.75, '#8f8d8c', x, 0, -0.12, {}, 20); at.tube('or', 0.215, 0.215, 0.05, LAITON, x, 0, -0.12, {}, 20) }
  at.boite('moulure', hl + 0.9, 0.16, 0.62, DALLE, hx, 2.78, 0.16)
  at.boite('dalle', hl, 0.08, 0.5, '#cfc4b2', hx, 0, 0.02)
  // ---------- Les étages ----------
  serie(6, (f) => {
    const y = RDC + f * E
    const trous = f === 0
      ? [{ x: G, y: 0.55, l: 2.2, h: 1.5 }, { x: -0.62, y: 0.45, l: 0.8, h: 1.55 }, { x: 0.62, y: 0.45, l: 0.8, h: 1.55 }, { x: D, y: 0.55, l: 2.3, h: 1.5 }]
      : [{ x: G, y: 0.04, l: 1.9, h: 2.15 }, { x: -0.62, y: 0.75, l: 0.78, h: 1 }, { x: 0.62, y: 0.75, l: 0.78, h: 1 }, { x: D, y: 0.04, l: 2.3, h: 2.15 }]
    at.mur('moulure', l, E, 0.34, CREPI, trous, 0, y, 0, [1, 0.9])
    trous.forEach((t, k) => {
      vitre(t.x, y + t.y, t.l, t.h, f * 17 + k * 5, t.l > 1.5 ? (k === 3 ? 4 : 3) : 1)
      if (f === 0 || t.l < 1.5) at.boite('moulure', t.l + 0.24, 0.09, 0.22, DALLE, t.x, y + t.y - 0.09, 0.06)
      // Le coffre du volet roulant, et parfois le volet à moitié baissé
      if (t.l > 1.5) {
        at.boite('bois', t.l, 0.17, 0.12, '#a85a26', t.x, y + t.y + t.h - 0.17, -0.12)
        const bas = alea(f * 5 + k) > 0.7 ? 0.8 : 0
        serie(Math.round(bas / 0.08), (q) => at.boite('bois', t.l - 0.04, 0.07, 0.04, q % 2 ? '#c4762f' : '#b9662c', t.x, y + t.y + t.h - 0.25 - q * 0.08, -0.13))
      } else serie(3, (q) => at.boite('fer', 0.24, 0.02, 0.02, '#b8a98c', t.x, y + 0.25 + q * 0.05, 0.01))
    })
    if (f === 1) {
      // Le grand balcon, tout le long
      garde(0, y, l - 0.3, 0.85)
      at.boite('fer', 0.05, 1.5, 0.75, '#2b2c30', 0, y, 0.42)
      at.tube('bois', 0.3, 0.3, 0.04, '#8a5a36', 3.2, y + 0.5, 0.5, {}, 16); at.tube('fer', 0.03, 0.03, 0.5, '#2b2c30', 3.2, y, 0.5, {}, 8)
    } else if (f > 1) {
      garde(G, y, 2.7, 0.75)
      garde(D, y, 2.95, 0.75)
    }
    if (f > 1 && f % 2 === 0) serie(3, (k) => jardiniere(at, G - 0.85 + k * 0.85, y + 0.62, 0.84, f * 3 + k, 0.55))
    if (f > 1 && f % 2) { serie(2, (k) => jardiniere(at, D - 0.6 + k * 1.2, y + 0.62, 0.84, f * 5 + k, 0.7)); at.tube('uni', 0.16, 0.12, 0.3, '#b5583a', D + 1.1, y + 0.02, 0.4, {}, 10); serie(8, (k) => at.bille('terre', k % 2 ? '#4f8a3f' : '#6ba552', D + 1.1 + Math.sin(k * 2.4) * 0.16, y + 0.45 + alea(k) * 0.35, 0.4 + Math.cos(k * 2.4) * 0.14, 0.13, 6)) }
  })
  // ---------- Le toit-terrasse ----------
  const H = RDC + 6 * E
  at.boite('moulure', l + 0.12, 0.3, 0.6, DALLE, 0, H, 0.08)
  at.boite('zinc', l, 0.1, 4.4, '#aab2ba', 0, H + 0.05, -2.6)
  serie(Math.round(l / 0.14), (k) => at.boite('bois', 0.05, 0.85 + alea(k) * 0.12, 0.04, k % 3 ? '#4f4a42' : '#625b50', -l / 2 + 0.1 + k * 0.14, H + 0.3, -0.1))
  serie(16, (k) => at.bille('terre', ['#4f8a3f', '#6ba552', '#3f7534'][k % 3], -l / 2 + 0.4 + k * 0.54, H + 1.15 + alea(k + 5) * 0.25, -0.45, 0.24 + alea(k) * 0.12, 7))
}

/** Les façades où l'on peut regarder les voisins : la hauteur de chaque balcon de la maison. */
export const BALCONS = [1, 2, 3, 4].map((f) => ({ x: milieu('maison') + (f === 1 ? 0.1 : f % 2 ? -2.85 : 2.85), y: 3.6 + f * 2.7, z: MUR + 0.42 }))

/** La façade d'un lieu ; son milieu est en x = 0, son mur en z = 0. */
export function facade(id: LieuId): { groupe: Group; triangles: number } {
  const at = new Atelier()
  const large = lieuDe(id).x1 - lieuDe(id).x0
  if (id === 'caserne') caserne(at, large)
  else if (id === 'maison') maison(at, large)
  else {
    immeuble(at, 0, { n: 4, i: ['courses', 'boulangerie', 'immeuble', 'pharmacie', 'bricolage', 'animalerie'].indexOf(id) + 2, boutique: boutique(id), porte: id === 'immeuble' ? 2 : -1 })
    if (id === 'pharmacie') croix(at, 3.4, 4.1)
    if (id === 'animalerie') pendue(at, 3.7, 4.2, id, '#b5501f', (c) => { for (const [x, y, a, b] of [[128, 162, 50, 40], [66, 116, 19, 26], [104, 78, 21, 29], [152, 78, 21, 29], [190, 116, 19, 26]]) O(c, '#e8743a', x, y, a, b) })
    if (id === 'courses') pendue(at, 3.7, 4.2, id, '#2f6b3a', (c) => { R(c, '#b98a52', 58, 128, 140, 78, 14); c.strokeStyle = '#8a5a36'; c.lineWidth = 13; c.beginPath(); c.arc(128, 128, 62, 3.14, 6.28); c.stroke(); O(c, '#e8343f', 96, 120, 26); O(c, '#ffc531', 138, 114, 27); O(c, '#5fae4e', 170, 124, 20) })
    if (id === 'boulangerie') pendue(at, 3.7, 4.2, id, '#7d2a26', (c) => { c.lineCap = 'round'; for (const [f, e] of [['#a8642a', 62], ['#e0a04e', 48]] as const) { c.strokeStyle = f; c.lineWidth = e; c.beginPath(); c.arc(128, 156, 66, 3.3, 6.1); c.stroke() } c.strokeStyle = '#a8642a'; c.lineWidth = 6; for (const a of [3.9, 4.45, 5, 5.5]) { c.beginPath(); c.moveTo(128 + Math.cos(a) * 44, 156 + Math.sin(a) * 44); c.lineTo(128 + Math.cos(a) * 90, 156 + Math.sin(a) * 90); c.stroke() } })
    if (id === 'bricolage') pendue(at, 3.7, 4.2, id, '#24507f', (c) => { c.translate(128, 128); c.rotate(0.6); R(c, '#c98d52', -15, -50, 30, 150, 10); R(c, '#5d6475', -66, -94, 132, 52, 12); R(c, '#aab1bd', -58, -88, 100, 12, 6) })
  }
  const f = at.finir()
  f.groupe.position.set(milieu(id), 0, MUR)
  return f
}

/** Les cageots de fruits et de légumes, devant le magasin. */
function primeurs(at: Atelier, x: number, z: number) {
  const etals = [['#e8343f', '#c92d34'], ['#ffc531', '#f0b020'], ['#5fae4e', '#74c06a'], ['#f0803c', '#ff9a4a'], ['#8e4fb0', '#7a3f9a'], ['#f2e27a', '#e8d35a'], ['#d8343a', '#ff6a5c'], ['#4f9d5b', '#8fd06a']]
  for (const [r, y, d] of [[0, 0.56, -0.24], [1, 0.26, 0.24]]) serie(4, (i) => {
    const [X, f] = [x - 1.44 + i * 0.96, etals[i + r * 4]]
    at.boite('bois', 0.88, y, 0.4, '#8a5a36', X, 0, z + d - 0.03)
    at.boite('bois', 0.9, 0.16, 0.05, '#c99a62', X, y, z + d + 0.23)
    for (const s of [-1, 1]) at.boite('bois', 0.04, 0.16, 0.46, '#c99a62', X + s * 0.43, y, z + d)
    serie(15, (k) => at.bille('terre', f[k % 2], X - 0.32 + (k % 5) * 0.16, y + 0.1 + (k > 9 ? -0.02 : 0.07), z + d - 0.14 + Math.floor(k / 5) * 0.14, 0.092, 9))
    at.boite('uni', 0.26, 0.16, 0.02, '#fffdf6', X, y + 0.3, z + d - 0.2)
    at.bille('uni', f[0], X, y + 0.38, z + d - 0.185, [0.05, 0.05, 0.012], 8)
  })
}

/** Ce qui ne bouge jamais : le bout de la rue, la cour derrière, le mobilier du trottoir d'en face. */
export function alentours(): Group {
  const at = new Atelier()
  const m = (ROUTE.z0 + ROUTE.z1) / 2
  for (const s of [-1, 1]) {
    const x = s < 0 ? -20 : LARGE + 20
    at.plan('bitume', 40, ROUTE.z1 - ROUTE.z0, '#8d8b8d', x, 0, m, { rx: -Math.PI / 2 }, [0, 0, 8, 1])
    at.plan('dalle', 40, ROUTE.z0 - MUR, '#cbbfae', x, 0, (MUR + ROUTE.z0) / 2, { rx: -Math.PI / 2 }, [0, 0, 10, 0.9])
    at.plan('dalle', 40, 9, '#cbbfae', x, 0, ROUTE.z1 + 4.5, { rx: -Math.PI / 2 }, [0, 0, 10, 2.2])
    serie(3, (i) => at.dans(s < 0 ? -6.3 - i * 12.7 : LARGE + 6.3 + i * 12.7, 0, MUR, 0, () => auLoin(at, 12.6, i + (s < 0 ? 0 : 2), 16 + (i % 2))))
  }
  at.plan('dalle', LARGE, 8, '#cbbfae', LARGE / 2, -0.01, 23.9, { rx: -Math.PI / 2 }, [0, 0, LARGE / 4, 2])
  wallace(at, 18.2, 18.4)
  primeurs(at, milieu('courses') - 2.1, MUR + 0.6)
  return at.finir().groupe
}
/** La colonne d'affiches : à part, car le camion des pompiers passe derrière. */
export function colonne(): Group {
  const at = new Atelier()
  morris(at, 35.4, 18.2)
  return at.finir().groupe
}
/** Les immeubles de la cour, que l'on devine au-dessus des pièces. */
export function cour(): Group {
  const at = new Atelier()
  serie(6, (i) => at.dans(2 + i * 12.6, 0, -0.5, 0, () => auLoin(at, 12.6, i, 17)))
  return at.finir().groupe
}
/** Les toits de Paris, vus de la terrasse. */
export function toits(): Group {
  const at = new Atelier()
  serie(24, (i) => at.dans(-38 + (i % 8) * 13.4 + (i >> 3) * 5, 0, -15 - (i >> 3) * 13, 0, () => auLoin(at, 12.6, i, 13 + alea(i + 4) * 2.4 - (i >> 3))))
  return at.finir().groupe
}
