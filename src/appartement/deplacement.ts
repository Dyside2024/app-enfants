import { ACCES, EPAISSEUR, MEUBLES, MURS, PIECES, PLACARDS, type Rect } from './plan'

/*
 * Où l'on peut marcher. Aucun dessin ici : seulement des rectangles et des ronds à contourner, et la recherche du chemin.
 * L'enfant glisse le long des obstacles, passe par les portes et ne reste jamais coincé.
 * `Terrain` marche pour n'importe quel lieu (l'école, le parc et le poney-club s'en servent) ; `CHEZ_NOUS` est l'appartement.
 */

export interface Point {
  x: number
  z: number
}

/** La place que prend un personnage autour de son milieu. */
export const RAYON = 0.3

export interface Rond {
  x: number
  z: number
  r: number
}

/** Le rangement des obstacles : pour chaque carré du sol, ceux qui peuvent gêner. Chercher un chemin ne fige plus l'image. */
const CARRE = 1
/** Au-delà de cette marge, on regarde tous les obstacles. */
const LOIN = 0.75
/** Moins de cases que cela, coupées du reste : un recoin entre deux meubles, pas une pièce. */
const RECOIN = 20

const VOISINS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

const touche = ([x0, z0, x1, z1]: Rect, x: number, z: number, marge: number) => {
  const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0
  const dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0
  return dx * dx + dz * dz < marge * marge
}

/** Un lieu où l'on marche : ses zones, ce qui gêne, et comment aller d'un point à un autre. */
export class Terrain {
  private zones: Rect[]
  private rects: Rect[]
  private ronds: Rond[]
  private rayon: number
  // Le quadrillage du sol, pour trouver un chemin.
  private maille: number
  private colonnes: number
  private lignes: number
  private libres: boolean[]
  /** Le morceau de sol de chaque case (-1 : occupée), et la taille de chaque morceau. */
  private morceaux: Int32Array
  private tailles: number[] = []
  private large: number
  private rangees: { rects: Rect[]; ronds: Rond[] }[]
  /** Ce qui bouge et que l'on contourne aussi (les voitures de la rue), remis à jour à chaque image. */
  mobiles: Rect[] = []

  /** `rayon` : la place que prend celui qui marche (plus grande pour un poney). */
  constructor(zones: Rect[], rects: Rect[], ronds: Rond[], maille = 0.2, rayon = RAYON) {
    this.zones = zones
    this.rects = rects
    this.ronds = ronds
    this.maille = maille
    this.rayon = rayon
    this.colonnes = Math.ceil(Math.max(...zones.map((z) => z[2])) / maille)
    this.lignes = Math.ceil(Math.max(...zones.map((z) => z[3])) / maille)
    this.large = Math.ceil((this.colonnes * maille) / CARRE) + 1
    this.rangees = Array.from({ length: this.large * (Math.ceil((this.lignes * maille) / CARRE) + 1) }, (_, i) => {
      const [x, z] = [(i % this.large) * CARRE, Math.floor(i / this.large) * CARRE]
      const pres = (x0: number, z0: number, x1: number, z1: number) => x0 < x + CARRE + LOIN && x1 > x - LOIN && z0 < z + CARRE + LOIN && z1 > z - LOIN
      return { rects: rects.filter((q) => pres(...q)), ronds: ronds.filter((c) => pres(c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r)) }
    })
    this.libres = Array.from({ length: this.colonnes * this.lignes }, (_, i) => {
      const { x, z } = this.centre(i)
      return this.estLibre(x, z)
    })
    this.morceaux = this.decouper()
  }

  private decouper(): Int32Array {
    const r = new Int32Array(this.libres.length).fill(-1)
    for (let s = 0; s < r.length; s++) {
      if (!this.libres[s] || r[s] >= 0) continue
      const n = this.tailles.length
      const file = [s]
      r[s] = n
      for (let k = 0; k < file.length; k++) {
        const [c, l] = [file[k] % this.colonnes, Math.floor(file[k] / this.colonnes)]
        for (const [dc, dl] of VOISINS.slice(0, 4)) {
          const j = (l + dl) * this.colonnes + c + dc
          if (c + dc < 0 || l + dl < 0 || c + dc >= this.colonnes || l + dl >= this.lignes || !this.libres[j] || r[j] >= 0) continue
          r[j] = n
          file.push(j)
        }
      }
      this.tailles.push(file.length)
    }
    return r
  }

