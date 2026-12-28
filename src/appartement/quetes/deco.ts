import { AdditiveBlending, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Sprite, SpriteMaterial, type Object3D, type Scene } from 'three'
import { piece, souder } from '../../modules/jeux/course3d/outils'
import { imageHalo } from '../../modules/jeux/scene3d/base'
import { jouerInterrupteur } from '../../ui/bruitages'
import { etoile } from '../decor/accroches'
import { anneau, bille, boite, tube, type Pieces } from '../decor/formes'
import type { Chose } from '../jouets/jouets'
import type { PieceId } from '../plan'

/* Les cadeaux qui décorent la chambre des enfants : deux posters et une lampe lune, qui change de couleur quand on la touche. */

/** Un rond ou une colline, à plat sur le poster. */
const plat = (c: string, x: number, y: number, rx: number, ry: number, z = 0.045) => bille(c, x, y, z, [rx, ry, 0.006])
const feuille = (l: number, h: number, bord: string, fond: string): Pieces => [boite(l, h, 0.03, bord, 0, -h / 2, 0.015, {}, 0.012), boite(l - 0.08, h - 0.08, 0.012, fond, 0, -h / 2 + 0.04, 0.03, {}, 0.004)]

/** La corne : un triangle allongé. */
function corne() {
  const s = new Shape()
  s.moveTo(-0.03, 0)
  s.lineTo(0.035, 0.005)
  s.lineTo(0.05, 0.19)
  s.closePath()
  return new ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false })
}

/** Accrochés au mur, en z = 0 : l'image regarde vers les z positifs. */
const POSTERS = {
  posterFusee: {
    x: 13.89, y: 1.45, z: 6.05, ry: -Math.PI / 2,
    forme: () => [
      ...feuille(0.9, 1.1, '#ffffff', '#2b2f6e'), plat('#ffb84d', 0.25, 0.34, 0.11, 0.11), plat('#ffd98f', 0.25, 0.34, 0.17, 0.028, 0.05),
      plat('#ffffff', 0, 0.02, 0.1, 0.24, 0.05), plat('#e8483f', 0, 0.2, 0.07, 0.09, 0.054), plat('#4bb7d8', 0, 0.06, 0.045, 0.045, 0.057), plat('#e8483f', -0.1, -0.15, 0.05, 0.09), plat('#e8483f', 0.1, -0.15, 0.05, 0.09), plat('#ffc531', 0, -0.29, 0.055, 0.11, 0.048), plat('#fff3b0', 0, -0.26, 0.028, 0.06, 0.053),
      ...[[-0.3, 0.38], [-0.28, 0.05], [0.31, -0.02], [-0.32, -0.32], [0.27, -0.36], [-0.12, 0.42]].map(([x, y], i) => plat('#ffffff', x, y, i % 2 ? 0.016 : 0.024, i % 2 ? 0.016 : 0.024)),
    ],
  },
  posterLicorne: {
    x: 9.51, y: 1.5, z: 1.15, ry: Math.PI / 2,
    forme: () => [
      ...feuille(1.05, 0.95, '#ffffff', '#cfe9fb'),
      ...['#e8483f', '#f2a93c', '#ffe066', '#6fc07f', '#5aa9e6', '#a78be8'].map((c, i) => anneau(0.42 - i * 0.045, 0.024, c, { y: -0.34, z: 0.04, t: [1, 1.35, 0.3] }, Math.PI)),
      plat('#8fcf6a', 0, -0.4, 0.46, 0.06, 0.058), plat('#ffffff', -0.02, -0.2, 0.19, 0.11, 0.06), plat('#ffffff', 0.17, -0.02, 0.09, 0.085, 0.062), plat('#ffffff', 0.12, -0.11, 0.06, 0.12, 0.06), plat('#f7d3e4', 0.225, -0.045, 0.045, 0.04, 0.066), plat('#23232b', 0.19, 0.0, 0.013, 0.018, 0.069),
      piece(corne(), '#ffc531', { x: 0.16, y: 0.05, z: 0.064 }), ...[[0.1, 0.05], [0.06, -0.03], [0.04, -0.12], [-0.21, -0.18], [-0.25, -0.27]].map(([x, y], i) => plat(['#e85d9e', '#a78be8', '#5aa9e6'][i % 3], x, y, 0.05, 0.055, 0.067)),
      ...[-0.13, -0.05, 0.05, 0.12].map((x) => boite(0.045, 0.16, 0.012, '#ffffff', x, -0.41, 0.06, {}, 0.005)),
    ],
  },
} as const

const LUNE = { x: 13.62, z: 5.6 }
const TEINTES = ['#ffc53d', '#ff9ec7', '#8fd8ff', '#a8f0b4', '#c9adff']

export type DecoId = keyof typeof POSTERS | 'lampeLune'

