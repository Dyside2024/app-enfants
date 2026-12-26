import { ClampToEdgeWrapping, MathUtils, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, Vector4, Mesh, MeshBasicMaterial, type Camera, type CanvasTexture } from 'three'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import type { Moment } from '../../app/moment'
import { MURS, PIECES, PLACARDS } from '../plan'
import { peindreVolants, type Volant } from './volants'

/*
 * Dehors : une ville inventée, vue par les fenêtres, avec la tour Eiffel au loin. Rien d'autre ne ressemble à un vrai quartier.
 * Le ciel, les nuages et trois rangées d'immeubles sont des images séparées, plus ou moins loin derrière la vitre :
 * elles glissent les unes devant les autres quand l'enfant marche. Un avion, une montgolfière et des oiseaux passent.
 */

const CIELS: Record<Moment, [string, string, string]> = {
  jour: ['#5fb8ec', '#a9dcf6', '#eef8fb'],
  soir: ['#6a62b8', '#f09a86', '#ffd59e'],
  nuit: ['#12173f', '#2a3272', '#4a549a'],
}
const TOITS: Record<Moment, string[]> = {
  jour: ['#8ea6bd', '#7c96b0', '#a5b7c8', '#d08c68'],
  soir: ['#7d6f9c', '#6d6190', '#94809f', '#a86a6c'],
  nuit: ['#2c3566', '#262e5a', '#364075', '#3a3560'],
}
const FACADES: Record<Moment, string[]> = {
  jour: ['#f6ead6', '#efdfc6', '#fbf3e4'],
  soir: ['#d6a59a', '#c79692', '#e2b3a0'],
  nuit: ['#3b447c', '#343c70', '#434d88'],
}
/** La couleur de l'air : plus un immeuble est loin, plus il s'y perd. */
const BRUMES: Record<Moment, string> = { jour: '#cfeaf7', soir: '#f3b79a', nuit: '#3c468a' }
/** La lumière reçue par ce qui vole. */
const TEINTES: Record<Moment, [number, number, number]> = { jour: [1, 1, 1], soir: [1, 0.8, 0.74], nuit: [0.5, 0.55, 0.85] }

const alea = (i: number) => {
  const s = Math.sin(i * 53.3 + 7.9) * 43758.5453
  return s - Math.floor(s)
}

/** Une image fait 14 unités de large (l'appartement) et se répète. */
const LARGE = 14
const [L, H] = [2048, 256]

function ciel(moment: Moment) {
  return imagePeinte(L, H, (ctx) => {
    const fond = ctx.createLinearGradient(0, 0, 0, H)
    CIELS[moment].forEach((c, i) => fond.addColorStop([0, 0.6, 1][i], c))
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, L, H)
    if (moment !== 'nuit') return
    ctx.fillStyle = '#fff4cf'
    for (let i = 0; i < 110; i++) ctx.fillRect(alea(i) * L, alea(i + 200) * H * 0.6, 2 + alea(i + 9) * 2, 2 + alea(i + 9) * 2)
    ctx.beginPath()
    ctx.arc(760, 44, 20, 0, 7)
    ctx.fill()
  })
}

function nuages(moment: Moment) {
  return imagePeinte(L, H, (ctx) => {
    ctx.fillStyle = moment === 'jour' ? '#ffffff' : moment === 'soir' ? '#ffdcc8' : '#5d68ac'
    ctx.globalAlpha = moment === 'nuit' ? 0.55 : 0.9
    const n = moment === 'nuit' ? 4 : 8
    for (let i = 0; i < n; i++) {
      const [x, y, t] = [((i + 0.5) * L) / n + (alea(i) - 0.5) * 60, 44 + alea(i + 5) * 70, 0.8 + alea(i + 8) * 0.6]
      ctx.beginPath()
      for (const [dx, dy, r] of [[0, 0, 19], [-26, 7, 12], [27, 6, 14], [48, 11, 7]]) {
        ctx.moveTo(x + dx * t, y + dy * t)
        ctx.ellipse(x + dx * t, y + dy * t, r * 1.5 * t, r * t, 0, 0, 7)
      }
      ctx.fill()
    }
  })
}

