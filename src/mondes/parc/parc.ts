import { CircleGeometry, Group, Mesh, MeshStandardMaterial, RingGeometry, type MeshBasicMaterial } from 'three'
import { meteoDe } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import type { Point } from '../../appartement/deplacement'
import { bille, boite } from '../../appartement/decor/formes'
import { prevoirObjets } from '../../appartement/famille/pantin'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import type { Profil } from '../../stockage/db'
import { Passant, vers, type Poste } from '../base/gens'
import type { Ecran } from '../base/monde'
import { inviter } from '../base/proches'
import type { Coin } from '../base/types'
import { arbre, banc, buisson, grille, massif, serie, touffe } from '../decor/nature'
import { PRENOMS, fabriquerCopain } from '../personnages/camarades'
import { ENTRE_ENFANTS } from '../personnages/echanges'
import { ampoules, auvent, barres, bordBassin, brasAnneau, cadreSable, canard, chariot, chevalDeBois, imageEau, kiosque, MARIONNETTES, matiereOnde, nacelle, petitBanc, plateau, portique, PLACES_MANEGE, socleManege, theatre, toboggan, toile, toitManege, trampoline, voilier } from './decor'
import { ANNEAU, Balancoire, Bateau, Canards, Chateau, Concert, Glace, Guignol, Manege, surCheval, Toboggan, Trampoline } from './jeux'
import { ARBRES, BALANCOIRE, BANCS, BASSIN, GLACIER, GUIGNOL, KIOSQUE, LAMPES, LARGE, MANEGE, PLAN_PARC, PROFOND, SABLE, TOBOGGAN, TRAMPOLINES } from './plan'
import { MondeAQuetes } from '../quetes'

/* Un parc de Paris : manège, bassin aux voiliers, guignol, kiosque, glaces et jeux. On y croise la famille. */

const PI = Math.PI
interface Flotteur {
  x: number
  z: number
  vx: number
  vz: number
  angle: number
}
export interface Canard extends Flotteur {
  corps: Mesh
  tete: Mesh
  t: number
  but: Point | null
  mange: number
  flane: number
}
const siege = (x: number, z: number, y = 0.48) => ({ siege: { x, y, z } })
/** Deux places côte à côte sur un banc. */
const surBanc = (n: number): Poste[] => {
  const [x, z, a] = BANCS[n]
  const s = Math.cos(a)
  return [-0.42, 0.42].map((d, i) => ({ ou: [x + d * s, z + 0.62 * s], angle: a, geste: i ? 'assis' : 'parler', ...siege(x + d * s, z + 0.04 * s) }))
}

