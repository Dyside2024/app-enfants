/*
 * Les règles du jeu « Les blocs », sans aucun dessin : la grille, les pièces, tourner, poser, effacer les lignes.
 * (Le dessin et les gestes sont dans Blocs.tsx.)
 */

/** Une grille : `null` = case vide, sinon la couleur du bloc posé. Première ligne = tout en haut. */
export type Grille = (string | null)[][]

export interface Piece {
  /** Les cases pleines, dans un carré de `cote` cases. */
  cases: [number, number][]
  cote: number
  couleur: string
  /** Place du carré dans la grille (colonne, ligne). */
  x: number
  y: number
}

const MODELES = {
  un: { couleur: '#f5b81c', dessin: ['#'] },
  deux: { couleur: '#2fb380', dessin: ['##', '..'] },
  trois: { couleur: '#3a8ee6', dessin: ['...', '###', '...'] },
  coin: { couleur: '#f0803c', dessin: ['#.', '##'] },
  carre: { couleur: '#f5b81c', dessin: ['##', '##'] },
  barre: { couleur: '#3ab7d8', dessin: ['....', '####', '....', '....'] },
  t: { couleur: '#8e6cef', dessin: ['.#.', '###', '...'] },
  l: { couleur: '#f0803c', dessin: ['..#', '###', '...'] },
  j: { couleur: '#3a6ee6', dessin: ['#..', '###', '...'] },
  s: { couleur: '#2fb380', dessin: ['.##', '##.', '...'] },
  z: { couleur: '#e8506a', dessin: ['##.', '.##', '...'] },
} as const

export type NomPiece = keyof typeof MODELES

export function creerGrille(colonnes: number, lignes: number): Grille {
  return Array.from({ length: lignes }, () => Array<string | null>(colonnes).fill(null))
}

/** Une pièce toute neuve, en haut au milieu. */
export function creerPiece(nom: NomPiece, colonnes: number): Piece {
  const { couleur, dessin } = MODELES[nom]
  const cases: [number, number][] = []
  dessin.forEach((ligne, y) => [...ligne].forEach((c, x) => c === '#' && cases.push([x, y])))
  const haut = Math.min(...cases.map(([, y]) => y))
  return { cases, cote: dessin.length, couleur, x: Math.floor((colonnes - dessin[0].length) / 2), y: -haut }
}

/** La pièce est-elle entièrement dans la grille, sur des cases vides ? (Dépasser en haut est permis.) */
export function tient(g: Grille, p: Piece): boolean {
  return p.cases.every(([cx, cy]) => {
    const x = p.x + cx
    const y = p.y + cy
    return x >= 0 && x < g[0].length && y < g.length && (y < 0 || !g[y][x])
  })
}

export function deplacer(g: Grille, p: Piece, dx: number, dy: number): Piece | null {
  const q = { ...p, x: p.x + dx, y: p.y + dy }
  return tient(g, q) ? q : null
}

/** Un quart de tour. Contre un mur, la pièce se décale un peu pour pouvoir tourner quand même. */
export function tourner(g: Grille, p: Piece): Piece | null {
  const cases = p.cases.map(([x, y]): [number, number] => [p.cote - 1 - y, x])
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
    const q = { ...p, cases, x: p.x + dx, y: p.y + dy }
    if (tient(g, q)) return q
  }
  return null
}

/** L'endroit où la pièce arriverait si on la lâchait maintenant. */
export function arrivee(g: Grille, p: Piece): Piece {
  let q = p
  for (let suite = deplacer(g, q, 0, 1); suite; suite = deplacer(g, q, 0, 1)) q = suite
  return q
}

/** Pose la pièce dans la grille. Renvoie faux si un morceau dépasse en haut (la pile est trop haute). */
export function poser(g: Grille, p: Piece): boolean {
  let dedans = true
  for (const [cx, cy] of p.cases) {
    if (p.y + cy < 0) dedans = false
    else g[p.y + cy][p.x + cx] = p.couleur
  }
  return dedans
}

/** Les numéros des lignes complètes. */
export function lignesPleines(g: Grille): number[] {
  return g.flatMap((ligne, y) => (ligne.every(Boolean) ? [y] : []))
}

/** Enlève ces lignes ; ce qu'il y a au-dessus descend. */
export function enleverLignes(g: Grille, lignes: number[]): Grille {
  const reste = g.filter((_, y) => !lignes.includes(y))
  return [...creerGrille(g[0].length, lignes.length), ...reste]
}
