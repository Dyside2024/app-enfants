import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Shape,
  ShaderChunk,
  Vector3,
  type BufferGeometry,
  type ColorRepresentation,
  type Material,
} from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { imageRameau } from '../../../rendu/feuillage'
import { imageGrain } from '../../../rendu/grain'

/*
 * Outils communs à la course en 3D : le monde « qui tourne » et la fabrication d'objets en petites pièces.
 * Repère : la voiture est en z = 0 et roule vers les z négatifs ; y = 0 est le sol ; 1 unité = environ 1 mètre.
 */

/** Virages et relief : la route s'enroule au loin (calculé par la carte graphique, l'objet reste droit dans le code). */
export const courbure = {
  uBas: { value: 0 }, // descente au loin
  uCote: { value: 0 }, // virage à gauche (-) ou à droite (+)
  uDebut: { value: 12 }, // distance de la caméra où la courbe commence
}

export function courber<M extends Material>(materiau: M): M {
  materiau.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, courbure)
    s.vertexShader =
      'uniform float uBas;\nuniform float uCote;\nuniform float uDebut;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        float loinV = max(0.0, -mvPosition.z - uDebut);
        mvPosition.y -= uBas * loinV * loinV;
        mvPosition.x += uCote * loinV * loinV;
        gl_Position = projectionMatrix * mvPosition;`,
      )
  }
  return materiau
}

/** Le même calcul, côté code : sert à savoir quelle file a été touchée. `v` est un point vu de la caméra. */
export function courberPoint(v: Vector3): Vector3 {
  const loin = Math.max(0, -v.z - courbure.uDebut.value)
  v.y -= courbure.uBas.value * loin * loin
  v.x += courbure.uCote.value * loin * loin
  return v
}

/** Le temps qui passe, pour le vent : le même dans tous les jeux, sans rien à mettre à jour. */
export const vent = {
  get value() {
    return (performance.now() / 1000) % 3600
  },
}

/**
 * De la matière et du volume pour une couleur unie : veines du bois, feuillage et grain de pierre (reconnus à la couleur),
 * vrai relief, usure qui accroche la lumière, pied assombri, et un bord de lumière qui détache l'objet du fond.
 * `souple` : l'objet se balance au vent, de plus en plus en montant.
 */
export function nourrir(m: MeshStandardMaterial, souple = false): MeshStandardMaterial {
  const avant = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r)
    s.uniforms.uGrain = { value: imageGrain() }
    s.uniforms.uVent = vent
    s.vertexShader =
      'varying vec3 vObjet;\nvarying vec3 vObjetN;\nuniform float uVent;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vObjet = position;
        vObjetN = normal;
        ${souple ? `float leve = min(transformed.y, 6.0);
        leve = leve * leve * 0.011;
        vec2 ici = modelMatrix[3].xz;
        // Le décor défile : le vent ne dépend que de l'objet, pas de sa place, sinon il trépignerait.
        float graine = fract(length(modelMatrix[0].xyz) * 37.0 + modelMatrix[0].x * 5.0) * 6.28;
        transformed.x += (sin(uVent * 1.5 + graine) + 0.35 * sin(uVent * 3.7 + graine * 2.0 + position.y)) * leve;
        transformed.z += sin(uVent * 1.2 + graine * 1.7) * 0.6 * leve;` : ''}`)
    s.fragmentShader =
      'varying vec3 vObjet;\nvarying vec3 vObjetN;\nuniform mediump sampler2DArray uGrain;\nvec3 penteObjet;\nvec3 surface;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 cn = abs(vObjetN);
          vec2 q = cn.y > cn.x && cn.y > cn.z ? vObjet.xz : cn.x > cn.z ? vObjet.zy : vObjet.xy;
          vec3 c = diffuseColor.rgb;
          float feuille = smoothstep(0.02, 0.1, c.g - max(c.r, c.b));
          float bois = (1.0 - feuille) * smoothstep(0.03, 0.12, c.r - c.b) * smoothstep(0.62, 0.35, c.r) * step(c.b * 1.5, c.g);
          float page = feuille > 0.5 ? 3.0 : bois > 0.5 ? 0.0 : 4.0;
          float pas = page < 0.5 ? 0.31 : 0.23;
          vec4 t = texture(uGrain, vec3((page < 0.5 ? q.yx : q) * pas, page));
          // La pente du relief, remise dans le repère de l'objet.
          vec2 p = (page < 0.5 ? t.bg : t.gb) * 2.0 - 1.0;
          penteObjet = (cn.y > cn.x && cn.y > cn.z ? vec3(p.x, 0.0, p.y) : cn.x > cn.z ? vec3(0.0, p.y, p.x) : vec3(p, 0.0)) * (0.1 + 0.32 * feuille + 0.2 * bois);
          surface = vec3(mix(mix(0.5, 0.8, feuille), 0.72, bois), t.a - 0.5, max(0.0, max(c.r, max(c.g, c.b)) - 1.0));
          float g = t.r - 0.5;
          diffuseColor.rgb *= 1.0 + g * (0.16 + 0.55 * feuille + 0.5 * bois);
          // Posé au sol : le pied est dans l'ombre de l'objet.
          diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(-0.05, 1.1, vObjet.y));
        }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(surface.x + surface.y * 0.55, 0.16, 1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition);
          vec3 r1 = cross(by, normal), r2 = cross(normal, bx);
          float aire = dot(bx, r1) * faceDirection;
          // De loin, le relief s'efface au lieu de scintiller.
          float net = 1.0 / (1.0 + dot(vViewPosition, vViewPosition) * 0.0012);
          float gx = clamp(dot(penteObjet, dFdx(vObjet)), -0.35, 0.35) * net, gy = clamp(dot(penteObjet, dFdy(vObjet)), -0.35, 0.35) * net;
          if (abs(aire) > 0.0) normal = normalize(abs(aire) * normal - sign(aire) * (gx * r1 + gy * r2));
        }`)
        .replace('#include <opaque_fragment>', `{
          // Une fenêtre, une ampoule : elles éclairent vraiment, même la nuit.
          outgoingLight = max(outgoingLight, diffuseColor.rgb / max(1.0, surface.z + 1.0) * 0.98 * step(0.001, surface.z));
          #if NUM_DIR_LIGHTS > 0
            // Le soleil passe un peu au travers des feuilles.
            outgoingLight += diffuseColor.rgb * directionalLights[0].color * vec3(0.1, 0.1, 0.03) * step(0.6, surface.x) * smoothstep(0.02, 0.1, diffuseColor.g - diffuseColor.b);
          #endif
          float bord = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
          outgoingLight += (diffuseColor.rgb * 0.5 + 0.08) * bord * (0.45 + 0.55 * saturate(vObjetN.y + 0.4));
        }
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'nourri' + souple
  return m
}

