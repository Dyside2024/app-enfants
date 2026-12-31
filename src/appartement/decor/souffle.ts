import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, type Scene } from 'three'
import type { Moment } from '../../app/moment'
import type { Eclairage } from '../../rendu/eclairage'
import { habiller } from '../../rendu/matieres'
import { imagePeinte, piece } from '../../modules/jeux/course3d/outils'
import { ACCROCHES, MURS, type PieceId } from '../plan'

/* Ce qui rend les pièces vivantes sans que personne n'y touche : la lumière des fenêtres au sol, la poussière dorée, les rideaux qui respirent. */

/** Les fenêtres du fond : c'est par elles que la lumière entre. */
const FENETRES = MURS.filter((m) => m.sens === 'couche' && m.en === 0).flatMap((m) => (m.trous ?? []).filter((t) => t.sorte === 'fenetre'))
/** La longueur de la tache de lumière, et de combien elle part vers la droite. */
const [LONGUEUR, BIAIS] = [3.1, 0.75]
const POUSSIERES = 90

const MOMENTS: Record<Moment, { couleur: string; tache: number; rayon: number; poussiere: number }> = {
  jour: { couleur: '#ffe9c4', tache: 0.24, rayon: 0.036, poussiere: 0.5 },
  soir: { couleur: '#ff9a55', tache: 0.32, rayon: 0.05, poussiere: 0.5 },
  nuit: { couleur: '#8fa6ff', tache: 0.16, rayon: 0.03, poussiere: 0.12 },
}

/** Les carreaux de la fenêtre, flous, qui s'effacent en avançant dans la pièce. */
export const imageCarreaux = () =>
  imagePeinte(256, 256, (ctx) => {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, 256, 256)
    for (let j = 9; j > 0; j--) {
      const g = ctx.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, '#ffffff26')
      g.addColorStop(0.55, '#ffffff1c')
      g.addColorStop(1, '#ffffff00')
      ctx.fillStyle = g
      for (let k = 0; k < 3; k++) {
        ctx.beginPath()
        ctx.roundRect(7 + k * 84 + j, 4 + j * 1.4, 74 - j * 2, 250 - j * 3, 8)
        ctx.fill()
      }
    }
  })
/** Un faisceau : plus fort près de la vitre, fondu sur les bords. */
const imageFaisceau = () =>
  imagePeinte(64, 128, (ctx) => {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, 64, 128)
    for (let x = 0; x < 64; x++) {
      const bord = Math.sin((Math.PI * (x + 0.5)) / 64) ** 0.8
      const g = ctx.createLinearGradient(0, 0, 0, 128)
      const c = (v: number) => `rgb(${Math.round(255 * v)},${Math.round(255 * v)},${Math.round(255 * v)})`
      g.addColorStop(0, c(bord))
      g.addColorStop(1, c(0))
      ctx.fillStyle = g
      ctx.fillRect(x, 0, 1, 128)
    }
  })

/** Un quadrilatère : deux coins en haut (vers la fenêtre), deux en bas. */
export function nappe(liste: [x0: number, y0: number, z0: number, x1: number, dx: number, y1: number, z1: number][]): BufferGeometry {
  const g = new BufferGeometry()
  const pos: number[] = []
  const uv: number[] = []
  for (const [x0, y0, z0, x1, dx, y1, z1] of liste) {
    const [a, b, c, d] = [[x0, y0, z0], [x1, y0, z0], [x1 + dx, y1, z1], [x0 + dx, y1, z1]]
    pos.push(...a, ...d, ...c, ...a, ...c, ...b)
    uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1)
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  return g
}

interface Pan {
  objet: Mesh
  repos: Float32Array
  phase: number
}

export class Souffle {
  private tache = new MeshBasicMaterial({ map: imageCarreaux(), blending: AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: DoubleSide })
  private rayon = new MeshBasicMaterial({ map: imageFaisceau(), blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide })
  private grains = new PointsMaterial({ size: 0.035, transparent: true, depthWrite: false, blending: AdditiveBlending })
  private nuee: Points
  private faisceaux: Mesh
  private pans: Pan[] = []

