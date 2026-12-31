import { bille, boite, cone, tube, type Pieces } from '../../appartement/decor/formes'
import { en } from '../../appartement/personnages/soin'
import { anneau } from '../../appartement/personnages/formes'
import { ligne } from '../../velo/longtail'
import { alea, pave, serie, touffe } from '../decor/nature'
import { SIEGES } from './plan'

/* Ce que l'on trouve à la montagne : chalets, sapins, télésiège, luges, skis, boules de neige. `y` est le dessous. */

const PI = Math.PI
export const NEIGE = '#f4f8fd'
const [CLAIR, FONCE, POUTRE] = ['#b98352', '#8a5a36', '#5a3a26']

/** Un chalet en rondins, sa porte et ses fenêtres vers les z positifs. `comptoir` : une grande ouverture, pour servir le chocolat. */
export function chalet(l: number, p: number, h: number, volet: string, comptoir = false): { corps: Pieces; lumiere: Pieces } {
  const z = p / 2
  const rangs = Math.round((h - 0.5) / 0.32)
  const pente = 0.62
  const toit = l / 2 / Math.cos(pente) + 0.75
  const faite = h + Math.tan(pente) * (l / 2)
  const fenetre = (x: number, y: number, f: number, e: number): Pieces => [
    boite(f + 0.16, e + 0.16, 0.08, '#fff3dc', x, y - 0.08, z + 0.05, {}, 0.02), pave(0.05, e, 0.1, '#fff3dc', x, y, z + 0.07), pave(f, 0.05, 0.1, '#fff3dc', x, y + e / 2, z + 0.07),
    ...[-1, 1].flatMap((s) => [boite(f * 0.5, e + 0.1, 0.06, volet, x + s * (f * 0.75 + 0.1), y - 0.05, z + 0.06, {}, 0.02), pave(0.1, 0.1, 0.03, NEIGE, x + s * (f * 0.75 + 0.1), y + e * 0.45, z + 0.09, { rz: PI / 4 })]),
    boite(f + 0.3, 0.16, 0.24, CLAIR, x, y - 0.26, z + 0.16, {}, 0.02), ...(comptoir ? serie(5, (i) => bille(i % 2 ? '#e8483f' : NEIGE, x - f / 2 + (f * i) / 4, y - 0.06, z + 0.18, 0.075)) : []),
  ]
  const vitre = (x: number, y: number, f: number, e: number) => pave(f, e, 0.04, '#ffd98a', x, y, z + 0.07)
  const corps: Pieces = [
    ...en('pierre', [pave(l + 0.1, 0.5, p + 0.1, '#96989b', 0, 0, 0)]),
    pave(l - 0.12, h - 0.5, p - 0.12, FONCE, 0, 0.5, 0),
    ...serie(rangs, (i) => [-1, 1].map((s) => tube(0.165, 0.165, l + 0.3, i % 2 ? CLAIR : '#a8764a', 0, 0.66 + i * 0.32 - (l + 0.3) / 2, s * (z - 0.08), { rz: PI / 2 }, 8))).flat(),
    ...serie(rangs, (i) => [-1, 1].map((s) => tube(0.165, 0.165, p + 0.3, i % 2 ? '#a8764a' : CLAIR, s * (l / 2 - 0.08), 0.66 + i * 0.32 - (p + 0.3) / 2, 0, { rx: PI / 2 }, 8))).flat(),
    // Le pignon, puis les deux pans du toit et leur épaisse couche de neige.
    ...serie(Math.ceil((faite - h) / 0.3), (i) => pave(Math.max(0.2, (l * (faite - h - i * 0.3)) / (faite - h)), 0.3, p - 0.15, i % 2 ? CLAIR : '#a8764a', 0, h + i * 0.3 - 0.12, 0)),
    ...[-1, 1].flatMap((s) => {
      const [cx, cy] = [s * Math.cos(pente) * (toit / 2 - 0.02), faite - Math.sin(pente) * (toit / 2)]
      return [
        boite(toit, 0.14, p + 1.3, POUTRE, cx, cy, 0.1, { rz: -s * pente }, 0.03),
        boite(toit + 0.06, 0.3, p + 1.36, NEIGE, cx + s * 0.12, cy + 0.19, 0.1, { rz: -s * pente }, 0.14),
        boite(toit + 0.1, 0.24, 0.12, CLAIR, cx, cy - 0.06, z + 0.72, { rz: -s * pente }, 0.03),
      ]
    }),
    ...serie(comptoir ? Math.round(l / 0.55) : 0, (i) => cone(0.055, 0.22 + alea(i) * 0.25, '#dff0fb', -l / 2 - 0.45 + (i * (l + 0.9)) / Math.round(l / 0.55), 0, z + 0.74, { rx: PI })).map((g, i) => {
      const x = -l / 2 - 0.45 + (i * (l + 0.9)) / Math.round(l / 0.55)
      return g.translate(0, faite - Math.abs(x) * Math.tan(pente) - 0.16, 0)
    }),
    // La cheminée
    ...en('pierre', [boite(0.62, 1.7, 0.62, '#a9abad', l * 0.27, faite - 1.1, -p * 0.15, {}, 0.04)]), boite(0.76, 0.22, 0.76, NEIGE, l * 0.27, faite + 0.58, -p * 0.15, {}, 0.1),
  ]
  const lumiere: Pieces = []
  if (comptoir) {
    // L'ouverture, le comptoir, et le store rayé.
    corps.push(pave(3.3, 1.35, 0.1, '#5a3a26', 0.9, 1.0, z + 0.05), boite(3.7, 0.14, 0.62, '#c98d52', 0.9, 0.92, z + 0.26, {}, 0.03), pave(3.5, 0.5, 0.08, FONCE, 0.9, 0.44, z + 0.32))
    corps.push(...serie(8, (i) => boite(0.47, 0.06, 0.95, i % 2 ? '#fff3dc' : '#e8483f', -0.75 + i * 0.47, 2.42, z + 0.45, { rx: 0.42 }, 0.02)))
    corps.push(...serie(5, (i) => tube(0.09, 0.075, 0.17, ['#f07a62', '#3a8ee6', '#1fb3a6', '#ffc531', '#e85d9e'][i], -0.3 + i * 0.3, 1.62, z + 0.12)), pave(1.8, 0.05, 0.24, CLAIR, 0.3, 1.58, z + 0.12))
    lumiere.push(pave(3.2, 0.12, 0.04, '#ffd98a', 0.9, 2.2, z + 0.12))
    corps.push(boite(1, 1.8, 0.1, volet, -2.25, 0.1, z + 0.08, {}, 0.04), bille('#e8b93f', -1.9, 1, z + 0.17, 0.05), anneau('#2f6b4a', 0.24, 0.07, { x: -2.25, y: 1.35, z: z + 0.18 }), bille('#e8483f', -2.25, 1.12, z + 0.25, [0.12, 0.07, 0.05]))
  } else {
    corps.push(boite(0.95, 1.7, 0.1, volet, 0, 0.1, z + 0.08, {}, 0.04), bille('#e8b93f', 0.33, 0.95, z + 0.17, 0.05), ...[-1, 1].flatMap((s) => fenetre(s * l * 0.3, 1.05, 0.7, 0.75)))
    lumiere.push(...[-1, 1].map((s) => vitre(s * l * 0.3, 1.05, 0.7, 0.75)))
  }
  if (faite - h > 1.3) {
    corps.push(...fenetre(0, h + 0.35, 0.75, 0.6))
    lumiere.push(vitre(0, h + 0.35, 0.75, 0.6))
  }
  return { corps, lumiere }
}