export class Parc extends MondeAQuetes {
  protected readonly monde = 'parc'
  angleManege = 0
  anneau!: Mesh
  bateaux: (Flotteur & { o: Mesh })[] = []
  bouees: Mesh[] = []
  canards: Canard[] = []
  nacelles: Mesh[] = []
  marionnettes: Mesh[] = []
  toiles: Mesh[] = []
  chateau: { o: Mesh; x: number; z: number; y: number; pose: number }[] = []
  private tournant = new Group()
  private chevaux: Mesh[] = []
  private eau!: Mesh
  private ondes: { o: Mesh; t: number }[] = []

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_PARC, profil, depart, prevenir, meteoDe('parc'))
    this.construire()
    this.peupler(autres)
    this.coins = this.activites()
    prevoirObjets('guitareSeche', 'micro')
    this.pret(moment)
  }

  private activites(): Coin[] {
    const c = (id: string, nom: string, image: Coin['image'], couleur: string, objet: Coin['objet'], devant: Coin['devant'], ouvrir: Coin['ouvrir']): Coin => ({ id, nom, image, couleur, objet, devant, ouvrir })
    return [
      c('manege', 'Le manège', 'manege', '#e0564f', [MANEGE.x, 2.6, MANEGE.z + 2.6], [MANEGE.x + 1.2, MANEGE.z + MANEGE.r + 0.75], () => new Manege(this)),
      c('guignol', 'Guignol', 'guignol', '#3f63b8', [GUIGNOL.x, 3.2, GUIGNOL.z + 0.6], [GUIGNOL.x + 2.5, GUIGNOL.z + 2.6], () => new Guignol(this)),
      c('concert', 'Le kiosque à musique', 'guitare', '#5b8f8a', [KIOSQUE.x, 2.6, KIOSQUE.z + 1.8], [KIOSQUE.x, KIOSQUE.z + KIOSQUE.r + 0.9], () => new Concert(this)),
      c('bateau', 'Le voilier', 'bateau', '#3a8ee6', [BASSIN.x - 1.2, 1, BASSIN.z + BASSIN.r], [BASSIN.x - 1.2, BASSIN.z + BASSIN.r + 0.95], () => new Bateau(this)),
      c('canards', 'Nourrir les canards', 'canard', '#e0a030', [BASSIN.x + BASSIN.r - 0.2, 1, BASSIN.z + 0.7], [BASSIN.x + BASSIN.r + 0.95, BASSIN.z + 0.7], () => new Canards(this)),
      c('toboggan', 'Le toboggan', 'toboggan', '#e8483f', [TOBOGGAN.x + 1, 2.5, TOBOGGAN.z + 0.4], [TOBOGGAN.x + 1.2, TOBOGGAN.z + 1.3], () => new Toboggan(this)),
      c('balancoire', 'La balançoire', 'balancoire', '#2f8f9f', [BALANCOIRE.x - 0.85, 1.7, BALANCOIRE.z], [BALANCOIRE.x - 0.85, BALANCOIRE.z + 1.05], () => new Balancoire(this)),
      c('chateau', 'Le château de sable', 'chateau', '#d9a441', [SABLE.x, 1.1, SABLE.z], [SABLE.x - SABLE.l / 2 - 0.65, SABLE.z + 0.2], () => new Chateau(this)),
      c('trampoline', 'Le trampoline', 'trampoline', '#6f62d8', [TRAMPOLINES[0][0], 1.4, TRAMPOLINES[0][1]], [TRAMPOLINES[0][0], TRAMPOLINES[0][1] - 1.7], () => new Trampoline(this)),
      c('glace', 'Une glace', 'glace', '#f07f9f', [GLACIER.x, 1.9, GLACIER.z + 0.6], [GLACIER.x - 0.4, GLACIER.z + 1.35], () => new Glace(this)),
      c('sortir', 'Sortir', 'maison', '#5fae9a', [17, 1.9, PROFOND - 0.6], [17, PROFOND - 1.1], () => 'sortir'),
    ]
  }

  private construire() {
    // Les grilles et les haies autour
    this.poser([
      ...grille(0.3, 15.4, PROFOND - 0.3), ...grille(18.6, LARGE - 0.3, PROFOND - 0.3), ...[15.4, 18.6].flatMap((x) => [boite(0.46, 1.5, 0.46, '#e6dcc4', x, 0, PROFOND - 0.3), bille('#e8b93f', x, 1.64, PROFOND - 0.3, 0.19)]),
      ...grille(0.2, LARGE - 0.2, 0.05, 1.3),
    ])
    // Les haies taillées, sur les côtés
    for (const x of [-0.15, LARGE + 0.15]) this.poser([boite(0.8, 1.15, PROFOND - 0.6, '#5f9e4a', x, 0, PROFOND / 2, {}, 0.12), ...serie(22, (i) => touffe(i % 2 ? '#6fae56' : '#558f45', x, 1.05, 0.8 + i * 1.15, [0.44, 0.24, 0.72]))])
    serie(17, (i) => this.poser(buisson(i, 1.15, i % 4 === 1 ? '#f39ab5' : undefined), 1 + i * 2, 0, 0.45))
    // Le reste du jardin, derrière la grille
    serie(9, (i) => { const a = arbre(i * 7 + 3, 1.15 + (i % 3) * 0.12); this.poser([...a.tronc, ...a.feuilles], i * 4.6 - 1.5, 0, -3.4 - (i % 2) * 1.6) })
    ARBRES.forEach(([x, z, t], i) => {
      this.planter(arbre(i * 3 + 1, t, i % 4 === 3 ? ['#e9a7c0', '#f3bcd0', '#e08fb0', '#f6cddb'] : undefined), x, z)
    })
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    for (const [x, z, a] of BANCS) this.poser(banc(1.75), x, 0, z, a)
    this.poser(massif(2.6, 1.1, ['#e8483f', '#ffc531', '#ffffff']), 21.9, 0, 3.3)
    this.poser(massif(2.4, 1, ['#8e6cef', '#f39ab5', '#ffffff'], 3), 12.4, 0, 3.4)
    this.poser(massif(3.6, 1.2, ['#e85d9e', '#ffc531', '#ff8a5c'], 7), 30.6, 0, 19.8)

    // Le manège
    const m = this.tournant
    m.position.set(MANEGE.x, 0, MANEGE.z)
    this.scene.add(m)
    this.poser(socleManege(MANEGE.r), MANEGE.x, 0, MANEGE.z)
    for (const g of [[...plateau(MANEGE.r), ...barres(MANEGE.r)], toitManege(MANEGE.r)]) m.add(this.objet(g, 0, 0, 0, true))
    this.eclairer(ampoules(MANEGE.r), MANEGE.x, 0, MANEGE.z)
    const robes: [string, string, string][] = [['#ffffff', '#ffc531', '#e8483f'], ['#c98d52', '#fff3dc', '#3a8ee6'], ['#3b3350', '#ffffff', '#ffc531'], ['#f3c9d6', '#ffffff', '#8e6cef']]
    this.chevaux = serie(PLACES_MANEGE, (i) => {
      const o = this.objet(chevalDeBois(...robes[i % 4]), 0, 0, 0)
      m.add(o)
      return o
    })
    const [ax, az] = [MANEGE.x + Math.sin(ANNEAU) * (MANEGE.r + 0.75), MANEGE.z + Math.cos(ANNEAU) * (MANEGE.r + 0.75)]
    this.poser(brasAnneau(), ax, 0, az, ANNEAU)
    this.anneau = new Mesh(new RingGeometry(0.1, 0.17, 24), new MeshStandardMaterial({ color: '#ffd24a', emissive: '#ffb300', emissiveIntensity: 0.15, side: 2, metalness: 0.3, roughness: 0.3 }))
    this.anneau.position.set(ax - Math.sin(ANNEAU) * 0.8, 1.98, az - Math.cos(ANNEAU) * 0.8)
    this.scene.add(this.anneau)

    // Guignol
    this.poser(theatre(), GUIGNOL.x, 0, GUIGNOL.z)
    this.poser(petitBanc(3.6), GUIGNOL.x, 0, 4.95)
    this.marionnettes = MARIONNETTES.map((d) => {
      const o = this.objet(d.forme(), GUIGNOL.x, 0, GUIGNOL.z)
      o.visible = false
      return o
    })

    // Le kiosque
    const k = kiosque()
    this.poser(k.bas, KIOSQUE.x, 0, KIOSQUE.z)
    this.poserHaut(k.haut, KIOSQUE.x, 0, KIOSQUE.z, [KIOSQUE.x - 2.6, 0, KIOSQUE.x + 2.6, KIOSQUE.z - 1])

    // Le bassin, ses voiliers et ses canards
    this.poser(bordBassin(BASSIN.r), BASSIN.x, 0, BASSIN.z)
    this.eau = new Mesh(new CircleGeometry(BASSIN.r + 0.12, 48).rotateX(-PI / 2), this.eclairage.matiere('eau', { map: imageEau(), roughness: 0.12 }))
    this.eau.position.set(BASSIN.x, 0.2, BASSIN.z)
    this.eau.receiveShadow = true
    this.scene.add(this.eau)
    this.poser([boite(0.7, 0.5, 0.7, '#e6dcc4', 0, 0, 0, {}, 0.08), bille('#f2ead6', 0, 0.62, 0, [0.5, 0.12, 0.5]), bille('#e6dcc4', 0, 0.9, 0, [0.14, 0.26, 0.14]), bille('#f2ead6', 0, 1.14, 0, [0.28, 0.08, 0.28])], BASSIN.x, 0, BASSIN.z)
    this.bateaux = ([['#e8483f', '#ffc531', -1.6, 1.8], ['#3a8ee6', '#e85d9e', 1.3, -1.9], ['#2fb380', '#f0803c', -2.1, -1.1]] as const).map(([c, v, x, z], i) => ({ o: this.objet(voilier(c, v), 0, 0, 0), x: BASSIN.x + x, z: BASSIN.z + z, vx: 0, vz: 0, angle: i }))
    this.bouees = serie(4, (i) => {
      const o = this.objet(serie(5, (n) => { const a = (n / 5) * PI * 2; return bille('#ffd13d', Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13, [0.09, 0.07, 0.15], { ry: a }) }).concat(bille('#ffe27a', 0, 0.02, 0, 0.12)), BASSIN.x + [-2.4, 1.4, 2.4, 0.1][i], 0.3, BASSIN.z + [0, 1.9, -0.6, -2.4][i])
      o.visible = false
      return o
    })
    this.canards = ([[1.15, '#fbf7ef', '#fbf7ef'], [1.05, '#b59a7c', '#2f8f5f'], [1, '#a88b68', '#8f7454'], [0.55, '#ffe27a', '#ffe27a'], [0.55, '#ffe27a', '#ffe27a'], [0.55, '#ffe27a', '#ffe27a']] as const).map(([t, c, d], i) => {
      const f = canard(t, c, d)
      const corps = this.objet(f.corps, 0, 0, 0)
      const tete = this.objet(f.tete, 0, 0.14 * t, 0.17 * t)
      corps.add(tete)
      const a = i * 0.5 + 0.6
      return { corps, tete, t, x: BASSIN.x + Math.sin(a) * 2, z: BASSIN.z + Math.cos(a) * 2, vx: 0, vz: 0, angle: a, but: null, mange: 0, flane: i * 1.7 }
    })
    this.ondes = serie(5, (i) => {
      const o = new Mesh(new RingGeometry(0.9, 1, 32).rotateX(-PI / 2), matiereOnde())
      this.scene.add(o)
      return { o, t: i / 5 }
    })

    // Les jeux
    this.poser(toboggan(), TOBOGGAN.x, 0, TOBOGGAN.z)
    this.poser(portique(), BALANCOIRE.x, 0, BALANCOIRE.z)
    this.nacelles = [-0.85, 0.85].map((d, i) => this.objet(nacelle(i ? '#ffc531' : '#e8483f'), BALANCOIRE.x + d, BALANCOIRE.haut, BALANCOIRE.z, true))
    this.poser(cadreSable(SABLE.l, SABLE.p), SABLE.x, 0, SABLE.z)
    for (const [x, z] of TRAMPOLINES) {
      this.poser(trampoline(), x, 0, z)
      this.toiles.push(this.objet(toile(), x, 0.42, z))
    }
    this.poser(chariot(), GLACIER.x, 0, GLACIER.z)
    this.poserHaut(auvent(), GLACIER.x, 0, GLACIER.z, [GLACIER.x - 1.8, GLACIER.z - 2.4, GLACIER.x + 1.8, GLACIER.z - 0.3])
  }

  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    const enfants = autres.filter((p) => p.id !== this.profil.id).slice(0, 2).map((p) => new Passant({ id: p.id, nom: p.prenom, corps: fabriquerEnfant(p), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const copains = [4, 6].map((i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: fabriquerCopain(i), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const jeux: Poste[][] = [
      [{ ou: [SABLE.x + 0.4, SABLE.z + SABLE.p / 2 + 0.55], angle: PI, geste: 'accroupi' }], [{ ou: [10.4, 12.4], angle: 0.6, geste: 'danser' }], [{ ou: [9, 13.6], angle: -1.2, geste: 'saluer' }], [{ ou: [21.4, 10.8], angle: -1.1, geste: 'saluer' }],
      [{ ou: [16, 5.6], angle: PI, geste: 'applaudir', ...siege(16, 4.98, 0.44) }], [{ ou: [24.7, 18.2], angle: 0, geste: 'encourager' }], [{ ou: [27.4, 13.6], angle: 1.3, geste: 'lecher', objets: ['glace'] }], [{ ou: [14, 8], angle: 0.9, geste: 'lancer' }], [{ ou: [8.4, 19.6], angle: -1.3, geste: 'rire' }],
    ]
    for (const e of [...enfants, ...copains]) this.reunir([e], jeux)
    const deux = (x: number, z: number, a: number, g1: string, g2: string, e = 0.42): Poste[] => [-1, 1].map((s, i) => ({ ou: [x + s * e * Math.cos(a), z - s * e * Math.sin(a)], angle: a - s * 0.35, geste: i ? g2 : g1 }))
    inviter(this, {
      deux: [surBanc(0), surBanc(1), surBanc(2), deux(13, 16, 0.4, 'parler', 'ecouter'), deux(23.6, 15.2, -0.5, 'parler', 'rire'), deux(10.8, 7.8, PI, 'saluer', 'encourager'), deux(27.6, 9, 0.3, 'parler', 'ecouter')],
      musique: [[{ ou: [KIOSQUE.x - 0.75, KIOSQUE.z + KIOSQUE.r + 0.8], angle: 0.2, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, { ou: [KIOSQUE.x - 1.7, KIOSQUE.z + KIOSQUE.r + 0.8], angle: 0.5, geste: 'chanter', objets: ['micro'] }]],
      seul: [[{ ou: [9, 11.2], angle: -1.4, geste: 'encourager' }], [{ ou: [14.6, 6.8], angle: PI, geste: 'photo' }], [{ ou: [8.2, 21.4], angle: -2, geste: 'saluer' }], [{ ou: [20.4, 16.4], angle: 0.2, geste: 'gym' }]],
    })
  }

  /** Assoit l'enfant sur son cheval (le premier). */
  asseoirAuManege(g: Group, i: number, dt: number) {
    surCheval(g, this.joueur.assise, this.angleManege, i, this.saut(i), Math.min(1, dt * 14))
  }
  private saut = (i: number) => Math.sin(this.temps * 2.6 + i * 2.1) * 0.13 + 0.13

  /** Le bassin, quand il est dans l'image. */
  protected override reflet() {
    const p = this.surEcran(BASSIN.x, 0.2, BASSIN.z)
    const large = (this.surEcran(BASSIN.x + BASSIN.r * 1.3, 0.2, BASSIN.z).x - p.x)
    return p.x > -large && p.x < this.largeur + large && p.y > -large && p.y < this.hauteur + large ? { y: 0.2, force: 0.85, flou: 0.6 } : null
  }

  protected vivre(dt: number) {
    this.angleManege += dt * 0.62
    this.tournant.rotation.y = this.angleManege
    this.chevaux.forEach((o, i) => {
      const a = (i / PLACES_MANEGE) * PI * 2
      o.position.set(Math.sin(a) * MANEGE.r * 0.76, 0.33 + this.saut(i), Math.cos(a) * MANEGE.r * 0.76)
      o.rotation.y = a + PI / 2
    })
    this.anneau.rotation.y = this.partie instanceof Manege ? 0.2 : this.temps
    if (!(this.partie instanceof Balancoire)) this.nacelles[0].rotation.x = Math.sin(this.temps * 1.3) * 0.05
    this.nacelles[1].rotation.x = Math.sin(this.temps * 1.4 + 1) * 0.06
    this.bouees.forEach((o, i) => {
      o.position.y = 0.32 + Math.sin(this.temps * 3 + i) * 0.03
      o.rotation.y = this.temps * 0.8 + i
    })
    this.flotter(dt)
  }

  private flotter(dt: number) {
    const tous: Flotteur[] = [...this.bateaux, ...this.canards]
    this.bateaux.forEach((b, i) => {
      // Une petite brise les promène ; celui de l'enfant obéit au doigt.
      if (i || !(this.partie instanceof Bateau)) {
        b.vx += Math.sin(this.temps * 0.23 + i * 2) * dt * 0.22
        b.vz += Math.cos(this.temps * 0.19 + i * 3) * dt * 0.22
      }
    })
    this.canards.forEach((c, i) => {
      const petit = i > 2
      const mere = this.canards[petit ? (i === 3 ? 2 : i - 1) : 0]
      let but = c.but
      if (!but && petit) but = { x: mere.x - Math.sin(mere.angle) * 0.42, z: mere.z - Math.cos(mere.angle) * 0.42 }
      c.flane -= dt
      if (c.flane < 0) c.flane = 7 + Math.random() * 4
      if (!but && c.mange <= 0) but = { x: BASSIN.x + Math.sin(c.flane * 0.6 + i * 2) * 2.4, z: BASSIN.z + Math.cos(c.flane * 0.6 + i * 2) * 2.4 }
      c.mange -= dt
      if (but && c.mange <= 0) {
        const [dx, dz] = [but.x - c.x, but.z - c.z]
        const d = Math.hypot(dx, dz)
        const f = c.but ? 2.6 : petit ? 1.7 : 0.45
        if (d > 0.12) {
          c.vx += (dx / d) * f * dt
          c.vz += (dz / d) * f * dt
        }
      }
      c.tete.rotation.x = c.mange > 0 ? 0.9 + Math.sin(this.temps * 13) * 0.35 : Math.sin(this.temps * 1.7 + i) * 0.1
    })
    for (const f of tous) {
      const [dx, dz] = [f.x - BASSIN.x, f.z - BASSIN.z]
      const d = Math.hypot(dx, dz) || 1
      // Les bords, puis la fontaine du milieu
      if (d > BASSIN.r - 0.42) {
        f.vx -= (dx / d) * dt * 7
        f.vz -= (dz / d) * dt * 7
        const k = Math.min(1, (BASSIN.r - 0.25) / d)
        f.x = BASSIN.x + dx * k
        f.z = BASSIN.z + dz * k
      } else if (d < 0.85) {
        f.x = BASSIN.x + (dx / d) * 0.85
        f.z = BASSIN.z + (dz / d) * 0.85
        f.vx += (dx / d) * dt * 5 - (dz / d) * dt * 2
        f.vz += (dz / d) * dt * 5 + (dx / d) * dt * 2
      }
      for (const g of tous) {
        const [ex, ez] = [f.x - g.x, f.z - g.z]
        const e = Math.hypot(ex, ez)
        if (g === f || e > 0.5 || e < 1e-3) continue
        f.vx += (ex / e) * dt * 2.5
        f.vz += (ez / e) * dt * 2.5
      }
      f.vx *= 1 - Math.min(1, dt * 0.9)
      f.vz *= 1 - Math.min(1, dt * 0.9)
      f.x += f.vx * dt
      f.z += f.vz * dt
      if (Math.hypot(f.vx, f.vz) > 0.06) f.angle = vers(f.angle, Math.atan2(f.vx, f.vz), dt * 3)
    }
    this.bateaux.forEach((b, i) => {
      b.o.position.set(b.x, 0.22 + Math.sin(this.temps * 2 + i) * 0.02, b.z)
      b.o.rotation.set(Math.sin(this.temps * 1.6 + i) * 0.05, b.angle, Math.sin(this.temps * 1.3 + i) * 0.08)
    })
    this.canards.forEach((c, i) => {
      c.corps.position.set(c.x, 0.2 + Math.sin(this.temps * 2.4 + i) * 0.012, c.z)
      c.corps.rotation.y = c.angle
    })
    this.ondes.forEach((o, i) => {
      o.t = (o.t + dt * 0.28) % 1
      const f = tous[i]
      const s = i === 4 ? 0.7 + o.t * 1.3 : 0.25 + o.t * 0.55
      o.o.position.set(i === 4 ? BASSIN.x : f.x, 0.215, i === 4 ? BASSIN.z : f.z)
      o.o.scale.setScalar(s)
      ;(o.o.material as MeshBasicMaterial).opacity = (1 - o.t) * 0.45
    })
  }
}
