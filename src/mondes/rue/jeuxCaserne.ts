import { Group, type Mesh } from 'three'
import { cone } from '../../appartement/decor/formes'
import { fabriquerAlma } from '../../appartement/famille/alma'
import { capsule } from '../../appartement/personnages/formes'
import { jouerApplaudir, jouerBravo, jouerEau, jouerFlamme, jouerJuste, jouerMiaou, jouerMoteur, jouerRessort, jouerRire, jouerSaut, jouerSerie, jouerSirene, jouerTape } from '../../ui/bruitages'
import type { Cadre, Doigt, Indice, Partie } from '../base/types'
import { grandeEchelle, nacelle } from './decor'
import { ARBRE_CHAT, CAMION, FILES, INCENDIE, milieu, PERCHE } from './plan'
import type { Rue } from './rue'

/* Les activités des pompiers. L'enfant met toujours son casque. */

const PI = Math.PI
const CASQUE = 'casquePompier'
const doux = (k: number) => k * k * (3 - 2 * k)

// ---------- Éteindre le feu d'entraînement ----------
/** La maison en bois n'est qu'un exercice : on vise les flammes avec la lance, elles rapetissent. */
export class EteindreLeFeu implements Partie {
  private m: Rue
  private feux: { x: number; y: number; force: number; o: Mesh }[]
  private vise: { x: number; y: number } | null = null
  private jet = 0
  private crepite = 0
  private fin = 0
  private repos = 0
  constructor(m: Rue) {
    this.m = m
    m.joueur.faire('arroserFeu', [CASQUE, 'lanceMain'])
    const c = milieu('caserne')
    this.feux = ([[0.75, 1.95], [2.45, 1.95], [0.75, 0.85], [2.45, 0.85]] as const).map(([x, y], i) => ({
      x: c + x, y, force: 1,
      o: m.mobile('caserne', [[0, 0.34, 0.62, '#ff7a2a'], [-0.17, 0.2, 0.42, '#ff5a2a'], [0.17, 0.22, 0.46, '#ff9a3c'], [0.02, 0.17, 0.36, '#ffd84d']].map(([dx, r, h, f], k) => cone((r as number) * 0.72, h as number, f as string, dx as number, 0, k * 0.03)), c + x, y - 0.3, INCENDIE.z + 0.16 + i * 0.001),
    }))
    jouerFlamme()
  }
  cadre = (): Cadre => ({ x: INCENDIE.x + 0.45, y: 1.3, z: 1.2, haut: 3.7, large: 4.7, pente: 0.26 })
  toucher(d: Doigt) {
    if (d.sorte === 'leve') {
      this.vise = null
      return
    }
    // Le point de la façade sous le doigt.
    const o = this.m.camera.position
    const p = d.ecran
    const v = this.m.joueur.groupe.position.clone().set(p.x, p.y, 0.5).unproject(this.m.camera).sub(o)
    const k = (INCENDIE.z + 0.2 - o.z) / v.z
    this.vise = { x: Math.max(INCENDIE.x - 1.7, Math.min(INCENDIE.x + 1.7, o.x + v.x * k)), y: Math.max(0.3, Math.min(2.6, o.y + v.y * k)) }
    this.repos = 0
  }
  image(dt: number) {
    const { m } = this
    const [x, z] = [INCENDIE.x + 2, 3]
    const but = this.vise ?? { x: INCENDIE.x, y: 1.4 }
    const angle = Math.atan2(but.x - x, INCENDIE.z - z)
    m.glisser(x, 0, z, angle, dt)
    this.repos += dt
    if (this.vise && !this.fin) {
      jouerEau(true)
      this.jet += dt
      // L'eau sort de la lance et retombe juste sur le point visé.
      const [ox, oy, oz] = [x + Math.sin(angle) * 0.62, 0.92, z + Math.cos(angle) * 0.62]
      const T = 0.5
      for (; this.jet > 0; this.jet -= 0.012) {
        const [tx, ty, tz] = [but.x + (Math.random() - 0.5) * 0.14, but.y + (Math.random() - 0.5) * 0.14, INCENDIE.z + 0.2]
        m.eau.lancer({ x: ox, y: oy, z: oz, vx: (tx - ox) / T, vy: (ty - oy) / T + 2.4 * T, vz: (tz - oz) / T, duree: T * 1.05, taille: 0.045, grossit: 0.05, gravite: 4.8 }, Math.random() < 0.4 ? '#e6f7ff' : '#7cc7ee')
      }
    }
    let reste = 0
    for (const f of this.feux) {
      if (f.force > 0 && this.vise && this.repos < 9 && Math.hypot(but.x - f.x, but.y - f.y) < 0.55) {
        f.force -= dt * 0.72
        if (f.force <= 0) {
          jouerSerie(this.feux.filter((q) => q.force <= 0).length * 2)
          m.feter({ x: f.x, z: 1 }, 4, f.y)
          for (let i = 0; i < 9; i++) m.eau.lancer({ x: f.x + (Math.random() - 0.5) * 0.4, y: f.y, z: 1.1, vx: 0, vy: 0.5 + Math.random() * 0.4, vz: 0.1, duree: 1.3, taille: 0.09, grossit: 0.09 }, '#ece8ee')
        }
      } else if (f.force > 0) f.force = Math.min(1, f.force + dt * 0.05)
      const k = Math.max(0, f.force)
      reste += k
      f.o.visible = k > 0
      f.o.scale.set(0.45 + k * 0.6, (0.35 + k * 0.7) * (1 + Math.sin(m.temps * 15 + f.x * 5) * 0.12), 1)
      f.o.rotation.z = Math.sin(m.temps * 9 + f.y * 7) * 0.07
      if (k > 0 && Math.random() < dt * 5) m.etincelles.lancer({ x: f.x + (Math.random() - 0.5) * 0.4, y: f.y + 0.2, z: 1, vx: (Math.random() - 0.5) * 0.3, vy: 0.7 + Math.random() * 0.6, vz: 0.05, duree: 0.8, taille: 0.03, grossit: 0 }, '#ffb03c')
    }
    if (reste > 0 && (this.crepite -= dt) < 0) {
      this.crepite = 1.1
      jouerFlamme()
    }
    if (reste <= 0 && !this.fin) {
      this.fin = 3
      m.reussir('incendie', x, z)
      m.joueur.faire('encourager', [CASQUE])
    }
    if (this.fin && (this.fin -= dt) <= 0) m.arreterPartie()
  }
  indice(): Indice | null {
    const f = this.feux.find((q) => q.force > 0)
    return f && !this.vise && this.repos > 1 ? { de: [f.x, f.y, 0.9] } : null
  }
  finir() {
    this.m.oter(...this.feux.map((f) => f.o))
    this.m.placer(INCENDIE.x + 1.6, 3)
  }
}

