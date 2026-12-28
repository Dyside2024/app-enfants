import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DynamicDrawUsage, Matrix4, Mesh, SphereGeometry, Vector3, type Material } from 'three'
import { piece } from '../modules/jeux/course3d/outils'
import { fonce } from '../personnage/dessin'
import { anneau, boule, serie, type Pieces } from '../appartement/personnages/formes'
import { fuseau } from '../appartement/personnages/fuseau'
import { en } from '../appartement/personnages/soin'
import { codePage, MATIERES } from '../rendu/matieres'

/*
 * De vrais bras et de vraies jambes : on donne l'épaule et l'endroit à tenir, le coude ou le genou se place tout seul,
 * à chaque image. Les mains se ferment autour des barres. Rien ne traverse le vélo.
 */
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** L'articulation (coude, genou) entre deux points, pliée du côté `vers`. */
export function plier(a: Vector3, b: Vector3, l: number, vers: Vector3, sortie: Vector3): Vector3 {
  const d = sortie.subVectors(b, a).length(), u = U.subVectors(b, a).divideScalar(d || 1), h = Math.sqrt(Math.max(0.0004, (l / 2) ** 2 - (d / 2) ** 2))
  W.copy(vers).addScaledVector(u, -vers.dot(u)).normalize()
  return sortie.copy(a).addScaledVector(u, d / 2).addScaledVector(W, h)
}
const [U, W, X, Y, T, P, Q] = serie(7, () => new Vector3())

/** Un anneau du membre : sa place (0 = attache, 1 = bout), son rayon, sa couleur. */
export interface Anneau { k: number; r: number; c: string; matiere: 'habit' | 'peau' }
/** Une manche longue, ou courte avec le bras nu. */
export function anneauxBras(c: string, peau: string, r: number, courte: boolean): Anneau[] {
  const rayon = (k: number) => r * (1.08 - 0.42 * k), habit = (k: number, plus = 0, f = c): Anneau => ({ k, r: rayon(k) + plus, c: f, matiere: 'habit' })
  const bord = fonce(c, 0.14)
  if (courte) return [...serie(7, (i) => habit(i * 0.06, r * 0.12)), habit(0.4, r * 0.16, bord), habit(0.44, r * 0.16, bord), ...serie(12, (i): Anneau => ({ k: 0.44 + i * 0.0509, r: rayon(0.44 + i * 0.0509) * 0.86, c: peau, matiere: 'peau' }))]
  return [...serie(16, (i) => habit(i * 0.056)), habit(0.87, r * 0.1, bord), habit(0.96, r * 0.1, bord), habit(0.97, 0, bord)]
}
export function anneauxJambe(c: string, r: number, nue: boolean): Anneau[] {
  const rayon = (k: number) => r * (1.12 - 0.38 * k)
  return [...serie(18, (i): Anneau => ({ k: i * 0.05, r: rayon(i * 0.05), c, matiere: nue ? 'peau' : 'habit' })), ...(nue ? [] : [0.9, 0.96].map((k): Anneau => ({ k, r: rayon(k) + r * 0.05, c: fonce(c, 0.14), matiere: 'habit' }))), { k: 0.97, r: rayon(1) * 0.9, c: nue ? c : fonce(c, 0.14), matiere: nue ? 'peau' : 'habit' }]
}

const COTES = 14
const BOUTS = [0.02, 0.4, 0.72, 0.93]
/** Un bras ou une jambe souple, replié à chaque image. */
export class Membre {
  readonly mesh: Mesh
  private rangs: (Anneau & { bout: number })[]
  private pos: BufferAttribute
  private nor: BufferAttribute
  private longueur: number
  /** Le coude ou le genou, après `placer`. */
  readonly pli = new Vector3()

