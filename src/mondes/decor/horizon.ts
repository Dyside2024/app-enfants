import { BackSide, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, type Texture } from 'three'
import { rangee, tour } from '../../appartement/decor/dehors'
import type { Meteo } from '../../app/meteo'
import { BLANCS, couvrir } from '../../rendu/temps'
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
/** Au bord de la mer : la côte et les Alpes enneigées, de l'autre côté de la baie. */
const COTES: Record<Moment, { neige: string; monts: string[]; collines: string[]; murs: string[] }> = {
  jour: { neige: '#ffffff', monts: ['#a9c3dc', '#8fb0cd', '#7a9fbf'], collines: ['#7fa78a', '#6c9a74'], murs: ['#fff6e6', '#f3dcc0', '#e9c9a8'] },
  soir: { neige: '#ffd9c9', monts: ['#b294b8', '#9a80ac', '#866f9f'], collines: ['#7d6f86', '#6b6078'], murs: ['#ffd98f', '#ffc774', '#ffe3ae'] },
  nuit: { neige: '#8f9bd0', monts: ['#3f4c8c', '#364280', '#2e3973'], collines: ['#232c5e', '#1e2652'], murs: ['#ffd98f', '#ffc774', '#ffe9b8'] },
}
function cote(moment: Moment) {
  const c = COTES[moment]
  // Des bosses qui se referment sur elles-mêmes : l'image fait le tour de l'horizon.
  const crete = (x: number, g: number, fin = 1) => [3, 7, 13, 29, 53, 97].reduce((t, f, i) => t + Math.sin((x / 4096) * Math.PI * 2 * f * fin + g * (i + 1.7)) / (i + 1.4), 0) / 2.4
  return imagePeinte(4096, 256, (ctx) => {
    c.monts.forEach((teinte, r) => {
      const haut = (x: number) => 128 + r * 34 - (crete(x, 2 + r * 3) * 44 + Math.abs(crete(x, 5 + r, 2)) * 20) * (1 - r * 0.2)
      ctx.beginPath()
      ctx.moveTo(0, 256)
      for (let x = 0; x <= 4096; x += 4) ctx.lineTo(x, haut(x))
      ctx.lineTo(4096, 256)
      ctx.fillStyle = teinte
      ctx.fill()
      if (r === 2) return
      // La neige : tout en haut, avec des langues qui descendent.
      ctx.beginPath()
      for (let x = 0; x <= 4096; x += 4) ctx.lineTo(x, haut(x))
      for (let x = 4096; x >= 0; x -= 8) ctx.lineTo(x, Math.max(haut(x), 118 + r * 24 + alea(x + r) * 22))
      ctx.fillStyle = c.neige
      ctx.fill()
    })
    c.collines.forEach((teinte, r) => {
      ctx.beginPath()
      ctx.moveTo(0, 256)
      for (let x = 0; x <= 4096; x += 6) ctx.lineTo(x, 220 + r * 14 - crete(x, 9 + r * 4) * 11)
      ctx.lineTo(4096, 256)
      ctx.fillStyle = teinte
      ctx.fill()
    })
    for (let i = 0; i < 620; i++) {
      ctx.fillStyle = c.murs[i % 3]
      ctx.fillRect(alea(i) * 4096, 226 + alea(i + 700) * 26, 3 + alea(i + 5) * 4, 2.5 + alea(i + 8) * 3)
    }
  })
}

/** Pour tous les moments sauf le jour, le décor lointain n'est pas éclairé : sa couleur suffit. */
export class Horizon {
  readonly groupe = new Group()
  private sorte: 'paris' | 'campagne' | 'mer' | 'large'
  private images: Texture[] = []
  private nuages: Mesh | null = null

  private meteo: Meteo
  constructor(sorte: 'paris' | 'campagne' | 'mer' | 'large', x: number, z: number, meteo: Meteo = 'soleil') {
    this.meteo = meteo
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
      const [haut, milieu, bas] = CIELS[moment].map((c) => couvrir(c, this.meteo, moment))
      ;([[0, haut], [0.32, milieu], [0.5, bas], [1, bas]] as const).forEach(([k, c]) => g.addColorStop(k, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 4, 512)
    }))
    const dome = new Mesh(new SphereGeometry(170, 32, 24), new MeshBasicMaterial({ map: ciel, side: BackSide, fog: false, depthWrite: false }))
    dome.renderOrder = -5
    this.groupe.add(dome)

    const nuees = this.garder(imagePeinte(2048, 256, (ctx) => {
      if (moment === 'nuit' && this.meteo === 'soleil') {
        ctx.fillStyle = '#fff4cf'
        for (let i = 0; i < 150; i++) ctx.fillRect(alea(i) * 2048, alea(i + 300) * 250, 2.4, 2.4)
        return
      }
      ctx.fillStyle = this.meteo === 'pluie' ? { jour: '#8794a2', soir: '#75697f', nuit: '#171c38' }[moment] : { jour: '#ffffff', soir: '#ffe0cc', nuit: '#5d68ac' }[moment]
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

    // La pleine mer : rien que le ciel. Les falaises de Dieppe sont dans son décor.
    if (this.sorte === 'large') return
    if (this.sorte === 'mer') {
      const alpes = new Mesh(new CylinderGeometry(140, 140, 20, 72, 1, true), new MeshBasicMaterial({ map: this.garder(cote(moment)), side: BackSide, transparent: true, depthWrite: false, fog: false }))
      alpes.position.y = 9.6
      alpes.renderOrder = -2
      this.groupe.add(alpes)
      return
    }
    if (this.sorte === 'paris') {
      const eiffel = new Mesh(new PlaneGeometry(17, 34), new MeshBasicMaterial({ map: this.garder(tour(moment)), transparent: true, depthWrite: false, fog: false }))
      eiffel.position.set(-14, 16.5, -78)
      eiffel.renderOrder = -3
      this.groupe.add(eiffel)
      for (const [rang, rayon, haut, ordre] of [[1, 72, 15, -2], [2, 58, 12, -1]] as const) {
        const t = this.garder(rangee(moment, rang, this.meteo))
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
    const teintes = this.meteo === 'neige' ? COLLINES[moment].map((c) => '#' + new Color(c).lerp(new Color(BLANCS[moment]), 0.85).getHexString()) : COLLINES[moment]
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
