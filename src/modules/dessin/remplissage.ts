/**
 * Pot de peinture : remplit la zone touchée, sans dépasser les traits du coloriage
 * ni les traits déjà dessinés d'une autre couleur.
 *
 * - `peinture` : pixels de la feuille de l'enfant (modifiés sur place)
 * - `traits` : opacité des traits du coloriage (un octet par pixel), ou null pour une page blanche
 */
export function remplir(
  peinture: ImageData,
  traits: Uint8Array | null,
  x: number,
  y: number,
  couleur: [number, number, number],
): boolean {
  const { width: l, height: h, data } = peinture
  x = Math.floor(x)
  y = Math.floor(y)
  if (x < 0 || y < 0 || x >= l || y >= h) return false
  const depart = y * l + x
  if (traits && traits[depart] > SEUIL_TRAIT) return false

  const r0 = data[depart * 4], g0 = data[depart * 4 + 1], b0 = data[depart * 4 + 2], a0 = data[depart * 4 + 3]
  const [r1, g1, b1] = couleur
  // Déjà de cette couleur : rien à faire.
  if (a0 > 250 && Math.abs(r0 - r1) + Math.abs(g0 - g1) + Math.abs(b0 - b1) < 6) return false

  const semblable = (p: number) => {
    if (traits && traits[p] > SEUIL_TRAIT) return false
    const i = p * 4
    const a = data[i + 3]
    // Zone transparente : on ne compare que la transparence.
    if (a0 < 40) return a < 40
    if (a < 40) return false
    return Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0) + Math.abs(a - a0) < TOLERANCE
  }

  const rempli = new Uint8Array(l * h)
  const pile = new Int32Array(l * h)
  let haut = 0
  pile[haut++] = depart
  rempli[depart] = 1
  // Remplissage par lignes horizontales (rapide même sur une grande feuille).
  while (haut > 0) {
    const p = pile[--haut]
    const py = (p / l) | 0
    let gauche = p
    const debutLigne = py * l
    while (gauche > debutLigne && !rempli[gauche - 1] && semblable(gauche - 1)) gauche--
    let droite = p
    const finLigne = debutLigne + l - 1
    while (droite < finLigne && !rempli[droite + 1] && semblable(droite + 1)) droite++
    for (let q = gauche; q <= droite; q++) {
      rempli[q] = 1
      if (py > 0) {
        const n = q - l
        if (!rempli[n] && semblable(n)) { rempli[n] = 1; pile[haut++] = n }
      }
      if (py < h - 1) {
        const s = q + l
        if (!rempli[s] && semblable(s)) { rempli[s] = 1; pile[haut++] = s }
      }
    }
  }

  // On déborde de quelques pixels sous les traits du coloriage (ils sont dessinés par-dessus)
  // et d'un pixel sur les bords adoucis des traits de l'enfant : pas de liseré blanc.
  const marque = 2
  let bord = rempli
  for (let passe = 0; passe < 3; passe++) {
    const suivant = bord.slice()
    for (let p = 0; p < l * h; p++) {
      if (bord[p] !== 1) continue
      const px = p % l
      for (const n of [px > 0 ? p - 1 : -1, px < l - 1 ? p + 1 : -1, p - l, p + l]) {
        if (n < 0 || n >= l * h || suivant[n]) continue
        const sousTrait = traits !== null && traits[n] > 20
        if (sousTrait || passe === 0) suivant[n] = marque
      }
    }
    for (let p = 0; p < l * h; p++) if (suivant[p] === marque) suivant[p] = 1
    bord = suivant
  }

  for (let p = 0; p < l * h; p++) {
    if (!bord[p]) continue
    const i = p * 4
    data[i] = r1
    data[i + 1] = g1
    data[i + 2] = b1
    data[i + 3] = 255
  }
  return true
}

const SEUIL_TRAIT = 110
const TOLERANCE = 90

export function couleurRvb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
