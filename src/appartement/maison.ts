import { AdditiveBlending, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, type Scene } from 'three'
import type { Moment } from '../app/moment'
import { imageHalo } from '../modules/jeux/scene3d/base'
import { souder } from '../modules/jeux/course3d/outils'
import { jouerInterrupteur, jouerClapotis, jouerNote, jouerPop, jouerSonnette } from '../ui/bruitages'
import { boite } from './decor/formes'
import type { Famille } from './famille/famille'
import type { Chose } from './jouets/jouets'
import { boule, capsule, perle, rouleau, serie } from './personnages/formes'
import type { PieceId } from './plan'

/*
 * La maison réagit : on touche une lampe, la télé, le frigo, un robinet, la clochette ou un miroir.
 * Rien ne se casse et tout se remet en place tout seul.
 */

/** Les lampes de chaque pièce : en toucher une allume ou éteint toute la pièce. */
const LAMPES: [piece: PieceId, x: number, y: number, z: number, devant: [number, number]][] = [
  ['sejour', 0.48, 1.62, 6.62, [1.15, 6.1]], ['cuisine', 9.2, 1.78, 3, [8.1, 3]], ['enfants', 9.55, 1.7, 5.5, [10.1, 5.6]], ['entree', 5.7, 1.78, 8, [5.7, 8.5]], ['couloir', 9.6, 1.78, 10.6, [10.1, 10.6]],
  ['wc', 13.8, 1.78, 9.65, [12.4, 9.85]], ['bain', 13.8, 1.78, 13, [13.4, 13]], ['parents', 9.78, 0.72, 16.97, [10.45, 16.8]], ['parents', 9.78, 0.72, 19.72, [10.45, 20.1]],
]
const ROBINETS: { id: string; x: number; z: number; bas: number; haut: number; devant: [number, number] }[] = [
  { id: 'evier', x: 6.24, z: 2.41, bas: 0.94, haut: 1.24, devant: [7.25, 2.4] },
  { id: 'lavabo', x: 12.55, z: 11.46, bas: 0.86, haut: 1.03, devant: [12.5, 12.2] },
]
const [L, H] = [160, 88]

/** Celles que l'on voit bien : la lampe de la cuisine est cachée par son mur, et la guirlande des enfants se voit de côté. */
export const LAMPES_VISIBLES = [0, 3, 4, 5, 6, 7, 8].map((i) => ({ id: 'lampe' + i, piece: LAMPES[i][0] }))

export class Maison {
  private halos: { piece: PieceId; halo: Sprite }[]
  private reglees = new Map<PieceId, boolean>()
  private moment: Moment = 'jour'
  private ecran: Mesh<PlaneGeometry, MeshBasicMaterial>
  private dessin: CanvasRenderingContext2D
  private tele = false
  private image12 = 0
  private air = 0
  private temps = 0
  private porte = new Group()
  private dedans: Mesh
  private ouvert = 0
  private frigo = 0
  private eaux: { corps: Mesh; reste: number }[]
  private clochette: Mesh
  private tinte = 0
  private famille: Famille
  private changee: () => void
  private miroir: () => void

