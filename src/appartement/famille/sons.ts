import { jouerBrosse, jouerCroquettes, jouerGuitare, jouerMiaou, jouerMots, jouerPop, jouerRire, jouerRonron, jouerSaut, jouerTape } from '../../ui/bruitages'
import type { Genre, Son } from './jeux'

/** Les petits sons de la famille. Pas de voix : ils sont fabriqués par l'app. */
export function jouerSon(s: Son, qui: Genre = 'maman') {
  // Papa a la voix la plus grave, les enfants la plus aiguë.
  const hauteur = qui === 'papa' ? 0.62 : qui === 'enfant' ? 1.45 : 1
  if (s === 'ronron') jouerRonron()
  else if (s === 'miaou') jouerMiaou()
  else if (s === 'rire') jouerRire(hauteur)
  else if (s === 'guitare') jouerGuitare()
  else if (s === 'croquettes') jouerCroquettes()
  else if (s === 'tape') jouerTape()
  else if (s === 'mots') jouerMots(hauteur)
  else if (s === 'elan') jouerSaut()
  else if (s === 'brosse') jouerBrosse()
  else jouerPop()
}
