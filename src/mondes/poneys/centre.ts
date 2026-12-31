import { Raycaster, Vector3, type Mesh } from 'three'
import { meteoDe } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import { Terrain, type Point } from '../../appartement/deplacement'
import { boite } from '../../appartement/decor/formes'
import { prevoirObjets } from '../../appartement/famille/pantin'
import { fabriquerEnfant, prevoirCasque } from '../../appartement/personnages/enfant'
import type { Pantin } from '../../appartement/famille/pantin'
import type { Profil } from '../../stockage/db'
import { jouerCroquettes, jouerHennir, jouerRire } from '../../ui/bruitages'
import { Passant, vers, type Echange, type Poste } from '../base/gens'
import type { Ecran } from '../base/monde'
import { inviter } from '../base/proches'
import type { Coin } from '../base/types'
import { arbre, banc, barriere, buisson, massif, paille, sapin, serie } from '../decor/nature'
import { echangesAvec } from '../personnages/echanges'
import { DOS, fabriquerPoney, type Poney } from '../personnages/poney'
import { fabriquerProche, VOIX } from '../personnages/proches'
import { Balade, Cours } from './balade'
import { abreuvoir, arche, barre, box, brouette, ecurie, nid, panierOeufs, plot, poulailler, poule } from './decor'
import { ARBRES, ATTACHE, BARRES, BARRIERES, BOX, CONES, ECURIE, LAMPES, LARGE, MURS, PLAN_PONEYS, PORTES, POULAILLER, PRE, PROFOND, RONDS } from './plan'
import { Beaute, Carottes, Menage, Pansage, Poules } from './soins'
import { MondeAQuetes } from '../quetes'

/* Le poney-club de Maylis. Rosyla, l'amie de Chloé, est à la retraite dans le grand pré. */

const PI = Math.PI
const ROSYLA: [number, number] = [33, 9]
interface Poule {
  o: Mesh
  tete: Mesh
  but: Point | null
  attente: number
  saute: number
}
const CARESSE: Echange = { id: 'caresse', image: 'main', nom: 'Caresser', duree: 4, distance: 1.75, eux: 'content', enfant: 'brosserPoney', signe: 'coeur' }
const CALIN: Echange = { id: 'calin', image: 'calin', nom: 'Faire un câlin', duree: 4.5, distance: 1.75, eux: 'content', enfant: 'calin', signe: 'coeur', son: () => jouerHennir(), rythme: 9 }
const CAROTTE: Echange = { id: 'carotte', image: 'carotte', nom: 'Donner une carotte', duree: 4, distance: 1.8, eux: 'manger', enfant: 'donner', objetsEnfant: ['carotte'], signe: 'coeur', son: () => jouerCroquettes(), rythme: 0.8 }

