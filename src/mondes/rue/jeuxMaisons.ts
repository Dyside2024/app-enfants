import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Vector3 } from 'three'
import { bille, tube } from '../../appartement/decor/formes'
import { fabriquerAlma } from '../../appartement/famille/alma'
import { fabriquerMaman } from '../../appartement/famille/maman'
import type { Personnage } from '../../appartement/famille/pantin'
import { jouerApplaudir, jouerBrosse, jouerClic, jouerDing, jouerFlamme, jouerGuitare, jouerJuste, jouerMiaou, jouerMots, jouerPop, jouerRire, jouerSerie, jouerSonnette } from '../../ui/bruitages'
import { baisserMusique } from '../../ui/musique'
import type { Bouton, Cadre, Doigt, Indice, Partie } from '../base/types'
import { souderMatieres } from '../../rendu/matieres'
import { pave, place, serie } from '../decor/nature'
import type { ImageId } from '../images'
import { fabriquerCopain } from '../personnages/camarades'
import { fabriquerProche } from '../personnages/proches'
import { etage, terrasseHaute } from './decor'
import { toits } from './facades'
import { ASCENSEUR, CABINE, FRESQUE, GATEAU, milieu, MUR } from './plan'
import type { Rue } from './rue'
import { plaque } from './vignettes'

/* Les activités des maisons : les balcons, l'ascenseur, le gâteau et le mur à peindre. */

const PI = Math.PI
/** Un personnage en plus, le temps d'une activité. */
interface Invite {
  corps: Personnage
  parler: () => void
}

