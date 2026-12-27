import { Group, Mesh, type Material } from 'three'
import { bille, cone, tube } from '../appartement/decor/formes'
import { en } from '../appartement/personnages/soin'
import { souderMatieres } from '../rendu/matieres'

const corps = (c: string) => [bille(c, 0, 0.17, 0, [0.09, 0.09, 0.16]), bille('#6d7485', 0, 0.16, -0.18, [0.05, 0.02, 0.1])]
const tete = (c: string) => [
  bille('#5d7f7a', 0, 0, 0, [0.055, 0.075, 0.055]), bille(c, 0, 0.07, 0.02, 0.055), cone(0.018, 0.06, '#e8a04a', 0, 0.04, 0.09, { rx: 1.57 }),
  ...[-1, 1].map((s) => bille('#1c1c22', s * 0.045, 0.085, 0.05, 0.011)),
]
const TEINTES = ['#8b93a4', '#a9afbc', '#c9c4bd']

/** Des pigeons qui picorent, et s'envolent au son de la sonnette. */
export class Pigeons {
  readonly groupe = new Group()
  private formes = TEINTES.map((c) => ({
    corps: souderMatieres(en('pelage', corps(c))), tete: souderMatieres(en('pelage', tete(c))),
    pattes: souderMatieres(en('peau', [-1, 1].map((s) => tube(0.01, 0.01, 0.1, '#e58a6a', s * 0.035, 0, 0, {}, 5)))),
    aile: souderMatieres(en('pelage', [bille('#b7bdca', 0.2, 0, -0.02, [0.2, 0.018, 0.1])])),
  }))
  private liste: { o: Group; tete: Mesh; pattes: Mesh; ailes: Mesh[]; x: number; y: number; z: number; vol: number; vx: number; vz: number; phase: number }[] = []

  constructor(ou: [number, number][], hauteur: (z: number) => number, matiere: Material) {
    ou.forEach(([x, z], i) => {
      const f = this.formes[i % 3]
      const o = new Group()
      const [t, p] = [new Mesh(f.tete, matiere), new Mesh(f.pattes, matiere)]
      const ailes = [1, -1].map((s) => {
        const a = new Mesh(f.aile, matiere)
        a.position.y = 0.21
        if (s < 0) a.rotation.y = Math.PI
        a.visible = false
        return a
      })
      o.add(new Mesh(f.corps, matiere), t, p, ...ailes)
      const y = hauteur(z)
      o.position.set(x, y, z)
      o.rotation.y = i * 1.7
      this.groupe.add(o)
      this.liste.push({ o, tete: t, pattes: p, ailes, x, y, z, vol: 0, vx: 0, vz: 0, phase: i * 1.3 })
    })
  }

  /** Ceux qui sont près de `x` s'envolent. Rend leur nombre. */
  effrayer(x: number, distance: number): number {
    const pres = this.liste.filter((p) => !p.vol && Math.abs(p.x - x) < distance)
    pres.forEach((p, i) => {
      p.vol = 0.001
      p.vx = 1.5 + (i % 3) * 0.9
      p.vz = -1.2 + (i % 4) * 0.5
      p.o.rotation.y = Math.atan2(p.vx, p.vz)
    })
    return pres.length
  }

  image(dt: number, temps: number, x: number) {
    for (const p of this.liste) {
      const loin = Math.abs(p.x - x) > 34
      p.o.visible = !loin && p.vol < 5
      if (!p.o.visible) continue
      if (!p.vol) {
        const t = (temps * 0.9 + p.phase) % 4
        const becquee = t < 1.6 ? Math.max(0, Math.sin(t * 8)) : 0
        p.tete.position.set(0, 0.27 - becquee * 0.13, 0.12 + becquee * 0.05)
        p.tete.rotation.x = becquee * 0.9
        continue
      }
      p.vol += dt
      p.pattes.visible = false
      p.tete.position.set(0, 0.22, 0.17)
      p.tete.rotation.x = 0
      p.o.position.set(p.x + p.vx * p.vol, p.y + 2.5 * p.vol, p.z + p.vz * p.vol)
      p.o.rotation.x = -0.35
      p.ailes.forEach((a, i) => {
        a.visible = true
        a.rotation.z = Math.sin(temps * 24 + p.phase) * 0.85 * (i ? 1 : 1)
      })
    }
  }
  liberer() {
    for (const f of this.formes) for (const g of Object.values(f)) g.dispose()
  }
}
