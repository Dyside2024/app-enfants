import type { Mesh } from 'three'
import { bille, boite, tube } from '../../appartement/decor/formes'
import { capsule } from '../../appartement/personnages/formes'
import { jouerBip, jouerBrosse, jouerDing, jouerEau, jouerFlamme, jouerJuste, jouerMarteau, jouerPop, jouerRire, jouerScie, jouerTape } from '../../ui/bruitages'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import { alea, serie, touffe } from '../decor/nature'
import type { ActiviteId } from './activites'
import { baguette, nichoir, nounours, oiseau, PRODUITS, scie } from './objets'
import { CAISSE, CHEZ_NOUS, ETABLI, FOUR, PETRIN, SOIN, TOISE, type LieuId } from './plan'
import type { Rue } from './rue'

/*
 * Les activités qui se font pas à pas : on tape, on frotte, et l'objet avance. La main animée montre toujours la suite.
 * Une activité = une liste d'étapes ; `Etapes` s'occupe du doigt, du temps et de la fête à la fin.
 */

type Trois = [x: number, y: number, z: number]
type Place = [x: number, y: number, z: number, angle: number]
export interface Etape {
  /** Où toucher, et à quelle distance cela compte encore. */
  ou: Trois
  rayon?: number
  sorte: 'tape' | 'frotte'
  /** Le nombre de touchers, ou la longueur à frotter. */
  combien: number
  /** Vers où la main animée glisse. */
  vers?: Trois
  geste?: string
  objets?: readonly string[]
  place?: Place
  debut?: () => void
  /** L'avancée, de 0 à 1, à chaque image. */
  pendant?: (k: number, dt: number) => void
  coup?: (n: number) => void
  fin?: () => void
  /** Le temps avant l'étape suivante. */
  pause?: number
}

export class Etapes implements Partie {
  private m: Rue
  private id: ActiviteId
  private etapes: Etape[]
  private place: Place
  private n = 0
  private fait = 0
  private k = 0
  private pause = 0
  private repos = 0
  private reste = 0
  private avant: { x: number; y: number } | null = null
  private depuis = 0
  private ranger: () => void
  private vue: Cadre
  constructor(m: Rue, id: ActiviteId, vue: Cadre, place: Place, etapes: Etape[], ranger: () => void = () => {}) {
    this.m = m
    this.id = id
    this.vue = vue
    this.place = place
    this.etapes = etapes
    this.ranger = ranger
    this.commencer()
  }
  cadre = () => this.vue
  private get e(): Etape | undefined {
    return this.etapes[this.n]
  }
  private commencer() {
    const { e } = this
    if (!e) return
    this.fait = this.k = 0
    this.repos = 0
    this.avant = null
    if (e.place) this.place = e.place
    this.m.joueur.faire(e.geste, e.objets)
    e.debut?.()
  }
  toucher(d: Doigt) {
    const { e, m } = this
    if (!e || this.pause > 0) return
    if (d.sorte === 'leve') {
      this.avant = null
      return
    }
    const dedans = m.pres(d.ecran, ...e.ou, e.rayon ?? 0.6)
    const pas = this.avant ? Math.hypot(d.ecran.x - this.avant.x, d.ecran.y - this.avant.y) : 0
    this.avant = { x: d.ecran.x, y: d.ecran.y }
    if (!dedans) return
    if (e.sorte === 'tape') {
      if (d.sorte !== 'pose') return
      this.fait++
      e.coup?.(this.fait)
    } else {
      const n = Math.floor(this.fait / 0.22)
      // Un simple toucher avance un peu aussi : un petit doigt n'arrive pas toujours à glisser.
      this.fait += d.sorte === 'pose' ? e.combien * 0.09 : Math.min(0.25, pas)
      if (d.sorte === 'pose' || Math.floor(this.fait / 0.22) !== n) e.coup?.(Math.floor(this.fait / 0.22))
    }
    this.repos = 0
    this.depuis++
  }
  image(dt: number) {
    const { m, e } = this
    m.glisser(...this.place, dt)
    this.repos += dt
    if (!e) {
      if ((this.reste -= dt) <= 0) m.arreterPartie()
      return
    }
    const but = Math.min(1, this.fait / e.combien)
    this.k += (but - this.k) * Math.min(1, dt * 12)
    e.pendant?.(this.k, dt)
    if (this.pause > 0) {
      if ((this.pause -= dt) > 0) return
      this.n++
      if (this.e) this.commencer()
      else {
        this.reste = 2.6
        const { x, z } = m.joueur.groupe.position
        m.reussir(this.id, x, z)
      }
    } else if (but >= 1) {
      e.pendant?.(1, dt)
      e.fin?.()
      this.pause = e.pause ?? 0.6
    }
  }
  indice(): Indice | null {
    const { e } = this
    return e && this.pause <= 0 && this.repos > (this.depuis ? 1.4 : 0.3) ? { de: e.ou, vers: e.vers } : null
  }
  finir() {
    this.ranger()
    const [x, , z] = this.place
    this.m.placer(x, z)
  }
}

