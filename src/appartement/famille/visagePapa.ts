import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, SphereGeometry, Vector3 } from 'three'
import { piece } from '../../modules/jeux/course3d/outils'
import { fonce, melange } from '../../personnage/dessin'
import { boule, calotte, deux, perle, serie, type Pieces } from '../personnages/formes'
import { coiffer, en } from '../personnages/soin'
import { habiller, souderMatieres } from '../../rendu/matieres'
import { fuseau, lisser } from '../personnages/fuseau'

/*
 * Le visage de Papa, d'après son portrait : cheveux bruns courts en dégradé, barbe d'une semaine.
 * La barbe est peinte dans la peau, sans bord, et le nez fait partie du visage.
 */
export const PEAU = '#f0c5a2'
const POIL = '#4d2e1c'
const T: [number, number, number] = [0.525, 0.57, 0.505]
const alea = (i: number) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s) }
const doux = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const cloche = (x: number, l: number) => Math.exp(-((x / l) ** 2))

/** La mâchoire un peu carrée, le menton, le nez et le creux des yeux. */
const largeur = (y: number) => 1 + 0.05 * cloche(y + 0.27, 0.15) - 0.03 * doux(y, 0.1, 0.5)
const relief = (x: number, y: number) =>
  0.1 * cloche(x, 0.047 + 0.02 * doux(-y, 0.06, 0.16)) * (y > -0.135 ? cloche(y + 0.135, 0.085) : cloche(y + 0.135, 0.038)) + 0.022 * cloche(Math.abs(x) - 0.052, 0.026) * cloche(y + 0.148, 0.026) +
  0.028 * cloche(x, 0.15) * cloche(y + 0.42, 0.085) - 0.012 * cloche(Math.abs(x) - 0.2, 0.1) * cloche(y + 0.02, 0.1)
const zDe = (x: number, y: number) => T[2] * Math.sqrt(Math.max(0.02, 1 - (x / largeur(y) / T[0]) ** 2 - (y / T[1]) ** 2)) + relief(x, y)

/** De 0 (peau nue) à 1 (barbe la plus fournie). */
function barbe(x: number, y: number, z: number): number {
  const a = Math.abs(Math.atan2(x, z)), bord = a < 0.32 ? -0.178 - 0.02 * doux(a, 0, 0.32) : a < 0.75 ? -0.198 - 0.05 * doux(a, 0.32, 0.6) : -0.248 + 0.3 * doux(a, 0.8, 1.32)
  let m = doux(bord - y, -0.028, 0.05) * (1 - doux(a, 1.5, 1.72))
  m *= 0.8 + 0.2 * cloche(x, 0.2)
  // Jamais sur le bout du nez
  if (z > 0) m *= 1 - cloche(x, 0.075) * doux(y, -0.2, -0.178)
  // Autour des lèvres, la peau se voit
  m *= 1 - 0.95 * cloche(Math.hypot(x / 0.125, (y + 0.262) / 0.036) ** 2, 1)
  return m * (1 - 0.5 * doux(-y, 0.47, 0.56))
}

