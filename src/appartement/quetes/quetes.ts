import { Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3, type Scene } from 'three'
import { jouerBravo, jouerPop, jouerSaut, jouerSerie, jouerTic } from '../../ui/bruitages'
import { CHEZ_NOUS, longueur, toutDroit, type Marcheur, type Point } from '../deplacement'
import type { Famille } from '../famille/famille'
import type { Habitant } from '../famille/habitant'
import type { ImageId } from '../famille/images'
import type { Jeu } from '../famille/jeux'
import type { Pantin } from '../famille/pantin'
import type { Bulle } from '../famille/signes'
import type { Chose } from '../jouets/jouets'
import { pieceEn, type PieceId } from '../plan'
import { A_RANGER, formeQuete } from './formes'

/*
 * Les quêtes : une petite mission à la fois, en une ou deux actions, montrée par des images (l'objet, puis pour qui).
 * Les mêmes pour tous les enfants. Impossible de rater : l'objet se ramasse en marchant dessus, il se donne en
 * s'approchant, on ne le perd jamais, et des étoiles montrent le chemin. Chaque quête réussie donne un cadeau
 * (personnage/verrous.ts).
 *
 * Pour en ajouter une : une ligne dans QUETES, la forme de l'objet dans formes.ts et ses images dans famille/images.ts.
 */

type Qui = 'papa' | 'maman' | 'alma' | 'enfant'
export interface Quete {
  id: string
  image: ImageId
  /** Pour qui ; sans personne, on range dans le coffre. */
  qui?: Qui
  /** L'objet à retrouver et à rapporter. Sans objet, il suffit de faire ce jeu avec la personne. */
  objet?: string
  jeu?: string
  /** Ce que la personne fait avec, quand on le lui rend. */
  merci?: Pick<Jeu, 'eux' | 'objetsEux' | 'enfant' | 'signe' | 'son' | 'rythme'>
  /** Le cadeau qui lui ressemble (verrous.ts) ; ensuite, elle donne comme les autres. */
  cadeau?: string
}

export const QUETES: Quete[] = [
  { id: 'mediator', image: 'mediator', qui: 'papa', objet: 'mediator', cadeau: 'geste:musique', merci: { eux: 'guitareDebout', objetsEux: ['guitare'], enfant: 'danser', signe: 'note', son: 'guitare', rythme: 0.8 } },
  { id: 'nourrir', image: 'gamelle', qui: 'alma', jeu: 'nourrir' },
  { id: 'pelote', image: 'pelote', qui: 'alma', objet: 'pelote', cadeau: 'geste:lumiere', merci: { eux: 'jouer', enfant: 'rire', signe: 'coeur', son: 'ronron', rythme: 1.6 } },
  { id: 'ranger', image: 'canard' },
  { id: 'gourde', image: 'gourde', qui: 'maman', objet: 'gourde', cadeau: 'geste:sport', merci: { eux: 'gym', enfant: 'danser', signe: 'etoile', son: 'pop', rythme: 1 } },
  { id: 'nounours', image: 'nounours', qui: 'enfant', objet: 'nounours', merci: { eux: 'calin', enfant: 'rire', signe: 'coeur', son: 'rire', rythme: 1.6 } },
  { id: 'tasse', image: 'tasse', qui: 'papa', objet: 'tasse', merci: { eux: 'boire', objetsEux: ['tasse'], enfant: 'rire', signe: 'coeur', son: 'pop', rythme: 1.4 } },
  { id: 'telephone', image: 'telephone', qui: 'maman', objet: 'telephone', merci: { eux: 'telephoner', objetsEux: ['telephone'], enfant: 'ecouter', signe: 'coeur', son: 'pop', rythme: 1.4 } },
]

