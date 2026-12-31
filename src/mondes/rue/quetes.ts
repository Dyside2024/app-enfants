import { Vector3, type Mesh } from 'three'
import { noter } from '../../appartement/quetes/carnet'
import type { Quete as QueteMaison } from '../../appartement/quetes/catalogue'
import { effortFini } from '../../personnage/souhait'
import { jouerBravo, jouerJuste, jouerSerie } from '../../ui/bruitages'
import type { Echange } from '../base/gens'
import type { VueQuete } from '../base/types'
import type { ImageId } from '../images'
import { echangesAvec } from '../personnages/echanges'
import { ACTIVITES, type ActiviteId } from './activites'
import { FICHES_GENS, type GensId } from './gens'
import { formePortee } from './objets'
import { lieuDe, milieu, MUR, type LieuId } from './plan'
import { enMains } from './porte'
import type { Rue } from './rue'
import { Souhait } from './vignettes'

/*
 * Les quêtes de la rue, une à la fois, montrées seulement par des images : prendre un objet dans un lieu et l'apporter
 * à quelqu'un, ou faire une activité pour quelqu'un. Rien ne presse et rien ne se perd. Le rythme des cadeaux est
 * celui de l'appartement (appartement/quetes/carnet.ts).
 */

type Quete = { id: string; pour: GensId } & ({ lieu: LieuId; objet: ImageId } | { jeu: ActiviteId })
const porter = (lieu: LieuId, objet: ImageId, pour: GensId): Quete => ({ id: `rue-${objet}-${pour}`, lieu, objet, pour })
const faire = (jeu: ActiviteId, pour: GensId): Quete => ({ id: `rue-${jeu}`, jeu, pour })
export const QUETES_RUE: Quete[] = [
  porter('boulangerie', 'croissant', 'pompier'), faire('courses', 'papa'), porter('bricolage', 'marteau', 'boulangere'), faire('nounours', 'pharmacienne'), porter('immeuble', 'colis', 'pharmacienne'), faire('incendie', 'pompier'),
  porter('courses', 'courses', 'papa'), faire('pain', 'boulangere'), porter('pharmacie', 'pansement', 'quincaillier'), faire('courrier', 'gardienne'), porter('boulangerie', 'baguette', 'gardienne'), faire('nichoir', 'quincaillier'),
  porter('immeuble', 'lettre', 'papa'), faire('camion', 'pompier'), porter('courses', 'bouquet', 'boulangere'), faire('ranger', 'pharmacienne'), porter('bricolage', 'ampoule', 'gardienne'), faire('caisse', 'epiciere'),
  porter('boulangerie', 'tarte', 'pharmacienne'), faire('arroser', 'papa'), porter('immeuble', 'cles', 'quincaillier'), faire('gateau', 'boulangere'), porter('bricolage', 'potPeinture', 'epiciere'), faire('servir', 'boulangere'),
  porter('maison', 'nounours', 'pharmacienne'), faire('peinture', 'quincaillier'), porter('boulangerie', 'gateau', 'papa'), faire('ascenseur', 'gardienne'),
  porter('courses', 'lait', 'papa'), porter('maison', 'livre', 'gardienne'), porter('bricolage', 'marteau', 'pompier'), porter('courses', 'oeufs', 'boulangere'), porter('pharmacie', 'pansement', 'pompier'),
  porter('courses', 'pomme', 'pharmacienne'), porter('boulangerie', 'croissant', 'quincaillier'), porter('immeuble', 'colis', 'epiciere'), porter('courses', 'bouquet', 'gardienne'), porter('boulangerie', 'tarte', 'epiciere'),
]
/** Où l'objet attend, dans chaque lieu : depuis son milieu, et sa hauteur. */
const PRISES: Record<LieuId, [x: number, y: number, z: number]> = {
  maison: [-1.5, 0.52, 0.52], courses: [2.6, 0.82, 3.9], boulangerie: [-0.02, 0.9, 2.95], immeuble: [2.72, 0.9, 4.25], bricolage: [-1.6, 0.9, 2.75], pharmacie: [-0.75, 0.9, 2.75], caserne: [3.9, 0.46, 0.5], animalerie: [2.4, 0.9, 4.5],
}
const fiche = (id: GensId) => FICHES_GENS.find((f) => f.id === id)!
const REPOS = 7
/** Il donne dès qu'il est dans la même pièce, à cette distance : même en allant droit à l'ascenseur. */
const DONNER = 3.4

interface Memoire {
  enCours: Quete | null
  porte: boolean
  rang: number
  repos: number
}
/** Gardée d'une visite à l'autre, jusqu'à la fermeture de l'app. */
const memoires = new Map<string, Memoire>()

