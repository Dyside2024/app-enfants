import { Sprite, SpriteMaterial, type CanvasTexture, type Scene } from 'three'
import type { ImageId } from './famille/images'
import type { Chose } from './jouets/jouets'
import { pieceEn, type PieceId } from './plan'

/* Ce qui n'est pas encore gagné, dans l'appartement : un cadenas flotte au-dessus. Touché, il montre quoi faire. */

export interface Verrouille {
  cadeau: string
  x: number
  y: number
  z: number
}

export class Cadenas {
  private lutins: Sprite[] = []
  private scene: Scene
  private matiere: SpriteMaterial
  private liste: () => Verrouille[]
  private temps = 0

  constructor(scene: Scene, image: (id: ImageId) => CanvasTexture, liste: () => Verrouille[]) {
    this.scene = scene
    this.liste = liste
    this.matiere = new SpriteMaterial({ map: image('cadenas'), transparent: true, depthTest: false, depthWrite: false })
  }

  /** Ce qu'on peut toucher. */
  get choses(): Chose[] {
    return this.liste().map((v) => ({ id: 'verrou', x: v.x, y: v.y + 0.1, z: v.z, verrou: v.cadeau, agir: () => {} }))
  }

  image(dt: number, piece: PieceId | null) {
    this.temps += dt
    const liste = this.liste().filter((v) => pieceEn(v.x, v.z) === piece)
    while (this.lutins.length < liste.length) {
      const s = new Sprite(this.matiere)
      s.renderOrder = 6
      this.lutins.push(s)
      this.scene.add(s)
    }
    this.lutins.forEach((s, i) => {
      const v = liste[i]
      s.visible = !!v
      if (!v) return
      s.position.set(v.x, v.y + 0.36 + Math.sin(this.temps * 2 + i) * 0.03, v.z)
      s.scale.setScalar(0.46)
    })
  }
}