/** Un sapin chargé de neige. Très simple : il y en a des centaines. */
export const sapinDePiste = (t = 1): Pieces => [
  tube(0.14 * t, 0.2 * t, 0.8 * t, '#6b4a32', 0, -0.2, 0, {}, 5),
  ...serie(4, (i) => [
    tube(0, (1.15 - i * 0.23) * t, 1.35 * t, ['#2f6b4a', '#37774f', '#2f6b4a', '#3f8558'][i], 0, (0.5 + i * 0.8) * t, 0, { ry: i }, 8),
    tube(0, (0.93 - i * 0.19) * t, 1.1 * t, NEIGE, 0, (0.84 + i * 0.8) * t, 0, { ry: i }, 8),
  ]).flat(),
]
/** Le grand sapin décoré de la place. */
export function sapinDeNoel(): { corps: Pieces; lumiere: Pieces } {
  const etages = 6
  const r = (y: number) => 1.75 * (1 - (y - 0.6) / 5.6)
  const boules = serie(46, (i) => {
    const y = 0.95 + (i / 46) * 4.2
    const a = i * 2.39996
    return { x: Math.sin(a) * r(y) * 0.93, y, z: Math.cos(a) * r(y) * 0.93 }
  })
  return {
    corps: [
      tube(0.18, 0.26, 0.8, '#6b4a32', 0, 0, 0, {}, 10), tube(0.62, 0.5, 0.42, '#c8483f', 0, 0, 0, {}, 20),
      ...serie(etages, (i) => tube(0.02, 1.78 - i * 0.28, 1.5, ['#2f6b4a', '#37774f'][i % 2], 0, 0.5 + i * 0.76, 0, { ry: i * 0.4 }, 14)), ...serie(etages, (i) => tube(0, 1.1 - i * 0.17, 0.85, NEIGE, 0, 1.18 + i * 0.76, 0, { ry: i * 0.4 }, 14)),
      ...en('laque', boules.filter((_, i) => i % 2).map((b, i) => bille(['#e8483f', '#ffc531', '#3a8ee6', '#e85d9e'][i % 4], b.x, b.y, b.z, 0.115))),
    ],
    lumiere: [...boules.filter((_, i) => i % 2 === 0).map((b) => bille('#ffe08a', b.x, b.y, b.z, 0.06)), ...serie(5, (i) => cone(0.13, 0.42, '#ffd23f', 0, 0, 0).translate(0, 0.02, 0).rotateZ((i * PI * 2) / 5).translate(0, 6.05, 0)), bille('#ffd23f', 0, 6.05, 0, 0.15)],
  }
}