/** La tour Eiffel, seule sur son image : elle ne se répète pas. */
const TOUR = { large: 0.52, bas: 0.14 }
export function tour(moment: Moment) {
  const [l, h] = [256, 512]
  return imagePeinte(l, h, (ctx) => {
    const [clair, sombre] = { jour: ['#8a6d5e', '#6b5249'], soir: ['#8a5f63', '#6b4a5c'], nuit: ['#ffcf6b', '#d9913f'] }[moment]
    // La moitié de la largeur à chaque hauteur : pieds écartés, puis une flèche toute fine.
    const demi = (y: number) => 4 + 108 * ((y - 60) / 440) ** 2.3
    const cote = (c: number, de: number, a: number, dedans: (y: number) => number) => {
      ctx.beginPath()
      for (let y = de; y <= a; y += 4) ctx.lineTo(128 + c * demi(y), y)
      for (let y = a; y >= de; y -= 4) ctx.lineTo(128 + c * dedans(y), y)
      ctx.fill()
    }
    ctx.fillStyle = clair
    for (const c of [-1, 1]) {
      cote(c, 60, 300, () => 0)
      cote(c, 300, 396, (y) => demi(y) * 0.42)
      cote(c, 396, 500, (y) => demi(y) * 0.5)
    }
    // Les croisillons
    ctx.strokeStyle = sombre
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let y = 130; y < 300; y += 26) {
      ctx.moveTo(128 - demi(y), y)
      ctx.lineTo(128 + demi(y + 26), y + 26)
      ctx.moveTo(128 + demi(y), y)
      ctx.lineTo(128 - demi(y + 26), y + 26)
    }
    for (const c of [-1, 1])
      for (let y = 312; y < 486; y += 24) {
        ctx.moveTo(128 + c * demi(y), y)
        ctx.lineTo(128 + c * demi(y + 24) * 0.5, y + 24)
        ctx.moveTo(128 + c * demi(y) * 0.45, y)
        ctx.lineTo(128 + c * demi(y + 24), y + 24)
      }
    ctx.stroke()
    // L'arche entre les pieds, les trois étages et l'antenne
    ctx.lineWidth = 7
    ctx.strokeStyle = clair
    ctx.beginPath()
    ctx.ellipse(128, 484, 52, 72, 0, Math.PI, 0)
    ctx.stroke()
    ctx.fillStyle = sombre
    for (const [y, d, e] of [[392, demi(392) + 9, 13], [292, demi(292) + 7, 10], [82, 9, 9]]) ctx.fillRect(128 - d, y, d * 2, e)
    ctx.fillRect(125.5, 26, 5, 60)
    if (moment === 'nuit') {
      ctx.fillStyle = '#fffbe6'
      for (let i = 0; i < 60; i++) {
        const y = 90 + alea(i + 400) * 390
        const large = demi(y) * (y > 300 ? 0.5 + alea(i + 500) * 0.45 : alea(i + 500))
        ctx.fillRect(126 + (i % 2 ? 1 : -1) * large, y, 5, 5)
      }
      return
    }
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = 0.25
    ctx.fillStyle = BRUMES[moment]
    ctx.fillRect(0, 0, l, h)
  })
}

