import { Vector3 } from 'three'
import { jouerApplaudir, jouerRire, jouerTic } from '../../ui/bruitages'
import { CHEZ_NOUS, type Point } from '../deplacement'
import { pieceEn } from '../plan'
import type { Partie, Table, Vue } from './partie'

/* L'enfant ferme les yeux, l'autre se cache. Des petits rires et un chemin d'étoiles aident : on le trouve toujours. */

const CACHETTES: [x: number, z: number, angle: number][] = [
  [13.55, 13.45, -0.6], [13.55, 21.75, -0.7], [7.75, 0.55, 0], [13.4, 8.6, -1.2], [12.2, 10.3, -0.6], [11.75, 0.5, 0], [10.4, 14.4, 0], [3.4, 1, 0.4], [6.9, 10.3, -0.6], [9.85, 21.6, 0.7],
]
const COMPTE = 3

export class CacheCache implements Partie {
  surPlace = false
  private t: Table
  private vue: Vue
  private etape: 'compte' | 'cherche' | 'trouve' = 'compte'
  private temps = 0
  private rire = 2
  private etoiles = 12

  constructor(t: Table) {
    this.t = t
    this.vue = { jeu: 'cache', boutons: [], allume: null, aide: null, aMoi: false, fait: 0, total: 0, compte: COMPTE }
    t.pantin.faire('yeuxCaches')
    t.montrer(this.vue)
    jouerTic()
  }

  private cacher() {
    const { h, joueur } = this.t
    const ici = pieceEn(joueur.x, joueur.z)
    const loin = CACHETTES.filter(([x, z]) => {
      const d = Math.hypot(x - joueur.x, z - joueur.z)
      // Pas trop loin pour les plus jeunes.
      return pieceEn(x, z) !== ici && d < (this.t.niveau === 'cp' ? 99 : 11) && CHEZ_NOUS.chemin(joueur, { x, z }).length > 0
    })
    const [x, z, angle] = loin[Math.floor(Math.random() * loin.length)] ?? CACHETTES[0]
    h.marcheur.arreter()
    const p = CHEZ_NOUS.ecarter({ x, z })
    Object.assign(h.marcheur, { ...p, angle })
    h.corps.faire('cache')
  }

  /** On le touche du doigt ou l'on s'approche : trouvé ! */
  private trouver() {
    const { h, joueur, pantin, signes } = this.t
    this.etape = 'trouve'
    this.temps = 0
    joueur.arreter()
    h.corps.faire('danser')
    pantin.faire('danser')
    jouerRire(1.45)
    jouerApplaudir()
    for (let i = 0; i < 9; i++) signes.lancer(i % 2 ? 'etoile' : 'coeur', new Vector3(h.x + (Math.random() - 0.5) * 0.8, 1 + Math.random() * 0.6, h.z), 0.38)
  }

  image(dt: number) {
    const { h, joueur, pantin } = this.t
    this.temps += dt
    if (this.etape === 'compte') {
      const reste = COMPTE - Math.floor(this.temps / 1.05)
      if (reste !== this.vue.compte) {
        // Pendant que l'écran est sombre, il file se cacher.
        if (reste === 1) this.cacher()
        if (reste > 0) jouerTic()
        this.t.montrer((this.vue = { ...this.vue, compte: Math.max(0, reste) }))
      }
      if (reste <= 0) {
        this.etape = 'cherche'
        this.temps = 0
        pantin.faire()
      }
      return true
    }
    if (this.etape === 'trouve') {
      joueur.angle = Math.atan2(h.x - joueur.x, h.z - joueur.z) * 0.6
      h.regarderVers(joueur, dt)
      return this.temps < 3.6
    }
    const d = Math.hypot(h.x - joueur.x, h.z - joueur.z)
    if (d < 1.7 && pieceEn(h.x, h.z) === pieceEn(joueur.x, joueur.z)) {
      this.trouver()
      return true
    }
    if ((this.rire -= dt) < 0) {
      this.rire = 5
      jouerRire(1.45)
    }
    if ((this.etoiles -= dt) < 0) {
      this.etoiles = 1.6
      this.montrerLeChemin(h.marcheur)
    }
    return this.temps < 240
  }

  /** Quelques étoiles au sol, dans la bonne direction. */
  private montrerLeChemin(but: Point) {
    let ici: Point = this.t.joueur
    let place = 0.7
    let n = 0
    for (const q of CHEZ_NOUS.chemin(ici, but)) {
      const l = Math.hypot(q.x - ici.x, q.z - ici.z)
      while (place < l && n < 4) {
        n++
        this.t.signes.lancer('etoile', new Vector3(ici.x + ((q.x - ici.x) * place) / l, 0.25, ici.z + ((q.z - ici.z) * place) / l), 0.24)
        place += 0.65
      }
      place -= l
      ici = q
    }
  }
}