// ---------- Le télésiège ----------
export const pylone = (h: number): Pieces => [tube(0.16, 0.26, h, '#5f8fb8', 0, 0, 0, {}, 12), pave(SIEGES.ecart * 2 + 0.7, 0.2, 0.26, '#4b7aa3', 0, h - 0.12, 0, {}), ...[-1, 1].flatMap((s) => [tube(0.16, 0.16, 0.1, '#3a3d45', s * SIEGES.ecart, h + 0.14, -0.05, { rx: PI / 2 }, 14), pave(0.06, 0.3, 0.06, '#4b7aa3', s * SIEGES.ecart, h - 0.02, 0.12, {})]), pave(SIEGES.ecart * 2 + 0.8, 0.1, 0.34, NEIGE, 0, h + 0.08, 0, {}), touffe(NEIGE, 0, 0.05, 0, [0.75, 0.3, 0.7])]
/** Un siège, accroché à son câble en y = 0. On y est assis à y = `ASSISE`. */
export const ASSISE = -2.1
export const siege = (c: string): Pieces => [
  tube(0.035, 0.035, 1.35, '#8d95a8', 0, -1.35, -0.12, {}, 8), tube(0.09, 0.09, 0.2, '#3a3d45', 0, -0.1, 0, { rz: PI / 2 }, 10), pave(1.86, 0.06, 0.06, '#8d95a8', 0, -1.4, -0.12, {}),
  ...[-1, 1].map((s) => pave(0.06, 0.75, 0.06, '#8d95a8', s * 0.9, -2.12, -0.16, {})),
  pave(1.8, 0.1, 0.55, c, 0, ASSISE - 0.1, 0.1, {}), pave(1.8, 0.62, 0.1, c, 0, ASSISE - 0.02, -0.2, { rx: -0.12 }), pave(1.86, 0.05, 0.05, '#ffc531', 0, ASSISE + 0.38, 0.5, {}), ...[-1, 1].map((s) => pave(0.05, 0.05, 0.62, '#ffc531', s * 0.9, ASSISE + 0.38, 0.2, {})),
]
/** La gare du bas : un toit sur quatre pieds, et la grande roue du câble. */
export const gare = (): Pieces => [
  ...[-1, 1].flatMap((s) => [-1, 1].map((d) => boite(0.26, 4.6, 0.26, '#4b7aa3', s * 2.15, 0, d * 1.25, {}, 0.04))), boite(5.2, 0.24, 3.4, '#e8483f', 0, 4.6, 0, {}, 0.06), boite(5.3, 0.32, 3.5, NEIGE, 0, 4.82, 0, {}, 0.15),
  boite(5.2, 0.5, 0.1, '#fff3dc', 0, 4.1, 1.72, {}, 0.03), ...serie(3, (i) => cone(0.26 - (i % 2) * 0.05, 0.36, i % 2 ? '#7fb0d8' : '#5f8fc0', -0.35 + i * 0.35, 4.14, 1.79, { t: [1, 1, 0.12] })),
  boite(1.1, 1.7, 0.9, '#fff3dc', -1.5, 0, -0.5, {}, 0.05), boite(0.75, 0.6, 0.06, '#8fc4e0', -1.5, 0.9, -0.03, {}, 0.02),
]
export const roueCable = (): Pieces => [anneau('#3a3d45', SIEGES.ecart, 0.09, { rx: PI / 2 }), ...serie(4, (i) => boite(SIEGES.ecart * 2, 0.07, 0.1, '#8d95a8', 0, 0, 0, { ry: (i * PI) / 4 }, 0.02)), tube(0.2, 0.2, 0.3, '#3a3d45', 0, -0.1, 0)]

