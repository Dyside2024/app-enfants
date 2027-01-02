/* Des noms tout prêts : on peut adopter son animal sans savoir écrire. */
export const NOMS = [
  'Caramel', 'Noisette', 'Biscuit', 'Pépite', 'Câlin', 'Cookie', 'Moka', 'Filou', 'Praline', 'Plume', 'Gribouille', 'Chipie', 'Pistache',
  'Réglisse', 'Cannelle', 'Zazou', 'Tango', 'Olive', 'Rocky', 'Coco', 'Lulu', 'Bidule', 'Mango', 'Pirouette', 'Croquette', 'Éclair', 'Bandit', 'Toupie',
]
/** Un nom au hasard, différent de celui qu'on voit et de ceux de ses autres animaux. */
export const nomAuHasard = (...sauf: string[]) => {
  const l = NOMS.filter((n) => !sauf.includes(n))
  return l[Math.floor(Math.random() * l.length)]
}