  private centre(i: number): Point {
    return { x: ((i % this.colonnes) + 0.5) * this.maille, z: (Math.floor(i / this.colonnes) + 0.5) * this.maille }
  }

  /** Écarte un point des obstacles : c'est ce qui fait glisser le long des murs. */
  ecarter(p: Point): Point {
    const { rayon } = this
    let { x, z } = p
    for (let tour = 0; tour < 4; tour++) {
      let touche = false
      for (const [x0, z0, x1, z1] of this.mobiles.length ? [...this.rects, ...this.mobiles] : this.rects) {
        const [px, pz] = [Math.max(x0, Math.min(x, x1)), Math.max(z0, Math.min(z, z1))]
        const [dx, dz] = [x - px, z - pz]
        const d = Math.hypot(dx, dz)
        if (d >= rayon) continue
        touche = true
        if (d > 1e-6) {
          x = px + (dx / d) * (rayon + 1e-4)
          z = pz + (dz / d) * (rayon + 1e-4)
          continue
        }
        // Le point est dans le meuble : il ressort par le côté le plus proche.
        const sorties = [x - x0, x1 - x, z - z0, z1 - z]
        const k = sorties.indexOf(Math.min(...sorties))
        if (k === 0) x = x0 - rayon - 1e-4
        else if (k === 1) x = x1 + rayon + 1e-4
        else if (k === 2) z = z0 - rayon - 1e-4
        else z = z1 + rayon + 1e-4
      }
      for (const c of this.ronds) {
        const [dx, dz] = [x - c.x, z - c.z]
        const d = Math.hypot(dx, dz) || 1e-6
        const mini = c.r + rayon
        if (d >= mini) continue
        touche = true
        x = c.x + (dx / d) * (mini + 1e-4)
        z = c.z + (dz / d) * (mini + 1e-4)
      }
      if (!touche) break
    }
    return { x, z }
  }

