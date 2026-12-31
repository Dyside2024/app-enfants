import type { Meteo } from '../app/meteo'
import { NEIGE_GLSL } from '../rendu/temps'
import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, NoColorSpace, ShaderChunk, type MeshStandardMaterialParameters } from 'three'

/* Les matières de la ville : chaque image est calculée par le code, avec son relief. */
export const alea = (i: number) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s) }
export const serie = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i))
type C = CanvasRenderingContext2D
export function toile(l: number, h: number, peindre: (c: C) => void): HTMLCanvasElement {
  const e = document.createElement('canvas'); e.width = l; e.height = h
  peindre(e.getContext('2d', { willReadFrequently: true })!); return e
}
export function image(e: HTMLCanvasElement, couleur = true): CanvasTexture {
  const t = new CanvasTexture(e); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; t.colorSpace = couleur ? SRGBColorSpace : NoColorSpace; return t
}
/** Bruit doux qui se répète sans couture, de 0 à 1. */
export function bruit(n: number, base: number, couches: number, graine = 0): Float32Array {
  const r = new Float32Array(n * n); let total = 0
  for (let o = 0, p = base, a = 1; o < couches; o++, p *= 2, a *= 0.5) {
    total += a
    const v = (x: number, y: number) => alea(((x % p) + p) % p + (((y % p) + p) % p) * 57.3 + o * 911 + graine * 13)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const [fx, fy] = [(x / n) * p, (y / n) * p]; const [i, j] = [Math.floor(fx), Math.floor(fy)]
      let [u, w] = [fx - i, fy - j]; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w)
      r[y * n + x] += a * ((v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w)
    }
  }
  for (let i = 0; i < r.length; i++) r[i] /= total
  return r
}
const HASARD = Float32Array.from({ length: 4096 }, (_, i) => alea(i))
/** Ajoute du grain à une toile carrée. */
export function grainer(e: HTMLCanvasElement, force: number, base = 8, couches = 5, graine = 1) {
  // Le bruit est calculé en petit puis agrandi : quatre fois plus rapide, et l'œil ne voit pas la différence.
  const n = e.width, p = Math.min(n, 256), saut = n / p, c = e.getContext('2d')!, d = c.getImageData(0, 0, n, n), b = bruit(p, base, Math.min(couches, 5), graine)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, k = 1 + (b[Math.floor(y / saut) * p + Math.floor(x / saut)] - 0.5) * force + (HASARD[(i * 7 + graine * 31) & 4095] - 0.5) * force * 0.25; d.data[i * 4] *= k; d.data[i * 4 + 1] *= k; d.data[i * 4 + 2] *= k }
  c.putImageData(d, 0, 0); return e
}
/** Une carte de relief à partir d'une image de hauteurs (blanc = haut). */
export function relief(e: HTMLCanvasElement, force = 2): CanvasTexture {
  const [l, h] = [e.width, e.height]; const s = e.getContext('2d')!.getImageData(0, 0, l, h).data
  const z = (x: number, y: number) => s[(((y + h) % h) * l + ((x + l) % l)) * 4] / 255
  return image(toile(l, h, (c) => {
    const d = c.createImageData(l, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
      const [a, b] = [(z(x - 1, y) - z(x + 1, y)) * force, (z(x, y + 1) - z(x, y - 1)) * force]; const n = Math.hypot(a, b, 1); const i = (y * l + x) * 4
      d.data[i] = (a / n * 0.5 + 0.5) * 255; d.data[i + 1] = (b / n * 0.5 + 0.5) * 255; d.data[i + 2] = (1 / n * 0.5 + 0.5) * 255; d.data[i + 3] = 255
    }
    c.putImageData(d, 0, 0)
  }), false)
}
/** Le temps qui passe : le vent dans les arbres et les rides de l'eau. */
export const brise = { value: 0 }
export function souffler(dt: number) {
  brise.value += dt
  const rides = cache?.eau.normalMap
  if (rides) rides.offset.set(brise.value * 0.012, Math.sin(brise.value * 0.3) * 0.02 + brise.value * 0.006)
}
let temps: Meteo = 'soleil'
let traces = [0, 0]
let stores = [0, 0]
/** Le temps qu'il fait sur la ville, à dire AVANT de fabriquer quoi que ce soit. `files` : le z des roues, qui laissent leur trace ; `abri` : de quel z à quel z les stores protègent les étals. */
export function villeSous(meteo: Meteo, files: [number, number], abri: [number, number]) {
  if (meteo !== temps || files.some((z, i) => z !== traces[i])) oublierMatieres()
  temps = meteo
  traces = files
  stores = abri
}
export const sousLaNeige = () => temps === 'neige'

