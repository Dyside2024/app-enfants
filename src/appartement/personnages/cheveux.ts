import { MathUtils } from 'three'
import { clair, luminosite, melange } from '../../personnage/dessin'
import type { Choix } from '../../personnage/tenue'
import { anneau, boule, calotte, capsule, cone, deux, perle, rouleau, serie, type Pieces } from './formes'

/* Les coiffures en 3D, autour d'une tête centrée en 0 (rayons 0,54 × 0,56 × 0,51). */

const coiffe = (c: string, gonfle = 1): Pieces => [calotte(c, [0.575 * gonfle, 0.6 * gonfle, 0.555 * gonfle], 1.66, 0.6, 0, -0.005)]

/** Ce qui est posé sur la tête ou dans le dos, et que les cheveux ne doivent pas traverser. */
export interface Contraintes {
  /** Un chapeau cache le haut. */
  couvert?: boolean
  /** La tête est sous une capuche : seule la frange dépasse. */
  capuche?: boolean
  /** La tête est dans la bulle de l'astronaute. */
  bulle?: boolean
  /** Il y a un sac, des ailes ou une capuche dans le dos : les longueurs s'arrêtent aux épaules. */
  dos?: boolean
  /** Quelque chose est posé sur le sommet du crâne : le chignon descend sur la nuque. */
  sommet?: boolean
  /** Quelque chose est posé sur les cheveux : une grande coupe afro se fait plus petite. */
  pose?: boolean
  /** L'arceau d'un casque ou d'un serre-tête : les cheveux sont aplatis dessous. */
  arceau?: [r: number, z: number] | null
}

const doux = MathUtils.smoothstep
/** Déplace les points de chaque pièce ; `faire` rend de combien les rapprocher du centre (1 = rien). */
const tasser = (pieces: Pieces, [cx, cy, cz]: [number, number, number], faire: (x: number, y: number, z: number) => [number, number]): Pieces =>
  pieces.map((g) => {
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) - cx, p.getY(i) - cy, p.getZ(i) - cz]
      const [k, kz] = faire(x, y, z)
      if (k < 1) p.setXYZ(i, cx + x * k, cy + y * k, cz + z * kz)
    }
    return g
  })

export function cheveux(choix: Choix, peau: string, sur: Contraintes): Pieces {
  if (sur.bulle) {
    const caches = ['longs', 'carre', 'tresses', 'couettes', 'chignon', 'macarons', 'queue', 'perles'].includes(choix.forme)
    const g = caches ? [...coiffe(choix.couleur), ...(['longs', 'carre'].includes(choix.forme) ? meches(choix.couleur, 0.4) : [])] : coupe(choix, peau, { pose: true })
    return tasser(g, [0, 0.03, -0.05], (x, y, z) => { const k = Math.min(1, 0.71 / (Math.hypot(x, y, z) || 1)); return [k, k] })
  }
  const g = coupe(choix, peau, sur)
  // Les coiffures lisses passent déjà dessous.
  if (!sur.arceau || ['tresses', 'couettes', 'chignon', 'macarons', 'queue', 'perles'].includes(choix.forme)) return g
  const [r, ou] = sur.arceau
  return tasser(g, [0, 0, ou], (x, y, z) => [y < -0.05 ? 1 : Math.min(1, (r - 0.04 + doux(Math.abs(z), 0.06, 0.16) * 0.5) / (Math.hypot(x, y) || 1)), 1])
}
/** Les deux grandes mèches du devant, de part et d'autre de la raie. */
const meches = (c: string, pente: number): Pieces => deux((s) => [boule(c, s * 0.26, 0.38, 0.3, [0.31, 0.125, 0.17], { rz: -s * pente })])
const sousChapeau = (c: string): Pieces => deux((s) => [boule(c, s * 0.24, 0.26, 0.38, [0.2, 0.06, 0.07], { rz: -s * 0.3 })])

