import type { FruitVu, ObstacleVu, SorteObstacleSaut, TrampolineVu } from './scene3d/saut'
import type { PlateformeVue, RiviereVue, TresorVu } from './scene3d/plateformes'

/*
 * Le parcours du grand saut : il se fabrique au fur et à mesure, devant l'animal.
 * Il y a toujours un chemin facile au sol. Les plateformes sont un deuxième chemin, plus haut et plus riche
 * (fruits, cœur, étoile, toboggan) : la rater ne coûte rien, on retombe simplement au sol.
 * Toutes les distances sont en « hauteurs d'écran » (H).
 */

/** Vitesse au départ, gain pour chaque H parcouru, et vitesse la plus grande (H par seconde). */
export const VITESSE = { depart: 0.5, acceleration: 0.008, max: 2.1 }
/** Au bout de combien de H le parcours est le plus dur (obstacles rapprochés, souvent doubles) : 300 mètres. */
const PLEINE_DIFFICULTE = 100

export const IMPULSION = 1.65 // vitesse de départ d'un saut (H/s) : saut d'environ 0,32 H
export const GRAVITE = 4.2 // (H/s²) : environ 0,8 s en l'air
export const IMPULSION_TRAMPOLINE = 2.3
export const MILIEU_HEROS = 0.09 // hauteur du ventre de l'animal
const EN_L_AIR = (2 * IMPULSION) / GRAVITE

const MARCHE = 0.22 // hauteur entre deux plateformes : un seul saut suffit
const MARCHE_MAX = 3
const PREMIERES_PLATEFORMES = 4 // on les découvre vite (H)
const PREMIERE_RIVIERE = 12
const SORTES_FRUITS = 4

export function vitesseA(x: number): number {
  return Math.min(VITESSE.max, VITESSE.depart + VITESSE.acceleration * x)
}

/** De 0 (départ, facile) à 1 (très loin, difficile). */
function difficulteA(x: number): number {
  return Math.min(1, x / PLEINE_DIFFICULTE)
}

const OBSTACLES: { e: SorteObstacleSaut; taille: number }[] = [
  { e: 'rocher', taille: 0.11 },
  { e: 'cactus', taille: 0.13 },
  { e: 'buche', taille: 0.1 },
  { e: 'champignon', taille: 0.11 },
  { e: 'herisson', taille: 0.1 },
  { e: 'caisse', taille: 0.11 },
  { e: 'gluant', taille: 0.12 },
]

/** Place sur le parcours et taille en H ; largeur : 1 ou 2 objets côte à côte. */
export interface Obstacle extends ObstacleVu {
  passe: boolean
  depart: number // le gluant se promène autour de cette place
}

export interface Plateforme extends PlateformeVue {
  hauteur: number // hauteur de repos ; `y` bouge si elle monte et descend
  yAvant: number
}

/** Hauteur du dessus d'une plateforme à cet endroit (un toboggan descend). */
export function dessus(p: Plateforme, x: number, y = p.y): number {
  return y - p.pente * Math.max(0, Math.min(p.l, x - p.x))
}

/** Pose l'obstacle suivant. */
function obstacleSuivant(x: number): Obstacle {
  const o = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]
  const seul = o.e === 'gluant'
  const largeur = !seul && Math.random() < 0.35 * difficulteA(x) - 0.03 ? 2 : 1 // jamais de double au début
  return { x, depart: x, e: o.e, taille: o.taille, largeur, touche: false, passe: false, depuis: -1 }
}

/** Assez loin pour que l'enfant ait le temps de retomber et de ressauter. */
function ecartApres(o: Obstacle): number {
  // Temps en l'air + un temps pour réagir, à la vitesse du moment.
  const minimum = Math.max(1.6 - 0.6 * difficulteA(o.x), vitesseA(o.x) * (EN_L_AIR + 0.55) + 0.25)
  return minimum + Math.random() * 0.8 + (o.largeur - 1) * o.taille
}

export class Parcours {
  obstacles: Obstacle[] = []
  fruits: FruitVu[] = []
  trampolines: TrampolineVu[] = []
  plateformes: Plateforme[] = []
  rivieres: RiviereVue[] = []
  tresors: TresorVu[] = []
  private prochainX = 2.2 // où poser la suite (H)
  private plateformesVues = false
  private dernier = '' // pas deux fois de suite la même surprise

