import { Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three'
import { souder } from '../modules/jeux/course3d/outils'
import { jouerBille, jouerBrosse, jouerClapotis, jouerPlouf, jouerPop, jouerRessort, jouerSerie } from '../ui/bruitages'
import type { Marcheur } from './deplacement'
import type { ImageId } from './famille/images'
import { BASSIN, type Balles } from './jouets/balles'
import type { Pantin } from './famille/pantin'
import type { Signe, Signes } from './famille/signes'
import { formeJouet } from './jouets/formes'
import { boule, serie } from './personnages/formes'
import { autourDeLaTable, TABLE, type Coin, type CoinId } from './plan'

/*
 * Les coins où l'enfant fait quelque chose sur place : sauter sur le lit des parents, se laver les dents, prendre son bain,
 * plonger dans la piscine à balles, se coucher dans son lit, regarder par la fenêtre, manger à table avec la famille.
 * Il y va, s'installe, et continue jusqu'à ce qu'on touche l'écran (les dents s'arrêtent toutes seules).
 */

interface Jeu {
  geste: string
  objets?: string[]
  /** La place finale de l'enfant : sur le lit, dans la baignoire. */
  pose: { x: number; y: number; z: number; angle: number }
  /** Couché sur le dos. */
  couche?: boolean
  signe: Signe
  /** Hauteur des signes, et temps entre deux. */
  haut: number
  tous: number
  son: () => void
  rythme: number
  /** Secondes ; sans durée, l'enfant s'arrête quand il veut. */
  duree?: number
}

const [CHAISE_X, CHAISE_Z] = autourDeLaTable(TABLE.places.enfant, TABLE.siege)

// La guitare et l'emplacement de l'animal, eux, ouvrent un écran (concert/, animaux/Amis.tsx).
const JEUX: Record<Exclude<CoinId, 'guitare' | 'animaux'>, Jeu> = {
  // `y` = la hauteur du coussin : l'enfant y pose les fesses.
  table: { geste: 'manger', objets: ['fourchette'], pose: { x: CHAISE_X, y: 0.6, z: CHAISE_Z, angle: Math.atan2(TABLE.x - CHAISE_X, TABLE.z - CHAISE_Z) }, signe: 'coeur', haut: 1.7, tous: 6, son: () => {}, rythme: 9 },
  // Le rythme suit les sauts du geste « sauterLit ».
  sauter: { geste: 'sauterLit', pose: { x: 11.15, y: 0.56, z: 18.35, angle: 0.25 }, signe: 'etoile', haut: 1.9, tous: 1.1, son: jouerRessort, rythme: Math.PI / 4.2 },
  dents: { geste: 'dents', objets: ['brosseADents'], pose: { x: 12.5, y: 0, z: 12.2, angle: 0.35 }, signe: 'savon', haut: 1, tous: 0.7, son: jouerBrosse, rythme: 0.55, duree: 12 },
  bain: { geste: 'bain', objets: ['mousseTete'], pose: { x: 13, y: -0.06, z: 14.36, angle: 0 }, signe: 'savon', haut: 0.95, tous: 0.5, son: jouerClapotis, rythme: 2.6 },
  balles: { geste: 'sauterBalles', pose: { x: BASSIN.x, y: -0.02, z: BASSIN.z, angle: 0.4 }, signe: 'etoile', haut: 1.5, tous: 2.2, son: jouerBille, rythme: Math.PI / 3.2 },
  lit: { geste: 'dormir', pose: { x: 13, y: 0.56, z: 2.55, angle: Math.PI }, couche: true, signe: 'zzz', haut: 1.3, tous: 1.6, son: () => {}, rythme: 9 },
  fenetre: { geste: 'regarderDehors', pose: { x: 2.95, y: 0, z: 0.56, angle: Math.PI }, signe: 'coeur', haut: 1.7, tous: 4, son: () => {}, rythme: 9 },
}

/** Ce qu'on peut faire dans la piscine à balles, sur deux gros boutons. */
export const GESTES_BALLES: { id: 'plonger' | 'lancer'; image: ImageId; nom: string }[] = [
  { id: 'plonger', image: 'plonger', nom: 'Plonger dans les balles' },
  { id: 'lancer', image: 'lancerBalle', nom: 'Lancer des balles' },
]
/** Les jouets cachés au fond de la piscine. */
const TRESORS = ['doudou', 'dino', 'voitureRouge', 'loco']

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
  private balles: Balles
  private grand: boolean
  /** Sous les balles : le temps depuis le plongeon. */
  private plongeon = 0
  private plongees = 0
  /** Un bouton touché trop tôt (il arrive, ou il est sous les balles) : ce sera juste après. */
  private voulu: 'plonger' | 'lancer' | null = null
  private essais = 0
  private lancer = 0
  private tresor: Mesh
  private montre = 0

  constructor(scene: Scene, marcheur: Marcheur, pantin: Pantin, lanceur: Signes, balles: Balles, grand: boolean, prevenir: (id: CoinId | null) => void) {
    this.balles = balles
    this.grand = grand
    this.marcheur = marcheur
    this.pantin = pantin
    this.lanceur = lanceur
    this.prevenir = prevenir
    this.mousse = new Mesh(mousse(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
    this.mousse.position.set(12.75, 0.52, 14.4)
    this.mousse.visible = false
    this.tresor = new Mesh(formeJouet('doudou'), this.mousse.material)
    this.tresor.visible = false
    scene.add(this.mousse, this.tresor)
  }

  /** L'enfant est sur un meuble ou en train d'en descendre : il ne marche pas. */
  get installe() {
    return this.coin !== null && this.etape !== 'va'
  }

  commencer(coin: Coin) {
    if (this.coin) return
    this.coin = coin
    this.etape = 'va'
    this.t = this.essais = 0
    this.voulu = null
    this.marcheur.aller({ x: coin.devant[0], z: coin.devant[1] }, true)
    this.prevenir(coin.id)
  }

  quitter() {
    if (!this.coin || this.etape === 'descend') return
    if (this.etape === 'va') return this.finir()
    this.etape = 'descend'
    this.plongeon = this.lancer = this.montre = 0
    this.tresor.visible = false
    this.pantin.coucher(false)
    this.pantin.faire()
  }

  /** Un bouton de la piscine à balles. */
  agir(id: 'plonger' | 'lancer') {
    if (this.coin?.id !== 'balles' || this.etape === 'descend') return
    if (this.etape !== 'joue' || this.plongeon > 0) {
      this.voulu = id
      jouerPop()
      return
    }
    this.voulu = null
    this.montre = 0
    this.tresor.visible = false
    if (id === 'plonger') {
      this.plongeon = 0.01
      this.pantin.faire('bain')
      this.balles.gicler(26, 1.1)
      jouerPlouf()
    } else {
      this.lancer = 0.9
      this.pantin.faire('lancer')
      jouerPop()
      for (let i = 0; i < 5; i++) this.balles.lancer(new Vector3(BASSIN.x, 1.15 + i * 0.05, BASSIN.z), 0.1 + i * 0.26 + Math.random() * 0.2)
    }
  }

  /** Sous les balles, puis il ressort d'un bond, parfois avec un jouet trouvé au fond. Rend la hauteur ajoutée. */
  private nager(dt: number): number {
    if (this.lancer > 0 && (this.lancer -= dt) <= 0) this.pantin.faire('sauterBalles')
    if (this.montre > 0) {
      this.montre -= dt
      this.tresor.position.set(BASSIN.x + 0.14, 0.62 + Math.sin(this.montre * 5) * 0.04, BASSIN.z + 0.36)
      this.tresor.rotation.y = this.montre * 1.4
      if (this.montre <= 0) {
        this.tresor.visible = false
        this.pantin.faire('sauterBalles')
      }
    }
    if (!this.plongeon) return 0
    const t = (this.plongeon += dt)
    if (t < 0.35) return -1.55 * (t / 0.35)
    if (t < 1.9) {
      // On voit seulement les balles qui remuent.
      if (Math.random() < dt * 5) this.balles.gicler(2, 0.55)
      return -1.55
    }
    if (t - dt < 1.9) {
      this.balles.gicler(34, 1.25)
      jouerPlouf()
      this.plongees++
      if (this.plongees % 2 === 0) {
        this.tresor.geometry = formeJouet(TRESORS[(this.plongees / 2 - 1) % TRESORS.length])
        this.tresor.visible = true
        this.montre = 3.2
        this.pantin.faire('tenir')
        jouerSerie(5)
        for (let i = 0; i < 6; i++) this.lanceur.lancer('etoile', new Vector3(BASSIN.x, 1.4, BASSIN.z), 0.34)
      } else this.pantin.faire('sauterBalles')
    }
    if (t < 2.5) {
      const k = (t - 1.9) / 0.6
      return -1.55 * (1 - k) ** 3 + Math.sin(k * Math.PI) * 0.55
    }
    this.plongeon = 0
    return 0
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
    const jeu = JEUX[this.coin.id as keyof typeof JEUX]
    let nage = 0
    const j = this.marcheur
    this.t += dt
    if (this.etape === 'va') {
      if (!j.arrive && this.t < 12) return
      const [x, z] = this.coin.devant
      if (Math.hypot(j.x - x, j.z - z) > 0.6) {
        // Quelqu'un l'a arrêté en route : il repart.
        if (this.t > 12 || this.essais++ > 3) return this.finir()
        return j.aller({ x, z }, true)
      }
      j.arreter()
      this.etape = 'monte'
      this.sons = this.signes = 0
      return
    }
    if (this.etape === 'monte') {
      this.place = Math.min(1, this.place + dt / 0.55)
      if (this.place > 0.5) this.pantin.coucher(!!jeu.couche)
      if (this.place === 1) {
        this.etape = 'joue'
        this.t = 0
        this.pantin.faire(jeu.geste, this.coin.id === 'lit' ? [this.grand ? 'couetteRose' : 'couetteBleue', 'paupieres'] : jeu.objets)
        if (this.coin.id === 'balles') {
          this.balles.gicler(24)
          jouerPlouf()
        }
      }
    } else if (this.etape === 'descend') {
      this.place = Math.max(0, this.place - dt / 0.45)
      if (this.place === 0) return this.finir()
    } else {
      if (this.coin.id === 'balles') {
        nage = this.nager(dt)
        if (this.voulu && !this.plongeon) this.agir(this.voulu)
      }
      this.sons -= dt
      this.signes -= dt
      if (this.sons < 0) {
        this.sons += jeu.rythme
        jeu.son()
        if (this.coin.id === 'balles' && !this.plongeon) this.balles.gicler(3, 0.7)
      }
      if (this.signes < 0) {
        this.signes = jeu.tous
        this.lanceur.lancer(jeu.signe, new Vector3(jeu.pose.x + (Math.random() - 0.5) * 1.1, jeu.haut + (this.coin.id === 'lit' && this.grand ? 0.92 : 0), jeu.pose.z), 0.16 + Math.random() * 0.14)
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
    const { x, z, angle } = jeu.pose
    const aTable = this.coin.id === 'table'
    const y = this.coin.id === 'lit' && this.grand ? 1.48 : jeu.pose.y - (aTable ? this.pantin.assise : 0)
    const saut = y ? Math.sin(this.place * Math.PI) * (aTable ? 0.15 : 0.45) : 0
    g.position.set(j.x + (x - j.x) * k, y * k + saut + nage, j.z + (z - j.z) * k)
    g.rotation.y = j.angle + Math.atan2(Math.sin(angle - j.angle), Math.cos(angle - j.angle)) * k
  }
}