/** Où les objets perdus se trouvent : par terre, au milieu du passage, jamais derrière un meuble. */
export const CACHETTES: [x: number, z: number][] = [
  [3.3, 2.1], [1.4, 5.9], [3.3, 4.4], [7.7, 1.4], [7.7, 4.6], [4.7, 10.2], [6.9, 9.9], [8.4, 8.6], [10.4, 13.9], [12.4, 8.6], [12.2, 10.2], [12.3, 12.9], [12.9, 17], [12.9, 20.2], [11.2, 5.9], [11.7, 0.6],
]
/** Les cinq jouets à ranger, dans la chambre des enfants, et le coffre. */
export const JOUETS_PAR_TERRE: [x: number, z: number][] = [[11.5, 1.7], [11.2, 3.6], [12.3, 5.7], [10.5, 5.9], [11.6, 6.2]]
export const COFFRE = { x: 9.85, y: 0.55, z: 2.9, devant: { x: 10.7, z: 2.9 } }

/** On ramasse en passant à cette distance, et on donne à celle-ci. */
const [RAMASSER, DONNER] = [0.55, 1.7]
/** Le repos entre deux quêtes, en secondes : court au début, puis de plus en plus long, pour ne pas tout gagner le même jour. */
const REPOS = [12, 40, 40, 90, 90, 150, 150, 240, 240, 360]
/** Sans rien trouver au bout de tant de secondes, les étoiles montrent le chemin toutes seules, puis encore de temps en temps. */
const [AIDE, ENCORE] = [14, 22]

/** Ce que l'écran montre : la carte de la quête. */
export interface VueQuete {
  id: string
  image: ImageId
  /** Pour qui (l'identifiant de la personne), ou le coffre. */
  vers: string
  /** Le jeu à choisir avec elle : son image s'agite dans les choix. */
  jeu?: string
  /** L'enfant a l'objet : la deuxième image s'allume. */
  porte: boolean
  /** Les jouets rangés, sur le total. */
  fait: number
  total: number
}

interface EnCours {
  quete: Quete
  qui: string | null
  objet: Point | null
  porte: boolean
  ranges: number[]
}
/** Par enfant, tant que l'app reste ouverte : la quête en cours continue en revenant dans l'appartement. */
const memoire = new Map<string, { enCours: EnCours | null; faites: string[]; repos: number }>()

interface Vol {
  corps: Mesh
  t: number
  de: Vector3
}

export class Quetes {
  /** On est en train de rendre l'objet : l'écran n'interrompt pas ce moment. */
  donne: Habitant | null = null
  private m: { enCours: EnCours | null; faites: string[]; repos: number }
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
  private gagner: (q: Quete) => void

  constructor(scene: Scene, profilId: string, joueur: Marcheur, pantin: Pantin, famille: Famille, montrer: (v: VueQuete | null) => void, gagner: (q: Quete) => void) {
    this.joueur = joueur
    this.pantin = pantin
    this.famille = famille
    this.montrer = montrer
    this.gagner = gagner
    let m = memoire.get(profilId)
    if (!m) memoire.set(profilId, (m = { enCours: null, faites: [], repos: REPOS[0] }))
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
    this.jouets = A_RANGER.map(jouet)
    this.ronds = A_RANGER.map(rond)
    famille.surArrivee = (h) => this.merciDe(h)
    famille.surFini = (h, jeu) => this.jeuFini(h, jeu)
    // La personne de la quête n'est plus là (un profil retiré) : on oublie.
    const e = m.enCours
    if (e?.qui && !famille.habitants.some((h) => h.id === e.qui)) m.enCours = null
    this.installer()
  }

  get enCours() {
    return this.m.enCours?.quete ?? null
  }

  /** Sa bulle de quête flotte au-dessus de sa tête. */
  demandeur(h: Habitant) {
    return this.m.enCours?.qui === h.id
  }

  private personne() {
    const id = this.m.enCours?.qui
    return id ? this.famille.habitants.find((h) => h.id === id) : undefined
  }

  // ---------- Choisir une quête ----------
  private trouver(qui: Qui) {
    return this.famille.habitants.find((h) => (qui === 'enfant' ? h.genre === 'enfant' : h.id === qui) && !h.jeux && (qui === 'alma' || !h.activite?.dort))
  }

