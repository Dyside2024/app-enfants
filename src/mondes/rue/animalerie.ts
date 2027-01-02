import { Vector3, type Mesh } from 'three'
import { Bete, GRAIN_BOUTIQUE, prevoirBete } from '../../animaux/bete'
import { ouvrirEcran } from '../../animaux/ecrans'
import { aCarnet, animauxDe, CARNET, complet, comptes, donnerCarnet, etatDe, plein, suivreAnimaux } from '../../animaux/etat'
import { ENCRES } from '../../animaux/images'
import { jouerBravo, jouerCri } from '../../ui/bruitages'
import type { Coin } from '../base/types'
import { Adopter } from './adoption'
import { empreinte } from './decor'
import { lieuDe, milieu } from './plan'
import type { Rue } from './rue'

/*
 * L'animalerie : les animaux y vivent, on peut tous les caresser. Au comptoir, la vendeuse donne un carnet de douze empreintes ;
 * une fois plein, l'enfant revient choisir son animal (adoption.ts), et un carnet neuf commence, jusqu'à ce qu'il ait les dix. Les animaux arrivent un par un quand il approche.
 */

type Pensionnaire = [id: string, teinte: number, x: number, y: number, z: number, angle: number, taille?: number]
const NX = [-3.77, -2.75, -1.73]
const PENSIONNAIRES: Pensionnaire[] = [
  ['chien', 0, 1.73, 0.03, 1.2, 0.3], ['renard', 0, 2.45, 0.03, 1.15, 0.35], ['chat', 1, 3.2, 0.03, 1, -0.1], ['perroquet', 0, -0.95, 1.085, 2.46, 0.35],
  ['lapin', 0, NX[0], 1.43, 0.6, 0.2, 0.95], ['serpent', 0, NX[1], 1.42, 0.62, 0], ['cochon', 1, NX[2], 1.36, 0.66, -0.25],
  ['cochon', 0, NX[0], 0.31, 0.62, 0.25], ['herisson', 0, NX[1], 0.31, 0.62, -0.1], ['tortue', 0, NX[2], 0.31, 0.62, -0.3], ['crocodile', 0, -2.8, 0.4, 4.22, 0.55],
]
const VIE = ['', 'assise', 'laver', '', 'sentir', 'assise', 'dormir', 'saluer', 'jouer']
/** Ceux qui sont à l'étroit ne sautent pas. */
const CALMES = VIE.filter((g) => g !== 'jouer')
/** Devant le comptoir : le carnet, et les colliers à côté de leur portant. */
const POSES = { carnet: 3.4, colliers: 2.2, z: 5.45 }

interface Animal {
  bete: Bete
  geste: string
  reste: number
  /** Il vient d'être caressé. */
  cajole: number
}

export class Animalerie {
  private m: Rue
  private animaux: Animal[] = []
  private encre: Mesh | null = null
  private oublier: () => void
  private ici = milieu('animalerie')
  /** L'écran du carnet s'ouvre après les étoiles. */
  private dans = -1

  constructor(m: Rue) {
    this.m = m
    this.encrer()
    this.oublier = suivreAnimaux((id) => id === m.profil.id && this.encrer())
  }

  /** Le grand carnet au mur : les empreintes gagnées sont en couleur. */
  private encrer() {
    if (this.encre) this.m.oter(this.encre)
    this.encre = null
    const e = etatDe(this.m.profil.id)
    const n = comptes(e)
    const debuts = { quete: 0, devoirs: CARNET.quete, histoire: CARNET.quete + CARNET.devoirs }
    const pieces = (['quete', 'devoirs', 'histoire'] as const).flatMap((s) => Array.from({ length: n[s] }, (_, i) => empreinte(debuts[s] + i, ENCRES[s], 0.012)).flat())
    if (pieces.length) this.encre = this.m.mobile('animalerie', pieces, this.ici, 0, 0)
  }

