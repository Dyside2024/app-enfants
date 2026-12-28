import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Shape,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { TypeVoiture } from '../voitures'
import { imageVisage, placer, silhouette, souder, type Place, vernir } from './outils'

/*
 * Les 6 voitures du garage en 3D. L'avant regarde vers les z négatifs, les roues touchent y = 0.
 * L'animal de l'enfant dépasse toujours du toit, face à nous : on le voit pendant toute la course.
 */

const chrome = vernir(new MeshStandardMaterial({ color: '#e8ecf2', metalness: 0.95, roughness: 0.18 }), 2.6)
const noir = new MeshStandardMaterial({ color: '#23242b', roughness: 0.55 })
const pneu = new MeshStandardMaterial({ color: '#1d1d21', roughness: 0.85 })
const verre = vernir(new MeshPhysicalMaterial({ color: '#1d3a58', roughness: 0.06, metalness: 0.2, clearcoat: 1 }), 2)
const blanc = vernir(new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, clearcoat: 1 }), 0.8)
const feuRouge = new MeshBasicMaterial({ color: '#ff3b30' })
const phare = new MeshBasicMaterial({ color: '#fff3b8' })

export interface Voiture3D {
  groupe: Group
  /** La carrosserie seule : elle penche dans les virages, les roues restent au sol. */
  caisse: Group
  /** Où sort la fumée (et le feu du turbo) à l'arrière. */
  echappements: [number, number, number][]
  /** `tour` = angle des roues, `braquage` = roues avant tournées, `temps` pour les gyrophares. */
  animer: (tour: number, braquage: number, temps: number) => void
  peindre: (couleur: string) => void
  liberer: () => void
}

function boite(l: number, h: number, p: number, r = 0.08): BufferGeometry {
  return new RoundedBoxGeometry(l, h, p, 3, Math.min(r, l / 2.01, h / 2.01, p / 2.01))
}

function tube(r: number, longueur: number, r2 = r): BufferGeometry {
  return new CylinderGeometry(r, r2, longueur, 20)
}

const boule = new SphereGeometry(1, 28, 20)

/** Une roue complète (pneu, jante à 5 branches), axe selon x. `cote` = 1 à droite, -1 à gauche. */
function fabriquerRoue(r: number, l: number, cote: number): Group {
  const g = new Group()
  const bord = Math.min(0.09, l * 0.3)
  const gomme = souder([
    placer(new CylinderGeometry(r, r, l - bord * 2, 28, 1), { rz: Math.PI / 2 }),
    placer(new TorusGeometry(r - bord, bord, 10, 28), { ry: Math.PI / 2, x: l / 2 - bord }),
    placer(new TorusGeometry(r - bord, bord, 10, 28), { ry: Math.PI / 2, x: -l / 2 + bord }),
  ])
  const x = cote * (l / 2 - 0.01)
  const jante: BufferGeometry[] = [
    placer(new TorusGeometry(r * 0.62, r * 0.07, 8, 24), { ry: Math.PI / 2, x }),
    placer(tube(r * 0.17, 0.08), { rz: Math.PI / 2, x }),
  ]
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    jante.push(placer(new BoxGeometry(0.05, r * 0.6, r * 0.15), { rx: a, x, y: Math.cos(a) * r * 0.32, z: Math.sin(a) * r * 0.32 }))
  }
  const m1 = new Mesh(gomme, pneu)
  m1.castShadow = true
  g.add(m1, new Mesh(souder(jante), chrome))
  return g
}