// ---------- La perche ----------
/** On grimpe à l'échelle en tapant, puis on glisse jusqu'en bas. */
export class Perche implements Partie {
  private m: Rue
  private etape: 'grimpe' | 'traverse' | 'haut' | 'glisse' | 'bas' = 'grimpe'
  private t = 0
  private monte = 0
  private but = 0
  private n = 0
  private readonly sol = 2.49
  constructor(m: Rue) {
    this.m = m
    m.joueur.faire('grimper', [CASQUE])
  }
  cadre = (): Cadre => ({ x: PERCHE.x + 0.1, y: 2.05, z: PERCHE.z, haut: 5.1, large: 3.4, pente: 0.16 })
  compte = () => this.n
  private passer(e: Perche['etape'], geste = '') {
    this.etape = e
    this.t = 0
    this.m.joueur.faire(geste, [CASQUE])
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    if (this.etape === 'grimpe') {
      this.but = Math.min(1, this.but + 0.25)
      jouerTape()
    } else if (this.etape === 'haut') {
      this.passer('glisse', 'perche')
      jouerSaut()
      jouerRire(1.45)
    }
  }
  image(dt: number) {
    const { m } = this
    this.t += dt
    const [ex, ez] = [PERCHE.x + 0.8, PERCHE.z + 0.16]
    if (this.etape === 'grimpe') {
      this.monte += (this.but - this.monte) * Math.min(1, dt * 6)
      m.glisser(ex, this.monte * this.sol, ez, PI, dt, 12)
      if (this.monte > 0.985) this.passer('traverse')
    } else if (this.etape === 'traverse') {
      const k = Math.min(1, this.t / 0.7)
      m.glisser(ex - 0.8 * doux(k), this.sol + Math.sin(k * PI) * 0.12, ez - 0.52, 0, dt, 12)
      if (k === 1) this.passer('haut', 'encourager')
    } else if (this.etape === 'haut') m.glisser(PERCHE.x, this.sol, PERCHE.z - 0.36, 0, dt)
    else if (this.etape === 'glisse') {
      const k = Math.min(1, this.t / 1.15)
      const avance = Math.min(1, this.t / 0.2)
      const g = m.joueur.groupe
      g.position.set(PERCHE.x, this.sol * (1 - k * k * 0.98), PERCHE.z - 0.36 + avance * 0.03)
      g.rotation.y = Math.sin(k * 3) * 0.25
      if (k === 1) {
        this.n++
        this.passer('bas', 'encourager')
        jouerRessort()
        if (this.n === 1) m.reussir('perche', PERCHE.x, PERCHE.z)
        else {
          jouerJuste()
          m.feter(PERCHE, 6)
        }
      }
    } else {
      m.glisser(PERCHE.x + 0.1, 0, PERCHE.z + 0.75, 0, dt, 5)
      if (this.t > 1.5) {
        this.monte = this.but = 0
        this.passer('grimpe', 'grimper')
      }
    }
  }
  indice(): Indice | null {
    if (this.etape === 'grimpe' && this.t > (this.but ? 1.6 : 0.4) && this.but < 1) return { de: [PERCHE.x + 0.8, this.monte * this.sol + 1.2, PERCHE.z + 0.3] }
    return this.etape === 'haut' && this.t > 0.5 ? { de: [PERCHE.x, 3.4, PERCHE.z + 0.2], vers: [PERCHE.x, 1.4, PERCHE.z + 0.2] } : null
  }
  finir() {
    this.m.placer(PERCHE.x - 0.2, PERCHE.z + 0.95)
  }
}