const PI = Math.PI
const mobile = (m: Rue, id: LieuId) => (g: Parameters<Rue['mobile']>[1], x: number, y: number, z: number, ombre = true): Mesh => m.mobile(id, g, x, y, z, ombre)

// ---------- La maison : arroser les fleurs du hall ----------
/** Les trois pots : les fleurs restent ouvertes une fois arrosées. */
export function jardin(m: Rue) {
  const poser = mobile(m, 'maison')
  const couleurs = [['#e8483f', '#ffc531'], ['#e85d9e', '#ffffff'], ['#8e6cef', '#ffd84d']]
  return CHEZ_NOUS.pots.map((p, i) => {
    poser([tube(0.27, 0.19, 0.34, ['#cf7d55', '#3b8f86', '#e0902c'][i]), tube(0.285, 0.285, 0.05, ['#dd8f66', '#4aa399', '#eda545'][i], 0, 0.31), tube(0.25, 0.25, 0.02, '#5a3a26', 0, 0.35)], p.x, 0, p.z)
    const tige = poser([...serie(9, (k) => touffe(['#4f9d5b', '#6cb35e'][k % 2], Math.sin(k * 2.4) * 0.17, 0.1 + alea(k + i) * 0.3, Math.cos(k * 2.4) * 0.15, [0.09, 0.17, 0.09])), ...serie(5, (k) => tube(0.012, 0.015, 0.5, '#4f9d5b', Math.sin(k * 1.26) * 0.12, 0, Math.cos(k * 1.26) * 0.12))], p.x, 0.36, p.z)
    const fleurs = poser(serie(5, (k) => [...serie(6, (q) => bille(couleurs[i][0], Math.sin(k * 1.26) * 0.14 + Math.sin(q * 1.047) * 0.065, 0.55 + (k % 2) * 0.09 + Math.cos(q * 1.047) * 0.065, Math.cos(k * 1.26) * 0.13 + 0.03, [0.045, 0.045, 0.025])), bille(couleurs[i][1], Math.sin(k * 1.26) * 0.14, 0.55 + (k % 2) * 0.09, Math.cos(k * 1.26) * 0.13 + 0.05, 0.035)]).flat(), p.x, 0.36, p.z)
    tige.scale.set(1, 0.35, 1)
    fleurs.scale.setScalar(0.001)
    return { tige, fleurs }
  })
}
export function arroser(m: Rue): Partie {
  const plantes = m.etals.jardin
  plantes.forEach(({ tige, fleurs }) => { tige.scale.y = 0.35; fleurs.scale.setScalar(0.001) })
  // L'eau tombe de l'arrosoir tant que l'on frotte.
  const pluie = (x: number, z: number) => {
    jouerEau()
    for (let i = 0; i < 9; i++) m.eau.lancer({ x: x + 0.02 + (Math.random() - 0.5) * 0.12, y: 1, z: z - 0.18 + (Math.random() - 0.5) * 0.1, vx: (Math.random() - 0.5) * 0.3, vy: -0.4, vz: 0.35, duree: 0.42, taille: 0.026, grossit: 0, gravite: 6 }, '#7cc7ee')
  }
  return new Etapes(m, 'arroser', { x: CHEZ_NOUS.pots[1].x + 0.1, y: 0.75, z: 2.3, haut: 3, large: 4.4, pente: 0.34 }, [CHEZ_NOUS.pots[0].x, 0, 1.72, 0], CHEZ_NOUS.pots.map((p, i) => ({
    ou: [p.x, 0.7, p.z], vers: [p.x + 0.35, 0.9, p.z], rayon: 0.6, sorte: 'frotte', combien: 1.6, geste: 'arroser', objets: ['arrosoir'], place: [p.x + 0.16, 0, 1.62, 0],
    coup: () => pluie(p.x, p.z),
    pendant: (k) => {
      plantes[i].tige.scale.set(1, 0.35 + k * 0.65, 1)
      plantes[i].fleurs.scale.setScalar(Math.max(0.001, (k - 0.45) / 0.55))
    },
    fin: () => {
      jouerJuste()
      m.feter(p, 4, 1.1)
    },
  })))
}