  estLibre(x: number, z: number, marge = this.rayon): boolean {
    let dedans = false
    for (const [x0, z0, x1, z1] of this.zones) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue
      dedans = true
      break
    }
    if (!dedans) return false
    const pres = marge <= LOIN ? this.rangees[Math.floor(z / CARRE) * this.large + Math.floor(x / CARRE)] : undefined
    const rects = pres?.rects ?? this.rects
    const ronds = pres?.ronds ?? this.ronds
    for (const q of rects) if (touche(q, x, z, marge)) return false
    for (const c of ronds) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + marge) ** 2) return false
    return this.passe(x, z, marge)
  }

  /** Rien qui bouge à cet endroit ? */
  private passe(x: number, z: number, marge: number): boolean {
    for (const q of this.mobiles) if (touche(q, x, z, marge)) return false
    return true
  }

  /** Les cases où se trouve quelque chose qui bouge. */
  private prises(): Uint8Array | null {
    if (!this.mobiles.length) return null
    const r = new Uint8Array(this.libres.length)
    const { maille, colonnes, lignes, rayon } = this
    for (const q of this.mobiles) {
      const [c0, l0, c1, l1] = q.map((v, i) => Math.floor((v + (i < 2 ? -rayon : rayon)) / maille))
      for (let l = Math.max(0, l0); l <= Math.min(lignes - 1, l1); l++)
        for (let c = Math.max(0, c0); c <= Math.min(colonnes - 1, c1); c++) if (touche(q, (c + 0.5) * maille, (l + 0.5) * maille, rayon)) r[l * colonnes + c] = 1
    }
    return r
  }

  /** La case où l'on peut marcher la plus proche d'un point ; `morceau` : seulement dans ce morceau de sol. */
  private caseProche(p: Point, morceau = -1): number {
    const bonne = (i: number) => this.libres[i] && (morceau < 0 || this.morceaux[i] === morceau)
    const c = Math.max(0, Math.min(this.colonnes - 1, Math.floor(p.x / this.maille)))
    const l = Math.max(0, Math.min(this.lignes - 1, Math.floor(p.z / this.maille)))
    if (bonne(l * this.colonnes + c)) return l * this.colonnes + c
    let [mieux, distance] = [0, Infinity]
    for (let i = 0; i < this.libres.length; i++) {
      if (!bonne(i)) continue
      const q = this.centre(i)
      const d = Math.hypot(q.x - p.x, q.z - p.z)
      if (d < distance) [mieux, distance] = [i, d]
    }
    return mieux
  }

  /** Peut-on aller tout droit de `a` à `b` ? */
  toutDroit(a: Point, b: Point): boolean {
    const d = Math.hypot(b.x - a.x, b.z - a.z)
    const pas = Math.ceil(d / 0.07)
    // D'abord de loin en loin : un mur se trouve tout de suite.
    for (const saut of [8, 1])
      for (let i = saut; i <= pas; i += saut) {
        const k = i / pas
        if (!this.estLibre(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, this.rayon - 0.02)) return false
      }
    return true
  }

  /** Le chemin le plus court de `de` à `vers`, en quelques points de passage. Vide si l'on y est déjà. */
  chemin(de: Point, vers: Point): Point[] {
    if (this.estLibre(vers.x, vers.z) && this.toutDroit(de, vers)) return [vers]
    // Dans un recoin, on en sort d'abord : le quadrillage n'y voit aucun passage. Et si le but est coupé d'ici, on va au plus près.
    let depart = this.caseProche(de)
    let ici = this.morceaux[depart]
    if (this.tailles[ici] < RECOIN) {
      ici = this.tailles.indexOf(Math.max(...this.tailles))
      depart = this.caseProche(de, ici)
    }
    const libre = this.estLibre(vers.x, vers.z) && this.morceaux[this.caseProche(vers)] === ici
    const but = libre ? vers : this.centre(this.caseProche(vers, ici))
    if (this.toutDroit(de, but)) return [but]
    const arrivee = this.caseProche(but, ici)
    const cout = new Float32Array(this.libres.length).fill(Infinity)
    const avant = new Int32Array(this.libres.length).fill(-1)
    const fin = this.centre(arrivee)
    const pris = this.prises()
    const { maille } = this
    const reste = (i: number) => {
      const [x, z] = [((i % this.colonnes) + 0.5) * maille - fin.x, (Math.floor(i / this.colonnes) + 0.5) * maille - fin.z]
      return Math.sqrt(x * x + z * z)
    }
    // Un tas trié : la case la plus prometteuse toujours en premier.
    const tas: [number, number][] = [[reste(depart), depart]]
    const ajouter = (e: [number, number]) => {
      let i = tas.push(e) - 1
      while (i > 0) {
        const p = (i - 1) >> 1
        if (tas[p][0] <= tas[i][0]) break
        ;[tas[p], tas[i]] = [tas[i], tas[p]]
        i = p
      }
    }
    const retirer = (): [number, number] => {
      const tete = tas[0]
      const dernier = tas.pop()!
      if (tas.length) {
        tas[0] = dernier
        for (let i = 0; ; ) {
          let j = i * 2 + 1
          if (j >= tas.length) break
          if (j + 1 < tas.length && tas[j + 1][0] < tas[j][0]) j++
          if (tas[i][0] <= tas[j][0]) break
          ;[tas[i], tas[j]] = [tas[j], tas[i]]
          i = j
        }
      }
      return tete
    }
    cout[depart] = 0
    while (tas.length) {
      const [estime, i] = retirer()
      if (i === arrivee) break
      if (estime > cout[i] + reste(i) + 1e-3) continue
      const [c, l] = [i % this.colonnes, Math.floor(i / this.colonnes)]
      for (const [dc, dl] of VOISINS) {
        const [nc, nl] = [c + dc, l + dl]
        if (nc < 0 || nl < 0 || nc >= this.colonnes || nl >= this.lignes) continue
        const j = nl * this.colonnes + nc
        if (!this.libres[j] || pris?.[j] || (dc && dl && (!this.libres[l * this.colonnes + nc] || !this.libres[nl * this.colonnes + c]))) continue
        const n = cout[i] + this.maille * (dc && dl ? Math.SQRT2 : 1)
        if (n >= cout[j] - 1e-4) continue
        cout[j] = n
        avant[j] = i
        ajouter([n + reste(j), j])
      }
    }
    if (avant[arrivee] < 0) return []
    const cases: Point[] = [but]
    for (let i = arrivee; i >= 0; i = avant[i]) cases.unshift(this.centre(i))
    // On coupe les virages inutiles.
    const etapes: Point[] = []
    let place = de
    for (let i = 0; i < cases.length; ) {
      let j = cases.length - 1
      while (j > i && !this.toutDroit(place, cases[j])) j--
      etapes.push(cases[j])
      place = cases[j]
      i = j + 1
    }
    return etapes
  }

  /** Le dernier point libre en allant tout droit vers `b` : on s'arrête au pied du mur. */
  jusquAuMur(a: Point, b: Point): Point {
    const d = Math.hypot(b.x - a.x, b.z - a.z)
    let dernier = a
    for (let k = 0.1; k <= d; k += 0.1) {
      const q = { x: a.x + ((b.x - a.x) * k) / d, z: a.z + ((b.z - a.z) * k) / d }
      if (!this.estLibre(q.x, q.z)) break
      dernier = q
    }
    return dernier
  }

  /** Un endroit libre au hasard, pas trop loin (pour se promener ou lancer une balle). */
  pointAuHasard(p: Point, rayon: number): Point {
    for (let i = 0; i < 40; i++) {
      const [a, r] = [Math.random() * Math.PI * 2, rayon * (0.4 + Math.random() * 0.6)]
      const q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }
      if (this.estLibre(q.x, q.z)) return q
    }
    return { x: p.x, z: p.z }
  }
}

