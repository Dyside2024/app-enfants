import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { meteoDe } from '../../app/meteo'
import type { Moment } from '../../app/moment'
import type { Point } from '../../appartement/deplacement'
import { fabriquerEnfant } from '../../appartement/personnages/enfant'
import { anneau, bille, boite, tube } from '../../appartement/decor/formes'
import type { Profil } from '../../stockage/db'
import { jouerCloche } from '../../ui/bruitages'
import { Passant, type Poste } from '../base/gens'
import type { Ecran } from '../base/monde'
import type { Coin } from '../base/types'
import { arbre, banc, grille, pave, serie } from '../decor/nature'
import { PRENOMS, fabriquerCopain } from '../personnages/camarades'
import { echangesAvec, ENTRE_ENFANTS } from '../personnages/echanges'
import { fabriquerProche } from '../personnages/proches'
import { Craie, fabriquerXylo, Tableau, tableXylo, Xylo } from './classe'
import { Billes, Chat, Corde, fabriquerCorde, Marelle, Panier, peindreMarelle, POSTES_CORDE } from './cour'
import { affaires, ARBRES, bureau, CLASSE, cloche, clocheSeule, HAUT_FACADE, imageFacade, LARGE, manteaux, panneau, PROFOND, pupitre, TABLEAU } from './decor'
import { BILLES, CORDE, MA_PLACE, MARELLE, PANIER, PLAN_ECOLE, PUPITRES, XYLO } from './plan'
import { casiers, coinLecture, plante, VieClasse } from './vie'
import { MondeAQuetes } from '../quetes'

/* L'école : la cour, ses jeux, et la classe. La cloche fait rentrer ou sortir tout le monde. */

const PI = Math.PI
const seul = (x: number, z: number, angle: number, geste = '', plus: Partial<Poste> = {}): Poste[] => [{ ou: [x, z], angle, geste, ...plus }]

/** Là où l'on joue pendant la récréation. */
const COINS_COUR: Poste[][] = [
  seul(7.6, 5.4, 0.3, 'danser'), seul(2.4, 1.5, 0, 'assis', { siege: { x: 2.4, y: 0.47, z: 0.72 } }), seul(4, 1.5, 0, 'lire', { objets: ['livre'], siege: { x: 4, y: 0.47, z: 0.72 } }),
  seul(8.4, 9.4, 0.8, 'parler'), seul(13, 9.6, -0.6, 'gym'), seul(17, 11.6, -0.4, 'grimace'), seul(21.4, 12.6, 1.2, 'lancer'), seul(26.4, 16.6, -0.8, 'encourager'), seul(2.2, 10.2, 0.6, 'jouerSol', { objets: ['voiture'], siege: { x: 2.2, y: 0.02, z: 10.4 } }), seul(17.4, 3.4, -0.5, 'saluer'),
]
const POSTES_CLASSE = PUPITRES.map(([x, z], i): Poste => ({ ou: [x - 1.02, z + 0.75], angle: PI, geste: i % 3 === 1 ? 'leverDoigt' : 'assisClasse', siege: { x, y: 0.44, z: z + 0.66 } }))

export class Ecole extends MondeAQuetes {
  protected readonly monde = 'ecole'
  tableau!: Tableau
  lames!: ReturnType<typeof fabriquerXylo>
  angleCorde = 0
  private corde!: Mesh
  private vie!: VieClasse
  private battant!: Mesh
  private branle = 0
  private eleves: Passant[] = []
  private enClasse = false
  private jeuDeCorde = false

  constructor(profil: Profil, autres: Profil[], moment: Moment, depart: (Point & { angle: number }) | null, prevenir: (e: Ecran) => void) {
    super(PLAN_ECOLE, profil, depart, prevenir, meteoDe('ecole'))
    this.construire()
    this.peupler(autres)
    this.coins = this.activites()
    this.pret(moment)
  }