// ---------- Le magasin : passer les articles à la caisse ----------
export function passerEnCaisse(m: Rue): Partie {
  const poser = mobile(m, 'courses')
  const [x, y] = [CAISSE.x - 0.1, 0.83]
  const choix = [0, 3, 1, 4, 5, 2]
  const articles = choix.map((q, i) => poser(PRODUITS[q].forme(), x, y, CAISSE.z + 0.12 + i * 0.27))
  const sac = poser([boite(0.5, 0.42, 0.34, '#d9b27c', 0, 0, 0, {}, 0.03), ...[-1, 1].map((s) => capsule('#a87a48', 0.018, 0.22, { x: 0, y: 0.45, z: s * 0.15, rz: PI / 2 }))], CAISSE.x - 0.28, 0.8, CAISSE.z - 1)
  const rayon = poser([boite(0.52, 0.012, 0.03, '#ff4d4d', 0, 0, 0, {}, 0.004)], x, 0.83, CAISSE.z - 0.45)
  const place: Place = [CAISSE.x - 1.02, 0, CAISSE.z - 0.35, PI / 2 - 0.25]
  return new Etapes(m, 'caisse', { x: CAISSE.x - 0.1, y: 1, z: CAISSE.z - 0.1, haut: 3.5, large: 3.4, pente: 0.5 }, place, articles.map((o, i) => ({
    ou: [x, y + 0.14, CAISSE.z + 0.12], vers: [x, y + 0.14, CAISSE.z - 0.45], rayon: 0.4, sorte: 'tape', combien: 1, geste: i % 2 ? 'melanger' : 'donner', pause: 0.95,
    // Le tapis roulant avance.
    debut: () => articles.slice(i).forEach((a, k) => m.voler(a, [x, y, CAISSE.z + 0.12 + k * 0.27], 0.3, 0)),
    fin: () => m.voler(o, [x, y, CAISSE.z - 0.45], 0.28, 0.05, () => {
      jouerBip(true)
      rayon.scale.set(1.15, 6, 2)
      m.voler(rayon, [rayon.position.x, rayon.position.y, rayon.position.z], 0.2, 0, () => rayon.scale.setScalar(1))
      m.voler(o, [sac.position.x + (i % 3 - 1) * 0.12, 1.02 + (i > 2 ? 0.1 : 0), sac.position.z + (i % 2 ? 0.05 : -0.05)], 0.45, 0.45, jouerPop)
    }),
  })), () => m.oter(...articles, sac, rayon))
}

