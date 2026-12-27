import type { Mesh } from 'three'
import { boite, tube } from '../../appartement/decor/formes'
import { anneau } from '../../appartement/personnages/formes'
import { jouerDegonfle, jouerJuste, jouerPop, jouerSerie } from '../../ui/bruitages'
import { Passant } from '../base/gens'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import type { ImageId } from '../images'
import { fabriquerCopain } from '../personnages/camarades'
import { fabriquerProche } from '../personnages/proches'
import type { ActiviteId } from './activites'
import { lettre, PRODUITS, VITRINE } from './objets'
import { BOITES, CASIERS, COMPTOIR, lieuDe, milieu, MUR, RAYONS, type LieuId } from './plan'
import { jardin } from './etapes'
import type { Rue } from './rue'
import { Souhait } from './vignettes'

/*
 * Les activités où l'on cherche la même image : une bulle montre ce qu'il faut, l'enfant touche le bon objet.
 * Se tromper n'a rien de grave : l'objet se dandine, et la main montre le bon au bout d'un moment.
 */

type Trois = [x: number, y: number, z: number]
interface Cible {
  image: ImageId
  /** Où toucher. */
  ou: Trois
  o: Mesh
}
interface Reglages {
  id: ActiviteId
  lieu: LieuId
  vue: Cadre
  place: [x: number, y: number, z: number, angle: number]
  cibles: Cible[]
  rayon: number
  /** Les images demandées, tour après tour. */
  tours: ImageId[][]
  /** Où flotte la bulle. */
  bulle: Trois
  taille?: number
  geste?: string
  /** Le bon objet est touché : la petite scène, puis vrai quand on peut continuer (en secondes). */
  bon: (c: Cible, tour: number, rang: number) => number
  /** Un tour commence : le temps d'attente avant la bulle. */
  debut?: (tour: number) => number
  image?: (dt: number) => void
  ranger?: () => void
}

class Associer implements Partie {
  private m: Rue
  private r: Reglages
  private tour = 0
  private trouves: number[] = []
  private attente = 0
  private repos = 0
  private bulle: Souhait
  private remue = new Map<Mesh, number>()
  private montree = false
  constructor(m: Rue, r: Reglages) {
    this.m = m
    this.r = r
    this.bulle = new Souhait(m.scene, r.taille ?? 0.8, r.tours[0].length)
    m.joueur.faire(r.geste)
    this.attente = r.debut?.(0) ?? 0.4
  }
  cadre = () => this.r.vue
  private get voulus() {
    return this.r.tours[this.tour]
  }
  private montrer() {
    this.montree = true
    this.bulle.montrer(this.voulus, ...this.r.bulle, this.trouves)
    jouerPop()
  }
  toucher(d: Doigt) {
    const { m, r } = this
    if (d.sorte !== 'pose' || !this.voulus || this.attente > 0) return
    const c = r.cibles.filter((q) => m.pres(d.ecran, ...q.ou, r.rayon)).sort((p, q) => this.ecart(d, p) - this.ecart(d, q))[0]
    if (!c) return
    const rang = this.voulus.findIndex((image, i) => image === c.image && !this.trouves.includes(i))
    if (rang < 0) {
      this.remue.set(c.o, 0.5)
      jouerDegonfle()
      return
    }
    this.repos = 0
    this.trouves.push(rang)
    jouerSerie(this.tour * this.voulus.length + this.trouves.length - 1)
    this.attente = r.bon(c, this.tour, rang)
    if (this.trouves.length < this.voulus.length) this.montrer()
    else this.montree = false
  }
  private ecart(d: Doigt, c: Cible) {
    const e = this.m.surEcran(...c.ou)
    const l = this.m.toile.clientWidth || 1
    const h = this.m.toile.clientHeight || 1
    return Math.hypot(e.x - ((d.ecran.x + 1) / 2) * l, e.y - ((1 - d.ecran.y) / 2) * h)
  }
  image(dt: number) {
    const { m, r } = this
    m.glisser(...r.place, dt)
    this.repos += dt
    this.bulle.image(dt)
    r.image?.(dt)
    for (const [o, t] of [...this.remue]) {
      o.rotation.z = Math.sin(t * 34) * 0.22 * Math.min(1, t * 3)
      if (t <= 0) {
        o.rotation.z = 0
        this.remue.delete(o)
      } else this.remue.set(o, t - dt)
    }
    if (this.attente > 0) {
      if (!this.montree && this.attente < 0.35) this.bulle.cacher()
      if ((this.attente -= dt) > 0) return
      if (!this.voulus) return m.arreterPartie()
      if (this.trouves.length >= this.voulus.length) {
        this.tour++
        this.trouves = []
        if (!this.voulus) {
          this.bulle.cacher()
          m.reussir(r.id, r.place[0], r.place[2])
          m.joueur.faire('encourager')
          this.attente = 2.4
          return
        }
        const t = r.debut?.(this.tour) ?? 0
        if (t > 0) {
          this.attente = t
          return
        }
      }
      if (!this.montree) this.montrer()
    }
  }
  indice(): Indice | null {
    if (!this.voulus || this.attente > 0 || this.repos < (this.tour ? 6 : 2.2)) return null
    const image = this.voulus.find((_, i) => !this.trouves.includes(i))
    const c = this.r.cibles.find((q) => q.image === image)
    return c ? { de: c.ou } : null
  }
  finir() {
    this.bulle.liberer()
    this.r.ranger?.()
    this.m.placer(this.r.place[0], this.r.place[2])
  }
}