  private lancer() {
    const { faites } = this.m
    const possibles = QUETES.filter((q) => !q.qui || this.trouver(q.qui))
    // D'abord celles qu'on n'a jamais faites, dans l'ordre ; ensuite au hasard, sans reprendre les trois dernières.
    const neuves = possibles.filter((q) => !faites.includes(q.id))
    const autres = possibles.filter((q) => !faites.slice(-3).includes(q.id))
    const liste = autres.length ? autres : possibles
    this.commencer(neuves[0] ?? liste[Math.floor(Math.random() * liste.length)])
  }

  /** Commence cette quête (aussi pour les essais). */
  commencer(quete: Quete) {
    const qui = quete.qui ? this.trouver(quete.qui) : null
    if (quete.qui && !qui) return
    this.m.enCours = { quete, qui: qui?.id ?? null, objet: quete.objet ? this.cachette(qui!) : null, porte: false, ranges: [] }
    this.cherche = 0
    jouerSerie(3)
    this.installer()
  }

  /** Une cachette dans une autre pièce que l'enfant, ni trop près, ni au bout de l'appartement. */
  private cachette(h: Habitant): Point {
    const j = this.joueur
    const notes = CACHETTES.map(([x, z]) => {
      const loin = longueur(j, CHEZ_NOUS.chemin(j, { x, z }))
      const ici = pieceEn(x, z) === pieceEn(j.x, j.z) || Math.hypot(x - h.x, z - h.z) < 2.5
      return { x, z, note: (ici ? 100 : 0) + Math.abs(loin - 8) + Math.random() * 7 }
    }).sort((a, b) => a.note - b.note)
    return { x: notes[0].x, z: notes[0].z }
  }

  private installer() {
    const e = this.m.enCours
    if (e?.quete.objet) this.objet.geometry = formeQuete(e.quete.objet)
    this.dire()
  }

  private dire() {
    const e = this.m.enCours
    this.montrer(e && { id: e.quete.id, image: e.quete.image, vers: e.qui ?? 'coffre', jeu: e.quete.jeu, porte: e.porte, fait: e.ranges.length, total: e.quete.qui ? 0 : A_RANGER.length })
  }

  // ---------- Avancer ----------
  /** Cette chose fait partie de la quête : elle passe avant ce qui l'entoure. */
  estCherchee = (c: Chose) => c.id === 'quete' || c.id.startsWith('ranger')

