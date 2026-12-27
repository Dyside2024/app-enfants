import { CatmullRomCurve3, TubeGeometry, Vector3, CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { piece } from '../modules/jeux/course3d/outils'
import { bille, boite, tube } from '../appartement/decor/formes'
import { en } from '../appartement/personnages/soin'
import { serie } from '../appartement/personnages/formes'

/* Le longtail : roule vers les z positifs, x = côté, roues posées en y = 0. */
type P = [number, number, number]
type G = BufferGeometry[]
export const ligne = (c: string, r: number, pts: P[], n = 14): BufferGeometry =>
  piece(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'catmullrom', 0.2), pts.length === 2 ? 1 : n, r, r < 0.02 ? 6 : 9), c)

/** Rayon de la roue arrière, puis de la roue avant. */
export const ROUES = [0.36, 0.46]
/** Le pédalier tourne autour de ce point ; `r` est la longueur d'une manivelle. */
export const PEDALIER = { y: 0.36, z: 0.17, r: 0.165, x: 0.25 }
export const M = { selle: 0.97, pont: 0.8, arriere: -1.42, avant: 1.22, papa: -0.12, liam: -0.88, chloe: -1.72, pedale: [0.36, 0.17] }

/** Les poignées : le milieu de la prise, et le sens de la barre. */
export const PRISES = [-1, 1].map((s) => ({ o: [s * 0.392, 1.441, 0.4] as P, axe: [s * 0.02, -0.005, -0.14] as P }))