// ---------- Sur les pistes ----------
/** Un petit drapeau de porte, planté dans la neige. */
export const fanionPorte = (c: string, s: number): Pieces => [tube(0.035, 0.035, 1.7, c, 0, -0.3, 0, {}, 6), pave(0.46, 0.3, 0.03, c, s * 0.25, 1.04, 0, {}), touffe(NEIGE, 0, 0, 0, [0.22, 0.12, 0.22])]
/** Un tremplin de neige bien tassée, avec ses bandes de couleur : on le monte en allant vers les z positifs. */
export const tremplin = (): Pieces => [
  boite(2.8, 1.3, 2.5, NEIGE, 0, -0.98, -0.1, { rx: -0.3 }, 0.12),
  ...serie(3, (i) => boite(0.5, 0.03, 0.62, '#7cb4e8', 0, 0.345 - (1 - i) * 0.19, -0.1 + (i - 1) * 0.62, { rx: -0.3 }, 0.01)),
  ...[-1, 1].flatMap((s) => [boite(0.12, 0.12, 2.5, '#e8483f', s * 1.36, 0.32, -0.1, { rx: -0.3 }, 0.04), tube(0.03, 0.03, 1.5, '#ffc531', s * 1.5, 0, 0.95, {}, 6), bille('#ffc531', s * 1.5, 1.5, 0.95, 0.09)]),
]
export const tasDeNeige = (): Pieces => [touffe(NEIGE, 0, 0.12, 0, [0.72, 0.52, 0.62]), touffe(NEIGE, 0.42, 0.05, 0.12, [0.4, 0.3, 0.4]), touffe('#e6eef8', -0.42, 0.04, 0.05, [0.42, 0.32, 0.4])]
/** Une arche de neige au-dessus de la piste de luge. */
export const arche = (r: number): Pieces => serie(13, (i) => {
  const a = (i / 12) * PI
  return pave(0.62, 0.62, 0.7, i % 2 ? '#dfeaf7' : NEIGE, Math.cos(a) * r, Math.sin(a) * r - 0.3, 0, { rz: a })
})
/** Une étoile dorée à attraper. */
export const etoile = (): Pieces => [...serie(5, (i) => cone(0.15, 0.34, '#ffc531', 0, 0.1, 0, { t: [1, 1, 0.55] }).rotateZ((i * PI * 2) / 5)), bille('#ffd23f', 0, 0, 0, [0.19, 0.19, 0.11])]