/** Une rangée d'immeubles sur fond transparent ; `rang` 0 = tout au fond. */
export function rangee(moment: Moment, rang: number) {
  return imagePeinte(L, H, (ctx) => {
    const taille = [0.72, 1, 1.45][rang]
    const base = [146, 178, 214][rang]
    // Des largeurs au hasard, ajustées pour que l'image se répète sans coupure.
    const largeurs = Array.from({ length: Math.round(L / (108 * taille)) }, (_, i) => 74 + alea(i + rang * 100) * 74)
    const juste = L / largeurs.reduce((a, b) => a + b)
    let x = 0
    largeurs.forEach((brut, j) => {
      const i = j + rang * 100
      const large = brut * juste
      const y = base + alea(i + 31) * 24
      const facade = FACADES[moment][i % 3]
      const pente = 25 * taille
      // Un ou deux petits détails sur le toit
      const cx = x + large * (0.2 + alea(i + 3) * 0.5)
      ctx.fillStyle = FACADES[moment][(i + 1) % 3]
      ctx.fillRect(cx, y - pente - 15 * taille, 15 * taille, 26 * taille)
      ctx.fillStyle = moment === 'nuit' ? '#5a4668' : '#d98d64'
      for (const d of [0, 6, 11]) ctx.fillRect(cx + d * taille, y - pente - 21 * taille, 4 * taille, 7 * taille)
      if (rang && alea(i + 61) > 0.6) {
        ctx.strokeStyle = moment === 'nuit' ? '#7a84bd' : '#6d7785'
        ctx.lineWidth = 2
        const ax = x + large * 0.85
        ctx.beginPath()
        ctx.moveTo(ax, y - pente + 4)
        ctx.lineTo(ax, y - pente - 24)
        for (const d of [22, 16, 10]) {
          ctx.moveTo(ax - 8, y - pente - d)
          ctx.lineTo(ax + 8, y - pente - d)
        }
        ctx.stroke()
      }
      ctx.fillStyle = facade
      ctx.fillRect(x, y, large + 0.5, H)
      ctx.fillStyle = TOITS[moment][Math.floor(alea(i + 77) * 4)]
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 12 * taille, y - pente)
      ctx.lineTo(x + large - 12 * taille, y - pente)
      ctx.lineTo(x + large, y)
      ctx.fill()
      const [fl, fh, pasX, pasY] = [10 * taille, 15 * taille, 21 * taille, 27 * taille]
      const n = Math.max(1, Math.floor((large - 12 * taille) / pasX))
      for (let a = 0; a < n; a++)
        for (let fy = y + 12 * taille; fy < H; fy += pasY) {
          const fx = x + (large - n * pasX) / 2 + a * pasX + (pasX - fl) / 2
          const allumee = moment !== 'jour' && alea(fx + fy) > 0.45
          ctx.fillStyle = allumee ? '#ffd98a' : moment === 'jour' ? '#a9c9dc' : moment === 'soir' ? '#8f7596' : '#232b57'
          ctx.fillRect(fx, fy, fl, fh)
        }
      x += large
    })
    // L'air entre nous et eux
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = [0.55, 0.24, 0][rang]
    ctx.fillStyle = BRUMES[moment]
    ctx.fillRect(0, 0, L, H)
  })
}

/** Loin derrière la vitre, dans l'ordre : nuages, puis les trois rangées. */
const LOIN = [16, 11, 6, 2.6]
/** Le bas et le haut des vitres. */
const [BAS, HAUT] = [0.85, 2.15]
const PLACES = 7

const SOMMETS = `
varying vec3 vMonde;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vMonde = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`

