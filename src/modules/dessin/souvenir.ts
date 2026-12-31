/*
 * Une image de la feuille gardée pour « annuler ». Un dessin d'enfant a de grandes zones de la même couleur : on garde
 * « telle couleur, tant de fois » au lieu de chaque point. C'est souvent cinquante fois plus léger pour l'iPad.
 */

export type Souvenir = { image: ImageData } | { couleurs: Uint32Array; longueurs: Uint32Array; large: number; haut: number }

export function retenir(image: ImageData): Souvenir {
  const points = new Uint32Array(image.data.buffer, image.data.byteOffset, image.data.byteLength / 4)
  let morceaux = 1
  for (let i = 1; i < points.length; i++) if (points[i] !== points[i - 1]) morceaux++
  // Un dessin très chargé ne gagnerait rien : on garde l'image telle quelle.
  if (morceaux > points.length / 3) return { image }
  const couleurs = new Uint32Array(morceaux)
  const longueurs = new Uint32Array(morceaux)
  let n = 0
  let debut = 0
  for (let i = 1; i <= points.length; i++) {
    if (i < points.length && points[i] === points[debut]) continue
    couleurs[n] = points[debut]
    longueurs[n++] = i - debut
    debut = i
  }
  return { couleurs, longueurs, large: image.width, haut: image.height }
}

export function retrouver(s: Souvenir): ImageData {
  if ('image' in s) return s.image
  const image = new ImageData(s.large, s.haut)
  const points = new Uint32Array(image.data.buffer)
  let ou = 0
  s.couleurs.forEach((c, i) => {
    points.fill(c, ou, ou + s.longueurs[i])
    ou += s.longueurs[i]
  })
  return image
}
