/** Les exercices de grande section (sans lecture), dans l'ordre du menu. */
export const EXERCICES_GS = [
  { id: 'gs-syllabes', nom: 'Le tambour', icone: '🥁' },
  { id: 'gs-rimes', nom: 'Ça rime !', icone: '🎵' },
  { id: 'gs-premier-son', nom: 'Ça commence pareil', icone: '👂' },
  { id: 'gs-lettres', nom: 'Mes lettres', icone: '🔤' },
  { id: 'gs-compter', nom: 'Combien ?', icone: '🔢' },
  { id: 'gs-ajouter', nom: 'Combien en tout ?', icone: '➕' },
  { id: 'gs-suites', nom: 'Les suites', icone: '🔁' },
  { id: 'gs-formes', nom: 'Les formes', icone: '🔷' },
]

/** Ceux qu'on montre dans le menu : « Les formes » est retiré (consignes trop longues à dicter). */
export const EXERCICES_GS_VISIBLES = EXERCICES_GS.filter((e) => e.id !== 'gs-formes')
