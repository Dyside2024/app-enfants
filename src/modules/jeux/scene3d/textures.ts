import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three'
import { imagePeinte, vent } from '../course3d/outils'

/*
 * Les textures du grand saut et de la fusée. Aucun fichier image : tout est calculé une seule fois, au premier besoin.
 * Un « grain » est une petite image qui se répète : sa hauteur (rouge) fonce ou éclaircit la couleur, sa pente (vert et bleu)
 * donne un vrai relief qui accroche la lumière, et son usure (opacité) rend la surface plus mate ou plus brillante par endroits.
 */

export type Grain = 'poil' | 'pierre' | 'bois' | 'feuille' | 'crepi' | 'ecaille' | 'peau' | 'metal'

/** Un bruit doux qui se répète sans couture tous les `n` carreaux. Renvoie de 0 à 1. */
function bruit(x: number, y: number, nx: number, ny: number, graine: number): number {
  const alea = (i: number, j: number) => {
    const s = Math.sin((((i % nx) + nx) % nx) * 127.1 + (((j % ny) + ny) % ny) * 311.7 + graine * 74.7) * 43758.5453
    return s - Math.floor(s)
  }
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - i, y - j]
  const [fu, fv] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
  const haut = alea(i, j) + (alea(i + 1, j) - alea(i, j)) * fu
  const bas = alea(i, j + 1) + (alea(i + 1, j + 1) - alea(i, j + 1)) * fu
  return haut + (bas - haut) * fv
}

/** Plusieurs bruits de plus en plus fins, superposés. (u, v) de 0 à 1 ; (nx, ny) = nombre de grosses taches. */
export function nuances(u: number, v: number, nx: number, ny: number, graine = 1, couches = 4): number {
  let [total, force, somme] = [0, 0.5, 0]
  for (let k = 0; k < couches; k++) {
    const f = 2 ** k
    total += bruit(u * nx * f, v * ny * f, nx * f, ny * f, graine + k) * force
    somme += force
    force *= 0.55
  }
  return total / somme
}

const cote = 256
const GRAINS: Record<Grain, (u: number, v: number) => number> = {
  // Des poils couchés vers le bas.
  poil: (u, v) => 0.5 + (nuances(u + Math.sin(v * 6.283) * 0.012, v, 56, 9, 3, 2) - 0.5) * 0.95 + (nuances(u, v, 4, 4, 5, 2) - 0.5) * 0.35,
  pierre: (u, v) => {
    const fissure = Math.abs(nuances(u, v, 4, 4, 11, 3) - 0.5)
    return 0.5 + (nuances(u, v, 7, 7, 2, 5) - 0.5) * 1.3 - (fissure < 0.012 ? 0.28 * (1 - fissure / 0.012) : 0)
  },
  bois: (u, v) => {
    const veine = Math.sin((v * 13 + nuances(u, v, 2, 5, 4, 3) * 5) * 6.283)
    return 0.5 + veine * 0.17 + (nuances(u, v, 3, 64, 6, 2) - 0.5) * 0.65
  },
  feuille: (u, v) => 0.5 + (nuances(u, v, 13, 13, 8, 3) - 0.5) * 1.5,
  crepi: (u, v) => 0.5 + (nuances(u, v, 30, 30, 9, 3) - 0.5) * 0.7 + (nuances(u, v, 3, 3, 9, 2) - 0.5) * 0.3,
  // Des écailles en quinconce, claires au milieu.
  ecaille: (u, v) => {
    const n = 10
    let mieux = 0
    for (let k = 0; k < 2; k++) {
      const y = v * n + k * 0.5
      const x = u * n + k * 0.5
      const [dx, dy] = [x - Math.floor(x) - 0.5, y - Math.floor(y) - 0.5]
      mieux = Math.max(mieux, 1 - Math.hypot(dx, dy) / 0.56)
    }
    return 0.24 + Math.sqrt(Math.max(0, mieux)) * 0.55
  },
  peau: (u, v) => 0.5 + (nuances(u, v, 20, 20, 7, 2) - 0.5) * 0.8,
  metal: (u, v) => {
    const joint = Math.min(Math.abs(((v * 4) % 1) - 0.5), Math.abs(((u * 4 + (Math.floor(v * 4 + 0.5) % 2) * 0.5) % 1) - 0.5))
    return 0.52 + (nuances(u, v, 3, 80, 12, 2) - 0.5) * 0.25 - (joint < 0.022 ? 0.34 : 0)
  },
}

