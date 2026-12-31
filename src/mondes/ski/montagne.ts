import { BackSide, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type CanvasTexture, type MeshStandardMaterial } from 'three'
import type { Moment } from '../../app/moment'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import type { Eclairage } from '../../rendu/eclairage'
import { souderMatieres } from '../../rendu/matieres'
import { alea } from '../decor/nature'
import { sapinDePiste } from './decor'
import { DEMI, hauteur, LONG, pisteLuge, pisteSki, SIEGES } from './plan'

/* La montagne : sa neige, ses centaines de sapins, et les sommets tout au fond. */

/** Les colonnes du terrain suivent les pistes : leurs bords restent nets sans multiplier les triangles. */
function colonnes(d: number): number[] {
  const [l, s] = [pisteLuge(d), pisteSki(d)]
  const entre = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / (n + 1))
  const luge = [-3.6, -2.9, -2.4, -2, -1.6, -1.2, -0.6, 0, 0.6, 1.2, 1.6, 2, 2.4, 2.9, 3.6].map((u) => l + u)
  const ski = [-7.4, -6.6, -5.9, -5.3, -4.9, -4.6, -3, -1.5, 0, 1.5, 3, 4.6, 4.9, 5.3, 5.9, 6.6, 7.4].map((u) => s + u)
  return [-130, -95, -70, -52, -40, -31, -24, -18, -13, -9, -5.5, ...entre(-5.5, luge[0], 2), ...luge, ...entre(luge[14], ski[0], 2), ...ski, ...entre(ski[16], 52, 8), 52, 60, 70, 84, 104, 135, 170]
}
const [PISTE, NEIGE, GLACE, OMBRE] = ['#f3f7fc', '#dfe8f4', '#c9def0', '#c6d6ea'].map((c) => new Color(c))