/** Range les pièces par matière, pour n'afficher qu'un objet par matière. */
class Atelier {
  private pieces = new Map<Material, BufferGeometry[]>()
  mettre(matiere: Material, geo: BufferGeometry, p: Place = {}): this {
    const liste = this.pieces.get(matiere) ?? []
    liste.push(placer(geo, p))
    this.pieces.set(matiere, liste)
    return this
  }
  /** La même pièce à gauche et à droite. */
  paire(matiere: Material, geo: BufferGeometry, p: Place & { x: number }): this {
    this.mettre(matiere, geo, p)
    return this.mettre(matiere, geo, { ...p, x: -p.x, ry: -(p.ry ?? 0), rz: -(p.rz ?? 0) })
  }
  monter(groupe: Group) {
    for (const [matiere, liste] of this.pieces) {
      const m = new Mesh(souder(liste), matiere)
      m.castShadow = true
      groupe.add(m)
    }
  }
}

interface Plan {
  roues: { x: number; z: number; r: number; l: number; avant: boolean }[]
  pilote: { y: number; z: number; t: number }
  echappements: [number, number, number][]
  gyros?: [number, number, number][]
}

function quatreRoues(x: number, avant: number, arriere: number, r: number, l: number): Plan['roues'] {
  return [-1, 1].flatMap((c) => [
    { x: c * x, z: -avant, r, l, avant: true },
    { x: c * x, z: arriere, r, l, avant: false },
  ])
}

