import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, RepeatWrapping, RingGeometry, type MeshBasicMaterial, type MeshStandardMaterial } from 'three'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import type { Eclairage } from '../../rendu/eclairage'
import { jouerVague } from '../../ui/bruitages'
import { alea, serie } from '../decor/nature'
import { matiereOnde } from '../parc/decor'
import { rive } from './plan'

/*
 * La mer : une grande nappe transparente au bord, l'écume qui va et vient sur le sable, les ronds dans l'eau,
 * et la grosse vague que l'enfant appelle pour effacer son château ou son dessin.
 */

/** La hauteur de l'eau au repos. */
export const EAU = 0.05
/** Du bord vers le large : distance, couleur, transparence. */
const FONDS: [number, string, number][] = [[0, '#d6f3ea', 0], [0.35, '#bdeee4', 0.34], [1.2, '#86dcd6', 0.62], [2.6, '#4cc5cd', 0.84], [5, '#2caec6', 0.97], [9, '#1f95bd', 1], [18, '#1a7eb0', 1], [45, '#186fa6', 1], [150, '#2b86b8', 1]]

function couleurA(d: number): [Color, number] {
  const i = Math.max(1, FONDS.findIndex(([e]) => e >= d))
  const [[d0, c0, a0], [d1, c1, a1]] = [FONDS[i - 1], FONDS[i]]
  const k = (d - d0) / (d1 - d0)
  return [new Color(c0).lerp(new Color(c1), k), a0 + (a1 - a0) * k]
}
/** Une grille de `nx` sur `nz` cases, à remplir point par point. */
function grille(nx: number, nz: number): BufferGeometry {
  const g = new BufferGeometry()
  const n = (nx + 1) * (nz + 1)
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2))
  g.setAttribute('color', new BufferAttribute(new Float32Array(n * 4).fill(1), 4))
  const index: number[] = []
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      // La rangée suivante est plus loin (z plus petit) : l'endroit est au-dessus.
      index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1)
    }
  g.setIndex(index)
  return g
}

/** De la dentelle d'écume, qui se répète en largeur. Le haut de l'image est du côté du sable. */
export const imageEcume = () => {
  const t = imagePeinte(1024, 128, (ctx) => {
    for (let i = 0; i < 420; i++) {
      const y = 14 + alea(i + 40) ** 1.7 * 104
      const [x, r] = [alea(i) * 1024, (4 + alea(i + 9) * 11) * (1.15 - y / 150)]
      ctx.strokeStyle = `rgba(255,255,255,${(0.95 - y / 150).toFixed(2)})`
      ctx.lineWidth = 2 + alea(i + 3) * 3.4
      for (const d of [-1024, 0, 1024]) {
        ctx.beginPath()
        ctx.ellipse(x + d, y, r * 1.7, r * 0.8, 0, 0, 7)
        ctx.stroke()
      }
    }
    const g = ctx.createLinearGradient(0, 6, 0, 40)
    g.addColorStop(0, '#ffffff00')
    g.addColorStop(0.3, '#ffffffe8')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 40)
  })
  t.wrapS = RepeatWrapping
  return t
}

const [X0, X1] = [-24, 62]
const [NX, LARGEUR] = [170, 1.5]

interface Grosse {
  t: number
  x: number
  large: number
  jusque: number
  sommet: () => void
  dit: boolean
}

export class Mer {
  readonly groupe = new Group()
  private nappe: Mesh
  private ecumes: { o: Mesh<BufferGeometry, MeshStandardMaterial>; decale: number }[]
  private bord: Mesh<BufferGeometry, MeshStandardMaterial>
  private vague: Mesh<BufferGeometry, MeshStandardMaterial>
  private crete: Mesh<BufferGeometry, MeshStandardMaterial>
  private grosse: Grosse | null = null
  private ronds: { o: Mesh<RingGeometry, MeshBasicMaterial>; t: number; taille: number; duree: number }[]
  private temps = 0
  private bruit = 2

  constructor(e: Eclairage) {
    // La nappe suit le bord de l'eau ; ses cases grandissent vers le large.
    const [nx, nz] = [150, 26]
    const g = grille(nx, nz)
    const [p, c] = [g.attributes.position, g.attributes.color]
    for (let j = 0; j <= nz; j++) {
      const d = j < 14 ? (j / 14) ** 1.5 * 5.5 : 5.5 + ((j - 14) / 12) ** 2.6 * 144
      const [col, a] = couleurA(d)
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1
        // Serré au milieu, large sur les côtés
        const x = 19 + (u * 0.28 + u ** 3 * 0.72) * 170
        const q = j * (nx + 1) + i
        p.setXYZ(q, x, EAU, rive(x) - d)
        c.setXYZW(q, col.r, col.g, col.b, a)
      }
    }
    this.nappe = new Mesh(g, e.matiere('eau', { vertexColors: true, transparent: true, roughness: 0.16, depthWrite: false }))
    this.nappe.receiveShadow = true
    this.nappe.renderOrder = 1

    const image = imageEcume()
    const blanche = () => e.matiere('objet', { map: image, transparent: true, depthWrite: false, roughness: 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 })
    const ruban = (large: number, rangs = 1) => {
      const r = grille(NX, rangs)
      for (let j = 0; j <= rangs; j++)
        for (let i = 0; i <= NX; i++) {
          const x = X0 + ((X1 - X0) * i) / NX
          const q = j * (NX + 1) + i
          r.attributes.position.setXYZ(q, x, 0, rive(x) - (j / rangs) * large)
          r.attributes.uv.setXY(q, x / 8, 1 - j / rangs)
        }
      return r
    }
    this.bord = new Mesh(ruban(0.8), blanche())
    this.ecumes = serie(3, (i) => ({ o: new Mesh(ruban(LARGEUR), blanche()), decale: i / 3 }))