  private activites(): Coin[] {
    return [
      { id: 'devoirs', nom: 'Faire ses devoirs', image: 'cartable', couleur: '#3a8ee6', objet: [PUPITRES[MA_PLACE][0], 1.5, PUPITRES[MA_PLACE][1]], devant: [PUPITRES[MA_PLACE][0] - 1.02, PUPITRES[MA_PLACE][1] + 0.6], ouvrir: () => 'devoirs' },
      { id: 'tableau', nom: 'Dessiner au tableau', image: 'craie', couleur: '#2f8f6e', objet: [TABLEAU.x, TABLEAU.y + 0.5, 0.3], devant: [TABLEAU.x - 1.3, 1.25], ouvrir: () => new Craie(this) },
      { id: 'xylo', nom: 'Jouer du xylophone', image: 'xylo', couleur: '#8e6cef', objet: [XYLO.x, 1.5, XYLO.z], devant: [XYLO.x, XYLO.z - 0.75], ouvrir: () => new Xylo(this) },
      { id: 'cloche', nom: 'Sonner la cloche', image: 'cloche', couleur: '#d99a2b', objet: [12.9, 2.9, 0.4], devant: [12.9, 1], ouvrir: () => this.sonner() },
      { id: 'marelle', nom: 'La marelle', image: 'marelle', couleur: '#e8483f', objet: [MARELLE.x, 1, MARELLE.bas + 0.3], devant: [MARELLE.x, MARELLE.bas + 0.9], ouvrir: () => new Marelle(this) },
      { id: 'corde', nom: 'La corde à sauter', image: 'corde', couleur: '#e85d9e', objet: [CORDE.x, 2.2, CORDE.z], devant: [CORDE.x, CORDE.z + 1.4], ouvrir: () => new Corde(this) },
      { id: 'chat', nom: 'Jouer à chat', image: 'chat', couleur: '#f0803c', objet: [7.6, 1.7, 4.6], devant: [7.6, 4.6], ouvrir: () => new Chat(this) },
      { id: 'billes', nom: 'Les billes', image: 'billes', couleur: '#2fb380', objet: [BILLES.x, 0.9, BILLES.z], devant: [BILLES.x, BILLES.z + 2], ouvrir: () => new Billes(this) },
      { id: 'panier', nom: 'Le panier', image: 'panier', couleur: '#e8685a', objet: [PANIER.x - 0.4, 3.3, PANIER.z], devant: [PANIER.tir, PANIER.z], ouvrir: () => new Panier(this) },
      { id: 'sortir', nom: 'Sortir', image: 'maison', couleur: '#5fae9a', objet: [13.5, 1.9, PROFOND - 0.6], devant: [13.5, 17.7], ouvrir: () => 'sortir' },
    ]
  }

