import { ACCES, EPAISSEUR, MEUBLES, MURS, PIECES, PLACARDS, type Rect } from './plan'

/*
 * Où l'on peut marcher. Aucun dessin ici : seulement des rectangles et des ronds à contourner, et la recherche du chemin.
 * L'enfant glisse le long des obstacles, passe par les portes et ne reste jamais coincé.
 */

export interface Point {
  x: number
  z: number
}

/** La place que prend un personnage autour de son milieu. */
export const RAYON = 0.3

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
const RECTS: Rect[] = [...MURS_PLEINS, ...PLACARDS.map((p) => p.zone), ...OBSTACLES.filter((m) => !m.rond).map((m) => m.zone)]
const RONDS = OBSTACLES.filter((m) => m.rond).map(({ zone: [x0, z0, x1, z1] }) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: (x1 - x0) / 2 }))

/** Écarte un point des obstacles : c'est ce qui fait glisser le long des murs. */
function ecarter(p: Point): Point {
  let { x, z } = p
  for (let tour = 0; tour < 4; tour++) {
    let touche = false
    for (const [x0, z0, x1, z1] of RECTS) {
      const [px, pz] = [Math.max(x0, Math.min(x, x1)), Math.max(z0, Math.min(z, z1))]
      const [dx, dz] = [x - px, z - pz]
      const d = Math.hypot(dx, dz)
      if (d >= RAYON) continue
      touche = true
      if (d > 1e-6) {
        x = px + (dx / d) * (RAYON + 1e-4)
        z = pz + (dz / d) * (RAYON + 1e-4)
        continue
      }
      // Le point est dans le meuble : il ressort par le côté le plus proche.
      const sorties = [x - x0, x1 - x, z - z0, z1 - z]
      const k = sorties.indexOf(Math.min(...sorties))
      if (k === 0) x = x0 - RAYON - 1e-4
      else if (k === 1) x = x1 + RAYON + 1e-4
      else if (k === 2) z = z0 - RAYON - 1e-4
      else z = z1 + RAYON + 1e-4
    }
    for (const c of RONDS) {
      const [dx, dz] = [x - c.x, z - c.z]
      const d = Math.hypot(dx, dz) || 1e-6
      const mini = c.r + RAYON
      if (d >= mini) continue
      touche = true
      x = c.x + (dx / d) * (mini + 1e-4)
      z = c.z + (dz / d) * (mini + 1e-4)
    }
    if (!touche) break
  }
  return { x, z }
}

export function estLibre(x: number, z: number, marge = RAYON): boolean {
  if (!PIECES.some((p) => p.zones.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1))) return false
  for (const [x0, z0, x1, z1] of RECTS) {
    if (Math.hypot(x - Math.max(x0, Math.min(x, x1)), z - Math.max(z0, Math.min(z, z1))) < marge) return false
  }
  return RONDS.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + marge)
}

// ---------- Le quadrillage du sol, pour trouver un chemin ----------
const CASE = 0.2
const COLONNES = Math.ceil(14 / CASE)
const LIGNES = Math.ceil(22.3 / CASE)
const centre = (i: number): Point => ({ x: ((i % COLONNES) + 0.5) * CASE, z: (Math.floor(i / COLONNES) + 0.5) * CASE })
const LIBRES = Array.from({ length: COLONNES * LIGNES }, (_, i) => {
  const { x, z } = centre(i)
  return estLibre(x, z)
})

/** La case où l'on peut marcher la plus proche d'un point. */
function caseProche(p: Point): number {
  const c = Math.max(0, Math.min(COLONNES - 1, Math.floor(p.x / CASE)))
  const l = Math.max(0, Math.min(LIGNES - 1, Math.floor(p.z / CASE)))
  if (LIBRES[l * COLONNES + c]) return l * COLONNES + c
  let [mieux, distance] = [0, Infinity]
  for (let i = 0; i < LIBRES.length; i++) {
    if (!LIBRES[i]) continue
    const q = centre(i)
    const d = Math.hypot(q.x - p.x, q.z - p.z)
    if (d < distance) [mieux, distance] = [i, d]
  }
  return mieux
}

