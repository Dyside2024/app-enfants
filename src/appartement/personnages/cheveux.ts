import { clair, luminosite, melange } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { anneau, boule, calotte, cone, deux, perle, rouleau, serie, type Pieces } from './formes'

/* Les coiffures en 3D, autour d'une tête centrée en 0 (rayons 0,54 × 0,56 × 0,51). */

const coiffe = (c: string, gonfle = 1): Pieces => [calotte(c, [0.575 * gonfle, 0.6 * gonfle, 0.555 * gonfle], 1.66, 0.6, 0, -0.005)]

/**
 * `couvert` : un chapeau cache le haut ; `capuche` : la tête est sous une capuche, seule la frange dépasse.
 */
export function cheveux({ forme, couleur: c }: Choix, peau: string, couvert: boolean, capuche: boolean): Pieces {
  const reflet = clair(c, luminosite(c) > 0.5 ? 0.25 : 0.07)
  if (capuche) return serie(5, (i) => perle(i % 2 ? reflet : c, (i - 2) * 0.12, 0.33 - Math.abs(i - 2) * 0.025, 0.4 - Math.abs(i - 2) * 0.03, [0.1, 0.07, 0.06]))
  switch (forme) {
    case 'boucles': {
      // Des boucles serrées sur tout le crâne, plus longues sur les côtés et derrière.
      const g = coiffe(c)
      const nb = 92
      for (let i = 0; i < nb; i++) {
        const y = 1 - ((i + 0.5) / nb) * 1.62
        const a = i * 2.39996
        const r = Math.sqrt(Math.max(0, 1 - y * y))
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
        // On dégage le visage, et le dessous d'un chapeau.
        if (z > 0.18 && y < 0.56 && Math.abs(x) < 0.86) continue
        if (couvert && y > 0.04 + z * 0.26) continue
        const t = 0.125 + ((i * 7) % 5) * 0.009
        g.push(perle(i % 3 ? c : reflet, x * 0.575, y * 0.56 + 0.03, z * 0.545 - 0.02, t))
      }
      if (!couvert) g.push(...serie(7, (i) => perle(i % 2 ? reflet : c, (i - 3) * 0.135, 0.41 - Math.abs(i - 3) * 0.04, 0.42 - Math.abs(i - 3) * 0.05, 0.105)))
      g.push(...deux((s) => serie(4, (i) => perle(i % 2 ? reflet : c, s * (0.57 - i * 0.012), 0.12 - i * 0.15, 0.1 - i * 0.05, 0.13))))
      return g
    }
    case 'longs':
      return [
        ...coiffe(c), boule(c, 0, -0.32, -0.36, [0.52, 0.72, 0.2]), ...deux((s) => [boule(c, s * 0.5, -0.24, -0.04, [0.13, 0.56, 0.2]), couvert ? boule(c, s * 0.24, 0.26, 0.38, [0.2, 0.06, 0.07], { rz: -s * 0.3 }) : boule(c, s * 0.27, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.5 })]),
      ]
    case 'carre':
      return [...coiffe(c), boule(c, 0, -0.08, -0.2, [0.6, 0.46, 0.4]), ...deux((s) => [boule(c, s * 0.52, -0.14, 0.04, [0.13, 0.36, 0.24]), couvert ? boule(c, s * 0.24, 0.26, 0.38, [0.2, 0.06, 0.07], { rz: -s * 0.3 }) : boule(c, s * 0.25, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * 0.4 })])]
    case 'tresses':
      return [
        ...coiffe(c), ...deux((s) => [...serie(6, (i) => perle(i % 2 ? reflet : c, s * (0.55 + (i % 2) * 0.025), -0.1 - i * 0.135, -0.02 + i * 0.012, [0.105 - i * 0.004, 0.1, 0.1])), anneau('#e85d9e', 0.065, 0.028, { x: s * 0.56, y: -0.88, z: 0.05, rx: Math.PI / 2 }), perle(c, s * 0.56, -0.97, 0.05, [0.075, 0.1, 0.075])]),
      ]
    case 'couettes': {
      const y = couvert ? -0.12 : 0.3
      return [...coiffe(c), ...deux((s) => [anneau('#e85d9e', 0.1, 0.045, { x: s * 0.57, y, z: -0.08, ry: Math.PI / 2 }), boule(c, s * 0.78, y - 0.02, -0.08, 0.22), ...serie(9, (i) => perle(i % 3 ? c : reflet, s * (0.79 + Math.sin(i * 2.4) * 0.12), y - 0.02 + Math.cos(i * 2.4) * 0.16, -0.08 + Math.sin(i * 1.3) * 0.15, 0.105))])]
    }
    case 'chignon':
      return [...coiffe(c), ...(couvert ? [boule(c, 0, -0.1, -0.6, 0.18)] : [anneau('#e85d9e', 0.13, 0.04, { y: 0.6, z: -0.08, rx: Math.PI / 2 }), boule(c, 0, 0.76, -0.08, 0.21), ...serie(8, (i) => perle(i % 3 ? c : reflet, Math.sin(i * 0.785) * 0.13, 0.78, -0.08 + Math.cos(i * 0.785) * 0.13, 0.1))])]
    case 'crete':
      return [
        calotte(melange(c, peau, 0.45), [0.562, 0.585, 0.575], 1.62, 0.6), ...(couvert ? [] : serie(8, (i) => {
          const a = 0.62 - i * 0.29
          return cone(i % 2 ? reflet : c, 0.13, 0.42 - Math.abs(i - 2.5) * 0.03, { y: Math.cos(a) * 0.68, z: Math.sin(a) * 0.64, rx: a })
        })),
      ]
  }
  // Les coupes de garçon : les côtés presque ras, et le dessus à chacun.
  const cotes = calotte(melange(c, peau, 0.35), [0.562, 0.582, 0.57], 1.68, 0.66)
  if (forme === 'rase') return [cotes]
  if (couvert && ['bouclettes', 'brosse', 'raie', 'epis'].includes(forme)) return [cotes]
  const dessus = calotte(c, [0.582, 0.625, 0.58], 1.32, 0.4)
  // Des points bien répartis sur le dessus du crâne, penché comme les cheveux ; `bas` : jusqu'où ils descendent.
  const semer = (nb: number, bas: number, poser: (x: number, y: number, z: number, i: number) => Pieces) =>
    serie(nb, (i) => {
      const y = 1 - ((i + 0.5) / nb) * bas
      const a = i * 2.39996
      const r = Math.sqrt(1 - y * y)
      const [py, pz] = [y * Math.cos(0.36) + Math.cos(a) * r * Math.sin(0.36), Math.cos(a) * r * Math.cos(0.36) - y * Math.sin(0.36)]
      return { x: Math.sin(a) * r, y: py, z: pz, i }
    }).flatMap(({ x, y, z, i }) => poser(x, y, z, i))
  switch (forme) {
    case 'bouclettes':
      return [cotes, dessus, ...semer(88, 0.74, (x, y, z, i) => [perle(i % 3 ? c : reflet, x * 0.59, y * 0.63, z * 0.58, 0.088 + ((i * 7) % 4) * 0.007)])]
    case 'brosse':
      // Le dessus bien plat, et les bords arrondis.
      return [
        cotes, dessus, rouleau(c, 0.47, 0.55, 0.3, { y: 0.45, z: -0.02, rx: -0.14, t: [1, 1, 0.96] }), anneau(c, 0.42, 0.085, { y: 0.565, z: -0.04, rx: Math.PI / 2 - 0.14, t: [1, 0.96, 1] }),
        ...serie(130, (i) => {
          const r = Math.sqrt((i + 0.5) / 130) * 0.5
          const z = Math.cos(i * 2.39996) * r * 0.96
          return perle(i % 3 ? c : reflet, Math.sin(i * 2.39996) * r, 0.625 + z * 0.14 - Math.max(0, r - 0.42) * 0.8, z - 0.04, 0.05)
        }),
      ]
    case 'raie':
      // Une grande mèche part de la raie, à gauche, et passe sur le front.
      return [
        cotes, calotte(c, [0.6, 0.655, 0.6], 1.34, 0.36),
        ...serie(9, (i) => boule(c, -0.2 + i * 0.075, 0.5 - ((i - 2.5) / 9) ** 2 * 0.42, 0.33 - ((i - 4) / 9) ** 2 * 0.25, [0.13, 0.125 - i * 0.004, 0.24], { rx: 0.5 })),
        ...serie(4, (i) => boule(c, -0.33 - i * 0.05, 0.4 - i * 0.06, 0.29 - i * 0.05, [0.1, 0.09, 0.2], { rx: 0.5 })),
      ]
    case 'epis':
      // Des mèches arrondies, en bataille.
      return [
        cotes, dessus, ...semer(54, 0.72, (x, y, z, i) => [boule(i % 3 ? c : reflet, x * 0.61, y * 0.65 + 0.02, z * 0.6 + 0.01, [0.1, 0.19 + (i % 3) * 0.02, 0.075], { rx: z * 1.1 + 0.3, rz: -x * 1.1 + (i % 2 ? 0.25 : -0.2) })]),
      ]
  }
  // Courts et crépus : un dégradé sur les côtés et de tout petits grains.
  return [
    calotte(melange(c, peau, 0.4), [0.562, 0.582, 0.57], 1.68, 0.66), calotte(c, [0.578, 0.612, 0.575], 1.38, 0.42),
    ...serie(couvert ? 0 : 130, (i) => {
      const y = 1 - ((i + 0.5) / 130) * 0.74
      const a = i * 2.39996
      const r = Math.sqrt(1 - y * y)
      const [px, py, pz] = [Math.sin(a) * r * 0.585, y * 0.615, Math.cos(a) * r * 0.57]
      const k = 0.42 // même inclinaison que la calotte
      return { i, x: px, y: py * Math.cos(k) + pz * Math.sin(k), z: pz * Math.cos(k) - py * Math.sin(k) }
    }).map(({ i, x, y, z }) => perle(i % 4 ? c : reflet, x, y, z, 0.05)),
  ]
}