  private construire() {
    const { x0, x1, z1 } = CLASSE
    // La façade, sa corniche, son toit et ses marches
    const facade = new Mesh(new PlaneGeometry(LARGE, HAUT_FACADE), new MeshStandardMaterial({ map: imageFacade(), roughness: 0.9 }))
    facade.position.set(LARGE / 2, HAUT_FACADE / 2, 0.1)
    facade.receiveShadow = true
    this.scene.add(facade)
    this.poser([
      boite(LARGE + 0.6, 0.26, 0.5, '#e9dcc2', LARGE / 2, HAUT_FACADE - 0.02, 0, {}, 0.05), boite(x0, 0.1, 0.24, '#e9dcc2', x0 / 2, 3.52, 0.16, {}, 0.03), pave(LARGE + 0.4, 2.2, 0.3, '#7c8a99', LARGE / 2, HAUT_FACADE + 0.1, -1, { rx: -0.75 }), pave(LARGE, HAUT_FACADE, 0.2, '#b9654a', LARGE / 2, 0, -0.02),
      boite(2.7, 0.14, 0.75, '#d8cbb2', 10.3, 0, 0.4), boite(2.2, 0.14, 0.42, '#e2d6be', 10.3, 0.14, 0.28), ...serie(3, (i) => [boite(0.7, 0.9, 0.7, '#b9654a', 4 + i * 9.5, HAUT_FACADE + 0.9, -1.1), tube(0.13, 0.15, 0.3, '#d98d64', 4 + i * 9.5, HAUT_FACADE + 1.8, -1.1)]).flat(),
      // Les murs coupés de la classe
      ...([[x0, 0.1, 5.2], [x0, 6.9, z1]] as const).map(([x, a, b]) => boite(0.24, 0.72, b - a, '#e9dcc2', x, 0, (a + b) / 2, {}, 0.03)), boite(x1 - x0 + 0.3, 0.55, 0.24, '#e9dcc2', (x0 + x1) / 2, 0, z1, {}, 0.03), boite(0.24, 1.6, z1, '#e9dcc2', LARGE - 0.12, 0, z1 / 2, {}, 0.03),
      ...[5.2, 6.9].map((z) => boite(0.32, 0.95, 0.2, '#2f6b5a', x0, 0, z, {}, 0.03)),
      // Le mur de la cour, à gauche, et la grille de la rue
      boite(0.3, 1.5, PROFOND, '#c9714f', 0.05, 0, PROFOND / 2, {}, 0.03), boite(0.42, 0.12, PROFOND, '#e9dcc2', 0.05, 1.5, PROFOND / 2, {}, 0.03), boite(0.3, 1.1, PROFOND - z1, '#c9714f', LARGE - 0.05, 0, (PROFOND + z1) / 2, {}, 0.03),
      ...grille(0.2, 12.4, PROFOND - 0.35, 0.95, '#3b6f8f'), ...grille(14.6, LARGE - 0.1, PROFOND - 0.35, 0.95, '#3b6f8f'), ...[12.4, 14.6].map((x) => boite(0.42, 1.25, 0.42, '#c9714f', x, 0, PROFOND - 0.35)), ...[12.4, 14.6].map((x) => bille('#e9dcc2', x, 1.38, PROFOND - 0.35, 0.2)),
    ])
    // Le drapeau
    this.poser([tube(0.035, 0.035, 1.5, '#e9e2d2', 10.3, 4.1, 0.55, { rx: 0.7 }, 10), bille('#e8c766', 10.3, 5.42, 1.05, 0.06)])
    this.objet([pave(0.3, 0.6, 0.02, '#2c4f9e', 0.15), pave(0.3, 0.6, 0.02, '#ffffff', 0.45), pave(0.3, 0.6, 0.02, '#d8382f', 0.75)], 10.3, 4.62, 0.98).rotation.x = 0.2
    // Le préau, avec son banc et ses porte-manteaux
    this.poser([...serie(3, (i) => tube(0.08, 0.08, 2.7, '#3b6f8f', 0.9 + i * 2.52, 0, 2.35, {}, 12)), boite(5.5, 0.12, 0.12, '#3b6f8f', 3.4, 2.62, 2.35)])
    this.poserHaut([boite(5.9, 0.09, 2.7, '#8794a3', 0, 0, 0, { rx: 0.14 }, 0.03), ...serie(12, (i) => boite(0.04, 0.05, 2.7, '#6f7c8b', -2.7 + i * 0.49, 0.07, 0, { rx: 0.14 }, 0.01))], 3.4, 2.82, 1.25, [0, 0, 6.6, 2.6])
    this.poser(banc(3.4, '#c98d52'), 3.4, 0, 0.72)
    // La marelle, les billes, la corde, le panier
    this.scene.add(peindreMarelle())
    this.poser(panneau(), 28, 0, PANIER.z)
    this.poser([anneau(0.25, 0.024, '#f0803c', { rx: PI / 2 }), boite(0.42, 0.05, 0.12, '#f0803c', 0.44, -0.03, 0)], PANIER.x - 0.62, PANIER.y, PANIER.z)
    this.objet(serie(14, (i) => { const a = (i / 14) * PI * 2; return tube(0.012, 0.012, 0.46, '#ffffff', Math.sin(a) * 0.23, -0.46, Math.cos(a) * 0.23, { rx: -Math.cos(a) * 0.25, rz: Math.sin(a) * 0.25 }, 5) }), PANIER.x - 0.62, PANIER.y, PANIER.z)
    this.poser([craieAuSol()], BILLES.x, 0, BILLES.z)
    this.corde = fabriquerCorde(this)
    // Les arbres et leurs bancs ronds
    ARBRES.forEach(([x, z], i) => {
      this.planter(arbre(i * 5 + 2, 1.05), x, z, i === 2 ? [CLASSE.x0, 0, LARGE, z - 0.2] : undefined, i === 2 ? 0.13 : undefined)
      this.poser([...serie(12, (k) => { const a = (k / 12) * PI * 2; return boite(0.44, 0.07, 0.34, k % 2 ? '#c98d52' : '#d59c62', Math.sin(a) * 0.68, 0.38, Math.cos(a) * 0.68, { ry: a }, 0.02) }), ...serie(6, (k) => { const a = (k / 6) * PI * 2 + 0.26; return pave(0.07, 0.38, 0.07, '#4a6b8c', Math.sin(a) * 0.68, 0, Math.cos(a) * 0.68) })], x, 0, z)
    })
    for (const [x, z] of [[8.2, 1.2], [18, 9.9], [20.2, 18], [0.9, 14.6]]) this.poserLampe(x, z)
    // La cloche
    this.poser(cloche(), 12.9, 0, 0.12)
    this.battant = this.objet(clocheSeule(), 12.9, 2.36, 0.6)

    // La classe
    this.poser([boite(TABLEAU.l + 0.24, TABLEAU.h + 0.24, 0.07, '#a8764a', TABLEAU.x, TABLEAU.y - TABLEAU.h / 2 - 0.12, TABLEAU.z - 0.03, {}, 0.02), boite(TABLEAU.l, 0.05, 0.16, '#c98d52', TABLEAU.x, TABLEAU.y - TABLEAU.h / 2 - 0.12, TABLEAU.z + 0.08, {}, 0.015), ...serie(5, (i) => boite(0.14, 0.03, 0.03, ['#ffffff', '#ffd84d', '#ff8fb3', '#8fd6ff', '#9be58f'][i], TABLEAU.x - 0.7 + i * 0.24, TABLEAU.y - TABLEAU.h / 2 - 0.07, TABLEAU.z + 0.1, {}, 0.01)), boite(7.6, 0.12, 1.3, '#b9793f', 24.4, 0, 0.72, {}, 0.02)])
    this.tableau = new Tableau()
    this.scene.add(this.tableau.mesh)
    PUPITRES.forEach(([x, z], i) => {
      this.poser([...pupitre(i === MA_PLACE ? '#ffc531' : i % 2 ? '#e8685a' : '#4b9bd6'), ...affaires(i)], x, 0, z)
    })
    this.poser(cartableSurPupitre(), PUPITRES[MA_PLACE][0] - 0.3, 0.69, PUPITRES[MA_PLACE][1] - 0.02)
    this.poser(bureau(), 26.9, 0.1, 1.75)
    this.poser(casiers(2.2), 20.1, 0, 7.82)
    this.poser(coinLecture(), 23.9, 0, 8.3)
    this.poser(plante(1.25), 28.3, 0.12, 0.62)
    this.poser(plante(0.5), 26.15, 0.96, 1.55)
    this.vie = new VieClasse(this)
    this.poser(manteaux(7), x0 + 0.12, 0, 2.9, PI / 2)
    this.poser(tableXylo(), XYLO.x, 0, XYLO.z)
    this.lames = fabriquerXylo(this)
    this.eclairer(serie(2, (i) => boite(0.9, 0.05, 0.05, '#fff3cf', i * 3 - 1.5, 0, 0)), TABLEAU.x, 3.02, 0.35)
  }