/** Peut-on aller tout droit de `a` à `b` ? */
export function toutDroit(a: Point, b: Point): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const pas = Math.ceil(d / 0.07)
  for (let i = 1; i <= pas; i++) {
    const k = i / pas
    if (!estLibre(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, RAYON - 0.02)) return false
  }
  return true
}

const VOISINS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

/** Le chemin le plus court de `de` à `vers`, en quelques points de passage. Vide si l'on y est déjà. */
export function chemin(de: Point, vers: Point): Point[] {
  const but = estLibre(vers.x, vers.z) ? vers : centre(caseProche(vers))
  if (toutDroit(de, but)) return [but]
  const [depart, arrivee] = [caseProche(de), caseProche(but)]
  const cout = new Float32Array(LIBRES.length).fill(Infinity)
  const avant = new Int32Array(LIBRES.length).fill(-1)
  const fin = centre(arrivee)
  const reste = (i: number) => Math.hypot(centre(i).x - fin.x, centre(i).z - fin.z)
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
    const [c, l] = [i % COLONNES, Math.floor(i / COLONNES)]
    for (const [dc, dl] of VOISINS) {
      const [nc, nl] = [c + dc, l + dl]
      if (nc < 0 || nl < 0 || nc >= COLONNES || nl >= LIGNES) continue
      const j = nl * COLONNES + nc
      if (!LIBRES[j] || (dc && dl && (!LIBRES[l * COLONNES + nc] || !LIBRES[nl * COLONNES + c]))) continue
      const n = cout[i] + CASE * (dc && dl ? Math.SQRT2 : 1)
      if (n >= cout[j] - 1e-4) continue
      cout[j] = n
      avant[j] = i
      ajouter([n + reste(j), j])
    }
  }
  if (avant[arrivee] < 0) return []
  const cases: Point[] = [but]
  for (let i = arrivee; i >= 0; i = avant[i]) cases.unshift(centre(i))
  // On coupe les virages inutiles.
  const etapes: Point[] = []
  let ici = de
  for (let i = 0; i < cases.length; ) {
    let j = cases.length - 1
    while (j > i && !toutDroit(ici, cases[j])) j--
    etapes.push(cases[j])
    ici = cases[j]
    i = j + 1
  }
  return etapes
}

export const longueur = (de: Point, etapes: Point[]): number =>
  etapes.reduce(([total, p], q): [number, Point] => [total + Math.hypot(q.x - p.x, q.z - p.z), q], [0, de] as [number, Point])[0]

/** Le dernier point libre en allant tout droit vers `b` : on s'arrête au pied du mur. */
function jusquAuMur(a: Point, b: Point): Point {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  let dernier = a
  for (let k = 0.1; k <= d; k += 0.1) {
    const q = { x: a.x + ((b.x - a.x) * k) / d, z: a.z + ((b.z - a.z) * k) / d }
    if (!estLibre(q.x, q.z)) break
    dernier = q
  }
  return dernier
}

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

  constructor(p: Point, angle = 0) {
    this.x = p.x
    this.z = p.z
    this.angle = angle
  }

  get arrive() {
    return !this.etapes.length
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
    const trajet = chemin(this, but)
    const long = longueur(this, trajet) > direct * 2 + 2.5
    if (long && this.bloque >= 0.45) this.detour = true
    if (long && !this.detour) {
      const mur = jusquAuMur(this, but)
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
      const p = ecarter({ x: this.x + (dx / d) * pas, z: this.z + (dz / d) * pas })
      this.x = p.x
      this.z = p.z
      const voulu = Math.atan2(dx, dz)
      const ecart = Math.atan2(Math.sin(voulu - this.angle), Math.cos(voulu - this.angle))
      this.angle += ecart * Math.min(1, dt * 11)
    }
    if (Math.hypot(cible.x - this.x, cible.z - this.z) < 0.06) {
      this.etapes.shift()
      if (!this.etapes.length) this.detour = false
    }
  }
}

/** Un endroit libre au hasard, pas trop loin (pour se promener ou lancer une balle). */
export function pointAuHasard(p: Point, rayon: number): Point {
  for (let i = 0; i < 40; i++) {
    const [a, r] = [Math.random() * Math.PI * 2, rayon * (0.4 + Math.random() * 0.6)]
    const q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }
    if (estLibre(q.x, q.z)) return q
  }
  return { x: p.x, z: p.z }
}
