import { Mesh, MeshStandardMaterial, PlaneGeometry, type CanvasTexture } from 'three'
import { boite } from '../../appartement/decor/formes'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import { jouerApplaudir, jouerCraie, jouerEchange, jouerNote } from '../../ui/bruitages'
import { serie } from '../decor/nature'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { TABLEAU } from './decor'
import type { Ecole } from './ecole'
import { XYLO } from './plan'

/* Les activités de la classe : dessiner à la craie sur le vrai tableau, et le xylophone. */

const [L, H] = [1280, 448]
/** Le dessin reste au tableau tant que l'app est ouverte. */
let ardoise: HTMLCanvasElement | null = null

function fondTableau(ctx: CanvasRenderingContext2D) {
  ctx.globalAlpha = 1
  ctx.fillStyle = '#2d6350'
  ctx.fillRect(0, 0, L, H)
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 60; i++) {
    ctx.globalAlpha = 0.012 + Math.random() * 0.018
    ctx.beginPath()
    ctx.ellipse(Math.random() * L, Math.random() * H, 60 + Math.random() * 130, 16 + Math.random() * 30, Math.random() * 0.8 - 0.4, 0, 7)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
/** Ce que la maîtresse a écrit : un soleil, une maison et la date, sans rien à lire d'important. */
function lecon(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = ctx.fillStyle = '#fdfaf0'
  ctx.lineWidth = 6
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.font = '700 74px "Avenir Next", Nunito, "Comic Sans MS", sans-serif'
  ctx.fillText('1 + 1 = 2', 80, 130)
  ctx.fillStyle = '#ffd86b'
  ctx.fillText('a  e  i  o  u', 80, 260)
  ctx.strokeStyle = '#ffd86b'
  ctx.beginPath()
  ctx.arc(1120, 110, 42, 0, 7)
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698
    ctx.moveTo(1120 + Math.cos(a) * 60, 110 + Math.sin(a) * 60)
    ctx.lineTo(1120 + Math.cos(a) * 84, 110 + Math.sin(a) * 84)
  }
  ctx.stroke()
  ctx.strokeStyle = '#ff9fb8'
  ctx.strokeRect(760, 230, 170, 140)
  ctx.beginPath()
  ctx.moveTo(735, 232)
  ctx.lineTo(845, 130)
  ctx.lineTo(955, 232)
  ctx.stroke()
  ctx.strokeStyle = '#a8dcff'
  ctx.strokeRect(825, 290, 45, 80)
}

export class Tableau {
  readonly mesh: Mesh<PlaneGeometry, MeshStandardMaterial>
  readonly image: CanvasTexture

  constructor() {
    this.image = imagePeinte(L, H, (ctx) => {
      if (ardoise) ctx.drawImage(ardoise, 0, 0)
      else {
        fondTableau(ctx)
        lecon(ctx)
      }
    })
    ardoise = this.image.image as HTMLCanvasElement
    this.mesh = new Mesh(new PlaneGeometry(TABLEAU.l, TABLEAU.h), new MeshStandardMaterial({ map: this.image, roughness: 0.95, emissive: '#ffffff', emissiveMap: this.image, emissiveIntensity: 0.12 }))
    this.mesh.position.set(TABLEAU.x, TABLEAU.y, TABLEAU.z + 0.05)
  }
  get ctx() {
    return ardoise!.getContext('2d')!
  }
  effacer() {
    fondTableau(this.ctx)
    this.image.needsUpdate = true
  }
}

const CRAIES = ['#ffffff', '#ffd84d', '#ff8fb3', '#8fd6ff', '#9be58f', '#ffab6b']

export class Craie implements Partie {
  readonly boutons: Bouton[] = [...CRAIES.map((c, i) => ({ id: c, nom: ['Blanc', 'Jaune', 'Rose', 'Bleu', 'Vert', 'Orange'][i], couleur: c })), { id: 'gomme', nom: 'Effacer', image: 'gomme' as const }]
  private m: Ecole
  private avant: { x: number; y: number } | null = null
  private trace = false