  /** Ce qu'on peut toucher : l'objet perdu, ou les jouets à ranger. */
  get choses(): Chose[] {
    const e = this.m.enCours
    if (!e) return []
    if (e.objet && !e.porte) return [{ id: 'quete', x: e.objet.x, y: 0.35, z: e.objet.z, agir: () => this.ramasser() }]
    if (e.quete.qui) return []
    return JOUETS_PAR_TERRE.map(([x, z], i) => ({ id: 'ranger' + i, x, y: 0.25, z, agir: () => this.ranger(i) })).filter((_, i) => !e.ranges.includes(i))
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
    if (!e || e.quete.qui || e.ranges.includes(i)) return
    e.ranges.push(i)
    this.cherche = 0
    const [x, z] = JOUETS_PAR_TERRE[i]
    this.vols.push({ corps: this.jouets[i], t: 0, de: new Vector3(x, 0.25, z) })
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

  /** Appelé quand l'enfant est arrivé devant quelqu'un : le jeu à jouer tout de suite, au lieu des images. */
  private merciDe(h: Habitant): Jeu | null {
    const e = this.m.enCours
    if (!e?.porte || e.qui !== h.id) return null
    this.donne = h
    const chat = h.genre === 'chat'
    return { id: 'merci', image: 'calin', nom: 'Merci', duree: 3.8, distance: chat ? 0.75 : 0.95, ...e.quete.merci! }
  }

  private jeuFini(h: Habitant, jeu: Jeu) {
    const e = this.m.enCours
    if (!e || e.qui !== h.id) return
    if (jeu.id === 'merci' || jeu.id === e.quete.jeu) this.reussir()
  }

  private reussir() {
    const e = this.m.enCours!
    this.m.enCours = null
    this.m.faites.push(e.quete.id)
    this.m.repos = REPOS[Math.min(REPOS.length - 1, this.m.faites.length)]
    this.donne = null
    this.chemin = null
    const { x, z } = this.joueur
    for (let i = 0; i < 9; i++) this.famille.signes.lancer(i % 3 ? 'etoile' : 'coeur', new Vector3(x + (Math.random() - 0.5) * 1.2, 0.9 + Math.random() * 0.9, z), 0.36)
    jouerBravo()
    this.dire()
    this.gagner(e.quete)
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
    const { x, z } = this.joueur
    const reste = JOUETS_PAR_TERRE.filter((_, i) => !e.ranges.includes(i)).map(([a, b]) => ({ x: a, z: b }))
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

  image(dt: number, piece: PieceId | null, libre: boolean, mains: boolean) {
    this.temps += dt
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
    if (this.donne && this.famille.occupe?.h !== this.donne) this.donne = null
    // La bulle de celui qui demande.
    const avec = this.famille.occupe?.h === h
    this.bulle.montrer(h && !avec ? e.quete.image : null)
    if (h) this.bulle.animer(dt, this.temps, h.x, h.y + (h.genre === 'chat' ? 0.62 : h.dort ? 0.8 : h.corps.hauteur + 0.05), h.z)

    // L'objet : par terre, dans un rond doré, puis dans les mains de l'enfant.
    const parTerre = !!e.objet && !e.porte
    this.rond.visible = parTerre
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

    // Il s'approche de la bonne personne : il lui donne.
    if (e.porte && libre && h && !this.donne && pieceEn(h.x, h.z) === piece && Math.hypot(h.x - j.x, h.z - j.z) < DONNER && (h.lieu || toutDroit(j, h))) this.rendre(h)

    // Les jouets à ranger.
    for (const [i, o] of this.jouets.entries()) {
      const la = !e.quete.qui && !e.ranges.includes(i)
      this.ronds[i].visible = la
      if (!la) {
        if (!this.vols.some((v) => v.corps === o)) o.visible = false
        continue
      }
      const [x, z] = JOUETS_PAR_TERRE[i]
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
      const b = this.but
      if (b && !(e.qui && !parTerre)) signes.lancer('etoile', new Vector3(b.x, 0.55, b.z), 0.2)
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

  /** Les jouets sautent dans le coffre ; au dernier, c'est gagné. */
  private voler(dt: number) {
    this.vols = this.vols.filter((v) => {
      v.t += dt / 0.75
      const k = Math.min(1, v.t)
      v.corps.visible = true
      v.corps.position.set(v.de.x + (COFFRE.x - v.de.x) * k, v.de.y + (COFFRE.y - v.de.y) * k + Math.sin(k * Math.PI) * 1.2, v.de.z + (COFFRE.z - v.de.z) * k)
      v.corps.rotation.set(k * 6, k * 3, 0)
      v.corps.scale.setScalar(1.05 - k * 0.35)
      if (k < 1) return true
      v.corps.visible = false
      v.corps.rotation.set(0, 0, 0)
      const e = this.m.enCours
      jouerSerie((e?.ranges.length ?? 5) + 1)
      this.famille.signes.lancer('etoile', new Vector3(COFFRE.x, 0.9, COFFRE.z), 0.34)
      if (e && !e.quete.qui && e.ranges.length === A_RANGER.length && this.vols.length === 1) this.reussir()
      return false
    })
  }

  /** Pendant qu'un cadeau s'ouvre, pas de nouvelle quête. */
  attendre(oui: boolean) {
    this.arret = oui
  }

  liberer() {
    // Un jouet en vol au moment de partir : il est rangé, la quête se finit au retour.
    if (this.m.enCours && !this.m.enCours.quete.qui && this.m.enCours.ranges.length === A_RANGER.length) this.m.enCours.ranges.pop()
    this.famille.surArrivee = () => null
    this.famille.surFini = () => {}
  }
}