function crane(): BufferGeometry {
  const g = piece(new SphereGeometry(1, 88, 66), PEAU, { t: T }), p = g.getAttribute('position'), c = g.getAttribute('color'), t = new Color()
  const [joue, nez, ombre, poil, tempe] = [melange(PEAU, '#ee6a55', 0.42), melange(PEAU, '#d8583a', 0.2), melange(fonce(PEAU, 0.12), '#8a3a1c', 0.16), melange(PEAU, '#5a3826', 0.62), POIL].map((k) => new Color(k))
  for (let i = 0; i < p.count; i++) {
    const [x0, y, z0] = [p.getX(i), p.getY(i), p.getZ(i)], x = x0 * largeur(y), z = z0 > 0 ? z0 + relief(x, y) * doux(z0, 0.02, 0.2) : z0
    p.setXYZ(i, x, y, z); t.setRGB(c.getX(i), c.getY(i), c.getZ(i))
    if (z > 0) { t.lerp(joue, 0.75 * cloche(Math.abs(x) - 0.3, 0.105) * cloche(y + 0.15, 0.07)); t.lerp(nez, 0.75 * cloche(x, 0.075) * cloche(y + 0.14, 0.06)); t.lerp(ombre, 0.5 * cloche(x, 0.06) * cloche(y + 0.178, 0.014) + 0.28 * cloche(Math.abs(x) - 0.066, 0.02) * cloche(y + 0.14, 0.035)) }
    t.lerp(ombre, 0.3 * doux(Math.abs(x), 0.4, 0.54))
    // Des poils un peu irréguliers : c'est une barbe, pas une tache
    const grain = 0.86 + 0.28 * alea(Math.round(x * 60) * 71 + Math.round(y * 60) * 1543 + Math.round(z * 60) * 17)
    t.lerp(poil, Math.min(0.92, barbe(x, y, z) * grain * 0.88))
    const a = Math.abs(Math.atan2(x, z)); t.lerp(tempe, doux(a, 1.12, 1.34) * doux(y, -0.06, 0.12) * 0.9)
    c.setXYZ(i, t.r, t.g, t.b)
  }
  lisser(g)
  return habiller(g, 'peau')
}
const surPeau = (pts: [number, number][], plus = 0): Vector3[] => pts.map(([x, y]) => new Vector3(x, y, zDe(x, y) + plus))
const trait = (c: string, pts: [number, number][], r: (k: number) => number, plus = 0) => fuseau(c, new CatmullRomCurve3(surPeau(pts, plus)), r, 14, 7)

/** Une demi-lune posée sur la peau : la bouche ouverte et ce qu'elle contient. */
function croissant(c: string, l: number, de: number, a: number, plus: number): BufferGeometry {
  const [n, m] = [18, 4], pos: number[] = [], ind: number[] = []
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const u = (i / n) * 2 - 1, x = u * l, q = (x / 0.118) ** 2, h = 0.094 * Math.max(0, 1 - q) ** 0.6, y = -0.238 - 0.016 * (1 - q) - h * (de + ((a - de) * k) / m); pos.push(x, y, zDe(x, y) + plus); if (i && k) { const A = (i - 1) * (m + 1) + k - 1, B = i * (m + 1) + k - 1; ind.push(A, A + 1, B, B, A + 1, B + 1) } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ind); g.computeVertexNormals()
  return piece(g, c)
}
export function visagePapa(rire = false): BufferGeometry {
  const bouche: Pieces = rire
    ? [
      // Il rit : la bouche ouverte, les dents du haut et la langue
      croissant('#5a1d18', 0.118, 0, 1, 0.004), croissant('#fffaf0', 0.1, 0.02, 0.3, 0.008), croissant('#d9736a', 0.062, 0.66, 0.97, 0.007),
      trait('#8f4238', [[-0.118, -0.238], [-0.06, -0.25], [0, -0.254], [0.06, -0.25], [0.118, -0.238]], (k) => 0.008 + 0.004 * Math.sin(Math.PI * k), 0.004),
    ]
    : [
      trait('#cf8672', [[-0.075, -0.268], [0, -0.284], [0.075, -0.268]], (k) => 0.004 + 0.0155 * Math.sin(Math.PI * k), -0.004),
      trait('#6b2c22', [[-0.142, -0.222], [-0.08, -0.254], [0, -0.265], [0.08, -0.254], [0.142, -0.222]], (k) => 0.0045 + 0.005 * Math.sin(Math.PI * k), 0.006),
    ]
  return souderMatieres([
    crane(),
    ...en('peau', [
      ...deux((s) => [
        boule(PEAU, s * 0.525, -0.05, -0.01, [0.055, 0.105, 0.075], { ry: s * 0.35 }), boule(melange(PEAU, '#8a3a1c', 0.3), s * 0.562, -0.045, 0.012, [0.022, 0.066, 0.04], { ry: s * 0.35 }),
        // Des sourcils fournis, plus épais près du nez
        trait('#472a1a', [[s * 0.112, 0.128], [s * 0.175, 0.153], [s * 0.24, 0.15], [s * 0.3, 0.118]], (k) => 0.021 * (1 - 0.62 * k) * doux(k, -0.12, 0.1), 0.002),
      ]),
      ...bouche,
    ]),
    ...coiffer([
      calotte(fonce(POIL, 0.1), [0.55, 0.585, 0.54], 1.66, 0.62), calotte(POIL, [0.568, 0.625, 0.56], 1.3, 0.4),
      ...serie(9, (i) => boule(i % 2 ? '#5d3a25' : POIL, -0.3 + i * 0.075, 0.46 + Math.sin(i * 0.4) * 0.06, 0.27 - Math.abs(i - 4) * 0.018, [0.085, 0.09, 0.2], { rz: -0.5, ry: 0.3 })),
    ]),
  ])
}