const melanger = <T,>(l: readonly T[]): T[] => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)

// ---------- Le magasin : la liste des courses ----------
function rayons(m: Rue): Cible[] {
  const rangs = [{ y: 0.63, z: 0.82 }, { y: 1.19, z: 0.55 }]
  return PRODUITS.map((p, i) => {
    const r = rangs[i >> 2]
    const x = RAYONS.x - 1.95 + (i % 4) * 1.3
    // Trois pareils côte à côte : un vrai rayon.
    const o = m.mobile('courses', [-0.36, 0, 0.36].flatMap((d) => p.forme().map((q) => q.scale(1.12, 1.12, 1.12).translate(d, 0, Math.abs(d) * -0.12))), x, r.y, r.z, true)
    return { image: p.image, ou: [x, r.y + 0.15, r.z], o }
  })
}
export function faireLesCourses(m: Rue): Partie {
  const cibles = m.etals.rayons
  const [px, pz] = [RAYONS.x + 2.25, 1.95]
  const panier = m.mobile('courses', [tube(0.34, 0.25, 0.3, '#e8483f', 0, 0, 0, { t: [1.2, 1, 0.9] }), tube(0.3, 0.3, 0.02, '#7d2a26', 0, 0.28, 0, { t: [1.2, 1, 0.9] }), anneau('#5d6475', 0.34, 0.02, { y: 0.3 }, Math.PI)], px, 0, pz, true)
  const pris: Mesh[] = []
  const liste = melanger(PRODUITS.map((p) => p.image)).slice(0, 4)
  return new Associer(m, {
    id: 'courses', lieu: 'courses', cibles, rayon: 0.55, tours: [liste], taille: 0.62,
    vue: { x: RAYONS.x + 0.35, y: 1.25, z: 0.9, haut: 4, large: 6.3, pente: 0.36 },
    place: [RAYONS.x + 3.02, 0, 1.6, -PI2 + 0.35], bulle: [RAYONS.x, 2.75, 0.6], geste: 'choisir',
    bon: (c, _, rang) => {
      const p = PRODUITS.find((q) => q.image === c.image)!
      const o = m.mobile('courses', p.forme(), c.o.position.x, c.o.position.y, c.o.position.z + 0.1, true)
      pris.push(o)
      m.voler(o, [px + [-0.14, 0.14, -0.1, 0.12][rang], 0.24 + (rang > 1 ? 0.06 : 0), pz + [0.05, -0.05, -0.1, 0.1][rang]], 0.6, 0.7, jouerPop)
      return 0.5
    },
    ranger: () => m.oter(...pris, panier),
  })
}
const PI2 = Math.PI / 2

