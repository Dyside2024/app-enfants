/**
 * Les histoires sont dans content/histoires/<nom>/ :
 * un fichier histoire.json (le texte, l'enchaînement des pages, les choix)
 * et un dessin SVG par page (format 1200 x 800).
 * Pour ajouter une histoire, il suffit d'ajouter un dossier.
 */

/** Zone qu'on touche sur le dessin, en coordonnées du dessin (1200 x 800) : x, y, largeur, hauteur. */
export type Zone = [number, number, number, number]

export interface Choix {
  zone: Zone
  /** Ce que la voix dit quand l'enfant touche ce choix. */
  dit: string
  /** Page suivante. Absent = mauvaise réponse, on reste sur la page. */
  aller?: string
  /** Ce que la voix répond quand ce n'est pas le bon choix. */
  reponse?: string
}

export interface Toucher {
  centre: [number, number]
  rayon: number
  icone: string
  son: 'ronron'
  consigne: string
}

export interface PageHistoire {
  id: string
  image: string
  /** Le texte affiché (et lu, sauf si `voix` est donné). */
  texte: string
  /** Le même texte découpé en syllabes (« | ») avec les lettres muettes entre accolades. */
  syllabes?: string
  /** Ce que la voix lit, si différent du texte (par exemple pour lire les choix à Liam). */
  voix?: string
  suite?: string
  choix?: Choix[]
  toucher?: Toucher
  fin?: boolean
}

export interface Histoire {
  id: string
  titre: string
  couverture: string
  debut: string
  pages: PageHistoire[]
  /** Adresse de chaque dessin, par nom de fichier. */
  images: Record<string, string>
}

const textes = import.meta.glob('../../../content/histoires/*/histoire.json', {
  import: 'default',
  eager: true,
}) as Record<string, Omit<Histoire, 'id' | 'images'>>

const dessins = import.meta.glob('../../../content/histoires/*/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const HISTOIRES: Histoire[] = Object.entries(textes)
  .map(([chemin, h]) => {
    const dossier = chemin.replace(/histoire\.json$/, '')
    const id = dossier.split('/').filter(Boolean).pop()!
    const images: Record<string, string> = {}
    for (const [c, url] of Object.entries(dessins)) {
      if (c.startsWith(dossier)) images[c.slice(dossier.length)] = url
    }
    return { ...h, id, images }
  })
  .sort((a, b) => a.titre.localeCompare(b.titre, 'fr'))
