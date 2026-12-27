import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Euler, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type Texture } from 'three'
import { hasard, imagePeinte, vent } from '../course3d/outils'

/* Les petites bêtes qui rendent un décor vivant. Un seul objet pour toutes : presque rien à calculer. */

/** L'aile d'un papillon, en blanc et gris : sa couleur vient de chacun. */
function imageAile(): Texture {
  return imagePeinte(128, 128, (ctx) => {
    const aile = (marge: number) => {
      ctx.beginPath()
      ctx.moveTo(2, 74)
      ctx.bezierCurveTo(20, 4 + marge, 108 - marge, -4 + marge, 122 - marge, 22 + marge)
      ctx.bezierCurveTo(126 - marge, 56, 84, 72, 60, 74)
      ctx.bezierCurveTo(100 - marge, 82, 98 - marge, 122 - marge, 70, 124 - marge)
      ctx.bezierCurveTo(36, 122 - marge, 14, 96, 2, 74)
      ctx.fill()
    }
    ctx.fillStyle = '#4a4058'
    aile(0)
    ctx.fillStyle = '#ffffff'
    aile(9)
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#4a405866'
    ctx.lineWidth = 2
    for (const [x, y] of [[96, 34], [70, 26], [84, 60], [78, 106], [52, 108]]) {
      ctx.beginPath()
      ctx.moveTo(4, 74)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    for (const [x, y, r] of [[113, 24, 3], [116, 40, 2.6], [88, 112, 2.6], [70, 118, 2.4]]) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 7)
      ctx.fill()
    }
  })
}

/** Deux ailes en croix sur le corps : `position.x` dit combien l'aile bat. */
function formePapillon(): BufferGeometry {
  const [p, uv]: number[][] = [[], []]
  for (const s of [-1, 1])
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      p.push(s * u, 0, v - 0.5)
      uv.push(u, v)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  return g
}

export interface Zone {
  x: [number, number]
  y: [number, number]
  z: [number, number]
}

export class Papillons {
  readonly mesh: InstancedMesh<BufferGeometry, MeshBasicMaterial>
  private zone: Zone
  private bases: { x: number; y: number; z: number; a: number; v: number; t: number }[]
  private m = new Matrix4()
  private q = new Quaternion()
  private e = new Euler()
  private p = new Vector3()
  private s = new Vector3()

  /** Ils volettent dans `zone` ; `taille` = longueur d'une aile. */
  constructor(nombre: number, zone: Zone, taille: number, couleurs: string[], lumiere = 1) {
    this.zone = zone
    const matiere = new MeshBasicMaterial({ map: imageAile(), side: DoubleSide, alphaTest: 0.5 })
    matiere.onBeforeCompile = (s) => {
      s.uniforms.uVent = vent
      s.vertexShader = 'uniform float uVent;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float bat = 0.35 + sin(uVent * 17.0 + float(gl_InstanceID) * 1.7) * 0.85;
        transformed = vec3(position.x * cos(bat), abs(position.x) * sin(bat), position.z);`)
    }
    matiere.customProgramCacheKey = () => 'papillon'
    this.mesh = new InstancedMesh(formePapillon(), matiere, nombre)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    const c = new Color()
    this.bases = Array.from({ length: nombre }, (_, i) => {
      this.mesh.setColorAt(i, c.set(couleurs[i % couleurs.length]).multiplyScalar(lumiere))
      return { x: hasard(...zone.x), y: hasard(...zone.y), z: hasard(...zone.z), a: hasard(0, 6.28), v: hasard(0.7, 1.3), t: taille * hasard(0.8, 1.2) }
    })
  }

  /** `glisse` : le décor avance de tant vers la gauche pendant cette image. */
  animer(temps: number, glisse = 0) {
    const { x } = this.zone
    this.bases.forEach((b, i) => {
      b.x -= glisse
      if (b.x < x[0]) b.x += x[1] - x[0]
      const t = temps * b.v + b.a
      const large = b.t * 7
      this.p.set(b.x + (Math.sin(t * 0.7) + 0.4 * Math.sin(t * 1.9)) * large, b.y + (Math.sin(t * 1.3) * 0.5 + Math.sin(t * 3.1) * 0.2) * large * 0.6, b.z + Math.cos(t * 0.6) * large * 0.5)
      const cap = Math.atan2(0.7 * Math.cos(t * 0.7) + 0.76 * Math.cos(t * 1.9), -0.3 * Math.sin(t * 0.6))
      this.q.setFromEuler(this.e.set(0.75, cap, Math.sin(t * 1.7) * 0.3, 'YXZ'))
      this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.s.setScalar(b.t)))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }

  liberer() {
    this.mesh.geometry.dispose()
    this.mesh.material.map?.dispose()
    this.mesh.material.dispose()
  }
}