// ---------- De quoi glisser ----------
export type Glisse = 'skis' | 'surf' | 'bois' | 'bouee' | 'bob'
/** Il avance vers les z positifs ; les pieds, ou les fesses, sont juste au-dessus. */
export function engin(g: Glisse): Pieces {
  if (g === 'skis') return [-1, 1].flatMap((s) => [boite(0.13, 0.035, 1.5, '#e8483f', s * 0.13, 0, 0.12, {}, 0.015), boite(0.13, 0.035, 0.26, '#e8483f', s * 0.13, 0.055, 0.95, { rx: -0.5 }, 0.015), boite(0.07, 0.012, 0.9, '#ffc531', s * 0.13, 0.034, 0.1, {}, 0.004), boite(0.15, 0.07, 0.3, '#33405c', s * 0.13, 0.03, 0, {}, 0.02)])
  if (g === 'surf') return [boite(0.34, 0.045, 1.15, '#8e6cef', 0, 0, 0, {}, 0.02), ...[-1, 1].map((s) => tube(0.17, 0.17, 0.045, '#8e6cef', 0, 0.035, s * 0.6, { rx: -s * 0.35 }, 18)), boite(0.2, 0.012, 0.8, '#ffc531', 0, 0.042, 0, {}, 0.004), ...[-1, 1].map((s) => boite(0.3, 0.06, 0.16, '#33405c', 0, 0.045, s * 0.22, {}, 0.02))]
  if (g === 'bois') return [
    ...[-1, 1].flatMap((s) => [ligne('#c8483f', 0.035, [[s * 0.33, 0.03, -0.95], [s * 0.33, 0.03, 0.75], [s * 0.33, 0.14, 1.02], [s * 0.33, 0.42, 1.12], [s * 0.33, 0.5, 0.98]], 20), ...[-0.7, 0, 0.6].map((z) => boite(0.05, 0.24, 0.05, CLAIR, s * 0.3, 0.05, z, {}, 0.01))]),
    ...serie(5, (i) => boite(0.13, 0.05, 1.75, i % 2 ? CLAIR : '#c98d52', -0.29 + i * 0.145, 0.28, -0.1, {}, 0.02)), tube(0.025, 0.025, 0.66, CLAIR, 0, 0.17, 0.98, { rz: PI / 2 }, 8),
  ]
  if (g === 'bouee') return [anneau('#3a8ee6', 0.5, 0.23, { y: 0.23, rx: PI / 2 }), ...serie(6, (i) => anneau('#ffc531', 0.235, 0.03, { x: Math.sin((i * PI) / 3) * 0.5, z: Math.cos((i * PI) / 3) * 0.5, y: 0.23, ry: (i * PI) / 3 + PI / 2 }, PI * 2)), tube(0.42, 0.42, 0.06, '#2c74c4', 0, 0.1, 0), ...[-1, 1].map((s) => anneau('#23262b', 0.1, 0.022, { x: s * 0.6, y: 0.42, rz: s * 0.7, ry: PI / 2 }, PI))]
  return [
    bille('#e8483f', 0, 0.2, 0, [0.42, 0.24, 0.85]), boite(0.6, 0.1, 1.15, '#c8362e', 0, 0.28, -0.08, {}, 0.04), pave(0.5, 0.02, 0.95, '#33405c', 0, 0.38, -0.08), ...[-1, 1].flatMap((s) => [boite(0.08, 0.14, 1.2, '#e8483f', s * 0.33, 0.3, -0.1, {}, 0.04), boite(0.05, 0.05, 1.5, '#8d95a8', s * 0.24, 0, 0, {}, 0.02), boite(0.05, 0.34, 0.06, '#ffc531', s * 0.42, 0.32, 0.18, { rx: 0.25 }, 0.02)]), boite(0.1, 0.02, 0.6, '#fff8ec', 0, 0.42, 0.45, { rx: 0.25 }, 0.005),
  ]
}
/** La hauteur où l'on est assis sur chaque luge. */
export const ASSIS: Partial<Record<Glisse, number>> = { bois: 0.34, bouee: 0.2, bob: 0.4 }

