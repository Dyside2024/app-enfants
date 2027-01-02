import { Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three'
import { Bete, presser } from '../../animaux/bete'
import { EFFRAYANTS } from '../../animaux/effrayants'
import { ouvrirEcran } from '../../animaux/ecrans'
import { choisiDe, compagnonDe, laisser, prendre, suivreAnimaux } from '../../animaux/etat'
import { souder } from '../../modules/jeux/course3d/outils'
import { jouerCri, jouerSursaut } from '../../ui/bruitages'
import { estLibre, pointAuHasard, toutDroit, type Point } from '../deplacement'
import { pieceEn } from '../plan'
import { entre, enJournee, pendant, periode, type Activite } from './activites'
import { CHEZ, dessinerCoin, HABITANT } from './coinsAnimaux'
import type { Famille } from './famille'
import { Habitant } from './habitant'
import type { Jeu } from './jeux'
import type { LieuId } from './lieux'
import type { Signe } from './signes'
import { jouerSon } from './sons'

/*
 * L'animal choisi par l'enfant, à la maison : son emplacement (coinsAnimaux.ts), ses journées, et ce qu'il fait avec Alma, chacun à sa
 * façon. Un seul à la fois : quand l'enfant en prend un autre, il le remplace.
 * Un serpent fait très peur à Papa, un crocodile à Maman, et les deux à Alma : ils sursautent et se sauvent, pour rire.
 */

const { sin, cos, abs, PI, atan2, hypot } = Math
/** Qui a peur de quoi. */
const PEURS: Record<string, string[]> = { serpent: ['papa', 'alma'], crocodile: ['maman', 'alma'] }
const FUITE: Activite = { id: 'ami-fuite', lieux: [], geste: 'peur', image: 'calin' }
const ENSEMBLE: Activite = { id: 'ami', lieux: [], geste: '', image: 'patte' }
const loin = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z)

type Acte = (t: number, dt: number) => void

