import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, type Object3D } from 'three'
import { image, type ImageId } from '../images'

/* Les images des boutons, posées dans la 3D : sur une boîte aux lettres, sur un carton, dans une bulle au-dessus d'une tête. */

const adresse = (id: ImageId) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 64 64">${image(id)}</svg>`)

/** Dessine des images côte à côte dans un cadre ; l'image arrive un instant plus tard. */
function peindre(t: CanvasTexture, ids: readonly ImageId[], { fond, bord, rond, faits = [] }: { fond: string; bord: string; rond: number; faits?: readonly number[] }) {
  const toile = t.image as HTMLCanvasElement
  const c = toile.getContext('2d')!
  const [l, h] = [toile.width, toile.height]
  c.clearRect(0, 0, l, h)
  c.fillStyle = fond
  c.strokeStyle = bord
  c.lineWidth = 12
  c.beginPath()
  c.roundRect(8, 8, l - 16, h - 16, rond)
  c.fill()
  c.stroke()
  t.needsUpdate = true
  ids.forEach((id, i) => {
    const dessin = new Image()
    dessin.onload = () => {
      const cote = h * 0.68
      const x = (l / ids.length) * (i + 0.5) - cote / 2
      c.globalAlpha = faits.includes(i) ? 0.35 : 1
      c.drawImage(dessin, x, (h - cote) / 2, cote, cote)
      c.globalAlpha = 1
      if (faits.includes(i)) {
        c.strokeStyle = '#2fb35f'
        c.lineWidth = 22
        c.lineCap = c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(x + cote * 0.15, h * 0.52)
        c.lineTo(x + cote * 0.42, h * 0.74)
        c.lineTo(x + cote * 0.9, h * 0.26)
        c.stroke()
      }
      t.needsUpdate = true
    }
    dessin.src = adresse(id)
  })
}
function texture(n: number, haut = 192) {
  const e = document.createElement('canvas')
  e.width = haut * n
  e.height = haut
  const t = new CanvasTexture(e)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Une petite plaque avec son image, tournée vers les z positifs. */
export function plaque(id: ImageId, taille: number, x: number, y: number, z: number, fond = '#fffdf6', bord = '#d9b25a'): Mesh {
  const t = texture(1)
  peindre(t, [id], { fond, bord, rond: 26 })
  const o = new Mesh(new PlaneGeometry(taille, taille), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
  o.position.set(x, y, z)
  return o
}

/** La bulle blanche au-dessus de quelqu'un : ce qu'il voudrait. */
export class Souhait {
  readonly o: Sprite
  private t: CanvasTexture
  private vie = 0
  private taille: number
  private n: number
  constructor(parent: Object3D, taille = 0.95, n = 1) {
    this.taille = taille
    this.n = n
    this.t = texture(n)
    this.o = new Sprite(new SpriteMaterial({ map: this.t, depthTest: false, transparent: true, fog: false }))
    this.o.renderOrder = 20
    this.o.visible = false
    parent.add(this.o)
  }
  montrer(ids: readonly ImageId[], x: number, y: number, z: number, faits: readonly number[] = []) {
    peindre(this.t, ids, { fond: '#ffffff', bord: '#ffb52e', rond: 60, faits })
    this.o.position.set(x, y, z)
    this.o.visible = true
    this.vie = 0
  }
  cacher() {
    this.o.visible = false
  }
  image(dt: number) {
    this.vie += dt
    const k = Math.min(1, this.vie * 4)
    const s = this.taille * (k + Math.sin(k * Math.PI) * 0.25)
    this.o.scale.set(s * this.n, s, 1)
  }
  liberer() {
    this.o.removeFromParent()
    this.t.dispose()
    this.o.material.dispose()
  }
}