  constructor(scene: Scene, famille: Famille, changee: () => void, miroir: () => void) {
    this.famille = famille
    this.changee = changee
    this.miroir = miroir
    const halo = imageHalo()
    this.halos = LAMPES.map(([piece, x, y, z]) => {
      const s = new Sprite(new SpriteMaterial({ map: halo, color: '#ffc76b', blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.75 }))
      s.position.set(x, y, z)
      s.scale.setScalar(piece === 'enfants' ? 0.01 : 1.9)
      s.visible = false
      scene.add(s)
      return { piece, halo: s }
    })

    // La télé : un petit dessin animé peint à mesure.
    const toile = document.createElement('canvas')
    toile.width = L
    toile.height = H
    this.dessin = toile.getContext('2d')!
    const t = new CanvasTexture(toile)
    t.colorSpace = SRGBColorSpace
    this.ecran = new Mesh(new PlaneGeometry(2, 1.05), new MeshBasicMaterial({ map: t }))
    this.ecran.position.set(0.205, 1.36, 4.25)
    this.ecran.rotation.y = Math.PI / 2
    this.ecran.visible = false

    // Le frigo : une porte qui s'ouvre, et ce qu'il y a dedans.
    const matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
    const battant = new Mesh(souder([boite(0.05, 1.12, 1.0, '#5d626d', 0, 0, 0.5, {}, 0.02), boite(0.03, 1.04, 0.92, '#eef3f6', 0.03, 0.04, 0.5, {}, 0.01), boite(0.04, 0.5, 0.035, '#c3c8d0', -0.045, 0.25, 0.88, {}, 0.012), ...[0.2, 0.55].flatMap((y) => [boite(0.09, 0.04, 0.8, '#cfe3ec', 0.07, y, 0.5, {}, 0.01), ...serie(3, (i) => capsule(['#ffffff', '#f2a93c', '#8fcf6a'][(i + (y > 0.3 ? 1 : 0)) % 3], 0.045, 0.1, { x: 0.08, y: y + 0.13, z: 0.25 + i * 0.23 }))])]), matiere)
    this.porte.add(battant)
    this.porte.position.set(8.42, 0.6, 5.43)
    this.dedans = new Mesh(
      souder([
        boite(0.012, 1.08, 0.98, '#f4fbff', 8.435, 0.62, 5.925, {}, 0.004), ...[0.72, 0.98, 1.24, 1.5].map((y) => boite(0.05, 0.02, 0.94, '#bcd8e6', 8.41, y, 5.925, {}, 0.004)),
        ...serie(4, (i) => boule(['#e8483f', '#8fbf4d', '#f2a93c', '#e8483f'][i], 8.38, 0.81, 5.6 + i * 0.2, 0.065)), boite(0.07, 0.12, 0.26, '#f8a8c4', 8.385, 1, 5.68, {}, 0.02), perle('#e8483f', 8.36, 1.14, 5.68, 0.035),
        rouleau('#ffffff', 0.05, 0.05, 0.17, { x: 8.385, y: 1.085, z: 6.0 }), rouleau('#3a8ee6', 0.052, 0.052, 0.05, { x: 8.385, y: 1.08, z: 6.0 }), rouleau('#f2c14e', 0.045, 0.05, 0.16, { x: 8.385, y: 1.08, z: 6.2 }), boite(0.07, 0.1, 0.2, '#f7dc6f', 8.385, 1.26, 5.65, { ry: 0.2 }, 0.012), boule('#7fb04a', 8.385, 1.34, 6.0, [0.05, 0.09, 0.09]), boule('#f0803c', 8.385, 1.31, 6.22, [0.04, 0.05, 0.1]),
      ]),
      new MeshBasicMaterial({ vertexColors: true }),
    )
    this.porte.visible = this.dedans.visible = false

    const eau = new MeshStandardMaterial({ color: '#9fdcf5', emissive: '#5fb8e0', emissiveIntensity: 0.3, transparent: true, opacity: 0.8, roughness: 0.1 })
    this.eaux = ROBINETS.map((r) => {
      const corps = new Mesh(new CylinderGeometry(0.02, 0.028, r.haut - r.bas, 10), eau)
      corps.position.set(r.x, (r.haut + r.bas) / 2, r.z)
      corps.visible = false
      return { corps, reste: 0 }
    })
    this.clochette = new Mesh(souder([boule('#f2c14e', 0, 0.05, 0, [0.12, 0.1, 0.12]), rouleau('#d9a63a', 0.14, 0.14, 0.025, { y: 0.012 }), perle('#fff0c0', 0, 0.155, 0, 0.025)]), matiere)
    this.clochette.position.set(6.42, 0.58, 11.02)
    scene.add(this.ecran, this.porte, this.dedans, ...this.eaux.map((e) => e.corps), this.clochette)
  }

  /** La pièce est-elle allumée ? Sans y toucher : oui le soir et la nuit, non le jour. */
  allumee(p: PieceId | null) {
    return (p && this.reglees.get(p)) ?? this.moment !== 'jour'
  }

  changerMoment(m: Moment) {
    if (m === this.moment) return
    this.moment = m
    this.reglees.clear()
  }

  get choses(): Chose[] {
    const p = ([x, z]: readonly [number, number]) => ({ x, z })
    return [
      ...LAMPES.map(([piece, x, y, z, d], i) => ({ id: 'lampe' + i, x, y, z, devant: p(d), allume: () => this.allumee(piece), agir: () => this.basculer(piece) })),
      { id: 'tele', x: 0.2, y: 1.3, z: 4.25, devant: { x: 1.5, z: 4.25 }, allume: () => this.tele, agir: () => this.regarderTele(!this.tele) },
      { id: 'frigo', x: 8.42, y: 1.1, z: 5.92, devant: { x: 7.7, z: 6.1 }, agir: () => this.ouvrirFrigo() },
      ...ROBINETS.map((r, i) => ({ id: r.id, x: r.x, y: r.haut, z: r.z, devant: p(r.devant), agir: () => this.couler(i) })),
      { id: 'clochette', x: 6.42, y: 0.65, z: 11.02, devant: { x: 6.3, z: 10.35 }, agir: () => this.tinter() },
      { id: 'miroirBain', x: 12.55, y: 1.65, z: 11.2, devant: { x: 12.5, z: 12.2 }, agir: this.miroir },
      { id: 'miroirParents', x: 12.6, y: 1.05, z: 15.88, devant: { x: 12.6, z: 16.5 }, agir: this.miroir },
    ]
  }

  private basculer(piece: PieceId) {
    this.reglees.set(piece, !this.allumee(piece))
    jouerInterrupteur()
    this.changee()
  }

  private regarderTele(oui: boolean) {
    this.tele = oui
    this.air = 0
    jouerInterrupteur()
  }

  private ouvrirFrigo() {
    this.frigo = this.frigo > 0.6 ? 0.01 : 6
    jouerPop()
  }

  private couler(i: number) {
    const e = this.eaux[i]
    e.reste = e.reste > 0 ? 0 : 5
    if (e.reste) jouerClapotis()
  }