/** La neige se pose sur tout ce qui regarde le ciel. */
function enneiger(m: MeshStandardMaterial) {
  m.defines = { ...m.defines, ENNEIGE: '', TRACE_A: traces[0].toFixed(2), TRACE_B: traces[1].toFixed(2), STORE_A: stores[0].toFixed(2), STORE_B: stores[1].toFixed(2) }
  const avant = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r)
    s.vertexShader = 'varying vec3 vNeigeOu; varying float vNeigeHaut;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 neigeOu = vec4(transformed, 1.0);
      vec3 neigeN = objectNormal;
      #ifdef USE_INSTANCING
        neigeOu = instanceMatrix * neigeOu;
        neigeN = mat3(instanceMatrix) * neigeN;
      #endif
      vNeigeOu = (modelMatrix * neigeOu).xyz;
      vNeigeHaut = normalize(mat3(modelMatrix) * neigeN).y;`)
    s.fragmentShader = 'varying vec3 vNeigeOu; varying float vNeigeHaut;\nfloat neige = 0.0;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vNeigeHaut > 0.15 && !(vNeigeOu.z > STORE_A && vNeigeOu.z < STORE_B && vNeigeOu.y > 0.22 && vNeigeOu.y < 2.3)) {
        vec2 q = vNeigeOu.xz;
        float bord = sin(q.x * 2.1 + sin(q.y * 1.7) * 1.3) * 0.5 + sin(q.y * 3.3 + sin(q.x * 2.7) * 1.1) * 0.5;
        neige = smoothstep(0.3, 0.6, vNeigeHaut + bord * 0.12);
        if (vNeigeOu.y < 0.08) {
          // Les roues ont laissé leur trace.
          float r = min(abs(abs(q.y - TRACE_A) - 0.5), abs(abs(q.y - TRACE_B) - 0.5));
          neige *= 0.94 - 0.42 * smoothstep(0.14, 0.04, r + bord * 0.012);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, ${NEIGE_GLSL}, neige);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.88, neige);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - neige;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, neige * 0.75));')
  }
  const cle = m.customProgramCacheKey()
  m.customProgramCacheKey = () => cle + ' enneige'
}

/** Une matière à part, qui garde la lumière normale de la scène. */
export function mat(p: MeshStandardMaterialParameters & { feuillage?: boolean }): MeshStandardMaterial {
  const { feuillage, ...q } = p
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...q }); m.userData.branche = true
  if (feuillage) m.onBeforeCompile = (s) => {
    // Le vent : l'arbre se balance, chaque grappe frissonne.
    s.uniforms.uBrise = brise
    s.vertexShader = 'uniform float uBrise;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 pied = vec3(0.0);
      #ifdef USE_INSTANCING
        pied = instanceMatrix[3].xyz;
      #endif
      float leve = max(0.0, transformed.y - 2.0) * 0.05;
      float risee = 0.5 + 0.5 * sin(uBrise * 1.1 - pied.x * 0.3);
      float f = uBrise * 3.7 + dot(transformed + pied, vec3(2.9, 4.1, 2.3));
      transformed += vec3((risee * 0.9 + sin(uBrise * 1.6 + pied.x) * 0.4) * leve, 0.0, sin(uBrise * 1.3 + pied.x * 0.7) * 0.5 * leve);
      transformed += vec3(sin(f), sin(f * 1.3), cos(f * 0.9)) * 0.03 * (0.4 + risee) * min(1.0, leve * 20.0);`)
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
  }
  if (sousLaNeige()) enneiger(m)
  return m
}
const rect = (c: C, f: string, x: number, y: number, l: number, h: number) => { c.fillStyle = f; c.fillRect(x, y, l, h) }
const gris = (v: number) => `rgb(${v},${v},${v})`

