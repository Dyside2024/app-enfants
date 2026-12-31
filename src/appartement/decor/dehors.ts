import { ClampToEdgeWrapping, Color, MathUtils, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, Vector4, Mesh, MeshBasicMaterial, type Camera, type CanvasTexture } from 'three'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import type { Meteo } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import { BLANCS, couvrir } from '../../rendu/temps'
import { MURS, PIECES, PLACARDS } from '../plan'
import { peindreVolants, type Volant } from './volants'

/*
 * Dehors : une ville inventée, vue par les fenêtres, avec la tour Eiffel au loin. Rien d'autre ne ressemble à un vrai quartier.
 * Le ciel, les nuages et trois rangées d'immeubles sont des images séparées, plus ou moins loin derrière la vitre :
 * les plus proches glissent un peu quand l'enfant marche, le fond et la tour Eiffel restent fixes. Un avion, une montgolfière et des oiseaux passent.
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

function ciel(moment: Moment, meteo: Meteo) {
  return imagePeinte(L, H, (ctx) => {
    const fond = ctx.createLinearGradient(0, 0, 0, H)
    CIELS[moment].forEach((c, i) => fond.addColorStop([0, 0.6, 1][i], couvrir(c, meteo, moment)))
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, L, H)
    if (moment !== 'nuit' || meteo !== 'soleil') return
    ctx.fillStyle = '#fff4cf'
    for (let i = 0; i < 110; i++) ctx.fillRect(alea(i) * L, alea(i + 200) * H * 0.6, 2 + alea(i + 9) * 2, 2 + alea(i + 9) * 2)
    ctx.beginPath()
    ctx.arc(760, 44, 20, 0, 7)
    ctx.fill()
  })
}

function nuages(moment: Moment, meteo: Meteo) {
  return imagePeinte(L, H, (ctx) => {
    ctx.fillStyle = meteo === 'pluie' ? { jour: '#8593a1', soir: '#74687e', nuit: '#171c38' }[moment] : { jour: '#ffffff', soir: '#ffdcc8', nuit: '#5d68ac' }[moment]
    ctx.globalAlpha = moment === 'nuit' ? 0.55 : 0.9
    const n = meteo !== 'soleil' ? 14 : moment === 'nuit' ? 4 : 8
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

/** La tour Eiffel : une seule, toujours à la même place, derrière la grande fenêtre du séjour. */
const TOUR = { x: 2.33, large: 0.86, haut: 1.14, bas: 0.11 }
/** La moitié de sa largeur (en mètres) à chaque hauteur, comme la vraie. */
const PROFIL: [haut: number, demi: number][] = [[0, 62], [20, 52], [40, 43], [57, 36], [80, 27.5], [100, 22], [115, 19], [140, 14], [170, 10.5], [210, 7.6], [250, 5.4], [276, 4.4]]
/** Et le vide entre ses pieds, jusqu'à ce qu'ils se rejoignent. */
const VIDE: [haut: number, demi: number][] = [[0, 37], [20, 31], [40, 25], [57, 20], [80, 13.5], [100, 9], [115, 6.5], [140, 2.5], [158, 0]]
const lire = (courbe: [number, number][], h: number) => {
  const i = Math.max(1, courbe.findIndex(([y]) => y >= h))
  const [[a, u], [b, v]] = [courbe[i - 1], courbe[i]]
  return h >= courbe[courbe.length - 1][0] ? courbe[courbe.length - 1][1] : u + ((v - u) * (h - a)) / (b - a)
}