// ---------- La boulangerie : servir les clients ----------
function vitrine(m: Rue): Cible[] {
  return VITRINE.map((p, i) => {
    const [x, y, z] = [COMPTOIR.x - 1.2 + i * 0.62, 0.9, COMPTOIR.z + 0.08]
    const o = m.mobile('boulangerie', [boite(0.56, 0.03, 0.44, '#ffffff', 0, 0, 0, {}, 0.012), ...p.forme().map((q) => q.scale(p.image === 'baguette' ? 0.85 : 1.1, 1.15, 1.15).translate(0, 0.03, 0))], x, y, z, true)
    return { image: p.image, ou: [x, y + 0.15, z], o }
  })
}
export function servirLesClients(m: Rue): Partie {
  const cibles = m.etals.vitrine
  const porte = lieuDe('boulangerie').porte
  const [cx, cz] = [COMPTOIR.x + 2.75, COMPTOIR.z + 0.95]
  const corps = melanger([() => fabriquerProche('cathy'), () => fabriquerCopain(1), () => fabriquerProche('guy'), () => fabriquerCopain(3), () => fabriquerProche('fany')]).slice(0, 3)
  const clients: Passant[] = []
  const donnes: Mesh[] = []
  let sortie = 0
  const place: Reglages['place'] = [COMPTOIR.x + 0.55, 0, COMPTOIR.z - 0.98, 0.25]
  // La boulangère se pousse un peu et regarde.
  const patronne = m.gens.get('boulangere')!
  if (patronne.poste) patronne.aller({ ...patronne.poste, ou: [COMPTOIR.x - 0.75, COMPTOIR.z - 1.15], geste: 'saluer' }, true)
  return new Associer(m, {
    id: 'servir', lieu: 'boulangerie', cibles, rayon: 0.45, tours: melanger(VITRINE.map((v) => v.image)).slice(0, 3).map((x) => [x]),
    vue: { x: COMPTOIR.x + 0.75, y: 1.2, z: COMPTOIR.z, haut: 4, large: 5.7, pente: 0.34 }, place, bulle: [cx - 0.05, 2.35, cz], taille: 0.85, geste: 'choisir',
    debut: (tour) => {
      const p = new Passant({ id: 'client-' + tour, nom: '', corps: corps[tour](), terrain: m.terrain, vitesse: 2.6 }, m.scene)
      p.muet = true
      p.marcheur.x = porte
      p.marcheur.z = MUR - 0.9
      p.aller({ ou: [cx, cz], angle: -2.1, geste: 'ecouter' })
      clients.push(p)
      m.accueillir(p)
      return 1.7
    },
    bon: (c, tour) => {
      const p = clients[tour]
      const forme = VITRINE.find((v) => v.image === c.image)!.forme
      const o = m.mobile('boulangerie', forme(), c.o.position.x, c.o.position.y + 0.05, c.o.position.z, true)
      donnes.push(o)
      m.joueur.faire('donner')
      m.voler(o, [cx - 0.4, 1, cz - 0.2], 0.65, 0.6, () => {
        o.visible = false
        jouerJuste()
        p.corps.faire('porterObjet', ['porte-' + (c.image === 'patisserie' ? 'tarte' : c.image)])
        m.coeur(cx, 1.9, cz)
        m.joueur.faire('saluer')
      })
      sortie = 1.7
      return 2.1
    },
    image: (dt) => {
      // Servi, il repart, et disparaît une fois dehors.
      if (sortie > 0 && (sortie -= dt) <= 0) clients.at(-1)!.aller({ ou: [porte, MUR - 0.7], angle: 0, geste: 'porterObjet' })
      for (const p of clients) if (p.etat === 'poste' && p.poste!.ou[1] > MUR - 1 && p.corps.groupe.visible) p.corps.groupe.visible = false
    },
    ranger: () => {
      m.oter(...donnes)
      clients.forEach((p) => m.renvoyer(p))
      patronne.aller({ ou: [milieu('boulangerie') - 1.1, 1.7], angle: 0, geste: 'choisir' }, true)
    },
  })
}

// ---------- L'immeuble : le courrier ----------
const NOMS_DES_BOITES: ImageId[] = ['lune', 'etoile', 'coeur', 'fleur', 'poisson', 'pomme', 'soleil', 'canard']
function portes(m: Rue): Cible[] {
  const couleurs = ['#3a6fb0', '#2f8f78', '#c9553f', '#8a5fb0', '#d9902c', '#3f9a5a', '#c0608a', '#4a7f9f']
  return NOMS_DES_BOITES.map((image, i) => {
    const [x, y, z] = [BOITES.x - 0.9 + (i % 4) * 0.6, 1.6 - (i >> 2) * 0.66, 0.31]
    const o = m.mobile('immeuble', [boite(0.55, 0.6, 0.06, couleurs[i], 0, 0, 0, {}, 0.02), boite(0.34, 0.035, 0.03, '#2b2c30', 0, 0.5, 0.03, {}, 0.008)], x, y, z)
    const p = m.afficherPlaque('immeuble', image, 0.38, 0, 0.255, 0.04)
    o.add(p)
    return { image, ou: [x, y + 0.28, z], o }
  })
}
export function distribuerCourrier(m: Rue): Partie {
  const cibles = m.etals.portes
  const plis: Mesh[] = []
  const [x, z] = [BOITES.x + 1.72, 1.45]
  return new Associer(m, {
    id: 'courrier', lieu: 'immeuble', cibles, rayon: 0.42, tours: melanger(NOMS_DES_BOITES).slice(0, 5).map((i) => [i]),
    vue: { x: BOITES.x + 0.35, y: 1.35, z: 0.6, haut: 3.2, large: 4, pente: 0.18 }, place: [x, 0, z, -PI2 - 0.45], bulle: [x - 0.1, 2.15, z], taille: 0.72, geste: 'donner',
    debut: () => {
      m.joueur.faire('donner')
      const o = m.mobile('immeuble', lettre(), x - 0.42, 0.98, z - 0.1, true)
      o.rotation.y = 0.35
      plis.push(o)
      return 0.45
    },
    bon: (c) => {
      const o = plis.at(-1)!
      o.rotation.y = 0
      m.voler(o, [c.ou[0], c.ou[1] + 0.12, 0.36], 0.5, 0.25, () => { o.visible = false; jouerPop(); m.feter({ x: c.ou[0], z: 0.5 }, 2, c.ou[1] - 0.1) })
      return 0.8
    },
    ranger: () => m.oter(...plis),
  })
}