    // La grosse vague : une nappe et sa crête, refaites à chaque image quand elle passe.
    const eau = grille(40, 8)
    const teinte = new Color('#7fdcd8')
    for (let j = 0; j <= 8; j++) for (let i = 0; i <= 40; i++) eau.attributes.color.setXYZW(j * 41 + i, teinte.r, teinte.g, teinte.b, 0.35 + 0.5 * Math.min(1, j / 4))
    this.vague = new Mesh(eau, e.matiere('eau', { vertexColors: true, transparent: true, roughness: 0.14, depthWrite: false }))
    this.crete = new Mesh(grille(40, 1), blanche())
    for (const o of [this.vague, this.crete]) {
      ;(o.geometry.attributes.position as BufferAttribute).setUsage(DynamicDrawUsage)
      o.frustumCulled = false
      o.visible = false
    }
    this.vague.renderOrder = 3
    this.crete.renderOrder = 4
    this.bord.renderOrder = 2
    for (const { o } of this.ecumes) o.renderOrder = 2

    this.ronds = serie(9, () => {
      const o = new Mesh(new RingGeometry(0.88, 1, 36).rotateX(-Math.PI / 2), matiereOnde())
      o.visible = false
      o.renderOrder = 3
      return { o, t: 1, taille: 1, duree: 1 }
    })
    this.groupe.add(this.nappe, this.bord, this.vague, this.crete, ...this.ecumes.map((q) => q.o), ...this.ronds.map((q) => q.o))
  }

  /** De combien la mer monte sur le sable en ce moment. */
  private get flux() {
    return Math.sin(this.temps * 0.9) * 0.22
  }
  /** La houle : la hauteur de l'eau à cet endroit. */
  houle(x: number, z: number): number {
    return EAU + Math.sin(this.temps * 1.6 + x * 0.5 + z * 0.7) * 0.05
  }
  /** À quelle distance du bord, vers le large (négatif = au sec). */
  dedans(x: number, z: number): number {
    return rive(x) + this.flux - z
  }

  rond(x: number, z: number, taille = 0.8, duree = 1.1) {
    const r = this.ronds.find((q) => q.t >= 1) ?? this.ronds[0]
    r.t = 0
    r.taille = taille
    r.duree = duree
    r.o.position.set(x, EAU + 0.04, z)
  }

  /** La grosse vague vient couvrir le sable jusqu'à `jusque`, puis repart. `sommet` : elle est au plus haut. */
  appeler(x: number, large: number, jusque: number, sommet: () => void): boolean {
    if (this.grosse) return false
    this.grosse = { t: 0, x, large, jusque, sommet, dit: false }
    jouerVague(2.6)
    return true
  }
  get arrive() {
    return !!this.grosse
  }

  animer(dt: number) {
    this.temps += dt
    if ((this.bruit -= dt) <= 0) {
      this.bruit = 4.5 + Math.random() * 3
      jouerVague(0.7)
    }
    this.nappe.position.z = this.flux
    this.bord.position.set(0, EAU + 0.012, this.flux + 0.16)
    for (const { o, decale } of this.ecumes) {
      // Chaque ligne d'écume arrive du large, ralentit, puis s'efface sur le sable.
      const k = (this.temps / 8.5 + decale) % 1
      o.position.set(Math.sin(decale * 9) * 1.4, EAU + 0.016 + Math.sin(k * Math.PI) * 0.03, -4.6 + 4.9 * (1 - (1 - k) ** 1.7))
      o.material.opacity = Math.min(1, k * 3, (1 - k) * 3.5) * 0.85
    }
    for (const r of this.ronds) {
      r.t = Math.min(1, r.t + dt / r.duree)
      r.o.visible = r.t < 1
      r.o.scale.setScalar(0.2 + r.t * r.taille)
      r.o.material.opacity = (1 - r.t) * 0.7
    }
    const v = this.grosse
    this.vague.visible = this.crete.visible = !!v
    if (!v) return
    v.t += dt / 3.6
    const monte = Math.sin(Math.min(1, v.t) * Math.PI) ** 0.75
    if (!v.dit && v.t > 0.46) {
      v.dit = true
      v.sommet()
    }
    if (v.t >= 1) {
      this.grosse = null
      return
    }
    const [p, q, uv] = [this.vague.geometry.attributes.position, this.crete.geometry.attributes.position, this.crete.geometry.attributes.uv]
    for (let i = 0; i <= 40; i++) {
      const u = (i / 40) * 2 - 1
      const x = v.x + (u * v.large) / 2
      const base = rive(x) + this.flux
      const front = base + (v.jusque - base) * monte * Math.max(0, 1 - u ** 4) + Math.sin(x * 2.1 + this.temps * 2) * 0.1 * monte
      for (let j = 0; j <= 8; j++) {
        const k = j / 8
        // Le bord de la vague est un petit rouleau.
        p.setXYZ(j * 41 + i, x, EAU + 0.05 + Math.sin(Math.min(1, k * 2.5) * Math.PI) * 0.16 * monte * (v.t < 0.5 ? 1 : 0.3), front + (base - 0.8 - front) * k)
      }
      q.setXYZ(i, x, EAU + 0.09, front + 0.06)
      q.setXYZ(41 + i, x, EAU + 0.2, front - 1)
      uv.setXY(i, x / 7, 1)
      uv.setXY(41 + i, x / 7, 0)
    }
    p.needsUpdate = q.needsUpdate = uv.needsUpdate = true
    this.vague.material.opacity = this.crete.material.opacity = Math.min(1, (1 - v.t) * 4)
  }
}
