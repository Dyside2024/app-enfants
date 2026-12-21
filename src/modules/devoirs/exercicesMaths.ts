/** Les exercices de maths du CP, dans l'ordre du menu. */
export const EXERCICES_MATHS = [
  { id: 'cp-denombrer', nom: 'Combien de cubes ?', icone: '🧊' },
  { id: 'cp-additions', nom: 'Additions', icone: '➕' },
  { id: 'cp-soustractions', nom: 'Soustractions', icone: '➖' },
  { id: 'cp-faire-10', nom: 'Faire 10', icone: '🔟' },
  { id: 'cp-comparer', nom: 'Le plus grand', icone: '⚖️' },
  { id: 'cp-suite', nom: 'Le nombre caché', icone: '🔢' },
  { id: 'cp-doubles', nom: 'Doubles et moitiés', icone: '👯' },
  { id: 'cp-problemes', nom: 'Petits problèmes', icone: '🧺' },
]

/** Les exercices montrés à Chloé (demande du 21/12 : seulement les additions). */
export const EXERCICES_MATHS_VISIBLES = EXERCICES_MATHS.filter((e) => e.id === 'cp-additions')

/**
 * Le plus grand nombre travaillé à cette époque de l'année de CP
 * (repères annuels de progression, Éduscol) :
 * période 1 (sept.-oct.) jusqu'à 10, période 2 (nov.-déc.) jusqu'à 20,
 * période 3 (janv.-fév.) jusqu'à 59, période 4 (mars-avril) jusqu'à 79, ensuite jusqu'à 100.
 */
export function plafondDuMoment(date = new Date()): number {
  const mois = date.getMonth() // 0 = janvier
  if (mois === 8 || mois === 9) return 10
  if (mois === 10 || mois === 11) return 20
  if (mois <= 1) return 59
  if (mois <= 3) return 79
  return 100
}