  private tinter() {
    this.tinte = 1
    jouerSonnette()
    // Alma accourt : elle est curieuse.
    this.famille.almaCourt({ x: 5.9, z: 10.2 })
  }

  image(dt: number, piece: PieceId | null) {
    this.temps += dt
    for (const h of this.halos) h.halo.visible = this.moment === 'jour' && this.allumee(h.piece) && h.piece === piece

    // Les parents allument aussi la télé, le soir.
    const allumee = this.tele || this.famille.habitants.some((h) => h.etat === 'fait' && h.activite?.geste === 'regarder')
    this.ecran.visible = allumee && piece !== null && ['sejour', 'cuisine', 'entree'].includes(piece)
    if (this.ecran.visible) {
      this.image12 -= dt
      if (this.image12 < 0) {
        this.image12 = 1 / 12
        this.peindre()
      }
      this.air -= dt
      if (this.tele && this.air < 0 && piece === 'sejour') {
        const notes = [523, 659, 784, 659, 880, 784, 659, 587]
        const n = Math.floor(this.temps * 1.6) % notes.length
        this.air = 0.62
        jouerNote(notes[n] / 2)
      }
    }

    this.frigo = Math.max(0, this.frigo - dt)
    this.ouvert += ((this.frigo > 0.02 ? 1 : 0) - this.ouvert) * Math.min(1, dt * 6)
    this.porte.visible = this.dedans.visible = this.ouvert > 0.015
    this.porte.rotation.y = -this.ouvert * 1.75

    for (const e of this.eaux) {
      const avant = e.reste
      e.reste = Math.max(0, e.reste - dt)
      e.corps.visible = e.reste > 0
      e.corps.scale.x = 1 + Math.sin(this.temps * 30) * 0.12
      if (e.reste > 0.5 && Math.floor(avant / 1.2) !== Math.floor(e.reste / 1.2)) jouerClapotis()
    }
    this.tinte = Math.max(0, this.tinte - dt)
    this.clochette.rotation.z = Math.sin(this.temps * 38) * 0.22 * this.tinte
  }

  /** Un escargot traverse la colline, un poisson saute, le soleil sourit. */
  private peindre() {
    const c = this.dessin
    const t = this.temps
    const rond = (x: number, y: number, rx: number, ry: number, couleur: string) => {
      c.fillStyle = couleur
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, 7)
      c.fill()
    }
    c.fillStyle = '#8fd8f7'
    c.fillRect(0, 0, L, H)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.5
      rond(128 + Math.cos(a) * 19, 20 + Math.sin(a) * 19, 3, 3, '#ffd23f')
    }
    rond(128, 20, 14, 14, '#ffd23f')
    rond(123, 18, 2, 2.5, '#5a3a1a')
    rond(133, 18, 2, 2.5, '#5a3a1a')
    c.strokeStyle = '#5a3a1a'
    c.lineWidth = 2
    c.beginPath()
    c.arc(128, 21, 6, 0.4, 2.7)
    c.stroke()
    for (const [x, y] of [[20, 16], [74, 26]]) for (const [d, r] of [[0, 8], [-9, 5], [9, 6]]) rond(((x + d + t * 5) % 190) - 15, y, r * 1.3, r, '#ffffff')
    rond(40, 96, 74, 40, '#7fc65f')
    rond(134, 100, 62, 36, '#69b34e')
    // La mare, et le poisson qui saute
    rond(122, 80, 24, 6, '#3fa3dc')
    const s = (t % 2.6) / 1.1
    if (s < 1) {
      const [x, y] = [108 + s * 28, 80 - Math.sin(s * Math.PI) * 34]
      rond(x, y, 7, 4.5, '#ff7f50')
      rond(x - 8, y, 3.5, 4.5, '#ff9e78')
      rond(x + 4, y - 1, 1.3, 1.3, '#23232b')
    }
    // L'escargot
    const x = ((t * 11) % 200) - 20
    const y = 66 + Math.cos((x - 40) / 40) * -6 + Math.max(0, (x - 70) * 0.05)
    const pli = Math.sin(t * 5) * 1.5
    rond(x, y + 6, 14 + pli, 4, '#f3c98b')
    rond(x + 13 + pli, y, 4.5, 6, '#f3c98b')
    c.strokeStyle = '#f3c98b'
    for (const d of [-2, 3]) {
      c.beginPath()
      c.moveTo(x + 13 + pli + d, y - 4)
      c.lineTo(x + 15 + pli + d * 1.6, y - 12)
      c.stroke()
      rond(x + 15 + pli + d * 1.6, y - 13, 1.8, 1.8, '#23232b')
    }
    rond(x - 2, y - 3, 10, 10, '#e8483f')
    c.strokeStyle = '#ffd9b0'
    c.lineWidth = 2.5
    c.beginPath()
    for (let a = 0; a < 10; a += 0.4) c.lineTo(x - 2 + Math.cos(a) * a * 0.8, y - 3 + Math.sin(a) * a * 0.8)
    c.stroke()
    this.ecran.material.map!.needsUpdate = true
  }
}