// ---------- La boulangerie : pétrir, façonner, cuire ----------
export function faireDuPain(m: Rue): Partie {
  const poser = mobile(m, 'boulangerie')
  const y = 0.82
  const pate = poser([bille('#f7e8c8', 0, 0.17, 0, [0.29, 0.17, 0.25]), ...serie(9, (i) => bille('#ffffff', Math.sin(i * 2.4) * 0.22, 0.17 + (i % 3) * 0.05, Math.cos(i * 2.4) * 0.18, 0.02))], PETRIN.x, y, PETRIN.z)
  const farine = poser(serie(26, (i) => bille('#fffdf6', Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.6, 0, Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.3, [0.05, 0.004, 0.05])), PETRIN.x, y + 0.004, PETRIN.z, false)
  const coupes = serie(3, (i) => {
    const o = poser([bille('#d9b27c', 0, 0, 0, [0.075, 0.012, 0.022])], PETRIN.x - 0.26 + i * 0.26, y + 0.17, PETRIN.z + 0.02, false)
    o.rotation.y = 0.7
    o.visible = false
    return o
  })
  const pain = poser(baguette(0.85), FOUR.x, 0.75, FOUR.z + 0.5)
  pain.visible = false
  let ecrase = 0
  const place: Place = [PETRIN.x, 0, PETRIN.z - 0.93, 0]
  const bouche: Trois = [FOUR.x, 0.95, FOUR.z + 0.62]
  return new Etapes(m, 'pain', { x: PETRIN.x - 0.1, y: 1.05, z: PETRIN.z - 0.7, haut: 3.7, large: 3.8, pente: 0.36 }, place, [
    {
      ou: [PETRIN.x, y + 0.15, PETRIN.z], sorte: 'tape', combien: 6, geste: 'petrir',
      coup: () => { ecrase = 1; jouerTape() },
      pendant: (_, dt) => {
        ecrase = Math.max(0, ecrase - dt * 4)
        pate.scale.set(1 + ecrase * 0.35, 1 - ecrase * 0.45, 1 + ecrase * 0.25)
      },
    },
    { ou: [PETRIN.x - 0.3, y + 0.12, PETRIN.z], vers: [PETRIN.x + 0.35, y + 0.12, PETRIN.z], rayon: 0.75, sorte: 'frotte', combien: 2.2, geste: 'petrir', coup: jouerBrosse, pendant: (k) => pate.scale.set(1 + k * 0.6, 1 - k * 0.42, 1 - k * 0.52) },
    {
      ou: [PETRIN.x, y + 0.15, PETRIN.z], rayon: 0.7, sorte: 'tape', combien: 3, geste: 'melanger',
      coup: (n) => { coupes[n - 1].visible = true; jouerPop() },
    },
    {
      ou: [PETRIN.x, y + 0.15, PETRIN.z], vers: bouche, rayon: 1, sorte: 'tape', combien: 1, geste: 'donner', pause: 2.6,
      fin: () => {
        coupes.forEach((o) => (o.visible = false))
        farine.visible = false
        m.voler(pate, bouche, 0.8, 0.5, () => {
          pate.visible = false
          jouerFlamme()
          for (let i = 0; i < 14; i++) m.etincelles.lancer({ x: FOUR.x + (Math.random() - 0.5) * 0.5, y: 0.7, z: FOUR.z + 0.7, vx: (Math.random() - 0.5) * 0.3, vy: 0.4 + Math.random() * 0.7, vz: 0.1, duree: 0.9 + Math.random() * 0.8, taille: 0.05, grossit: 0 }, i % 2 ? '#ff9a3c' : '#ffd24a')
        })
      },
    },
    {
      ou: bouche, rayon: 0.9, sorte: 'tape', combien: 1, pause: 1,
      debut: () => { jouerDing(); pain.visible = true },
      fin: () => m.voler(pain, [PETRIN.x, y, PETRIN.z], 0.8, 0.5, () => { jouerJuste(); m.feter(PETRIN, 6, 1.3); pain.visible = false; m.joueur.faire('boire', ['baguetteMain']) }),
    },
  ], () => m.oter(pate, farine, pain, ...coupes))
}

