import { Sprite, SpriteMaterial, Vector3 } from 'three'
import { imagePeinte } from '../../modules/jeux/course3d/outils'
import { jouerMiaou, jouerRonron, jouerSerie } from '../../ui/bruitages'
import { CHEZ_NOUS, estLibre, pointAuHasard, type Point } from '../deplacement'
import { pieceEn } from '../plan'
import type { Partie, Table, Vue } from './partie'

/* Un point de lumière sur le sol : l'enfant le promène avec son doigt, et Alma court pour l'attraper. */

/** Un petit rond rouge et brillant, bien visible sur le parquet comme sur le tapis. */
const imagePoint = () =>
  imagePeinte(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [p, c] of [[0, '#ffffff'], [0.2, '#fff2b0'], [0.34, '#ff3b30'], [0.5, '#ff3b30d0'], [0.62, '#ff6a4d70'], [1, '#ff6a4d00']] as const) g.addColorStop(p, c)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
const TOTAL = 5
const LOIN = 3

export class Lumiere implements Partie {
  surPlace = false
  private t: Table
  private vue: Vue
  private point: Sprite
  private but: Point
  /** Le chemin fait par la lumière depuis la dernière fois. */
  private trajet = 0
  private bond = 0
  private temps = 0
  private calme = 0
  /** Le temps depuis que la lumière n'a pas changé de place. */
  private immobile = 0
  private relance = 0
  private fin = 0

  constructor(t: Table) {
    this.t = t
    this.vue = { jeu: 'lumiere', boutons: [], allume: null, aide: null, aMoi: true, fait: 0, total: TOTAL }
    this.point = new Sprite(new SpriteMaterial({ map: imagePoint(), transparent: true, depthWrite: false, depthTest: false }))
    this.but = pointAuHasard(t.joueur, 1.8)
    this.point.position.set(this.but.x, 0.12, this.but.z)
    t.h.corps.groupe.parent!.add(this.point)
    t.pantin.faire('tenir')
    t.montrer(this.vue)
  }

  viser(p: Point) {
    const { joueur } = this.t
    this.calme = 0
    // Toujours sur le sol, dans la même pièce et pas trop loin : on la voit.
    const d = Math.hypot(p.x - joueur.x, p.z - joueur.z)
    const k = d > LOIN ? LOIN / d : 1
    const q = { x: joueur.x + (p.x - joueur.x) * k, z: joueur.z + (p.z - joueur.z) * k }
    const libre = estLibre(q.x, q.z, 0.15) && pieceEn(q.x, q.z) === pieceEn(joueur.x, joueur.z)
    // Le doigt montre un meuble ou un mur : la lumière s'arrête juste devant.
    const but = libre ? q : CHEZ_NOUS.jusquAuMur(joueur, q)
    if (Math.hypot(but.x - this.but.x, but.z - this.but.z) > 0.15) this.immobile = 0
    this.but = but
  }

  image(dt: number) {
    const { h, joueur, signes } = this.t
    const p = this.point.position
    this.temps += dt
    this.calme += dt
    this.immobile += dt
    this.point.scale.setScalar(0.62 + Math.sin(this.temps * 9) * 0.06)
    if (this.fin) {
      this.point.visible = false
      if (Math.random() < dt * 4) signes.lancer('coeur', new Vector3(h.x, 0.75, h.z), 0.32)
      return (this.fin += dt) < 4
    }
    const [dx, dz] = [this.but.x - p.x, this.but.z - p.z]
    const d = Math.hypot(dx, dz)
    const pas = Math.min(d, dt * 5.5)
    if (d > 0.01) {
      p.x += (dx / d) * pas
      p.z += (dz / d) * pas
      this.trajet += pas
    }
    joueur.angle += Math.atan2(Math.sin(Math.atan2(p.x - joueur.x, p.z - joueur.z) - joueur.angle), Math.cos(Math.atan2(p.x - joueur.x, p.z - joueur.z) - joueur.angle)) * Math.min(1, dt * 7)

    // Alma court derrière ; elle a son propre pas, plus vif que d'habitude.
    const m = h.marcheur
    if (this.bond > 0) {
      this.bond -= dt
      if (this.bond <= 0) h.corps.faire()
      return true
    }
    this.relance -= dt
    const loin = Math.hypot(p.x - m.x, p.z - m.z)
    if (loin > 0.45) {
      if (this.relance < 0) {
        this.relance = 0.3
        m.aller({ x: p.x, z: p.z }, true)
      }
      m.avancer(dt, 1.3)
      // Alma ne peut pas aller jusque-là : la lumière revient dans un endroit plus facile.
      if (this.immobile > 3 && m.arrive) {
        this.but = pointAuHasard(joueur, 1.8)
        this.immobile = 0
      }
      return this.calme < 60
    }
    m.arreter()
    if (this.trajet < 0.9) {
      // Rien n'a bougé : elle guette, puis la lumière saute un peu plus loin toute seule.
      h.corps.faire('guetter')
      if (this.immobile > 2) {
        this.but = pointAuHasard(joueur, 2)
        this.immobile = 0
        h.corps.faire()
      }
      return this.temps < 120
    }
    this.trajet = this.immobile = 0
    this.bond = 0.95
    h.corps.faire('attraper')
    this.but = pointAuHasard(joueur, 2)
    this.t.montrer((this.vue = { ...this.vue, fait: this.vue.fait + 1 }))
    jouerSerie(this.vue.fait)
    for (let i = 0; i < 4; i++) signes.lancer('etoile', new Vector3(h.x, 0.5 + Math.random() * 0.3, h.z), 0.3)
    if (this.vue.fait === 2) jouerMiaou()
    if (this.vue.fait === TOTAL) {
      this.fin = 0.01
      h.corps.faire('content')
      this.t.pantin.faire('danser')
      jouerRonron()
    }
    return true
  }

  finir() {
    this.point.removeFromParent()
    this.point.material.map?.dispose()
    this.point.material.dispose()
  }
}
