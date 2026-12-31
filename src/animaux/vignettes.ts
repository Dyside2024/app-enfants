/* Les photos des dix animaux, dans leurs trois couleurs : animal-couleur.webp, gardées dans le code pour s'ouvrir sans réseau. */
const FICHIERS = import.meta.glob<string>('./vignettes/*.webp', { eager: true, query: '?inline', import: 'default' })
export const vignette = (id: string, teinte: number) => FICHIERS[`./vignettes/${id}-${teinte}.webp`]