const MURS_PLEINS: Rect[] = MURS.flatMap((mur) => {
  const e = EPAISSEUR / 2
  const bouts: [number, number][] = []
  let debut = mur.de - e
  for (const t of mur.trous ?? []) {
    if (t.sorte === 'fenetre' || t.sorte === 'fermee') continue
    bouts.push([debut, t.de])
    debut = t.a
  }
  bouts.push([debut, mur.a + e])
  return bouts.map(([de, a]): Rect => (mur.sens === 'couche' ? [de, mur.en - e, a, mur.en + e] : [mur.en - e, de, mur.en + e, a]))
})
const OBSTACLES = [...MEUBLES, ...ACCES.map((a) => a.meuble)].filter((m) => !m.libre)
/** L'appartement. */
export const CHEZ_NOUS = new Terrain(
  PIECES.flatMap((p) => p.zones),
  [...MURS_PLEINS, ...PLACARDS.map((p) => p.zone), ...OBSTACLES.filter((m) => !m.rond).map((m) => m.zone)],
  OBSTACLES.filter((m) => m.rond).map(({ zone: [x0, z0, x1, z1] }) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: (x1 - x0) / 2 })),
)
export const estLibre = (x: number, z: number, marge?: number): boolean => CHEZ_NOUS.estLibre(x, z, marge)
export const toutDroit = (a: Point, b: Point): boolean => CHEZ_NOUS.toutDroit(a, b)
export const pointAuHasard = (p: Point, rayon: number): Point => CHEZ_NOUS.pointAuHasard(p, rayon)

export const longueur = (de: Point, etapes: Point[]): number =>
  etapes.reduce(([total, p], q): [number, Point] => [total + Math.hypot(q.x - p.x, q.z - p.z), q], [0, de] as [number, Point])[0]

