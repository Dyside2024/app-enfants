import {
  BufferAttribute,
  CanvasTexture,
  Color,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  SRGBColorSpace,
  Shape,
  Vector3,
  type BufferGeometry,
  type ColorRepresentation,
  type Material,
} from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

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

/** Matière de tous les objets du décor : chaque pièce garde sa propre couleur. */
export const matiereDecor = courber(new MeshLambertMaterial({ vertexColors: true }))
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
