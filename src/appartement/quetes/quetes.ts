import { Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3, type Scene } from 'three'
import { jouerBravo, jouerPop, jouerSaut, jouerSerie, jouerTic } from '../../ui/bruitages'
import { CHEZ_NOUS, longueur, toutDroit, type Marcheur, type Point } from '../deplacement'
import type { Famille } from '../famille/famille'
import type { Habitant } from '../famille/habitant'
import type { ImageId } from '../famille/images'
import { estPetit, type Jeu } from '../famille/jeux'
import type { Pantin } from '../famille/pantin'
import type { Bulle } from '../famille/signes'
import type { Chose } from '../jouets/jouets'
import { LAMPES_VISIBLES } from '../maison'
import { vientDeJouer } from '../concert/partie'
import { pieceEn, type Coin, type CoinId, type PieceId } from '../plan'
import { choisir, noter, reposDe } from './carnet'
import { melanger } from '../../modules/jeux/jeux'
import { CACHETTES, QUETES, totalDe, type Quete, type Qui } from './catalogue'
import { formeQuete } from './formes'

/*
 * Les quêtes : une petite mission à la fois, en une ou deux actions, montrée par des images.
 * Les mêmes pour tous les enfants. Impossible de rater : l'objet se ramasse en marchant dessus, il se donne en
 * s'approchant, on ne le perd jamais, et des étoiles montrent le chemin. La liste est dans catalogue.ts, le choix de
 * la suivante et le rythme des cadeaux (personnage/verrous.ts) dans carnet.ts.
 */

/** On ramasse en passant à cette distance, et on donne à celle-ci. */
const [RAMASSER, DONNER] = [0.55, 1.7]
/** Sans rien trouver au bout de tant de secondes, les étoiles montrent le chemin toutes seules, puis encore de temps en temps. */
const [AIDE, ENCORE] = [14, 22]

/** Ce que l'écran montre : la carte de la quête. */
export interface VueQuete {
  id: string
  image?: ImageId
  coin?: CoinId
  /** Pour qui (l'identifiant de la personne), ou l'endroit où ça se range. Sans rien : il suffit de le faire. */
  vers: string | null
  /** Celui qui confie l'objet. */
  de: string | null
  /** Le jeu à choisir avec elle : son image s'agite dans les choix. */
  jeu?: string
  /** L'enfant a l'objet : la deuxième image s'allume. */
  porte: boolean
  /** Ce qui est fait, sur le total. */
  fait: number
  total: number
}

interface EnCours {
  quete: Quete
  qui: string | null
  de: string | null
  objet: Point | null
  porte: boolean
  /** Ce qui est ramassé dans un tas. */
  ranges: number[]
  /** Combien de fois c'est fait, ou depuis combien de secondes. */
  fait: number
  /** La lampe à allumer : toujours la même, du début à la fin. */
  lampe?: string
  /** L'enfant n'est pas dans le rond doré : y entrer compte. */
  hors?: boolean
}
/** Par enfant, tant que l'app reste ouverte : la quête en cours continue en revenant dans l'appartement. */
const memoire = new Map<string, { enCours: EnCours | null; repos: number }>()

interface Vol {
  corps: Mesh
  t: number
  de: Vector3
  vers: Vector3
}

/** Ce que les quêtes demandent au reste de l'appartement. */
export interface Maisonnee {
  /** Débloqué ? */
  a: (cadeau: string) => boolean
  /** Une chose de la maison ou un jouet, s'il est là. */
  chose: (id: string) => Chose | undefined
  /** Un coin, s'il est ouvert et libre. */
  coin: (id: CoinId) => Coin | undefined
  allerAuCoin: (c: Coin) => void
  /** L'enfant y va et s'en sert. */
  faire: (c: Chose) => void
}
/** La bulle flotte à cette hauteur au-dessus de la chose dont il faut se servir. */
export const BULLE = 0.22
/** Le temps à passer dans un coin, en secondes. */
const DANS_LE_COIN = 4
/** Le plus grand tas. */
const TAS = Math.max(...QUETES.map((q) => q.tas?.places.length ?? 0))

