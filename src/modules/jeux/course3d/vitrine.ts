import {
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
} from 'three'
import { imageReflets } from '../../../rendu/ambiance'
import '../../../rendu/douceur'
import type { TypeVoiture } from '../voitures'
import { demanderProgrammes } from '../../../rendu/preparation'
import { fabriquerVoiture, type Voiture3D } from './voitures3d'

/**
 * Le garage en 3D. Une seule surface 3D cachée dessine toutes les voitures, qui sont ensuite
 * recopiées dans les images de l'écran (la grande qui tourne et les 6 petites).
 */
export class Vitrine {
  private rendu = new WebGLRenderer({ antialias: true, alpha: true })
  private scene = new Scene()
  /** Un garage clair, avec de grandes fenêtres qui se reflètent sur la carrosserie. */
  private ciel = imageReflets(this.rendu, { haut: '#bfe0ff', horizon: '#ffffff', sol: '#a9b4c4', soleil: '#fff4e0', eclat: 14, direction: new Vector3(-5, 9, 6), fenetres: 1.4 })
  private camera = new PerspectiveCamera(26, 1, 0.5, 60)
  private voitures = new Map<TypeVoiture, Voiture3D>()
  private plateau = new Mesh(new CylinderGeometry(3, 3.15, 0.3, 64), new MeshStandardMaterial({ color: '#aebdd2', roughness: 0.35 }))
  private ombre = new Mesh(new CircleGeometry(4, 32), new ShadowMaterial({ opacity: 0.25 }))

  private pilote: string
  private taille = ''

  get toile() {
    return this.rendu.domElement
  }

  constructor(pilote: string) {
    this.rendu.debug.checkShaderErrors = import.meta.env.DEV
    this.pilote = pilote
    this.rendu.shadowMap.enabled = true
    this.rendu.shadowMap.type = PCFShadowMap
    this.scene.environment = this.ciel.texture
    this.scene.environmentIntensity = 0.5
    const soleil = new DirectionalLight('#fff4e0', 1.9)
    soleil.position.set(-5, 9, 6)
    soleil.castShadow = true
    soleil.shadow.mapSize.set(1024, 1024)
    Object.assign(soleil.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 })
    soleil.shadow.normalBias = 0.03
    this.plateau.position.y = -0.15
    this.plateau.receiveShadow = true
    this.ombre.rotation.x = -Math.PI / 2
    this.ombre.receiveShadow = true
    this.scene.add(soleil, new HemisphereLight('#ffffff', '#c8d4e4', 0.95), this.plateau, this.ombre)
  }

  private voiture(type: TypeVoiture, couleur: string): Voiture3D {
    let v = this.voitures.get(type)
    if (!v) {
      v = fabriquerVoiture(type, couleur, this.pilote)
      this.voitures.set(type, v)
      this.scene.add(v.groupe)
    }
    return v
  }

  /** Les matières se préparent pendant que l'app reste vivante. */
  async preparer(type: TypeVoiture, couleur: string) {
    this.voiture(type, couleur)
    await demanderProgrammes(this.rendu, this.scene, this.camera, null)
  }

  /** Dessine une voiture au centre de `ctx`, tournée de `angle`. */
  dessiner(ctx: CanvasRenderingContext2D, largeur: number, hauteur: number, type: TypeVoiture, couleur: string, angle: number, temps: number, plateau: boolean) {
    const v = this.voiture(type, couleur)
    for (const [t, autre] of this.voitures) autre.groupe.visible = t === type
    v.peindre(couleur)
    v.groupe.rotation.y = angle
    v.animer(plateau ? 0 : 1, 0, temps)
    this.plateau.visible = plateau
    this.ombre.visible = !plateau

    const finesse = Math.min(window.devicePixelRatio || 1, 2)
    // Donner une taille à la surface la refait entièrement, même si elle n'a pas changé.
    const taille = `${largeur} ${hauteur} ${finesse}`
    if (taille !== this.taille) {
      this.taille = taille
      this.rendu.setPixelRatio(finesse)
      this.rendu.setSize(largeur, hauteur, false)
    }
    const c = this.camera
    c.aspect = largeur / hauteur
    // On recule jusqu'à voir toute la voiture, en largeur comme en hauteur.
    const demi = Math.tan((c.fov * Math.PI) / 360)
    const recul = Math.max((plateau ? 2.6 : 2.05) / demi, (plateau ? 3.3 : 3) / (demi * c.aspect))
    c.position.set(0, 1.2 + recul * 0.3, recul * 0.95)
    c.lookAt(0, plateau ? 0.85 : 1.25, 0)
    c.updateProjectionMatrix()
    this.rendu.render(this.scene, c)
    ctx.clearRect(0, 0, largeur, hauteur)
    ctx.drawImage(this.rendu.domElement, 0, 0, largeur, hauteur)
  }

  liberer() {
    for (const v of this.voitures.values()) v.liberer()
    this.ciel.dispose()
    this.rendu.dispose()
    this.rendu.forceContextLoss()
  }
}