const PLANS: Record<TypeVoiture, (a: Atelier, peinture: Material) => Plan> = {
  course(a, peinture) {
    const profil = (s: Shape) => {
      s.moveTo(-2.05, 0.26)
      s.lineTo(-2.12, 0.86)
      s.quadraticCurveTo(-1.7, 1.02, -1.1, 0.98)
      s.lineTo(0.3, 0.92)
      s.quadraticCurveTo(1.6, 0.84, 2.15, 0.44)
      s.lineTo(2.12, 0.26)
      s.closePath()
    }
    a.mettre(peinture, silhouette(profil, 1.7, 0.16))
    // Ailes rondes au-dessus des roues.
    a.paire(peinture, boule, { x: 0.8, y: 0.72, z: 1.28, t: [0.25, 0.42, 0.78] })
    a.paire(peinture, boule, { x: 0.8, y: 0.66, z: -1.3, t: [0.25, 0.36, 0.76] })
    // Deux bandes blanches de l'avant à l'arrière.
    a.paire(blanc, silhouette(profil, 0.2, 0.03), { x: 0.2, y: 0.018 })
    // Poste de pilotage, pare-brise et appuie-tête.
    a.mettre(noir, boite(1.12, 0.3, 1.25, 0.14), { y: 0.93, z: 0.3 })
    a.mettre(verre, boite(1.2, 0.42, 0.06, 0.03), { y: 1.14, z: -0.42, rx: 0.6 })
    a.mettre(peinture, boule, { y: 0.98, z: 1.05, t: [0.42, 0.26, 0.62] })
    // Aileron.
    a.paire(noir, boite(0.08, 0.42, 0.24, 0.03), { x: 0.66, y: 1.1, z: 1.86 })
    a.mettre(peinture, boite(2.0, 0.09, 0.5, 0.04), { y: 1.34, z: 1.92, rx: -0.14 })
    a.paire(blanc, boite(0.06, 0.26, 0.56, 0.02), { x: 1.0, y: 1.32, z: 1.92 })
    // Arrière : feux, pare-chocs, pots.
    a.paire(feuRouge, boite(0.46, 0.13, 0.08, 0.05), { x: 0.54, y: 0.72, z: 2.09 })
    a.mettre(noir, boite(1.5, 0.22, 0.14, 0.06), { y: 0.38, z: 2.05 })
    a.paire(chrome, tube(0.1, 0.24), { x: 0.4, y: 0.38, z: 2.13, rx: Math.PI / 2 })
    // Avant : phares et lame.
    a.paire(phare, boule, { x: 0.58, y: 0.62, z: -1.86, t: [0.2, 0.09, 0.16] })
    a.mettre(noir, boite(1.7, 0.07, 0.36, 0.03), { y: 0.22, z: -2.08 })
    return { roues: quatreRoues(0.94, 1.3, 1.28, 0.43, 0.36), pilote: { y: 1.52, z: 0.35, t: 1.2 }, echappements: [[-0.4, 0.38, 2.3], [0.4, 0.38, 2.3]] }
  },
  formule(a, peinture) {
    const profil = (s: Shape) => {
      s.moveTo(-1.95, 0.24)
      s.lineTo(-1.95, 0.6)
      s.quadraticCurveTo(-1.2, 1.02, -0.7, 0.9)
      s.lineTo(0.35, 0.8)
      s.lineTo(2.4, 0.42)
      s.lineTo(2.4, 0.24)
      s.closePath()
    }
    a.mettre(peinture, silhouette(profil, 0.78, 0.13))
    a.mettre(blanc, silhouette(profil, 0.2, 0.03), { y: 0.018 })
    // Pontons sur les côtés.
    a.paire(peinture, boite(0.62, 0.46, 1.7, 0.18), { x: 0.56, y: 0.48, z: 0.35 })
    a.paire(noir, boite(0.44, 0.28, 0.1, 0.08), { x: 0.58, y: 0.5, z: -0.5 })
    a.mettre(noir, boite(1.7, 0.07, 2.9, 0.03), { y: 0.22, z: 0.2 })
    // Poste de pilotage et arceau.
    a.mettre(noir, boite(0.62, 0.3, 0.95, 0.12), { y: 0.82, z: 0.1 })
    a.mettre(noir, new TorusGeometry(0.42, 0.045, 10, 24, Math.PI), { y: 1.0, z: 0.05, rx: -Math.PI / 2 })
    a.mettre(noir, tube(0.04, 0.34), { y: 0.94, z: -0.4, rx: 0.5 })
    // Aileron arrière à deux étages.
    a.mettre(peinture, boite(1.9, 0.08, 0.42, 0.03), { y: 1.3, z: 1.98, rx: -0.2 })
    a.mettre(noir, boite(1.8, 0.06, 0.32, 0.03), { y: 1.05, z: 1.98 })
    a.paire(blanc, boite(0.06, 0.66, 0.62, 0.03), { x: 0.95, y: 1.08, z: 1.98 })
    a.mettre(noir, boite(0.1, 0.6, 0.24, 0.03), { y: 0.82, z: 1.95 })
    a.mettre(feuRouge, boite(0.2, 0.2, 0.08, 0.04), { y: 0.5, z: 1.98 })
    // Aileron avant.
    a.mettre(peinture, boite(2.1, 0.07, 0.44, 0.03), { y: 0.24, z: -2.36 })
    a.paire(blanc, boite(0.06, 0.26, 0.56, 0.03), { x: 1.05, y: 0.32, z: -2.34 })
    // Bras de suspension.
    for (const z of [-1.55, -1.25, 1.2, 1.5]) a.mettre(noir, tube(0.035, 2.0), { y: 0.46, z, rz: Math.PI / 2 })
    const roues: Plan['roues'] = [-1, 1].flatMap((c) => [
      { x: c * 1.0, z: -1.42, r: 0.44, l: 0.4, avant: true },
      { x: c * 1.02, z: 1.35, r: 0.5, l: 0.52, avant: false },
    ])
    return { roues, pilote: { y: 1.38, z: 0.15, t: 1.05 }, echappements: [[0, 0.62, 2.1]] }
  },
  jeep(a, peinture) {
    a.mettre(peinture, boite(1.8, 0.62, 3.6, 0.14), { y: 0.98 })
    a.mettre(peinture, boite(1.55, 0.34, 1.25, 0.12), { y: 1.3, z: -1.1 })
    a.mettre(noir, boite(1.9, 0.2, 3.75, 0.08), { y: 0.68 })
    a.mettre(noir, boite(1.4, 0.24, 1.7, 0.08), { y: 1.24, z: 0.5 })
    // Ailes carrées au-dessus des roues.
    for (const z of [-1.18, 1.12]) a.paire(noir, boite(0.44, 0.14, 1.25, 0.06), { x: 0.98, y: 1.2, z })
    // Pare-brise et arceaux.
    a.mettre(verre, boite(1.5, 0.55, 0.07, 0.03), { y: 1.68, z: -0.42, rx: 0.2 })
    for (const z of [-0.36, 1.2]) {
      a.paire(noir, tube(0.055, 1.1), { x: 0.78, y: 1.8, z })
      a.mettre(noir, tube(0.055, 1.6), { y: 2.35, z, rz: Math.PI / 2 })
    }
    a.paire(noir, tube(0.055, 1.6), { x: 0.78, y: 2.35, z: 0.42, rx: Math.PI / 2 })
    // Projecteurs sur l'arceau.
    for (const x of [-0.54, -0.18, 0.18, 0.54]) {
      a.mettre(noir, tube(0.15, 0.14), { x, y: 2.52, z: -0.36, rx: Math.PI / 2 })
      a.mettre(phare, tube(0.12, 0.02), { x, y: 2.52, z: -0.44, rx: Math.PI / 2 })
    }
    // Roue de secours, feux, pare-chocs.
    a.mettre(pneu, new TorusGeometry(0.36, 0.15, 12, 28), { y: 1.14, z: 1.96 })
    a.mettre(chrome, tube(0.26, 0.12), { y: 1.14, z: 1.96, rx: Math.PI / 2 })
    a.paire(feuRouge, boite(0.18, 0.32, 0.08, 0.05), { x: 0.76, y: 1.02, z: 1.81 })
    a.mettre(chrome, boite(1.95, 0.18, 0.2, 0.08), { y: 0.62, z: 1.9 })
    a.mettre(chrome, boite(1.95, 0.18, 0.2, 0.08), { y: 0.66, z: -1.92 })
    a.paire(phare, tube(0.18, 0.08), { x: 0.56, y: 1.12, z: -1.8, rx: Math.PI / 2 })
    return { roues: quatreRoues(0.96, 1.18, 1.12, 0.58, 0.44), pilote: { y: 1.86, z: 0.35, t: 1.2 }, echappements: [[0.62, 0.45, 1.95]] }
  },
  coccinelle(a, peinture) {
    a.mettre(peinture, boule, { y: 0.72, t: [0.9, 0.56, 1.95] })
    a.mettre(peinture, boite(1.7, 0.3, 3.0, 0.14), { y: 0.55 })
    // Le toit bombé : vitres tout autour, calotte peinte au-dessus.
    a.mettre(verre, boule, { y: 1.02, z: 0.15, t: [0.8, 0.82, 1.18] })
    a.mettre(peinture, new SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, 0.85), { y: 1.03, z: 0.15, t: [0.84, 0.86, 1.23] })
    a.mettre(peinture, new TorusGeometry(1, 0.075, 10, 40, Math.PI), { y: 1.02, z: 0.15, t: [0.8, 0.82, 1.1] })
    a.mettre(peinture, new TorusGeometry(1, 0.06, 10, 40, Math.PI), { y: 1.02, z: 0.15, ry: Math.PI / 2, t: [1.18, 0.82, 1] })
    // Ailes toutes rondes.
    for (const z of [-1.18, 1.2]) a.paire(peinture, boule, { x: 0.74, y: 0.66, z, t: [0.28, 0.36, 0.66] })
    // Pois blancs.
    for (const [x, y, z] of [[0.42, 1.1, -1.1], [0.46, 1.06, 1.36], [0.2, 1.0, 1.62]]) a.paire(blanc, boule, { x, y, z, t: [0.13, 0.05, 0.13] })
    a.mettre(noir, boite(0.72, 0.05, 0.05, 0.02), { y: 0.86, z: 1.88 })
    a.mettre(noir, boite(0.72, 0.05, 0.05, 0.02), { y: 0.76, z: 1.92 })
    a.paire(feuRouge, boule, { x: 0.78, y: 0.72, z: 1.76, t: [0.14, 0.17, 0.12] })
    a.paire(phare, boule, { x: 0.72, y: 0.74, z: -1.7, t: 0.19 })
    for (const z of [-1.98, 2.0]) a.mettre(chrome, new CapsuleGeometry(0.08, 1.5, 6, 14), { y: 0.42, z, rz: Math.PI / 2 })
    a.paire(chrome, tube(0.07, 0.24), { x: 0.3, y: 0.3, z: 2.0, rx: Math.PI / 2 })
    return { roues: quatreRoues(0.9, 1.18, 1.2, 0.42, 0.34), pilote: { y: 2.12, z: 0.15, t: 1.15 }, echappements: [[-0.3, 0.3, 2.15], [0.3, 0.3, 2.15]] }
  },
  camion(a, peinture) {
    a.mettre(peinture, boite(1.95, 1.3, 1.35, 0.2), { y: 1.35, z: -1.45 })
    a.mettre(peinture, boite(1.95, 1.2, 2.85, 0.1), { y: 1.25, z: 0.72 })
    a.mettre(noir, boite(1.85, 0.3, 4.1, 0.08), { y: 0.55 })
    // Bandes blanches, rideaux gris des coffres.
    a.mettre(blanc, boite(1.99, 0.17, 4.18, 0.05), { y: 0.88, z: 0.03 })
    for (const z of [0.0, 0.75, 1.5]) a.paire(chrome, boite(0.05, 0.56, 0.62, 0.02), { x: 0.98, y: 1.36, z })
    a.mettre(chrome, boite(1.3, 0.72, 0.05, 0.02), { y: 1.42, z: 2.15 })
    for (let k = 0; k < 4; k++) a.mettre(noir, boite(1.24, 0.02, 0.04, 0.01), { y: 1.18 + k * 0.16, z: 2.18 })
    // Cabine vitrée.
    a.mettre(verre, boite(1.7, 0.56, 0.08, 0.04), { y: 1.62, z: -2.12 })
    a.paire(verre, boite(0.05, 0.5, 0.75, 0.02), { x: 0.97, y: 1.62, z: -1.5 })
    // Grande échelle.
    for (const x of [-0.36, 0.36]) a.mettre(chrome, boite(0.09, 0.12, 3.3, 0.03), { x, y: 2.22, z: 0.75, rx: 0.07 })
    for (let k = 0; k < 9; k++) a.mettre(chrome, tube(0.035, 0.72), { y: 2.33 - k * 0.026, z: -0.7 + k * 0.36, rz: Math.PI / 2 })
    a.mettre(noir, boite(0.6, 0.3, 0.5, 0.08), { y: 1.98, z: 1.7 })
    a.paire(feuRouge, boite(0.2, 0.3, 0.08, 0.05), { x: 0.82, y: 0.98, z: 2.14 })
    a.mettre(chrome, boite(2.05, 0.2, 0.2, 0.08), { y: 0.5, z: 2.14 })
    a.mettre(chrome, boite(2.05, 0.24, 0.2, 0.08), { y: 0.58, z: -2.16 })
    a.paire(phare, boite(0.34, 0.2, 0.08, 0.05), { x: 0.68, y: 0.98, z: -2.13 })
    const roues = [...quatreRoues(0.86, 1.42, 1.5, 0.48, 0.36), { x: -0.86, z: 0.45, r: 0.48, l: 0.36, avant: false }, { x: 0.86, z: 0.45, r: 0.48, l: 0.36, avant: false }]
    return { roues, pilote: { y: 2.62, z: -1.35, t: 1.25 }, echappements: [[0.7, 0.4, 2.3]], gyros: [[-0.72, 2.1, -1.55], [0.72, 2.1, -1.55]] }
  },
  bus(a, peinture) {
    a.mettre(peinture, boite(1.98, 1.72, 4.3, 0.3), { y: 1.38 })
    a.mettre(blanc, boite(1.8, 0.16, 4.0, 0.08), { y: 2.24 })
    a.mettre(blanc, boite(2.01, 0.14, 4.33, 0.06), { y: 1.14 })
    a.mettre(noir, boite(1.9, 0.26, 4.2, 0.08), { y: 0.52 })
    // Fenêtres.
    for (let k = 0; k < 5; k++) a.paire(verre, boite(0.05, 0.56, 0.62, 0.02), { x: 0.98, y: 1.66, z: -1.5 + k * 0.76 })
    a.mettre(verre, boite(1.5, 0.62, 0.06, 0.03), { y: 1.66, z: 2.14 })
    a.mettre(verre, boite(1.65, 0.78, 0.06, 0.03), { y: 1.62, z: -2.14 })
    a.paire(feuRouge, boule, { x: 0.74, y: 0.88, z: 2.12, t: [0.15, 0.15, 0.08] })
    a.paire(phare, boule, { x: 0.7, y: 0.86, z: -2.12, t: [0.18, 0.18, 0.08] })
    for (const z of [-2.14, 2.14]) a.mettre(chrome, boite(1.95, 0.16, 0.16, 0.07), { y: 0.5, z })
    return { roues: quatreRoues(0.86, 1.35, 1.35, 0.46, 0.34), pilote: { y: 2.76, z: -0.7, t: 1.25 }, echappements: [[-0.65, 0.35, 2.3]] }
  },
}