/** Ce qui défile et se reflète sur une carrosserie : la distance parcourue, et les couleurs du paysage. */
export const defile = {
  uDefile: { value: 0 },
  uHaut: { value: new Color('#8fc6f5') },
  uBasCiel: { value: new Color('#eaf6ff') },
  uHaies: { value: new Color('#6fae7c') },
}

/**
 * Une peinture de carrosserie : sous le vernis, on voit passer le ciel et la file des arbres ou des immeubles du bord
 * de la route. Rien n'est dessiné en plus : on calcule où le regard, renvoyé par la tôle, toucherait le décor.
 */
export function vernir<M extends Material>(m: M, force = 1): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, defile, { uGrain: { value: imageGrain() } })
    s.fragmentShader = 'uniform float uDefile;\nuniform vec3 uHaut;\nuniform vec3 uBasCiel;\nuniform vec3 uHaies;\nuniform mediump sampler2DArray uGrain;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{
      vec3 vers = normalize(vViewPosition);
      vec3 r = (vec4(reflect(-vers, normal), 0.0) * viewMatrix).xyz;
      float cote = max(abs(r.x), 0.12);
      float loin = r.z / cote * 9.0; // où le regard touche le bord de la route
      float haut = r.y / cote * 9.0;
      float cime = 0.4 + 8.0 * textureLod(uGrain, vec3((loin - uDefile) * 0.008, 0.37 + step(0.0, r.x) * 0.3, 2.0), 3.5).r;
      vec3 ciel = mix(uBasCiel, uHaut, smoothstep(0.0, 0.8, r.y));
      vec3 vu = mix(uHaies * 0.55, ciel, smoothstep(-0.9, 0.9, haut - cime));
      vu = mix(vec3(0.16, 0.165, 0.2), vu, smoothstep(-0.25, 0.05, r.y)); // plus bas : le goudron
      float rase = 0.07 + 0.93 * pow(1.0 - saturate(dot(normal, vers)), 4.0);
      float part = min(0.85, rase * ${force.toFixed(2)});
      outgoingLight = outgoingLight * (1.0 - 0.7 * part) + vu * vu * part; // un vernis garde le contraste de ce qu'il reflète
    }
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'verni' + force
  return m
}

/** Matière de tous les objets du décor : chaque pièce garde sa propre couleur. */
export const matiereDecor = nourrir(courber(new MeshStandardMaterial({ vertexColors: true })))
/** La même, pour ce qui pousse ou qui flotte : le vent la fait bouger. */
export const matiereSouple = nourrir(courber(new MeshStandardMaterial({ vertexColors: true })), true)