// ---------- Le bricolage : un nichoir pour l'oiseau ----------
export function nichoirEnBois(m: Rue): Partie {
  const poser = mobile(m, 'bricolage')
  const y = 0.82
  const [x, z] = [ETABLI.x, ETABLI.z]
  const gauche = poser([boite(0.75, 0.06, 0.32, '#e6c08a', 0, 0, 0, {}, 0.01)], x - 0.26, y, z)
  const droite = poser([boite(0.45, 0.06, 0.32, '#e6c08a', 0, 0, 0, {}, 0.01)], x + 0.345, y, z)
  const lame = poser(scie().map((q) => q.rotateY(PI / 2 - 0.55)), x + 0.115, y + 0.08, z)
  const brut = poser(nichoir(), x, y, z)
  const peint = poser(nichoir('#ffc531', '#e8483f'), x, y, z)
  const clous = serie(5, (i) => { const o = poser([tube(0.014, 0.01, 0.13, '#8d95a8'), tube(0.028, 0.028, 0.012, '#c3c8d0', 0, 0.13)], x - 0.17 + i * 0.085, y + 0.5 - Math.abs(i - 2) * 0.075, z + 0.1); o.visible = false; return o })
  const ami = poser(oiseau(), x - 2.4, 2.6, z + 0.4)
  brut.visible = peint.visible = ami.visible = false
  ami.rotation.y = 0.9
  const place: Place = [x - 0.05, 0, z - 0.95, 0]
  const sciure = () => { jouerScie(); for (let i = 0; i < 4; i++) m.eau.lancer({ x: x + 0.115, y: y + 0.05, z: z + 0.15, vx: (Math.random() - 0.5) * 0.8, vy: 0.5, vz: 0.4, duree: 0.5, taille: 0.018, grossit: 0, gravite: 5 }, '#f3d9a8') }
  return new Etapes(m, 'nichoir', { x, y: 1.05, z: z - 0.4, haut: 3.1, large: 3.3, pente: 0.36 }, place, [
    {
      ou: [x + 0.11, y + 0.1, z - 0.12], vers: [x + 0.11, y + 0.1, z + 0.3], rayon: 0.6, sorte: 'frotte', combien: 2, geste: 'scier', coup: sciure,
      pendant: (k) => { lame.position.z = z + Math.sin(k * 40) * 0.12; lame.position.x = x + 0.115 + Math.sin(k * 40) * 0.07; lame.position.y = y + 0.1 - k * 0.07 },
      fin: () => { lame.visible = false; jouerPop(); m.voler(droite, [x + 0.52, y, z], 0.35, 0.12) }, pause: 0.8,
    },
    {
      ou: [x, y + 0.42, z], rayon: 0.6, sorte: 'tape', combien: 5, geste: 'taperMarteau', objets: ['marteauMain'],
      debut: () => { gauche.visible = droite.visible = false; brut.visible = true; clous.forEach((o) => (o.visible = true)); jouerPop() },
      coup: (n) => { jouerMarteau(); clous[n - 1].position.y -= 0.11 },
      fin: () => clous.forEach((o) => (o.visible = false)),
    },
    {
      ou: [x - 0.15, y + 0.2, z + 0.1], vers: [x + 0.2, y + 0.35, z + 0.1], rayon: 0.6, sorte: 'frotte', combien: 2, geste: 'frotter', objets: ['rouleauMain'], coup: jouerBrosse,
      debut: () => (peint.visible = true),
      pendant: (k) => peint.scale.set(1.012, Math.max(0.01, k) * 1.012, 1.012),
      fin: () => { brut.visible = false; jouerJuste() },
    },
    {
      ou: [x, y + 0.25, z + 0.1], rayon: 0.7, sorte: 'tape', combien: 1, pause: 1.6, geste: 'encourager',
      fin: () => { ami.visible = true; m.voler(ami, [x, y + 0.5, z], 1.1, 0.35, () => { ami.rotation.y = 0; jouerDing(); m.feter(ETABLI, 6, 1.5); m.accrocherNichoir() }) },
    },
  ], () => m.oter(gauche, droite, lame, brut, peint, ami, ...clous))
}

// ---------- La pharmacie : soigner le nounours ----------
export function soignerNounours(m: Rue): Partie {
  const poser = mobile(m, 'pharmacie')
  const [x, y, z] = [SOIN.x + 0.12, 0.82, SOIN.z]
  const ours = poser(nounours(0.92), x, y, z)
  const taches = ([[-0.1, 0.66, 0.18, 0.055], [0.12, 0.3, 0.17, 0.07], [-0.16, 0.12, 0.35, 0.05]] as const).map(([a, b, c, r]) => poser([bille('#6b4a30', 0, 0, 0, [r, r * 0.85, 0.02]), bille('#7d5a3c', r * 0.9, r * 0.5, 0, [r * 0.5, r * 0.4, 0.016])], x + a, y + b, z + c, false))
  const pansements = ([[0.09, 0.72, 0.165, 0.5], [-0.2, 0.33, 0.14, -0.7], [0.155, 0.13, 0.335, 0.3]] as const).map(([a, b, c, r], i) => {
    const o = poser([boite(0.17, 0.065, 0.02, ['#f58fae', '#7cc7ee', '#ffc531'][i], 0, -0.03, 0, {}, 0.02), boite(0.06, 0.055, 0.024, '#fff8ec', 0, -0.027, 0, {}, 0.01)], x + a, y + b, z + c, false)
    o.rotation.z = r
    o.visible = false
    return o
  })
  const place: Place = [SOIN.x - 1.18, 0, SOIN.z + 0.12, PI / 2 - 0.45]
  return new Etapes(m, 'nounours', { x: x - 0.45, y: 1.05, z, haut: 2.7, large: 2.9, pente: 0.22 }, place, [
    {
      ou: [x - 0.1, y + 0.5, z + 0.2], vers: [x + 0.15, y + 0.2, z + 0.25], rayon: 0.55, sorte: 'frotte', combien: 2.4, geste: 'frotter', objets: ['eponge'],
      coup: () => { jouerBrosse(); m.eau.lancer({ x: x + (Math.random() - 0.5) * 0.4, y: y + 0.4 + Math.random() * 0.4, z: z + 0.3, vx: 0, vy: 0.3, vz: 0, duree: 0.8, taille: 0.05, grossit: 0.03 }, '#ffffff') },
      pendant: (k) => taches.forEach((o, i) => { const q = Math.max(0, Math.min(1, k * 3 - i)); o.scale.setScalar(Math.max(0.001, 1 - q)) }),
      fin: jouerJuste,
    },
    ...pansements.map((o): Etape => ({
      ou: [o.position.x, o.position.y, o.position.z], rayon: 0.42, sorte: 'tape', combien: 1, geste: 'donner', pause: 0.45,
      fin: () => { o.visible = true; jouerPop(); m.feter({ x: o.position.x, z: z + 0.2 }, 1, o.position.y - 0.2) },
    })),
    {
      ou: [x, y + 0.45, z + 0.15], rayon: 0.6, sorte: 'tape', combien: 1, geste: 'encourager', pause: 1.6,
      fin: () => { jouerRire(1.6); m.joueur.faire('applaudir'); m.voler(ours, [x, y, z], 0.6, 0.35); pansements.forEach((o) => m.voler(o, [o.position.x, o.position.y, o.position.z], 0.6, 0.35)); for (let i = 0; i < 5; i++) m.coeur(x, y + 0.8, z + 0.2) },
    },
  ], () => m.oter(ours, ...taches, ...pansements))
}

