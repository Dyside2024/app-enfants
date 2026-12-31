import { Vector3, type Mesh } from 'three'
import { noter } from '../../appartement/quetes/carnet'
import type { Quete as QueteMaison } from '../../appartement/quetes/catalogue'
import { effortFini } from '../../personnage/souhait'
import { jouerBravo, jouerJuste, jouerSerie } from '../../ui/bruitages'
import type { ImageId } from '../images'
import { formePortee } from '../rue/objets'
import { Souhait } from '../rue/vignettes'
import type { Passant } from './gens'
import type { MondeLibre } from './monde'
import type { ExerciceDeQuete } from '../../modules/devoirs/epreuves'
import type { Coin, VueQuete } from './types'

/*
 * Les quêtes d'un monde, une à la fois, montrées seulement par des images : apporter un objet à quelqu'un, ou faire une
 * activité pour quelqu'un, ou réussir un exercice que quelqu'un propose (plus difficile : donne toujours un cadeau). Rien ne presse et rien ne se perd. Mêmes règles et même rythme de cadeaux que dans
 * l'appartement (appartement/quetes/carnet.ts) et la rue (rue/quetes.ts, plus ancienne, avec ses lieux qui s'ouvrent).
 */

export type Quete = { id: string; pour: string } & ({ lieu: ImageId; objet: ImageId; prise: [x: number, y: number, z: number] } | { jeu: string } | { exercice: ExerciceDeQuete })

export interface Reglage {
  quetes: Quete[]
  /** Ceux qui demandent quelque chose, et leur image sur la carte. */
  gens: Map<string, { p: Passant; image: ImageId }>
  /** L'image de l'endroit où se fait chaque activité. */
  lieux: Record<string, ImageId>
  /** Le but est caché (dans une maison fermée) : où montrer sa bulle à la place. */
  relais?: (x: number, z: number) => [x: number, y: number, z: number] | null
}

const IMAGE_EXERCICE: Record<ExerciceDeQuete, ImageId> = {
  'cp-additions': 'exoCalcul', 'lis-touche': 'exoMot', phrase: 'exoPhrase', 'gs-syllabes': 'exoTambour', 'gs-rimes': 'exoRimes', 'gs-premier-son': 'exoDebut',
  'gs-lettres': 'exoLettres', 'gs-compter': 'exoCompter', 'gs-ajouter': 'exoAjouter', 'gs-suites': 'exoSuite',
}

const REPOS = 7
const PRENDRE = 1.55
const DONNER = 2.3
interface Memoire {
  id: string | null
  porte: boolean
  rang: number
  repos: number
}
/** Gardée d'une visite à l'autre, jusqu'à la fermeture de l'app. Une par monde et par enfant. */
const memoires = new Map<string, Memoire>()

export class Quetes {
  private m: MondeLibre
  private r: Reglage
  private e: Memoire
  private objet: Mesh | null = null
  private vole: { o: Mesh; de: Vector3; a: Vector3; t: number; p: Passant } | null = null
  private bulle: Souhait
  private cle = ''
  private chemin: { points: Vector3[]; t: number } | null = null
  private libre = true
  private merci = 0
  /** L'enfant a le temps de voir ce qu'il porte, même si celui qui l'attend est juste à côté. */
  private tenu = 0

  /** À créer quand les gens et les coins (`m.coins`) sont là ; `monde` : le nom du monde. */
  constructor(m: MondeLibre, monde: string, r: Reglage) {
    this.m = m
    this.r = r
    const cle = `${monde} ${m.profil.id}`
    // Chaque enfant ne commence pas par la même.
    if (!memoires.has(cle)) memoires.set(cle, { id: null, porte: false, rang: Math.floor(Math.random() * r.quetes.length), repos: 5 })
    this.e = memoires.get(cle)!
    this.bulle = new Souhait(m.scene, 0.95)
    // Celui qui l'attendait n'est pas venu cette fois : on passera à une autre.
    if (this.q && !this.possible(this.q)) this.e.id = null
    this.installer()
  }
  /** Les gens invités au hasard ne sont pas toujours là. */
  private possible = (q: Quete) => this.r.gens.has(q.pour) && (!('jeu' in q) || this.m.coins.some((c) => c.id === q.jeu))
  /** La suivante dans la liste, parmi celles que l'on peut faire aujourd'hui. */
  private suivante(): Quete | undefined {
    const { quetes } = this.r
    for (let i = 0; i < quetes.length; i++) {
      const q = quetes[this.e.rang++ % quetes.length]
      if (this.possible(q)) return q
    }
  }