  coins(): Coin[] {
    const { m, ici } = this
    const { id } = m.profil
    const commun = (x: number) => ({ couleur: '#e8743a', objet: [ici + x, 1.75, 4.5] as [number, number, number], devant: [ici + x, POSES.z] as [number, number] })
    return [
      { ...commun(POSES.carnet), id: 'carnet', nom: 'Mon carnet', image: 'carnet', cache: () => complet(etatDe(id)) || plein(etatDe(id)), ouvrir: () => this.carnet() },
      { ...commun(POSES.carnet), id: 'adopter', nom: 'Choisir mon animal', image: 'animalerie', cache: () => !aCarnet(etatDe(id)) || !plein(etatDe(id)), ouvrir: () => new Adopter(m) },
      { ...commun(POSES.colliers), id: 'colliers', nom: 'Changer un collier', image: 'colliers', cache: () => !animauxDe(id).length, ouvrir: () => ouvrirEcran({ sorte: 'colliers' }) },
    ]
  }
  private carnet() {
    const { m } = this
    if (aCarnet(etatDe(m.profil.id))) return ouvrirEcran({ sorte: 'carnet' })
    // La première fois, la vendeuse le lui donne.
    donnerCarnet(m.profil.id)
    jouerBravo()
    const { x, z } = m.marcheur
    m.feter({ x, z }, 9, 1.3)
    m.gens.get('animaliere')?.corps.faire('saluer')
    this.dans = 1.2
  }

  /** L'animal touché, s'il y en a un sous le doigt. */
  toucher(px: number, py: number): (() => void) | null {
    const { m } = this
    if (m.lieu !== 'animalerie' || m.partie) return null
    let [mieux, distance] = [null as Animal | null, 62]
    for (const a of this.animaux) {
      const p = a.bete.groupe.getWorldPosition(new Vector3())
      const e = m.surEcran(p.x, p.y + a.bete.hauteur * 0.5, p.z)
      const d = Math.hypot(px - e.x, py - e.y)
      if (d < distance) [mieux, distance] = [a, d]
    }
    return mieux && (() => this.caresser(mieux))
  }
  private caresser(a: Animal) {
    const { m } = this
    const { x, y, z } = a.bete.groupe.position
    a.cajole = 2.6
    a.bete.faire('ronronner')
    jouerCri(a.bete.id)
    for (let i = 0; i < 5; i++) m.coeur(x, y + a.bete.hauteur + 0.05, z + 0.2)
    m.marcheur.aller({ x, z: z + 1.25 }, true)
  }

  image(dt: number) {
    const { m } = this
    const { x } = m.joueur.groupe.position
    const l = lieuDe('animalerie')
    if (this.dans > 0 && (this.dans -= dt) <= 0) {
      m.gens.get('animaliere')?.corps.faire('choisir')
      if (m.lieu === 'animalerie') ouvrirEcran({ sorte: 'carnet' })
    }
    // Dès qu'il est dans le coin de la rue, ils se préparent, sans figer l'image.
    const n = this.animaux.length
    if (n < PENSIONNAIRES.length && x > l.x0 - 9) {
      const [id, teinte, px, y, z, angle, taille = 1] = PENSIONNAIRES[n]
      if (prevoirBete(id, teinte, GRAIN_BOUTIQUE)) {
        const bete = new Bete(id, teinte, null, GRAIN_BOUTIQUE)
        bete.groupe.position.set(this.ici + px, y, z)
        bete.groupe.rotation.y = angle
        bete.groupe.scale.setScalar(taille)
        m.pieces.get('animalerie')!.add(bete.groupe)
        this.animaux.push({ bete, geste: '', reste: Math.random() * 5, cajole: 0 })
      }
    }
    if (!m.pieces.get('animalerie')!.visible) return
    for (const a of this.animaux) {
      const { bete } = a
      if (a.cajole > 0) a.cajole -= dt
      else if ((a.reste -= dt) <= 0) {
        const l = bete.groupe.position.y > 0.2 ? CALMES : VIE
        a.geste = l[Math.floor(Math.random() * l.length)]
        a.reste = 4 + Math.random() * 6
      }
      bete.faire(a.cajole > 0 ? 'ronronner' : a.geste)
      bete.coucher(a.cajole <= 0 && a.geste === 'dormir')
      bete.animer(dt, m.temps, 0, 0)
    }
  }
  /** Ceux qui font une ombre. */
  get vivants() {
    return this.m.lieu === 'animalerie' ? this.animaux.map((a) => a.bete.groupe) : []
  }

  liberer() {
    this.oublier()
    for (const a of this.animaux) a.bete.liberer()
  }
}