export class Compagnie {
  habitant: Habitant | null = null
  private f: Famille
  private scene: Scene
  private qui: string
  private bete: Bete | null = null
  private coin = new Mesh(undefined, new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }))
  /** L'animal dont on voit l'emplacement. */
  private id: string | undefined
  private suit: boolean
  /** Il remplace celui d'avant : il arrive avec des étoiles. */
  private change = false
  private oublier: () => void
  private prochaine = 12
  /** Chacun se remet de sa peur : secondes avant d'avoir peur de nouveau. */
  private remis = new Map<Habitant, number>()
  private sauve: { h: Habitant; t: number; parti: boolean }[] = []
  private suivre: Activite
  private tour = 0

  constructor(f: Famille, scene: Scene, qui: string) {
    this.f = f
    this.scene = scene
    this.qui = qui
    this.suit = !!compagnonDe(qui)
    this.suivre = { id: 'suivre', lieux: [], geste: 'assise', bouge: 'suivre', image: 'patte', duree: [50, 90], envie: () => (this.suit ? 9 : 1.2) }
    this.coin.receiveShadow = true
    this.coin.visible = false
    scene.add(this.coin)
    this.installer()
    this.oublier = suivreAnimaux((id) => id === qui && this.accorder())
  }

  /** Son emplacement, à sa façon. */
  private installer() {
    const a = choisiDe(this.qui)
    if (!a || a.id === this.id) return
    this.id = a.id
    this.coin.geometry.dispose()
    this.coin.geometry = souder(dessinerCoin(a.id))
    this.coin.visible = true
  }

  /** Dès que ses formes sont prêtes, il arrive. */
  private arriver() {
    const a = choisiDe(this.qui)
    if (!a || !presser(a.id, a.teinte)) return
    const { f } = this
    this.bete = new Bete(a.id, a.teinte, a.collier)
    const h = new Habitant(HABITANT + a.id, 'animal', this.bete, this.journees(CHEZ[a.id]), this.scene)
    this.habitant = h
    h.proposer = () => this.jeux(a.id)
    h.crier = () => jouerCri(a.id)
    if (this.suit) {
      Object.assign(h.marcheur, this.pres(f.joueur, 0.9))
      h.commencer(this.suivre, null, 60, true)
    } else h.commencer(h.activites.find((q) => q.id === 'dormir')!, CHEZ[a.id], 30, true)
    f.habitants.push(h)
    if (!this.change) return
    this.change = false
    h.corps.groupe.position.set(h.marcheur.x, 0, h.marcheur.z)
    this.signer(h, 'etoile', 6)
  }
  /** Il laisse la place à un autre. */
  private partir(h: Habitant) {
    const { f } = this
    if (f.occupe?.h === h) f.quitter()
    if (f.scene2?.membres.includes(h)) f.finirScene()
    this.signer(h, 'etoile', 6)
    f.habitants.splice(f.habitants.indexOf(h), 1)
    h.quitterLaScene()
    this.bete!.liberer()
    this.habitant = this.bete = null
    this.change = true
  }

  private journees(chez: LieuId): Activite[] {
    return [
      this.suivre,
      { id: 'promenade', lieux: [], geste: 'sentir', bouge: 'promenade', image: 'patte', duree: [25, 45], envie: enJournee(2) },
      { id: 'dormir', lieux: [chez], geste: 'dormir', image: 'lune', signe: 'zzz', dort: true, duree: [40, 80], envie: (h) => (periode(h) === 'nuit' ? 5 : entre(13, 15, 2)(h) || 0.8) },
      { id: 'manger', lieux: [chez], geste: 'manger', image: 'gamelle', duree: [10, 16], envie: (h) => (pendant('matin', 'midi', 'diner')(h) ? 2 : 0.6) },
      { id: 'jouer', lieux: ['soleil', 'bordPiscine'], geste: 'jouer', image: 'balle', duree: [15, 25], envie: enJournee(1.2) },
      { id: 'toilette', lieux: [chez, 'soleil'], geste: 'laver', image: 'patte', duree: [15, 25] },
      { id: 'chezLui', lieux: [chez], geste: 'assise', image: 'patte', duree: [20, 40], envie: () => (this.suit ? 0 : 1) },
    ]
  }

  private jeux(id: string): Jeu[] {
    return [
      { id: 'cajoler', image: 'caresse', nom: 'Le caresser', duree: 4.5, distance: 0.68, eux: 'ronronner', enfant: 'caresser', signe: 'coeur', son: 'ronron', rythme: 2 },
      { id: 'balle', image: 'balle', nom: 'Jouer à la balle', duree: 6, distance: 1.2, eux: 'attraper', enfant: 'lancer', signe: 'etoile', son: 'pop', rythme: 1 },
      { id: 'friandise', image: 'friandise', nom: 'Lui donner une friandise', duree: 4, distance: 0.72, eux: 'manger', enfant: 'servir', signe: 'miette', son: 'croquettes', rythme: 1.2 },
      { id: 'colliers', image: 'colliers', nom: 'Changer son collier', duree: 0, distance: 1, eux: '', enfant: '', son: 'pop', ouvrir: () => ouvrirEcran({ sorte: 'colliers', animal: id }) },
      this.suit
        ? { id: 'rester', image: 'rester', nom: 'Qu’il reste à la maison', duree: 0, distance: 1, eux: '', enfant: '', son: 'pop', ouvrir: () => laisser(this.qui) }
        : { id: 'venir', image: 'venir', nom: 'Qu’il vienne avec moi', duree: 0, distance: 1, eux: '', enfant: '', son: 'pop', ouvrir: () => prendre(this.qui, id) },
    ]
  }
  /** Un autre animal, un autre collier, ou il suit l'enfant ou non (ici, ou sur un autre appareil). */
  private accorder() {
    const a = choisiDe(this.qui)
    const suivait = this.suit
    this.suit = !!compagnonDe(this.qui)
    if (this.habitant && a?.id !== this.id) this.partir(this.habitant)
    this.installer()
    const h = this.habitant
    if (!h || !a) return
    this.bete!.porter(a.collier)
    if (this.suit === suivait) return
    if (this.f.occupe?.h === h) this.f.quitter()
    if (this.f.scene2?.membres.includes(h)) this.f.finirScene()
    jouerCri(a.id)
    this.signer(h, this.suit ? 'coeur' : 'zzz', 4)
    if (this.suit) h.commencer(this.suivre, null, 60)
    else h.commencer(h.activites.find((q) => q.id === 'dormir')!, CHEZ[a.id], 60)
  }

  private signer(h: Habitant, s: Signe, n = 1) {
    for (let i = 0; i < n; i++) this.f.signes.lancer(s, new Vector3(h.x + (Math.random() - 0.5) * 0.4, h.y + h.corps.hauteur + Math.random() * 0.25, h.z + 0.1), 0.32)
  }

  // ---------- À chaque image ----------
  image(dt: number) {
    const { f, habitant: h } = this
    if (!h) return this.arriver()
    // Assis près de l'enfant, il ne fait pas toujours la même chose.
    this.tour += dt
    const t = this.tour % 24
    this.suivre.geste = t < 10 ? 'assise' : t < 14 ? 'laver' : t < 18 ? 'assise' : t < 21 ? 'sentir' : 'jouer'
    this.effrayer(dt)
    if (f.occupe || f.scene2 || f.prise) return
    if ((this.prochaine -= dt) > 0) return
    this.prochaine = 6
    const alma = f.membre('alma')
    if (alma.dort || f.almaDemande || h.dort || h.etat !== 'fait' || loin(h, f.joueur) > 4.5 || pieceEn(h.x, h.z) !== pieceEn(f.joueur.x, f.joueur.z) || EFFRAYANTS.includes(this.bete!.id)) return
    this.lancer(alma)
    this.prochaine = 45 + Math.random() * 35
  }

  // ---------- Alma et lui ----------
  /** Leur scène à tous les deux (aussi pour les essais). */
  lancer(alma = this.f.membre('alma')) {
    const h = this.habitant!
    const actes: Record<string, () => { duree: number; jouer: Acte; finir?: () => void }> = {
      chien: () => this.bagarre(h, alma, true), chat: () => this.bagarre(h, alma, false), lapin: () => this.bonds(h, alma), cochon: () => this.cachette(h, alma), renard: () => this.chat(h, alma),
      herisson: () => this.pique(h, alma), tortue: () => this.toctoc(h, alma), perroquet: () => this.envol(h, alma),
    }
    const acte = actes[this.bete!.id]?.()
    if (!acte) return
    h.commencer(ENSEMBLE, null, 90)
    alma.commencer(ENSEMBLE, null, 90)
    // Devant l'enfant plutôt que derrière lui : on voit tout.
    const { x, z } = this.f.joueur
    let place: Point | null = this.pres({ x, z }, 1.25, { x: x + 0.5, z: z + 1 })
    let refaire = 0
    this.f.ensemble([h, alma], acte.duree, {
      ...acte,
      pret: () => {
        if (h.etat !== 'fait' || alma.etat !== 'fait') return false
        if (place) {
          this.courir(h, place, 1.4)
          place = null
        }
        if (!h.marcheur.arrive) return false
        h.corps.faire('assise')
        if (loin(alma, h) < 1.05) {
          alma.marcheur.arreter()
          return true
        }
        if ((refaire -= 1) <= 0) {
          refaire = 25
          alma.allure = 1.5
          alma.marcheur.aller(this.pres(h.marcheur, 0.8, alma.marcheur), true)
        }
        return false
      },
    })
  }

  /** La scène est finie : il retourne près de l'enfant. */
  revenir() {
    if (this.suit) this.habitant!.commencer(this.suivre, null, 60)
    else this.f.changer(this.habitant!)
  }

  /** Un point libre à cette distance, du côté de `vers`. */
  private pres(p: Point, d: number, vers?: Point): Point {
    const a0 = vers ? atan2(vers.x - p.x, vers.z - p.z) : 2.4
    for (const e of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3]) {
      const q = { x: p.x + sin(a0 + e) * d, z: p.z + cos(a0 + e) * d }
      if (estLibre(q.x, q.z, 0.2) && toutDroit(p, q)) return { x: q.x, z: q.z }
    }
    return { x: p.x, z: p.z }
  }
  /** Le plus loin possible de `de`, sans traverser les meubles. */
  private fuir(h: Habitant, de: Point, d: number, vite: number) {
    const m = h.marcheur
    const a0 = atan2(m.x - de.x, m.z - de.z)
    let mieux: Point | null = null
    for (const k of [1, 0.65, 0.4])
      for (const e of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const q = { x: m.x + sin(a0 + e) * d * k, z: m.z + cos(a0 + e) * d * k }
        if (!mieux && estLibre(q.x, q.z, 0.22) && toutDroit(m, q)) mieux = q
      }
    h.allure = vite
    m.aller(mieux ?? pointAuHasard(m, d), true)
  }
  private courir(h: Habitant, vers: Point, vite: number) {
    h.allure = vite
    h.marcheur.aller({ x: vers.x, z: vers.z }, true)
  }
  /** Fait quelque chose une seule fois, quand le moment est venu. */
  private fois() {
    const faits = new Set<string>()
    return (nom: string | number, quand: boolean, faire: () => void) => {
      if (!quand || faits.has(String(nom))) return
      faits.add(String(nom))
      faire()
    }
  }
  private amis(h: Habitant, alma: Habitant) {
    for (const q of [h, alma]) {
      q.marcheur.arreter()
      q.corps.faire('assise')
    }
    this.signer(h, 'coeur', 2)
    this.signer(alma, 'coeur', 2)
  }

  /** Alma fait le gros dos, puis ils se bagarrent pour jouer ; avec un chat, ce sont des roulades. */
  private bagarre(h: Habitant, alma: Habitant, chien: boolean) {
    const une = this.fois()
    const c = { x: 0, z: 0 }
    let dernier = 0
    return {
      duree: 10.5,
      jouer: (t: number, dt: number) => {
        const guet = chien ? 2 : 1.3
        if (t < guet || t > 7.6) {
          h.regarderVers(alma, dt)
          alma.regarderVers(h, dt)
        }
        une('a', true, () => {
          Object.assign(c, { x: (h.marcheur.x + alma.marcheur.x) / 2, z: (h.marcheur.z + alma.marcheur.z) / 2 })
          h.corps.faire('guetter')
          alma.corps.faire(chien ? 'grosdos' : 'guetter')
          h.crier!()
        })
        une('b', t > 1, () => jouerSon('miaou'))
        if (t > guet && t < 7.6) {
          const a = (t - guet) * (chien ? 3.4 : 2)
          const r = 0.34 + sin(t * 5) * 0.08
          ;[h, alma].forEach((q, i) => {
            const [x, z] = [c.x + sin(a + i * PI) * r, c.z + cos(a + i * PI) * r]
            const k = Math.min(1, dt * 9)
            if (estLibre(x, z, 0.12)) {
              q.marcheur.x += (x - q.marcheur.x) * k
              q.marcheur.z += (z - q.marcheur.z) * k
            }
            q.regarderVers(i ? h : alma, dt)
            const roule = chien ? (t + i * 1.4) % 2.8 > 1.9 : (t + i * 1.5) % 3 < 1.9
            q.corps.faire(roule ? 'jouer' : 'attraper')
          })
          if (t - dernier > 0.75) {
            dernier = t
            jouerSon('tape')
            this.f.signes.lancer('etoile', new Vector3(c.x, 0.55 + Math.random() * 0.3, c.z + 0.2), 0.34)
          }
          une('c', t > 5, () => h.crier!())
        }
        une('d', t > 7.6, () => this.amis(h, alma))
        une('e', t > 8.8, () => {
          alma.corps.faire('laver')
          h.corps.faire('content')
        })
      },
    }
  }

  /** Alma le guette, et il s'échappe en trois bonds. */
  private bonds(h: Habitant, alma: Habitant) {
    const une = this.fois()
    return {
      duree: 11,
      jouer: (t: number, dt: number) => {
        const n = Math.min(2, Math.floor(t / 3.1))
        const u = t - n * 3.1
        if (t > 9.3) return une('fin', true, () => this.amis(h, alma))
        une(`guet${n}`, true, () => {
          h.corps.faire('assise')
          alma.corps.faire('guetter')
        })
        une(`saut${n}`, u > 1.5, () => {
          h.corps.faire('')
          this.fuir(h, alma, 2.1, 1.9)
          alma.corps.faire('attraper')
          jouerSon('elan')
        })
        // Trois bonds bien hauts, tant qu'il avance.
        h.hausse = u > 1.5 && !h.marcheur.arrive ? abs(sin(((u - 1.5) / 0.42) * PI)) * 0.34 : 0
        if (h.marcheur.arrive) h.regarderVers(alma, dt)
        une(`suit${n}`, u > 2.2, () => {
          alma.corps.faire('')
          this.courir(alma, this.pres(h.marcheur, 0.9, alma.marcheur), 1.6)
        })
        if (alma.marcheur.arrive) alma.regarderVers(h, dt)
      },
    }
  }

  /** Alma le renifle, et il file se cacher ; elle le retrouve. */
  private cachette(h: Habitant, alma: Habitant) {
    const une = this.fois()
    return {
      duree: 12,
      jouer: (t: number, dt: number) => {
        une('sent', true, () => {
          alma.corps.faire('sentir')
          this.courir(alma, this.pres(h.marcheur, 0.5, alma.marcheur), 0.7)
        })
        une('file', t > 2.4, () => {
          h.crier!()
          h.corps.faire('')
          this.fuir(h, alma, 2.6, 2)
          alma.corps.faire('assise')
        })
        if (t > 2.6 && t < 8.4 && h.marcheur.arrive) h.corps.faire('cachee')
        une('cherche', t > 5, () => {
          alma.corps.faire('')
          jouerSon('miaou')
          this.courir(alma, this.pres(h.marcheur, 0.55, alma.marcheur), 0.8)
        })
        if (t > 6 && t < 8.4 && alma.marcheur.arrive) alma.corps.faire('sentir')
        une('trouve', t > 8.4, () => {
          this.amis(h, alma)
          h.corps.faire('content')
          h.crier!()
        })
        if (alma.marcheur.arrive) alma.regarderVers(h, dt)
        if (t > 8.4) h.regarderVers(alma, dt)
      },
    }
  }

  /** Ils se courent après, chacun son tour. */
  private chat(h: Habitant, alma: Habitant) {
    const une = this.fois()
    let refaire = 0
    return {
      duree: 12,
      jouer: (t: number, dt: number) => {
        if (t > 10) {
          h.regarderVers(alma, dt)
          alma.regarderVers(h, dt)
          return une('fin', true, () => this.amis(h, alma))
        }
        const [devant, derriere] = t < 5 ? [h, alma] : [alma, h]
        une(t < 5 ? 'a' : 'b', true, () => {
          for (const q of [h, alma]) q.corps.faire('')
          if (t < 5) jouerSon('miaou')
          else h.crier!()
          this.fuir(devant, derriere, 2, 2)
        })
        if (devant.marcheur.arrive) {
          const p = [0, 0, 0, 0].map(() => pointAuHasard(this.f.joueur, 2)).sort((a, b) => loin(b, derriere) - loin(a, derriere))[0]
          this.courir(devant, p, 2)
        }
        if ((refaire -= dt) <= 0) {
          refaire = 0.3
          if (loin(devant, derriere) > 0.6) this.courir(derriere, devant.marcheur, 1.85)
        }
      },
    }
  }

  /** Alma le touche, ça pique, elle saute en arrière. */
  private pique(h: Habitant, alma: Habitant) {
    const une = this.fois()
    let [de, a] = [{ x: 0, z: 0 }, { x: 0, z: 0 }]
    return {
      duree: 11,
      jouer: (t: number, dt: number) => {
        alma.regarderVers(h, dt)
        if (t < 1 || t > 7) h.regarderVers(alma, dt)
        une('boule', t > 0.7, () => h.corps.faire('cachee'))
        une('vient', t > 1, () => {
          alma.corps.faire('sentir')
          this.courir(alma, this.pres(h.marcheur, 0.46, alma.marcheur), 0.7)
        })
        une('touche', t > 3, () => {
          alma.marcheur.arreter()
          alma.corps.faire('clavier')
        })
        une('aie', t > 4, () => {
          jouerSon('miaou')
          jouerSon('elan')
          this.signer(alma, 'etoile', 3)
          alma.corps.faire('grosdos')
          de = { x: alma.marcheur.x, z: alma.marcheur.z }
          a = this.pres(h.marcheur, 1.35, alma.marcheur)
        })
        if (t > 4 && t < 4.5) {
          const k = (t - 4) / 0.5
          alma.marcheur.x = de.x + (a.x - de.x) * k
          alma.marcheur.z = de.z + (a.z - de.z) * k
          alma.hausse = sin(k * PI) * 0.45
        } else alma.hausse = 0
        une('leche', t > 5.6, () => alma.corps.faire('laver'))
        une('sort', t > 7, () => {
          h.corps.faire('content')
          h.crier!()
        })
        une('fin', t > 8.6, () => this.amis(h, alma))
      },
    }
  }

  /** Il rentre dans sa carapace, et Alma toque dessus. */
  private toctoc(h: Habitant, alma: Habitant) {
    const une = this.fois()
    return {
      duree: 11.5,
      jouer: (t: number, dt: number) => {
        if (alma.marcheur.arrive) alma.regarderVers(h, dt)
        une('rentre', t > 0.6, () => h.corps.faire('cachee'))
        une('vient', t > 1, () => {
          alma.corps.faire('sentir')
          this.courir(alma, this.pres(h.marcheur, 0.55, alma.marcheur), 0.8)
        })
        for (const [i, debut] of [2.8, 5.6].entries()) {
          une(`toque${i}`, t > debut, () => alma.corps.faire('clavier'))
          for (const k of [0, 1, 2]) une(`toc${i}${k}`, t > debut + 0.3 + k * 0.4, () => {
            jouerSon('tape')
            this.signer(h, 'etoile')
          })
          une(`attend${i}`, t > debut + 1.5, () => alma.corps.faire('assise'))
        }
        une('sort', t > 8, () => {
          h.corps.faire('saluer')
          h.crier!()
        })
        une('fin', t > 9, () => this.amis(h, alma))
      },
    }
  }

  /** Alma lui court après, il s'envole et se perche sur la tête de l'enfant. */
  private envol(h: Habitant, alma: Habitant) {
    const une = this.fois()
    const { f } = this
    let depart: Vector3 | null = null
    let refaire = 0
    return {
      duree: 13,
      jouer: (t: number, dt: number) => {
        const e = f.pantin.groupe.position
        const haut = e.y + f.pantin.hauteur - 0.03
        if (t < 4) {
          une('part', true, () => {
            h.corps.faire('')
            alma.corps.faire('')
            h.crier!()
          })
          if (h.marcheur.arrive) this.courir(h, pointAuHasard(f.joueur, 2), 1.8)
          if ((refaire -= dt) <= 0) {
            refaire = 0.3
            this.courir(alma, h.marcheur, 1.7)
          }
          return
        }
        depart ??= h.corps.groupe.position.clone()
        une('monte', true, () => {
          h.marcheur.arreter()
          h.marcheur.elan = 1
          h.etat = 'mene'
        })
        const g = h.corps.groupe
        const k = Math.min(1, (t - 4) / 0.9)
        if (t < 11.6) {
          h.marcheur.elan = k < 1 ? 1 : 0
          g.position.lerpVectors(depart, new Vector3(e.x, haut, e.z), k * k * (3 - 2 * k))
          g.rotation.y += atan2(sin(f.pantin.groupe.rotation.y - g.rotation.y), cos(f.pantin.groupe.rotation.y - g.rotation.y)) * Math.min(1, dt * 6)
          une('perche', k >= 1, () => {
            h.corps.faire('saluer')
            h.crier!()
            alma.corps.faire('guetter')
            this.courir(alma, this.pres(f.joueur, 0.9, alma.marcheur), 1)
          })
          une('boude', t > 8, () => alma.corps.faire('assise'))
          if (alma.marcheur.arrive) alma.regarderVers(f.joueur, dt)
          return
        }
        une('descend', true, () => {
          const p = this.pres(f.joueur, 0.95)
          depart = g.position.clone()
          Object.assign(h.marcheur, { x: p.x, z: p.z, elan: 1 })
        })
        const q = Math.min(1, (t - 11.6) / 1)
        g.position.lerpVectors(depart, new Vector3(h.marcheur.x, 0, h.marcheur.z), q)
      },
      finir: () => {
        // Interrompu là-haut : il se pose à côté de l'enfant.
        if (h.etat !== 'mene') return
        const p = this.pres(f.joueur, 0.95)
        h.poser(p)
      },
    }
  }

  // ---------- Il fait peur ----------
  private effrayer(dt: number) {
    const { f, habitant: a } = this
    const peureux = PEURS[this.bete!.id]
    if (!a || !peureux) return
    for (const [h, t] of this.remis) this.remis.set(h, t - dt)
    for (const id of peureux) {
      const h = f.membre(id)
      if ((this.remis.get(h) ?? 0) > 0 || h.dort || f.scene2?.membres.includes(h) || f.attendu(h) || h.activite?.id === 'repas' || h.lieu === 'dansPiscine' || h.etat === 'mene' || h.etat === 'descend') continue
      if (loin(a, h) > 2.3 || pieceEn(a.x, a.z) !== pieceEn(h.x, h.z)) continue
      if (f.occupe?.h === h) {
        // Avec l'enfant, on se retient : quelques gouttes, c'est tout.
        if (Math.random() < dt * 0.8) this.signer(h, 'goutte')
        continue
      }
      this.remis.set(h, 35 + Math.random() * 25)
      if (id === 'alma') jouerSon('miaou')
      else jouerSursaut(id === 'papa' ? 0.75 : 1.1)
      this.signer(h, 'goutte', 2)
      h.commencer(FUITE, null, 6)
      this.sauve.push({ h, t: 0, parti: false })
    }
    this.sauve = this.sauve.filter((s) => {
      const { h } = s
      if (h.activite !== FUITE) return false
      if (h.etat !== 'fait') return h.etat === 'descend' || h.etat === 'monte'
      s.t += dt
      h.corps.faire(h.genre === 'chat' ? (s.t < 0.6 || h.marcheur.arrive ? 'grosdos' : '') : 'peur')
      // Un petit saut sur place, puis il se sauve.
      h.hausse = s.t < 0.35 ? sin((s.t / 0.35) * PI) * 0.22 : 0
      if (s.t < 0.6) h.regarderVers(a, dt)
      else if (!s.parti) {
        s.parti = true
        this.fuir(h, a, 2.8, h.genre === 'chat' ? 2.4 : 1.9)
      } else if (h.marcheur.arrive) h.regarderVers(a, dt)
      if (Math.random() < dt * 2) this.signer(h, 'goutte')
      return true
    })
  }

  liberer() {
    this.oublier()
    this.bete?.liberer()
  }
}