export class Centre extends MondeAQuetes {
  protected readonly monde = 'poneys'
  readonly terrainPoney = new Terrain(PLAN_PONEYS.zones, MURS, RONDS, 0.3, 0.5)
  /** Les poneys attachés dans la cour. */
  attaches: Passant[] = []
  auxPortes: Passant[] = []
  arche!: Mesh
  brouette!: Mesh
  panier!: Mesh
  poules: Poule[] = []
  /** Ce que porte le poney que l'on a fait beau. */
  parure: { tapis: string | null; ruban: string | null; flots: Set<Passant> } = { tapis: null, ruban: null, flots: new Set() }
  private rosyla!: Passant
  private maylis!: Passant
  private cavalier: { corps: Pantin; poney: Passant } | null = null

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_PONEYS, profil, depart, prevenir, meteoDe('poneys'))
    this.construire()
    this.peupler(autres)
    this.coins = this.activites()
    prevoirObjets('bombe', 'brosse')
    this.pret(moment)
  }

  private activites(): Coin[] {
    const c = (id: string, nom: string, image: Coin['image'], couleur: string, objet: Coin['objet'], devant: Coin['devant'], ouvrir: Coin['ouvrir']): Coin => ({ id, nom, image, couleur, objet, devant, ouvrir })
    const [[ax, az], [bx, bz]] = ATTACHE
    return [
      c('cours', 'Le cours de poney', 'parcours', '#3a8ee6', [12.5, 1.7, 12.2], [12.5, 11.2], () => new Cours(this, this.attaches[0])),
      c('balade', 'Monter à poney', 'poneys', '#8a5a36', [14.6, 2, 8.4], [14.6, 9.2], () => new Balade(this, this.attaches[0])),
      c('beaute', 'Faire beau le poney', 'ruban', '#e85d9e', [ax, 2.1, az], [ax + 0.2, az + 1.3], () => new Beaute(this)),
      c('pansage', 'Brosser le poney', 'etrille', '#c98d52', [bx, 2.1, bz], [bx + 0.2, bz + 1.3], () => new Pansage(this)),
      c('carottes', 'Donner des carottes', 'carotte', '#f0803c', [PORTES[1], 2.3, ECURIE.z + 0.5], [PORTES[1], ECURIE.z + 1.9], () => new Carottes(this)),
      c('menage', 'Nettoyer le box', 'fourche', '#8f7a3a', [14.3, 1.5, 3.4], [BOX.x1 + 0.8, BOX.z1 + 0.5], () => new Menage(this)),
      c('poules', 'Les poules', 'poule', '#e8483f', [POULAILLER.x, 2.3, 2.2], [POULAILLER.x1 - 0.3, 5], () => new Poules(this)),
      c('rosyla', 'Rosyla', 'calin', '#6a5a8e', [ROSYLA[0], 2.4, ROSYLA[1]], [ROSYLA[0] - 0.6, ROSYLA[1] + 1.8], () => void this.aborder(this.rosyla)),
      c('sortir', 'Sortir', 'maison', '#5fae9a', [25, 1.9, PROFOND - 0.6], [25, PROFOND - 1.1], () => 'sortir'),
    ]
  }

  private construire() {
    this.poser(ecurie())
    this.poser(box())
    for (const [a, b] of BARRIERES) this.poser(barriere(a, b, a[0] >= PRE.x0 - 0.1 ? '#c49a6c' : '#fbf6ea'))
    this.poser([...barriere([0.3, PROFOND - 0.3], [23.6, PROFOND - 0.3], '#c49a6c'), ...barriere([26.4, PROFOND - 0.3], [LARGE - 0.3, PROFOND - 0.3], '#c49a6c'), ...barriere([0.2, 4.4], [0.2, PROFOND - 0.3], '#c49a6c')])
    // Les anneaux où l'on attache les poneys
    const [d, f] = [ATTACHE[0][0] - 1.7, ATTACHE[1][0] + 1.2]
    this.poser([boite(f - d, 0.12, 0.12, '#a9744a', (d + f) / 2, 0.95, 7.02, {}, 0.04), ...serie(4, (i) => boite(0.16, 1.05, 0.16, '#8a5a36', d + 0.2 + (i * (f - d - 0.4)) / 3, 0, 7.02, {}, 0.04))])
    ARBRES.forEach(([x, z, t], i) => this.planter(arbre(i * 4 + 2, t, i === 2 ? ['#e9a7c0', '#f3bcd0', '#e08fb0', '#f6cddb'] : undefined), x, z))
    serie(12, (i) => { const a = i % 3 ? sapin(i, 1.3) : arbre(i, 1.2); this.poser([...a.tronc, ...a.feuilles], 1 + i * 3.6, 0, -2.6 - (i % 3) * 1.3) })
    serie(7, (i) => this.poser(buisson(i, 1.1, i % 2 ? '#ffffff' : undefined), 26.9 + i * 2, 0, 0.7))
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    for (const [x, z, r] of [[17.4, 7.1, 0.1], [18.2, 7.1, -0.1]]) this.poser(paille(), x, 0, z, r)
    this.poser(paille(), 17.8, 0.5, 7.1, 0.25)
    this.poser(abreuvoir(), 35.4, 0, 13.4)
    this.poser(massif(2, 0.8, ['#ffffff', '#ff8fb3', '#ffc531']), 15.6, 0, 11.5)
    this.poser(massif(2, 0.8, ['#8e6cef', '#ffffff', '#ffc531'], 4), 9.4, 0, 11.5)
    this.poser(banc(1.8, '#c98d52'), 24.2, 0, 17, PI / 2)

    for (const { x, z, debout, c } of BARRES) this.poser(barre(c), x, 0, z, debout ? 0 : PI / 2)
    for (const [x, z] of CONES) this.poser(plot(), x, 0, z)
    this.arche = this.objet(arche(), 0, 0, 0, false)
    this.arche.visible = false
    this.brouette = this.objet(brouette(), BOX.x1 + 1.1, 0, 3.4, true)

    this.poser(poulailler(), POULAILLER.x, 0, POULAILLER.z)
    for (const [x, z] of [[19.6, 3.2], [23.9, 2.6]]) this.poser(nid(), x, 0, z)
    this.panier = this.objet(panierOeufs(), POULAILLER.x1 - 0.7, 0, 3.9, true)
    this.poules = ['#fbf4e8', '#c4713c', '#6b4632', '#f2c98a'].map((c, i) => {
      const p = poule(c)
      const o = this.objet(p.corps, POULAILLER.x0 + 1 + i * 1.3, 0, 3.6 + (i % 2) * 1)
      const tete = this.objet(p.tete, 0, 0.4, 0.15)
      o.add(tete)
      return { o, tete, but: null, attente: i, saute: 0 }
    })
  }

  private poney(robe: string, poste: Poste, echanges: () => Echange[]): Passant {
    const p = new Passant({ id: robe, nom: robe[0].toUpperCase() + robe.slice(1), corps: fabriquerPoney(robe), terrain: this.terrainPoney, echanges, hauteur: 0.6, ombre: [1.15, 2], vitesse: 2.4, recul: 1.9 }, this.scene)
    p.aller(poste, true)
    this.passants.push(p)
    return p
  }

  private peupler(autres: Profil[]) {
    const monter = (p: () => Passant): Echange => ({ id: 'monter', image: 'poneys', nom: 'Monter à poney', duree: 0, distance: 1, eux: '', enfant: '', ouvrir: () => this.commencer(new Balade(this, p())) })
    this.attaches = ['caramel', 'flocon'].map((r, i) => {
      const p: Passant = this.poney(r, { ou: ATTACHE[i], angle: -PI / 2 }, () => [CARESSE, CAROTTE, monter(() => p)])
      return p
    })
    this.auxPortes = ['biscuit', 'noisette', 'cerise'].map((r, i) => this.poney(r, { ou: [PORTES[i], ECURIE.z - 0.62], angle: 0 }, () => [CARESSE, CAROTTE]))
    this.rosyla = this.poney('rosyla', { ou: ROSYLA, angle: -0.9, geste: 'brouter' }, () => [CALIN, CARESSE, CAROTTE])

    prevoirCasque(this.profil)
    this.maylis = new Passant({ id: 'maylis', nom: 'Maylis', corps: fabriquerProche('maylis'), terrain: this.terrain, echanges: () => echangesAvec('maylis'), hauteur: VOIX.maylis }, this.scene)
    this.maylis.aller(this.accueil, true)
    this.passants.push(this.maylis)

    // Les autres enfants de la maison sont là aussi : le premier se promène à poney dans le pré.
    const [premier, ...reste] = autres.filter((p) => p.id !== this.profil.id)
    if (premier) {
      const poney = this.poney('perle', { ou: [33, 16], angle: 0 }, () => [])
      poney.etat = 'mene'
      poney.muet = true
      ;(poney.corps as Poney).seller(true)
      const corps = fabriquerEnfant(premier)
      corps.faire('aCheval', ['bombe'])
      this.scene.add(corps.groupe)
      this.cavalier = { corps, poney }
    }
    for (const p of reste.slice(0, 1)) this.reunir([new Passant({ id: p.id, nom: p.prenom, corps: fabriquerEnfant(p), terrain: this.terrain, hauteur: 1.45, vitesse: 1.9 }, this.scene)], [[{ ou: [19.6, 6.6], angle: PI, geste: 'saluer' }]])

    const cote = (x: number, z: number, a: number, g1: string, g2: string): Poste[] => [-0.42, 0.42].map((s, i) => ({ ou: [x + s * Math.abs(Math.cos(a)), z + s * Math.abs(Math.sin(a))], angle: a - (i ? -0.2 : 0.2), geste: i ? g2 : g1 }))
    inviter(this, {
      deux: [cote(7, 11.3, 0, 'encourager', 'parler'), cote(17.8, 11.3, 0, 'saluer', 'encourager'), cote(23.8, 19.8, -PI / 2, 'parler', 'encourager'), cote(19.6, 8.6, 0.4, 'parler', 'ecouter'), cote(26.4, 9.2, PI / 2, 'saluer', 'parler'), cote(20.4, 6.4, PI, 'parler', 'rire')],
      musique: [[{ ou: [17.2, 8.4], angle: 0.2, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, { ou: [16.2, 8.5], angle: 0.4, geste: 'chanter', objets: ['micro'] }]],
      seul: [[{ ou: [20.4, 11.3], angle: 0, geste: 'encourager' }], [{ ou: [26.3, 16.6], angle: PI / 2, geste: 'photo' }], [{ ou: [22, 7], angle: PI, geste: 'saluer' }]],
    })
  }
  private accueil: Poste = { ou: [15.4, 10.3], angle: -0.4, geste: 'saluer' }

  // ---------- Pour les activités ----------
  /** Maylis va au milieu de la carrière pendant le cours. */
  enseigner(oui: boolean) {
    this.maylis.muet = oui
    this.maylis.aller(oui ? { ou: [12.6, 16.6], angle: 0, geste: 'montrerTableau' } : this.accueil, oui)
  }
  /** Le poney reçoit un flot, et Maylis applaudit. */
  recompenser(p: Passant) {
    this.parure.flots.add(p)
    this.habiller()
    this.maylis.corps.faire('encourager')
    jouerHennir()
  }
  habiller() {
    this.attaches.forEach((p, i) => (p.corps as Poney).parer(i ? null : this.parure.tapis, i ? null : this.parure.ruban, this.parure.flots.has(p)))
  }
  /** Le poney rentre tout seul à sa place. */
  rentrer(p: Passant) {
    if (p.poste) p.aller(p.poste)
  }
  placeLibre(x: number, z: number, terrain: Terrain, autour = 0): Point {
    for (let r = autour; r < 6; r += 0.4)
      for (let i = 0; i < 12; i++) {
        const a = PI / 2 + (i * PI) / 6
        const q = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r }
        if (terrain.estLibre(q.x, q.z)) return q
      }
    return { x: 13, z: 9.6 }
  }
  /** À quelle distance du milieu du poney se trouve sa peau, du côté de la caméra. */
  flanc(p: Passant, x: number, y: number, z: number): number {
    p.corps.groupe.updateMatrixWorld(true)
    const touche = new Raycaster(new Vector3(x, y, z + 3), new Vector3(0, 0, -1)).intersectObject(p.corps.groupe, true)[0]
    return touche ? touche.point.z - z : 0.33
  }

  protected vivre(dt: number) {
    if (this.cavalier) {
      const { corps, poney } = this.cavalier
      // Un grand rond dans le pré, au pas puis au trot.
      const a = this.temps * 0.2
      const [x, z] = [33.4 + Math.sin(a) * 4.2, 17.2 + Math.cos(a) * 6]
      const cap = Math.atan2(Math.cos(a) * 4.2, -Math.sin(a) * 6)
      const g = poney.corps.groupe
      g.position.set(x, 0, z)
      g.rotation.y = cap
      poney.allure = 0.9
      poney.pas += dt * 5.4
      corps.groupe.position.set(x, DOS - corps.assise + Math.abs(Math.sin(poney.pas)) * 0.06, z)
      corps.groupe.rotation.y = cap
      const pres = Math.hypot(this.marcheur.x - x, this.marcheur.z - z) < 3
      corps.faire(pres ? 'aChevalAttrape' : 'aCheval', ['bombe'])
      if (pres && Math.random() < dt * 0.25) jouerRire(1.45)
      corps.animer(dt, this.temps, 0, 0)
    }
    for (const [i, h] of this.poules.entries()) {
      const p = h.o.position
      h.attente -= dt
      h.saute = Math.max(0, h.saute - dt)
      let bouge = 0
      if (h.but) {
        const [dx, dz] = [h.but.x - p.x, h.but.z - p.z]
        const d = Math.hypot(dx, dz)
        if (d < 0.08) {
          h.but = null
          h.attente = 1.5 + Math.random() * 3
        } else {
          const v = Math.min(d, dt * 1.5)
          p.x += (dx / d) * v
          p.z += (dz / d) * v
          h.o.rotation.y = vers(h.o.rotation.y, Math.atan2(dx, dz), dt * 9)
          bouge = 1
        }
      } else if (h.attente < 0) h.but = { x: POULAILLER.x0 + 0.5 + Math.random() * 5.2, z: 3.1 + Math.random() * 2.3 }
      p.y = bouge * Math.abs(Math.sin(this.temps * 14 + i)) * 0.04 + Math.sin((h.saute / 0.4) * PI) * 0.35
      h.tete.rotation.x = bouge ? Math.sin(this.temps * 14 + i) * 0.2 : Math.max(0, Math.sin(this.temps * 4 + i * 2)) * 1.5
    }
  }
}
