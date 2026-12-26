import { Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three'
import { souder } from '../modules/jeux/course3d/outils'
import { jouerBrosse, jouerClapotis, jouerPop, jouerRessort } from '../ui/bruitages'
import type { Marcheur } from './deplacement'
import type { Pantin } from './famille/pantin'
import type { Signe, Signes } from './famille/signes'
import { boule, serie } from './personnages/formes'
import type { Coin, CoinId } from './plan'

/*
 * Les coins où l'enfant fait quelque chose sur place : sauter sur le lit des parents, se laver les dents, prendre son bain.
 * Il y va, s'installe, et continue jusqu'à ce qu'on touche l'écran (les dents s'arrêtent toutes seules).
 */

interface Jeu {
  geste: string
  objets?: string[]
  /** La place finale de l'enfant : sur le lit, dans la baignoire. */
  pose: { x: number; y: number; z: number; angle: number }
  signe: Signe
  /** Hauteur des signes, et temps entre deux. */
  haut: number
  tous: number
  son: () => void
  rythme: number
  /** Secondes ; sans durée, l'enfant s'arrête quand il veut. */
  duree?: number
}

const JEUX: Record<CoinId, Jeu> = {
  // Le rythme suit les sauts du geste « sauterLit ».
  sauter: { geste: 'sauterLit', pose: { x: 11.15, y: 0.56, z: 18.35, angle: 0.25 }, signe: 'etoile', haut: 1.9, tous: 1.1, son: jouerRessort, rythme: Math.PI / 4.2 },
  dents: { geste: 'dents', objets: ['brosseADents'], pose: { x: 12.5, y: 0, z: 12.2, angle: 0.35 }, signe: 'savon', haut: 1, tous: 0.7, son: jouerBrosse, rythme: 0.55, duree: 12 },
  bain: { geste: 'bain', objets: ['mousseTete'], pose: { x: 13, y: -0.06, z: 14.36, angle: 0 }, signe: 'savon', haut: 0.95, tous: 0.5, son: jouerClapotis, rythme: 2.6 },
}

/** Le tas de mousse qui remplit la baignoire. */
const mousse = () =>
  souder(
    serie(46, (i) => {
      const a = (n: number) => {
        const s = Math.sin(i * 12.9 + n * 78.2) * 43758.5
        return s - Math.floor(s)
      }
      const r = 0.11 + a(3) * 0.1
      return boule(i % 5 ? '#ffffff' : '#e6f5fb', -0.95 + (i / 45) * 1.9, 0.02 + a(2) * 0.1, (a(1) - 0.5) * 0.72, [r * 1.15, r, r])
    }),
  )

export class Coins {
  coin: Coin | null = null
  private etape: 'va' | 'monte' | 'joue' | 'descend' = 'va'
  private t = 0
  /** 0 = debout devant, 1 = installé. */
  private place = 0
  private sons = 0
  private signes = 0
  private mousse: Mesh
  private marcheur: Marcheur
  private pantin: Pantin
  private lanceur: Signes
  private prevenir: (id: CoinId | null) => void

  constructor(scene: Scene, marcheur: Marcheur, pantin: Pantin, lanceur: Signes, prevenir: (id: CoinId | null) => void) {
    this.marcheur = marcheur
    this.pantin = pantin
    this.lanceur = lanceur
    this.prevenir = prevenir
    this.mousse = new Mesh(mousse(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
    this.mousse.position.set(12.75, 0.52, 14.4)
    this.mousse.visible = false
    scene.add(this.mousse)
  }

  /** L'enfant est sur un meuble ou en train d'en descendre : il ne marche pas. */
  get installe() {
    return this.coin !== null && this.etape !== 'va'
  }

  commencer(coin: Coin) {
    if (this.coin) return
    this.coin = coin
    this.etape = 'va'
    this.t = 0
    this.marcheur.aller({ x: coin.devant[0], z: coin.devant[1] }, true)
    this.prevenir(coin.id)
  }

  quitter() {
    if (!this.coin || this.etape === 'descend') return
    if (this.etape === 'va') return this.finir()
    this.etape = 'descend'
    this.pantin.faire()
  }

  private finir() {
    this.coin = null
    this.place = 0
    this.pantin.faire()
    this.prevenir(null)
  }

  /** Après la marche : place l'enfant sur le meuble. */
  image(dt: number) {
    const bain = this.coin?.id === 'bain' && this.etape !== 'va' && this.etape !== 'descend'
    const m = this.mousse
    const taille = Math.max(0, Math.min(1, m.scale.y + (bain ? dt * 1.6 : -dt * 1.2)))
    m.visible = taille > 0.02 && (bain || m.visible)
    m.scale.y = m.visible ? Math.max(0.02, taille) : 0.02

    if (!this.coin) return
    const jeu = JEUX[this.coin.id]
    const j = this.marcheur
    this.t += dt
    if (this.etape === 'va') {
      if (!j.arrive && this.t < 7) return
      if (Math.hypot(j.x - this.coin.devant[0], j.z - this.coin.devant[1]) > 0.6) return this.finir()
      j.arreter()
      this.etape = 'monte'
      this.sons = this.signes = 0
      return
    }
    if (this.etape === 'monte') {
      this.place = Math.min(1, this.place + dt / 0.55)
      if (this.place === 1) {
        this.etape = 'joue'
        this.t = 0
        this.pantin.faire(jeu.geste, jeu.objets)
      }
    } else if (this.etape === 'descend') {
      this.place = Math.max(0, this.place - dt / 0.45)
      if (this.place === 0) return this.finir()
    } else {
      this.sons -= dt
      this.signes -= dt
      if (this.sons < 0) {
        this.sons += jeu.rythme
        jeu.son()
      }
      if (this.signes < 0) {
        this.signes = jeu.tous
        this.lanceur.lancer(jeu.signe, new Vector3(jeu.pose.x + (Math.random() - 0.5) * 1.1, jeu.haut, jeu.pose.z), 0.16 + Math.random() * 0.14)
      }
      if (jeu.duree && this.t > jeu.duree) {
        // Des dents toutes propres !
        for (let i = 0; i < 6; i++) this.lanceur.lancer('etoile', new Vector3(j.x + (Math.random() - 0.5) * 0.7, 0.9 + Math.random() * 0.4, j.z), 0.32)
        jouerPop()
        this.quitter()
      }
    }
    const k = this.place * this.place * (3 - 2 * this.place)
    const g = this.pantin.groupe
    const { x, y, z, angle } = jeu.pose
    const saut = y ? Math.sin(this.place * Math.PI) * 0.45 : 0
    g.position.set(j.x + (x - j.x) * k, y * k + saut, j.z + (z - j.z) * k)
    g.rotation.y = j.angle + Math.atan2(Math.sin(angle - j.angle), Math.cos(angle - j.angle)) * k
  }
}