  constructor(anneaux: Anneau[], longueur: number, matiere: Material) {
    this.longueur = longueur
    const [d, f] = [anneaux[0], anneaux[anneaux.length - 1]]
    this.rangs = [...BOUTS.map((q) => ({ ...d, r: d.r * q, bout: -d.r * Math.sqrt(1 - q * q) })), ...anneaux.map((a) => ({ ...a, bout: 0 })), ...[...BOUTS].reverse().map((q) => ({ ...f, r: f.r * q, bout: f.r * Math.sqrt(1 - q * q) }))]
    const n = this.rangs.length * (COTES + 1), g = new BufferGeometry(), col = new Float32Array(n * 3), mat = new Uint8Array(n * 4), fil = new Float32Array(n * 2), ind: number[] = [], c = new Color()
    this.pos = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage)
    this.nor = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage)
    this.rangs.forEach((a, i) => {
      c.set(a.c)
      const m = MATIERES[a.matiere]
      const [force, echelle] = 'force' in m ? [m.force, m.echelle] : [0, 1]
      for (let j = 0; j <= COTES; j++) {
        const q = i * (COTES + 1) + j
        c.toArray(col, q * 3)
        mat.set([m.mat * 255, 0, codePage(m), force * 255], q * 4)
        fil.set([(j / COTES) * 6.28 * 0.08 * echelle, a.k * longueur * echelle], q * 2)
        if (i && j < COTES) { const A = q - COTES - 1; ind.push(A, A + 1, q, A + 1, q + 1, q) }
      }
    })
    g.setAttribute('position', this.pos)
    g.setAttribute('normal', this.nor)
    g.setAttribute('color', new BufferAttribute(col, 3))
    g.setAttribute('matiere', new BufferAttribute(mat, 4, true))
    g.setAttribute('fil', new BufferAttribute(fil, 2))
    g.setIndex(ind)
    this.mesh = new Mesh(g, matiere)
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
  }

  /** De l'attache `a` au bout `b`, plié du côté `vers`. Un bras trop court s'allonge un tout petit peu. */
  placer(a: Vector3, b: Vector3, vers: Vector3) {
    const e = plier(a, b, Math.max(this.longueur, a.distanceTo(b) * 1.03), vers, this.pli)
    const [pos, nor] = [this.pos.array as Float32Array, this.nor.array as Float32Array]
    X.copy(vers)
    this.rangs.forEach((r, i) => {
      // Deux segments droits, reliés par un coude bien rond.
      const k = r.k
      if (k < 0.3) { P.lerpVectors(a, e, k * 2); T.subVectors(e, a) }
      else if (k > 0.7) { P.lerpVectors(e, b, k * 2 - 1); T.subVectors(b, e) }
      else {
        const t = (k - 0.3) / 0.4
        P.lerpVectors(a, e, 0.6).multiplyScalar((1 - t) ** 2).addScaledVector(e, 2 * t * (1 - t)).addScaledVector(Q.lerpVectors(e, b, 0.4), t * t)
        T.subVectors(e, a).multiplyScalar(1 - t).addScaledVector(Q.subVectors(b, e), t)
      }
      T.normalize()
      X.addScaledVector(T, -X.dot(T)).normalize()
      Y.crossVectors(T, X)
      if (r.bout) P.addScaledVector(T, r.bout)
      const penche = r.bout ? r.bout / Math.hypot(r.r, r.bout) : 0, droit = Math.sqrt(1 - penche * penche)
      for (let j = 0; j <= COTES; j++) {
        const w = (j / COTES) * Math.PI * 2, [u, v] = [Math.cos(w), Math.sin(w)], q = (i * (COTES + 1) + j) * 3
        const [nx, ny, nz] = [X.x * u + Y.x * v, X.y * u + Y.y * v, X.z * u + Y.z * v]
        pos[q] = P.x + nx * r.r; pos[q + 1] = P.y + ny * r.r; pos[q + 2] = P.z + nz * r.r
        nor[q] = nx * droit + T.x * penche; nor[q + 1] = ny * droit + T.y * penche; nor[q + 2] = nz * droit + T.z * penche
      }
    })
    this.pos.needsUpdate = this.nor.needsUpdate = true
  }
}

