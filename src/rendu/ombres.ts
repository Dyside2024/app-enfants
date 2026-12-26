import {
  DepthTexture,
  DynamicDrawUsage,
  InstancedMesh,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from 'three'

/*
 * Les ombres de ce qui bouge : les gens, Alma, les poneys. L'ombre du décor, elle, est calculée une fois pour toutes.
 * Pour rester léger, chaque morceau de corps est remplacé par une boule étirée à sa taille, et toutes
 * sont dessinées d'un seul coup dans une petite image vue du soleil.
 */

const COTE = 512
const PLACES = 160

export class OmbresMobiles {
  readonly cible = new WebGLRenderTarget(COTE, COTE, { minFilter: NearestFilter, magFilter: NearestFilter })
  /** Passe d'un point du monde à sa place dans l'image d'ombre. */
  readonly matrice = new Matrix4()
  private scene = new Scene()
  private camera: OrthographicCamera
  private boules = new InstancedMesh(new SphereGeometry(1, 12, 9), new MeshBasicMaterial({ colorWrite: false }), PLACES)
  private demi: number
  private m = new Matrix4()
  private boite = new Matrix4()
  private centre = new Vector3()

  constructor(demi: number) {
    this.demi = demi
    const t = new DepthTexture(COTE, COTE)
    t.compareFunction = LessEqualCompare
    t.minFilter = t.magFilter = LinearFilter
    this.cible.depthTexture = t
    this.camera = new OrthographicCamera(-demi, demi, demi, -demi, 1, 60)
    this.boules.frustumCulled = false
    this.boules.instanceMatrix.setUsage(DynamicDrawUsage)
    this.scene.add(this.boules)
  }

  /** `soleil` : direction d'où vient la lumière ; `x`, `z` : autour de qui l'on regarde. */
  dessiner(rendu: WebGLRenderer, soleil: Vector3, x: number, z: number, qui: Object3D[]) {
    let n = 0
    const ajouter = (o: Object3D) => {
      if (!o.visible) return
      const g = (o as Mesh).geometry
      if (g && n < PLACES && !(o as Mesh).userData.sansOmbre) {
        if (!g.boundingBox) g.computeBoundingBox()
        const { min, max } = g.boundingBox!
        this.boite.makeScale(Math.max(0.03, (max.x - min.x) / 2), Math.max(0.03, (max.y - min.y) / 2), Math.max(0.03, (max.z - min.z) / 2))
        this.boite.setPosition((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2)
        this.boules.setMatrixAt(n++, this.m.multiplyMatrices(o.matrixWorld, this.boite))
      }
      for (const e of o.children) ajouter(e)
    }
    for (const q of qui) {
      const e = q.matrixWorld.elements
      if (Math.abs(e[12] - x) > this.demi * 1.6 || Math.abs(e[14] - z) > this.demi * 1.6) continue
      ajouter(q)
    }
    this.boules.count = n
    this.boules.instanceMatrix.needsUpdate = true

    const c = this.camera
    this.centre.set(x, 0.5, z)
    c.position.copy(soleil).multiplyScalar(30).add(this.centre)
    c.lookAt(this.centre)
    c.updateMatrixWorld()
    this.matrice.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)

    // L'ombre du décor attend peut-être d'être refaite : ce petit dessin ne doit pas annuler sa demande.
    const attente = rendu.shadowMap.needsUpdate
    rendu.shadowMap.needsUpdate = false
    rendu.setRenderTarget(this.cible)
    rendu.clear()
    rendu.render(this.scene, c)
    rendu.setRenderTarget(null)
    rendu.shadowMap.needsUpdate = attente
  }

  liberer() {
    this.cible.depthTexture?.dispose()
    this.cible.dispose()
    this.boules.geometry.dispose()
    ;(this.boules.material as MeshBasicMaterial).dispose()
    this.boules.dispose()
  }
}