// ---------- Coucou aux balcons ----------
/** L'enfant sonne chez les voisins de la maison : chacun sort sur son balcon et fait coucou. */
export class Balcons implements Partie {
  private m: Rue
  private x = milieu('maison')
  private voisins: (Invite & { ou: [number, number, number]; sonnette: Mesh; sorti: number })[]
  private repos = 0
  private fin = 0
  constructor(m: Rue) {
    this.m = m
    m.force = null
    m.joueur.faire('saluer')
    const { x } = this
    const z = MUR + 0.42
    const qui: [() => Personnage, ImageId, [number, number], () => void][] = [
      [fabriquerMaman, 'maman', [x - 2.5, 6.3], () => jouerMots(1.1)], [fabriquerAlma, 'alma', [x + 2.6, 6.3], jouerMiaou], [() => fabriquerCopain(6), 'nounours', [x + 2.85, 9], () => jouerRire(1.5)], [() => fabriquerProche('papiGuitare'), 'guitare', [x - 2.85, 11.7], jouerGuitare],
    ]
    this.voisins = qui.map(([faire, image, [vx, vy], parler]) => {
      const corps = faire()
      corps.groupe.position.set(vx, vy + 0.05, z - 0.5)
      corps.groupe.visible = false
      if (image === 'alma') corps.groupe.scale.multiplyScalar(1.7)
      m.scene.add(corps.groupe)
      const sonnette = plaque(image, 1, vx, vy + 1.35, MUR + 0.98, '#ffffff', '#b9662c')
      m.scene.add(sonnette)
      return { corps, parler, ou: [vx, vy, z], sonnette, sorti: 0 }
    })
  }
  cadre = (): Cadre => ({ x: this.x, y: 6.7, z: MUR, haut: 14.4, large: 10, pente: 0.05 })
  compte = () => this.voisins.filter((v) => v.sorti > 0).length
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    const { m } = this
    const v = this.voisins.find((q) => m.pres(d.ecran, q.ou[0], q.ou[1] + 1.1, q.ou[2] + 0.4, 1.2))
    if (!v) return
    this.repos = 0
    if (v.sorti) {
      v.parler()
      return m.coeur(v.ou[0], v.ou[1] + 2, v.ou[2] + 0.6)
    }
    v.sorti = 0.01
    jouerSonnette()
    v.sonnette.visible = false
  }
  image(dt: number) {
    const { m, x } = this
    m.glisser(x - 0.4, 0, 9.6, PI - 0.35, dt)
    this.repos += dt
    for (const v of this.voisins) {
      v.sonnette.scale.setScalar(1 + Math.sin(m.temps * 4 + v.ou[0]) * 0.05)
      if (!v.sorti) continue
      const avant = v.sorti
      v.sorti += dt
      const k = Math.min(1, Math.max(0, (v.sorti - 0.7) / 0.5))
      v.corps.groupe.visible = v.sorti > 0.7
      v.corps.groupe.position.z = v.ou[2] - 0.45 * (1 - k)
      if (avant <= 0.7 && v.sorti > 0.7) {
        v.corps.faire('saluer')
        v.parler()
        for (let i = 0; i < 3; i++) m.coeur(v.ou[0], v.ou[1] + 1.8, v.ou[2] + 0.6)
      }
      v.corps.animer(dt, m.temps, m.temps * 6, 1 - k)
    }
    if (!this.fin && this.voisins.every((v) => v.sorti > 1.6)) {
      this.fin = 4.5
      m.reussir('balcons', x, 9.6)
      jouerApplaudir()
      m.joueur.faire('encourager')
    }
    if (this.fin && (this.fin -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    const v = this.voisins.find((q) => !q.sorti)
    return v && this.repos > (this.compte() ? 3 : 1.2) ? { de: [v.ou[0], v.ou[1] + 1.2, v.ou[2] + 0.5] } : null
  }
  finir() {
    this.m.oter(...this.voisins.map((v) => v.sonnette))
    for (const v of this.voisins) v.corps.groupe.removeFromParent()
    this.m.placer(this.x - 0.4, 8.8)
  }
}

// ---------- L'ascenseur ----------
const HAUTEUR = 3.62
const NIVEAUX: { id: string; nom: string; image: ImageId }[] = [
  { id: '0', nom: 'Le hall', image: 'immeuble' }, { id: '1', nom: 'Premier étage', image: 'etage1' }, { id: '2', nom: 'Deuxième étage', image: 'etage2' }, { id: '3', nom: 'Troisième étage', image: 'etage3' }, { id: '4', nom: 'Quatrième étage', image: 'etage4' }, { id: '5', nom: 'Le toit', image: 'toit' },
]
/** Un bouton, et l'on monte : à chaque étage, un voisin attend. Tout en haut, on voit les toits de Paris. */
export class Ascenseur implements Partie {
  private m: Rue
  boutons: Bouton[] = NIVEAUX.map(({ id, nom, image }) => ({ id, nom, image }))
  private x = milieu('immeuble')
  private y = 0
  private niveau = 0
  private etape: 'dedans' | 'monte' | 'sort' | 'visite' | 'rentre' = 'dedans'
  private t = 0
  private sons = 0
  private vus = new Set<number>()
  private etages: Group[] = []
  private cabine: Mesh
  private paris: Group
  private pos = { x: CABINE.x, z: CABINE.z }
  private invites: (Invite & { n: number; ou: [number, number, number]; geste: string; objets?: string[]; enfant: string; objetsEnfant?: string[] })[]
  constructor(m: Rue) {
    this.m = m
    m.force = 'immeuble'
    m.actif = null
    baisserMusique(true)
    const g = m.pieces.get('immeuble')!
    const { x } = this
    this.etages = serie(5, (i) => {
      const e = new Group()
      e.add(new Mesh(souderMatieres(place(i < 4 ? etage(i) : terrasseHaute(), x, 0, 0)), m.matiere))
      e.position.y = (i + 1) * HAUTEUR
      for (const o of e.children) o.receiveShadow = true
      g.add(e)
      return e
    })
    this.cabine = m.mobile('immeuble', [
      pave(1.72, 0.08, 1.34, '#8f2f2c'), pave(1.72, 0.08, 1.34, '#2b2c30', 0, 2.55), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => pave(0.06, 2.6, 0.06, '#c9a24a', s * 0.83, 0, d * 0.64))), ...serie(9, (i) => pave(0.02, 2.4, 0.02, '#2b2c30', -0.72 + i * 0.18, 0.08, -0.64)), pave(1.7, 0.05, 0.05, '#c9a24a', 0, 1, -0.64), bille('#fff3cf', 0, 2.48, 0, 0.12), pave(0.04, 24, 0.04, '#5d6475', 0, 2.6, -0.4),
    ], CABINE.x, 0.13, CABINE.z)
    this.paris = toits()
    this.paris.visible = false
    m.scene.add(this.paris)
    const inviter = (n: number, dx: number, z: number, angle: number, corps: Personnage, geste: string, enfant: string, parler: () => void, objets?: string[], objetsEnfant?: string[], y = 0) => {
      corps.groupe.position.set(x + dx, n * HAUTEUR + y, z)
      corps.groupe.rotation.y = angle
      corps.faire(geste, objets)
      g.add(corps.groupe)
      return { n, corps, ou: [x + dx, n * HAUTEUR + y, z] as [number, number, number], geste, objets, enfant, objetsEnfant, parler }
    }
    const alma = fabriquerAlma()
    alma.groupe.scale.multiplyScalar(1.6)
    this.invites = [
      inviter(1, -1.1, 3.1, 0.5, fabriquerProche('papiGuitare'), 'guitareDebout', 'danser', jouerGuitare, ['guitareSeche']),
      inviter(2, -1.5, 3, 0.6, fabriquerProche('cathy'), 'saluer', 'boire', () => jouerMots(0.92), [], ['biscuit']),
      inviter(3, -1.7, 2.6, 0.5, fabriquerCopain(2), 'danser', 'danser', () => jouerRire(1.5)),
      inviter(3, -0.6, 3.5, 0.3, fabriquerCopain(4), 'gym', 'danser', () => jouerRire(1.4)),
      inviter(4, -2.2, 3.1, 0.6, fabriquerProche('corinne'), 'saluer', 'encourager', () => jouerMots(1.05)),
      inviter(4, -1.1, 3.4, 0.5, alma, 'assis', 'encourager', jouerMiaou),
      inviter(5, -0.9, 3.4, 0.4, fabriquerProche('fany'), 'saluer', 'encourager', () => jouerMots(1.1)),
    ]
    this.montrerEtages()
  }
  cadre = (): Cadre => ({ x: this.x + (this.etape === 'sort' || this.etape === 'visite' ? 0.2 : 1.5), y: this.y + 1.35 + (this.niveau === 5 ? 0.75 : 0), z: 2.4, haut: this.niveau === 5 ? 5.4 : 4.5, large: 6.2, pente: this.niveau === 5 ? 0.13 : 0.24 })
  private montrerEtages() {
    this.etages.forEach((e, i) => (e.visible = Math.abs(this.y - (i + 1) * HAUTEUR) < HAUTEUR * 1.3))
    for (const v of this.invites) v.corps.groupe.visible = this.etages[v.n - 1].visible
    const haut = this.y > 3.4 * HAUTEUR
    this.paris.visible = haut
    this.m.cour.visible = !haut
  }
  choisir(id: string) {
    const n = Number(id)
    if (n === this.niveau && this.etape !== 'dedans') return
    jouerClic()
    this.m.actif = id
    if (n === this.niveau) return
    this.niveau = n
    // Il montait déjà, ou il retournait à la cabine : il ira au nouvel étage.
    if (this.etape === 'monte') this.t = 0
    if (this.etape === 'monte' || this.etape === 'rentre') return
    this.passer(this.etape === 'dedans' ? 'monte' : 'rentre')
  }
  private passer(e: Ascenseur['etape']) {
    this.etape = e
    this.t = 0
    // S'il porte quelque chose, il le garde pendant tout le trajet.
    if (e !== 'visite' && !this.m.quetes.tenir()) this.m.joueur.faire()
  }
  image(dt: number) {
    const { m } = this
    this.t += dt
    const but = this.niveau * HAUTEUR
    let marche = 0
    const vers = (x: number, z: number) => {
      const d = Math.hypot(x - this.pos.x, z - this.pos.z)
      const v = Math.min(d, dt * 3)
      if (d > 0.01) {
        this.pos.x += ((x - this.pos.x) / d) * v
        this.pos.z += ((z - this.pos.z) / d) * v
        marche = 1
        m.pas += v * 4.4
      }
      return d < 0.03
    }
    let angle = 0
    if (this.etape === 'monte') {
      const ecart = but - this.y
      this.y += Math.sign(ecart) * Math.min(Math.abs(ecart), dt * Math.min(3.6, 0.7 + Math.min(this.t * 3, Math.abs(ecart) * 2)))
      if (Math.abs(ecart) < 0.004) {
        this.y = but
        jouerDing()
        this.passer(this.niveau ? 'sort' : 'dedans')
      }
      this.montrerEtages()
    } else if (this.etape === 'sort') {
      angle = -1.1
      if (vers(this.x + 0.75, 2.9)) {
        this.passer('visite')
        this.sons = 0
        const v = this.invites.find((q) => q.n === this.niveau)!
        if (!m.quetes.tenir()) m.joueur.faire('saluer')
        v.parler()
        if (!this.vus.has(this.niveau)) {
          this.vus.add(this.niveau)
          jouerSerie(this.vus.size - 1)
          m.feter({ x: this.x, z: 2.8 }, 4, this.y + 1.3)
          if (this.vus.size === 3 || this.niveau === 5) m.reussir('ascenseur', this.x + 0.75, 2.9, this.niveau !== 5)
        }
      }
    } else if (this.etape === 'visite') {
      angle = this.niveau === 5 ? -0.5 : -0.75
      const v = this.invites.find((q) => q.n === this.niveau)!
      if (this.t > 1.3 && this.t - dt <= 1.3 && !m.quetes.tenir()) m.joueur.faire(v.enfant, v.objetsEnfant)
      if ((this.sons += dt) > (this.niveau === 1 ? 0.75 : 2.6)) {
        this.sons = 0
        v.parler()
        m.signes.lancer(this.niveau === 1 || this.niveau === 3 ? 'note' : 'coeur', v.corps.groupe.position.clone().add({ x: 0.4, y: v.corps.hauteur * (this.niveau === 4 ? 1.2 : 1) + 0.1, z: 0.2 } as Vector3), 0.32)
      }
    } else if (this.etape === 'rentre') {
      angle = 1.2
      if (vers(CABINE.x, CABINE.z)) this.passer('monte')
    }
    this.cabine.position.y = this.y + 0.13
    const dedans = this.etape === 'monte' || this.etape === 'dedans'
    m.glisser(this.pos.x, this.y + (this.pos.z < 1.5 ? 0.2 : 0), this.pos.z, dedans ? 0 : angle, dt, 14)
    m.elan = marche
    for (const v of this.invites) if (v.corps.groupe.visible) v.corps.animer(dt, m.temps, 0, 0)
  }
  indice(): Indice | null {
    return null
  }
  finir() {
    const { m } = this
    m.actif = null
    m.elan = 0
    for (const v of this.invites) v.corps.groupe.removeFromParent()
    m.oter(this.cabine)
    for (const e of this.etages) {
      for (const o of e.children) (o as Mesh).geometry.dispose()
      e.removeFromParent()
    }
    this.paris.traverse((o) => (o as Mesh).geometry?.dispose())
    this.paris.removeFromParent()
    m.placer(CABINE.x - 0.2, 2.2)
  }
}