const POINTS = `
uniform sampler2D uCiel, uNuages, uRang0, uRang1, uRang2, uVolants, uTour;
uniform float uTemps, uPente, uTourX;
uniform vec4 uLoin;
uniform vec3 uTeinte;
uniform vec4 uOu[${PLACES}];   // milieu x, y puis demi-largeur (négative = retourné) et demi-hauteur
uniform vec4 uQuoi[${PLACES}]; // case de l'image (x, y), opacité, part de la teinte
varying vec3 vMonde;

vec2 pos; vec2 regard;
// Le point visé, vu à travers la vitre, sur une image posée \`d\` plus loin.
vec4 couche(sampler2D image, float d, float glisse) {
  vec2 p = vec2(pos.x + regard.x * d + glisse, pos.y - clamp((regard.y - uPente) * d, -0.26, 0.2));
  return texture2D(image, vec2(p.x / ${LARGE.toFixed(1)}, clamp(p.y, 0.004, 0.996)));
}
// Très loin : elle suit presque le regard, et on la retrouve par toutes les fenêtres.
vec4 tour() {
  vec2 p = vec2(pos.x - uTourX, pos.y - clamp((regard.y - uPente) * 11.0, -0.26, 0.2));
  vec2 uv = vec2(p.x / ${TOUR.large.toFixed(2)} + 0.5, (p.y - ${TOUR.bas}) / ${((TOUR.large * 2) / (HAUT - BAS)).toFixed(3)});
  return texture2D(uTour, clamp(uv, 0.004, 0.996)) * step(abs(uv.x - 0.5), 0.49) * step(abs(uv.y - 0.5), 0.49);
}
vec3 poser(vec3 fond, vec4 c) { return c.rgb + fond * (1.0 - c.a); }
vec3 volant(vec3 fond, vec4 ou, vec4 quoi) {
  vec2 q = (pos * vec2(1.0, ${(HAUT - BAS).toFixed(2)}) - ou.xy) / ou.zw;
  float dedans = step(abs(q.x), 0.98) * step(abs(q.y), 0.98) * quoi.z;
  vec2 uv = (quoi.xy + clamp(q, -0.98, 0.98) * 0.5 + 0.5) / vec2(4.0, 3.0);
  vec4 c = texture2D(uVolants, uv) * dedans;
  c.rgb *= mix(vec3(1.0), uTeinte, quoi.w);
  return poser(fond, c);
}
void main() {
  pos = vec2(vMonde.x, (vMonde.y - ${BAS}) / ${(HAUT - BAS).toFixed(2)});
  vec3 d = vMonde - cameraPosition;
  regard = vec2(d.x, -d.y) / max(0.5, abs(d.z));
  vec3 c = texture2D(uCiel, vec2((pos.x + regard.x * 20.0) / ${LARGE.toFixed(1)}, pos.y)).rgb;
  c = poser(c, couche(uNuages, uLoin.x, uTemps * 0.12));
  c = volant(volant(c, uOu[0], uQuoi[0]), uOu[1], uQuoi[1]); // avion, étoile filante
  c = poser(c, couche(uRang0, uLoin.y, 0.0));
  c = poser(c, tour());
  c = volant(c, uOu[2], uQuoi[2]); // montgolfière
  c = volant(c, uOu[3], uQuoi[3]); // oiseaux au loin
  c = poser(c, couche(uRang1, uLoin.z, 0.0));
  c = poser(c, couche(uRang2, uLoin.w, 0.0));
  for (int i = 4; i < ${PLACES}; i++) c = volant(c, uOu[i], uQuoi[i]); // pigeons
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`

const FENETRES = MURS.filter((m) => m.sens === 'couche' && m.en === 0).flatMap((m) => m.trous ?? [])
const REBORD = 0.03

interface Pigeon {
  etat: 'loin' | 'arrive' | 'pose' | 'part'
  t: number
  duree: number
  de: [number, number]
  a: [number, number]
  sens: number
}

/** La vue par les fenêtres : une seule matière pour toutes les vitres, et tout ce qui y bouge. */
export class Dehors {
  readonly matiere: ShaderMaterial
  private temps = 0
  private moment: Moment = 'jour'
  private images: CanvasTexture[] = []
  private pigeons: Pigeon[] = [2.5, 6, 15].map((duree) => ({ etat: 'loin', t: 0, duree, de: [0, 0], a: [0, 0], sens: 1 }))

  constructor() {
    this.matiere = new ShaderMaterial({
      vertexShader: SOMMETS,
      fragmentShader: POINTS,
      uniforms: {
        uCiel: { value: null },
        uNuages: { value: null },
        uRang0: { value: null },
        uRang1: { value: null },
        uRang2: { value: null },
        uVolants: { value: null },
        uTour: { value: null },
        uTourX: { value: 7 },
        uTemps: { value: 0 },
        uPente: { value: 0.8 },
        uLoin: { value: new Vector4(...LOIN) },
        uTeinte: { value: new Vector3(1, 1, 1) },
        uOu: { value: Array.from({ length: PLACES }, () => new Vector4(0, 0, 1, 1)) },
        uQuoi: { value: Array.from({ length: PLACES }, () => new Vector4()) },
      },
    })
  }