  /** Fabrique la suite jusqu'à `devant`, et oublie ce qui est loin derrière. */
  avancer(distance: number, devant: number) {
    while (this.prochainX < devant) this.poserSuite()
    const garder = <T extends { x: number; l?: number }>(liste: T[]) => liste.filter((o) => o.x + (o.l ?? 0) > distance - 2)
    if (this.obstacles[0]?.x < distance - 3) this.obstacles = garder(this.obstacles)
    if (this.fruits[0]?.x < distance - 3) this.fruits = garder(this.fruits)
    if (this.trampolines[0]?.x < distance - 3) this.trampolines = garder(this.trampolines)
    if (this.plateformes[0] && this.plateformes[0].x + this.plateformes[0].l < distance - 3) this.plateformes = garder(this.plateformes)
    if (this.rivieres[0]?.x < distance - 3) this.rivieres = garder(this.rivieres)
    if (this.tresors[0]?.x < distance - 3) this.tresors = garder(this.tresors)
  }

  private poserSuite() {
    const x = this.prochainX
    const hasard = Math.random()
    if (x > PREMIERES_PLATEFORMES && !this.plateformesVues) {
      this.plateformesVues = true
      this.poserEscalier(x, false)
    } else if (x > PREMIERES_PLATEFORMES && hasard < 0.3 && this.dernier !== 'escalier') this.poserEscalier(x, x > 9 && Math.random() < 0.35)
    else if (x > 7 && hasard < 0.4 && this.dernier !== 'trampoline') this.poserTrampoline(x)
    else if (x > PREMIERE_RIVIERE && hasard < 0.53 && this.dernier !== 'riviere') this.poserRiviere(x)
    else this.poserObstacle(x)
  }

  private unFruit = () => Math.floor(Math.random() * SORTES_FRUITS)

  /** Des fruits posés le long d'un saut qui part en `x`, avec cet élan : les suivre, c'est bien sauter. */
  private arche(x: number, elan: number, nombre: number, e: number, sol = 0) {
    const v = vitesseA(x)
    const duree = (2 * elan) / GRAVITE
    for (let i = 0; i < nombre; i++) {
      const t = duree * (0.2 + (0.6 * i) / Math.max(1, nombre - 1))
      this.fruits.push({ x: x + v * t, y: sol + elan * t - (GRAVITE * t * t) / 2 + MILIEU_HEROS, e, pris: false })
    }
  }

  private rangee(milieu: number, y: number, nombre: number, e: number, pente = 0) {
    for (let i = 0; i < nombre; i++) {
      const dx = (i - (nombre - 1) / 2) * 0.15
      this.fruits.push({ x: milieu + dx, y: y - pente * dx + MILIEU_HEROS, e, pris: false })
    }
  }

  private poserObstacle(x: number) {
    const e = this.unFruit()
    const v = vitesseA(x)
    const o = obstacleSuivant(x)
    this.dernier = 'obstacle'
    this.obstacles.push(o)
    // Les fruits passent juste au-dessus de l'obstacle : ils montrent quand sauter.
    const milieu = o.x + ((o.largeur - 1) * o.taille) / 2
    if (Math.random() < 0.6) this.arche(milieu - (v * EN_L_AIR) / 2, IMPULSION, 3 + Math.floor(Math.random() * 2), e)
    const ecart = ecartApres(o)
    // Parfois une rangée au sol, entre deux obstacles.
    if (Math.random() < 0.25) this.rangee(milieu + ecart / 2, 0, 3, (e + 1) % SORTES_FRUITS)
    this.prochainX += ecart
  }

  private poserTrampoline(x: number) {
    // Un trampoline, et une grande arche de fruits à attraper en vol.
    this.dernier = 'trampoline'
    this.trampolines.push({ x, depuis: -1 })
    this.arche(x, IMPULSION_TRAMPOLINE, 7, this.unFruit())
    this.prochainX += vitesseA(x) * ((2 * IMPULSION_TRAMPOLINE) / GRAVITE + 0.6) + 0.35 + Math.random() * 0.5
  }