export function tour(moment: Moment) {
  const [l, h] = [512, 1024]
  return imagePeinte(l, h, (ctx) => {
    const [clair, moyen, sombre] = { jour: ['#b08a6a', '#8f6c52', '#6d5040'], soir: ['#b57d6a', '#8c5d5c', '#64434f'], nuit: ['#ffdf8a', '#f2b14c', '#b9762f'] }[moment]
    // 330 mètres de haut sur l'image, le pied en bas.
    const u = 3
    const X = (x: number) => 256 + x * u * 1.12
    const Y = (y: number) => 1012 - y * u
    const trait = (...p: [number, number][]) => {
      ctx.beginPath()
      p.forEach(([x, y]) => ctx.lineTo(X(x), Y(y)))
      ctx.stroke()
    }
    ctx.lineJoin = ctx.lineCap = 'round'
    // Le fond des piliers, un peu transparent : on devine le ciel à travers la dentelle de fer.
    for (const c of [-1, 1]) {
      ctx.beginPath()
      for (let y = 0; y <= 276; y += 4) ctx.lineTo(X(c * lire(PROFIL, y)), Y(y))
      for (let y = 276; y >= 0; y -= 4) ctx.lineTo(X(c * lire(VIDE, y)), Y(y))
      ctx.globalAlpha = moment === 'nuit' ? 0.75 : 0.62
      ctx.fillStyle = c < 0 ? clair : moyen
      ctx.fill()
      ctx.globalAlpha = 1
      // Les croisillons, de plus en plus serrés vers le haut.
      ctx.strokeStyle = sombre
      for (let y = 2; y < 270; ) {
        const [d0, v0] = [lire(PROFIL, y), lire(VIDE, y)]
        const pas = Math.max(6, (d0 - v0) * 0.62)
        const [d1, v1] = [lire(PROFIL, y + pas), lire(VIDE, y + pas)]
        ctx.lineWidth = y < 115 ? 4 : 3
        trait([c * d0, y], [c * v1, y + pas])
        trait([c * v0, y], [c * d1, y + pas])
        trait([c * v1, y + pas], [c * d1, y + pas])
        y += pas
      }
      // Les arêtes, bien nettes
      ctx.strokeStyle = moyen
      ctx.lineWidth = 7
      trait(...PROFIL.map(([y, d]): [number, number] => [c * d, y]))
      ctx.lineWidth = 5
      trait(...VIDE.map(([y, d]): [number, number] => [c * d, y]))
      // Les socles de pierre
      ctx.fillStyle = sombre
      ctx.fillRect(X(c * 50) - 48, Y(3), 96, 12)
    }
    // La grande arche, avec ses rayons
    ctx.strokeStyle = clair
    for (const [r, e] of [[38, 8], [32, 5]]) {
      ctx.lineWidth = e
      ctx.beginPath()
      ctx.ellipse(256, Y(12), r * u * 1.12, r * u, 0, Math.PI, 0)
      ctx.stroke()
    }
    ctx.lineWidth = 3
    for (let a = 0.12; a < 3.1; a += 0.2) trait([Math.cos(a) * 32, 12 + Math.sin(a) * 32], [Math.cos(a) * 38, 12 + Math.sin(a) * 38])
    // Les trois étages : une galerie claire sur une ceinture sombre
    for (const [y, d, e] of [[55, 41, 9], [113, 23, 7], [274, 8, 6]]) {
      ctx.fillStyle = sombre
      ctx.fillRect(X(-d), Y(y + e), X(d) - X(-d), e * u)
      ctx.fillStyle = clair
      ctx.fillRect(X(-d) - 4, Y(y + e) - 3, X(d) - X(-d) + 8, 8)
      for (let x = -d + 2; x < d - 1; x += 4) ctx.fillRect(X(x), Y(y + e * 0.62), 5, e * u * 0.4)
    }
    // Le sommet : la petite coupole et l'antenne
    ctx.fillStyle = moyen
    ctx.beginPath()
    ctx.ellipse(256, Y(281), 5.5 * u, 8 * u, 0, Math.PI, 0)
    ctx.fill()
    ctx.fillRect(253, Y(326), 6, 40 * u)
    ctx.fillRect(249, Y(304), 14, 14)
    if (moment === 'nuit') {
      // Elle scintille.
      ctx.fillStyle = '#fffdf0'
      for (let i = 0; i < 90; i++) {
        const y = 4 + alea(i + 400) * 268
        const [d, v] = [lire(PROFIL, y), lire(VIDE, y)]
        ctx.beginPath()
        ctx.arc(X((i % 2 ? 1 : -1) * (v + (d - v) * alea(i + 500))), Y(y), 3.5, 0, 7)
        ctx.fill()
      }
      return
    }
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = 0.12
    ctx.fillStyle = BRUMES[moment]
    ctx.fillRect(0, 0, l, h)
  })
}

