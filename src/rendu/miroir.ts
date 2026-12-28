import { LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, SRGBColorSpace, Vector3, WebGLRenderTarget, type Material, type Scene, type Texture, type WebGLRenderer } from 'three'
import { toutMontrer } from './preparation'

/*
 * Le vrai reflet d'un sol ciré ou de l'eau : la scène est dessinée une seconde fois, en petit, vue de sous le sol.
 * Tout ce qui est sur la couche SANS_REFLET (le sol lui-même, l'herbe, les bulles) n'y est pas.
 */
export const SANS_REFLET = 1
const LARGE = 448

/** Rend à une couleur d'écran lue dans le reflet sa lumière d'origine. */
export const DECODER = 'vec3 decoder(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }\n'

export class Miroir {
  readonly cible = new WebGLRenderTarget(LARGE, LARGE, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true })
  /** Passe d'un point du monde à sa place dans le reflet. */
  readonly matrice = new Matrix4()
  private camera = new PerspectiveCamera()
  private v = new Vector3()

  constructor() {
    // Les mêmes couleurs finales que sur l'écran : les matières gardent un seul programme au lieu de deux (voir DECODER).
    const { texture } = this.cible
    texture.colorSpace = SRGBColorSpace
    texture.internalFormat = 'RGBA8'
    ;(this.cible as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
  }

  /** Le sol est à la hauteur `y`. */
  dessiner(rendu: WebGLRenderer, scene: Scene, de: PerspectiveCamera, y: number) {
    const c = this.camera
    const h = Math.max(128, Math.min(768, Math.round(LARGE / de.aspect)))
    if (this.cible.height !== h) this.cible.setSize(LARGE, h)
    // La caméra passe de l'autre côté du sol, et regarde vers le haut.
    c.position.setFromMatrixPosition(de.matrixWorld)
    c.position.y = 2 * y - c.position.y
    this.v.set(0, 0, -1).transformDirection(de.matrixWorld)
    this.v.y *= -1
    this.v.add(c.position)
    c.up.set(0, 1, 0).transformDirection(de.matrixWorld)
    c.up.y *= -1
    c.lookAt(this.v)
    c.near = de.near
    c.far = de.far
    c.updateMatrixWorld()
    c.projectionMatrix.copy(de.projectionMatrix)
    this.matrice.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
    c.projectionMatrixInverse.copy(de.projectionMatrixInverse)

    const { shadowMap } = rendu
    const [auto, attente, fond, vide] = [shadowMap.autoUpdate, shadowMap.needsUpdate, scene.background, rendu.getClearAlpha()]
    shadowMap.autoUpdate = shadowMap.needsUpdate = false
    scene.background = null
    rendu.setClearAlpha(0)
    rendu.setRenderTarget(this.cible)
    rendu.render(scene, c)
    rendu.setRenderTarget(null)
    rendu.setClearAlpha(vide)
    scene.background = fond
    shadowMap.autoUpdate = auto
    shadowMap.needsUpdate = attente
  }

  liberer() {
    this.cible.dispose()
  }
}

/** Le reflet partagé par les étendues d'eau d'un jeu : la scène vue à l'envers, posée sur leurs matières par `miroiter`. */
export class Reflet {
  readonly uniformes = { uReflet: { value: null as Texture | null }, uRefletMatrice: { value: new Matrix4() }, uRefletForce: { value: 0 } }
  private miroir: Miroir | null = null
  private tour = false
  private eteint = false

  /** `visible` : y a-t-il de l'eau à l'écran ? Sinon, rien n'est dessiné. À appeler juste avant d'afficher. */
  dessiner(rendu: WebGLRenderer, scene: Scene, cam: PerspectiveCamera, y: number, visible: boolean) {
    const u = this.uniformes
    if (this.eteint || !visible) return void (u.uRefletForce.value = 0)
    this.tour = !this.tour // une image sur deux : l'eau bouge, cela ne se voit pas
    if (this.tour && u.uRefletForce.value) return
    this.miroir ??= new Miroir()
    u.uReflet.value = null // une image ne peut pas se refléter dans elle-même
    u.uRefletForce.value = 0
    cam.updateMatrixWorld()
    this.miroir.dessiner(rendu, scene, cam, y)
    u.uReflet.value = this.miroir.cible.texture
    u.uRefletMatrice.value.copy(this.miroir.matrice)
    u.uRefletForce.value = 1
  }

  /** L'eau de cette matière reflète le décor : un peu vue de dessus, beaucoup vue de loin. */
  miroiter<M extends Material>(m: M, force: number, temps: { value: number }): M {
    const [avant, cle] = [m.onBeforeCompile, m.customProgramCacheKey]
    m.onBeforeCompile = (s, r) => {
      Object.assign(s.uniforms, this.uniformes, { uRefletTemps: temps })
      s.vertexShader = 'uniform mat4 uRefletMatrice;\nvarying vec4 vReflet;\nvarying vec2 vRefletSol;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 refletMonde = modelMatrix * vec4(transformed, 1.0);
        vRefletSol = refletMonde.xz;
        vReflet = uRefletMatrice * refletMonde;`)
      s.fragmentShader = DECODER + 'uniform sampler2D uReflet;\nuniform float uRefletForce;\nuniform float uRefletTemps;\nvarying vec4 vReflet;\nvarying vec2 vRefletSol;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        if (uRefletForce > 0.0) {
          vec2 ride = vec2(sin(vRefletSol.x * 2.1 + vRefletSol.y * 4.3 + uRefletTemps * 1.7) + 0.6 * sin(vRefletSol.x * 5.2 - vRefletSol.y * 7.1 - uRefletTemps * 2.3), sin(vRefletSol.y * 5.7 + uRefletTemps * 2.1) + 0.6 * sin(vRefletSol.x * 3.7 + vRefletSol.y * 9.1));
          vec2 uvR = vReflet.xy / vReflet.w + ride * vec2(0.0035, 0.007);
          vec4 r = textureLod(uReflet, uvR, 0.6);
          vec2 b = abs(uvR - 0.5);
          float rase = pow(1.0 - saturate(normalize(vViewPosition).y), 2.0);
          outgoingLight = mix(outgoingLight, decoder(r.rgb / max(r.a, 0.01)), r.a * (0.35 + 0.65 * rase) * ${force.toFixed(2)} * (1.0 - smoothstep(0.45, 0.5, max(b.x, b.y))));
        }
        #include <opaque_fragment>`)
      avant.call(m, s, r)
    }
    m.customProgramCacheKey = () => 'reflet' + force + cle.call(m)
    return m
  }

  /** Dessiné une fois à l'ouverture : la première eau ne fige plus l'image. */
  preparer(rendu: WebGLRenderer, scene: Scene, cam: PerspectiveCamera) {
    if (this.eteint) return
    this.miroir ??= new Miroir()
    this.uniformes.uReflet.value = null
    toutMontrer(scene, () => this.miroir!.dessiner(rendu, scene, cam, 0.03))
  }

  eteindre(oui = true) {
    this.eteint = oui
  }

  liberer() {
    this.miroir?.liberer()
  }
}