// ---------- La pharmacie : ranger les boîtes ----------
const FORMES: ImageId[] = ['rond', 'carre', 'triangle', 'etoile']
const COULEURS = ['#3a8ee6', '#ffc531', '#2fb37c', '#ff9a3c']
function cases(m: Rue): Cible[] {
  return FORMES.map((image, i) => {
    const [x, y, z] = [CASIERS.x - 0.68 + i * 0.6, 1.35, 0.32]
    const o = m.mobile('pharmacie', [boite(0.54, 0.05, 0.36, '#ffffff', 0, 0, 0, {}, 0.02), boite(0.54, 0.44, 0.04, '#ffffff', 0, 0, 0.17, {}, 0.02), boite(0.54, 0.6, 0.04, '#dff3e6', 0, 0, -0.17, {}, 0.02), ...[-1, 1].map((s) => boite(0.04, 0.5, 0.36, '#eaf7ee', s * 0.25, 0, 0, {}, 0.02))], x, y, z, true)
    const p = m.afficherPlaque('pharmacie', image, 0.36, 0, 0.22, 0.2, '#ffffff', COULEURS[i])
    o.add(p)
    return { image, ou: [x, y + 0.22, z], o }
  })
}
export function rangerLesBoites(m: Rue): Partie {
  const cibles = m.etals.cases
  const plaques: Mesh[] = []
  const boites: Mesh[] = []
  const [x, z] = [CASIERS.x + 1.98, 1.6]
  const tours = melanger([...FORMES, ...melanger(FORMES).slice(0, 2)]).map((i) => [i])
  return new Associer(m, {
    id: 'ranger', lieu: 'pharmacie', cibles, rayon: 0.42, tours,
    vue: { x: CASIERS.x + 0.72, y: 1.35, z: 0.6, haut: 3.1, large: 4.1, pente: 0.2 }, place: [x, 0, z, -PI2 - 0.35], bulle: [x - 0.1, 2.15, z], taille: 0.72, geste: 'donner',
    debut: (tour) => {
      m.joueur.faire('donner')
      const i = FORMES.indexOf(tours[tour][0])
      const o = m.mobile('pharmacie', [boite(0.27, 0.27, 0.2, '#ffffff', 0, 0, 0, {}, 0.02), boite(0.275, 0.07, 0.205, COULEURS[i], 0, 0, 0, {}, 0.015)], x - 0.44, 0.95, z - 0.08, true)
      const p = m.afficherPlaque('pharmacie', FORMES[i], 0.17, 0, 0.17, 0.105, '#ffffff', COULEURS[i])
      o.add(p)
      plaques.push(p)
      boites.push(o)
      return 0.45
    },
    bon: (c) => {
      const o = boites.at(-1)!
      m.voler(o, [c.ou[0] + (Math.random() - 0.5) * 0.12, 1.45, 0.3], 0.55, 0.5, () => { jouerPop(); m.feter({ x: c.ou[0], z: 0.5 }, 2, c.ou[1]) })
      return 0.8
    },
    ranger: () => m.oter(...boites, ...plaques),
  })
}

/** Ce qui est toujours à l'étal, et que les jeux font toucher. */
export const garnir = (m: Rue) => ({ rayons: rayons(m), vitrine: vitrine(m), portes: portes(m), cases: cases(m), jardin: jardin(m) })
