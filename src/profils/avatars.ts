/** Animaux que chaque enfant peut choisir comme avatar, avec leur nom lu à voix haute. */
export const AVATARS: { emoji: string; nom: string }[] = [
  { emoji: '🦄', nom: 'la licorne' },
  { emoji: '🦁', nom: 'le lion' },
  { emoji: '🐱', nom: 'le chat' },
  { emoji: '🐶', nom: 'le chien' },
  { emoji: '🐼', nom: 'le panda' },
  { emoji: '🦊', nom: 'le renard' },
  { emoji: '🐸', nom: 'la grenouille' },
  { emoji: '🐰', nom: 'le lapin' },
  { emoji: '🐯', nom: 'le tigre' },
  { emoji: '🐻', nom: "l'ours" },
  { emoji: '🐨', nom: 'le koala' },
  { emoji: '🐵', nom: 'le singe' },
  { emoji: '🦖', nom: 'le dinosaure' },
  { emoji: '🐬', nom: 'le dauphin' },
  { emoji: '🦋', nom: 'le papillon' },
  { emoji: '🐧', nom: 'le pingouin' },
  { emoji: '🐢', nom: 'la tortue' },
  { emoji: '🦉', nom: 'la chouette' },
]

/** Couleurs préférées proposées, avec leur nom lu à voix haute. */
export const COULEURS: { valeur: string; nom: string }[] = [
  { valeur: '#e85d9e', nom: 'rose' },
  { valeur: '#e74c3c', nom: 'rouge' },
  { valeur: '#f39c12', nom: 'orange' },
  { valeur: '#f1c40f', nom: 'jaune' },
  { valeur: '#2fb380', nom: 'vert' },
  { valeur: '#3a8ee6', nom: 'bleu' },
  { valeur: '#8e6cef', nom: 'violet' },
  { valeur: '#8d6e63', nom: 'marron' },
]

export function nomAvatar(emoji: string) {
  return AVATARS.find((a) => a.emoji === emoji)?.nom ?? 'ton animal'
}