// ---------- Au village ----------
/** Un mur de briques de neige. */
export const fort = (l: number, h = 0.95): Pieces => {
  const [bl, bh] = [0.46, 0.27]
  const n = Math.round(l / bl)
  return serie(Math.round(h / bh), (r) => serie(n - (r % 2), (i) => {
    const x = -l / 2 + (i + 0.5 + (r % 2) * 0.5) * bl
    return boite(bl - 0.02, bh, 0.42, ['#f4f8fd', '#e3edf8', '#ecf3fb'][Math.floor(alea(i * 3 + r * 11 + l) * 3)], x, r * bh, -((x / l) ** 2) * 0.5, { ry: (x / l) * 0.7 }, 0.06)
  })).flat()
}
export const boule = (r = 0.12): Pieces => [bille(NEIGE, 0, 0, 0, r)]
/** Une balustrade basse autour de la glace. */
export function rebord(l: number, p: number): Pieces {
  const tas = (x: number, z: number, i: number) => touffe(i % 2 ? '#e8f0f9' : NEIGE, x, 0, z, [0.52 + alea(i) * 0.16, 0.2 + alea(i + 7) * 0.12, 0.34 + alea(i + 3) * 0.1])
  const [n, m] = [Math.round(l / 0.6), Math.round(p / 0.6)]
  return [
    ...serie(n + 1, (i) => [-1, 1].map((s) => tas(-l / 2 + (i * l) / n, s * (p / 2 + 0.22), i + s * 50 + 60))).flat(), ...serie(m + 1, (i) => [-1, 1].map((s) => tas(s * (l / 2 + 0.22), -p / 2 + (i * p) / m, i + s * 70 + 90))).flat(),
    ...[-1, 1].flatMap((s) => [-1, 1].flatMap((d) => [tube(0.05, 0.05, 1.5, '#e8483f', s * (l / 2 + 0.3), 0, d * (p / 2 + 0.3), {}, 8), bille('#ffc531', s * (l / 2 + 0.3), 1.55, d * (p / 2 + 0.3), 0.1)])),
  ]
}
/** Des fanions de couleur entre deux poteaux. */
export function guirlande([x0, y0, z0]: [number, number, number], [x1, y1, z1]: [number, number, number]): Pieces {
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.55)
  const ou = (k: number): [number, number, number] => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * PI) * 0.45, z0 + (z1 - z0) * k]
  return [ligne('#8d95a8', 0.012, serie(9, (i) => ou(i / 8))), ...serie(n - 1, (i) => { const [x, y, z] = ou((i + 1) / n); return cone(0.14, 0.26, ['#e8483f', '#ffc531', '#3a8ee6', '#1fb3a6'][i % 4], x, y - 0.27, z, { rx: PI, ry: -Math.atan2(z1 - z0, x1 - x0), t: [1, 1, 0.12] }) })]
}
/** Des skis plantés dans la neige, devant le chalet. */
export const skisPlantes = (): Pieces => serie(6, (i) => boite(0.1, 1.65, 0.03, ['#e8483f', '#3a8ee6', '#ffc531'][Math.floor(i / 2)], i * 0.13 + Math.floor(i / 2) * 0.14, -0.05, 0, { rz: (i % 2 ? 1 : -1) * 0.035, rx: -0.08 }, 0.013))
export const panneau = (): Pieces => [tube(0.06, 0.07, 1.7, '#8a5a36', 0, 0, 0, {}, 8), ...serie(3, (i) => boite(0.95, 0.24, 0.06, ['#4f8fe0', '#ffc531', '#e8483f'][i], (i % 2 ? -1 : 1) * 0.16, 0.85 + i * 0.29, 0.05, { ry: (i - 1) * 0.12 }, 0.03)), boite(0.3, 0.12, 0.3, NEIGE, 0, 1.68, 0, {}, 0.05)]