function pierres(rangs: number, joint: number, bossage: boolean): [HTMLCanvasElement, HTMLCanvasElement] {
  const n = 512, h = n / rangs
  const blocs = serie(rangs, (r) => { const d = r % 2 ? 0.5 : 0; return serie(3, (k) => [(k + d) / 2 * n - n / 4, r * h, n / 2, h, alea(r * 7 + (k % 2) + 3)] as const) }).flat()
  const col = grainer(toile(n, n, (c) => {
    rect(c, '#b7a78c', 0, 0, n, n)
    for (const [x, y, l, p, a] of blocs) { const v = 236 + a * 19; rect(c, `rgb(${v},${v - 5 - a * 5},${v - 14 - a * 12})`, x + joint / 2, y + joint / 2, l - joint, p - joint) }
    // Des coulures et de la patine
    for (let i = 0; i < 40; i++) { const x = alea(i) * n, g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, '#6b5a4500'); g.addColorStop(alea(i + 9) * 0.6 + 0.2, '#6b5a4512'); g.addColorStop(1, '#6b5a4500'); rect(c, g as never, x, 0, 6 + alea(i + 5) * 26, n) }
  }), 0.16, 8, 6)
  const ht = grainer(toile(n, n, (c) => {
    rect(c, gris(40), 0, 0, n, n)
    for (const [x, y, l, p] of blocs) { if (bossage) { rect(c, gris(130), x + joint / 2 - 3, y + joint / 2 - 3, l - joint + 6, p - joint + 6) } rect(c, gris(205), x + joint / 2, y + joint / 2, l - joint, p - joint) }
  }), 0.14, 16, 5, 4)
  return [col, ht]
}

let cache: Record<string, MeshStandardMaterial> | null = null
export type Nom = keyof ReturnType<typeof fabriquer>
/** En quittant la balade : tout est rendu à l'appareil. */
export function oublierMatieres() { for (const m of Object.values(cache ?? {})) { m.map?.dispose(); m.normalMap?.dispose(); m.alphaMap?.dispose(); m.emissiveMap?.dispose(); m.dispose() } cache = null }
export const matieres = () => (cache ??= mouiller(fabriquer())) as ReturnType<typeof fabriquer>
/** Sous la pluie, le sol est plus sombre et luisant. */
function mouiller<T extends Record<string, MeshStandardMaterial>>(m: T): T {
  if (temps === 'pluie') for (const nom of ['bitume', 'paves', 'dalle', 'granit']) {
    m[nom].color.setScalar(0.66)
    m[nom].roughness *= 0.42
  }
  return m
}
/** Taille en unités d'un carreau d'image. */
export const PAS: Record<string, number> = { pierre: 2, refend: 2.2, moulure: 2, zinc: 2.4, ardoise: 1.6, bitume: 5, dalle: 4, paves: 3, granit: 1.6, bois: 1.5, herbe: 4, ecorce: 1.4, quai: 3 }