// ---------- Rentrer à l'appartement ----------
/** Les portes de l'ascenseur de la maison et ses lumières, toujours là. */
export function ascenseurMaison(m: Rue) {
  const { x, devant } = ASCENSEUR
  // Chaque porte se replie vers son côté.
  const portes = [-1, 1].map((s) => m.mobile('maison', [pave(0.722, 2.34, 0.05, '#d3d7dd', -s * 0.361), pave(0.03, 2.1, 0.02, '#aab1bd', -s * 0.12, 0.12, 0.03), pave(0.03, 2.34, 0.06, '#8f97a5', -s * 0.7)], x + s * 0.72, 0.04, devant - 0.04))
  const lampes = serie(5, (i) => {
    const o = m.objet([bille('#8a6a3c', 0, 0, 0, 0.06)], x - 0.52 + i * 0.26, 2.56, devant + 0.06, false, m.lueur.clone())
    ;(o.material as typeof m.lueur).emissive.set('#ffa81e')
    m.pieces.get('maison')!.add(o)
    return o
  })
  const allumer = (n: number) => lampes.forEach((o, i) => ((o.material as typeof m.lueur).emissiveIntensity = i <= n ? 1.4 : 0))
  const ouvrir = (k: number) => portes.forEach((o) => (o.scale.x = 1 - 0.86 * k))
  allumer(0)
  return { ouvrir, allumer }
}
/** Les portes s'ouvrent, l'enfant entre, elles se ferment, les lumières montent : le voilà chez lui. */
export class MonterChezNous implements Partie {
  private m: Rue
  private etape: 'ouvre' | 'entre' | 'ferme' | 'monte' | 'la' = 'ouvre'
  private t = 0
  private pos: { x: number; z: number }
  constructor(m: Rue) {
    this.m = m
    m.force = 'maison'
    this.pos = { x: m.marcheur.x, z: m.marcheur.z }
    jouerDing()
  }
  cadre = (): Cadre => ({ x: ASCENSEUR.x, y: 1.4, z: ASCENSEUR.devant, haut: 4.2, large: 3, pente: 0.3 })
  private passer(e: MonterChezNous['etape']) {
    this.etape = e
    this.t = 0
  }
  image(dt: number) {
    const { m, pos } = this
    const a = m.ascenseur
    this.t += dt
    m.elan = 0
    let angle = Math.atan2(ASCENSEUR.x - pos.x, ASCENSEUR.z - pos.z)
    if (this.etape === 'ouvre') {
      a.ouvrir(Math.min(1, this.t / 0.5))
      if (this.t > 0.5) this.passer('entre')
    } else if (this.etape === 'entre') {
      // D'abord bien en face des portes, puis tout droit.
      const face = Math.abs(pos.x - ASCENSEUR.x) < 0.06 || pos.z < ASCENSEUR.devant + 0.35
      const [x, z] = [ASCENSEUR.x, face ? ASCENSEUR.z + 0.08 : ASCENSEUR.devant + 0.6]
      const d = Math.hypot(x - pos.x, z - pos.z)
      const v = Math.min(d, dt * 2.6)
      if (d > 0.01) {
        pos.x += ((x - pos.x) / d) * v
        pos.z += ((z - pos.z) / d) * v
        angle = Math.atan2(x - pos.x, z - pos.z)
        if (d < 0.05) angle = Math.PI
        m.pas += v * 4.4
        m.elan = 1
      } else if (face) this.passer('ferme')
    } else {
      angle = 0
      if (this.etape === 'ferme') {
        // Il se retourne et fait coucou.
        if (this.t - dt === 0 && !m.quetes.tenir()) m.joueur.faire('saluer')
        a.ouvrir(1 - Math.max(0, Math.min(1, (this.t - 0.55) / 0.5)))
        if (this.t > 1.15) this.passer('monte')
      } else if (this.etape === 'monte') {
        const n = Math.floor(this.t / 0.22)
        if (n !== Math.floor((this.t - dt) / 0.22) && n < 5) jouerClic()
        a.allumer(n)
        if (n >= 5) {
          jouerDing()
          this.passer('la')
        }
      } else if (this.t - dt === 0) m.onDemande('sortir')
    }
    m.glisser(pos.x, pos.z < ASCENSEUR.devant ? 0.06 : 0, pos.z, angle, dt, 12)
  }
  finir() {
    const { m } = this
    m.elan = 0
    m.ascenseur.ouvrir(0)
    m.ascenseur.allumer(0)
    m.placer(ASCENSEUR.x, ASCENSEUR.devant + 0.65)
  }
}