  private get q(): Quete | undefined {
    return this.r.quetes.find((q) => q.id === this.e.id)
  }
  /** Commence une quête (aussi pour les essais). */
  commencer(id: string) {
    this.e.id = id
    this.e.porte = false
    this.installer()
    jouerSerie(3)
  }
  private oter(o: Mesh | null) {
    o?.removeFromParent()
    o?.geometry.dispose()
  }
  private installer() {
    const { q } = this
    this.oter(this.objet)
    this.objet = null
    this.cle = ''
    if (q && 'objet' in q && !this.e.porte) {
      this.objet = this.m.objet(formePortee(q.objet)(), ...q.prise, true)
      this.objet.visible = this.libre
    }
    this.m.quete = q ? this.vue(q) : null
  }
  private vue(q: Quete): VueQuete {
    const pour = this.r.gens.get(q.pour)!.image
    if ('objet' in q) return { id: q.id, lieu: q.lieu, objet: q.objet, pour, porte: this.e.porte }
    if ('exercice' in q) return { id: q.id, lieu: null, objet: IMAGE_EXERCICE[q.exercice], pour, porte: false, exercice: q.exercice, qui: q.pour }
    return { id: q.id, lieu: this.r.lieux[q.jeu], objet: this.coin(q.jeu).image, pour, porte: false }
  }
  private coin(jeu: string): Coin {
    return this.m.coins.find((c) => c.id === jeu)!
  }

  /** Une activité commence : l'enfant pose ce qu'il porte. */
  poser() {
    this.libre = false
    this.bulle.cacher()
    this.cle = ''
    if (this.objet) this.objet.visible = false
  }
  reprendre() {
    this.libre = true
    if (this.objet) this.objet.visible = true
  }
  /** Une activité est réussie. */
  reussi(jeu: string) {
    const { q } = this
    if (q && 'jeu' in q && q.jeu === jeu) this.gagner(q)
  }
  /** L'exercice demandé est réussi. */
  exerciceReussi() {
    const { q, m } = this
    if (!q || !('exercice' in q)) return
    const { p } = this.r.gens.get(q.pour)!
    this.gagner(q)
    jouerBravo()
    p.corps.faire('rire')
    m.joueur.faire('danser')
    this.merci = 2.6
    for (let i = 0; i < 6; i++) m.signes.lancer('coeur', new Vector3(p.x + (Math.random() - 0.5) * 0.5, p.y + p.corps.hauteur + 0.1 + Math.random() * 0.4, p.z + 0.2), 0.34)
  }
  /** L'objet vole jusque dans les bras de celui qui l'attend. */
  private donner(q: Quete & { objet: ImageId }) {
    const { m } = this
    const { p } = this.r.gens.get(q.pour)!
    const j = m.joueur.groupe
    m.quitterRencontre()
    m.joueur.faire('donner')
    jouerBravo()
    const de = new Vector3(j.position.x + Math.sin(j.rotation.y) * 0.45, j.position.y + 0.5, j.position.z + Math.cos(j.rotation.y) * 0.45)
    const a = new Vector3(p.x, p.y + p.corps.hauteur * 0.45, p.z)
    a.add(new Vector3(j.position.x - p.x, 0, j.position.z - p.z).setLength(0.4))
    this.oter(this.vole?.o ?? null)
    this.vole = { o: m.objet(formePortee(q.objet)(), de.x, de.y, de.z, true), de, a, t: 0, p }
    this.gagner(q)
    this.merci = 2.6
  }
  private gagner(q: Quete) {
    this.e.id = null
    this.e.porte = false
    this.e.repos = REPOS
    this.installer()
    const { m } = this
    const { x, y, z } = m.joueur.groupe.position
    m.feter({ x, z }, 8, y + 1.5)
    if (noter(m.profil.id, { id: q.id } as QueteMaison, 'exercice' in q)) effortFini({ profilId: m.profil.id, moyen: 'quete' })
  }