/** Un personnage qui marche vers un but, en contournant tout. Sert aussi à Papa, Maman et Alma. */
export class Marcheur {
  x: number
  z: number
  /** Direction du regard, en radians (0 = vers la caméra). */
  angle: number
  /** De 0 (arrêté) à 1 (à pleine vitesse). */
  elan = 0
  private etapes: Point[] = []
  private but: Point | null = null
  private bloque = 0
  /** Il fait un long détour : on ne le fait pas hésiter en route. */
  private detour = false
  /** Depuis quand il pousse contre quelque chose qui a bougé. */
  private pousse = 0

  private terrain: Terrain

  constructor(p: Point, angle = 0, terrain = CHEZ_NOUS) {
    this.terrain = terrain
    this.x = p.x
    this.z = p.z
    this.angle = angle
  }

  get arrive() {
    return !this.etapes.length
  }

  /** Change de terrain (à pied, puis à poney). */
  sur(terrain: Terrain) {
    this.terrain = terrain
    this.arreter()
  }

  /** Nouveau but. Un très long détour (derrière un mur) attend un peu : l'enfant voulait peut-être juste s'approcher du mur.
   *  `franc` : sans hésiter (la famille sait où elle va). */
  aller(but: Point, franc = false) {
    if (franc) this.detour = true
    if (this.but && Math.hypot(but.x - this.but.x, but.z - this.but.z) < 0.12 && this.etapes.length) return
    this.but = but
    const direct = Math.hypot(but.x - this.x, but.z - this.z)
    if (direct < 0.2) {
      this.etapes = []
      return
    }
    const trajet = this.terrain.chemin(this, but)
    const long = longueur(this, trajet) > direct * 2 + 2.5
    if (long && this.bloque >= 0.45) this.detour = true
    if (long && !this.detour) {
      const mur = this.terrain.jusquAuMur(this, but)
      this.etapes = Math.hypot(mur.x - this.x, mur.z - this.z) > 0.15 ? [mur] : []
    } else {
      const fin = trajet.at(-1)
      this.etapes = fin && Math.hypot(fin.x - this.x, fin.z - this.z) > 0.12 ? trajet : []
    }
  }

  arreter() {
    this.etapes = []
    this.but = null
    this.bloque = 0
    this.detour = false
  }

  avancer(dt: number, vitesse: number) {
    // Arrivé au pied du mur mais le doigt montre toujours l'autre côté : on compte le temps d'attente.
    if (this.but && !this.etapes.length) this.bloque += dt
    else this.bloque = 0
    const cible = this.etapes[0]
    this.elan += ((cible ? 1 : 0) - this.elan) * Math.min(1, dt * 9)
    if (!cible) return
    const [dx, dz] = [cible.x - this.x, cible.z - this.z]
    const d = Math.hypot(dx, dz)
    const pas = Math.min(d, vitesse * Math.max(0.35, this.elan) * dt)
    if (d > 1e-4) {
      const p = this.terrain.ecarter({ x: this.x + (dx / d) * pas, z: this.z + (dz / d) * pas })
      const gagne = d - Math.hypot(cible.x - p.x, cible.z - p.z)
      this.pousse = this.terrain.mobiles.length && gagne < pas * 0.3 ? this.pousse + dt : 0
      this.x = p.x
      this.z = p.z
      const voulu = Math.atan2(dx, dz)
      const ecart = Math.atan2(Math.sin(voulu - this.angle), Math.cos(voulu - this.angle))
      this.angle += ecart * Math.min(1, dt * 11)
    }
    // Une voiture s'est mise en travers : on en fait le tour.
    if (this.pousse > 0.3 && this.but) {
      this.pousse = 0
      const autour = this.terrain.chemin(this, this.but)
      if (autour.length) this.etapes = autour
      return
    }
    if (Math.hypot(cible.x - this.x, cible.z - this.z) < 0.06) {
      this.etapes.shift()
      if (!this.etapes.length) this.detour = false
    }
  }
}