/** `pilote` : adresse de l'image de sa tête (imagePilote, dans personnage/scenes.ts). */
export function fabriquerVoiture(type: TypeVoiture, couleur: string, pilote: string): Voiture3D {
  const groupe = new Group()
  const caisse = new Group()
  groupe.add(caisse)
  const peinture = vernir(new MeshPhysicalMaterial({ color: couleur, roughness: 0.4, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 }))
  const a = new Atelier()
  const plan = PLANS[type](a, peinture)
  a.monter(caisse)

  const roues = plan.roues.map((r) => {
    const support = new Group() // tourne à gauche et à droite
    const roue = fabriquerRoue(r.r, r.l, Math.sign(r.x)) // roule
    support.position.set(r.x, r.r, r.z)
    support.add(roue)
    groupe.add(support)
    return { support, roue, avant: r.avant, r: r.r }
  })

  const visage = imageVisage(pilote)
  const matierePilote = new MeshBasicMaterial({ map: visage, transparent: true, alphaTest: 0.35 })
  const tete = new Mesh(new PlaneGeometry(plan.pilote.t, plan.pilote.t), matierePilote)
  tete.position.set(0, plan.pilote.y, plan.pilote.z)
  tete.castShadow = true
  caisse.add(tete)

  const gyros = (plan.gyros ?? []).map(([x, y, z]) => {
    const m = new Mesh(new CylinderGeometry(0.14, 0.17, 0.22, 16), new MeshBasicMaterial({ color: '#3a8ee6' }))
    m.position.set(x, y, z)
    caisse.add(m)
    return m
  })
  const eteint = new Color('#1d4fa8')
  const allume = new Color('#8fd0ff')

  return {
    groupe,
    caisse,
    echappements: plan.echappements,
    animer(tour, braquage, temps) {
      for (const r of roues) {
        r.roue.rotation.x = -tour / r.r
        if (r.avant) r.support.rotation.y = braquage
      }
      // Le pilote regarde toujours vers nous, même quand la voiture tourne au garage.
      tete.rotation.y = -groupe.rotation.y
      tete.position.y = plan.pilote.y + Math.sin(temps * 9) * 0.02
      gyros.forEach((g, i) => g.material.color.copy(Math.sin(temps * 12 + i * Math.PI) > 0 ? allume : eteint))
    },
    peindre: (c) => void peinture.color.set(c),
    liberer() {
      groupe.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose()
      })
      peinture.dispose()
      matierePilote.dispose()
      visage.dispose()
      for (const g of gyros) g.material.dispose()
    },
  }
}