export class Quetes {
  private m: Rue
  private e: Memoire
  private objet: Mesh | null = null
  private bulle: Souhait
  private cle = ''
  private chemin: { points: Vector3[]; t: number } | null = null
  private libre = true
  constructor(m: Rue) {
    this.m = m
    const { id } = m.profil
    // Chaque enfant ne commence pas par la même.
    if (!memoires.has(id)) memoires.set(id, { enCours: null, porte: false, rang: Math.floor(Math.random() * QUETES_RUE.length), repos: 5 })
    this.e = memoires.get(id)!
    this.bulle = new Souhait(m.scene, 0.95)
    this.installer()
  }

  /** Commence une quête (aussi pour les essais). */
  commencer(q: Quete) {
    this.e.enCours = q
    this.e.porte = false
    this.installer()
    jouerSerie(3)
  }
  private installer() {
    const q = this.e.enCours
    if (q && 'objet' in q && this.e.porte) enMains.set(this.m.profil.id, q.objet)
    else enMains.delete(this.m.profil.id)
    if (this.objet) this.m.oter(this.objet)
    this.objet = null
    this.cle = ''
    if (q && 'objet' in q && !this.e.porte) {
      const [x, y, z] = PRISES[q.lieu]
      this.objet = this.m.mobile(q.lieu, formePortee(q.objet)(), milieu(q.lieu) + x, y, z, true)
    }
    this.m.quete = q && this.vue(q)
  }
  private vue(q: Quete): VueQuete {
    const pour = fiche(q.pour).image
    if ('objet' in q) return { id: q.id, lieu: q.lieu, objet: q.objet, pour, porte: this.e.porte }
    const a = ACTIVITES.find((x) => x.id === q.jeu)!
    return { id: q.id, lieu: a.lieu ?? 'maison', objet: a.image, pour, porte: false }
  }

  /** Ce que l'on peut faire avec quelqu'un de la rue. */
  echanges(id: GensId): Echange[] {
    const e = echangesAvec('cathy').filter((x) => x.id === 'parler' || (id === 'papa' && x.id === 'calin'))
    return [...e, ...echangesAvec('maylis').filter((x) => x.id === 'main')]
  }

  /** Une activité commence : l'enfant pose ce qu'il porte. */
  poser() {
    this.libre = false
    // Papa garde le sien : aucune activité n'a besoin de ses mains.
    if (this.recu?.qui !== 'papa') this.rendreAuxGens()
    this.bulle.cacher()
    this.cle = ''
    if (this.objet) this.objet.visible = false
  }
  reprendre() {
    this.libre = true
    if (this.objet) this.objet.visible = true
  }

  /** Une activité est réussie. */
  reussi(jeu: ActiviteId | 'feu') {
    const q = this.e.enCours
    if (!q) return
    // Les courses sont faites : l'enfant repart avec le panier, et l'apporte à Papa.
    if (jeu === 'courses' && ('jeu' in q ? q.jeu === jeu : q.objet === 'courses' && !this.e.porte)) {
      this.e.enCours = { id: q.id, lieu: 'courses', objet: 'courses', pour: q.pour }
      this.e.porte = true
      this.installer()
    } else if ('jeu' in q && q.jeu === jeu) this.gagner(q)
  }
  /** Il garde l'objet dans les bras. Faux s'il ne porte rien. */
  tenir(): boolean {
    const q = this.e.enCours
    if (!q || !('objet' in q) || !this.e.porte) return false
    this.m.joueur.faire('porterObjet', ['porte-' + q.objet])
    return true
  }
  /** L'objet vole jusque dans les bras de celui qui l'attend, et il le garde tant que l'enfant est là. */
  private donner(q: Quete & { objet: ImageId }) {
    const { m } = this
    const p = m.gens.get(q.pour)!
    const j = m.joueur.groupe
    const o = m.mobile(m.lieu!, formePortee(q.objet)(), j.position.x + Math.sin(j.rotation.y) * 0.45, 0.5, j.position.z + Math.cos(j.rotation.y) * 0.45, true)
    m.quitterRencontre()
    m.joueur.faire('donner')
    jouerBravo()
    m.voler(o, [p.x + Math.sin(p.corps.groupe.rotation.y) * 0.4, p.corps.hauteur * 0.42, p.z + Math.cos(p.corps.groupe.rotation.y) * 0.4], 0.7, 0.7, () => {
      m.oter(o)
      this.recu = { qui: q.pour, objet: q.objet }
      for (let i = 0; i < 5; i++) m.coeur(p.x, p.corps.hauteur + 0.1, p.z + 0.2)
    })
    this.gagner(q)
    this.merci = 2.6
  }
  private gagner(q: Quete) {
    this.e.enCours = null
    this.e.porte = false
    this.e.repos = REPOS
    this.installer()
    const { m } = this
    const { x, z } = m.joueur.groupe.position
    m.feter({ x, z }, 8, m.joueur.groupe.position.y + 1.5)
    if (noter(m.profil.id, { id: q.id } as QueteMaison, false)) effortFini({ profilId: m.profil.id, moyen: 'quete' })
  }