// ---------- Le gâteau ----------
const GARNITURES: { id: string; image: ImageId; nom: string; forme: () => ReturnType<typeof bille>[] }[] = [
  { id: 'fraise', image: 'fraise', nom: 'Une fraise', forme: () => [bille('#e8343f', 0, 0.05, 0, [0.055, 0.065, 0.055]), bille('#4f9d5b', 0, 0.115, 0, [0.04, 0.012, 0.04])] },
  { id: 'chantilly', image: 'chantilly', nom: 'De la chantilly', forme: () => [bille('#ffffff', 0, 0.03, 0, [0.085, 0.045, 0.085]), bille('#fff8ec', 0, 0.075, 0, [0.058, 0.035, 0.058]), bille('#ffffff', 0.008, 0.115, 0, [0.027, 0.035, 0.027])] },
  { id: 'bonbons', image: 'bonbons', nom: 'Des bonbons', forme: () => serie(5, (i) => bille(['#3a8ee6', '#ffc531', '#2fb37c', '#e85d9e', '#f0803c'][i], Math.sin(i * 1.26) * 0.06, 0.025, Math.cos(i * 1.26) * 0.06, 0.03)) },
]
export class Gateau implements Partie {
  private m: Rue
  boutons: Bouton[] = [...GARNITURES.map(({ id, image, nom }) => ({ id, image, nom })), { id: 'bougie', image: 'bougie' as ImageId, nom: 'Les bougies' }]
  private choix = 0
  private gateau: Mesh
  private poses: Mesh[] = []
  private bougies: { o: Mesh; flamme: Mesh; allumee: boolean }[] = []
  private repos = 0
  private fin = 0
  private y = 0.68
  constructor(m: Rue) {
    this.m = m
    m.actif = 'fraise'
    m.joueur.faire('melanger')
    this.gateau = m.mobile('boulangerie', [
      tube(0.46, 0.46, 0.03, '#ffffff'), tube(0.4, 0.4, 0.2, '#f8b8cc', 0, 0.03, 0, {}, 40), tube(0.405, 0.405, 0.045, '#fff3dc', 0, 0.2, 0, {}, 40), tube(0.25, 0.25, 0.17, '#f8b8cc', 0, 0.24, 0, {}, 36), tube(0.255, 0.255, 0.04, '#fff3dc', 0, 0.39, 0, {}, 36),
      ...serie(16, (i) => bille('#ffffff', Math.sin(i * 0.3927) * 0.4, 0.05, Math.cos(i * 0.3927) * 0.4, 0.038)), ...serie(12, (i) => bille('#fff3dc', Math.sin(i * 0.5236) * 0.4, 0.18, Math.cos(i * 0.5236) * 0.4, [0.04, 0.055, 0.03])),
    ], GATEAU.x, this.y, GATEAU.z, true)
  }
  cadre = (): Cadre => ({ x: GATEAU.x, y: 1.1, z: GATEAU.z - 0.2, haut: 2.3, large: 2.3, pente: 0.42 })
  choisir(id: string) {
    if (this.bougies.length) return
    jouerClic()
    this.repos = 0
    if (id === 'bougie') return this.allumer()
    this.choix = GARNITURES.findIndex((g) => g.id === id)
    this.m.actif = id
  }
  private allumer() {
    const { m } = this
    m.actif = null
    this.boutons = []
    this.bougies = serie(3, (i) => {
      const [x, z] = [GATEAU.x - 0.13 + i * 0.13, GATEAU.z + (i === 1 ? 0.06 : -0.02)]
      const o = m.mobile('boulangerie', [tube(0.018, 0.018, 0.2, ['#7cc7ee', '#ffd84d', '#8fd6a8'][i])], x, this.y + 0.43, z, true)
      const flamme = m.objet([bille('#ffb03c', 0, 0.035, 0, [0.024, 0.045, 0.024])], x, this.y + 0.63, z, false, m.lueur.clone())
      ;(flamme.material as typeof m.lueur).emissiveIntensity = 1.3
      m.pieces.get('boulangerie')!.add(flamme)
      return { o, flamme, allumee: true }
    })
    jouerFlamme()
    m.joueur.faire('applaudir')
  }
  toucher(d: Doigt) {
    const { m } = this
    if (d.sorte === 'leve') return
    if (this.bougies.length) {
      const b = this.bougies.find((q) => q.allumee && m.pres(d.ecran, q.flamme.position.x, this.y + 0.66, q.flamme.position.z, 0.17))
      if (!b) return
      b.allumee = false
      b.flamme.visible = false
      this.repos = 0
      m.joueur.faire('souffler')
      jouerPop()
      for (let i = 0; i < 6; i++) m.eau.lancer({ x: b.flamme.position.x, y: this.y + 0.68, z: b.flamme.position.z, vx: (Math.random() - 0.5) * 0.1, vy: 0.3 + Math.random() * 0.2, vz: 0.05, duree: 1, taille: 0.016, grossit: 0.03 }, '#e9e4ea')
      if (this.bougies.some((q) => q.allumee)) return
      this.fin = 3.2
      m.reussir('gateau', GATEAU.x, GATEAU.z)
      m.joueur.faire('encourager')
      return
    }
    if (d.sorte !== 'pose' || this.poses.length >= 24) return
    const touche = m.viser(d.ecran, this.gateau)
    if (!touche && !m.pres(d.ecran, GATEAU.x, this.y + 0.3, GATEAU.z, 0.6)) return
    // Toujours sur le dessus : au bord de l'étage du bas, ou sur l'étage du haut.
    let [x, z] = touche ? [touche.point.x - GATEAU.x, touche.point.z - GATEAU.z] : [(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3]
    const r = Math.hypot(x, z) || 0.01
    const haut = r < 0.262 && (!touche || touche.point.y > this.y + 0.35)
    const voulu = haut ? Math.min(r, 0.18) : 0.325
    x *= voulu / r
    z *= voulu / r
    const o = m.mobile('boulangerie', GARNITURES[this.choix].forme(), GATEAU.x + x, this.y + 0.9, GATEAU.z + z, true)
    this.poses.push(o)
    m.voler(o, [GATEAU.x + x, this.y + (haut ? 0.425 : 0.24), GATEAU.z + z], 0.22, 0, jouerPop)
    this.repos = 0
    if (this.poses.length === 9) jouerJuste()
  }
  image(dt: number) {
    const { m } = this
    m.glisser(GATEAU.x, 0, GATEAU.z - 1, 0, dt)
    this.repos += dt
    // Le gâteau est bien garni : les bougies arrivent toutes seules.
    if (!this.bougies.length && this.poses.length >= 9 && this.repos > 1.4) this.allumer()
    for (const b of this.bougies) b.flamme.scale.set(1, 1 + Math.sin(m.temps * 17 + b.flamme.position.x * 40) * 0.2, 1)
    if (this.fin && (this.fin -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    const b = this.bougies.find((q) => q.allumee)
    if (b) return this.repos > 0.9 ? { de: [b.flamme.position.x, this.y + 0.66, b.flamme.position.z] } : null
    return this.repos > (this.poses.length ? 4 : 0.6) && !this.bougies.length ? { de: [GATEAU.x + 0.08, this.y + 0.42, GATEAU.z + 0.1] } : null
  }
  finir() {
    const { m } = this
    m.actif = null
    for (const b of this.bougies) (b.flamme.material as typeof m.lueur).dispose()
    m.oter(this.gateau, ...this.poses, ...this.bougies.flatMap((b) => [b.o, b.flamme]))
    m.placer(GATEAU.x + 1.05, GATEAU.z - 0.3)
  }
}

// ---------- Le mur à peindre ----------
const COULEURS = ['#e8483f', '#ffc531', '#2fb37c', '#3a8ee6', '#e85d9e', '#ffffff']
/** Ce que l'enfant a peint reste sur le mur jusqu'à la fermeture de l'app. */
let mur: HTMLCanvasElement | null = null
export class Peinture implements Partie {
  private m: Rue
  boutons: Bouton[] = COULEURS.map((couleur, i) => ({ id: String(i), nom: ['Rouge', 'Jaune', 'Vert', 'Bleu', 'Rose', 'Blanc'][i], couleur }))
  private couleur = 0
  private avant: { x: number; y: number } | null = null
  private peint = 0
  private gagne = false
  private repos = 0
  constructor(m: Rue) {
    this.m = m
    m.actif = '0'
    m.joueur.faire('craie', ['rouleauMain'])
  }
  cadre = (): Cadre => ({ x: FRESQUE.x, y: FRESQUE.y - 0.05, z: 0.4, haut: 3, large: 4.7, pente: 0.1 })
  choisir(id: string) {
    this.couleur = Number(id)
    this.m.actif = id
    jouerClic()
  }
  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.avant = null
      return
    }
    const touche = this.m.viser(d.ecran, fresque(this.m))
    if (!touche?.uv || !mur) {
      this.avant = null
      return
    }
    const p = { x: touche.uv.x * mur.width, y: (1 - touche.uv.y) * mur.height }
    const c = mur.getContext('2d')!
    const de = this.avant ?? { x: p.x - 1, y: p.y }
    c.strokeStyle = COULEURS[this.couleur]
    c.lineWidth = 74
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(de.x, de.y)
    c.lineTo(p.x, p.y)
    c.stroke()
    // Les poils du rouleau laissent de fines rayures.
    c.strokeStyle = '#ffffff1c'
    c.lineWidth = 5
    for (const e of [-22, -4, 15]) {
      c.beginPath()
      c.moveTo(de.x + e, de.y + e * 0.4)
      c.lineTo(p.x + e, p.y + e * 0.4)
      c.stroke()
    }
    texture!.needsUpdate = true
    this.peint += Math.hypot(p.x - de.x, p.y - de.y)
    this.avant = p
    this.repos = 0
    jouerBrosse()
    if (this.gagne || this.peint < 5200) return
    this.gagne = true
    this.m.reussir('peinture', FRESQUE.x, 0.9)
  }
  image(dt: number) {
    this.repos += dt
    this.m.glisser(FRESQUE.x - FRESQUE.l / 2 - 0.22, 0, 0.95, 2.5, dt)
  }
  indice(): Indice | null {
    return !this.peint && this.repos > 0.6 ? { de: [FRESQUE.x - 0.8, FRESQUE.y, 0.3], vers: [FRESQUE.x + 0.9, FRESQUE.y + 0.3, 0.3] } : null
  }
  finir() {
    this.m.actif = null
    this.m.placer(FRESQUE.x - 0.4, 1.5)
  }
}
let texture: CanvasTexture | null = null
/** La toile accrochée au mur du magasin, une par visite. */
const toiles = new WeakMap<Rue, Mesh>()
export function fresque(m: Rue): Mesh {
  const deja = toiles.get(m)
  if (deja) return deja
  if (!mur) {
    mur = document.createElement('canvas')
    mur.width = 1000
    mur.height = Math.round((1000 * FRESQUE.h) / FRESQUE.l)
    const c = mur.getContext('2d')!
    c.fillStyle = '#fbf8f0'
    c.fillRect(0, 0, mur.width, mur.height)
  }
  texture = new CanvasTexture(mur)
  texture.colorSpace = SRGBColorSpace
  const o = new Mesh(new PlaneGeometry(FRESQUE.l, FRESQUE.h), new MeshBasicMaterial({ map: texture, color: '#f1ece2' }))
  o.position.set(FRESQUE.x, FRESQUE.y, FRESQUE.z)
  m.pieces.get('bricolage')!.add(o)
  toiles.set(m, o)
  return o
}