const grains = new Map<Grain, DataTexture>()
/** Combien une pente est agrandie pour tenir dans l'image : relue dans le calcul de la matière. */
const PENTE = 3
function imageGrain(nom: Grain): DataTexture {
  let t = grains.get(nom)
  if (!t) {
    const n = cote
    const h = new Float32Array(n * n)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.max(0, Math.min(1, GRAINS[nom](x / n, y / n)))
    const d = new Uint8Array(n * n * 4)
    const lu = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)]
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = lu(x, y)
      // Un creux entouré de bosses garde la poussière : il est plus mat.
      const autour = (lu(x - 3, y) + lu(x + 3, y) + lu(x, y - 3) + lu(x, y + 3)) / 4
      d.set([c * 255, 128 + (lu(x + 1, y) - lu(x - 1, y)) * 127 * PENTE, 128 + (lu(x, y + 1) - lu(x, y - 1)) * 127 * PENTE, Math.max(0, Math.min(255, 128 + (autour - c) * 500 + (0.5 - c) * 110))], (y * n + x) * 4)
    }
    t = new DataTexture(d, n, n)
    t.wrapS = t.wrapT = RepeatWrapping
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 4
    t.needsUpdate = true
    grains.set(nom, t)
  }
  return t
}

/** Une image calculée point par point ; `point` reçoit (u, v) de 0 à 1 et rend rouge, vert, bleu, opacité (0 à 255). */
export function imageCalculee(l: number, h: number, point: (u: number, v: number) => [number, number, number, number]): CanvasTexture {
  const t = imagePeinte(l, h, (ctx) => {
    const img = ctx.createImageData(l, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) img.data.set(point(x / l, y / h), (y * l + x) * 4)
    ctx.putImageData(img, 0, 0)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

interface Options {
  /** Répétitions du grain par unité de l'objet. */
  echelle?: number
  /** Contraste de la couleur (0 = uni). */
  force?: number
  relief?: number
  mat?: number
  metal?: number
  /** Assombrit le pied de l'objet, jusqu'à cette hauteur : il a l'air vraiment posé au sol. */
  pied?: number
  /** Se balance au vent, de plus en plus en montant (même mouvement que les feuilles des arbres de la course). `souple` = force. */
  souple?: number
  /** Le bord de lumière qui détache l'objet du fond (0 = aucun). */
  bord?: number
  /** La lumière qui passe au travers (0 = aucune) : feuilles, bonbons, ballons. */
  translucide?: number
}

/** Le soleil derrière une feuille, un ballon ou un bonbon : un peu de lumière passe au travers, plus colorée. */
export const TRAVERSER = `
          #if NUM_DIR_LIGHTS > 0
          {
            vec3 vers = directionalLights[0].direction;
            float dos = saturate(-dot(normalize(vNormal) * faceDirection, vers) * 0.7 + 0.3);
            float face = pow(saturate(-dot(normalize(vViewPosition), vers)), 3.0);
            outgoingLight += diffuseColor.rgb * diffuseColor.rgb * directionalLights[0].color * uTraverse * dos * (0.35 + face);
          }
          #endif`

/**
 * Matière peinte avec un grain et du relief. Le grain est projeté par les trois côtés de l'objet,
 * donc il marche sur n'importe quelle forme, sans réglage.
 */
export function matiereGrain(grain: Grain, o: Options = {}): MeshStandardMaterial {
  const { echelle = 1, force = 0.3, relief = 0.03, mat = 0.6, metal = 0, pied = 0, souple = 0, bord = 0.5, translucide = grain === 'feuille' ? 0.16 : 0 } = o
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: mat, metalness: metal })
  // Pas de veines de bois sur un toit enneigé, ni de feuillage sur l'étoile d'un sapin.
  const tri = {
    feuille: 'g = mix(0.5, g, 0.12 + 0.88 * smoothstep(-0.02, 0.06, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)))',
    bois: 'g = mix(g, 0.5, 0.85 * smoothstep(0.35, 0.6, diffuseColor.b))',
  }[grain as string] ?? ''
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: imageGrain(grain) }, reglage: { value: [echelle, force, relief, pied] }, uBord: { value: bord }, uTraverse: { value: translucide }, uVent: vent })
    s.vertexShader =
      'varying vec3 vObjet;\nvarying vec3 vObjetN;\nuniform float uVent;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vObjet = position;
        vObjetN = normal;
        ${souple ? `float leve = min(transformed.y, 6.0);
        leve = leve * leve * 0.011 * ${souple.toFixed(2)};
        float graine = fract(length(modelMatrix[0].xyz) * 37.0 + modelMatrix[0].x * 5.0) * 6.28;
        #ifdef USE_INSTANCING
          graine += instanceMatrix[3].x;
        #endif
        transformed.x += (sin(uVent * 1.5 + graine) + 0.35 * sin(uVent * 3.7 + graine * 2.0 + position.y)) * leve;
        transformed.z += sin(uVent * 1.2 + graine * 1.7) * 0.6 * leve;` : ''}`)
    s.fragmentShader =
      'uniform sampler2D grain;\nuniform vec4 reglage;\nuniform float uBord;\nuniform float uTraverse;\nvarying vec3 vObjet;\nvarying vec3 vObjetN;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 cotes = pow(abs(normalize(vObjetN)), vec3(4.0));
          cotes /= cotes.x + cotes.y + cotes.z;
          vec3 pg = vObjet * reglage.x;
          vec4 gx4 = texture2D(grain, pg.zy) * cotes.x, gy4 = texture2D(grain, pg.xz) * cotes.y, gz4 = texture2D(grain, pg.xy) * cotes.z;
          float g = gx4.r + gy4.r + gz4.r;
          float usure = gx4.a + gy4.a + gz4.a - 0.5;
          // La pente du relief, dans le repère de l'objet.
          vec2 px = gx4.gb - 0.502 * cotes.x, py = gy4.gb - 0.502 * cotes.y, pz = gz4.gb - 0.502 * cotes.z;
          vec3 penteObjet = vec3(py.x + pz.x, px.y + pz.y, px.x + py.y) * (reglage.x * ${(cote / PENTE).toFixed(1)});
          float brut = g;
          ${tri};
          diffuseColor.rgb *= 1.0 + (g - 0.5) * reglage.y * 2.0;
          if (reglage.w > 0.0) diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(-0.1, 1.0, vObjet.y / reglage.w));`,
        )
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor * (1.0 + usure * (0.35 + reglage.y)), 0.06, 1.0);`)
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec3 bx = dFdx(-vViewPosition);
          vec3 by = dFdy(-vViewPosition);
          vec3 r1 = cross(by, normal);
          vec3 r2 = cross(normal, bx);
          float aire = dot(bx, r1) * faceDirection;
          // De loin, le relief s'efface au lieu de scintiller.
          float net = reglage.z * 1.2 * (1.0 - smoothstep(0.5, 1.8, length(fwidth(pg)) * 32.0));
          if (abs(brut - 0.5) > 0.001) net *= clamp((g - 0.5) / (brut - 0.5), 0.0, 1.0);
          float gx = clamp(dot(penteObjet, dFdx(vObjet)), -0.35, 0.35) * net;
          float gy = clamp(dot(penteObjet, dFdy(vObjet)), -0.35, 0.35) * net;
          normal = normalize(abs(aire) * normal - sign(aire) * (gx * r1 + gy * r2));`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float lisiere = pow(1.0 - saturate(dot(normalize(vNormal) * faceDirection, normalize(vViewPosition))), 3.0);
          outgoingLight += (diffuseColor.rgb * 0.6 + 0.07) * lisiere * uBord * (0.4 + 0.6 * saturate(vObjetN.y + 0.4));
          ${translucide ? TRAVERSER : ''}
          #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'grain' + (tri ? grain : '') + souple + !!translucide
  return m
}