// ---------- La mission : sauver le chat perché ----------
const ARRET = ARBRE_CHAT.x - 0.9
export class AuCamion implements Partie {
  private m: Rue
  private etape: 'route' | 'echelle' | 'sauver' | 'retour' | 'fini' = 'route'
  private t = 0
  private v = 0
  private fait = 0
  private but = 0
  private haut = 0
  private s = 0
  private pivot = new Group()
  private echelle: Mesh
  private panier: Mesh
  private branche: Mesh
  private chat = fabriquerAlma()
  private miaule = 0
  constructor(m: Rue) {
    this.m = m
    m.force = 'caserne'
    m.scene.add(m.camion)
    m.colonne.visible = false
    m.joueur.faire('conduire', [CASQUE])
    this.echelle = m.objet(grandeEchelle(), 0, 0, 0, true)
    this.panier = m.objet(nacelle(), 0, 0, 0, true)
    this.pivot.add(this.echelle)
    m.scene.add(this.pivot)
    this.branche = m.objet([capsule('#8a7458', 0.06, 1, { x: 0.1, y: 0, z: -0.35, rx: PI / 2 })], this.perchoir.x, this.perchoir.y - 0.07, this.perchoir.z)
    const g = this.chat.groupe
    g.scale.multiplyScalar(1.5)
    g.position.set(this.perchoir.x, this.perchoir.y, this.perchoir.z)
    g.rotation.y = 0.5
    this.chat.faire('assis')
    m.scene.add(g)
    jouerSirene()
    this.avancer(0)
  }
  /** Où le chat attend, devant les feuilles. */
  private perchoir = { x: ARBRE_CHAT.x - 0.1, y: 2.85, z: ARBRE_CHAT.z + 1.45 }