// ---------- La pharmacie : la toise ----------
export function toiser(m: Rue): Partie {
  const poser = mobile(m, 'pharmacie')
  const [x, z] = [TOISE.x, 0.62]
  const curseur = poser([boite(0.62, 0.06, 0.34, '#e8483f', 0, 0, 0.14, {}, 0.02), boite(0.2, 0.16, 0.08, '#c23b34', 0, -0.03, -0.02, {}, 0.02)], x, 2.25, 0.24)
  const ours = poser(nounours(1.05), x, 0.02, 0.5)
  ours.visible = false
  const soignante = m.gens.get('pharmacienne')!
  const marques: Mesh[] = []
  const mesurer = (haut: () => number, image: 'maman' | 'nounours' | 'coeur' | 'pharmacienne', cote: number): Pick<Etape, 'ou' | 'vers' | 'rayon' | 'sorte' | 'combien' | 'pendant' | 'coup' | 'fin' | 'pause'> => ({
    ou: [x, 2.2, 0.5], vers: [x, 1.4, 0.5], rayon: 1.3, sorte: 'frotte', combien: 1.1, pause: 1.5, coup: jouerPop,
    pendant: (k) => { curseur.position.y = 2.25 + (haut() - 2.25) * k },
    fin: () => { jouerDing(); marques.push(m.afficherPlaque('pharmacie', image, 0.3, x + cote * 0.42, haut() + 0.03, 0.24, '#ffffff', '#e8483f')); m.feter({ x, z }, 5, haut()) },
  })
  const cote: Place = [x - 1.05, 0, 0.95, 0.75]
  return new Etapes(m, 'toise', { x: x - 0.25, y: 1.15, z: 0.4, haut: 3.1, large: 2.9, pente: 0.16 }, [x, 0, z, 0], [
    { ...mesurer(() => m.joueur.hauteur + 0.02, 'coeur', -1), place: [x, 0, z, 0] },
    { ...mesurer(() => 0.92, 'nounours', 1), place: cote, geste: 'encourager', debut: () => { ours.visible = true; jouerPop() } },
    {
      ...mesurer(() => soignante.corps.hauteur + 0.02, 'pharmacienne', -1), geste: 'saluer',
      debut: () => { ours.position.x = x + 0.72; ours.scale.setScalar(0.8); soignante.etat = 'mene'; soignante.corps.faire(); soignante.corps.groupe.position.set(x, 0, z); soignante.corps.groupe.rotation.y = 0 },
    },
  ], () => {
    m.oter(curseur, ours, ...marques)
    if (soignante.etat === 'mene' && soignante.poste) soignante.aller(soignante.poste, true)
  })
}