/** De vraies petites feuilles découpées, à poser autour des boules d'un arbre (voir rendu/feuillage.ts). */
let feuilles: MeshStandardMaterial | null = null
export function matiereRameaux(): MeshStandardMaterial {
  if (feuilles) return feuilles
  const m = (feuilles = nourrir(courber(new MeshStandardMaterial({ map: imageRameau(), vertexColors: true, side: DoubleSide, alphaTest: 0.4, alphaToCoverage: true })), true))
  const avant = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r)
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <alphatest_fragment>', 'if (diffuseColor.a < 0.32) discard;\ndiffuseColor.a = 1.0;')
  }
  m.customProgramCacheKey = () => 'rameaux'
  return m
}
/** Matière lumineuse (éclairs, étoiles) : ne dépend pas de la lumière du décor. */
export const matiereLumineuse = courber(new MeshBasicMaterial({ vertexColors: true }))

export interface Place {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  /** Taille : un nombre, ou [x, y, z]. */
  t?: number | [number, number, number]
}

/** Déplace, tourne et agrandit une pièce, prête à être soudée aux autres. */
export function placer(geo: BufferGeometry, p: Place = {}): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  g.deleteAttribute('uv')
  const t = p.t ?? 1
  const taille = typeof t === 'number' ? new Vector3(t, t, t) : new Vector3(...t)
  const rotation = new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0))
  g.applyMatrix4(new Matrix4().compose(new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0), rotation, taille))
  return g
}

/** Deux boîtes de couleurs différentes ne partagent jamais la même face (sinon elles clignotent quand la vue bouge) :
    chaque couleur gonfle ses boîtes d'un petit rien, entre 0,3 et 3 mm. */
const CRANS = new Map<string, number>()
export function gonfler(cle: string, ...cotes: [number, number, number]): [number, number, number] {
  let e = CRANS.get(cle)
  if (e === undefined) {
    let n = 7
    for (let i = 0; i < cle.length; i++) n = (n * 541 + cle.charCodeAt(i)) % 1000003
    CRANS.set(cle, (e = 0.0003 + ((n % 97) / 96) * 0.0027))
  }
  return cotes.map((c) => c + Math.min(e * 2, c * 0.12)) as [number, number, number]
}

/** Une pièce peinte. `eclat` > 1 = elle semble allumée (fenêtre, ampoule). `rayures` = [autre couleur, nombre de tranches]. */
export function piece(
  geo: BufferGeometry,
  couleur: ColorRepresentation,
  p: Place = {},
  eclat = 1,
  rayures?: [ColorRepresentation, number],
): BufferGeometry {
  // Les rayures se calculent sur la forme d'origine, comme des parts de tarte autour de l'axe vertical.
  const brut = geo.index ? geo.toNonIndexed() : geo
  const pos = brut.getAttribute('position')
  const c1 = new Color(couleur).multiplyScalar(eclat)
  const c2 = rayures ? new Color(rayures[0]).multiplyScalar(eclat) : c1
  const couleurs = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i += 3) {
    let c = c1
    if (rayures) {
      const x = pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)
      const z = pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)
      const part = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * rayures[1])
      if (part % 2) c = c2
    }
    for (let k = 0; k < 3; k++) c.toArray(couleurs, (i + k) * 3)
  }
  const g = placer(brut, p)
  g.setAttribute('color', new BufferAttribute(couleurs, 3))
  return g
}

/** Soude plusieurs pièces en un seul objet (beaucoup plus rapide à afficher). */
export function souder(pieces: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(pieces)
}

/**
 * Un objet découpé dans une silhouette vue de côté (x = vers l'avant, y = vers le haut),
 * épais de `largeur`, aux bords arrondis, et tourné vers l'avant de la route.
 */
export function silhouette(tracer: (s: Shape) => void, largeur: number, bord = 0.1): BufferGeometry {
  const s = new Shape()
  tracer(s)
  const depth = Math.max(0.01, largeur - bord * 2)
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: bord > 0, bevelSize: bord, bevelThickness: bord, bevelOffset: -bord, bevelSegments: 4, curveSegments: 10 })
  g.translate(0, 0, -depth / 2)
  g.rotateY(Math.PI / 2)
  return toCreasedNormals(g, 0.7)
}

/** Une image dessinée au canvas, utilisable en 3D. */
export function imagePeinte(largeur: number, hauteur: number, peindre: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = largeur
  c.height = hauteur
  peindre(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** La tête du pilote (une adresse d'image). Elle se dessine dès que l'image est prête. */
export function imageVisage(adresse: string): CanvasTexture {
  const image = new Image()
  image.src = adresse
  const t = imagePeinte(256, 256, () => {})
  const poser = () => {
    ;(t.image as HTMLCanvasElement).getContext('2d')!.drawImage(image, 0, 0, 256, 256)
    t.needsUpdate = true
  }
  if (image.complete && image.naturalWidth > 0) poser()
  else image.onload = poser
  return t
}

export function hasard(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

export function auHasard<T>(liste: readonly T[]): T {
  return liste[Math.floor(Math.random() * liste.length)]
}
