import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3, type Scene } from 'three'
import { jouerBille } from '../../ui/bruitages'

import type { Rect } from '../plan'

/* Les balles qui sautent hors de la piscine : elles rebondissent sur le sol et contre les murs, puis disparaissent. */

const TEINTES = ['#fffdf8', '#e9d7bb', '#c39a6b', '#fffdf8']
const RAYON = 0.075
const NOMBRE = 80
/** Le bassin : son milieu, son rayon et la hauteur des balles. */
export const BASSIN = { x: 10.5, z: 1.1, r: 0.85, y: 0.47 }
const CHAMBRE: Rect = [9.52, 0.12, 13.88, 7.68]

interface Balle {
  p: Vector3
  v: Vector3
  /** Secondes avant de disparaître ; 0 = rangée dans le bassin. */
  reste: number
}

export class Balles {
  private corps: InstancedMesh
  private balles: Balle[] = Array.from({ length: NOMBRE }, () => ({ p: new Vector3(), v: new Vector3(), reste: 0 }))
  private actives = false
  /** Là où elles rebondissent : la chambre, ou une autre pièce quand il pleut des balles. */
  private salle: Rect = CHAMBRE

  constructor(scene: Scene) {
    this.corps = new InstancedMesh(new SphereGeometry(RAYON, 12, 9), new MeshStandardMaterial({ roughness: 0.55 }), NOMBRE)
    this.balles.forEach((_, i) => this.corps.setColorAt(i, new Color(TEINTES[i % TEINTES.length])))
    this.corps.frustumCulled = false
    this.corps.visible = false
    scene.add(this.corps)
  }

  get pleut() {
    return this.salle !== CHAMBRE
  }

  /** Un plouf : `n` balles s'envolent du bassin. */
  gicler(n: number, force = 1, d = { x: BASSIN.x, z: BASSIN.z }) {
    this.salle = CHAMBRE
    for (const b of this.balles) {
      if (b.reste > 0) continue
      if (n-- <= 0) break
      const a = Math.random() * Math.PI * 2
      const v = (0.5 + Math.random() * 1.5) * force
      b.p.set(d.x + Math.sin(a) * 0.3, BASSIN.y + 0.05, d.z + Math.cos(a) * 0.3)
      b.v.set(Math.sin(a) * v, (2 + Math.random() * 2.2) * force, Math.cos(a) * v)
      b.reste = 3 + Math.random() * 2.5
    }
  }

  /** Une pluie de balles dans toute une pièce : la surprise des quêtes. */
  pleuvoir([x0, z0, x1, z1]: Rect) {
    this.salle = [x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15]
    this.balles.forEach((b, i) => {
      b.p.set(x0 + 0.3 + Math.random() * (x1 - x0 - 0.6), 3 + (i / NOMBRE) * 9, z0 + 0.3 + Math.random() * (z1 - z0 - 0.6))
      b.v.set((Math.random() - 0.5) * 1.4, -0.5, (Math.random() - 0.5) * 1.4)
      b.reste = 6 + Math.random() * 3
    })
  }

  /** Une balle lancée dans une direction. */
  lancer(depart: Vector3, angle: number) {
    const b = this.balles.find((q) => q.reste <= 0)
    if (!b) return
    b.p.copy(depart)
    b.v.set(Math.sin(angle) * 3.4, 2.4, Math.cos(angle) * 3.4)
    b.reste = 5
  }

  image(dt: number, entendu: boolean) {
    const vivantes = this.balles.some((b) => b.reste > 0)
    if (!vivantes && !this.actives) return
    this.actives = this.corps.visible = vivantes
    const [m, q, taille] = [new Matrix4(), new Quaternion(), new Vector3()]
    this.balles.forEach((b, i) => {
      if (b.reste > 0) {
        b.reste -= dt
        b.v.y -= 8.5 * dt
        b.p.addScaledVector(b.v, dt)
        // Au-dessus du bassin, elle retombe parmi les autres.
        const dedans = !this.pleut && Math.hypot(b.p.x - BASSIN.x, b.p.z - BASSIN.z) < BASSIN.r - 0.1
        if (dedans && b.p.y < BASSIN.y && b.v.y < 0) b.reste = 0
        if (b.p.y < RAYON) {
          b.p.y = RAYON
          if (b.v.y < -1.2 && entendu) jouerBille(0.4)
          b.v.set(b.v.x * 0.78, b.v.y * -0.55, b.v.z * 0.78)
        }
        const [x0, z0, x1, z1] = this.salle
        if (b.p.x < x0 || b.p.x > x1) b.v.x *= -0.7
        if (b.p.z < z0 || b.p.z > z1) b.v.z *= -0.7
        b.p.x = Math.max(x0, Math.min(x1, b.p.x))
        b.p.z = Math.max(z0, Math.min(z1, b.p.z))
      }
      m.compose(b.p, q, taille.setScalar(Math.max(0, Math.min(1, b.reste * 2.5))))
      this.corps.setMatrixAt(i, m)
    })
    this.corps.instanceMatrix.needsUpdate = true
  }

  liberer() {
    this.corps.dispose()
  }
}