/** Une main fermée autour d'une barre : `o` le milieu de la prise, `axe` le sens de la barre, `dos` le côté de la paume. */
export function mainFermee(peau: string, o: Vector3, axe: Vector3, dos: Vector3, barre: number, k: number, pouce: number): { pieces: Pieces; poignet: Vector3 } {
  const X = axe.clone().normalize(), Y = dos.clone().addScaledVector(X, -dos.dot(X)).normalize(), Z = X.clone().cross(Y), m = new Matrix4().makeBasis(X, Y, Z).setPosition(o), d = 0.0175 * k, R = barre + d * 0.8
  const arc = (x: number, x2: number, de: number, a: number, r: number) => new CatmullRomCurve3(serie(7, (i) => { const t = de + ((a - de) * i) / 6; return V(x + ((x2 - x) * i) / 6, Math.cos(t) * r, Math.sin(t) * r) }))
  const g: Pieces = [
    boule(peau, 0, barre + 0.024 * k, -0.018 * k, [0.066 * k, 0.036 * k, 0.056 * k], { rx: -0.25 }),
    ...serie(4, (i) => (i - 1.5) * 0.0315 * k).map((x, i) => fuseau(peau, arc(x, x * 0.96, 0.3, [3.6, 3.8, 3.8, 3.5][i], R + 0.002), (t) => d * (1.08 - 0.22 * t), 12, 7)),
    fuseau(peau, arc(pouce * 0.045 * k, pouce * 0.07 * k, -0.7, -2.7, R + 0.003), (t) => d * (1.25 - 0.3 * t), 10, 7),
  ]
  return { pieces: en('peau', g.map((q) => q.applyMatrix4(m))), poignet: V(0, barre + 0.062 * k, -0.08 * k).applyMatrix4(m) }
}
/** Une main ouverte : le poignet en (0, 0, 0), les doigts vers le haut, la paume vers l'avant. */
export function mainOuverte(peau: string, k: number, pouce: number, ecart = 1.2): Pieces {
  const d = 0.0185 * k
  const doigt = (x: number, y: number, a: number, l: number, e = d) => fuseau(peau, new CatmullRomCurve3([V(x, y, 0), V(x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l * 0.5, 0.002), V(x + Math.sin(a) * l, y + Math.cos(a) * l, 0.014 * k)]), (t) => e * (1.05 - 0.18 * t), 6, 7)
  return en('peau', [
    boule(peau, 0, 0.055 * k, 0, [0.06 * k, 0.066 * k, 0.03 * k]),
    ...serie(4, (i) => i - 1.5).map((u, i) => doigt(u * 0.032 * k, 0.088 * k, u * 0.17 * ecart, [0.066, 0.076, 0.073, 0.058][pouce > 0 ? 3 - i : i] * k)), doigt(pouce * 0.034 * k, 0.04 * k, pouce * 0.95, 0.07 * k, d * 1.15),
  ])
}
/** Une chaussure : la cheville en (0, 0, 0), la pointe vers l'avant. */
export function chaussure(c: string, k: number): Pieces {
  return en('cuir', [
    boule(c, 0, -0.068 * k, 0.062 * k, [0.098 * k, 0.074 * k, 0.165 * k]), boule(c, 0, -0.03 * k, -0.012 * k, [0.082 * k, 0.07 * k, 0.085 * k]), piece(new SphereGeometry(1, 30, 16), fonce(c, 0.2), { y: -0.118 * k, z: 0.06 * k, t: [0.102 * k, 0.026 * k, 0.17 * k] }),
    anneau(fonce(c, 0.1), 0.072 * k, 0.012 * k, { y: 0.012 * k, z: -0.014 * k, rx: Math.PI / 2 }), ...[0, 1, 2].map((i) => anneau(fonce(c, 0.24), 0.05 * k, 0.0065 * k, { y: (-0.044 - i * 0.014) * k, z: (0.075 + i * 0.03) * k, rx: 0.35 + i * 0.08, t: [1, 0.95, 1] }, Math.PI, 14)),
  ])
}