  constructor(scene: Scene, e: Eclairage) {
    const sol = new Mesh(nappe(FENETRES.map((f) => [f.de, 0.046, 0.16, f.a, BIAIS, 0.046, LONGUEUR])), this.tache)
    const faisceaux = (this.faisceaux = new Mesh(nappe(FENETRES.flatMap((f) => [0, 0.45].map((h): [number, number, number, number, number, number, number] => [f.de, 2.1 - h, 0.1, f.a, BIAIS, 0.06, LONGUEUR - h * 1.6]))), this.rayon))
    const pos = new Float32Array(POUSSIERES * 3)
    this.nuee = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)), this.grains)
    this.nuee.frustumCulled = false
    // Rien de tout cela ne doit cacher ni assombrir un personnage.
    for (const o of [sol, faisceaux, this.nuee]) {
      o.renderOrder = 1
      o.userData.sansOmbre = true
    }
    scene.add(sol, faisceaux, this.nuee)

    const tissu = e.matiere('objet', { vertexColors: true, roughness: 0.95, side: DoubleSide })
    for (const a of ACCROCHES) {
      const couleur = { rideaux: '#eadcc3', rideauxEnfants: '#f4c56a' }[a.forme]
      if (!couleur) continue
      for (const c of [-1, 1]) {
        const g = new PlaneGeometry(0.5, 1.74, 28, 7)
        const p = g.getAttribute('position')
        // Des plis serrés en haut, qui s'ouvrent vers le bas.
        for (let i = 0; i < p.count; i++) {
          const [x, bas] = [p.getX(i), 0.5 - p.getY(i) / 1.74]
          p.setXYZ(i, x * (0.86 + bas * 0.22), p.getY(i), Math.sin(x * 62) * (0.03 + bas * 0.022))
        }
        const habit = habiller(piece(g, couleur), 'toile')
        habit.computeVertexNormals()
        lisser(habit)
        const objet = new Mesh(habit, tissu)
        objet.position.set(a.x + c * (a.largeur / 2 + 0.13), 1.42, 0.27)
        objet.receiveShadow = true
        scene.add(objet)
        this.pans.push({ objet, repos: Float32Array.from(habit.getAttribute('position').array), phase: a.x + c })
      }
    }
    this.semer(0)
  }

  /** `voile` : ce que le ciel couvert laisse passer, de 0 à 1. */
  changerMoment(moment: Moment, voile = 1) {
    const m = MOMENTS[moment]
    const c = new Color(m.couleur)
    this.tache.color.copy(c).multiplyScalar(m.tache * voile)
    this.rayon.color.copy(c).multiplyScalar(m.rayon * voile)
    this.grains.color.copy(c)
    this.grains.opacity = m.poussiere * voile
  }

  /** L'appareil peine : on garde la lumière au sol et les rideaux, on enlève le reste. */
  alleger() {
    this.faisceaux.visible = this.nuee.visible = false
  }

  /** La poussière dérive dans la lumière, sans jamais en sortir : aucune mémoire à garder. */
  private semer(t: number) {
    const p = this.nuee.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const f = FENETRES[i % FENETRES.length]
      const [a, b, c] = [(i * 0.618) % 1, (i * 0.755 + t * (0.008 + (i % 5) * 0.002)) % 1, (i * 0.57) % 1]
      const loin = 1 - b
      const z = 0.3 + c * (LONGUEUR - 0.9) * (0.45 + 0.55 * b)
      p.setXYZ(i, f.de + a * (f.a - f.de) + (z / LONGUEUR) * BIAIS + Math.sin(t * 0.35 + i) * 0.1, 0.1 + loin * 1.9 * (1 - z / (LONGUEUR + 0.6)), z + Math.cos(t * 0.27 + i * 2) * 0.08)
    }
    p.needsUpdate = true
  }

  image(t: number, ou: PieceId | null) {
    // Loin des fenêtres, on ne voit rien de tout cela.
    if (ou !== 'sejour' && ou !== 'cuisine' && ou !== 'enfants') return
    this.semer(t)
    for (const pan of this.pans) this.respirer(pan, t)
  }

  private respirer(pan: Pan, t: number) {
    const p = pan.objet.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [pan.repos[i * 3], pan.repos[i * 3 + 1], pan.repos[i * 3 + 2]]
      const bas = 0.5 - y / 1.74
      const souffle = bas * bas * (0.55 + 0.45 * Math.sin(t * 0.31 + pan.phase))
      p.setXYZ(i, x + Math.sin(t * 0.9 + pan.phase + bas * 2) * 0.03 * souffle, y, z + (0.05 + Math.sin(t * 1.15 + pan.phase + x * 5 - bas * 1.6) * 0.05) * souffle)
    }
    p.needsUpdate = true
  }
}

/** Les normales des points qui se touchent sont mises en commun : les plis sont ronds, pas en facettes. */
function lisser(g: BufferGeometry) {
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')]
  const tas = new Map<string, [number, number, number]>()
  const cle = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)}`
  for (let i = 0; i < p.count; i++) {
    const s = tas.get(cle(i)) ?? [0, 0, 0]
    tas.set(cle(i), [s[0] + n.getX(i), s[1] + n.getY(i), s[2] + n.getZ(i)])
  }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = tas.get(cle(i))!
    const l = Math.hypot(x, y, z) || 1
    n.setXYZ(i, x / l, y / l, z / l)
  }
}