  private peupler(autres: Profil[]) {
    const { terrain, scene } = this
    this.eleves = serie(6, (i) => new Passant({ id: `copain-${i}`, nom: PRENOMS[i], corps: fabriquerCopain(i), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    const frere = autres.find((p) => p.id !== this.profil.id)
    if (frere) this.eleves.push(new Passant({ id: frere.id, nom: frere.prenom, corps: fabriquerEnfant(frere), terrain, echanges: () => ENTRE_ENFANTS, hauteur: 1.45, vitesse: 1.9 }, scene))
    this.reunir(this.eleves.slice(0, 2), [POSTES_CORDE])
    for (const e of this.eleves.slice(2)) this.reunir([e], COINS_COUR)
    const maitresse = new Passant({ id: 'maitresse', nom: 'La maîtresse', corps: fabriquerProche('maitresse'), terrain, echanges: () => echangesAvec('maitresse'), hauteur: 1.05 }, scene)
    this.reunir([maitresse], [seul(17.2, 7.8, -0.9, 'brasCroises'), seul(12.2, 6.2, 0.2, 'saluer'), seul(9.2, 2, 0, 'brasCroises')])
    this.maitresse = maitresse
  }
  private maitresse!: Passant

  // ---------- La cloche ----------
  private sonner() {
    jouerCloche()
    this.branle = 1.6
    this.joueur.faire('sonner')
    this.sonnerie = 1.5
    this.reussir('cloche')
    if (this.enClasse) this.recreation()
    else this.rentrer()
  }
  private sonnerie = 0
  private rentrer() {
    this.enClasse = true
    this.figes = true
    const places = POSTES_CLASSE.filter((_, i) => i !== MA_PLACE)
    this.eleves.forEach((e, i) => e.aller(places[i]))
    this.maitresse.aller({ ou: [20.2, 1.35], angle: 0.35, geste: 'montrerTableau' })
  }
  private recreation() {
    this.enClasse = false
    this.figes = false
    this.renvoyer()
  }
  /** Chacun retourne à ce qu'il faisait. */
  renvoyer() {
    for (const g of this.groupes) g.membres.forEach((p, i) => p.aller(g.ici[i]))
  }
  /** Les copains les plus proches, pour jouer (pas ceux qui tournent la corde). */
  appeler(n: number): Passant[] {
    if (this.enClasse) this.recreation()
    const { x, z } = this.marcheur
    return this.eleves.slice(2).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n)
  }

  // ---------- La corde ----------
  tournerCorde(joue: boolean) {
    this.jeuDeCorde = joue
    if (joue && this.enClasse) this.recreation()
    this.angleCorde = joue ? 0.6 : 0
    this.eleves.slice(0, 2).forEach((e, i) => {
      e.muet = joue
      if (joue && Math.hypot(e.x - POSTES_CORDE[i].ou[0], e.z - POSTES_CORDE[i].ou[1]) > 0.4) e.aller(POSTES_CORDE[i], true)
    })
  }
  cordePrete() {
    return this.eleves.slice(0, 2).every((e) => e.etat === 'poste')
  }

  override changerMoment(moment: Moment) {
    super.changerMoment(moment)
    this.vie.changerMoment(moment)
  }
  protected override alleger() {
    super.alleger()
    this.vie?.alleger()
  }

  /** Le parquet de la classe. */
  protected override reflet() {
    const { x } = this.marcheur
    return x > CLASSE.x0 - 4 && x < CLASSE.x1 + 4 ? { y: 0.02, force: 1, flou: 2.4, zone: [CLASSE.x0, 0, CLASSE.x1, CLASSE.z1] as [number, number, number, number] } : null
  }

  protected vivre(dt: number) {
    this.vie.image(this.temps, this.joueur.groupe.position.x, this.joueur.groupe.position.z)
    // La corde tourne toute seule quand les copains sont à leur place.
    const la = this.cordePrete() && !this.enClasse
    this.corde.visible = la
    if (la && !this.jeuDeCorde) this.angleCorde += dt * 3.4
    this.corde.rotation.x = this.angleCorde
    // En bas elle frôle le sol ; en haut elle passe bien au-dessus de la tête et du chapeau.
    this.corde.scale.y = 1.42 - 0.42 * Math.cos(this.angleCorde)
    this.branle = Math.max(0, this.branle - dt)
    this.battant.rotation.z = Math.sin(this.temps * 14) * 0.5 * Math.min(1, this.branle)
    if (this.sonnerie > 0) {
      this.sonnerie -= dt
      if (this.sonnerie <= 0 || this.marcheur.elan > 0.3) {
        this.sonnerie = 0
        this.joueur.faire()
      }
    }
  }
}

const craieAuSol = () => tube(1.36, 1.36, 0.012, '#d9d4c9', 0, 0, 0, {}, 48)
const cartableSurPupitre = () => [boite(0.4, 0.34, 0.16, '#3a8ee6', 0, 0, 0, { ry: 0.2 }, 0.05), boite(0.41, 0.16, 0.18, '#2c74c4', 0, 0.18, 0.005, { ry: 0.2 }, 0.05), ...[-0.1, 0.1].map((x) => boite(0.05, 0.2, 0.19, '#ffd84d', x, 0.06, 0.012, { ry: 0.2 }, 0.012))]