  /** La place du camion le long de son trajet : tout droit hors du garage, un virage, puis la rue. */
  private avancer(s: number) {
    const R = 2.7
    const zv = FILES.ouest - R
    const droit = zv - CAMION.z
    const arc = (R * PI) / 2
    const o = this.m.camion
    if (s < droit) {
      o.position.set(CAMION.x, 0, CAMION.z + s)
      o.rotation.y = 0
    } else if (s < droit + arc) {
      const a = (s - droit) / R
      o.position.set(CAMION.x - R + Math.cos(a) * R, 0, zv + Math.sin(a) * R)
      o.rotation.y = -a
    } else {
      o.position.set(CAMION.x - R - (s - droit - arc), 0, FILES.ouest)
      o.rotation.y = -PI / 2
    }
    return droit + arc + (CAMION.x - R - ARRET)
  }
  cadre = (): Cadre => {
    const p = this.m.camion.position
    if (this.etape === 'route') return { x: p.x - 0.8, y: 1.7, z: p.z, haut: 6.2, large: 7.4, pente: 0.3 }
    return { x: ARBRE_CHAT.x + 0.35, y: 2.3, z: 11, haut: 5.6, large: 6, pente: 0.12 }
  }
  toucher(d: Doigt) {
    if (d.sorte !== 'pose') return
    if (this.etape === 'route') return jouerSirene()
    if (this.etape === 'echelle') {
      this.but = Math.min(1, this.but + 0.25)
      jouerTape()
      this.t = 0
    } else if (this.etape === 'sauver' && this.m.pres(d.ecran, this.perchoir.x, this.perchoir.y + 0.3, this.perchoir.z, 1.2)) {
      this.etape = 'retour'
      this.t = 0
      jouerMiaou()
      for (let i = 0; i < 4; i++) this.m.coeur(this.perchoir.x + 0.5, this.perchoir.y + 0.9, this.perchoir.z + 0.3)
      this.m.joueur.faire('porterObjet', [CASQUE])
    }
  }
  image(dt: number) {
    const { m } = this
    const o = m.camion
    const g = m.joueur.groupe
    this.t += dt
    if (this.etape === 'route') {
      const total = this.avancer(this.s)
      const reste = total - this.s
      this.v += (Math.min(8.5, 1.2 + reste * 1.4, 1.5 + this.s * 1.3) - this.v) * Math.min(1, dt * 3)
      this.s = Math.min(total, this.s + this.v * dt)
      this.avancer(this.s)
      m.force = o.position.z > 9.2 ? null : 'caserne'
      jouerMoteur()
      if (reste < 0.03) {
        this.etape = 'echelle'
        this.t = 0
        m.joueur.faire('encourager', [CASQUE])
      }
    }
    // L'enfant est au volant, puis dans le panier de l'échelle.
    const [sx, cx] = [Math.sin(o.rotation.y), Math.cos(o.rotation.y)]
    const place = (l: number, z: number) => ({ x: o.position.x + cx * l + sx * z, z: o.position.z - sx * l + cx * z })
    const pied = place(0, -1.5)
    const plie = place(0, 1.1)
    const cible = { x: this.perchoir.x + 1.02, y: this.perchoir.y - 0.55, z: this.perchoir.z + 0.22 }
    if (this.etape !== 'route') {
      this.fait += ((this.etape === 'fini' ? 0 : this.but) - this.fait) * Math.min(1, dt * (this.etape === 'fini' ? 2 : 5))
      this.haut = doux(Math.min(1, this.fait))
    }
    const k = this.haut
    const bout = { x: plie.x + (cible.x - plie.x) * k, y: 1.95 + (cible.y - 1.95) * k + Math.sin(k * PI) * 0.5, z: plie.z + (cible.z - plie.z) * k }
    this.pivot.position.set(pied.x, 1.78, pied.z)
    this.pivot.lookAt(bout.x, bout.y, bout.z)
    this.pivot.scale.set(1, 1, Math.hypot(bout.x - pied.x, bout.y - 1.78, bout.z - pied.z) / 3.4)
    this.panier.position.set(bout.x, bout.y, bout.z)
    this.panier.visible = this.pivot.visible = true
    if (this.etape === 'route') {
      const v = place(0, 0.72)
      g.position.set(v.x, 1.02 - m.joueur.assise, v.z)
      g.rotation.y = o.rotation.y
      this.panier.position.y = -9
    } else {
      const r = Math.min(1, this.t * 3)
      const [x, y, z] = [bout.x, bout.y + 0.07, bout.z]
      if (this.etape === 'echelle' && !this.but) g.position.lerp({ x, y, z } as typeof g.position, r)
      else g.position.set(x, y, z)
      g.rotation.y += (-1.05 - g.rotation.y) * Math.min(1, dt * 6)
      if (this.etape === 'echelle' && this.fait > 0.985) {
        this.etape = 'sauver'
        this.t = 0
        m.joueur.faire('donner', [CASQUE])
      }
    }
    const c = this.chat.groupe
    if (this.etape === 'retour' || this.etape === 'fini') {
      // Le chat est blotti devant l'enfant.
      const a = g.rotation.y
      const but = { x: g.position.x + Math.sin(a) * 0.42, y: g.position.y + 0.55, z: g.position.z + Math.cos(a) * 0.42 }
      const q = Math.min(1, this.t * 2.2)
      c.position.lerp(but as typeof c.position, this.etape === 'fini' ? 1 : q)
      c.rotation.y = a + 1.1
      if (this.etape === 'retour' && this.t > 1.5) {
        this.etape = 'fini'
        this.t = 0
        jouerApplaudir()
      }
      if (this.etape === 'fini' && this.t > 1.6 && this.t - dt <= 1.6) {
        jouerBravo()
        m.reussir('camion', g.position.x, g.position.z, false)
        m.feter(g.position, 10, 2.6)
      }
      if (this.etape === 'fini' && this.t > 4.2) return m.arreterPartie()
    } else if ((this.miaule -= dt) < 0 && this.etape !== 'route') {
      this.miaule = 3.4
      jouerMiaou()
    }
    this.chat.animer(dt, m.temps, 0, 0)
  }
  indice(): Indice | null {
    const { x, y, z } = this.perchoir
    if (this.etape === 'echelle' && this.but < 1 && this.t > 0.9) return { de: [this.panier.position.x, this.panier.position.y + 0.4, this.panier.position.z + 0.4], vers: [this.panier.position.x, this.panier.position.y + 1.5, this.panier.position.z + 0.4] }
    return this.etape === 'sauver' && this.t > 0.4 ? { de: [x, y + 0.35, z] } : null
  }
  finir() {
    const { m } = this
    m.oter(this.echelle, this.panier, this.branche)
    m.colonne.visible = true
    this.pivot.removeFromParent()
    this.chat.groupe.removeFromParent()
    m.camion.position.set(CAMION.x, 0, CAMION.z)
    m.camion.rotation.set(0, 0, 0)
    m.pieces.get('caserne')!.add(m.camion)
    // Parti en route, l'enfant reste devant l'arbre ; sinon il descend dans le garage.
    if (this.s > 5.5) m.placer(ARBRE_CHAT.x + 1.6, 9.3)
    else m.placer(CAMION.x + 1.75, CAMION.z + 1.6)
  }
}
