import { Color, CircleGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Fog, type Object3D } from 'three'
import type { Moment } from '../../app/moment'
import type { Point } from '../../appartement/deplacement'
import { fabriquerMaman } from '../../appartement/famille/maman'
import { fabriquerPapa } from '../../appartement/famille/papa'
import type { Pantin } from '../../appartement/famille/pantin'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import { bille, tube } from '../../appartement/decor/formes'
import { Particules } from '../../modules/jeux/scene3d/base'
import { tenueDe, type Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { jouerNeige, jouerPas } from '../../ui/bruitages'
import { souderMatieres } from '../../rendu/matieres'
import { Passant, type Poste } from '../base/gens'
import { MondeLibre, type Ecran } from '../base/monde'
import { inviter } from '../base/proches'
import type { Quetes } from '../base/quetes'
import type { Cadre, Coin, Doigt, Partie } from '../base/types'
import { banc, pave, serie } from '../decor/nature'
import { fabriquerCopain, PRENOMS } from '../personnages/camarades'
import { AVEC_MAMAN, AVEC_PAPA, ENTRE_ENFANTS } from '../personnages/echanges'
import { chalet, fanionPorte, fort, gare, guirlande, panneau, pylone, rebord, roueCable, sapinDeNoel, sapinDePiste, siege, skisPlantes } from './decor'
import { decorDesPistes, Luge, Ski } from './descente'
import { fabriquerHotesse, fabriquerMoniteur } from './gens'
import { COULEURS, couvrirDeLaine } from './gestes'
import { Ange, Bataille, Bonhomme, Chocolat, Patinoire } from './jeux'
import { Montagne } from './montagne'
import { ANGE, BANCS, BATAILLE, BONHOMME, CHALET, hauteur, LAMPES, LONG, LUGE, PATINOIRE, pisteSki, PLAN_SKI, RETOUR, SAPIN, SAPINS, SIEGES, SKI } from './plan'
import { quetesDuSki } from './quetes'

/* Les vacances au ski : un village sous la neige, au pied de deux pistes. */

const PI = Math.PI

/** À la montagne, tout le monde est bien couvert. Les cheveux, les lunettes et les couleurs choisies ne changent pas. */
function enTenueDeNeige(p: Profil): Profil {
  const t = tenueDe(p)
  const rien = { forme: 'rien', couleur: '#ffffff' }
  const chaud = ['pull', 'rayures', 'pois', 'capuche', 'veste', 'doudoune', 'flocons'].includes(t.haut.forme)
  const tenue: Tenue = {
    ...t, deguisement: rien, plus: { forme: 'echarpe', couleur: t.plus.forme === 'echarpe' ? t.plus.couleur : t.haut.couleur === '#e8483f' ? '#ffc531' : '#e8483f' },
    haut: chaud ? t.haut : { forme: 'veste', couleur: t.haut.couleur }, bas: ['pantalon', 'jogging', 'salopette'].includes(t.bas.forme) ? t.bas : { forme: 'pantalon', couleur: t.bas.couleur },
    pieds: t.pieds.forme.startsWith('bottes') ? t.pieds : { forme: 'bottes', couleur: t.pieds.couleur }, tete: { forme: 'bonnet', couleur: t.tete.forme === 'rien' ? t.haut.couleur : t.tete.couleur },
  }
  return { ...p, tenue }
}

/** Hauteur du câble du télésiège, à la distance `d` du village. */
export const cable = (d: number) => SIEGES.haut + (d <= 0 ? 0 : d < 10 ? 0.015 * d * d : 0.3 * (d - 5))
const ESPACE = 12
const NOMBRE_SIEGES = Math.round((LONG * 2) / ESPACE)

export class Station extends MondeLibre {
  readonly grains = new Particules(170, false, 0.95)
  papa!: Passant
  maman!: Passant
  moniteur!: Passant
  hotesse!: Passant
  copains: Passant[] = []
  /** Les anges dessinés dans la neige, gardés jusqu'à la fin de la visite. */
  anges: Mesh[][] = []
  /** L'avancée du câble, et sa vitesse. */
  tour = 0
  allure = 1.5
  private montagne: Montagne
  private sieges!: InstancedMesh
  private roues: Mesh[] = []
  private skieurs!: InstancedMesh
  private traces!: InstancedMesh
  private numero = 0
  private dernierPas: Point = { x: 0, z: 0 }
  private pied = 1
  private arrivee: number
  private quetes: Quetes
  private objetsPistes: Object3D[]
  /** Le bonhomme de neige fini reste là jusqu'à la fin de la visite. */
  bonhomme: Object3D | null = null

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_SKI, enTenueDeNeige(profil), depart, prevenir, 'neige')
    this.arrivee = depart ? 0 : 3.4
    couvrirDeLaine(this.joueur, profil.id.length % 2 ? 1 : 3, false)
    this.montagne = new Montagne(this.eclairage, this.matiere)
    this.scene.add(this.montagne.groupe, this.grains.mesh)
    this.construire()
    this.objetsPistes = decorDesPistes(this)
    this.peupler(autres.map(enTenueDeNeige))
    this.coins = this.activites()
    this.quetes = quetesDuSki(this)
    this.pret(moment)
  }

  private activites(): Coin[] {
    const c = (id: string, nom: string, image: Coin['image'], couleur: string, objet: Coin['objet'], devant: Coin['devant'], ouvrir: () => Partie | 'sortir'): Coin => ({ id, nom, image, couleur, objet, devant, ouvrir: () => {
      const p = ouvrir()
      if (p !== 'sortir') this.quetes.poser()
      return p
    } })
    return [
      c('ski', 'Descendre à ski', 'skis', '#3a6fc4', [SKI.x, 2, SKI.z - 1.4], [SKI.x, SKI.z], () => new Ski(this)),
      c('luge', 'Descendre en luge', 'luge', '#c8483f', [LUGE.x, 1.7, LUGE.z - 1.2], [LUGE.x, LUGE.z], () => new Luge(this)),
      c('patin', 'Patiner sur la glace', 'patin', '#2f9fd0', [PATINOIRE.x - PATINOIRE.l / 2 + 0.6, 1.5, PATINOIRE.z + 1], [PATINOIRE.x - PATINOIRE.l / 2 - 1.1, PATINOIRE.z + 1.2], () => new Patinoire(this)),
      c('bonhomme', 'Faire un bonhomme de neige', 'bonhomme', '#4f8fe0', [BONHOMME.x, 2.1, BONHOMME.z], [BONHOMME.x - 0.2, BONHOMME.z + 1.6], () => new Bonhomme(this)),
      c('bataille', 'La bataille de boules de neige', 'bouleNeige', '#6d86c9', [BATAILLE.x, 1.6, BATAILLE.z], [BATAILLE.x, BATAILLE.z + 1.1], () => new Bataille(this)),
      c('chocolat', 'Un chocolat chaud', 'chocolat', '#b5703a', [CHALET.x + 0.9, 1.75, CHALET.z + CHALET.p / 2 + 0.6], [CHALET.x + 0.6, CHALET.z + CHALET.p / 2 + 1.25], () => new Chocolat(this)),
      c('ange', 'Faire un ange dans la neige', 'ange', '#8e6cef', [ANGE.x, 1.1, ANGE.z], [ANGE.x - 1.4, ANGE.z + 0.4], () => new Ange(this)),
      c('sortir', 'Rentrer à la maison', 'maison', '#5fae9a', [RETOUR.x, 1.7, RETOUR.z], [RETOUR.x, RETOUR.z - 1], () => 'sortir'),
    ]
  }
  /** Garde des objets dans le décor quand l'activité s'arrête. */
  garder(objets: Object3D[]) {
    const g = new Group()
    this.scene.add(g)
    g.add(...objets)
    return g
  }
  /** Une activité est réussie : la quête avance. */
  reussi(jeu: string) {
    this.quetes.reussi(jeu)
  }

  private construire() {
    // Le chalet du chocolat chaud, puis ceux du village, plus loin.
    const maisons: [number, number, number, number, number, number, string, boolean][] = [
      [CHALET.x, CHALET.z, 0, CHALET.l, CHALET.p, 2.7, '#3f8a5f', true],
      [-4.6, 9.4, PI / 2, 6, 4.6, 3, '#c8483f', false], [-5, 17.6, PI / 2 - 0.1, 5.4, 4.4, 2.6, '#3a6fb0', false], [-4.4, 25.4, PI / 2, 5.6, 4.4, 2.9, '#3f8a5f', false],
      [44.8, 10.6, -PI / 2, 6, 4.6, 3, '#3a6fb0', false], [45, 18.6, -PI / 2 + 0.1, 5.4, 4.4, 2.7, '#e0a030', false], [44.6, 26.4, -PI / 2, 5.4, 4.4, 2.6, '#c8483f', false],
    ]
    for (const [x, z, a, l, p, h, volet, comptoir] of maisons) {
      const { corps, lumiere } = chalet(l, p, h, volet, comptoir)
      this.poser(corps, x, 0, z, a)
      this.eclairer(lumiere.map((g) => g.rotateY(a)), x, 0, z)
    }
    this.poser(skisPlantes(), CHALET.x + CHALET.l / 2 + 0.5, 0, CHALET.z + CHALET.p / 2 + 0.2)
    this.poser(guirlande([CHALET.x - CHALET.l / 2 - 0.4, 2.8, CHALET.z + 2.6], [LAMPES[0][0], 2.6, LAMPES[0][1]]))
    this.poser(guirlande([CHALET.x + CHALET.l / 2 + 0.4, 2.8, CHALET.z + 2.6], [LAMPES[1][0], 2.6, LAMPES[1][1]]))

    const arbre = sapinDeNoel()
    this.poserHaut(arbre.corps, SAPIN.x, 0, SAPIN.z, [SAPIN.x - 2, SAPIN.z - 6, SAPIN.x + 2, SAPIN.z - 0.4], false, 0.35, true)
    this.eclairer(arbre.lumiere, SAPIN.x, 0, SAPIN.z)
    SAPINS.forEach(([x, z, t]) => this.poserHaut(sapinDePiste(t * 1.15), x, 0, z, [x - 1.6, z - 5, x + 1.6, z - 0.4]))
    for (const [x, z] of LAMPES) this.poserLampe(x, z)
    for (const [x, z, a] of BANCS) this.poser(banc(1.7, '#8a5a36'), x, 0, z, a)

    this.poser(rebord(PATINOIRE.l, PATINOIRE.p), PATINOIRE.x, 0, PATINOIRE.z)
    BATAILLE.murs.forEach(([x, z]) => this.poser(fort(2.3, 1.05), x, 0, z))
    this.poser(fort(2.8, 0.8), BATAILLE.x, 0, BATAILLE.z, PI)
    this.poser(panneau(), RETOUR.x + 1.3, 0, RETOUR.z)
    for (const s of [-1, 1]) {
      this.poser(fanionPorte('#3a8ee6', -s), SKI.x + s * 3.6, 0, 1.2)
      this.poser(fanionPorte('#e8483f', -s), LUGE.x + s * 2.6, 0, 1.2)
    }

    // Le télésiège
    this.poser(gare(), SIEGES.x, 0, 2.2)
    const h = SIEGES.haut
    for (let d = 14; d < LONG; d += 25) {
      const y = hauteur(SIEGES.x, -d)
      this.objetPose(pylone(cable(d) - y - 0.1).map((g) => g.translate(SIEGES.x, y, -d)))
    }
    this.objetPose([-1, 1].flatMap((s) => serie(24, (i) => {
      const [a, b] = [(i * LONG) / 24, ((i + 1) * LONG) / 24]
      const [ya, yb] = [cable(a), cable(b)]
      return pave(0.05, 0.05, Math.hypot(b - a, yb - ya) + 0.02, '#4b4f59', SIEGES.x + s * SIEGES.ecart, (ya + yb) / 2 - 0.025, -(a + b) / 2, { rx: Math.atan2(yb - ya, b - a) })
    })))
    this.roues = [this.objet(roueCable(), SIEGES.x, h, 0.4), this.objet(roueCable(), SIEGES.x, cable(LONG), -LONG)]
    this.sieges = new InstancedMesh(souderMatieres(siege('#e8483f')), this.matiere, NOMBRE_SIEGES)
    this.sieges.position.y = 0.05
    this.sieges.frustumCulled = false
    this.scene.add(this.sieges)
    // De tout petits skieurs, au loin sur la piste.
    this.skieurs = new InstancedMesh(souderMatieres([
      tube(0.17, 0.21, 0.55, '#ffffff', 0, 0.62, 0, { rx: 0.3 }, 10), ...[-1, 1].map((s) => pave(0.13, 0.6, 0.16, '#33405c', s * 0.12, 0.05, 0, { rx: -0.2 })), bille('#ffd9b8', 0, 1.35, 0.14, 0.19), bille('#ffffff', 0, 1.44, 0.12, [0.199, 0.17, 0.199]),
      ...[-1, 1].map((s) => pave(0.1, 0.03, 1.4, '#ffc531', s * 0.13, 0, 0.1)),
    ]), this.matiere, 5)
    this.skieurs.position.y = 0.05
    this.skieurs.frustumCulled = false
    serie(5, (i) => this.skieurs.setColorAt(i, new Color(COULEURS[i])))
    this.scene.add(this.skieurs)
    this.bougerSieges(0)

    this.traces = new InstancedMesh(new CircleGeometry(0.1, 10).rotateX(-PI / 2).scale(0.8, 1, 1.4), new MeshBasicMaterial({ color: '#7f9cc4', transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 110)
    this.traces.frustumCulled = false
    const vide = new Matrix4().makeScale(0, 0, 0)
    serie(110, (i) => this.traces.setMatrixAt(i, vide))
    this.scene.add(this.traces)
  }
  /** Du décor posé sur la montagne : trop loin pour être soudé au village. */
  objetPose(g: Parameters<MondeLibre['objet']>[0]) {
    const o = this.objet(g)
    o.geometry.computeBoundingSphere()
    return o
  }

  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    const corps = (p: Pantin, c: number, grand: boolean) => {
      couvrirDeLaine(p, c, grand)
      return p
    }
    this.papa = new Passant({ id: 'papa', nom: 'Papa', corps: corps(fabriquerPapa(), 3, true), terrain, echanges: () => AVEC_PAPA, hauteur: 0.62 }, scene)
    this.maman = new Passant({ id: 'maman', nom: 'Maman', corps: corps(fabriquerMaman() as Pantin, 2, true), terrain, echanges: () => AVEC_MAMAN, hauteur: 1.1 }, scene)
    this.reunir([this.papa], [[{ ou: [LUGE.x + 2, LUGE.z + 0.6], angle: -0.3, geste: 'saluer' }], [{ ou: [LUGE.x + 2.4, LUGE.z + 1.6], angle: 0.2, geste: 'encourager' }]])
    this.reunir([this.maman], [[{ ou: [CHALET.x - 1.6, CHALET.z + CHALET.p / 2 + 1.5], angle: 0.3, geste: 'boireChaud', objets: ['chocolatMains'] }]])

    // Ceux qui travaillent ici ne s'éloignent jamais : on sait toujours où les trouver.
    this.moniteur = new Passant({ id: 'moniteur', nom: 'Le moniteur de ski', corps: corps(fabriquerMoniteur(), 3, true), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 0.7 }, scene)
    this.hotesse = new Passant({ id: 'hotesse', nom: 'La dame du chalet', corps: corps(fabriquerHotesse(), 0, true), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.1 }, scene)
    this.reunir([this.moniteur], [[{ ou: [SKI.x + 2.6, SKI.z + 0.4], angle: -0.3, geste: 'saluer' }]])
    this.reunir([this.hotesse], [[{ ou: [CHALET.x + 2.1, CHALET.z + CHALET.p / 2 + 0.95], angle: -0.2, geste: 'choisir' }]])

    const enfants = autres.filter((p) => p.id !== this.profil.id).slice(0, 2).map((p, i) => new Passant({ id: p.id, nom: p.prenom, corps: corps(fabriquerEnfant(p), 2 + i, false), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    this.copains = [1, 5].map((i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: corps(fabriquerCopain(i), i === 1 ? 0 : 4, true), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const jeux: Poste[][] = [
      [{ ou: [24.6, 13], angle: 0.4, geste: 'saluer' }], [{ ou: [14.6, 19.4], angle: -0.6, geste: 'viserBoule', objets: ['bouleMain'] }], [{ ou: [22.8, 20.4], angle: 0.6, geste: 'encourager' }], [{ ou: [20.6, 9.6], angle: -0.4, geste: 'danser' }],
      [{ ou: [27.4, 22], angle: 0.3, geste: 'rire' }], [{ ou: [4.4, 13], angle: 0.5, geste: 'saluer' }], [{ ou: [13.8, 22.6], angle: 0.2, geste: 'accroupi' }], [{ ou: [36.8, 25], angle: -0.4, geste: 'saluer' }],
    ]
    for (const e of [...enfants, ...this.copains]) this.reunir([e], jeux)

    const deux = (x: number, z: number, a: number, g1: string, g2: string, e = 0.44): Poste[] => [-1, 1].map((s, i) => ({ ou: [x + s * e * Math.cos(a), z - s * e * Math.sin(a)], angle: a - s * 0.35, geste: i ? g2 : g1 }))
    const deja = this.passants.length
    inviter(this, {
      deux: [deux(12, 9.2, 0.2, 'parler', 'ecouter'), deux(26.8, 8.4, -0.3, 'parler', 'rire'), deux(23.6, 24, -0.2, 'saluer', 'parler'), deux(14.2, 13.4, 0.3, 'rire', 'parler')],
      musique: [[{ ou: [13.6, 11.2], angle: 0.15, geste: 'guitareDebout', objets: ['guitareSeche'], signe: 'note' }, { ou: [12.5, 11.8], angle: 0.4, geste: 'chanter', objets: ['micro'] }]],
      seul: [[{ ou: [22, 11.6], angle: 0.3, geste: 'saluer' }], [{ ou: [16, 23.6], angle: 0.2, geste: 'encourager' }]],
    }, false, 1)
    // Le foulard de Mami Cathy lui tient déjà bien chaud.
    this.passants.slice(deja).forEach((p, i) => {
      couvrirDeLaine(p.corps as Pantin, (i * 2 + 1) % COULEURS.length, true, p.id !== 'cathy')
      if (p.poste) p.corps.faire(p.poste.geste, p.poste.objets)
    })
  }

  // ---------- La neige qui vole ----------
  /** Une gerbe de poudreuse. */
  poudre(x: number, y: number, z: number, n: number, force = 1, vz = 0) {
    for (let i = 0; i < n; i++) {
      const [a, v] = [Math.random() * PI * 2, (0.4 + Math.random()) * force]
      this.grains.lancer({ x: x + Math.sin(a) * 0.12, y, z: z + Math.cos(a) * 0.12, vx: Math.sin(a) * v, vy: (0.8 + Math.random() * 1.5) * force, vz: Math.cos(a) * v + vz, duree: 0.5 + force * 0.25, taille: 0.05 + Math.random() * 0.07 * force, grossit: 0.05, gravite: 5 }, ['#ffffff', '#eaf2fb', '#d3e2f3'][i % 3])
    }
  }

  override changerMoment(moment: Moment) {
    super.changerMoment(moment)
    const brouillard = this.scene.fog as Fog
    // L'air de la montagne est clair : on voit jusqu'en haut des pistes.
    Object.assign(brouillard, { near: 95, far: 470 })
    // Le ciel est très loin, et de vraies montagnes remplacent les collines.
    const g = this.horizon.groupe
    g.scale.setScalar(3.5)
    if (g.children[2]) g.children[2].visible = false
    this.montagne.changerMoment(moment, '#' + brouillard.color.getHexString())
  }

  // ---------- La caméra ----------
  /** Un grand saut de la caméra, pour passer du village au sommet. */
  sauterCamera() {
    this.couper = true
  }
  /** Un regard plus large pour les descentes : on voit loin devant, et les sommets. */
  regarder(angle: number) {
    this.camera.fov = angle
    this.camera.updateProjectionMatrix()
    this.couper = true
  }
  protected override cadreMarche(): Cadre {
    if (this.arrivee > 0) return { x: 21, y: 19, z: 0, haut: 42, pente: 0 }
    const c = super.cadreMarche()
    // Plus on approche des pistes, plus on lève les yeux vers la montagne.
    const k = Math.max(0, Math.min(1, (17 - c.z) / 11))
    const leve = k * k * (3 - 2 * k)
    return { ...c, y: 0.6 + leve * 2, z: Math.max(3, Math.min(23.4, c.z - 0.5 - leve * 0.5)), haut: c.haut + leve * 2, pente: 0.52 - leve * 0.38 }
  }
  override toucher(sorte: Doigt['sorte'], x: number, y: number) {
    this.arrivee = 0
    super.toucher(sorte, x, y)
  }
  /** Rien de haut ne peut cacher la piste. */
  protected override solSous(x: number, z: number) {
    return hauteur(x, z)
  }
  protected override reflet() {
    const { x, z } = this.joueur.groupe.position
    const g = PATINOIRE
    // La glace ne reflète que quand on peut la voir.
    if (Math.abs(x - g.x) > 14 || Math.abs(z - g.z) > 11) return null
    return { y: 0, force: 0.8, flou: 1.6, zone: [g.x - g.l / 2, g.z - g.p / 2, g.x + g.l / 2, g.z + g.p / 2] as [number, number, number, number] }
  }
  /** La place d'un siège du télésiège : à l'aller (`cote` -1) et au retour. */
  placeSiege(i: number) {
    const tour = LONG * 2
    const k = (((this.tour + i * (tour / NOMBRE_SIEGES)) % tour) + tour) % tour
    const monte = k < LONG
    const d = monte ? k : tour - k
    return { d, monte, x: SIEGES.x + (monte ? -SIEGES.ecart : SIEGES.ecart), y: cable(d), z: -d }
  }

  // ---------- À chaque image ----------
  private bougerSieges(dt: number) {
    this.tour += this.allure * dt
    const [m, q, haut] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0)]
    for (let i = 0; i < NOMBRE_SIEGES; i++) {
      const p = this.placeSiege(i)
      // Assis, on regarde vers le haut en montant.
      this.sieges.setMatrixAt(i, m.compose(new Vector3(p.x, p.y - 0.05, p.z), q.setFromAxisAngle(haut, p.monte ? PI : 0), new Vector3(1, 1, 1)))
    }
    this.sieges.instanceMatrix.needsUpdate = true
    for (const r of this.roues) r.rotation.y += (this.allure / SIEGES.ecart) * dt
    this.skieurs.visible = !(this.partie instanceof Ski)
    if (!this.skieurs.visible) return
    for (let i = 0; i < 5; i++) {
      const d = LONG - ((this.temps * (5.2 + i * 0.5) + i * 41) % (LONG - 16))
      const s = Math.sin(d * 0.24 + i * 2)
      const x = pisteSki(d) + s * 3
      const angle = -Math.cos(d * 0.24 + i * 2) * 0.6
      this.skieurs.setMatrixAt(i, m.compose(new Vector3(x, hauteur(x, -d), -d), q.setFromAxisAngle(haut, angle), new Vector3(1, 1, 1)))
    }
    this.skieurs.instanceMatrix.needsUpdate = true
  }

  protected vivre(dt: number) {
    if (this.arrivee > 0) this.arrivee -= dt
    this.grains.animer(dt)
    this.bougerSieges(dt)
    // Les flocons tombent autour de l'enfant, même tout en haut.
    if (this.averse) this.averse.objet.position.y = Math.max(0, hauteur(this.joueur.groupe.position.x, this.joueur.groupe.position.z) - 1)
    if (!this.partie) this.marquer()
    this.quetes.image(dt)
  }
  /** Des pas dans la neige. */
  private marquer() {
    const { x, z, angle: a } = this.marcheur
    const d = Math.hypot(x - this.dernierPas.x, z - this.dernierPas.z)
    if (d < 0.42) return
    this.pied = -this.pied
    this.dernierPas = { x, z }
    if (d > 2) return
    this.traces.setMatrixAt(this.numero++ % 110, new Matrix4().compose(new Vector3(x + Math.cos(a) * this.pied * 0.11, 0.014, z - Math.sin(a) * this.pied * 0.11), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a), new Vector3(1, 1, 1)))
    this.traces.instanceMatrix.needsUpdate = true
    jouerPas()
  }
  /** Une boule éclate. */
  eclater(x: number, y: number, z: number, n = 14) {
    this.poudre(x, y, z, n, 0.9)
    jouerNeige()
  }

  override guider() {
    this.quetes.guider()
  }
  override arreterPartie() {
    const jouait = !!this.partie
    super.arreterPartie()
    this.allure = 1.5
    // Pendant la construction, `quetes` n'existe pas encore.
    if (jouait) (this.quetes as Quetes | undefined)?.reprendre()
  }

  override liberer() {
    this.montagne.liberer()
    this.quetes.liberer()
    for (const o of this.objetsPistes) o.removeFromParent()
    super.liberer()
  }
}
