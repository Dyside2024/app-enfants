import { BackSide, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, TubeGeometry, CatmullRomCurve3, TorusGeometry, Vector3, Euler } from 'three'
import type { Atelier } from './atelier'
import type { Meteo } from '../app/meteo'
import { couvrir } from '../rendu/temps'
import { alea, bruit, image, matieres, serie, toile, sousLaNeige } from './matieres'
import { jardiniere } from './haussmann'

/* Le mobilier de Paris, les arbres, les monuments et le ciel. */
const [FONTE, VERT, FER] = ['#24332d', '#1f4a38', '#23262b']
type P = [number, number, number]
export const fil = (at: Atelier, nom: string, c: string, r: number, pts: P[], n = 16, cotes = 7) => at.geo(nom, new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), n, r, cotes), c)

// ---------- Les platanes ----------
let formeFeuilles: BufferGeometry | null = null
export const oublierFeuilles = () => { formeFeuilles?.dispose(); formeFeuilles = null }
function houppier(): BufferGeometry {
  if (formeFeuilles) return formeFeuilles
  const [po, no, uv, co]: number[][] = [[], [], [], []]; const M = new Matrix4(), q = new Quaternion(), v = new Vector3(), c = new Color()
  const boules = [[0, 5.4, 0, 1.75], [1.15, 4.7, 0.3, 1.35], [-1.2, 4.8, -0.2, 1.4], [0.2, 4.6, 1.15, 1.3], [-0.2, 4.7, -1.2, 1.3], [0.5, 6.4, -0.2, 1.2], [-0.6, 6.2, 0.4, 1.1]]
  for (let i = 0; i < 620; i++) {
    const [bx, by, bz, br] = boules[i % boules.length]; const a = alea(i) * 6.283, t = Math.acos(1 - 2 * alea(i + 900)), r = br * (0.62 + 0.4 * Math.sqrt(alea(i + 1800)))
    const [x, y, z] = [bx + Math.sin(t) * Math.cos(a) * r, by + Math.cos(t) * r * 0.86, bz + Math.sin(t) * Math.sin(a) * r]
    const n = new Vector3(x, (y - 4.7) * 1.1 + 0.4, z).normalize(); q.setFromEuler(new Euler(alea(i + 5) * 6, alea(i + 6) * 6, alea(i + 7) * 6)); const k = 0.42 + alea(i + 8) * 0.24
    M.compose(new Vector3(x, y, z), q, new Vector3(k, k, k)); const o = 0.42 + 0.58 * Math.min(1, Math.hypot(x, y - 5, z) / 2.2); c.set(['#5f9a3c', '#79b34a', '#4c8534', '#93c255', '#a9c95f'][i % 5]).multiplyScalar(o * (0.8 + 0.25 * Math.max(0, n.y)))
    for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.set(u * 2 - 1, w * 2 - 1, 0).applyMatrix4(M); po.push(v.x, v.y, v.z); no.push(n.x, n.y, n.z); uv.push(u, w); co.push(c.r, c.g, c.b) }
  }
  const g = new BufferGeometry(); for (const [nom, l, t] of [['position', po, 3], ['normal', no, 3], ['uv', uv, 2], ['color', co, 3]] as const) g.setAttribute(nom, new BufferAttribute(new Float32Array(l), t)); return (formeFeuilles = g)
}
export function arbres(at: Atelier, ou: [x: number, z: number, t: number][], grille = true): InstancedMesh {
  const o = new InstancedMesh(houppier(), matieres().feuilles, ou.length), M = new Matrix4()
  ou.forEach(([x, z, t], i) => {
    M.compose(new Vector3(x, 0, z), new Quaternion().setFromEuler(new Euler(0, i * 1.7, 0)), new Vector3(t, t * (0.95 + alea(i) * 0.12), t)); o.setMatrixAt(i, M)
    at.dans(x, 0, z, i, () => {
      at.tour('ecorce', [[0.34, 0], [0.24, 0.25], [0.19, 0.9], [0.17, 2.2], [0.14, 3.5], [0.08, 4.8]], '#c9bfa6', 0, 0, 0, 14)
      for (const [a, b, c] of [[1.2, 4.6, 0.3], [-1.2, 4.7, -0.3], [0.2, 4.7, 1.2], [-0.2, 4.8, -1.2]]) fil(at, 'ecorce', '#b5aa90', 0.06, [[0, 2.9, 0], [a * 0.45, 3.7, c * 0.45], [a, b, c]], 6, 6)
    }, t)
    if (grille) at.dans(x, 0, z, 0, () => { at.geo('terre', new TorusGeometry(0.36, 0.3, 3, 24).rotateX(Math.PI / 2).scale(1, 0.05, 1), '#5a4636', 0, 0.02, 0); for (const r of [0.45, 0.62, 0.8]) at.geo('fer', new TorusGeometry(r, 0.02, 3, 18).rotateX(Math.PI / 2), '#4a4f50', 0, 0.035, 0); serie(12, (k) => at.boite('fer', 0.42, 0.02, 0.03, '#4a4f50', Math.cos(k * 0.5236) * 0.62, 0.025, Math.sin(k * 0.5236) * 0.62, { ry: -k * 0.5236 })) })
  })
  o.castShadow = o.receiveShadow = true; return o
}
// ---------- La rue ----------
export function lampadaire(at: Atelier, x: number, z: number) {
  at.dans(x, 0, z, 0, () => {
    at.tour('fer', [[0.27, 0], [0.27, 0.12], [0.21, 0.16], [0.22, 0.42], [0.14, 0.55], [0.16, 0.62], [0.09, 0.8], [0.075, 1.6], [0.1, 1.66], [0.06, 1.74], [0.05, 3.1], [0.1, 3.16], [0.05, 3.24], [0.12, 3.4]], FONTE, 0, 0, 0, 14)
    fil(at, 'fer', FONTE, 0.02, [[-0.32, 3.05, 0], [0, 3.1, 0], [0.32, 3.05, 0]], 8, 5); at.bille('or', '#c9a24a', 0, 1.66, 0, [0.105, 0.03, 0.105], 10); at.bille('or', '#c9a24a', 0, 0.6, 0, [0.165, 0.025, 0.165], 10)
    at.tour('lueur', [[0.12, 0], [0.23, 0.46], [0.21, 0.47]], '#fff0cc', 0, 3.4, 0, 6); at.tour('fer', [[0.26, 0], [0.24, 0.06], [0.13, 0.24], [0.05, 0.28], [0.05, 0.36], [0, 0.46]], FONTE, 0, 3.86, 0, 6)
    serie(6, (k) => { const a = (k * Math.PI) / 3; fil(at, 'fer', FONTE, 0.012, [[Math.sin(a) * 0.12, 3.4, Math.cos(a) * 0.12], [Math.sin(a) * 0.235, 3.87, Math.cos(a) * 0.235]], 2, 4) })
  })
}
export function banc(at: Atelier, x: number, z: number, ry = 0) {
  at.dans(x, 0, z, ry, () => { for (const s of [-1, 1]) { at.boite('bois', 1.9, 0.045, 0.13, VERT, 0, 0.46, s * 0.12); at.boite('bois', 1.9, 0.045, 0.13, VERT, 0, 0.46, s * 0.28); at.boite('bois', 1.9, 0.14, 0.04, VERT, 0, 0.7, s * 0.09, { rx: s * 0.16 }); at.boite('bois', 1.9, 0.14, 0.04, VERT, 0, 0.88, s * 0.06, { rx: s * 0.16 }) } for (const s of [-1, 1]) { at.boite('fer', 0.07, 1, 0.09, FONTE, s * 0.75, 0, 0); at.boite('fer', 0.07, 0.06, 0.72, FONTE, s * 0.75, 0.4, 0); at.boite('fer', 0.09, 0.05, 0.6, FONTE, s * 0.75, 0, 0) } })
}
export function potelet(at: Atelier, x: number, z: number) { at.tour('fer', [[0.06, 0], [0.045, 0.1], [0.04, 0.8], [0.055, 0.83], [0.03, 0.86]], '#4a3a38', x, 0, z, 8); at.bille('fer', '#4a3a38', x, 0.92, z, 0.065, 10) }
export function morris(at: Atelier, x: number, z: number) {
  const affiche = at.avec('affiches', () => ({ emissif: 0.06, rugueux: 0.35, map: image(toile(2048, 1024, (c) => {
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, 2048, 1024); const T = [['CIRQUE', "D'HIVER", '#c9302c', '#ffd84d'], ['LE PETIT', 'PRINCE', '#1f3a6a', '#ffe9a0'], ['BAL DES', 'POMPIERS', '#2f7a5a', '#ffffff'], ['ALMA', 'LE CHAT', '#e8923c', '#2a1a14']]
    T.forEach(([a, b, f, e], i) => { const x = i * 512 + 18; c.fillStyle = f; c.fillRect(x, 60, 476, 900); c.strokeStyle = e; c.lineWidth = 8; c.strokeRect(x + 18, 78, 440, 864); c.fillStyle = e; c.textAlign = 'center'; c.font = '900 92px Georgia, "DejaVu Serif", serif'; c.fillText(a, x + 238, 200, 400); c.fillText(b, x + 238, 300, 400)
      c.save(); c.translate(x + 238, 610); if (i === 0) for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#fff' : e; c.beginPath(); c.moveTo(0, -210); c.lineTo(-200 + k * 25, 150); c.lineTo(-175 + k * 25, 150); c.fill() } if (i === 1) { c.beginPath(); c.arc(0, 90, 150, 0, 7); c.fill(); for (let k = 0; k < 22; k++) { c.beginPath(); c.arc((alea(k) - 0.5) * 400, -230 + alea(k + 4) * 260, 6, 0, 7); c.fill() } } if (i === 2) for (let k = 0; k < 9; k++) { c.fillStyle = ['#e8483f', '#ffffff', '#3a6fd0'][k % 3]; c.beginPath(); c.ellipse(-170 + k * 42, -80 + Math.abs(k - 4) * -22, 26, 38, 0, 0, 7); c.fill() } if (i === 3) { c.beginPath(); c.arc(0, 0, 130, 0, 7); c.moveTo(-125, -50); c.lineTo(-110, -190); c.lineTo(-30, -120); c.moveTo(125, -50); c.lineTo(110, -190); c.lineTo(30, -120); c.fill(); c.fillStyle = '#9be36a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 50, -10, 24, 32, 0, 0, 7); c.fill() } } c.restore() })
  })) }))
  at.dans(x, 0, z, 0.5, () => {
    at.tour('fer', [[0.68, 0], [0.68, 0.18], [0.6, 0.24], [0.6, 0.42], [0.64, 0.46], [0.56, 0.52]], VERT, 0, 0, 0, 28); at.geo(affiche, new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.5, 0), new Vector3(0, 2.75, 0)]), 1, 0.54, 36), '#ffffff', 0, 0, 0, {}, 'garde')
    at.tour('fer', [[0.56, 0], [0.7, 0.05], [0.76, 0.16], [0.7, 0.24], [0.62, 0.3], [0.6, 0.55], [0.48, 0.86], [0.26, 1.06], [0.1, 1.14], [0.1, 1.22], [0.14, 1.3], [0.04, 1.42], [0, 1.6]], VERT, 0, 2.72, 0, 28); at.tour('or', [[0.77, 0], [0.785, 0.02], [0.77, 0.04]], '#c9a24a', 0, 2.86, 0, 28)
    serie(8, (k) => at.boite('fer', 0.09, 0.26, 0.1, VERT, Math.sin(k * 0.785) * 0.66, 2.58, Math.cos(k * 0.785) * 0.66, { ry: k * 0.785 }))
  })
}
export function wallace(at: Atelier, x: number, z: number) {
  at.dans(x, 0, z, 0.3, () => {
    at.tour('fer', [[0.46, 0], [0.46, 0.14], [0.36, 0.2], [0.34, 0.85], [0.42, 0.92], [0.42, 1]], VERT, 0, 0, 0, 8); at.tour('fer', [[0.4, 0], [0.46, 0.08], [0.44, 0.2], [0.34, 0.36], [0.16, 0.5], [0.06, 0.56], [0.07, 0.7], [0, 0.86]], VERT, 0, 2.02, 0, 18)
    serie(4, (k) => { const a = k * 1.571 + 0.78, [X, Z] = [Math.sin(a) * 0.29, Math.cos(a) * 0.29]; at.tour('fer', [[0.09, 0], [0.075, 0.3], [0.1, 0.5], [0.05, 0.68], [0.04, 0.72]], VERT, X, 1, Z, 8); at.bille('fer', VERT, X, 1.8, Z, 0.075, 8); for (const s of [-1, 1]) fil(at, 'fer', VERT, 0.022, [[X + Math.cos(a) * s * 0.07, 1.62, Z - Math.sin(a) * s * 0.07], [X + Math.cos(a) * s * 0.13, 1.82, Z - Math.sin(a) * s * 0.13], [X + Math.cos(a) * s * 0.04, 2.03, Z - Math.sin(a) * s * 0.04]], 5, 5) })
  })
}
export function terrasse(at: Atelier, x: number, z: number, n = 3) {
  const chaise = (cx: number, cz: number, ry: number, c: string) => at.dans(cx, 0, cz, ry, () => { at.boite('tissu', 0.46, 0.05, 0.44, c, 0, 0.44, 0); serie(5, (k) => at.boite('tissu', 0.46, 0.05, 0.03, k % 2 ? '#f4e8cf' : c, 0, 0.56 + k * 0.085, -0.21, { rx: -0.12 })); for (const s of [-1, 1]) { fil(at, 'bois', '#a9713c', 0.022, [[s * 0.21, 0, 0.2], [s * 0.21, 0.44, 0.19]], 2, 5); fil(at, 'bois', '#a9713c', 0.022, [[s * 0.22, 0, -0.24], [s * 0.21, 0.5, -0.2], [s * 0.17, 1.02, -0.25], [0, 1.08, -0.26]], 8, 5) } })
  serie(n, (i) => at.dans(x + i * 1.95, 0, z + (i % 2) * 0.25, 0, () => {
    at.tube('or', 0.37, 0.37, 0.03, '#d9c08a', 0, 0.75, 0, {}, 24); at.tube('moulure', 0.355, 0.355, 0.035, '#f4f0e8', 0, 0.755, 0, {}, 24); at.tour('fer', [[0.26, 0], [0.22, 0.04], [0.04, 0.1], [0.035, 0.74]], FER, 0, 0, 0, 12)
    at.tube('moulure', 0.055, 0.04, 0.08, '#ffffff', 0.12, 0.79, 0.08, {}, 10); at.tube('terre', 0.045, 0.045, 0.01, '#5a341e', 0.12, 0.864, 0.08, {}, 10); at.tube('moulure', 0.09, 0.07, 0.012, '#ffffff', 0.12, 0.785, 0.08, {}, 12); at.bille('terre', '#d9954a', -0.12, 0.81, -0.05, [0.1, 0.035, 0.05], 8)
    chaise(-0.62, 0, 1.4, i % 2 ? '#2f6b5a' : '#a8332c'); chaise(0.62, 0.08, -1.45, i % 2 ? '#2f6b5a' : '#a8332c')
  }))
  for (const [q, k] of [[x - 1.15, 0], [x + n * 1.95 - 0.75, 5]]) buis(at, q, z, k)
}
export function buis(at: Atelier, x: number, z: number, g0 = 0) {
  const g = Math.floor(Math.abs(g0))
  at.boite('bois', 0.5, 0.45, 0.5, '#2b3a33', x, 0, z); for (const s of [-1, 1]) at.boite('bois', 0.52, 0.04, 0.52, '#3d4f46', x, s > 0 ? 0.42 : 0.02, z)
  serie(30, (i) => { const [a, t] = [i * 2.4, Math.acos(1 - 2 * ((i + 0.5) / 30))]; at.bille('terre', ['#4f8a3f', '#3f7534', '#6ba552'][(i + g) % 3], x + Math.sin(t) * Math.cos(a) * 0.27, 0.8 + Math.cos(t) * 0.3, z + Math.sin(t) * Math.sin(a) * 0.27, 0.105, 5) })
}
/** L'étal du fleuriste : des seaux en zinc pleins de fleurs. */
export function etal(at: Atelier, x: number, z: number, l = 4) {
  for (const [r, y, d] of [[0, 0.5, -0.3], [1, 0.12, 0.25]]) {
    at.boite('bois', l, 0.06, 0.55, '#8a5a36', x, y - 0.06, z + d); for (const s of [-1, 1]) at.boite('bois', 0.07, y, 0.45, '#6b4226', x + s * (l / 2 - 0.1), 0, z + d)
    serie(Math.floor(l / 0.42), (i) => { const X = x - l / 2 + 0.24 + i * 0.42, q = i * 7 + r * 31; at.tube('zinc', 0.15, 0.11, 0.26, '#c3ccd4', X, y, z + d, {}, 10); const f = [['#e8343f', '#ff8a7a'], ['#f7a8c8', '#e85d9e'], ['#ffd23c', '#fff0a0'], ['#ffffff', '#f3eaff'], ['#8e6cef', '#c9b0ee'], ['#ff8f3c', '#ffc07a']][q % 6]
      serie(11, (k) => { const [a, b] = [k * 2.4, Math.sqrt(k / 11) * 0.19]; at.bille('terre', k > 8 ? '#4f8a3f' : f[k % 2], X + Math.cos(a) * b, y + 0.42 + (0.19 - b) * 0.8 + alea(q + k) * 0.05, z + d + Math.sin(a) * b, 0.078, 5) }) })
  }
}
export function metro(at: Atelier, x: number, z: number) {
  const pan = at.avec('metro', () => ({ emissif: 0.35, rugueux: 0.4, map: image(toile(1024, 200, (c) => { c.fillStyle = '#e9c75a'; c.fillRect(0, 0, 1024, 200); c.strokeStyle = '#1f4a38'; c.lineWidth = 10; c.strokeRect(10, 10, 1004, 180); c.fillStyle = '#1f4a38'; c.font = 'italic 900 118px Georgia, "DejaVu Serif", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MÉTROPOLITAIN', 512, 108, 920) })) }))
  const G = '#3f7a5c'
  at.dans(x, 0, z, 0, () => {
    at.boite('terre', 2.1, 0.02, 3, '#1a1a1c', 0, 0.02, 0); serie(5, (k) => at.boite('dalle', 2, 0.03, 0.34, '#8d877c', 0, 0.02 - k * 0.001, 1.2 - k * 0.36))
    for (const s of [-1, 1]) { at.boite('granit', 0.18, 0.2, 3.1, '#a79c8d', s * 1.1, 0, 0); at.plan('balcon', 3, 0.85, G, s * 1.1, 0.62, 0, { ry: Math.PI / 2 }, [0, 0, 4, 1]); fil(at, 'fer', G, 0.045, [[s * 1.1, 1.08, -1.5], [s * 1.1, 1.08, 1.4]], 3)
      fil(at, 'fer', G, 0.075, [[s * 1.1, 0, 1.5], [s * 1.12, 1.4, 1.5], [s * 1.22, 2.5, 1.5], [s * 1.02, 3.15, 1.5], [s * 0.72, 3.2, 1.55]], 24, 9); at.tour('fer', [[0.16, 0], [0.11, 0.3], [0.075, 0.5]], G, s * 1.1, 0, 1.5, 10); at.bille('lueur', '#ff9a4a', s * 0.66, 3.06, 1.6, [0.12, 0.19, 0.12], 12); at.bille('fer', G, s * 0.68, 3.2, 1.58, [0.13, 0.09, 0.13], 10) }
    at.plan('balcon', 2.2, 0.85, G, 0, 0.62, -1.5, {}, [0, 0, 3, 1]); at.boite('granit', 2.4, 0.2, 0.18, '#a79c8d', 0, 0, -1.5); at.boite('fer', 2.3, 0.5, 0.05, G, 0, 2.35, 1.48); at.plan(pan, 2.2, 0.43, '#ffffff', 0, 2.6, 1.515)
  })
}
export function bouquiniste(at: Atelier, x: number, z: number, g: number) {
  at.dans(x, 0, z, 0, () => {
    at.boite('bois', 2, 0.42, 0.62, VERT, 0, 0, 0, {}, [0.7, 1]); at.boite('fer', 2.04, 0.03, 0.66, '#17382a', 0, 0.4, 0); at.boite('bois', 2, 0.05, 0.66, VERT, 0, 0.92, -0.3, { rx: 0.95 }); for (const s of [-1, 1]) at.boite('fer', 0.025, 0.62, 0.025, FER, s * 0.95, 0.4, 0.02, { rx: -0.3 })
    let X = -0.93; for (let i = 0; X < 0.9; i++) { const l = 0.045 + alea(i + g) * 0.05, h = 0.24 + alea(i + g + 9) * 0.14; at.boite('uni', l, h, 0.2, ['#b5392f', '#2f5f8a', '#d9a441', '#efe3c8', '#3f7d5f', '#6f4f8f', '#23303f', '#c9724a'][Math.floor(alea(i * 3 + g) * 8)], X + l / 2, 0.42, 0.06); at.boite('or', l * 0.7, 0.02, 0.005, '#d9b25a', X + l / 2, 0.42 + h * 0.7, 0.163); X += l + 0.006 }
    serie(4, (i) => at.boite('uni', 0.3, 0.38, 0.015, ['#f2e3bd', '#d8674a', '#8fb7c9', '#e9c75a'][(i + g) % 4], -0.66 + i * 0.44, 0.5, -0.24, { rx: -0.2 }))
  })
}
// ---------- La tour Eiffel, poutre par poutre ----------
const PROFIL = [[0, 62], [20, 52], [40, 43], [57, 36], [80, 27.5], [100, 22], [115, 19], [140, 14], [170, 10.5], [210, 7.6], [250, 5.4], [276, 4.4]], VIDE = [[0, 37], [20, 31], [40, 25], [57, 20], [80, 13.5], [100, 9], [115, 6.5], [140, 2.5], [158, 0], [276, 0]]
const lire = (c: number[][], h: number) => { const i = Math.max(1, c.findIndex(([y]) => y >= h)), [[a, u], [b, v]] = [c[i - 1], c[i]]; return u + ((v - u) * (h - a)) / (b - a) }
export function eiffel(at: Atelier, x: number, z: number, haut: number, nuit: boolean) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], k = haut / 330
  const c = new Color(), V = new Vector3(), D = new Vector3(), A = new Vector3(), B = new Vector3()
  const poutre = (p: P, q: P, e: number, f: string) => {
    D.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); A.set(0, 1, 0); if (Math.abs(D.y) > 0.95) A.set(1, 0, 0); A.cross(D).normalize(); B.crossVectors(D, A); c.set(f)
    const lum = nuit ? 0.55 + 0.6 * alea(pos.length) : 1; const s = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
    for (let i = 0; i < 4; i++) { const [a, b] = [s[i], s[(i + 1) % 4]], n = V.copy(A).multiplyScalar(a[0] + b[0]).addScaledVector(B, a[1] + b[1]).normalize().clone(); const pt = (o: P, w: number[]) => [(o[0] + (A.x * w[0] + B.x * w[1]) * e) * k, (o[1] + (A.y * w[0] + B.y * w[1]) * e) * k, (o[2] + (A.z * w[0] + B.z * w[1]) * e) * k]
      for (const v of [pt(p, a), pt(p, b), pt(q, b), pt(p, a), pt(q, b), pt(q, a)]) { pos.push(...v); nor.push(n.x, n.y, n.z); col.push(c.r * lum, c.g * lum, c.b * lum) } }
  }
  const [M1, M2, M3] = nuit ? ['#ffca6a', '#f0a83c', '#ffe19a'] : ['#8a6549', '#775540', '#a07a5a']
  const panneau = (a0: P, b0: P, a1: P, b1: P, e: number) => { poutre(a0, b1, e, M2); poutre(b0, a1, e, M2); poutre(a1, b1, e, M1); const m = (p: P, q: P): P => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; if (e > 0.5) { poutre(m(a0, a1), m(b0, b1), e * 0.6, M2); poutre(m(a0, b0), m(a0, a1), e * 0.5, M2); poutre(m(a0, b0), m(b0, b1), e * 0.5, M2); poutre(m(a1, b1), m(a0, a1), e * 0.5, M2); poutre(m(a1, b1), m(b0, b1), e * 0.5, M2) } }
  for (let y = 0; y < 157; ) {
    const y1 = Math.min(158, y + Math.max(5.5, (lire(PROFIL, y) - lire(VIDE, y)) * 0.5)), [d0, v0, d1, v1] = [lire(PROFIL, y), lire(VIDE, y), lire(PROFIL, y1), lire(VIDE, y1)]
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const bas: P[] = [[sx * d0, y, sz * d0], [sx * v0, y, sz * d0], [sx * v0, y, sz * v0], [sx * d0, y, sz * v0]], hau: P[] = [[sx * d1, y1, sz * d1], [sx * v1, y1, sz * d1], [sx * v1, y1, sz * v1], [sx * d1, y1, sz * v1]]
      for (let i = 0; i < 4; i++) { poutre(bas[i], hau[i], y < 115 ? 1.35 : 0.9, i === 0 ? M3 : M1); panneau(bas[i], bas[(i + 1) % 4], hau[i], hau[(i + 1) % 4], y < 57 ? 0.7 : y < 115 ? 0.55 : 0.4) }
    }
    y = y1
  }
  for (let y = 158; y < 274; ) { const y1 = Math.min(274, y + Math.max(5, lire(PROFIL, y) * 0.95)), [d0, d1] = [lire(PROFIL, y), lire(PROFIL, y1)]; const q = (d: number, h: number): P[] => [[d, h, d], [-d, h, d], [-d, h, -d], [d, h, -d]]; const [b, u] = [q(d0, y), q(d1, y1)]; for (let i = 0; i < 4; i++) { poutre(b[i], u[i], 0.85, M3); panneau(b[i], b[(i + 1) % 4], u[i], u[(i + 1) % 4], 0.45) } y = y1 }
  // Les arches, entre les pieds
  for (let f = 0; f < 4; f++) { const t = (a: number, r: number, e = 0): P => { const [X, Y, Z] = [Math.cos(a) * r, 8 + Math.sin(a) * r * 1.02, 46 - Math.sin(a) * 11 + e]; return f === 0 ? [X, Y, Z] : f === 1 ? [X, Y, -Z] : f === 2 ? [Z, Y, X] : [-Z, Y, X] }; for (let i = 0; i < 26; i++) { const [a, b] = [(i * Math.PI) / 26, ((i + 1) * Math.PI) / 26]; poutre(t(a, 37), t(b, 37), 1.1, M3); poutre(t(a, 32), t(b, 32), 0.8, M1); poutre(t(a, 32), t(a, 37), 0.45, M2); poutre(t(a, 32), t(b, 37), 0.4, M2) } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  const m = nuit ? new MeshBasicMaterial({ vertexColors: true, fog: false }) : matieres().fer.clone(); m.userData.branche = true
  const groupe = new Group(); groupe.add(new Mesh(g, m)); groupe.position.set(x, 0, z)
  at.dans(x, 0, z, 0, () => {
    const N = nuit ? 'lueur' : 'fer'
    for (const [y, d, e] of [[55, 40, 8], [113, 22.5, 6], [273, 8, 6]]) { for (let r = 0; r < 4; r++) at.dans(0, 0, 0, (r * Math.PI) / 2, () => { at.boite(N, d * 2 * k, 1.6 * k, 2 * k, M3, 0, (y + e) * k, d * k); at.boite(N, d * 2 * k, 1.8 * k, 2 * k, M1, 0, y * k, d * k); serie(Math.round(d / 1.9), (i) => at.boite(N, 0.9 * k, e * k, 0.9 * k, M2, (-d + ((i + 0.5) * d * 2) / Math.round(d / 1.9)) * k, y * k, d * k)) }); at.boite(N, d * 1.94 * k, e * 0.8 * k, d * 1.94 * k, M2, 0, y * k, 0) }
    at.tour(N, [[5, 0], [5, 7], [3, 11], [1.4, 14], [1, 26], [0.5, 40], [0, 52]].map(([a, b]) => [a * k, b * k] as [number, number]), M3, 0, 279 * k, 0, 10)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) at.boite('moulure', 34 * k, 5 * k, 34 * k, '#c9bda6', sx * 49.5 * k, 0, sz * 49.5 * k)
  })
  return groupe
}
/** Un pont de pierre qui traverse la Seine, le long de z. */
export function pont(at: Atelier, x: number, z0: number, z1: number, eau: number) {
  const l = z0 - z1, n = 4, a = l / n
  at.dans(x, eau, (z0 + z1) / 2, Math.PI / 2, () => {
    at.mur('quai', l, 3.6, 0.5, '#ecdcbc', serie(n, (i) => ({ x: -l / 2 + (i + 0.5) * a, y: -0.02, l: a - 1.5, h: 1.5, arc: 0.4 })).map((t) => ({ ...t, h: 2.3, arc: 1.3 })), 0, 0, 2.2)
    at.boite('quai', l, 0.7, 4.2, '#ecdcbc', 0, 2.9, 0); at.boite('moulure', l, 0.16, 5, '#f8ecd4', 0, 3.5, 0); for (const s of [-1, 1]) { at.boite('moulure', l, 0.14, 0.3, '#f8ecd4', 0, 4.3, s * 2.2); serie(Math.round(l / 0.7), (i) => at.boite('moulure', 0.2, 0.64, 0.14, '#f4e6cb', -l / 2 + 0.35 + i * 0.7, 3.66, s * 2.2)) }
    serie(n + 1, (i) => { const X = -l / 2 + i * a; at.tour('quai', [[0.8, 0], [0.8, 2.6], [0.6, 2.9], [0, 3.3]], '#e2d2b2', X, 0, 2.3, 10); at.bille('moulure', '#f8ecd4', X, 3.2, 2.6, [0.22, 0.28, 0.12], 8); at.boite('fer', 0.07, 1.5, 0.07, FONTE, X, 4.4, 2.2); at.bille('lueur', '#fff0cc', X, 6.05, 2.2, 0.19, 10) })
  })
}
export function peniche(at: Atelier, x: number, y: number, z: number) {
  at.dans(x, y, z, 0, () => {
    const l = 13
    at.boite('bois', l, 0.9, 2.7, '#1f3a5a', 0, 0, 0); at.boite('bois', l + 0.1, 0.12, 2.8, '#f4ead4', 0, 0.86, 0); at.tube('bois', 1.35, 1.2, 0.98, '#1f3a5a', l / 2, 0, 0, {}, 24)
    at.boite('or', l + 0.02, 0.05, 2.73, '#d9b25a', 0, 0.58, 0); at.boite('bois', 9.6, 0.12, 2.3, '#f7f1e4', -0.8, 2.3, 0); serie(10, (i) => at.boite('bois', 0.09, 1.35, 2.2, '#f7f1e4', -5.5 + i * 1.045, 0.95, 0)); at.boite('bois', 9.4, 0.4, 2.16, '#f7f1e4', -0.8, 0.95, 0)
    for (const s of [-1, 1]) serie(9, (i) => at.plan('fenetre', 0.96, 0.94, '#ffffff', -4.98 + i * 1.045, 1.83, s * 1.08, { ry: s < 0 ? Math.PI : 0 }, [((i * 3) % 8) / 8, 0.1, ((i * 3) % 8) / 8 + 0.12, 0.9]))
    serie(12, (i) => at.bille('uni', ['#e8483f', '#ffc531', '#3a8ee6', '#ffffff'][i % 4], -5.4 + i * 0.85, 2.55, 0.95, 0.09, 6)); at.boite('bois', 0.05, 1.3, 0.05, '#8a5a36', -l / 2 + 0.2, 0.95, 0); for (const [c, k] of [['#23408f', 0], ['#ffffff', 1], ['#d8283a', 2]] as const) at.boite('tissu', 0.24, 0.48, 0.02, c, -l / 2 - 0.02 - (2 - k) * 0.24, 1.75, 0)
    for (const p of [-3, 1.4]) jardiniere(at, p, 0.98, 1.28, 3, 1.2)
  })
}
/** Le Sacré-Cœur. */
export function basilique(at: Atelier, x: number, y: number, z: number, k: number) {
  const B = '#fdf8ee', G = '#dfe3e2'
  const dome = (X: number, Y: number, Z: number, r: number) => {
    at.tour('moulure', [[r * 1.06, 0], [r * 1.06, r * 0.15], [r * 0.94, r * 0.2], [r * 0.94, r * 1.5], [r * 1.08, r * 1.58], [r * 1.05, r * 1.72], [r * 0.96, r * 1.8], [r * 0.93, r * 2.3], [r * 0.82, r * 2.9], [r * 0.6, r * 3.5], [r * 0.34, r * 3.95], [r * 0.24, r * 4.05], [r * 0.24, r * 4.5], [r * 0.3, r * 4.55], [r * 0.18, r * 4.85], [0, r * 5.1]], B, X, Y, Z, 32)
    serie(14, (i) => { const a = (i * Math.PI) / 7; at.boite('uni', r * 0.2, r * 0.95, 0.06, '#7f8d98', X + Math.sin(a) * r * 0.95, Y + r * 0.36, Z + Math.cos(a) * r * 0.95, { ry: a }); at.tube('moulure', r * 0.055, r * 0.055, r * 1.3, B, X + Math.sin(a + 0.224) * r, Y + r * 0.2, Z + Math.cos(a + 0.224) * r, {}, 6); fil(at, 'moulure', G, r * 0.022, [[0.965, 1.8], [0.94, 2.3], [0.83, 2.9], [0.61, 3.5], [0.35, 3.95]].map(([q, h]) => [X + Math.sin(a) * q * r, Y + h * r, Z + Math.cos(a) * q * r] as P), 10, 4) }); at.boite('or', 0.05, r * 0.5, 0.05, '#d9b25a', X, Y + r * 5.05, Z)
  }
  at.dans(x, y, z, 0, () => {
    at.mur('pierre', 13, 5, 0.6, B, serie(5, (i) => ({ x: -4.8 + i * 2.4, y: 0.6, l: 1.2, h: 3.1, arc: 0.5 })), 0, 0, 1.6); at.boite('pierre', 13, 5, 7, B, 0, 0, -2.4); at.boite('uni', 12, 4, 0.1, '#77848e', 0, 0.4, 1.12)
    at.mur('pierre', 7, 6.6, 1.2, B, serie(3, (i) => ({ x: -2.15 + i * 2.15, y: 0, l: 1.5, h: 3.7, arc: 0.7 })), 0, 0, 3.4); at.boite('moulure', 7.4, 0.25, 1.6, B, 0, 4.7, 2.9); at.boite('moulure', 7.4, 0.25, 1.6, B, 0, 6.6, 2.9); at.boite('uni', 6, 3.6, 0.1, '#3f4a52', 0, 0, 2.15); at.boite('moulure', 13.4, 0.22, 7.6, B, 0, 5, -2.2)
    for (const s of [-1, 1]) for (const q of [-1, 1]) at.tube('moulure', 0.13, 0.13, 3, B, s * 1.075 + q * 0.12, 0, 3.55, {}, 8); for (const s of [-1, 1]) { at.boite('moulure', 0.9, 0.5, 0.9, B, s * 2.7, 6.85, 2.9); at.bille('fer', '#4f7a68', s * 2.7, 7.9, 2.9, [0.4, 0.62, 0.24], 10); at.bille('fer', '#4f7a68', s * 2.7, 8.55, 3.02, 0.2, 8) }
    at.geo('moulure', demi(), B, 0, 6.8, 2.3); dome(0, 5.6, -2.6, 2.35); for (const [a, b] of [[-4.7, 0], [4.7, 0], [-4.7, -5], [4.7, -5]]) dome(a, 5, b, 1.1)
  }, k)
}
function demi() { const g = new BufferGeometry(); const a = [-2.2, 0, 0.9, 2.2, 0, 0.9, 0, 2.2, 0.9, 2.2, 0, 0.9, 2.2, 0, -0.5, 0, 2.2, 0.9, 2.2, 0, -0.5, 0, 2.2, -0.5, 0, 2.2, 0.9, -2.2, 0, 0.9, 0, 2.2, 0.9, -2.2, 0, -0.5, 0, 2.2, 0.9, 0, 2.2, -0.5, -2.2, 0, -0.5]; g.setAttribute('position', new BufferAttribute(new Float32Array(a), 3)); g.computeVertexNormals(); return g }
// ---------- Le ciel ----------
export function ciel(moment: 'jour' | 'soir' | 'nuit', meteo: Meteo = 'soleil'): Mesh {
  const nuit = moment === 'nuit', n = 256, a = bruit(n, 5, 6, 2), b = bruit(n, 3, 4, 9)
  const e = toile(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512); (nuit ? [[0, '#0b1238'], [0.3, '#1c2a66'], [0.43, '#4a4a8f'], [0.5, '#a0708f'], [1, '#a0708f']] : moment === 'soir' ? [[0, '#4a5aa8'], [0.28, '#b58ab8'], [0.42, '#f2a58c'], [0.5, '#ffd3a0'], [1, '#ffd3a0']] : [[0, '#2f7fd0'], [0.3, '#7db9ea'], [0.44, '#cfe6f2'], [0.5, '#fbeed6'], [1, '#fbeed6']] as const).forEach(([p, f]) => g.addColorStop(p as number, couvrir(f as string, meteo, moment))); c.fillStyle = g; c.fillRect(0, 0, 1024, 512)
    if (nuit && meteo === 'soleil') serie(420, (i) => { c.fillStyle = `rgba(255,246,220,${0.3 + alea(i) * 0.7})`; const r = 0.25 + alea(i + 4) * 0.35; c.beginPath(); c.arc(alea(i + 1) * 1024, alea(i + 2) * 215, r, 0, 7); c.fill() })
    const d = c.getImageData(0, 0, 1024, 260)
    for (let y = 0; y < 260; y++) { const p = 1 / Math.max(0.09, (256 - y) / 256); for (let x = 0; x < 1024; x++) { const u = Math.floor(x / 2) % n, v = Math.floor(p * 46) % n, w = a[v * n + u] * 0.7 + b[((v + 60) % n) * n + u] * 0.3; const k = Math.max(0, Math.min(1, (w - 0.5) * 6)) * Math.min(1, (258 - y) / 60) * (nuit ? 0.4 : 0.92), o = Math.max(0, Math.min(1, (a[((v + 5) % n) * n + u] - 0.5) * 4)); const t = meteo === 'pluie' ? (nuit ? [34 - o * 10, 38 - o * 10, 66 - o * 14] : [150 - o * 34, 160 - o * 34, 172 - o * 32]) : moment === 'soir' ? [255 - o * 60, 205 - o * 70, 190 - o * 30] : nuit ? [120 - o * 40, 110 - o * 40, 160 - o * 30] : [255 - o * 38, 252 - o * 32, 246 - o * 16], i = (y * 1024 + x) * 4; for (let q = 0; q < 3; q++) d.data[i + q] += (t[q] - d.data[i + q]) * k } }
    c.putImageData(d, 0, 0)
  })
  const m = new Mesh(new SphereGeometry(230, 48, 32), new MeshBasicMaterial({ map: image(e), side: BackSide, fog: false, depthWrite: false, toneMapped: false })); m.renderOrder = -10; return m
}
export function herbes(ou: (i: number) => [number, number, number], n: number): InstancedMesh {
  const g = new BufferGeometry(), p: number[] = [], no: number[] = [], c: number[] = []
  for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.05 + alea(k) * 0.05, h = 0.11 + alea(k + 3) * 0.1, [X, Z] = [Math.cos(a) * r, Math.sin(a) * r], t = 0.013; p.push(X - t, 0, Z, X + t, 0, Z, X * 2.1, h, Z * 2.1); for (let q = 0; q < 3; q++) { no.push(0, 1, 0); const v = q === 2 ? 1 : 0.5; c.push(0.36 * v, 0.6 * v, 0.17 * v) } }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(no), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); const m = matieres().tissu, o = new InstancedMesh(g, m, sousLaNeige() ? 1 : n), M = new Matrix4()
  if (sousLaNeige()) { o.visible = false; return o } // l'herbe est dessous
  for (let i = 0; i < n; i++) { const [x, y, z] = ou(i); M.makeRotationY(i).setPosition(x, y, z); o.setMatrixAt(i, M) } o.receiveShadow = true; return o
}