  /** Le prochain endroit où aller. */
  private but(q: Quete): { lieu: LieuId | null; x: number; y: number; z: number; image: ImageId } {
    if ('objet' in q && !this.e.porte) {
      const [x, y, z] = PRISES[q.lieu]
      return { lieu: q.lieu, x: milieu(q.lieu) + x, y: y + 0.95, z, image: q.objet }
    }
    if ('objet' in q) {
      const p = this.m.gens.get(q.pour)!
      return { lieu: fiche(q.pour).lieu, x: p.marcheur.x, y: p.corps.hauteur + 0.6, z: p.marcheur.z, image: q.objet }
    }
    const a = ACTIVITES.find((x) => x.id === q.jeu)!
    return { lieu: a.lieu, x: a.devant[0], y: a.objet[1] + 1.1, z: a.devant[1], image: a.image }
  }

  /** De petites étoiles montrent le chemin. */
  guider() {
    const q = this.e.enCours
    if (!q) return
    const but = this.but(q)
    const de = { x: this.m.marcheur.x, z: this.m.marcheur.z }
    const etapes = [de, ...this.m.terrain.chemin(de, but)]
    const points: Vector3[] = []
    for (let i = 1; i < etapes.length; i++) {
      const [a, b] = [etapes[i - 1], etapes[i]]
      const l = Math.hypot(b.x - a.x, b.z - a.z)
      for (let d = points.length ? 0.35 : 0.9; d < l; d += 0.75) points.push(new Vector3(a.x + ((b.x - a.x) * d) / l, 0.35, a.z + ((b.z - a.z) * d) / l))
    }
    this.chemin = { points: points.slice(0, 40), t: 0 }
    jouerSerie(1)
  }

  image(dt: number) {
    const { m, e } = this
    if (this.chemin) {
      const avant = Math.floor(this.chemin.t / 0.07)
      this.chemin.t += dt
      const la = Math.floor(this.chemin.t / 0.07)
      for (let i = avant; i < la; i++) if (this.chemin.points[i]) m.signes.lancer('etoile', this.chemin.points[i], 0.32)
      if (la > this.chemin.points.length) this.chemin = null
    }
    this.bulle.image(dt)
    if (this.recu) {
      const p = m.gens.get(this.recu.qui)!
      if (fiche(this.recu.qui).lieu !== m.lieu) this.rendreAuxGens()
      else if (p.etat === 'poste') p.corps.faire('porterObjet', ['porte-' + this.recu.objet])
    }
    if (!this.libre) return
    const q = e.enCours
    if (!q) {
      this.bulle.cacher()
      this.cle = ''
      if ((e.repos -= dt) > 0) return
      this.commencer(QUETES_RUE[e.rang++ % QUETES_RUE.length])
      return
    }
    const but = this.but(q)
    // La bulle flotte au-dessus du but, ou au-dessus de la porte du lieu où il se trouve.
    const ici = but.lieu === m.lieu
    const activite = 'jeu' in q && ici
    const montre = !m.rencontre && !activite && (ici || !m.lieu)
    const cle = montre ? `${q.id} ${e.porte} ${ici}` : ''
    if (cle !== this.cle) {
      this.cle = cle
      if (!cle) this.bulle.cacher()
      else if (ici) this.bulle.montrer([but.image], but.x, but.y, but.z)
      else this.bulle.montrer([but.image], lieuDe(but.lieu!).porte, 4, MUR + 1.1)
    }
    if (this.objet) this.objet.position.y = PRISES[(q as { lieu: LieuId }).lieu][1] + Math.abs(Math.sin(m.temps * 2.6)) * 0.12
    if (!('objet' in q)) return
    const j = m.marcheur
    if (ici && !e.porte && Math.hypot(j.x - but.x, j.z - but.z) < 1.55) {
      e.porte = true
      this.installer()
      jouerJuste()
      m.feter({ x: but.x, z: but.z }, 4, but.y - 0.8)
    } else if (ici && e.porte && Math.hypot(j.x - but.x, j.z - but.z) < DONNER) return this.donner(q)
    if (!m.rencontre) this.tenir()
  }
  private merci = 0
  private recu: { qui: GensId; objet: ImageId } | null = null
  /** L'enfant s'en va : celui qui a reçu l'objet le range et reprend ce qu'il faisait. */
  private rendreAuxGens() {
    const p = this.recu && this.m.gens.get(this.recu.qui)
    this.recu = null
    if (p?.etat === 'poste') p.corps.faire(p.poste?.geste, p.poste?.objets)
  }
  /** Après le merci, l'enfant reprend ce qu'il faisait. */
  apres(dt: number) {
    if (this.merci <= 0 || (this.merci -= dt) > 0) return
    if (!this.m.partie && !this.e.porte && !this.m.rencontre) this.m.joueur.faire()
  }

  liberer() {
    this.bulle.liberer()
  }
}