function coupe({ forme, couleur: c }: Choix, peau: string, { couvert = false, capuche = false, dos = false, sommet = false, pose = false, arceau = null }: Contraintes): Pieces {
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
      // Les longueurs passent derrière les épaules : devant, les bras les traverseraient à chaque geste.
      return [
        ...coiffe(c), dos ? boule(c, 0, -0.12, -0.32, [0.5, 0.44, 0.22]) : boule(c, 0, -0.3, -0.38, [0.5, 0.72, 0.18]),
        ...deux((s) => [boule(c, s * 0.48, dos ? -0.1 : -0.15, -0.09, [0.14, dos ? 0.4 : 0.46, 0.21])]), ...(couvert ? sousChapeau(c) : meches(c, 0.5)),
      ]
    case 'carre':
      return [...coiffe(c), boule(c, 0, -0.08, -0.2, [0.6, 0.44, 0.4]), ...deux((s) => [boule(c, s * 0.52, -0.14, 0.04, [0.13, 0.36, 0.24])]), ...(couvert ? sousChapeau(c) : meches(c, 0.4))]
    case 'tresses': {
      // Elles tombent derrière les épaules ; avec un sac ou des ailes, elles sont plus courtes.
      const nb = dos ? 3 : 6
      const place = (i: number) => ({ x: 0.55 - i * 0.012, y: -0.1 - i * 0.135, z: -0.06 - i * 0.055 })
      const [lien, bout] = [place(nb - 0.2), place(nb + 0.45)]
      return [
        ...coiffe(c), ...deux((s) => [...serie(nb, (i) => { const p = place(i); return perle(i % 2 ? reflet : c, s * (p.x + (i % 2) * 0.025), p.y, p.z, [0.105 - i * 0.004, 0.1, 0.1]) }), anneau('#e85d9e', 0.065, 0.028, { ...lien, x: s * lien.x, rx: Math.PI / 2 }), perle(c, s * bout.x, bout.y, bout.z, [0.075, 0.1, 0.075])]),
      ]
    }
    case 'couettes': {
      const y = couvert ? -0.12 : 0.3
      return [...coiffe(c), ...deux((s) => [anneau('#e85d9e', 0.1, 0.045, { x: s * 0.57, y, z: -0.08, ry: Math.PI / 2 }), boule(c, s * 0.78, y - 0.02, -0.08, 0.22), ...serie(9, (i) => perle(i % 3 ? c : reflet, s * (0.79 + Math.sin(i * 2.4) * 0.12), y - 0.02 + Math.cos(i * 2.4) * 0.16, -0.08 + Math.sin(i * 1.3) * 0.15, 0.105))])]
    }
    case 'chignon':
      return [...coiffe(c), ...(couvert || sommet ? [boule(c, 0, -0.1, -0.6, 0.18)] : [anneau('#e85d9e', 0.13, 0.04, { y: 0.6, z: -0.08, rx: Math.PI / 2 }), boule(c, 0, 0.76, -0.08, 0.21), ...serie(8, (i) => perle(i % 3 ? c : reflet, Math.sin(i * 0.785) * 0.13, 0.78, -0.08 + Math.cos(i * 0.785) * 0.13, 0.1))])]
    case 'afro': {
      // Une grosse boule de petites boucles serrées, bien ronde, qui laisse le visage libre.
      const [gonfle, nb] = pose && !couvert ? [1.02, 120] : [1.24, 170]
      const g = [...coiffe(c), ...(couvert ? [] : [calotte(c, [0.56 * gonfle, 0.58 * gonfle, 0.54 * gonfle], 1.55, 0.72, 0.04, -0.03)])]
      for (let i = 0; i < nb; i++) {
        const y = 1 - ((i + 0.5) / nb) * 1.6
        const a = i * 2.39996
        const r = Math.sqrt(Math.max(0, 1 - y * y))
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
        if (z > 0.12 && y < 0.5 && Math.abs(x) < 0.84) continue
        if (couvert && y > 0.02 + z * 0.26) continue
        g.push(perle(i % 3 ? c : reflet, x * 0.565 * gonfle, y * 0.56 * gonfle + 0.05, z * 0.53 * gonfle - 0.04, 0.12 + ((i * 7) % 4) * 0.007))
      }
      if (!couvert) g.push(...serie(9, (i) => perle(i % 2 ? reflet : c, (i - 4) * 0.115, 0.43 - Math.abs(i - 4) * 0.035, 0.44 - Math.abs(i - 4) * 0.045, 0.1)))
      return g
    }
    case 'macarons': {
      // Sous un chapeau, une couronne ou un arceau, ils descendent près de la nuque.
      const bas = couvert || sommet || !!arceau
      const [x, y, z] = bas ? [0.4, -0.14, -0.42] : [0.35, 0.57, -0.06]
      return [...coiffe(c), ...deux((s) => [boule(c, s * x, y, z, 0.18), ...[0.115, 0.05].map((r) => anneau(reflet, r, 0.032, { x: s * x, y: y + (bas ? 0 : 0.03), z: z + (bas ? -1 : 1) * (0.2 - r * 0.7), rx: bas ? 0 : -0.15 })), anneau('#e85d9e', 0.12, 0.034, { x: s * (x - 0.035), y: y - (bas ? -0.01 : 0.12), z: z + (bas ? 0.12 : 0.01), rx: bas ? 0 : Math.PI / 2, ry: bas ? 0 : s * 0.4 })])]
    }
    case 'queue': {
      // Haute, elle retombe sur le côté ; sous un chapeau, elle part de la nuque.
      const haut = couvert ? -0.02 : 0.42
      const nb = dos ? 4 : 8
      const cote = (i: number) => (couvert ? Math.sin(i * 1.1) * 0.02 : 0.33 + Math.sin(Math.min(1.5, i * 0.45)) * 0.42)
      return [...coiffe(c), anneau('#e85d9e', 0.095, 0.04, couvert ? { y: haut, z: -0.56 } : { x: 0.31, y: haut + 0.02, z: -0.27, rx: 0.9, ry: -0.7 }), ...serie(nb, (i) => boule(i % 2 ? reflet : c, cote(i), couvert ? haut + 0.01 - i * 0.115 : haut + 0.06 - (i * i) / (i + 1.6) * 0.13, couvert ? -0.62 - Math.sin((i / 6) * 2.6) * 0.09 : -0.32 - Math.sin(i * 0.4) * 0.05, [0.145 - Math.abs(i - 2) * 0.01, 0.13, 0.125]))]
    }
    case 'perles': {
      // De fines nattes tout autour de la nuque, avec des perles de couleur au bout.
      const couleurs = ['#e85d9e', '#ffd23f', '#3a8ee6', '#5fae6f']
      const nb = dos ? 3 : 5
      return [
        ...coiffe(c), // Les petites raies, du front à la nuque.
        ...(couvert ? [] : [-0.26, -0.13, 0, 0.13, 0.26].map((x) => { const k = Math.sqrt(1 - (x / 0.575) ** 2); return anneau(reflet, 0.6, 0.014, { x, z: -0.005, ry: Math.PI / 2, t: [0.925 * k, k, 1] }, 2.2) })),
        ...serie(9, (i) => {
          const a = Math.PI + (i - 4) * 0.4
          const [x, z] = [Math.sin(a) * 0.55, Math.cos(a) * 0.5]
          return [...serie(nb, (k) => perle(k % 2 ? reflet : c, x * (1 + k * 0.012), 0.02 - k * 0.1, z * (1 + k * 0.03), [0.058, 0.07, 0.058])), ...serie(2, (k) => perle(couleurs[(i + k) % 4], x * 1.06, 0.02 - nb * 0.1 - k * 0.075, z * 1.14, 0.05))]
        }).flat(),
      ]
    }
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
  if (couvert && ['bouclettes', 'brosse', 'raie', 'epis', 'houppe', 'locks', 'eclair', 'miniafro'].includes(forme)) return [cotes]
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
    case 'houppe':
      // Le devant se relève en vague au-dessus du front.
      return [
        cotes, dessus, ...serie(7, (i) => boule(i % 3 === 1 ? reflet : c, (i - 3) * 0.105, (pose ? 0.49 : 0.56) - Math.abs(i - 3) * 0.03, (pose ? 0.36 : 0.3) - Math.abs(i - 3) * 0.03, [0.1, (pose ? 0.13 : 0.2) - Math.abs(i - 3) * 0.014, 0.15], { rx: 0.45, rz: -(i - 3) * 0.1 })),
        ...serie(pose ? 0 : 5, (i) => boule(i % 2 ? reflet : c, (i - 2) * 0.13, 0.63 - Math.abs(i - 2) * 0.03, 0.08, [0.1, 0.09, 0.24], { rx: -0.1 })),
      ]
    case 'locks':
      return [
        cotes, dessus, ...semer(74, 0.74, (x, y, z, i) => {
          // Chacune sort du crâne puis retombe un peu, plus ou moins.
          const [dx, dy, dz] = [x, y - 0.75 - (i % 3) * 0.2, z + 0.12]
          const l = Math.hypot(dx, dy, dz) || 1
          return [capsule(i % 3 ? c : reflet, 0.05, 0.13, { x: x * 0.61 + (dx / l) * 0.06, y: y * 0.65 + 0.01 + (dy / l) * 0.03, z: z * 0.6 + 0.01 + (dz / l) * 0.06, rz: -Math.asin(dx / l), rx: Math.atan2(dz, dy) })]
        }),
      ]
    case 'eclair': {
      const trait = luminosite(c) > 0.5 ? '#2d2a3e' : '#ffd23f'
      return [cotes, dessus, ...semer(70, 0.62, (x, y, z, i) => [perle(i % 4 ? c : reflet, x * 0.585, y * 0.63, z * 0.58, 0.05)]), ...deux((s) => [[0.23, 0.06, 0.5], [0.155, 0.045, -0.9], [0.085, 0.045, 0.5]].map(([y, z, a]) => capsule(trait, 0.017, 0.085, { x: s * (0.585 - (y - 0.08) * 0.2), y, z: z - 0.05, rx: a, rz: s * 0.2 })))]
    }
    case 'miniafro':
      return [cotes, pose ? dessus : calotte(c, [0.61, 0.68, 0.61], 1.36, 0.4), ...semer(105, 0.8, (x, y, z, i) => [perle(i % 3 ? c : reflet, x * (pose ? 0.61 : 0.65), y * (pose ? 0.65 : 0.7), z * (pose ? 0.6 : 0.64), 0.085 + ((i * 7) % 4) * 0.006)])]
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