  changerMoment(moment: Moment) {
    this.moment = moment
    for (const i of this.images) i.dispose()
    const u = this.matiere.uniforms
    this.images = [ciel(moment), nuages(moment), rangee(moment, 0), rangee(moment, 1), rangee(moment, 2), peindreVolants(), tour(moment)]
    this.images.forEach((image, i) => {
      image.wrapS = i < 5 ? RepeatWrapping : ClampToEdgeWrapping
      image.premultiplyAlpha = true
      u[['uCiel', 'uNuages', 'uRang0', 'uRang1', 'uRang2', 'uVolants', 'uTour'][i]].value = image
    })
    u.uTeinte.value.set(...TEINTES[moment])
  }

  liberer() {
    for (const i of this.images) i.dispose()
    this.matiere.dispose()
  }

  /** Place une image volante. `loin` = 0 : contre la vitre ; sinon elle glisse avec le décor. */
  private poser(n: number, quoi: Volant, x: number, y: number, demi: number, plus: { sens?: number; loin?: number; opacite?: number; teinte?: number; haut?: number } = {}) {
    const { sens = 1, loin = 0, opacite = 1, teinte = 1, haut = demi } = plus
    // Ce qui est loin paraît plus petit et se décale quand la caméra avance.
    const k = loin / this.distance
    this.matiere.uniforms.uOu.value[n].set((x + this.cameraX * k) / (1 + k), y, (demi * sens) / (1 + k), haut / (1 + k))
    this.matiere.uniforms.uQuoi.value[n].set(quoi % 4, 2 - Math.floor(quoi / 4), opacite, teinte)
  }
  private eteindre(n: number) {
    this.matiere.uniforms.uQuoi.value[n].z = 0
  }
  private cameraX = 7
  private distance = 20

  /** `enfant` : sa place, pour que les pigeons s'envolent quand il approche. */
  animer(dt: number, camera: Camera, enfant: { x: number; z: number }) {
    this.temps += dt
    const t = this.temps
    this.cameraX = camera.position.x
    this.distance = Math.max(4, camera.position.z)
    this.matiere.uniforms.uTemps.value = t
    this.matiere.uniforms.uTourX.value = this.cameraX + 0.3 + (7 - this.cameraX) * 0.04
    // La hauteur du regard vers le milieu de la vitre, quand l'enfant est au milieu de la pièce.
    this.matiere.uniforms.uPente.value = (camera.position.y - 1.5) / Math.max(4, camera.position.z - enfant.z + 4)
    const nuit = this.moment === 'nuit'

    // L'avion traverse tout le ciel, puis revient dans l'autre sens.
    const tour = 24
    const a = (t + 19) % tour
    const sens = Math.floor((t + 19) / tour) % 2 ? 1 : -1
    if (a < 15) {
      const x = 7 + sens * (a - 7.5) * 2.2
      const clignote = nuit && t % 1.1 < 0.18
      this.poser(0, nuit ? (clignote ? 9 : 8) : 4, x, 1.06 + Math.sin(a * 0.3) * 0.03, 0.62, { sens, loin: 9, teinte: nuit ? 0 : 1 })
    } else this.eteindre(0)

    // La nuit, une étoile filante de temps en temps.
    const f = t % 13
    if (nuit && f > 6 && f < 6.9) this.poser(1, 10, enfant.x - 1 + (f - 6) * 3.4, 1.22 - (f - 6) * 0.42, 0.42, { teinte: 0, opacite: Math.sin(((f - 6) / 0.9) * Math.PI) })
    else this.eteindre(1)

    if (nuit) this.eteindre(2)
    else this.poser(2, 5, MathUtils.euclideanModulo(3 + t * 0.16, 24) - 5, 0.86 + Math.sin(t * 0.5) * 0.05, 0.36, { loin: 5 })

    const o = (t + 6) % 19
    if (!nuit && o < 13) this.poser(3, Math.floor(t * 5) % 2 ? 6 : 7, 17 - o * 1.6, 0.98 + Math.sin(o) * 0.06, 0.4, { loin: 4 })
    else this.eteindre(3)

    this.pigeons.forEach((p, i) => this.animerPigeon(p, 4 + i, dt, enfant, nuit))
  }