function fabriquer() {
  const n = 512
  const [p1, h1] = pierres(5, 3, false), [p2, h2] = pierres(4, 13, true), [p3, h3] = pierres(6, 7, true)
  const uni = grainer(toile(n, n, (c) => rect(c, '#fbf6ec', 0, 0, n, n)), 0.14, 6, 6, 7), uniH = grainer(toile(n, n, (c) => rect(c, gris(150), 0, 0, n, n)), 0.2, 24, 4, 8)
  const zinc = grainer(toile(n, n, (c) => { rect(c, '#dfe5ea', 0, 0, n, n); for (let i = 0; i < 4; i++) { rect(c, '#ffffff', i * 128, 0, 5, n); rect(c, '#9aa6b2', i * 128 + 5, 0, 5, n) } rect(c, '#b5c0ca', 0, 250, n, 3) }), 0.2, 4, 6, 2)
  const zincH = toile(n, n, (c) => { rect(c, gris(90), 0, 0, n, n); for (let i = 0; i < 4; i++) rect(c, gris(230), i * 128, 0, 9, n) })
  const tuiles = (f: (a: number) => string, bord: string) => toile(n, n, (c) => { for (let r = 15; r >= 0; r--) for (let k = -1; k < 12; k++) { const [x, y] = [(k + (r % 2) / 2) * 46.55, r * 32]; rect(c, bord, x, y, 47, 34); rect(c, f(alea(r * 13 + ((k + 11) % 11))), x + 1.5, y, 43.5, 31) } })
  const ardoise = grainer(tuiles((a) => `rgb(${205 + a * 50},${212 + a * 43},${222 + a * 33})`, '#8c929c'), 0.16, 16, 4), ardoiseH = tuiles((a) => gris(170 + a * 60), gris(40))
  const bitume = grainer(toile(512, 512, (c) => {
    c.scale(0.5, 0.5); rect(c, '#d2d1d2', 0, 0, 1024, 1024)
    for (let i = 0; i < 12000; i++) { c.fillStyle = i % 3 ? '#8b8a8c55' : '#ffffff70'; const r = 0.8 + alea(i) * 1.9; c.fillRect(alea(i + 1e5) * 1024, alea(i + 2e5) * 1024, r, r) }
    for (let i = 0; i < 5; i++) { c.fillStyle = '#6f6e7228'; c.fillRect(alea(i + 7) * 700, alea(i + 17) * 800, 120 + alea(i) * 200, 90 + alea(i + 3) * 130) }
    c.strokeStyle = '#5a595c70'; c.lineWidth = 2
    for (let i = 0; i < 6; i++) { c.beginPath(); let [x, y] = [alea(i + 40) * 1024, alea(i + 60) * 1024]; c.moveTo(x, y); for (let k = 0; k < 26; k++) { x += (alea(i * 40 + k) - 0.35) * 34; y += (alea(i * 50 + k + 99) - 0.5) * 34; c.lineTo(x, y) } c.stroke() }
  }), 0.22, 4, 7, 5)
  const bitumeH = grainer(toile(n, n, (c) => rect(c, gris(140), 0, 0, n, n)), 0.9, 64, 3, 3)
  const dalleF = (v: (a: number) => string, j: string, e: number) => toile(n, n, (c) => { rect(c, j, 0, 0, n, n); for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) rect(c, v(alea(r * 5 + ((k + 3) % 3))), (k + (r % 2) / 2) * 170.7 + e, r * 128 + e, 170.7 - 2 * e, 128 - 2 * e) })
  const dalle = grainer(dalleF((a) => `rgb(${222 + a * 26},${216 + a * 24},${205 + a * 22})`, '#8d8478', 2), 0.2, 8, 6, 3), dalleH = grainer(dalleF((a) => gris(185 + a * 25), gris(60), 3), 0.12, 32, 3)
  const paveF = (f: (a: number, c: C, x: number, y: number) => void, fond: string) => toile(n, n, (c) => { rect(c, fond, 0, 0, n, n); for (let r = 0; r < 14; r++) for (let k = -1; k < 11; k++) f(alea(r * 17 + ((k + 10) % 10)), c, (k + (r % 2) / 2) * 51.2, r * 36.57) })
  const arrondi = (c: C, x: number, y: number, l: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, l, h, r); c.fill() }
  const paves = grainer(paveF((a, c, x, y) => { const v = 165 + a * 80; c.fillStyle = `rgb(${v},${v - 4 - a * 6},${v - 10 - a * 8})`; arrondi(c, x + 2.5, y + 2.5, 46, 31.5, 8) }, '#6d6459'), 0.24, 16, 5, 6)
  const pavesH = paveF((a, c, x, y) => { for (let i = 0; i < 6; i++) { c.fillStyle = gris(70 + i * 24 + a * 20); arrondi(c, x + 2 + i * 1.5, y + 2 + i * 1.3, 47 - i * 3, 32.5 - i * 2.6, 9) } }, gris(20))
  const bois = toile(n, n, (c) => { rect(c, '#fff', 0, 0, n, n); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#00000012' : '#ffffff60'; c.fillRect(0, alea(i) * n, n, 1 + alea(i + 4) * 4) } })
  const herbe = grainer(toile(n, n, (c) => { rect(c, '#dfe8cf', 0, 0, n, n); for (let i = 0; i < 9000; i++) { c.strokeStyle = ['#8fae6a80', '#ffffff70', '#7a9a5580', '#e9f0b080'][i % 4]; c.lineWidth = 1.6; const [x, y] = [alea(i) * n, alea(i + 5e4) * n]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (alea(i + 3) - 0.5) * 9, y - 5 - alea(i + 8) * 8); c.stroke() } }), 0.3, 4, 5)
  const ecorce = grainer(toile(n, n, (c) => { rect(c, '#b3a48a', 0, 0, n, n); for (let i = 0; i < 90; i++) { c.fillStyle = ['#d9cfae', '#8f8268', '#c9c3a0', '#75694f', '#a9ac88'][i % 5]; c.beginPath(); c.ellipse(alea(i) * n, alea(i + 90) * n, 14 + alea(i + 1) * 34, 22 + alea(i + 2) * 54, alea(i) * 0.6, 0, 7); c.fill() } }), 0.3, 8, 5)

  // La dentelle de fer des balcons : 1 carreau = 0,8 unité
  const fer = toile(512, 512, (c) => {
    c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round'
    const t = (l: number, f: () => void) => { c.lineWidth = l; c.beginPath(); f(); c.stroke() }
    t(20, () => { c.moveTo(0, 12); c.lineTo(512, 12) }); t(12, () => { c.moveTo(0, 92); c.lineTo(512, 92); c.moveTo(0, 440); c.lineTo(512, 440) }); t(18, () => { c.moveTo(0, 500); c.lineTo(512, 500) })
    for (let i = 0; i < 2; i++) {
      const x = 128 + i * 256
      for (const s of [-1, 1]) {
        t(13, () => { c.moveTo(x, 430); c.bezierCurveTo(x + s * 130, 380, x + s * 120, 260, x + s * 40, 268); c.bezierCurveTo(x + s * 4, 275, x + s * 14, 330, x + s * 48, 318) })
        t(13, () => { c.moveTo(x, 104); c.bezierCurveTo(x + s * 130, 150, x + s * 120, 262, x + s * 44, 236); c.bezierCurveTo(x + s * 14, 222, x + s * 22, 180, x + s * 54, 194) })
        t(11, () => { c.arc(x + s * 64, 52, 24, 0, 7) }); t(11, () => { c.arc(x + s * 64, 470, 14, 0, 7) })
      }
      t(12, () => { c.moveTo(x, 96); c.lineTo(x, 440); c.moveTo(x + 128, 0); c.lineTo(x + 128, 512); c.moveTo(x - 128, 0); c.lineTo(x - 128, 512) })
      c.beginPath(); c.ellipse(x, 254, 17, 30, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x, 52, 12, 0, 7); c.fill()
    }
  })
  // Des grappes de feuilles
  const feuille = toile(512, 512, (c) => {
    for (let i = 0; i < 62; i++) {
      const a = alea(i) * 6.28, r = Math.sqrt(alea(i + 70)) * 185; c.save(); c.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); c.rotate(a + alea(i + 9) * 2); const k = 0.8 + alea(i + 4) * 0.5; c.scale(k, k)
      const v = 0.62 + (i / 62) * 0.38; c.fillStyle = `rgb(${225 * v},${240 * v},${200 * v})`
      c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(-34, 30, -44, 0, -24, -12); c.lineTo(-22, -30); c.lineTo(-7, -23); c.lineTo(0, -46); c.lineTo(7, -23); c.lineTo(22, -30); c.lineTo(24, -12); c.bezierCurveTo(44, 0, 34, 30, 0, 36); c.fill()
      c.strokeStyle = '#ffffff55'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 36); c.lineTo(0, -34); c.moveTo(0, 8); c.lineTo(-22, -8); c.moveTo(0, 8); c.lineTo(22, -8); c.stroke(); c.restore()
    }
  })
  const eau = bruit(256, 6, 5, 3); const eauH = toile(256, 256, (c) => { const d = c.createImageData(256, 256); for (let i = 0; i < eau.length; i++) { const v = (1 - Math.abs(eau[i] * 2 - 1)) * 255; d.data.set([v, v, v, 255], i * 4) } c.putImageData(d, 0, 0) })
  return {
    pierre: mat({ map: image(p1), normalMap: relief(h1, 1.6) }), refend: mat({ map: image(p2), normalMap: relief(h2, 3.2) }), quai: mat({ map: image(p3), normalMap: relief(h3, 3) }),
    moulure: mat({ map: image(uni), normalMap: relief(uniH, 0.7) }),
    zinc: mat({ map: image(zinc), normalMap: relief(zincH, 2), roughness: 0.42, metalness: 0.35 }), ardoise: mat({ map: image(ardoise), normalMap: relief(ardoiseH, 1.4), roughness: 0.55 }),
    bitume: mat({ map: image(bitume), normalMap: relief(bitumeH, 1), roughness: 0.88 }), dalle: mat({ map: image(dalle), normalMap: relief(dalleH, 1.3), roughness: 0.8 }), paves: mat({ map: image(paves), normalMap: relief(pavesH, 2.4), roughness: 0.62 }),
    granit: mat({ map: image(bitume), normalMap: relief(bitumeH, 0.5), roughness: 0.7 }),
    bois: mat({ map: image(bois), roughness: 0.42 }), herbe: mat({ map: image(herbe), roughness: 1 }), ecorce: mat({ map: image(ecorce), normalMap: relief(ecorce, 1.6), roughness: 0.95 }),
    fer: mat({ roughness: 0.4, metalness: 0.3 }), or: mat({ roughness: 0.28, metalness: 0.75 }), uni: mat({ roughness: 0.7 }), tissu: mat({ roughness: 0.95, side: DoubleSide }),
    terre: mat({ roughness: 0.95 }),
    balcon: mat({ alphaMap: image(fer, false), alphaTest: 0.42, side: DoubleSide, roughness: 0.4, metalness: 0.3 }),
    feuilles: mat({ map: image(feuille), alphaTest: 0.4, side: DoubleSide, roughness: 0.75, feuillage: true, emissive: new Color('#3d5a12'), emissiveIntensity: 0.16 }),
    fenetre: mat({ map: image(fenetres()), roughness: 0.07, metalness: 0.15, envMapIntensity: 1.5, emissiveMap: image(lueurs()), emissive: new Color('#ffffff'), emissiveIntensity: 0.12 }),
    lueur: mat({ roughness: 0.5, emissive: new Color('#ffd9a0'), emissiveIntensity: 0.35 }),
    eau: Object.assign(new MeshPhysicalMaterial({ color: '#3f7f86', roughness: 0.1, normalMap: relief(eauH, 1.4), envMapIntensity: 1.3 }), { userData: { branche: true } }) as MeshStandardMaterial,
  }
}
/** Huit fenêtres : rideaux, plantes, pièces sombres ou allumées. */
export const ALLUMEES = [2, 5, 7]
function fenetres() {
  return toile(2048, 512, (c) => serie(8, (i) => {
    const x = i * 256, on = ALLUMEES.includes(i)
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, on ? '#f3cd8b' : '#55687a'); g.addColorStop(1, on ? '#b9824a' : '#26323e'); rect(c, g as never, x, 0, 256, 512)
    if (on) { rect(c, '#8a5b34', x + 60, 120, 60, 80); rect(c, '#e9dcc0', x + 68, 128, 44, 64); c.fillStyle = '#fff0c8'; c.beginPath(); c.arc(x + 170, 70, 26, 0, 7); c.fill() } else { rect(c, '#3b4a58', x + 150, 260, 70, 252) }
    if (i % 2 === 0 || i === 5) for (const s of [0, 1]) for (let k = 0; k < 9; k++) { const u = k / 9; c.fillStyle = `rgba(${245 - (k % 2) * 28},${240 - (k % 2) * 28},${228 - (k % 2) * 30},.94)`; c.beginPath(); const x0 = s ? 256 - u * 92 : u * 92; const d = s ? -11 : 11; c.moveTo(x + x0, 0); c.lineTo(x + x0 + d, 0); c.quadraticCurveTo(x + x0 + d, 300, x + (s ? 256 - u * 50 : u * 50) + d, 512); c.lineTo(x + (s ? 256 - u * 50 : u * 50), 512); c.quadraticCurveTo(x + x0, 300, x + x0, 0); c.fill() }
    if (i === 3) for (let k = 0; k < 26; k++) { c.fillStyle = k % 2 ? '#5f8f4c' : '#7fae5f'; c.beginPath(); c.ellipse(x + 128 + (alea(k) - 0.5) * 150, 430 - alea(k + 5) * 160, 11, 30, alea(k) * 3, 0, 7); c.fill() }
    if (i === 1) for (let k = 0; k < 16; k++) rect(c, k % 2 ? '#d9d2c2' : '#efe9dc', x, k * 17, 256, 15)
    // Le ciel dans la vitre
    c.fillStyle = '#d9ecf726'; c.beginPath(); c.moveTo(x, 330); c.lineTo(x + 256, 90); c.lineTo(x + 256, 210); c.lineTo(x, 450); c.fill()
  }))
}
function lueurs() { return toile(256, 64, (c) => { rect(c, '#101010', 0, 0, 256, 64); for (const i of ALLUMEES) rect(c, '#ffc97a', i * 32, 0, 32, 64) }) }
