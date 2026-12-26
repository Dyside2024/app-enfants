import { Group, Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import type { Personnage } from '../../appartement/famille/pantin'
import { anneau, boule, capsule, cone, deux, perle, rouleau, serie, type Pieces } from '../../appartement/personnages/formes'
import { en } from '../../appartement/personnages/soin'
import { souderMatieres } from '../../rendu/matieres'
import { clair, fonce } from '../../personnage/dessin'

/*
 * Un poney articulé : il marche, trotte, galope, broute et mange dans la main. Même mode d'emploi qu'un personnage
 * (`Personnage`). Il regarde vers les z positifs, les sabots en y = 0 ; le cavalier s'assoit à la hauteur `DOS`.
 */

export interface Robe {
  poil: string
  crin: string
  nez: string
  /** Des chaussettes blanches. */
  balzanes?: boolean
  /** Des taches : [x, y, z, taille]. */
  taches?: { couleur: string; ou: [number, number, number, number][] }
  /** Des taches blanches sur la tête, comme Rosyla. */
  tete?: 'liste' | 'rosyla'
}

export const ROBES: Record<string, Robe> = {
  // Rosyla, l'amie de Chloé dans « Au revoir, Rosyla » : toute noire, avec des taches blanches sur la tête.
  rosyla: { poil: '#2e2b38', crin: '#17151d', nez: '#4a4656', tete: 'rosyla' },
  caramel: { poil: '#c07a3e', crin: '#f0d9a0', nez: '#e3b48a', tete: 'liste', balzanes: true },
  flocon: { poil: '#e9e6e0', crin: '#b9b6b8', nez: '#a59a9b', taches: { couleur: '#cfcbc8', ou: [[0.36, 1.1, -0.3, 0.16], [-0.36, 1.0, -0.1, 0.18], [0.35, 0.95, 0.15, 0.13], [-0.34, 1.15, -0.5, 0.14]] } },
  biscuit: { poil: '#f4ece0', crin: '#7d4d2c', nez: '#e0b8a0', taches: { couleur: '#a5673a', ou: [[0.3, 1.1, -0.42, 0.3], [-0.32, 1.02, 0.05, 0.3], [0.32, 1.0, 0.42, 0.2], [-0.24, 1.18, -0.6, 0.24]] } },
  cerise: { poil: '#a24d2b', crin: '#c9784a', nez: '#d9a184', tete: 'liste' },
  perle: { poil: '#a9adb8', crin: '#f2f2f4', nez: '#7f838f', balzanes: true, taches: { couleur: '#c3c7d0', ou: [[0.35, 1.05, -0.35, 0.17], [-0.35, 1.1, -0.2, 0.17], [0.34, 0.95, 0.2, 0.13], [-0.34, 0.95, 0.3, 0.13]] } },
  noisette: { poil: '#7b4a2c', crin: '#251813', nez: '#3b2820', balzanes: true },
}

const souder = (p: Pieces) => souderMatieres(p, 'pelage')

/** Hauteur du dos, où l'on s'assoit. */
export const DOS = 1.2
const ECHELLE = 0.86

export class Poney implements Personnage {
  readonly groupe = new Group()
  readonly assise = 0
  readonly hauteur = 1.75
  regard = 0
  /** De 0 (tête haute) à 1 (il broute). */
  private baisse = 0
  private voulu = 0
  private geste = ''
  private corps = new Group()
  private encolure = new Group()
  private tete = new Group()
  private queue: Mesh
  private yeux: Mesh
  private cuisses: Group[] = []
  private canons: Mesh[] = []
  private matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
  private selle: Mesh
  private parure: Mesh[] = []
  private decalage = Math.random() * 9
  /** Un petit coup de langue ou de mâchoire quand il mange. */
  private mache = 0

  constructor(robe: Robe) {
    const { poil: p, crin: c, nez } = robe
    const ombre = fonce(p, 0.07)
    const montrer = (g: Pieces | BufferGeometry, parent: Group, x = 0, y = 0, z = 0) => {
      const o = new Mesh(Array.isArray(g) ? souder(g) : g, this.matiere)
      o.position.set(x, y, z)
      o.receiveShadow = true
      parent.add(o)
      return o
    }
    this.groupe.add(this.corps)
    this.groupe.scale.setScalar(ECHELLE)
    montrer([
      boule(p, 0, 1.02, 0, [0.37, 0.37, 0.66]), boule(p, 0, 1.06, -0.45, [0.365, 0.38, 0.38]), boule(p, 0, 1.03, 0.42, [0.34, 0.38, 0.34]), boule(clair(p, 0.08), 0, 0.88, 0.02, [0.32, 0.3, 0.56]),
      ...(robe.taches?.ou ?? []).map(([x, y, z, t]) => boule(robe.taches!.couleur, x * 0.93, y, z, [0.09, t, t * 1.15])),
    ], this.corps)

    // L'encolure, la crinière et la tête
    this.corps.add(this.encolure)
    this.encolure.position.set(0, 1.12, 0.52)
    montrer([
      rouleau(p, 0.165, 0.29, 0.74, { y: 0.28, z: 0.19, rx: 0.6 }), boule(p, 0, 0.0, 0.0, [0.29, 0.31, 0.29]),
      ...serie(8, (i) => boule(i % 2 ? c : clair(c, 0.1), (i % 2 ? 0.05 : -0.03), 0.02 + i * 0.105, -0.19 + i * 0.062, [0.095, 0.13, 0.12])), ...serie(7, (i) => boule(i % 2 ? clair(c, 0.07) : c, 0.17, 0.0 + i * 0.1, -0.08 + i * 0.06, [0.06, 0.17, 0.09], { rx: 0.35 })),
    ], this.encolure)
    this.encolure.add(this.tete)
    this.tete.position.set(0, 0.64, 0.42)
    const taches: Pieces = robe.tete === 'rosyla'
      ? [boule('#ffffff', 0, 0.13, 0.17, [0.085, 0.075, 0.05], { rx: -0.6 }), boule('#ffffff', 0, -0.06, 0.345, [0.05, 0.13, 0.04], { rx: -0.62 }), boule('#ffffff', 0.17, -0.05, 0.1, [0.04, 0.05, 0.05]), boule('#ffffff', -0.17, -0.05, 0.1, [0.04, 0.05, 0.05]), boule('#ffffff', 0, -0.3, 0.52, [0.075, 0.055, 0.05])]
      : robe.tete === 'liste' ? [boule('#ffffff', 0, 0.02, 0.29, [0.05, 0.22, 0.05], { rx: -0.62 })] : []
    montrer([
      boule(p, 0, 0.02, 0.05, [0.205, 0.215, 0.235]), rouleau(p, 0.135, 0.19, 0.36, { y: -0.12, z: 0.26, rx: Math.PI / 2 + 0.62 }), boule(nez, 0, -0.24, 0.42, [0.145, 0.13, 0.15]),
      ...deux((s) => [
        perle(fonce(nez, 0.45), s * 0.068, -0.215, 0.545, [0.024, 0.03, 0.02]), cone(p, 0.075, 0.2, { x: s * 0.115, y: 0.27, z: -0.03, rz: -s * 0.2, t: [1, 1, 0.6] }), cone('#e8b0a8', 0.045, 0.14, { x: s * 0.115, y: 0.26, z: 0.003, rz: -s * 0.2, t: [1, 1, 0.5] }),
      ]),
      anneau(fonce(nez, 0.4), 0.07, 0.01, { y: -0.275, z: 0.535, rz: Math.PI + 0.4, rx: -0.5 }, Math.PI - 0.8), ...taches,
      // Le toupet
      ...serie(4, (i) => boule(i % 2 ? c : clair(c, 0.1), (i - 1.5) * 0.045, 0.19 - Math.abs(i - 1.5) * 0.02, 0.11, [0.05, 0.12, 0.06], { rx: -0.5 })),
    ], this.tete)
    this.yeux = montrer(en('oeil', deux((s) => [boule('#4a2a18', s * 0.178, 0, 0, [0.038, 0.064, 0.054]), boule('#140d0a', s * 0.186, 0, 0.004, [0.036, 0.044, 0.038]), perle('#ffffff', s * 0.212, 0.024, 0.022, 0.017), perle('#ffffff', s * 0.216, -0.016, -0.004, 0.008)])), this.tete, 0, 0.04, 0.13)

    // La queue
    this.queue = montrer(serie(7, (i) => boule(i % 2 ? c : clair(c, 0.08), 0, -0.02 - i * 0.12, -0.05 - Math.sin(i * 0.5) * 0.1, [0.085 + Math.sin(i * 0.5) * 0.045, 0.13, 0.085 + Math.sin(i * 0.5) * 0.03])), this.corps, 0, 1.2, -0.78)

    // Quatre jambes en deux morceaux
    const haut = souder([capsule(p, 0.115, 0.24, { y: -0.17 }), boule(ombre, 0, -0.38, 0, 0.088)])
    const bas = souder([capsule(robe.balzanes ? '#fbf7f0' : p, 0.078, 0.22, { y: -0.17 }), rouleau('#4b4148', 0.088, 0.112, 0.12, { y: -0.35 }), anneau(robe.balzanes ? '#fbf7f0' : ombre, 0.08, 0.025, { y: -0.28, rx: Math.PI / 2 })])
    for (const [x, z] of [[-0.2, 0.42], [0.2, 0.42], [-0.21, -0.5], [0.21, -0.5]]) {
      const cuisse = new Group()
      cuisse.position.set(x, 0.79, z)
      montrer(haut, cuisse)
      this.canons.push(montrer(bas, cuisse, 0, -0.38, 0))
      this.corps.add(cuisse)
      this.cuisses.push(cuisse)
    }

    this.selle = montrer([
      boule('#8a5a36', 0, 1.37, -0.02, [0.235, 0.075, 0.3]), boule('#6f4526', 0, 1.42, -0.27, [0.18, 0.07, 0.07]), boule('#6f4526', 0, 1.43, 0.22, [0.1, 0.075, 0.06]), ...deux((s) => [boule('#8a5a36', s * 0.35, 1.12, 0.02, [0.05, 0.24, 0.19]), rouleau('#4a2f1c', 0.013, 0.013, 0.32, { x: s * 0.4, y: 0.9, z: 0.03 }), anneau('#b9c0cf', 0.055, 0.014, { x: s * 0.4, y: 0.7, z: 0.03, ry: Math.PI / 2 })]),
      anneau('#4a2f1c', 0.378, 0.022, { y: 1.02, z: 0.02 }),
    ], this.corps)
    this.selle.visible = false
  }

  seller(oui: boolean) {
    this.selle.visible = oui
  }

  /** Le tapis sous la selle, les rubans dans la crinière, et le flot gagné au cours. Rien = tout enlever. */
  parer(tapis: string | null, ruban: string | null, flot = false) {
    for (const o of this.parure) o.removeFromParent()
    this.parure = []
    const mettre = (g: Pieces, parent: Group) => {
      const o = new Mesh(souder(g), this.matiere)
      parent.add(o)
      this.parure.push(o)
    }
    if (tapis) mettre([boule(tapis, 0, 1.09, -0.03, [0.387, 0.292, 0.36]), anneau('#ffffff', 0.395, 0.018, { y: 1.09, z: 0.27, t: [0.8, 0.62, 1] }, Math.PI), anneau('#ffffff', 0.395, 0.018, { y: 1.09, z: -0.33, t: [0.8, 0.62, 1] }, Math.PI)], this.corps)
    if (ruban) mettre(serie(4, (i) => i).flatMap((i) => { const [x, y, z] = [0.2, 0.06 + i * 0.19, -0.02 + i * 0.115]; return [...[-1, 1].map((s) => boule(ruban, x + 0.03, y + s * 0.035, z - s * 0.05, [0.035, 0.05, 0.065], { rx: s * 0.6 })), perle('#ffffff', x + 0.055, y, z, 0.025)] }), this.encolure)
    if (flot) mettre([rouleau('#e8483f', 0.1, 0.1, 0.03, { x: 0.2, y: 0.06, z: 0.02, rz: Math.PI / 2 }), rouleau('#ffffff', 0.062, 0.062, 0.035, { x: 0.205, y: 0.06, z: 0.02, rz: Math.PI / 2 }), perle('#ffc531', 0.225, 0.06, 0.02, 0.032), ...deux((s) => [capsule('#3a8ee6', 0.02, 0.16, { x: 0.205, y: -0.08, z: 0.02 + s * 0.035, rx: s * 0.25 })])], this.tete)
  }

  /** `brouter`, `manger`, `content` (il hoche la tête) ou rien. */
  faire(geste = '') {
    this.geste = geste === 'saluer' ? 'content' : geste
    this.voulu = geste === 'brouter' ? 1 : geste === 'manger' ? 0.3 : 0
  }
  coucher() {}

  animer(dt: number, temps: number, pas: number, elan: number) {
    const t = temps + this.decalage
    // Au pas, puis au trot (jambes en diagonale), puis au galop (il bascule d'avant en arrière).
    const galop = Math.max(0, elan - 1)
    const marche = Math.min(1, elan)
    const phases = [0, Math.PI, Math.PI, 0]
    const galops = [0.5, 0, Math.PI + 0.5, Math.PI]
    this.cuisses.forEach((c, i) => {
      const a = pas + phases[i] * (1 - galop) + galops[i] * galop
      const devant = i < 2
      c.rotation.x = Math.sin(a) * (0.5 + galop * 0.35) * marche
      this.canons[i].rotation.x = Math.max(0, Math.sin(a + (devant ? 1.9 : 1.6))) * (devant ? 1 : 0.85) * (0.65 + galop * 0.5) * marche
    })
    this.corps.position.y = Math.abs(Math.sin(pas)) * 0.05 * marche * (1 - galop) + (0.5 + 0.5 * Math.sin(pas + 0.6)) * 0.14 * galop + Math.sin(t * 1.7) * 0.006
    this.corps.rotation.x = Math.sin(pas) * 0.085 * galop
    this.baisse += (this.voulu * (1 - marche) - this.baisse) * Math.min(1, dt * 3)
    this.mache += dt * 9
    const mange = this.geste === 'brouter' || this.geste === 'manger' ? Math.sin(this.mache) * 0.05 * this.baisse : 0
    const oui = this.geste === 'content' ? Math.sin(t * 6) * 0.14 : 0
    this.encolure.rotation.set(this.baisse * 1.75 + Math.sin(pas * 2) * 0.05 * marche + Math.sin(t * 0.8) * 0.03 + galop * 0.22 + oui, this.regard * 0.6 + Math.sin(t * 0.43) * 0.12 * (1 - marche), 0)
    this.tete.rotation.set(-this.baisse * 0.75 + mange + oui * 0.6 - galop * 0.1, this.regard * 0.4, Math.sin(t * 0.61) * 0.04)
    this.queue.rotation.set(0.12 + galop * 0.55 + marche * 0.12, 0, Math.sin(t * 1.9) * 0.22)
    this.yeux.scale.y = Math.max(0.1, Math.min(1, Math.abs(((t * 0.9) % 4.3) - 0.1) * 11))
  }
}

export const fabriquerPoney = (nom: string) => new Poney(ROBES[nom])