function terrain(): BufferGeometry {
  const rangs: number[] = []
  for (let d = 0; d < LONG + 26; d += d < 20 ? 1 : 1.6) rangs.push(d)
  rangs.push(LONG + 40, LONG + 70, LONG + 120)
  const [p, c, index]: [number[], number[], number[]] = [[], [], []]
  const t = new Color()
  const n = colonnes(0).length
  rangs.forEach((d, r) => {
    for (const x of colonnes(d)) {
      p.push(x, hauteur(x, -d), -d)
      const [us, ul] = [Math.abs(x - pisteSki(d)), Math.abs(x - pisteLuge(d))]
      if (us < DEMI.ski) t.copy(PISTE)
      else if (ul < 1.3) t.copy(GLACE)
      else if (ul < 3 || us < DEMI.ski + 1.4) t.copy(NEIGE).lerp(PISTE, 0.4)
      else t.copy(NEIGE).lerp(OMBRE, alea(Math.round(x) + r * 13) * 0.45)
      c.push(t.r, t.g, t.b)
    }
    if (!r) return
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [(r - 1) * n + i, r * n + i]
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Là où il ne faut pas d'arbre : les pistes et le télésiège. */
const libre = (x: number, d: number, marge = 0) => Math.abs(x - pisteSki(d)) > DEMI.ski + 1.9 + marge && Math.abs(x - pisteLuge(d)) > 3.7 + marge && Math.abs(x - SIEGES.x) > 3 + marge

export class Montagne {
  readonly groupe = new Group()
  private fond = new Group()
  private image: CanvasTexture | null = null

  constructor(e: Eclairage, arbres: MeshStandardMaterial) {
    // La neige du terrain a ses propres nuances : pas besoin de la couche posée partout ailleurs.
    const neige = e.matiere('terrain', { vertexColors: true, roughness: 0.9 })
    delete neige.defines!.NEIGE
    const sol = new Mesh(terrain(), neige)
    sol.receiveShadow = true
    // La vallée, très large, jusque dans la brume.
    const vallee = new Mesh(new PlaneGeometry(1500, 1100).rotateX(-Math.PI / 2).translate(20, -0.12, 200), e.matiere('terrain', { color: '#e3ebf5', roughness: 1 }))
    this.groupe.add(sol, vallee, this.fond)
    this.semer(arbres)
    this.fond.position.set(20, 0, -40)
  }

  /** Les sapins, rangés par tranches de montagne : celles que l'on ne voit pas ne se dessinent pas. */
  private semer(matiere: MeshStandardMaterial) {
    const forme = souderMatieres(sapinDePiste())
    const [m, q, bas] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0)]
    const tranches: Matrix4[][] = Array.from({ length: 7 }, () => [])
    const planter = (x: number, z: number, t: number, i: number) => {
      const n = z > 0 ? 6 : Math.min(5, Math.floor((-z / (LONG + 20)) * 6))
      tranches[n].push(m.compose(new Vector3(x, hauteur(x, z) - 0.05, z), q.setFromAxisAngle(bas, alea(i) * 6), new Vector3(t, t * (0.95 + alea(i + 5) * 0.35), t)).clone())
    }
    for (let i = 0; i < 430; i++) {
      const d = 5 + alea(i + 17) * (LONG + 12)
      // Serrés au bord des pistes, plus rares au loin.
      const large = i % 3 ? 62 : 110
      const x = 20 + (alea(i + 911) - 0.5) * large
      if (libre(x, d, d < 12 ? 1.4 : 0)) planter(x, -d, 0.85 + alea(i + 77) * 0.95, i)
    }
    // Autour du village, au-delà de là où l'on marche.
    for (let i = 0; i < 90; i++) {
      const cote = i % 3
      const [x, z] = cote === 0 ? [-3 - alea(i) * 26, -2 + alea(i + 50) * 34] : cote === 1 ? [43 + alea(i) * 26, -2 + alea(i + 50) * 34] : [-20 + alea(i) * 80, 52 + alea(i + 50) * 60]
      planter(x, z, 0.9 + alea(i + 8) * 0.9, i + 500)
    }
    // Et dans la vallée, que l'on voit en descendant.
    for (let i = 0; i < 90; i++) planter(-150 + alea(i + 3) * 340, 70 + alea(i + 60) * 170, 1.3 + alea(i + 8) * 1.4, i + 700)
    for (const t of tranches) {
      const o = new InstancedMesh(forme, matiere, t.length)
      t.forEach((x, i) => o.setMatrixAt(i, x))
      o.computeBoundingSphere()
      this.groupe.add(o)
    }
  }

  changerMoment(moment: Moment, brume: string) {
    this.liberer()
    const c = { jour: { neige: '#fbfdff', monts: ['#b9cfe6', '#a3bedb', '#94b1d2'], ombre: '#7f9fc6' }, soir: { neige: '#ffd9cf', monts: ['#c3a3c4', '#b294bb', '#a386b0'], ombre: '#8b729f' }, nuit: { neige: '#8f9bd0', monts: ['#4a5796', '#424e8b', '#3a4680'], ombre: '#2f3a70' } }[moment]
    // Des sommets pointus, blancs du côté du soleil et bleus de l'autre. L'image fait le tour de l'horizon.
    const image = (this.image = imagePeinte(4096, 512, (ctx) => {
      for (let r = 0; r < 3; r++) {
        const n = 13 + r * 4
        const [socle, taille] = [300 + r * 62, 215 - r * 48]
        for (let i = 0; i < n; i++) {
          const l = 4096 / n
          const cx = (i + 0.5 + (alea(i + r * 31) - 0.5) * 0.5) * l
          const h = taille * (0.55 + alea(i * 3 + r * 7) * 0.5)
          const [demi, y] = [l * (0.75 + alea(i + r) * 0.35), socle - h]
          for (const dx of [-4096, 0, 4096]) {
            const x = cx + dx
            if (x + demi < 0 || x - demi > 4096) continue
            const pente = (s: number, fond: number) => {
              ctx.beginPath()
              ctx.moveTo(x, y)
              for (let k = 1; k <= 6; k++) ctx.lineTo(x + (s * demi * k) / 6 + (alea(i + k * 5 + r) - 0.5) * 22, y + ((fond - y) * k) / 6 - alea(i * 2 + k + r * 9) * 16)
              ctx.lineTo(x + s * demi, 512)
              ctx.lineTo(x + s * 14, 512)
              ctx.lineTo(x + s * 20 * alea(i), y + h * 0.6)
              ctx.lineTo(x - s * 16, y + h * 0.3)
              ctx.closePath()
            }
            pente(1, socle + 40)
            ctx.fillStyle = c.monts[r]
            ctx.fill()
            pente(-1, socle + 40)
            ctx.fillStyle = c.neige
            ctx.fill()
            // Quelques rochers, là où la neige ne tient pas.
            ctx.fillStyle = c.ombre
            for (let k = 0; k < 4; k++) {
              const [a, b] = [alea(i * 7 + k + r * 3), alea(i * 5 + k * 3 + r)]
              const [rx, ry] = [x + (a - 0.5) * demi * 0.8 * (0.3 + b * 0.7), y + h * (0.25 + b * 0.6)]
              ctx.globalAlpha = 0.3
              ctx.beginPath()
              ctx.moveTo(rx, ry - 12 - a * 10)
              ctx.lineTo(rx + 6 + b * 5, ry + 12)
              ctx.lineTo(rx - 3 - a * 3, ry + 6)
              ctx.fill()
            }
            ctx.globalAlpha = 1
          }
        }
      }
      // Le pied des montagnes se perd dans la brume.
      const g = ctx.createLinearGradient(0, 255, 0, 400)
      g.addColorStop(0, brume + '00')
      g.addColorStop(1, brume)
      ctx.fillStyle = g
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillRect(0, 255, 4096, 257)
    }))
    const tour = new Mesh(new CylinderGeometry(560, 560, 330, 64, 1, true), new MeshBasicMaterial({ map: image, side: BackSide, transparent: true, depthWrite: false, fog: false }))
    tour.position.y = 118
    // La couture de l'image tombe sur le côté, jamais dans l'axe des pistes.
    tour.rotation.y = Math.PI / 2
    tour.renderOrder = -2
    this.fond.add(tour)
  }

  liberer() {
    for (const o of [...this.fond.children] as Mesh[]) {
      o.geometry.dispose()
      ;(o.material as MeshBasicMaterial).dispose()
      o.removeFromParent()
    }
    this.image?.dispose()
    this.image = null
  }
}