/** Des yeux d'adulte : un peu plus petits que ceux des enfants, avec de vraies paupières. */
export function yeuxPapa(rire = false): BufferGeometry {
  // Quand il rit, ses yeux se plissent en deux arcs
  if (rire) return souderMatieres(en('peau', deux((s) => [fuseau('#2f1a10', new CatmullRomCurve3([-1, -0.6, 0, 0.6, 1].map((u) => { const [x, y] = [s * 0.2 + u * 0.078, -0.035 + 0.058 * (1 - u * u)]; return new Vector3(x, y, zDe(x, y - 0.02) + 0.006) })), (k) => 0.013 * (0.45 + 0.55 * Math.sin(Math.PI * k)), 14, 7)])))
  return souderMatieres(deux((s) => {
    const x = s * 0.2, z = zDe(0.2, -0.02) + 0.004, ry = s * 0.32, r: [number, number, number] = [0.077, 0.092, 0.044], bas = rire ? 0.5 : 0
    const paupiere = (ouv: number, t: number, c: string, ret = 0) => { const g = piece(new SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, ouv), c, { t: [r[0] * t, r[1] * t, r[2] * t * 1.1], rx: 0.3 + ret }); g.rotateY(ry); return g.translate(x, 0, z - 0.012) }
    return [
      ...en('oeil', [
        boule('#fffaf2', x, 0, z - 0.012, r, { ry }), boule('#6a3c1e', x - s * 0.006, -0.004, z + 0.001, [0.058, 0.073, 0.036], { ry }), boule('#a9713f', x - s * 0.006, -0.026, z + 0.006, [0.038, 0.031, 0.0315], { ry }),
        boule('#160d08', x - s * 0.006, -0.002, z + 0.009, [0.036, 0.047, 0.0322], { ry }), perle('#ffffff', x + 0.022, 0.03, z + 0.039, [0.019, 0.022, 0.01]), perle('#ffffff', x - 0.021, -0.034, z + 0.035, 0.009),
      ]),
      ...en('peau', [paupiere(0.8 + bas * 0.55, 1.1, melange(PEAU, '#a5542f', 0.18)), ...(rire ? [paupiere(0.85, 1.12, melange(PEAU, '#d8583a', 0.16), 2.1)] : [])]),
      ...en('peau', [fuseau('#3a2115', new CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((u) => new Vector3(u * 0.08, 0.036 + (rire ? -0.02 : 0) + 0.036 * (1 - u * u), 0.036 + 0.014 * (1 - u * u) - 0.012 * Math.abs(u)).applyAxisAngle(new Vector3(0, 1, 0), ry).add(new Vector3(x, 0, z - 0.012)))), (k) => 0.0085 * Math.sin(Math.PI * (0.1 + 0.8 * k)), 18, 8)]),
    ]
  }))
}