  private poserRiviere(x: number) {
    // Elle se passe d'un seul saut, avec de la marge des deux côtés.
    const v = vitesseA(x)
    const l = Math.max(0.24, v * 0.34)
    this.dernier = 'riviere'
    this.rivieres.push({ x, l, depuis: -1 })
    this.arche(x + l / 2 - (v * EN_L_AIR) / 2, IMPULSION, 4, this.unFruit())
    this.prochainX += l + v * (EN_L_AIR + 0.55) + 0.4 + Math.random() * 0.6
  }

  private plateforme(x: number, l: number, hauteur: number, sorte: Plateforme['sorte'], pente = 0) {
    this.plateformes.push({ x, l, y: hauteur, yAvant: hauteur, hauteur, sorte, pente, depuis: -1 })
  }

  /** Une suite de plateformes à grimper ; au bout, un trésor, un toboggan ou une longue descente. */
  private poserEscalier(x: number, parTrampoline: boolean) {
    const v = vitesseA(x)
    const difficulte = difficulteA(x)
    const e = this.unFruit()
    this.dernier = 'escalier'
    let marche = 1
    let ici = x + v * 0.3
    const nombre = parTrampoline ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * (1.6 + 2 * difficulte))
    if (parTrampoline) {
      // Le trampoline envoie directement en haut.
      this.trampolines.push({ x, depuis: -1 })
      this.arche(x, IMPULSION_TRAMPOLINE, 5, e)
      marche = 2
      ici = x + v * 0.58
    }
    for (let i = 0; i < nombre; i++) {
      const y = marche * MARCHE
      const l = Math.max(0.6, v * (1.05 + Math.random() * 0.4))
      const sorte = i > 0 && Math.random() < 0.15 + 0.4 * difficulte ? (Math.random() < 0.5 ? 'mobile' : 'fragile') : 'fixe'
      this.plateforme(ici, l, y, sorte)
      if (sorte !== 'mobile') this.rangee(ici + l * 0.5, y, 3, (e + i) % SORTES_FRUITS)
      ici += l
      if (i === nombre - 1) break
      const suivante = i === 0 ? marche + 1 : marche + [1, 1, 0, -1][Math.floor(Math.random() * 4)]
      const monte = suivante > marche && suivante <= MARCHE_MAX
      if (monte) this.arche(ici - v * 0.2, IMPULSION, 2, (e + i) % SORTES_FRUITS, y)
      marche = Math.max(1, Math.min(MARCHE_MAX, suivante))
      ici += v * (monte ? 0.1 : 0.22)
    }
    const fin = ici
    const haut = marche * MARCHE
    const bout = this.plateformes[this.plateformes.length - 1]
    if (Math.random() < 0.5 || !this.tresors.length) this.tresors.push({ x: fin - Math.min(0.2, bout.l * 0.2), y: haut + 0.15, e: Math.random() < 0.6 ? 'coeur' : 'etoile', pris: false })
    let arrivee = fin
    if (haut > MARCHE && Math.random() < 0.6) {
      const l = haut * 2.1 + v * 0.25
      if (bout.sorte !== 'fixe') Object.assign(bout, { sorte: 'fixe' })
      this.plateforme(fin, l, haut, 'toboggan', haut / l)
      this.rangee(fin + l / 2, haut / 2, 4, e, haut / l)
      arrivee = fin + l
    } else {
      // Une longue file de fruits qui descend doucement : on les attrape en planant.
      for (let k = 1; k <= 5; k++) this.fruits.push({ x: fin + v * k * 0.2, y: haut + 0.16 - k * 0.06 + MILIEU_HEROS, e, pris: false })
      arrivee = fin + v * 0.6
    }
    // Au sol, le chemin d'en bas continue, avec ses obstacles.
    let bas = x + v * (parTrampoline ? 1.6 : 1.3) + 0.3
    while (bas < fin - v * 0.6) {
      const o = obstacleSuivant(bas)
      this.obstacles.push(o)
      bas += ecartApres(o)
    }
    this.prochainX = Math.max(arrivee + v * 0.95 + 0.2, bas)
  }
}
