import phrases from '../../../content/voix-famille/phrases.json'
import { voixDisponible } from '../../ui/parler'
import { cle, jouerEnregistree } from '../../ui/voixEnregistrees'
import type { Habitant } from './habitant'

/*
 * Ce que disent Papa et Maman quand l'enfant les touche : jamais deux fois de suite la même phrase, jamais une consigne.
 * Les sons sont dans content/voix-famille (« papa-xxxx.mp3 »), fabriqués par scripts/voix/famille.py.
 * Les enfants et les visiteurs n'ont pas de voix : ils gardent leurs petits sons.
 */

const fichiers = import.meta.glob('../../../content/voix-famille/*.mp3', { query: '?url&no-inline', import: 'default', eager: true }) as Record<string, string>
const SONS = new Map(Object.entries(fichiers).map(([chemin, url]) => [chemin.split('/').pop()!.replace('.mp3', ''), url]))
const PHRASES: Record<string, Record<string, string[]>> = phrases
const derniere = new Map<string, string>()

/**
 * Une phrase au hasard pour l'un de ces moments (« bonjour », « calin », ou le nom de ce qu'il est en train de faire).
 * Faux s'il n'a rien à dire : on joue alors un petit son.
 */
export function dire(h: Habitant, ...moments: (string | undefined)[]): boolean {
  if (h.jeux || !voixDisponible()) return false
  const siennes = PHRASES[h.id]
  if (!siennes) return false
  const choix = moments.flatMap((m) => (m && siennes[m]) || []).filter((t) => t !== derniere.get(h.id) && SONS.has(`${h.id}-${cle(t)}`))
  if (!choix.length) return false
  const texte = choix[Math.floor(Math.random() * choix.length)]
  derniere.set(h.id, texte)
  jouerEnregistree([SONS.get(`${h.id}-${cle(texte)}`)!], { echec: () => {} })
  return true
}