export class Quetes {
  /** On est en train de rendre l'objet : l'écran n'interrompt pas ce moment. */
  donne: Habitant | null = null
  /** Celui que l'enfant vient de quitter en touchant ailleurs : on ne le rappelle pas tout de suite. */
  private laisse: { h: Habitant; t: number } | null = null
  private m: { enCours: EnCours | null; repos: number }
  private bulle: Bulle
  private objet: Mesh
  private rond: Mesh<RingGeometry, MeshBasicMaterial>
  private jouets: Mesh[]
  private ronds: Mesh<RingGeometry, MeshBasicMaterial>[]
  private vols: Vol[] = []
  private temps = 0
  private cherche = 0
  private etincelle = 0
  /** Le chemin d'étoiles : ce qu'il reste à montrer. */
  private chemin: { points: Vector3[]; t: number } | null = null
  private tenait = false
  private arret = false
  private joueur: Marcheur
  private pantin: Pantin
  private famille: Famille
  private montrer: (v: VueQuete | null) => void
  private gagner: (q: Quete, cadeau: boolean) => void
  private profil: string
  private chez: Maisonnee

  constructor(scene: Scene, profilId: string, chez: Maisonnee, joueur: Marcheur, pantin: Pantin, famille: Famille, montrer: (v: VueQuete | null) => void, gagner: (q: Quete, cadeau: boolean) => void) {
    this.profil = profilId
    this.chez = chez
    this.joueur = joueur
    this.pantin = pantin
    this.famille = famille
    this.montrer = montrer
    this.gagner = gagner
    let m = memoire.get(profilId)
    if (!m) memoire.set(profilId, (m = { enCours: null, repos: reposDe(profilId) }))
    this.m = m
    this.bulle = famille.signes.bulle()
    const matiere = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
    const jouet = (id: string) => {
      const o = new Mesh(formeQuete(id), matiere)
      o.visible = false
      scene.add(o)
      return o
    }
    const cercle = new RingGeometry(0.27, 0.36, 36).rotateX(-Math.PI / 2)
    const rond = () => {
      const o = new Mesh(cercle, new MeshBasicMaterial({ color: '#ffc531', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
      o.visible = false
      scene.add(o)
      return o
    }
    this.objet = jouet('mediator')
    this.rond = rond()
    this.jouets = Array.from({ length: TAS }, () => jouet('canard'))
    this.ronds = this.jouets.map(rond)
    this.aJoue = vientDeJouer(profilId)
    famille.surArrivee = (h) => this.merciDe(h)
    famille.surFini = (h, jeu) => this.jeuFini(h, jeu)
    // La personne de la quête n'est plus là (un profil retiré) : on oublie.
    const e = m.enCours
    if ([e?.qui, e?.de].some((id) => id && !famille.habitants.some((h) => h.id === id))) m.enCours = null
    this.installer()
  }

  /** Il vient de jouer un morceau en entier. */
  private aJoue: boolean

  get enCours() {
    return this.m.enCours?.quete ?? null
  }

  /** Sa bulle de quête flotte au-dessus de sa tête. */
  demandeur(h: Habitant) {
    return this.personne()?.id === h.id
  }

  /** Celui vers qui aller maintenant : celui qui confie l'objet, puis celui qui l'attend. */
  private personne() {
    const e = this.m.enCours
    const id = e?.de && !e.porte ? e.de : e?.qui
    return id ? this.famille.habitants.find((h) => h.id === id) : undefined
  }

  // ---------- Choisir une quête ----------
  private trouver(qui: Qui) {
    return this.famille.habitants.find((h) => (qui === 'enfant' ? h.genre === 'enfant' : h.id === qui) && !h.jeux && (qui === 'alma' || !h.activite?.dort))
  }

  /** Peut-on la faire maintenant ? La personne est réveillée, le lit est libre… */
  private possible(q: Quete) {
    if (q.si && !this.chez.a(q.si)) return false
    if (q.eveilles && !this.trouver('papa') && !this.trouver('maman')) return false
    if ((q.qui && !this.trouver(q.qui)) || (q.de && !this.trouver(q.de))) return false
    if (q.chose && q.chose !== 'lampe' && !this.cible(q)) return false
    return !q.coin || !!this.chez.coin(q.coin)
  }

  /** La chose dont il faut se servir. */
  private cible(q: Quete): Chose | undefined {
    return this.chez.chose(q.chose === 'lampe' ? (this.m.enCours?.lampe ?? this.lampe()) : q.chose!)
  }

  /** La lampe la plus proche à pied, parmi celles que l'on voit bien, sans gêner quelqu'un qui dort ou qui s'en sert. */
  private lampe(): string {
    const j = this.joueur
    const prises = this.famille.habitants.filter((h) => !estPetit(h)).map((h) => pieceEn(h.x, h.z))
    const libres = LAMPES_VISIBLES.filter((l) => !prises.includes(l.piece) && l.piece !== pieceEn(j.x, j.z))
    const loin = (id: string) => {
      const but = this.chez.chose(id)!.devant!
      return longueur(j, CHEZ_NOUS.chemin(j, but))
    }
    return (libres.length ? libres : LAMPES_VISIBLES).map((l) => ({ id: l.id, d: loin(l.id) })).sort((a, b) => a.d - b.d)[0].id
  }

  /** L'enfant veut une quête : la sienne, ou une nouvelle tout de suite. */
  montrerMaintenant() {
    if (!this.m.enCours) this.lancer()
    this.cherche = 0
    this.guider()
  }

  private lancer() {
    const q = choisir(this.profil, QUETES.filter((q) => this.possible(q)), (q) => !!q.cadeau && !this.chez.a(q.cadeau))
    this.m.repos = 5
    if (q) this.commencer(q)
  }

  /** Commence cette quête (aussi pour les essais). */
  commencer(quete: Quete) {
    if (!this.possible(quete)) return
    const qui = quete.qui ? this.trouver(quete.qui)! : null
    this.m.enCours = { quete, qui: qui?.id ?? null, de: quete.de ? this.trouver(quete.de)!.id : null, objet: quete.objet && !quete.de ? this.cachette(qui!) : null, porte: false, ranges: [], fait: 0, lampe: quete.chose === 'lampe' ? this.lampe() : undefined }
    this.cherche = 0
    jouerSerie(3)
    this.installer()
  }

  /** Une cachette dans une autre pièce que l'enfant, ni trop près, ni au bout de l'appartement. */
  private cachette(h: Habitant): Point {
    const j = this.joueur
    const ici = ([x, z]: readonly number[]) => pieceEn(x, z) === pieceEn(j.x, j.z) || Math.hypot(x - h.x, z - h.z) < 2.5
    const ailleurs = melanger(CACHETTES.filter((c) => !ici(c)))
    // Cinq au hasard suffisent : chercher le chemin de chacune figerait l'image.
    const notes = (ailleurs.length ? ailleurs : melanger([...CACHETTES])).slice(0, 5).map(([x, z]) => {
      const loin = longueur(j, CHEZ_NOUS.chemin(j, { x, z }))
      return { x, z, note: Math.abs(loin - 8) + Math.random() * 7 }
    }).sort((a, b) => a.note - b.note)
    return { x: notes[0].x, z: notes[0].z }
  }

  private installer() {
    const e = this.m.enCours
    if (e?.quete.objet) this.objet.geometry = formeQuete(e.quete.objet)
    e?.quete.tas?.formes.forEach((id, i) => (this.jouets[i].geometry = formeQuete(id)))
    this.dire()
  }

  private dire() {
    const e = this.m.enCours
    this.montrer(e && { id: e.quete.id, image: e.quete.image, coin: e.quete.coin, vers: e.qui ?? e.quete.tas?.image ?? null, de: e.de, jeu: e.quete.jeu, porte: e.porte, fait: e.quete.tas ? e.ranges.length : e.fait, total: totalDe(e.quete) })
  }

  // ---------- Avancer ----------
  /** Cette chose fait partie de la quête : elle passe avant ce qui l'entoure. */
  estCherchee = (c: Chose) => this.choses.some((q) => q.id === c.id)

  /** Ce qu'on peut toucher : l'objet perdu, ce qu'il faut ramasser, la chose dont il faut se servir. */
  get choses(): Chose[] {
    const e = this.m.enCours
    if (!e) return []
    if (e.objet && !e.porte) return [{ id: 'quete', x: e.objet.x, y: 0.35, z: e.objet.z, agir: () => this.ramasser() }]
    if (e.quete.chose) return [this.cible(e.quete)].filter((c) => !!c)
    const coin = e.quete.coin && this.chez.coin(e.quete.coin)
    if (coin) return [{ id: 'quete', x: coin.objet[0], y: coin.objet[1], z: coin.objet[2], devant: { x: coin.devant[0], z: coin.devant[1] }, agir: () => this.chez.allerAuCoin(coin) }]
    return (e.quete.tas?.places ?? []).map(([x, z], i) => ({ id: 'ranger' + i, x, y: 0.25, z, agir: () => this.ranger(i) })).filter((_, i) => !e.ranges.includes(i))
  }

  /** L'enfant vient de se servir de cette chose. Une lampe ou la télé doit être allumée ; n'importe quelle lampe compte. */
  aFait(c: Chose) {
    const e = this.m.enCours
    if (!e?.quete.chose || !(e.quete.chose === 'lampe' ? /^lampe\d/.test(c.id) : c.id === e.quete.chose) || c.allume?.() === false) return
    e.fait++
    this.cherche = 0
    this.dire()
    if (e.fait >= (e.quete.fois ?? 1)) this.reussir()
  }

  private ramasser() {
    const e = this.m.enCours
    if (!e?.objet || e.porte) return
    e.porte = true
    this.cherche = 0
    this.chemin = null
    jouerPop()
    jouerSerie(5)
    for (let i = 0; i < 6; i++) this.famille.signes.lancer('etoile', new Vector3(e.objet.x + (Math.random() - 0.5) * 0.5, 0.5 + Math.random() * 0.5, e.objet.z), 0.3)
    this.dire()
  }

  private ranger(i: number) {
    const e = this.m.enCours
    if (!e?.quete.tas || e.ranges.includes(i)) return
    e.ranges.push(i)
    this.cherche = 0
    const [x, z] = e.quete.tas.places[i]
    const v = e.quete.tas.vers
    this.vols.push({ corps: this.jouets[i], t: 0, de: new Vector3(x, 0.25, z), vers: v ? new Vector3(v.x, v.y, v.z) : new Vector3(x, 3.4, z) })
    jouerSaut()
    this.dire()
  }

  /** Rendre l'objet : il s'arrête, dit merci, et s'en sert. */
  private rendre(h: Habitant) {
    if (h.activite?.dort && h.genre !== 'chat') {
      // On ne réveille personne : l'objet est posé près de lui.
      this.famille.signes.lancer('coeur', new Vector3(h.x, h.y + 0.9, h.z), 0.4)
      this.reussir()
      return
    }
    this.donne = h
    this.famille.aborder(h)
  }

  /** L'enfant touche ailleurs pendant qu'il s'approche : il fait ce qu'il veut, la quête attendra. */
  laisser(): boolean {
    if (!this.donne || this.famille.occupe?.etape !== 'approche') return false
    this.laisse = { h: this.donne, t: 4 }
    this.donne = null
    return true
  }

  /** Appelé quand l'enfant est arrivé devant quelqu'un : le jeu à jouer tout de suite, au lieu des images. */
  private merciDe(h: Habitant): Jeu | null {
    const e = this.m.enCours
    if (!e?.quete.objet || this.personne() !== h || (!e.porte && !e.de)) return null
    this.donne = h
    if (!e.porte) return { id: 'confier', image: 'calin', nom: 'Confier', duree: 1.5, distance: 0.95, eux: 'saluer', enfant: 'saluer', signe: 'etoile', son: 'pop', rythme: 1 }
    const chat = h.genre === 'chat'
    return { id: 'merci', image: 'calin', nom: 'Merci', duree: 3.8, distance: chat ? 0.75 : 0.95, ...e.quete.merci! }
  }

  private jeuFini(h: Habitant, jeu: Jeu) {
    const e = this.m.enCours
    if (jeu.id === 'confier' && e?.de === h.id) {
      e.porte = true
      this.donne = null
      this.cherche = 0
      this.chemin = null
      jouerSerie(5)
      this.dire()
      return
    }
    if (!e || e.qui !== h.id) return
    if (jeu.id === 'merci' || jeu.id === e.quete.jeu) this.reussir()
  }

  private reussir() {
    const e = this.m.enCours!
    this.m.enCours = null
    const cadeau = noter(this.profil, e.quete, !!e.quete.cadeau && !this.chez.a(e.quete.cadeau))
    this.m.repos = reposDe(this.profil)
    this.donne = null
    this.chemin = null
    const { x, z } = this.joueur
    for (let i = 0; i < 9; i++) this.famille.signes.lancer(i % 3 ? 'etoile' : 'coeur', new Vector3(x + (Math.random() - 0.5) * 1.2, 0.9 + Math.random() * 0.9, z), 0.36)
    jouerBravo()
    this.dire()
    this.gagner(e.quete, cadeau)
  }

  /** Ce n'est plus possible (tout le monde dort) : une autre viendra, sans rien dire. */
  private oublier() {
    this.m.enCours = null
    this.m.repos = 3
    this.chemin = null
    this.lacher()
    this.dire()
  }

  // ---------- Montrer le chemin ----------
  /** Là où il faut aller maintenant. */
  get but(): Point | null {
    const e = this.m.enCours
    if (!e) return null
    if (e.objet && !e.porte) return e.objet
    if (e.qui) {
      const h = this.personne()
      return h ? { x: h.x, z: h.z } : null
    }
    if (!e.quete.tas) {
      const c = this.choses[0]
      return c ? (c.devant ?? { x: c.x, z: c.z }) : null
    }
    const { x, z } = this.joueur
    const reste = e.quete.tas.places.filter((_, i) => !e.ranges.includes(i)).map(([a, b]) => ({ x: a, z: b }))
    return reste.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null
  }

  /** Des étoiles partent de l'enfant et vont jusqu'au but. */
  guider(but = this.but) {
    if (!but) return
    const { x, z } = this.joueur
    const etapes = [{ x, z }, ...CHEZ_NOUS.chemin(this.joueur, but), but]
    const points: Vector3[] = []
    for (let i = 1; i < etapes.length; i++) {
      const [a, b] = [etapes[i - 1], etapes[i]]
      const l = Math.hypot(b.x - a.x, b.z - a.z)
      for (let d = points.length ? 0.3 : 0.9; d < l; d += 0.62) points.push(new Vector3(a.x + ((b.x - a.x) * d) / l, 0.35, a.z + ((b.z - a.z) * d) / l))
    }
    this.chemin = { points: points.slice(0, 40), t: 0 }
  }

  image(dt: number, piece: PieceId | null, libre: boolean, mains: boolean, coin: CoinId | null) {
    this.temps += dt
    // Il revient du concert : c'est ce que Papa attendait.
    if (this.aJoue && this.temps > 1) {
      this.aJoue = false
      if (this.enCours?.jeu === 'musique') this.reussir()
    }
    const { signes } = this.famille
    const e = this.m.enCours
    const j = this.joueur
    this.suivreChemin(dt)
    this.voler(dt)

    if (!e) {
      this.bulle.montrer(null)
      this.bulle.animer(dt, this.temps, 0, -50, 0)
      this.objet.visible = this.rond.visible = false
      for (const [i, o] of this.jouets.entries()) {
        this.ronds[i].visible = false
        if (!this.vols.some((v) => v.corps === o)) o.visible = false
      }
      if (libre && mains) this.lacher()
      // Le repos ne compte que si l'enfant est disponible ; un cadeau est peut-être en train de s'ouvrir.
      if (libre && !this.arret && (this.m.repos -= dt) <= 0) this.lancer()
      return
    }

    const h = this.personne()
    // Dans le bon coin : il suffit d'y rester un petit moment.
    if (e.quete.coin && coin === e.quete.coin && (e.fait += dt) > (e.quete.duree ?? DANS_LE_COIN)) return this.reussir()
    if (e.quete.coin && !coin && !this.chez.coin(e.quete.coin)) return this.oublier()
    if (h && h.genre !== 'chat' && !e.porte && !e.objet && h.activite?.dort) return this.oublier()
    if (this.donne && this.famille.occupe?.h !== this.donne) this.donne = null
    // Il fait noir près de la lampe à allumer, même le soir.
    const chose = e.quete.chose ? this.cible(e.quete) : undefined
    if (chose && !e.quete.fois && chose.allume?.()) chose.agir()
    // La bulle de celui qui demande, ou de ce dont il faut se servir.
    const avec = this.famille.occupe?.h === h
    const la = !!chose && libre && pieceEn((chose.devant ?? chose).x, (chose.devant ?? chose).z) === piece
    this.bulle.montrer((((h && !avec) || la) && e.quete.image) || null)
    if (chose) this.bulle.animer(dt, this.temps, chose.x, chose.y + BULLE, chose.z)
    if (h) this.bulle.animer(dt, this.temps, h.x, h.y + (h.genre === 'chat' ? 0.62 : h.dort ? 0.8 : h.corps.hauteur + 0.05), h.z)

    // L'objet : par terre, dans un rond doré, puis dans les mains de l'enfant.
    const parTerre = !!e.objet && !e.porte
    const b = this.but
    // Le rond doré : sous l'objet perdu, ou devant ce dont il faut se servir.
    const ailleurs = (e.quete.chose || e.quete.coin) && !coin && b
    this.rond.visible = parTerre || !!ailleurs
    if (ailleurs) {
      this.animerRond(this.rond, b.x, b.z)
      // Marcher dans le rond doré suffit, comme pour un objet perdu.
      const loin = Math.hypot(b.x - j.x, b.z - j.z)
      if (loin > 0.8) e.hors = true
      else if (e.hors && loin < 0.42 && libre && mains && j.arrive && !e.quete.fois) {
        e.hors = false
        if (this.choses[0]) this.chez.faire(this.choses[0])
      }
    }
    const enMain = e.porte && ((libre && mains) || (!!this.donne && this.famille.occupe?.etape === 'approche'))
    this.objet.visible = parTerre || enMain
    if (parTerre) {
      const { x, z } = e.objet!
      this.objet.position.set(x, 0.36 + Math.sin(this.temps * 2.6) * 0.05, z)
      // Un peu penché vers nous : un objet plat se voit de face.
      this.objet.rotation.set(-0.6, Math.sin(this.temps * 1.4) * 0.5, 0)
      this.objet.scale.setScalar(1.25)
      this.animerRond(this.rond, x, z)
      if (libre && Math.hypot(j.x - x, j.z - z) < RAMASSER) this.ramasser()
    } else if (enMain) {
      this.objet.position.set(j.x + Math.sin(j.angle) * 0.36, 0.56, j.z + Math.cos(j.angle) * 0.36)
      this.objet.rotation.set(-0.35, j.angle, 0, 'YXZ')
      this.objet.scale.setScalar(1)
    }
    if (enMain && libre && mains) {
      this.pantin.faire('tenir')
      this.tenait = true
    } else if (libre && mains) this.lacher()
    else this.tenait = false

    const l = this.laisse
    if (l && ((l.t -= dt) < 0 || Math.hypot(l.h.x - j.x, l.h.z - j.z) > DONNER + 0.5)) this.laisse = null
    // Il s'approche de la bonne personne : il lui donne.
    if (h !== this.laisse?.h && (e.porte || e.de) && libre && h && !this.donne && pieceEn(h.x, h.z) === piece && Math.hypot(h.x - j.x, h.z - j.z) < DONNER && (h.lieu || toutDroit(j, h))) this.rendre(h)

    // Les jouets à ranger.
    for (const [i, o] of this.jouets.entries()) {
      const place = e.quete.tas?.places[i]
      const la = !!place && !e.ranges.includes(i)
      this.ronds[i].visible = la
      if (!la) {
        if (!this.vols.some((v) => v.corps === o)) o.visible = false
        continue
      }
      const [x, z] = place
      o.visible = true
      o.position.set(x, 0.24 + Math.abs(Math.sin(this.temps * 2.2 + i)) * 0.05, z)
      o.rotation.y = i * 1.3 + Math.sin(this.temps + i) * 0.3
      o.scale.setScalar(1.05)
      this.animerRond(this.ronds[i], x, z)
      if (libre && Math.hypot(j.x - x, j.z - z) < RAMASSER) this.ranger(i)
    }

    // De petites étoiles sur ce qu'on cherche, et le chemin si l'on ne trouve pas.
    if ((this.etincelle -= dt) < 0) {
      this.etincelle = 1.1
      if (b && !coin && !(e.qui && !parTerre)) signes.lancer('etoile', new Vector3(b.x, 0.55, b.z), 0.2)
    }
    if (libre) this.cherche += dt
    if (this.cherche > AIDE) {
      this.cherche = AIDE - ENCORE
      this.guider()
    }
  }

  private lacher() {
    if (!this.tenait) return
    this.tenait = false
    this.pantin.faire()
  }

  private animerRond(o: Mesh<RingGeometry, MeshBasicMaterial>, x: number, z: number) {
    const onde = 0.5 + 0.5 * Math.sin(this.temps * 3 + x)
    o.position.set(x, 0.045, z)
    o.scale.setScalar(1 + onde * 0.18)
    o.material.opacity = 0.55 + onde * 0.4
  }

  private suivreChemin(dt: number) {
    const c = this.chemin
    if (!c) return
    c.t -= dt
    while (c.t < 0 && c.points.length) {
      c.t += 0.07
      this.famille.signes.lancer('etoile', c.points.shift()!, 0.26, true)
      if (c.points.length % 4 === 0) jouerTic()
    }
    if (!c.points.length) this.chemin = null
  }

  /** Ce qu'on ramasse saute à sa place ; au dernier, c'est gagné. */
  private voler(dt: number) {
    this.vols = this.vols.filter((v) => {
      v.t += dt / 0.75
      const k = Math.min(1, v.t)
      v.corps.visible = true
      v.corps.position.set(v.de.x + (v.vers.x - v.de.x) * k, v.de.y + (v.vers.y - v.de.y) * k + Math.sin(k * Math.PI) * 1.2, v.de.z + (v.vers.z - v.de.z) * k)
      v.corps.rotation.set(k * 6, k * 3, 0)
      v.corps.scale.setScalar(1.05 - k * 0.35)
      if (k < 1) return true
      v.corps.visible = false
      v.corps.rotation.set(0, 0, 0)
      const e = this.m.enCours
      jouerSerie((e?.ranges.length ?? 5) + 1)
      this.famille.signes.lancer('etoile', v.vers, 0.34)
      if (e?.quete.tas && e.ranges.length === e.quete.tas.places.length && this.vols.every((q) => q.t >= 1)) this.reussir()
      return false
    })
  }

  /** Pendant qu'un cadeau s'ouvre, pas de nouvelle quête. */
  attendre(oui: boolean) {
    this.arret = oui
  }

  liberer() {
    // Un jouet en vol au moment de partir : il est rangé, la quête se finit au retour.
    const e = this.m.enCours
    if (e?.quete.tas && e.ranges.length === e.quete.tas.places.length) e.ranges.pop()
    this.famille.surArrivee = () => null
    this.famille.surFini = () => {}
  }
}