export class Decos {
  /** Où les étoiles mènent, quand le cadeau est neuf. */
  static readonly OU: Record<DecoId, { x: number; z: number }> = { posterFusee: { x: 12.9, z: 6.1 }, posterLicorne: { x: 11.5, z: 2.2 }, lampeLune: { x: 12.9, z: 5.7 } }
  private objets: Record<DecoId, Object3D[]>
  private ici = new Set<DecoId>()
  private lueur: MeshBasicMaterial
  private halo: Sprite
  /** La vraie matière de ce qui est encore gris. */
  private vraies = new Map<Mesh, Mesh['material']>()
  private teinte = 0
  private temps = 0

  constructor(scene: Scene, ouvert: (id: string) => boolean, gris: MeshStandardMaterial) {
    const matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
    const poster = (id: keyof typeof POSTERS) => {
      const p = POSTERS[id]
      const o = new Mesh(souder(p.forme()), matiere)
      o.position.set(p.x, p.y, p.z)
      o.rotation.y = p.ry
      // Vu de biais depuis la caméra : un peu plus large, il se lit mieux.
      o.scale.x = 1.25
      return [o]
    }
    // Un croissant de lune posé sur un pied de bois, avec une étoile qui pend.
    const pied = new Mesh(souder([tube(0.19, 0.21, 0.05, '#c98d52'), tube(0.02, 0.02, 0.62, '#c98d52', 0, 0.05, 0)]), matiere)
    const croissant = new Shape()
    croissant.absarc(0, 0, 0.26, 0.9, Math.PI * 2 - 0.9, false)
    croissant.quadraticCurveTo(-0.1, -0.13, -0.09, 0)
    croissant.quadraticCurveTo(-0.1, 0.13, Math.cos(0.9) * 0.26, Math.sin(0.9) * 0.26)
    this.lueur = new MeshBasicMaterial({ color: TEINTES[0] })
    const corps = new Mesh(new ExtrudeGeometry(croissant, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 24 }), this.lueur)
    corps.position.set(LUNE.x + 0.05, 0.92, LUNE.z - 0.04)
    corps.rotation.set(-0.5, -0.35, 0)
    corps.scale.setScalar(1.25)
    const astre = new Mesh(etoile(0.07, 0.04), this.lueur)
    astre.position.set(LUNE.x + 0.12, 0.92, LUNE.z)
    pied.position.set(LUNE.x, 0, LUNE.z)
    this.halo = new Sprite(new SpriteMaterial({ map: imageHalo(), color: TEINTES[0], blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.2 }))
    this.halo.position.set(LUNE.x, 0.92, LUNE.z + 0.1)
    this.halo.scale.setScalar(1.5)
    this.objets = { posterFusee: poster('posterFusee'), posterLicorne: poster('posterLicorne'), lampeLune: [pied, corps, astre, this.halo] }
    for (const id of Object.keys(this.objets) as DecoId[]) {
      if (ouvert('deco:' + id)) this.ici.add(id)
      for (const o of this.objets[id]) {
        if (!this.ici.has(id) && o instanceof Mesh) {
          this.vraies.set(o, o.material)
          o.material = gris
        }
        o.visible = false
        scene.add(o)
      }
    }
  }

  /** Un cadeau vient d'être gagné. */
  donner(id: DecoId) {
    this.ici.add(id)
    for (const o of this.objets[id]) if (o instanceof Mesh) o.material = this.vraies.get(o) ?? o.material
  }

  /** Le milieu de cette décoration. */
  static place(id: DecoId): { x: number; y: number; z: number } {
    return id === 'lampeLune' ? { x: LUNE.x, y: 0.9, z: LUNE.z } : POSTERS[id]
  }

  /** Ce qui est encore verrouillé, et où. */
  get verrouilles() {
    const ou: Record<DecoId, { x: number; y: number; z: number }> = { ...POSTERS, lampeLune: { x: LUNE.x, y: 0.9, z: LUNE.z } }
    return (Object.keys(this.objets) as DecoId[]).filter((id) => !this.ici.has(id)).map((id) => ({ cadeau: 'deco:' + id, x: ou[id].x, y: ou[id].y, z: ou[id].z }))
  }

  get choses(): Chose[] {
    return this.ici.has('lampeLune') ? [{ id: 'lampeLune', x: LUNE.x, y: 0.9, z: LUNE.z, devant: { x: 13, z: 5.75 }, agir: () => this.changerTeinte() }] : []
  }

  private changerTeinte() {
    this.teinte = (this.teinte + 1) % TEINTES.length
    this.lueur.color.set(TEINTES[this.teinte])
    this.halo.material.color.set(TEINTES[this.teinte])
    jouerInterrupteur()
  }

  image(dt: number, piece: PieceId | null) {
    this.temps += dt
    // Le mur du poster s'abaisse quand on est ailleurs : on ne montre tout cela que depuis la chambre.
    for (const id of Object.keys(this.objets) as DecoId[]) for (const o of this.objets[id]) o.visible = piece === 'enfants' && (o !== this.halo || this.ici.has(id))
    this.halo.material.opacity = 0.18 + Math.sin(this.temps * 1.6) * 0.05
  }
}
