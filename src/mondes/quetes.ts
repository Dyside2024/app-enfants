import { FORMES } from '../appartement/quetes/formes'
import { anneau, boule, capsule, cone, deux, rouleau, serie, type Pieces } from '../appartement/personnages/formes'
import { bille, boite, tube } from '../appartement/decor/formes'
import type { Moment } from '../app/moment'
import { MondeLibre } from './base/monde'
import type { ExerciceDeQuete } from '../modules/devoirs/epreuves'
import type { Echange, Passant } from './base/gens'
import { Quetes, type Quete as QueteDuMonde } from './base/quetes'
import type { MondeId, Partie } from './base/types'
import type { ImageId } from './images'
import './dieppe/objets'
import { voilier } from './parc/decor'
import { ajouterPorte } from './rue/objets'

/*
 * Les quêtes de l'école, du parc, du poney-club et de la plage : apporter un objet à quelqu'un, faire une activité
 * pour quelqu'un, ou réussir un exercice des devoirs avec quelqu'un. Pour en ajouter une : une ligne ici, et au besoin la forme de l'objet plus bas et son image dans
 * images.ts. Celles pour un proche ne viennent que s'il est là ce jour-là. Un jeu dit qu'il est réussi avec
 * `m.reussir(coin)` : le seuil reste facile, Liam a quatre ans.
 */

type Monde = Exclude<MondeId, 'rue' | 'ski' | 'dieppe'>
/** L'image de ceux qui peuvent demander quelque chose, selon leur nom dans le monde. */
const GENS: Record<string, ImageId> = {
  maitresse: 'maitresse', maylis: 'maylis', papa: 'papa', maman: 'maman', caramel: 'caramel', flocon: 'flocon', rosyla: 'rosyla',
  corinne: 'corinne', sabine: 'sabine', tristan: 'tristan', papiGuitare: 'papiGuitare', fany: 'fany', cathy: 'cathy', guy: 'guy',
  'copain-0': 'zoe', 'copain-1': 'tom', 'copain-2': 'awa', 'copain-3': 'emma', 'copain-4': 'malik', 'copain-5': 'lina', 'copain-6': 'hugo',
}

/** Un exercice pour chacun : d'abord celui du CP, puis celui de la maternelle, sans rien à lire. */
type Quete = QueteDuMonde | { id: string; pour: string; exercices: [cp: ExerciceDeQuete, gs: ExerciceDeQuete] }
/** `pres` : ce que l'on voit à côté de l'objet, pour savoir où chercher. */
const porter = (monde: Monde, objet: ImageId, pour: string, pres: ImageId, x: number, z: number): Quete => ({ id: `${monde}-${objet}-${pour}`, pour, lieu: pres, objet, prise: [x, 0.12, z] })
const faire = (monde: Monde, jeu: string, pour: string): Quete => ({ id: `${monde}-${jeu}`, pour, jeu })
/** Plus difficile : quatre questions à réussir du premier coup, une ratée revient. Donne toujours un cadeau. */
const aider = (monde: Monde, pour: string, cp: ExerciceDeQuete, gs: ExerciceDeQuete): Quete => ({ id: `${monde}-${gs}-${pour}`, pour, exercices: [cp, gs] })