// --- L'ombre douce posée sous un objet ---

let imageOmbre: Texture | null = null
const formeOmbre = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** Une tache sombre et floue au sol : elle « colle » l'objet par terre. */
export function ombreContact(largeur: number, profondeur: number, force: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  imageOmbre ??= imagePeinte(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[[0, 'ff'], [0.35, 'c8'], [0.65, '50'], [1, '00']].forEach(([k, a]) => g.addColorStop(k as number, '#10163a' + a))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const m = new Mesh(formeOmbre, new MeshBasicMaterial({ map: imageOmbre, transparent: true, opacity: force, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  m.scale.set(largeur, 1, profondeur)
  m.position.y = 0.025
  m.renderOrder = 1
  return m
}

// --- Les sols ---

export type Sol = 'herbe' | 'bonbon' | 'sable' | 'neige' | 'bitume' | 'champ' | 'lave' | 'lune'
const sols = new Map<Sol, CanvasTexture>()

function peindreHerbe(ctx: CanvasRenderingContext2D, brins: number) {
  const c = 1024
  ctx.fillStyle = '#d2d6ca'
  ctx.fillRect(0, 0, c, c)
  for (let i = 0; i < brins; i++) {
    const [x, y] = [Math.random() * c, Math.random() * c]
    const l = 8 + Math.random() * 18
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3
    const clair = Math.random()
    ctx.strokeStyle = clair < 0.45 ? '#8d9a7f' : clair < 0.8 ? '#f4f7ea' : '#ffffff'
    ctx.globalAlpha = 0.25 + Math.random() * 0.4
    ctx.lineWidth = 1.5 + Math.random() * 2
    for (const [dx, dy] of [[0, 0], [x < 40 ? c : x > c - 40 ? -c : 0, 0], [0, y < 40 ? c : y > c - 40 ? -c : 0]]) {
      ctx.beginPath()
      ctx.moveTo(x + dx, y + dy)
      ctx.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + 2, y + dy + Math.sin(a) * l * 0.5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
}

type Point = (u: number, v: number) => [number, number, number, number]
/** Les sols qui se calculent point par point (les autres sont peints). */
function pointDuSol(nom: Sol): Point {
  const gris = (g: number): [number, number, number, number] => [g, g, g, 255]
  if (nom === 'sable') return (u, v) => gris(214 + Math.sin((v * 9 + nuances(u, v, 3, 3, 2, 3) * 2.4) * 6.283) * 14 + (nuances(u, v, 90, 90, 4, 2) - 0.5) * 62)
  if (nom === 'neige') return (u, v) => {
    const g = 224 + (nuances(u, v, 5, 5, 3, 4) - 0.5) * 56
    return [g - 7, g, Math.min(255, g + 12), 255]
  }
  // Un champ labouré : des sillons bien droits.
  if (nom === 'champ') return (u, v) => gris(206 + Math.sin((v * 10 + (nuances(u, v, 6, 6, 51, 3) - 0.5) * 0.35) * 6.283) * 26 + (nuances(u, v, 80, 60, 52, 2) - 0.5) * 80)
  // De la roche noire, avec des fentes de lave qui rougeoient.
  if (nom === 'lave') return (u, v) => {
    const fente = Math.max(0, 1 - Math.abs(nuances(u, v, 5, 5, 53, 3) - 0.5) * 26) * Math.max(0, Math.min(1, (nuances(u, v, 3, 3, 54, 2) - 0.42) * 6))
    const g = 74 + (nuances(u, v, 24, 24, 55, 4) - 0.5) * 80
    return [g + fente * 190, g * 0.86 + fente * fente * 110, g * 0.86 - fente * 30, 255]
  }
  // La poussière de la lune et ses petits cratères.
  if (nom === 'lune') {
    const trous = Array.from({ length: 46 }, (_, i) => [Math.random(), Math.random(), i < 7 ? 0.07 : 0.014 + Math.random() * 0.026])
    return (u, v) => {
      let g = 212 + (nuances(u, v, 6, 6, 56, 4) - 0.5) * 60 + (nuances(u, v, 100, 100, 57, 1) - 0.5) * 24
      for (const [x, y, r] of trous) {
        const [dx, dy] = [Math.abs(u - x), Math.abs(v - y)]
        const d = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy)) / r
        if (d < 1) g -= 52 * (1 - d ** 5)
        else if (d < 1.3) g += (1.3 - d) * 110
      }
      return gris(g)
    }
  }
  return (u, v) => gris(196 + (nuances(u, v, 100, 100, 5, 2) - 0.5) * 110 + (nuances(u, v, 4, 4, 5, 3) - 0.5) * 40)
}

const TAILLE_SOL = 512
const enPreparation = new Map<Sol, { point: Point; image: ImageData; y: number }>()
const estPeint = (nom: Sol) => nom === 'herbe' || nom === 'bonbon'

/** Prépare un sol petit à petit (`ms` par image) : sans cela, le jeu se fige un instant quand on change de paysage. */
export function preparerSol(nom: Sol, ms = 2) {
  if (estPeint(nom) || sols.has(nom)) return
  let e = enPreparation.get(nom)
  if (!e) enPreparation.set(nom, (e = { point: pointDuSol(nom), image: new ImageData(TAILLE_SOL, TAILLE_SOL), y: 0 }))
  const c = TAILLE_SOL
  for (const debut = performance.now(); e.y < c && performance.now() - debut < ms; e.y++) {
    for (let x = 0; x < c; x++) e.image.data.set(e.point(x / c, e.y / c), (e.y * c + x) * 4)
  }
}

/** La texture d'un sol, en gris clair : la couleur du paysage est ajoutée par-dessus. */
export function imageSol(nom: Sol): CanvasTexture {
  let t = sols.get(nom)
  if (!t) {
    if (nom === 'herbe') t = imagePeinte(1024, 1024, (ctx) => peindreHerbe(ctx, 9000))
    else if (nom === 'bonbon') {
      // Du sucre glace et des vermicelles.
      t = imagePeinte(1024, 1024, (ctx) => {
        peindreHerbe(ctx, 1500)
        for (let i = 0; i < 260; i++) {
          ctx.save()
          ctx.translate(20 + Math.random() * 984, 20 + Math.random() * 984)
          ctx.rotate(Math.random() * 6.283)
          ctx.fillStyle = '#5a6a7866'
          ctx.beginPath()
          ctx.roundRect(-9, -1, 20, 8, 4)
          ctx.fill()
          ctx.fillStyle = ['#ff8fc0', '#ffe67a', '#ffffff', '#b79aff', '#7fcfff'][i % 5]
          ctx.beginPath()
          ctx.roundRect(-10, -4, 20, 8, 4)
          ctx.fill()
          ctx.restore()
        }
      })
    } else {
      preparerSol(nom, Infinity) // finit ce qui n'est pas encore prêt
      const { image } = enPreparation.get(nom)!
      t = imagePeinte(TAILLE_SOL, TAILLE_SOL, (ctx) => ctx.putImageData(image, 0, 0))
      enPreparation.delete(nom)
    }
    t.colorSpace = SRGBColorSpace
    t.wrapS = t.wrapT = RepeatWrapping
    sols.set(nom, t)
  }
  return t
}

/** Le chemin de terre : ornières, cailloux ombrés, et des bords irréguliers qui se mélangent à l'herbe. */
export function imageChemin(): CanvasTexture {
  const [l, h] = [1024, 512]
  const t = imageCalculee(l, h, (u, v) => {
    const bord = Math.min(v, 1 - v) - 0.02 - nuances(u, v, 9, 3, 21, 4) * 0.12
    const orniere = Math.exp(-(((v - 0.34) / 0.05) ** 2)) + Math.exp(-(((v - 0.68) / 0.05) ** 2))
    const g = 214 + (nuances(u, v, 8, 4, 22, 5) - 0.5) * 84 + (nuances(u, v, 120, 60, 23, 1) - 0.5) * 34 - orniere * 17 - Math.max(0, 1 - bord / 0.05) * 26
    return [g, g, g, Math.max(0, Math.min(1, bord / 0.045)) * 255]
  })
  const ctx = (t.image as HTMLCanvasElement).getContext('2d')!
  for (let i = 0; i < 150; i++) {
    const [x, y, r] = [16 + Math.random() * (l - 32), h * 0.15 + Math.random() * h * 0.7, 2 + Math.random() ** 3 * 13]
    const rond = (dx: number, dy: number, k: number, c: string) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.ellipse(x + dx, y + dy, r * 1.25 * k, r * 0.85 * k, i, 0, 7)
      ctx.fill()
    }
    rond(r * 0.35, r * 0.45, 1.05, '#00000050')
    rond(0, 0, 1, ['#b9b2ab', '#d9d3cc', '#a09a96'][i % 3])
    rond(-r * 0.25, -r * 0.25, 0.5, '#ffffff66')
  }
  t.needsUpdate = true
  return t
}