/** Une rangée d'immeubles sur fond transparent ; `rang` 0 = tout au fond. */
export function rangee(moment: Moment, rang: number, meteo: Meteo = 'soleil') {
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
      if (meteo === 'neige') {
        // Une couche épaisse sur le toit, au bord un peu ondulé, et un chapeau blanc sur la cheminée.
        ctx.fillStyle = BLANCS[moment]
        ctx.beginPath()
        ctx.moveTo(x + 4 * taille, y - pente * 0.34)
        ctx.lineTo(x + 11 * taille, y - pente - 4 * taille)
        ctx.lineTo(x + large - 11 * taille, y - pente - 4 * taille)
        ctx.lineTo(x + large - 4 * taille, y - pente * 0.34)
        const bosses = Math.max(3, Math.round(large / (16 * taille)))
        for (let b = bosses; b > 0; b--) {
          const [de, a] = [x + 4 * taille + ((large - 8 * taille) * b) / bosses, x + 4 * taille + ((large - 8 * taille) * (b - 1)) / bosses]
          ctx.quadraticCurveTo((de + a) / 2, y - pente * 0.34 + (5 + alea(b + i) * 7) * taille, a, y - pente * 0.34)
        }
        ctx.fill()
        ctx.fillRect(cx - taille, y - pente - 18 * taille, 17 * taille, 4 * taille)
        ctx.fillRect(x, y - 1.5 * taille, large + 0.5, 3.5 * taille)
      }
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

/**
 * Combien chaque image glisse quand l'enfant marche, dans l'ordre : nuages, puis les trois rangées.
 * Le fond de la ville et la tour Eiffel ne bougent jamais (demande des parents) ; seuls les toits les plus proches glissent un peu.
 */
const LOIN = [0, 0, 0, -1.6]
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
uniform float uTemps, uPente, uPluie, uNeige;
uniform vec3 uBlanc;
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
vec4 tour() {
  vec2 uv = vec2((pos.x - ${TOUR.x.toFixed(2)}) / ${TOUR.large.toFixed(2)} + 0.5, (pos.y - ${TOUR.bas}) / ${(TOUR.haut / (HAUT - BAS)).toFixed(3)});
  return texture2D(uTour, clamp(uv, 0.004, 0.996)) * step(abs(uv.x - 0.5), 0.49) * step(abs(uv.y - 0.5), 0.49);
}
float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Trois rideaux de flocons, du plus loin au plus proche.
float flocons(vec2 p, float t) {
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i), n = 9.0 - k * 2.2;
    vec2 q = p * n + vec2(sin(t * 0.5 + k * 2.0 + p.y * 1.5) * 0.4 + k * 3.7, t * (0.9 + k * 0.25));
    vec2 c = floor(q);
    float h = hasard(c + k * 17.0);
    vec2 o = fract(q) - 0.5 - vec2(h - 0.5, hasard(c.yx + 4.0) - 0.5) * 0.6;
    s += smoothstep(0.17, 0.07, length(o)) * step(0.35, h);
  }
  return min(1.0, s);
}
float gouttes(vec2 p, float t) {
  float s = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 q = vec2((p.x + p.y * 0.12) * (17.0 - k * 5.0) + k * 5.3, 0.0);
    float c = floor(q.x), h = hasard(vec2(c, k));
    q.y = p.y * 1.5 + t * (4.2 + h * 1.6) + h * 9.0;
    s += smoothstep(0.09, 0.03, abs(fract(q.x) - 0.5)) * smoothstep(0.0, 0.3, fract(q.y)) * step(fract(q.y), 0.32) * step(0.3, hasard(vec2(c, floor(q.y))));
  }
  return min(1.0, s);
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
  vec3 c = texture2D(uCiel, vec2(pos.x / ${LARGE.toFixed(1)}, pos.y)).rgb;
  c = poser(c, couche(uNuages, uLoin.x, uTemps * 0.12));
  c = volant(volant(c, uOu[0], uQuoi[0]), uOu[1], uQuoi[1]); // avion, étoile filante
  c = poser(c, couche(uRang0, uLoin.y, 0.0));
  c = poser(c, couche(uRang1, uLoin.z, 0.0));
  c = poser(c, tour());
  c = volant(c, uOu[2], uQuoi[2]); // montgolfière
  c = volant(c, uOu[3], uQuoi[3]); // oiseaux au loin
  c = poser(c, couche(uRang2, uLoin.w, 0.0));
  for (int i = 4; i < ${PLACES}; i++) c = volant(c, uOu[i], uQuoi[i]); // pigeons
  if (uNeige > 0.0) {
    c *= vec3(0.7, 0.75, 0.82); // sinon la vitre éblouit et les flocons ne se voient plus
    c = mix(c, uBlanc * 0.92, flocons(vMonde.xy, uTemps) * 0.92);
    // La neige au bas de la vitre.
    float tas = 0.05 + 0.022 * sin(vMonde.x * 5.3) + 0.014 * sin(vMonde.x * 12.7 + 1.0);
    c = mix(c, uBlanc, smoothstep(tas + 0.012, tas, pos.y));
  } else if (uPluie > 0.0) c = mix(c, uBlanc, gouttes(vMonde.xy, uTemps) * 0.45);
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
  private meteo: Meteo = 'soleil'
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
        uTemps: { value: 0 },
        uPente: { value: 0.8 },
        uPluie: { value: 0 },
        uNeige: { value: 0 },
        uBlanc: { value: new Color() },
        uLoin: { value: new Vector4(...LOIN) },
        uTeinte: { value: new Vector3(1, 1, 1) },
        uOu: { value: Array.from({ length: PLACES }, () => new Vector4(0, 0, 1, 1)) },
        uQuoi: { value: Array.from({ length: PLACES }, () => new Vector4()) },
      },
    })
  }

  changerMoment(moment: Moment, meteo: Meteo) {
    this.moment = moment
    this.meteo = meteo
    for (const i of this.images) i.dispose()
    const u = this.matiere.uniforms
    this.images = [ciel(moment, meteo), nuages(moment, meteo), rangee(moment, 0, meteo), rangee(moment, 1, meteo), rangee(moment, 2, meteo), peindreVolants(), tour(moment)]
    this.images.forEach((image, i) => {
      image.wrapS = i < 5 ? RepeatWrapping : ClampToEdgeWrapping
      image.premultiplyAlpha = true
      u[['uCiel', 'uNuages', 'uRang0', 'uRang1', 'uRang2', 'uVolants', 'uTour'][i]].value = image
    })
    u.uTeinte.value.set(...TEINTES[moment])
    u.uPluie.value = meteo === 'pluie' ? 1 : 0
    u.uNeige.value = meteo === 'neige' ? 1 : 0
    u.uBlanc.value.set(meteo === 'pluie' && moment === 'jour' ? '#e6eef6' : BLANCS[moment])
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
    // La hauteur du regard vers le milieu de la vitre, quand l'enfant est au milieu de la pièce.
    this.matiere.uniforms.uPente.value = (camera.position.y - 1.5) / Math.max(4, camera.position.z - enfant.z + 4)
    const nuit = this.moment === 'nuit'

    // L'avion traverse tout le ciel, puis revient dans l'autre sens.
    const tour = 24
    const a = (t + 19) % tour
    const sens = Math.floor((t + 19) / tour) % 2 ? 1 : -1
    // Par mauvais temps, ni avion ni montgolfière : les pigeons restent.
    const beau = this.meteo === 'soleil'
    if (beau && a < 15) {
      const x = 7 + sens * (a - 7.5) * 2.2
      const clignote = nuit && t % 1.1 < 0.18
      this.poser(0, nuit ? (clignote ? 9 : 8) : 4, x, 1.06 + Math.sin(a * 0.3) * 0.03, 0.62, { sens, loin: 9, teinte: nuit ? 0 : 1 })
    } else this.eteindre(0)

    // La nuit, une étoile filante de temps en temps.
    const f = t % 13
    if (nuit && beau && f > 6 && f < 6.9) this.poser(1, 10, enfant.x - 1 + (f - 6) * 3.4, 1.22 - (f - 6) * 0.42, 0.42, { teinte: 0, opacite: Math.sin(((f - 6) / 0.9) * Math.PI) })
    else this.eteindre(1)

    if (nuit || !beau) this.eteindre(2)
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