export const QUETES_MONDES: Record<Monde, Quete[]> = {
  ecole: [
    porter('ecole', 'ballon', 'copain-1', 'panier', 25.2, 16.4), faire('ecole', 'marelle', 'copain-2'), porter('ecole', 'livre', 'maitresse', 'craie', 19.9, 1.5), faire('ecole', 'corde', 'copain-0'), aider('ecole', 'maitresse', 'cp-additions', 'gs-compter'),
    porter('ecole', 'gourde', 'copain-4', 'corde', 2, 15.8), faire('ecole', 'cloche', 'maitresse'), porter('ecole', 'cartable', 'copain-5', 'cloche', 14.4, 4.6), faire('ecole', 'panier', 'copain-1'), aider('ecole', 'copain-2', 'lis-touche', 'gs-lettres'),
    porter('ecole', 'pomme', 'copain-3', 'marelle', 8.2, 15.4), faire('ecole', 'xylo', 'copain-5'), porter('ecole', 'nounours', 'copain-2', 'billes', 16.2, 6.6), faire('ecole', 'billes', 'copain-4'), aider('ecole', 'copain-5', 'phrase', 'gs-syllabes'),
    faire('ecole', 'chat', 'copain-3'), aider('ecole', 'copain-1', 'cp-additions', 'gs-suites'),
  ],
  parc: [
    porter('parc', 'bateau', 'copain-4', 'canard', 22.4, 14.2), faire('parc', 'toboggan', 'copain-6'), porter('parc', 'bouquet', 'corinne', 'manege', 11.8, 5.6), faire('parc', 'canards', 'copain-4'), aider('parc', 'copain-6', 'cp-additions', 'gs-ajouter'),
    porter('parc', 'ballon', 'copain-6', 'trampoline', 19.2, 21.8), faire('parc', 'manege', 'cathy'), porter('parc', 'livre', 'sabine', 'balancoire', 6.9, 20.4), faire('parc', 'chateau', 'copain-4'), aider('parc', 'corinne', 'phrase', 'gs-rimes'),
    porter('parc', 'mediator', 'papiGuitare', 'guignol', 20.4, 5.4), faire('parc', 'concert', 'fany'), porter('parc', 'gourde', 'tristan', 'toboggan', 5.2, 14.6), faire('parc', 'guignol', 'copain-6'), aider('parc', 'copain-4', 'lis-touche', 'gs-premier-son'),
    porter('parc', 'gateau', 'guy', 'glace', 26.6, 13.4), faire('parc', 'glace', 'copain-6'), faire('parc', 'trampoline', 'tristan'), faire('parc', 'balancoire', 'corinne'), faire('parc', 'bateau', 'copain-4'), aider('parc', 'guy', 'cp-additions', 'gs-suites'),
  ],
  poneys: [
    porter('poneys', 'carotte', 'rosyla', 'poule', 20.6, 7.4), faire('poneys', 'pansage', 'flocon'), porter('poneys', 'fer', 'maylis', 'fourche', 17.6, 6.2), faire('poneys', 'beaute', 'caramel'), aider('poneys', 'maylis', 'cp-additions', 'gs-compter'),
    porter('poneys', 'pomme', 'caramel', 'parcours', 9.4, 11.2), faire('poneys', 'poules', 'maylis'), porter('poneys', 'selle', 'maylis', 'maison', 24.6, 22.4), faire('poneys', 'carottes', 'maylis'), aider('poneys', 'maylis', 'lis-touche', 'gs-rimes'),
    porter('poneys', 'ruban', 'flocon', 'poneys', 25.4, 11), faire('poneys', 'menage', 'maylis'), porter('poneys', 'oeufs', 'maylis', 'poule', 23.6, 6.9), faire('poneys', 'balade', 'caramel'), aider('poneys', 'maylis', 'phrase', 'gs-lettres'),
    faire('poneys', 'cours', 'maylis'), aider('poneys', 'maylis', 'cp-additions', 'gs-ajouter'),
  ],
  plage: [
    porter('plage', 'coquillage', 'maman', 'pelle', 17.6, 19.4), faire('plage', 'chateau', 'copain-3'), porter('plage', 'gourde', 'papa', 'glace', 32, 21.4), faire('plage', 'crabes', 'copain-6'), aider('plage', 'papa', 'cp-additions', 'gs-ajouter'),
    porter('plage', 'ballonPlage', 'copain-6', 'crabe', 5, 11.4), faire('plage', 'ballon', 'maman'), porter('plage', 'etoileMer', 'copain-3', 'plonger', 30.6, 10.8), faire('plage', 'enfouir', 'papa'), aider('plage', 'maman', 'lis-touche', 'gs-syllabes'),
    porter('plage', 'livre', 'corinne', 'dessinSable', 8.2, 14.6), faire('plage', 'baignade', 'copain-3'), porter('plage', 'bateau', 'copain-3', 'donjon', 16.4, 14.9), faire('plage', 'tresor', 'papa'), aider('plage', 'copain-3', 'phrase', 'gs-suites'),
    faire('plage', 'plongeon', 'maman'), faire('plage', 'glace', 'copain-6'), aider('plage', 'copain-6', 'cp-additions', 'gs-premier-son'),
  ],
}

