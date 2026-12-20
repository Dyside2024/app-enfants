/**
 * Prix en étoiles des choses à débloquer (étoiles gagnées en faisant les devoirs).
 * 0 = libre dès le début. Ce qui n'est pas dans la liste est libre.
 * Les jeux et les outils de dessin donnent leur prix dans leur propre module.
 */
export const PRIX_HISTOIRES: Record<string, number> = {
  'ou-est-alma': 0,
  rosyla: 0,
  dent: 0,
  foot: 8,
  pyjama: 8,
  volcan: 10,
  beignets: 10,
  chaussures: 10,
  cinema: 12,
  veto: 12,
  concert: 15,
}

/** Prix par défaut d'une nouvelle histoire ajoutée plus tard. */
export const PRIX_HISTOIRE_PAR_DEFAUT = 10

export function prixHistoire(id: string): number {
  return PRIX_HISTOIRES[id] ?? PRIX_HISTOIRE_PAR_DEFAUT
}