/** Une roue, son axe en (0, 0, 0). */
export function roue(r: number): G {
  const [c, z] = [0, 0]
  return [
    ...en('plastique', [piece(new TorusGeometry(r - 0.05, 0.05, 10, 36), '#25262c', { y: c, z, ry: Math.PI / 2 })]),
    ...en('metal', [piece(new TorusGeometry(r - 0.105, 0.016, 5, 36), '#3a3d45', { y: c, z, ry: Math.PI / 2 }), ...serie(14, (i) => piece(new CylinderGeometry(0.005, 0.005, (r - 0.1) * 2, 5), '#c3c8d0', { y: c, z, x: i % 2 ? 0.012 : -0.012, rx: (i * Math.PI) / 14 })),
    tube(0.15, 0.15, 0.012, '#9aa0a9', -0.07, c - 0.006, z, { rz: Math.PI / 2 })]),
  ]
}
export interface Couleurs { cadre: string; bois: string; coussin: string }
export function velo(k: Couleurs): G {
  const [B, noir] = [k.cadre, '#2b2c33']
  const [ra, rf] = ROUES
  const { arriere: za, avant: zf, pont } = M
  return [
    ...en('laque', [
      // Le gros tube du bas, qui porte la batterie, puis celui du haut, tout droit jusqu'à la roue arrière.
      ligne(B, 0.085, [[0, 1.05, 0.85], [0, 0.72, 0.56], [0, 0.4, 0.27]]), bille(B, 0, 0.37, 0.2, [0.1, 0.1, 0.15]),
      ligne(B, 0.045, [[0, 1.12, 0.82], [0, 0.79, -0.12], [0, 0.63, -0.6]]),
      ...[-1, 1].flatMap((s) => [ligne(B, 0.028, [[s * 0.02, 0.64, -0.56], [s * 0.1, 0.52, -0.95], [s * 0.13, ra, za]]), ligne(B, 0.032, [[s * 0.05, 0.37, 0.18], [s * 0.12, 0.36, -0.5], [s * 0.13, ra, za]]),
        // Le long porte-bagages, tenu par trois montants inclinés
        ligne(B, 0.028, [[s * 0.13, pont - 0.05, -0.36], [s * 0.15, pont - 0.05, -1.2], [s * 0.14, pont - 0.05, -2.1]]), ligne(B, 0.026, [[s * 0.14, pont - 0.05, -2.0], [s * 0.13, ra + 0.02, -1.62]]), ligne(B, 0.026, [[s * 0.14, pont - 0.05, -1.4], [s * 0.12, 0.44, -1.18]]), ligne(B, 0.026, [[s * 0.13, pont - 0.05, -0.85], [s * 0.08, 0.56, -0.76]]),
        // Le bord des marchepieds
        ligne(B, 0.026, [[s * 0.12, 0.37, -0.56], [s * 0.46, 0.37, -0.59], [s * 0.5, 0.37, -0.76], [s * 0.5, 0.37, -2.0], [s * 0.44, 0.37, -2.16], [s * 0.14, 0.37, -2.16], [s * 0.13, ra, za]], 36)]),
      ligne(B, 0.045, [[0, 0.36, 0.14], [0, 0.88, -0.12]]), ligne(B, 0.028, [[-0.14, pont - 0.05, -2.08], [-0.08, pont - 0.05, -2.16], [0.08, pont - 0.05, -2.16], [0.14, pont - 0.05, -2.08]]), ligne(B, 0.062, [[0, 1.22, 0.79], [0, 0.95, 0.9]]),
    ]),
    // Le carter sombre autour de la roue arrière
    ...en('plastique', [-1, 1].map((s) => piece(new CylinderGeometry(ra + 0.07, ra + 0.07, 0.012, 40, 1, false, -0.1, Math.PI + 0.2), '#26282c', { x: s * 0.088, y: ra, z: za, rz: Math.PI / 2 }))),
    ...en('metal', [ligne('#8b9099', 0.024, [[0, 0.82, -0.08], [0, 0.92, -0.14]])]),
    ...en('plastique', [
      ligne(noir, 0.04, [[0, 0.95, 0.9], [0, 0.93, 0.96]]), ...[-1, 1].map((s) => ligne(noir, 0.036, [[0, 0.95, 0.94], [s * 0.1, 0.9, 0.98], [s * 0.1, rf, zf]])),
      ligne(noir, 0.028, [[0, 1.2, 0.8], [0, 1.4, 0.68]]), ...[-1, 1].flatMap((s) => [ligne(noir, 0.022, [[0, 1.4, 0.68], [s * 0.2, 1.46, 0.66], [s * 0.36, 1.45, 0.5], [s * 0.4, 1.44, 0.36]]), ligne('#1d1e24', 0.03, [[s * 0.38, 1.4435, 0.47], [s * 0.402, 1.438, 0.31]])]),
      // La sonnette et l'écran
      bille('#c9a24a', 0.24, 1.52, 0.65, [0.055, 0.05, 0.055]), boite(0.16, 0.09, 0.03, '#1d1e24', -0.1, 1.46, 0.64, { rx: -0.6 }, 0.01),
      // La selle
      bille(noir, 0, M.selle - 0.01, -0.2, [0.17, 0.055, 0.14]), bille(noir, 0, M.selle - 0.01, -0.02, [0.07, 0.045, 0.17]),
      // La batterie, dans le gros tube
      boite(0.185, 0.56, 0.085, '#1f2126', 0, 0.42, 0.545, { rx: 0.736 }, 0.03),
      // Les garde-boue
      ...serie(26, (i) => 0.05 + i * 0.085).map((a) => boite(0.13, 0.014, 0.06, noir, 0, 0, 0, { rx: a - Math.PI / 2 }, 0.005).translate(0, rf + Math.sin(a) * (rf + 0.055), zf - Math.cos(a) * (rf + 0.055))),
      ...serie(24, (i) => 0.05 + i * 0.09).map((a) => boite(0.12, 0.014, 0.055, noir, 0, 0, 0, { rx: a - Math.PI / 2 }, 0.005).translate(0, ra + Math.sin(a) * (ra + 0.045), za - Math.cos(a) * (ra + 0.045))),
      // Le moteur, la pédale, la chaîne
      tube(0.12, 0.12, 0.15, '#33353d', 0, ra - 0.075, za, { rz: Math.PI / 2 }), ligne(noir, 0.011, [[0.1, 0.45, 0.17], [0.1, 0.42, za]]), ligne(noir, 0.011, [[0.1, 0.27, 0.17], [0.1, 0.3, za]]),
      // La rambarde : un arceau devant, un derrière, deux barres droites
      ...[-0.46, -2.3].map((z) => ligne(noir, 0.024, [[-0.16, 1.07, z + (z < -1 ? -0.07 : 0.07)], [0.16, 1.07, z + (z < -1 ? -0.07 : 0.07)], [0.34, 1.07, z + 0.02], [0.3, 1.07, z + (z < -1 ? 0.1 : -0.1)], [0, 1.07, z + (z < -1 ? 0.12 : -0.12)], [-0.3, 1.07, z + (z < -1 ? 0.1 : -0.1)], [-0.34, 1.07, z + 0.02], [-0.16, 1.07, z + (z < -1 ? -0.07 : 0.07)]], 40)),
      ...[-1, 1].flatMap((s) => [ligne(noir, 0.02, [[s * 0.3, 1.07, -0.54], [s * 0.3, 1.07, -2.22]]), ...[[-0.56, -0.5], [-0.48, -0.42], [-2.02, -2.32], [-1.94, -2.24]].map(([a, b]) => ligne(noir, 0.018, [[s * 0.13, pont - 0.03, a], [s * 0.24, 0.92, (a + b) / 2 + (a - b) * -0.2], [s * 0.3, 1.07, b]]))]),
      boite(0.1, 0.05, 0.03, '#e8483f', 0, pont - 0.09, -2.16, {}, 0.01),
    ]),
    ...en('bois', [
      boite(0.25, 0.035, 1.76, k.bois, 0, pont - 0.03, -1.24, {}, 0.012), ...[-1, 1].map((s) => boite(0.25, 0.03, 1.5, k.bois, s * 0.34, 0.385, -1.38, {}, 0.06)), boite(0.46, 0.025, 0.34, k.bois, 0, 1.08, 1.16, {}, 0.01),
    ]),
    // Le panier avant, accroché au cadre
    ...en('plastique', [...[[0, 0.23, 0.98, 1.34], [0.14, 0.27, 0.96, 1.38], [0.28, 0.3, 0.94, 1.42]].map(([h, x, a, b], q) => ligne(noir, q === 2 ? 0.02 : 0.012, [[-x, 1.07 + h, a], [-x, 1.07 + h, b], [x, 1.07 + h, b], [x, 1.07 + h, a], [-x, 1.07 + h, a]], 32)),
      ...serie(7, (i) => (i - 3) / 3).map((u) => ligne(noir, 0.011, [[u * 0.23, 1.07, 1.34], [u * 0.3, 1.35, 1.42]])), ...[-1, 1].flatMap((s) => serie(4, (i) => i / 4).map((u) => ligne(noir, 0.011, [[s * 0.23, 1.07, 0.98 + u * 0.36], [s * 0.3, 1.35, 0.94 + u * 0.48]]))), ligne(noir, 0.022, [[0, 1.02, 0.86], [0, 1.05, 1.16]]), boite(0.12, 0.08, 0.06, noir, 0, 0.96, 1.36, {}, 0.02)]),
    bille('#fff3c4', 0, 1, 1.4, [0.045, 0.032, 0.015]),
  ]
}
/** Les deux manivelles et leurs plateaux, l'axe en (0, 0, 0). */
export const pedalier = (): G => en('plastique', [-1, 1].flatMap((s) => [tube(0.14, 0.14, 0.03, '#2b2c33', s * 0.11, -0.015, 0, { rz: Math.PI / 2 }), ligne('#8b9099', 0.018, [[s * 0.12, 0, 0], [s * 0.15, -s * PEDALIER.r, 0]], 6), ligne('#8b9099', 0.012, [[s * 0.14, -s * PEDALIER.r, 0], [s * PEDALIER.x, -s * PEDALIER.r, 0]], 4)]))
export const pedale = (): G => en('plastique', [boite(0.14, 0.035, 0.11, '#2b2c33', 0, -0.0175, 0)])
