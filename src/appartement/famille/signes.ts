import { Sprite, SpriteMaterial, type CanvasTexture, type Scene, type Vector3 } from 'three'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import { adresseImage, type ImageId } from './images'

/* Ce qui flotte au-dessus des personnages : cœurs, notes de musique, « zzz », et les bulles avec une image dedans. */

export type Signe = 'coeur' | 'note' | 'zzz' | 'etoile' | 'miette' | 'savon' | 'goutte'

const DESSINS: Record<Signe, [couleur: string, chemin: string]> = {
  coeur: ['#ef4f7f', 'M32 57C6 39 3 25 10 16 17 7 28 9 32 19 36 9 47 7 54 16 61 25 58 39 32 57z'],
  note: ['#6a4bd0', 'M24 10l28-6v36a9 8 0 1 1-7-8V17l-14 3v28a9 8 0 1 1-7-8z'],
  zzz: ['#7d8be0', 'M8 30h22v6L18 50h13v7H7v-6l12-14H8zM36 8h20v6L46 26h11v7H35v-6l10-12h-9z'],
  etoile: ['#ffc531', 'M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z'],
  savon: ['#8fd6f2', 'M32 6a26 26 0 1 0 .1 0zM22 16a14 14 0 0 0-8 12l5 1a10 10 0 0 1 6-9z'],
  goutte: ['#5fb8ee', 'M32 4q20 26 20 38a20 19 0 0 1-40 0q0-12 20-38z'],
  miette: ['#a8703f', 'M32 14a18 18 0 1 0 .1 0z'],
}

function peindre(s: Signe) {
  const [couleur, chemin] = DESSINS[s]
  return imagePeinte(64, 64, (ctx) => {
    ctx.translate(4, 4)
    ctx.scale(0.875, 0.875)
    const p = new Path2D(chemin)
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#ffffff'
    ctx.stroke(p)
    ctx.fillStyle = couleur
    ctx.fill(p)
  })
}

interface Vol {
  sprite: Sprite
  age: number
  duree: number
  x: number
  taille: number
}

export class Signes {
  private images = new Map<string, CanvasTexture>()
  private vols: Vol[] = []
  private libres: Sprite[] = []
  private scene: Scene

  constructor(scene: Scene) {
    this.scene = scene
  }

  private image(cle: string, faire: () => CanvasTexture) {
    let i = this.images.get(cle)
    if (!i) this.images.set(cle, (i = faire()))
    return i
  }

  lancer(s: Signe, p: Vector3, taille = 0.3, chemin = false) {
    // Le chemin d'étoiles passe toujours en entier.
    if (this.vols.length > (chemin ? 80 : 24)) return
    const sprite = this.libres.pop() ?? new Sprite(new SpriteMaterial({ map: this.image(s, () => peindre(s)), transparent: true, depthWrite: false, depthTest: false }))
    sprite.renderOrder = 6 // devant la mer de la plage
    sprite.material.map = this.image(s, () => peindre(s))
    sprite.position.copy(p)
    if (!chemin) sprite.position.x += (Math.random() - 0.5) * 0.35
    this.scene.add(sprite)
    this.vols.push({ sprite, age: 0, duree: 1.5 + Math.random() * 0.6, x: sprite.position.x, taille })
  }

  /** Un exemplaire de chaque signe, prêt dès l'ouverture : le premier cœur ne fige pas l'image. */
  echantillons(): Sprite[] {
    this.libres = (Object.keys(DESSINS) as Signe[]).map((s) => new Sprite(new SpriteMaterial({ map: this.image(s, () => peindre(s)), transparent: true, depthWrite: false, depthTest: false })))
    return [...this.libres]
  }

  /** Une bulle blanche avec une image, à garder et à déplacer soi-même. */
  bulle(): Bulle {
    return new Bulle(this.scene, this.dansBulle)
  }

  /** L'image d'une bulle blanche. */
  dansBulle = (id: ImageId) => this.image('bulle-' + id, () => bulleAvec(id))

  animer(dt: number) {
    this.vols = this.vols.filter((v) => {
      v.age += dt
      const k = v.age / v.duree
      if (k >= 1) {
        v.sprite.removeFromParent()
        this.libres.push(v.sprite)
        return false
      }
      v.sprite.position.y += dt * 0.55
      v.sprite.position.x = v.x + Math.sin(v.age * 4) * 0.09
      v.sprite.scale.setScalar(v.taille * Math.min(1, k * 6))
      v.sprite.material.opacity = Math.min(1, (1 - k) * 2.5)
      return true
    })
  }

  liberer() {
    for (const i of this.images.values()) i.dispose()
  }
}

function bulleAvec(id: ImageId) {
  const t = imagePeinte(192, 192, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#e8904a'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(78, 150)
    ctx.lineTo(96, 184)
    ctx.lineTo(114, 150)
    ctx.arc(96, 84, 72, 1.3, Math.PI * 2 + 1.84)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
  })
  const dessin = new Image()
  dessin.onload = () => {
    ;(t.image as HTMLCanvasElement).getContext('2d')!.drawImage(dessin, 46, 34, 100, 100)
    t.needsUpdate = true
  }
  dessin.src = adresseImage(id)
  return t
}

export class Bulle {
  private sprite = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false }))
  private image: (id: ImageId) => CanvasTexture
  private id: ImageId | null = null
  private taille = 0

  constructor(scene: Scene, image: (id: ImageId) => CanvasTexture) {
    this.image = image
    this.sprite.visible = false
    this.sprite.center.set(0.5, 0.04)
    scene.add(this.sprite)
  }

  /** `null` : la bulle s'en va. */
  montrer(id: ImageId | null) {
    if (id && id !== this.id) {
      this.sprite.material.needsUpdate = !this.sprite.material.map // d'une image à l'autre, rien à refabriquer
      this.sprite.material.map = this.image(id)
    }
    this.id = id
  }

  animer(dt: number, temps: number, x: number, y: number, z: number) {
    this.taille += ((this.id ? 1 : 0) - this.taille) * Math.min(1, dt * 9)
    this.sprite.visible = this.taille > 0.03
    this.sprite.scale.setScalar(this.taille * (0.95 + Math.sin(temps * 3) * 0.03))
    this.sprite.position.set(x, y, z)
  }
}
