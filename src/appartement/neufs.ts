import { AdditiveBlending, Sprite, SpriteMaterial, type CanvasTexture, type Scene } from 'three'
import { imageHalo } from '../modules/jeux/scene3d/base'
import type { ImageId } from './famille/images'

/* Les cadeaux tout neufs : leur image flotte dans une bulle dorée, là où ils se trouvent, jusqu'à ce que l'enfant s'en serve. */

export interface Neuf {
  cadeau: string
  image: ImageId
  /** Le milieu de la bulle. */
  x: number
  y: number
  z: number
}

export class Neufs {
  private lutins = new Map<string, { bulle: Sprite; halo: Sprite }>()
  private temps = 0
  private scene: Scene
  private image3D: (id: ImageId) => CanvasTexture

  constructor(scene: Scene, image: (id: ImageId) => CanvasTexture) {
    this.scene = scene
    this.image3D = image
  }

  private lutin(n: Neuf) {
    let l = this.lutins.get(n.cadeau)
    if (l) return l
    const halo = new Sprite(new SpriteMaterial({ map: imageHalo(), color: '#ffc531', blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, opacity: 0.8 }))
    const bulle = new Sprite(new SpriteMaterial({ map: this.image3D(n.image), transparent: true, depthTest: false, depthWrite: false }))
    halo.renderOrder = 6
    bulle.renderOrder = 7
    this.scene.add(halo, bulle)
    l = { bulle, halo }
    this.lutins.set(n.cadeau, l)
    return l
  }

  /** `liste` : ceux que l'on voit maintenant. */
  image(dt: number, liste: Neuf[]) {
    this.temps += dt
    for (const [id, l] of this.lutins) l.bulle.visible = l.halo.visible = liste.some((n) => n.cadeau === id)
    for (const n of liste) {
      const { bulle, halo } = this.lutin(n)
      const saut = Math.abs(Math.sin(this.temps * 2.8))
      for (const s of [bulle, halo]) s.position.set(n.x, n.y + saut * 0.09, n.z)
      bulle.scale.setScalar(0.74 + saut * 0.05)
      halo.scale.setScalar(1.9 + saut * 0.3)
    }
  }
}
