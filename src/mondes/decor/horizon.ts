import { BackSide, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, type Texture } from 'three'
import { rangee, tour } from '../../appartement/decor/dehors'
import type { Moment } from '../../app/moment'
import { imagePeinte, souder } from '../../modules/jeux/course3d/outils'
import { alea, serie, touffe } from './nature'

/* Au loin, tout autour d'un monde : le ciel, puis les toits de Paris et la tour Eiffel, ou des collines. On le voit pendant les jeux. */

const CIELS: Record<Moment, [string, string, string]> = {
  jour: ['#4aa9e6', '#9fd6f5', '#eaf7fb'],
  soir: ['#5f58ad', '#f09a86', '#ffd9a6'],
  nuit: ['#0f1438', '#283070', '#4c569c'],
}
const COLLINES: Record<Moment, string[]> = {
  jour: ['#8cc46a', '#7ab65c', '#9fcf7c'],
  soir: ['#a08a5e', '#8f7a5a', '#b39a6a'],
  nuit: ['#2c4a4e', '#274246', '#325358'],
}
/** Pour tous les moments sauf le jour, le décor lointain n'est pas éclairé : sa couleur suffit. */
export class Horizon {
  readonly groupe = new Group()
  private sorte: 'paris' | 'campagne'
  private images: Texture[] = []
  private nuages: Mesh | null = null

  constructor(sorte: 'paris' | 'campagne', x: number, z: number) {
    this.sorte = sorte
    this.groupe.position.set(x, 0, z)
  }

  private garder<T extends Texture>(t: T): T {
    this.images.push(t)
    return t
  }

  changerMoment(moment: Moment) {
    this.liberer()
    const ciel = this.garder(imagePeinte(4, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512)
      const [haut, milieu, bas] = CIELS[moment]
      ;([[0, haut], [0.32, milieu], [0.5, bas], [1, bas]] as const).forEach(([k, c]) => g.addColorStop(k, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 4, 512)
    }))
    const dome = new Mesh(new SphereGeometry(170, 32, 24), new MeshBasicMaterial({ map: ciel, side: BackSide, fog: false, depthWrite: false }))
    dome.renderOrder = -5
    this.groupe.add(dome)

    const nuees = this.garder(imagePeinte(2048, 256, (ctx) => {
      if (moment === 'nuit') {
        ctx.fillStyle = '#fff4cf'
        for (let i = 0; i < 150; i++) ctx.fillRect(alea(i) * 2048, alea(i + 300) * 250, 2.4, 2.4)
        return
      }
      ctx.fillStyle = moment === 'jour' ? '#ffffff' : '#ffe0cc'
      for (let i = 0; i < 11; i++) {
        const [cx, cy, t] = [i * 186 + 60 + alea(i) * 50, 60 + alea(i + 9) * 130, 0.8 + alea(i + 4) * 0.8]
        ctx.beginPath()
        for (const [dx, dy, r] of [[0, 0, 24], [-32, 9, 15], [33, 8, 18], [60, 14, 9]]) ctx.ellipse(cx + dx * t, cy + dy * t, r * 1.5 * t, r * t, 0, 0, 7)
        ctx.fill()
      }
    }))
    this.nuages = new Mesh(new CylinderGeometry(120, 120, 46, 48, 1, true), new MeshBasicMaterial({ map: nuees, side: BackSide, transparent: true, depthWrite: false, fog: false }))
    this.nuages.position.y = 40
    this.nuages.renderOrder = -4
    this.groupe.add(this.nuages)

    if (this.sorte === 'paris') {
      const eiffel = new Mesh(new PlaneGeometry(17, 34), new MeshBasicMaterial({ map: this.garder(tour(moment)), transparent: true, depthWrite: false, fog: false }))
      eiffel.position.set(-14, 16.5, -78)
      eiffel.renderOrder = -3
      this.groupe.add(eiffel)
      for (const [rang, rayon, haut, ordre] of [[1, 72, 15, -2], [2, 58, 12, -1]] as const) {
        const t = this.garder(rangee(moment, rang))
        t.wrapS = RepeatWrapping
        t.repeat.set(4, 1)
        t.offset.x = rang * 0.13
        const ville = new Mesh(new CylinderGeometry(rayon, rayon, haut, 64, 1, true), new MeshBasicMaterial({ map: t, side: BackSide, transparent: true, depthWrite: false, fog: false }))
        ville.position.y = haut / 2 - 0.4
        ville.renderOrder = ordre
        this.groupe.add(ville)
      }
      return
    }
    const teintes = COLLINES[moment]
    const collines = new Mesh(
      souder(serie(16, (i) => {
        const a = (i / 16) * Math.PI * 2
        const r = 78 + alea(i) * 22
        return touffe(teintes[i % 3], Math.sin(a) * r, -3, Math.cos(a) * r, [24 + alea(i + 5) * 12, 9 + alea(i + 8) * 9, 20])
      })),
      new MeshBasicMaterial({ vertexColors: true, fog: false }),
    )
    this.groupe.add(collines)
  }

  animer(dt: number) {
    if (this.nuages) this.nuages.rotation.y += dt * 0.004
  }

  liberer() {
    for (const o of [...this.groupe.children] as Mesh[]) {
      o.geometry.dispose()
      ;(o.material as MeshBasicMaterial).dispose()
      o.removeFromParent()
    }
    for (const t of this.images) t.dispose()
    this.images = []
  }
}