  /** Le prochain endroit où aller. */
  private but(q: Quete): { x: number; y: number; z: number; image: ImageId } {
    if ('objet' in q && !this.e.porte) return { x: q.prise[0], y: q.prise[1] + 0.95, z: q.prise[2], image: q.objet }
    if (!('jeu' in q)) {
      const { p } = this.r.gens.get(q.pour)!
      return { x: p.x, y: p.y + p.corps.hauteur + 0.6, z: p.z, image: 'objet' in q ? q.objet : IMAGE_EXERCICE[q.exercice] }
    }
    const c = this.coin(q.jeu)
    return { x: c.devant[0], y: c.objet[1] + 1.1, z: c.devant[1], image: c.image }
  }
  /** De petites étoiles montrent le chemin. */
  guider() {
    const { q, m } = this
    if (!q) return
    const de = { x: m.marcheur.x, z: m.marcheur.z }
    const etapes = [de, ...m.terrain.chemin(de, this.but(q))]
    const points: Vector3[] = []
    for (let i = 1; i < etapes.length; i++) {
      const [a, b] = [etapes[i - 1], etapes[i]]
      const l = Math.hypot(b.x - a.x, b.z - a.z)
      for (let d = points.length ? 0.35 : 0.9; d < l; d += 0.75) points.push(new Vector3(a.x + ((b.x - a.x) * d) / l, 0.35, a.z + ((b.z - a.z) * d) / l))
    }
    this.chemin = { points: points.slice(0, 40), t: 0 }
    jouerSerie(1)
  }

  /** À chaque image, à la fin de `vivre()`. */
  image(dt: number) {
    const { m, e } = this
    if (this.chemin) {
      const avant = Math.floor(this.chemin.t / 0.07)
      this.chemin.t += dt
      const la = Math.floor(this.chemin.t / 0.07)
      for (let i = avant; i < la; i++) if (this.chemin.points[i]) m.signes.lancer('etoile', this.chemin.points[i], 0.32)
      if (la > this.chemin.points.length) this.chemin = null
    }
    if (this.vole) {
      const v = this.vole
      v.t += dt
      const k = Math.min(1, v.t / 0.7)
      v.o.position.lerpVectors(v.de, v.a, k * k * (3 - 2 * k))
      v.o.position.y += Math.sin(k * Math.PI) * 0.7
      if (k === 1) {
        this.oter(v.o)
        this.vole = null
        for (let i = 0; i < 5; i++) m.signes.lancer('coeur', new Vector3(v.p.x + (Math.random() - 0.5) * 0.4, v.p.y + v.p.corps.hauteur + 0.1 + Math.random() * 0.3, v.p.z + 0.2), 0.34)
      }
    }
    // Après le merci, l'enfant reprend ce qu'il faisait.
    if (this.merci > 0 && (this.merci -= dt) <= 0 && !m.partie && !e.porte && !m.rencontre) m.joueur.faire()
    this.bulle.image(dt)
    if (!this.libre) return
    const { q } = this
    if (!q) {
      this.bulle.cacher()
      this.cle = ''
      if ((e.repos -= dt) > 0) return
      e.repos = REPOS
      const suivante = this.suivante()
      if (suivante) this.commencer(suivante.id)
      return
    }
    const but = this.but(q)
    const relais = this.r.relais?.(but.x, but.z) ?? null
    // Près d'une activité, sa propre bulle suffit.
    // Tout près de la porte, la bulle de la porte suffit aussi.
    const montre = !m.rencontre && !(relais && Math.hypot(m.marcheur.x - relais[0], m.marcheur.z - relais[2]) < 2.6) && !(!('objet' in q) && !relais && Math.hypot(m.marcheur.x - but.x, m.marcheur.z - but.z) < ('jeu' in q ? 5 : 1.8))
    const cle = montre ? `${q.id} ${e.porte} ${!!relais}` : ''
    if (cle !== this.cle) {
      this.cle = cle
      if (cle) this.bulle.montrer([but.image], 0, 0, 0)
      else this.bulle.cacher()
    }
    if (montre) this.bulle.o.position.set(...(relais ?? [but.x, but.y, but.z]))
    if (!('objet' in q)) return
    if (this.objet) this.objet.position.y = q.prise[1] + Math.abs(Math.sin(m.temps * 2.6)) * 0.12
    const d = Math.hypot(m.marcheur.x - but.x, m.marcheur.z - but.z)
    if (!relais && !e.porte && d < PRENDRE) {
      e.porte = true
      this.tenu = 1.2
      this.installer()
      jouerJuste()
      m.feter({ x: but.x, z: but.z }, 4, but.y - 0.8)
    } else if (!relais && e.porte && (this.tenu -= dt) <= 0 && d < DONNER) return this.donner(q)
    if (!m.rencontre && e.porte) m.joueur.faire('porterObjet', ['porte-' + q.objet])
  }

  liberer() {
    this.bulle.liberer()
  }
}