// ---------- Les objets à porter, posés sur leur base (ceux de la mer : dieppe/objets.ts) ----------
const { PI } = Math
const monte = (forme: () => Pieces, y: number, t = 1) => (): Pieces => forme().map((q) => q.scale(t, t, t).translate(0, y, 0))
ajouterPorte('gourde', monte(FORMES.gourde, 0.24, 1.25))
ajouterPorte('mediator', monte(FORMES.mediator, 0.26, 1.2))
ajouterPorte('ballon', () => [boule('#3a8ee6', 0, 0.2, 0, 0.2), anneau('#ffd23f', 0.193, 0.022, { y: 0.17, rx: PI / 2, t: [1, 1, 1.3] }), anneau('#ffffff', 0.193, 0.018, { y: 0.2, ry: PI / 2 - 0.5 }), boule('#e8483f', 0, 0.365, 0, [0.095, 0.045, 0.095])])
ajouterPorte('cartable', () => [boite(0.44, 0.36, 0.18, '#3a8ee6', 0, 0, 0, {}, 0.05), boite(0.45, 0.18, 0.2, '#2c74c4', 0, 0.19, 0.005, {}, 0.05), ...[-0.11, 0.11].map((x) => boite(0.055, 0.22, 0.21, '#ffc531', x, 0.1, 0.006, {}, 0.015)), anneau('#2c74c4', 0.07, 0.016, { y: 0.36 }, PI)])
ajouterPorte('bateau', () => voilier('#e8483f', '#ffc531').map((q) => q.scale(0.62, 0.62, 0.62).rotateY(PI / 2).translate(0, 0.03, 0)))
ajouterPorte('carotte', monte(() => serie(3, (i) => [cone('#f0803c', 0.05, 0.3, { x: (i - 1) * 0.1, y: 0.15, rx: PI }), ...deux((s) => [capsule('#4f9d5b', 0.013, 0.11, { x: (i - 1) * 0.1 + s * 0.02, y: 0.34, rz: -s * 0.25 })])]).flat(), 0.08, 1.35))
ajouterPorte('fer', monte(() => [anneau('#8d95a8', 0.15, 0.04, { y: 0.22, rz: -0.6, t: [1, 1.15, 0.6] }, PI + 1.2), ...serie(6, (i) => { const a = -0.35 + i * 0.77; return boule('#ffffff', Math.cos(a) * 0.15, 0.22 + Math.sin(a) * 0.172, 0.026, [0.013, 0.013, 0.006]) })], 0.08, 1.15))
ajouterPorte('selle', () => [
  boule('#8a5a36', 0, 0.26, 0, [0.29, 0.075, 0.17]), boule('#8a5a36', -0.23, 0.32, 0, [0.075, 0.09, 0.15]), boule('#8a5a36', 0.25, 0.31, 0, [0.055, 0.07, 0.075]), ...deux((s) => [boule('#a06c42', 0.02, 0.17, s * 0.15, [0.17, 0.16, 0.03], { rx: -s * 0.15 }), capsule('#5a3a22', 0.012, 0.1, { x: 0.03, y: 0.05, z: s * 0.185 }), anneau('#c3c8d0', 0.045, 0.012, { x: 0.03, y: -0.02, z: s * 0.185 })]),
])
ajouterPorte('ruban', () => [...deux((s) => [boule('#e85d9e', s * 0.115, 0.27, 0, [0.13, 0.09, 0.05], { rz: s * 0.25 }), boite(0.07, 0.22, 0.025, '#c93f80', s * 0.07, 0.02, 0, { rz: -s * 0.2 }, 0.01)]), boule('#ff9cc6', 0, 0.26, 0.03, 0.062)])
ajouterPorte('gateau', () => [tube(0.25, 0.25, 0.19, '#6b3f28'), tube(0.255, 0.255, 0.055, '#fff3dc', 0, 0.17), ...serie(7, (i) => bille('#fff8ec', Math.sin(i * 0.898) * 0.19, 0.25, Math.cos(i * 0.898) * 0.19, 0.045)), rouleau('#e85d9e', 0.018, 0.018, 0.13, { y: 0.31 }), bille('#ffc531', 0, 0.4, 0, [0.022, 0.035, 0.022])])

/** Un monde qui a ses quêtes. */
export abstract class MondeAQuetes extends MondeLibre {
  quetes?: Quetes
  /** Le nom du monde, pour ses quêtes. */
  protected abstract readonly monde: Monde

  protected override pret(moment: Moment) {
    const { monde } = this
    const cp = this.profil.niveau === 'cp'
    const quetes = QUETES_MONDES[monde].map((q): QueteDuMonde => ('exercices' in q ? { id: q.id, pour: q.pour, exercice: q.exercices[cp ? 0 : 1] } : q))
    this.quetes = new Quetes(this, monde, {
      quetes,
      gens: new Map(this.passants.filter((p) => p.id in GENS).map((p) => [p.id, { p, image: GENS[p.id] }])),
      lieux: Object.fromEntries(quetes.flatMap((q) => ('jeu' in q ? [[q.jeu, monde]] : []))),
    })
    super.pret(moment)
  }
  /** Une activité est réussie. */
  reussir(jeu: string) {
    this.quetes?.reussi(jeu)
  }
  /** Celui qui propose l'exercice d'une quête ne propose que cela : une seule grande image. */
  override echangesDe(p: Passant): Echange[] {
    const { quete } = this
    if (!quete?.exercice || quete.qui !== p.id) return super.echangesDe(p)
    return [{ id: 'exercice', image: quete.objet, nom: 'Faire l’exercice', duree: 0, distance: 1, eux: '', enfant: '', ouvrir: () => this.onExercice(quete) }]
  }
  override exerciceReussi() {
    this.quetes?.exerciceReussi()
  }
  override guider() {
    this.quetes?.guider()
  }
  override commencer(p: Partie) {
    super.commencer(p)
    this.quetes?.poser()
  }
  override arreterPartie() {
    if (!this.partie) return
    super.arreterPartie()
    this.quetes?.reprendre()
  }
  override image(dt: number, l: number, h: number) {
    this.quetes?.image(dt)
    super.image(dt, l, h)
  }
  override liberer() {
    this.quetes?.liberer()
    super.liberer()
  }
}
