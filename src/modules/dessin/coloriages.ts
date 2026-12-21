/**
 * Les coloriages sont les fichiers SVG du dossier content/coloriages.
 * Pour en ajouter un : déposer un nouveau fichier .svg (traits noirs, sans remplissage,
 * format carré viewBox="0 0 1000 1000") avec son nom dans une balise <title>.
 */
export interface Coloriage {
  id: string
  nom: string
  /** Image utilisable dans <img src> ou pour dessiner sur un canvas. */
  url: string
}

/** Ordre de la grille : les plus simples d'abord, puis les plus détaillés (un nouveau fichier va à la fin). */
const TRES_SIMPLES = ['chat', 'fleur', 'maison', 'poisson', 'soleil']
const SIMPLES = ['fusee', 'papillon', 'voiture', 'lapin', 'arc-en-ciel']
const rangDe = (id: string) => (TRES_SIMPLES.includes(id) ? 0 : SIMPLES.includes(id) ? 1 : 2)

const fichiers = import.meta.glob('../../../content/coloriages/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const COLORIAGES: Coloriage[] = Object.entries(fichiers)
  .map(([chemin, svg]) => {
    const id = chemin.split('/').pop()!.replace(/\.svg$/, '')
    const nom = svg.match(/<title>([^<]*)<\/title>/)?.[1] ?? id
    return { id, nom, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }
  })
  .sort((a, b) => rangDe(a.id) - rangDe(b.id) || a.nom.localeCompare(b.nom, 'fr'))

export function trouverColoriage(id: string | undefined): Coloriage | undefined {
  return COLORIAGES.find((c) => c.id === id)
}