  constructor(m: Ecole) {
    this.m = m
    m.actif = CRAIES[0]
    m.joueur.faire('craie', ['craieBlanche'])
  }
  cadre = (): Cadre => ({ x: TABLEAU.x, y: TABLEAU.y + 0.05, z: TABLEAU.z, haut: 2.9, large: TABLEAU.l + 0.35, pente: 0.42 })
  choisir(id: string) {
    if (id === 'gomme') {
      this.m.tableau.effacer()
      jouerEchange()
    } else this.m.actif = id
  }
  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.avant = null
      return
    }
    const uv = this.m.viser(d.ecran, this.m.tableau.mesh)?.uv
    if (!uv) {
      this.avant = null
      return
    }
    const p = { x: uv.x * L, y: (1 - uv.y) * H }
    const a = this.avant ?? { x: p.x - 0.1, y: p.y }
    const { ctx } = this.m.tableau
    ctx.strokeStyle = this.m.actif ?? '#ffffff'
    ctx.lineCap = 'round'
    ctx.lineWidth = 13
    ctx.globalAlpha = 0.92
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    // Le grain de la craie
    ctx.fillStyle = '#2d6350'
    ctx.globalAlpha = 0.55
    const n = Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 3) + 1
    for (let i = 0; i < n * 2; i++) {
      const k = Math.random()
      ctx.fillRect(a.x + (p.x - a.x) * k + (Math.random() - 0.5) * 13, a.y + (p.y - a.y) * k + (Math.random() - 0.5) * 13, 2, 2)
    }
    ctx.globalAlpha = 1
    this.m.tableau.image.needsUpdate = true
    this.avant = p
    this.trace = true
    jouerCraie()
  }
  image(dt: number) {
    this.m.glisser(TABLEAU.x - TABLEAU.l / 2 - 0.45, 0, 1, Math.PI / 2 + 0.5, dt)
  }
  indice(): Indice | null {
    return this.trace ? null : { de: [TABLEAU.x - 0.6, TABLEAU.y, TABLEAU.z], vers: [TABLEAU.x + 0.9, TABLEAU.y + 0.3, TABLEAU.z] }
  }
  finir() {
    this.m.actif = null
    this.m.placer(TABLEAU.x - 1.3, 1.25)
  }
}

// ---------- Le xylophone ----------
const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]
const LAMES = ['#e8483f', '#f0803c', '#ffc531', '#8fc74a', '#2fb380', '#3a8ee6', '#6f62d8', '#e85d9e']
/** « Frère Jacques » : la lame qui brille montre la note suivante. On peut aussi jouer ce que l'on veut. */
const AIR = [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4, 4, 5, 4, 3, 2, 0, 4, 5, 4, 3, 2, 0, 0, 4, 0, 0, 4, 0]
const X = (i: number) => XYLO.x + (i - 3.5) * 0.215

export function fabriquerXylo(m: Ecole): Mesh<Mesh['geometry'], MeshStandardMaterial>[] {
  return LAMES.map((c, i) => m.objet([boite(0.185, 0.05, 0.62 - i * 0.04, '#ffffff', 0, 0, 0, {}, 0.02), ...[-1, 1].map((s) => boite(0.04, 0.02, 0.04, '#9aa1b0', 0, 0.045, s * (0.24 - i * 0.018), {}, 0.01))], X(i), 0.76, XYLO.z, true, new MeshStandardMaterial({ vertexColors: true, color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.05 })) as Mesh<Mesh['geometry'], MeshStandardMaterial>)
}
export const tableXylo = () => [boite(1.95, 0.08, 0.86, '#e9d3ae', 0, 0.6, 0), boite(1.86, 0.07, 0.1, '#8a5a36', 0, 0.68, -0.17), boite(1.86, 0.07, 0.1, '#8a5a36', 0, 0.68, 0.17), ...serie(4, (i) => boite(0.09, 0.6, 0.09, '#8a5a36', i % 2 ? 0.85 : -0.85, 0, i > 1 ? 0.32 : -0.32))]

export class Xylo implements Partie {
  private m: Ecole
  private rang = 0
  private coups = LAMES.map(() => 0)
  private appuye = -1

  constructor(m: Ecole) {
    this.m = m
    m.joueur.faire('mailloche', ['mailloche'])
  }
  cadre = (): Cadre => ({ x: XYLO.x, y: 0.95, z: XYLO.z, haut: 2.5, large: 2.35, pente: 0.8 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.appuye = -1
      return
    }
    const o = this.m.viser(d.ecran, ...this.m.lames)?.object
    const i = this.m.lames.findIndex((l) => l === o)
    if (i < 0 || i === this.appuye) return
    this.appuye = i
    this.coups[i] = 1
    jouerNote(NOTES[i])
    if (i === AIR[this.rang]) {
      this.rang++
      // « Frère Jacques, frère Jacques » suffit pour la quête.
      if (this.rang === 8) this.m.reussir('xylo')
      if (this.rang === AIR.length) {
        this.rang = 0
        jouerApplaudir()
        this.m.feter({ x: XYLO.x, z: XYLO.z }, 14)
      }
    }
  }
  image(dt: number) {
    const { m } = this
    m.glisser(XYLO.x, 0, XYLO.z - 0.72, 0, dt)
    m.lames.forEach((l, i) => {
      this.coups[i] = Math.max(0, this.coups[i] - dt * 4)
      const appelle = i === AIR[this.rang] ? 0.35 + 0.3 * Math.sin(m.temps * 6) : 0
      l.position.y = 0.76 - this.coups[i] * 0.035
      l.material.emissiveIntensity = 0.05 + appelle + this.coups[i] * 0.6
    })
  }
  indice(): Indice | null {
    return this.rang < 4 ? { de: [X(AIR[this.rang]), 0.82, XYLO.z + 0.12] } : null
  }
  finir() {
    for (const l of this.m.lames) l.material.emissiveIntensity = 0.05
    this.m.placer(XYLO.x, XYLO.z - 0.75)
  }
}
