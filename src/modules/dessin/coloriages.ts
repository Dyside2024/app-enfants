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
  /** Prix en étoiles (0 = gratuit), voir PRIX ci-dessous. */
  prix: number
}

/**
 * Les 5 coloriages gratuits. Tous les autres s'achètent avec les étoiles des devoirs :
 * 5 étoiles pour les simples, 8 pour les plus détaillés (prix par défaut d'un nouveau fichier).
 */
const GRATUITS = ['chat', 'fleur', 'maison', 'poisson', 'soleil']
const SIMPLES = ['fusee', 'papillon', 'voiture', 'lapin', 'arc-en-ciel']
const prixDe = (id: string) => (GRATUITS.includes(id) ? 0 : SIMPLES.includes(id) ? 5 : 8)

const fichiers = import.meta.glob('../../../content/coloriages/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const COLORIAGES: Coloriage[] = Object.entries(fichiers)
  .map(([chemin, svg]) => {
    const id = chemin.split('/').pop()!.replace(/\.svg$/, '')
    const nom = svg.match(/<title>([^<]*)<\/title>/)?.[1] ?? id
    return { id, nom, prix: prixDe(id), url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }
  })
  // Les gratuits d'abord, puis du moins cher au plus cher.
  .sort((a, b) => a.prix - b.prix || a.nom.localeCompare(b.nom, 'fr'))

export function trouverColoriage(id: string | undefined): Coloriage | undefined {
  return COLORIAGES.find((c) => c.id === id)
}