  private animerPigeon(p: Pigeon, n: number, dt: number, enfant: { x: number; z: number }, nuit: boolean) {
    p.t += dt
    const demi = 0.25
    if (p.etat === 'loin') {
      this.eteindre(n)
      if (nuit || p.t < p.duree) return // la nuit, les pigeons dorment
      // Il choisit une fenêtre, de préférence celle de la pièce où l'on est, loin de l'enfant et des autres.
      const visibles = FENETRES.filter((f) => Math.abs((f.de + f.a) / 2 - enfant.x) < 4)
      const f = (visibles.length ? visibles : FENETRES)[Math.floor(Math.random() * (visibles.length || FENETRES.length))]
      const x = f.de + 0.3 + Math.random() * (f.a - f.de - 0.6)
      if (this.peur(x, enfant) || this.pigeons.some((q) => q !== p && q.etat !== 'loin' && Math.abs(q.a[0] - x) < 0.5)) {
        p.t = p.duree - 1
        return
      }
      const cote = Math.random() < 0.5 ? -1 : 1
      Object.assign(p, { etat: 'arrive', t: 0, duree: 1.7, de: [x + cote * 3, 1.1], a: [x, REBORD + demi * 0.86], sens: -cote })
    }
    if (p.etat === 'pose') {
      const [x, y] = p.a
      if (this.peur(x, enfant) || p.t > p.duree || nuit) {
        const cote = Math.random() < 0.5 ? -1 : 1
        Object.assign(p, { etat: 'part', t: 0, duree: 1.4, de: [x, y], a: [x + cote * 3.4, 1.35], sens: cote })
      } else {
        // Il picore, relève la tête, et fait un petit saut de côté de temps en temps.
        const c = (p.t + n) % 3.4
        const pique = c < 1.1 && Math.floor(c * 5.5) % 2 === 0
        const saut = c > 2.2 && c < 2.5 ? Math.sin(((c - 2.2) / 0.3) * Math.PI) * 0.06 : 0
        const tourne = Math.floor((p.t + n) / 3.4) % 2 ? -p.sens : p.sens
        this.poser(n, pique ? 1 : 0, x, y + saut, demi, { sens: tourne })
        return
      }
    }
    // En vol : il freine en arrivant, il accélère en partant.
    const v = Math.min(1, p.t / p.duree)
    const e = p.etat === 'arrive' ? 1 - (1 - v) ** 2 : v ** 1.6
    const x = p.de[0] + (p.a[0] - p.de[0]) * e
    const y = p.de[1] + (p.a[1] - p.de[1]) * (p.etat === 'arrive' ? e : Math.sqrt(e))
    this.poser(n, Math.floor(p.t * 11) % 2 ? 2 : 3, x, y, demi * 1.25, { sens: p.sens })
    if (v < 1) return
    if (p.etat === 'arrive') Object.assign(p, { etat: 'pose', t: 0, duree: 9 + Math.random() * 9 })
    else Object.assign(p, { etat: 'loin', t: 0, duree: 4 + Math.random() * 8 })
  }

  private peur(x: number, enfant: { x: number; z: number }) {
    return enfant.z < 1.7 && Math.abs(enfant.x - x) < 1.1
  }
}

/** Le dessous de la maison de poupée : son ombre douce, posée sur un fond uni. */
export function ombreMaison(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const [l, h, px, bord] = [22, 30.5, 24, 4]
  const image = imagePeinte(l * px, h * px, (ctx) => {
    const loin = 4000
    ctx.shadowColor = 'rgba(38, 34, 66, 1)'
    ctx.shadowOffsetX = loin
    for (const flou of [2.6, 0.9]) {
      ctx.shadowBlur = flou * px
      ctx.beginPath()
      for (const [x0, z0, x1, z1] of [...PIECES.flatMap((p) => p.zones), ...PLACARDS.map((p) => p.zone)])
        ctx.rect((x0 + bord) * px - loin, (z0 + bord + 0.25) * px, (x1 - x0) * px, (z1 - z0) * px)
      ctx.fill()
    }
  })
  const ombre = new Mesh(new PlaneGeometry(l, h).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: image, transparent: true, opacity: 0.34, depthWrite: false }))
  ombre.position.set(l / 2 - bord, -0.42, h / 2 - bord)
  return ombre
}
