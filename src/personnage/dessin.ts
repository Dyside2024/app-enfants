import type { Choix, Tenue } from './tenue'

/**
 * Dessine un enfant habillé, en SVG (texte). Même style et mêmes mesures que les personnages
 * des histoires : le corps est centré sur x = 150, le haut du crâne est vers y = 103 et les pieds vers y = 447.
 * Un chapeau ne doit pas dépasser y = 46, sinon il est coupé dans certaines scènes du menu.
 */

/** Position du corps, une par scène de l'accueil et du menu. */
export type Pose = 'debout' | 'coucou' | 'lire' | 'conduire' | 'ecrire' | 'peindre'

// ---------- Mesures ----------
const CX = 150
const CY = 168 // milieu du visage
const W = 53 // demi-largeur du visage
const H = 63 // demi-hauteur du visage
const TOP = CY - H
const NY = CY + H + 14 // cou
const SW = 44 // demi-largeur des épaules
const T = 100 // hauteur du buste
const L = 92 // longueur des jambes
const LW = 30 // largeur d'une jambe
const AW = 24 // largeur d'un bras
const HANCHE = NY + T - 16
const EPAULE = NY + 22
const XG = CX - SW + AW * 0.45
const XD = CX + SW - AW * 0.45
const EX = W * 0.4 // écart des yeux
const EY = CY + 4
/** Du haut du dessin jusque sous les pieds. */
export const PIEDS = NY + T + L + 12
export const PIEDS_ASSIS = HANCHE + L * 0.46 + LW * 0.7 + 16

const n = (x: number) => Math.round(x * 10) / 10

// ---------- Couleurs ----------
export function melange(couleur: string, vers: string, part: number): string {
  const lire = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const [a, b] = [lire(couleur), lire(vers)]
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * part).toString(16).padStart(2, '0')).join('')
}
export const fonce = (c: string, part = 0.25) => melange(c, '#1d1428', part)
export const clair = (c: string, part = 0.45) => melange(c, '#ffffff', part)
/** Clair ou foncé : pour choisir une couleur qui se voit dessus. */
export function luminosite(c: string): number {
  return (parseInt(c.slice(1, 3), 16) * 3 + parseInt(c.slice(3, 5), 16) * 6 + parseInt(c.slice(5, 7), 16)) / 2550
}
/** Une couleur qui ressort sur `c` : crème, ou jaune si `c` est déjà clair, etc. */
export const contraste = (c: string) => (luminosite(c) > 0.75 ? '#e85d9e' : '#fbf6ec')
const OR = '#f2c14e'
const CREME = '#fbf6ec'
const NUIT = '#2d2a3e'

// ---------- Petites formes ----------
const rond = (x: number, y: number, r: number, c: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`
const ovale = (x: number, y: number, rx: number, ry: number, c: string, plus = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${c}"${plus}/>`
const forme = (d: string, c: string, plus = '') => `<path d="${d}" fill="${c}"${plus}/>`
const trait = (d: string, c: string, l: number, plus = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"${plus}/>`

function etoile(x: number, y: number, r: number, c: string, angle = 0): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const q = i % 2 ? r * 0.5 : r
    const a = (Math.PI * i) / 5 + angle
    return `${n(x + q * Math.sin(a))},${n(y - q * Math.cos(a))}`
  })
  return `<polygon points="${points.join(' ')}" fill="${c}" stroke="${c}" stroke-width="${n(r * 0.2)}" stroke-linejoin="round"/>`
}
const coeur = (x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0 16C-26 -2 -18 -20 -8 -18 -3 -17 0 -12 0 -9 0 -12 3 -17 8 -18 18 -20 26 -2 0 16Z" fill="${c}"/>`
const fleur = (x: number, y: number, r: number, c: string) =>
  [0, 1, 2, 3, 4].map((i) => rond(x + r * Math.sin(i * 1.257), y - r * Math.cos(i * 1.257), r * 0.72, c)).join('') + rond(x, y, r * 0.6, OR)

const flocon = (x: number, y: number, r: number, c: string, l = 3) =>
  [0, 1, 2].map((i) => {
    const [a, b] = [r * Math.sin(i * 1.047), r * Math.cos(i * 1.047)]
    return trait(`M${n(x - a)} ${n(y - b)}L${n(x + a)} ${n(y + b)}`, c, l) + rond(x - a, y - b, l * 0.75, c) + rond(x + a, y + b, l * 0.75, c)
  }).join('')

let compteur = 0
/** Découpe `dedans` avec la forme `d`. */
function decoupe(d: string, dedans: string): string {
  const id = 'd' + ++compteur
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`
}

const BUSTE = `M134 ${NY - 6}C${CX - 26} ${NY} ${CX - SW} ${NY + 8} ${CX - SW} ${NY + 34}L${CX - SW + 6} ${NY + T}Q${CX} ${NY + T + 8} ${CX + SW - 6} ${NY + T}L${CX + SW} ${NY + 34}C${CX + SW} ${NY + 8} ${CX + 26} ${NY} 166 ${NY - 6}Z`

/** Une jupe : de la taille jusqu'à `bas`, qui s'évase de `ampleur`. */
const formeJupe = (bas: number, ampleur: number, taille = NY + T - 26) =>
  `M${CX - SW + 5} ${taille}L${CX + SW - 5} ${taille}L${CX + SW + ampleur} ${n(bas)}Q${CX} ${n(bas + 12)} ${CX - SW - ampleur} ${n(bas)}Z`

const pois = (c: string, r = 5) => {
  let g = ''
  for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) g += rond(CX - 88 + i * 22 + (j % 2) * 11, NY + 14 + j * 17, r, c)
  return g
}
const rayures = (c: string, x0: number, x1: number, y0: number, y1: number, pas: number, epais: number) => {
  let g = ''
  for (let y = y0; y < y1; y += pas) g += `<rect x="${n(x0)}" y="${n(y)}" width="${n(x1 - x0)}" height="${epais}" fill="${c}"/>`
  return g
}

// ---------- Ce que l'enfant porte, une fois la tenue lue ----------
interface Habits {
  haut: Choix
  bas: Choix
  pieds: Choix
  yeux: Choix
  /** Dessin posé sur la tête. */
  chapeau: string
  /** Le chapeau cache le haut des cheveux. */
  couvre: boolean
  /** Capuche fermée autour du visage (couleur) : les cheveux sont dessous. */
  capuche?: string
  /** Derrière tout le corps : cape, ailes, queue… */
  derriere: string
  /** Sur le buste, sous les bras. */
  buste: string
  /** Par-dessus le cou et le buste : écharpe, collier… */
  cou: string
  /** Sur le visage, sous les lunettes. */
  visage: string
  /** Par-dessus toute la tête (vitre du casque). */
  vitre: string
  /** Pas de petit col (les déguisements ont le leur). */
  sansCol: boolean
}

// ---------- Chapeaux ----------
const FRONT = CY - H * 0.4 // bord d'un chapeau, juste au-dessus des sourcils
/** Une calotte qui couvre le crâne ; `r` = demi-largeur au bord. */
const calotte = (r: number, sommet: number, c: string, bord = FRONT) => {
  const y = n(bord - (bord - sommet) / 0.75)
  return forme(`M${CX - r} ${n(bord)}C${CX - r} ${y} ${CX + r} ${y} ${CX + r} ${n(bord)}Q${CX} ${n(bord - 14)} ${CX - r} ${n(bord)}Z`, c)
}
const couronne = (c: string, y = TOP - 6) =>
  forme(`M${CX - 36} ${y + 8}L${CX - 42} ${y - 28}L${CX - 20} ${y - 12}L${CX} ${y - 40}L${CX + 20} ${y - 12}L${CX + 42} ${y - 28}L${CX + 36} ${y + 8}Q${CX} ${y + 18} ${CX - 36} ${y + 8}Z`, c, ` stroke="${c}" stroke-width="5" stroke-linejoin="round"`) +
  trait(`M${CX - 34} ${y + 5}Q${CX} ${y + 15} ${CX + 34} ${y + 5}`, fonce(c, 0.18), 5) +
  rond(CX, y - 38, 6, '#e85d9e') + rond(CX - 42, y - 28, 5, '#7cc7ee') + rond(CX + 42, y - 28, 5, '#7cc7ee') + rond(CX, y - 4, 6, '#7cc7ee') + rond(CX - 19, y - 1, 4.5, '#e85d9e') + rond(CX + 19, y - 1, 4.5, '#e85d9e')
const guirlande = (c: string, volume: boolean) => {
  const r = volume ? 60 : 50
  return [-2, -1, 0, 1, 2].map((i) => fleur(CX + i * r * 0.44, TOP + 2 + i * i * 7 - (volume ? 6 : 0), 9, i % 2 ? clair(c, 0.6) : c)).join('')
}

function chapeau({ forme: f, couleur: c }: Choix, volume: boolean): [dessin: string, couvre: boolean] {
  const r = volume ? 66 : 60
  switch (f) {
    case 'barrette':
      return [etoile(CX + W * 0.58, TOP + 10, 14, c, 0.15), false]
    case 'noeud': {
      const y = TOP - (volume ? 12 : 2)
      return [`<g transform="rotate(-10 ${CX} ${y})">${forme(`M${CX} ${y}C${CX - 14} ${y - 26} ${CX - 42} ${y - 28} ${CX - 42} ${y}C${CX - 42} ${y + 26} ${CX - 14} ${y + 24} ${CX} ${y}C${CX + 14} ${y - 26} ${CX + 42} ${y - 28} ${CX + 42} ${y}C${CX + 42} ${y + 26} ${CX + 14} ${y + 24} ${CX} ${y}Z`, c)}${trait(`M${CX - 32} ${y - 6}L${CX - 14} ${y}M${CX + 32} ${y - 6}L${CX + 14} ${y}`, fonce(c), 4)}${rond(CX, y, 10, fonce(c, 0.15))}</g>`, false]
    }
    case 'fleurs':
      return [guirlande(c, volume), false]
    case 'oreilles': {
      const y = TOP - (volume ? 8 : 0)
      const une = (s: number) =>
        forme(`M${CX + s * 18} ${y + 2}L${CX + s * 48} ${y - 44}L${CX + s * 60} ${y + 18}Z`, c, ` stroke="${c}" stroke-width="8" stroke-linejoin="round"`) +
        forme(`M${CX + s * 30} ${y}L${CX + s * 46} ${y - 26}L${CX + s * 53} ${y + 10}Z`, '#f6b3cd')
      return [trait(`M${CX - r + 2} ${CY - 20}C${CX - r} ${y - 18} ${CX + r} ${y - 18} ${CX + r - 2} ${CY - 20}`, c, 9) + une(-1) + une(1), false]
    }
    case 'casquette':
      return [
        calotte(r, TOP - 24, c) + trait(`M${CX} ${TOP - 24}V${FRONT - 16}M${CX - 30} ${TOP - 12}Q${CX - 38} ${TOP + 8} ${CX - 38} ${FRONT - 10}M${CX + 30} ${TOP - 12}Q${CX + 38} ${TOP + 8} ${CX + 38} ${FRONT - 10}`, fonce(c, 0.18), 3) +
          forme(`M${CX - 48} ${FRONT - 6}Q${CX} ${FRONT - 30} ${CX + 48} ${FRONT - 6}Q${CX + 60} ${FRONT + 12} ${CX + 44} ${FRONT + 10}Q${CX} ${FRONT - 8} ${CX - 44} ${FRONT + 10}Q${CX - 60} ${FRONT + 12} ${CX - 48} ${FRONT - 6}Z`, fonce(c, 0.2)) +
          rond(CX, TOP - 24, 6, fonce(c, 0.2)) + etoile(CX, TOP + 2, 13, contraste(c)),
        true,
      ]
    case 'envers':
      // La visière est derrière ; devant, la petite ouverture et sa patte.
      return [
        calotte(r, TOP - 24, c) + trait(`M${CX - 30} ${TOP - 14}Q${CX - 40} ${TOP + 4} ${CX - 40} ${FRONT - 10}M${CX + 30} ${TOP - 14}Q${CX + 40} ${TOP + 4} ${CX + 40} ${FRONT - 10}`, fonce(c, 0.18), 3) +
          trait(`M${CX - r + 3} ${FRONT - 4}Q${CX} ${FRONT - 19} ${CX + r - 3} ${FRONT - 4}`, fonce(c, 0.2), 9) + rond(CX, TOP - 24, 6, fonce(c, 0.2)) +
          forme(`M${CX - 23} ${FRONT - 14}Q${CX - 20} ${FRONT - 38} ${CX} ${FRONT - 38}Q${CX + 20} ${FRONT - 38} ${CX + 23} ${FRONT - 14}Z`, NUIT, ' opacity=".8"') + ovale(CX - r + 1, FRONT + 10, 13, 6, fonce(c, 0.3)) + ovale(CX + r - 1, FRONT + 10, 13, 6, fonce(c, 0.3)),
        true,
      ]
    case 'police':
      return [
        forme(`M${CX - r - 8} ${TOP - 6}Q${CX - r - 6} ${TOP - 30} ${CX} ${TOP - 40}Q${CX + r + 6} ${TOP - 30} ${CX + r + 8} ${TOP - 6}Q${CX + r + 4} ${TOP + 10} ${CX + r - 4} ${FRONT - 14}H${CX - r + 4}Q${CX - r - 4} ${TOP + 10} ${CX - r - 8} ${TOP - 6}Z`, c) +
          forme(`M${CX - r + 2} ${FRONT - 20}Q${CX} ${FRONT - 34} ${CX + r - 2} ${FRONT - 20}V${FRONT - 2}Q${CX} ${FRONT - 16} ${CX - r + 2} ${FRONT - 2}Z`, fonce(c, 0.3)) +
          forme(`M${CX - 46} ${FRONT - 6}Q${CX} ${FRONT - 20} ${CX + 46} ${FRONT - 6}Q${CX + 40} ${FRONT + 12} ${CX} ${FRONT + 5}Q${CX - 40} ${FRONT + 12} ${CX - 46} ${FRONT - 6}Z`, NUIT) +
          etoile(CX, TOP - 8, 15, OR),
        true,
      ]
    case 'cowboy':
      return [
        calotte(r - 10, TOP - 46, c, FRONT - 6) + trait(`M${CX} ${TOP - 40}Q${CX - 5} ${TOP - 26} ${CX} ${TOP - 14}`, fonce(c, 0.2), 5) +
          trait(`M${CX - r + 14} ${FRONT - 21}Q${CX} ${FRONT - 34} ${CX + r - 14} ${FRONT - 21}`, contraste(c), 10) + etoile(CX, FRONT - 28, 10, OR) +
          forme(`M${CX - r - 36} ${FRONT - 40}Q${CX - r - 20} ${FRONT - 14} ${CX} ${FRONT - 18}Q${CX + r + 20} ${FRONT - 14} ${CX + r + 36} ${FRONT - 40}Q${CX + r + 26} ${FRONT + 4} ${CX} ${FRONT + 2}Q${CX - r - 26} ${FRONT + 4} ${CX - r - 36} ${FRONT - 40}Z`, fonce(c, 0.12)),
        true,
      ]
    case 'bonnet':
      return [
        calotte(r, TOP - 28, c) + decoupe(`M${CX - r} ${n(FRONT)}C${CX - r} ${TOP - 54} ${CX + r} ${TOP - 54} ${CX + r} ${n(FRONT)}Z`, rayures(contraste(c), CX - 70, CX + 70, TOP - 12, FRONT, 18, 7)) +
          `<rect x="${CX - r - 5}" y="${n(FRONT - 18)}" width="${2 * r + 10}" height="22" rx="11" fill="${fonce(c, 0.15)}"/>` + rond(CX, TOP - 34, 16, contraste(c)),
        true,
      ]
    case 'paille':
      return [
        ovale(CX, FRONT - 8, r + 32, 17, '#e9c67c') + ovale(CX, FRONT - 11, r + 24, 11, '#f3d797') +
          calotte(r - 8, TOP - 26, '#f3d797', FRONT - 8) + trait(`M${CX - r + 10} ${FRONT - 18}Q${CX} ${FRONT - 34} ${CX + r - 10} ${FRONT - 18}`, c, 12) + fleur(CX + 36, FRONT - 27, 9, clair(c, 0.55)),
        true,
      ]
    case 'couronne':
      return [couronne(c, TOP - (volume ? 8 : 2)), false]
    case 'casque': {
      const q = r + (volume ? 12 : 2)
      const cote = (s: number) => `<rect x="${CX + s * q - 15}" y="${CY - 26}" width="30" height="54" rx="13" fill="${c}"/><rect x="${CX + s * (q - 12) - 5}" y="${CY - 18}" width="10" height="38" rx="5" fill="${NUIT}" opacity=".45"/>`
      const haut = TOP - (volume ? 62 : 46)
      return [trait(`M${CX - q} ${CY - 8}C${CX - q} ${haut} ${CX + q} ${haut} ${CX + q} ${CY - 8}`, c, 12) + cote(-1) + cote(1), false]
    }
    case 'fete': {
      const y = TOP - (volume ? 8 : 0)
      const cone = `M${CX - 28} ${y + 6}L${CX} ${y - 46}L${CX + 28} ${y + 6}Q${CX} ${y + 14} ${CX - 28} ${y + 6}Z`
      return [forme(cone, c) + decoupe(cone, rond(CX - 12, y - 4, 6, OR) + rond(CX + 10, y - 14, 6, contraste(c)) + rond(CX - 3, y - 28, 5, OR) + rond(CX + 18, y + 4, 5, OR)) + rond(CX, y - 46, 9, OR), false]
    }
  }
  return ['', false]
}

// ---------- Accessoires ----------
function cape(c: string, assis: boolean): string {
  const bas = assis ? HANCHE + 34 : NY + T + L * 0.62
  return forme(`M${CX - 26} ${NY}C${CX - 62} ${NY + 10} ${CX - 74} ${NY + 90} ${CX - 84} ${n(bas)}Q${CX - 56} ${n(bas + 16)} ${CX - 28} ${n(bas)}T${CX + 28} ${n(bas)}T${CX + 84} ${n(bas)}C${CX + 74} ${NY + 90} ${CX + 62} ${NY + 10} ${CX + 26} ${NY}Z`, c) +
    trait(`M${CX - 62} ${NY + 60}Q${CX - 66} ${NY + 100} ${CX - 66} ${n(bas - 14)}M${CX + 62} ${NY + 60}Q${CX + 66} ${NY + 100} ${CX + 66} ${n(bas - 14)}`, fonce(c, 0.18), 5)
}
const attacheCape = (c: string) => trait(`M${CX - 28} ${NY + 4}Q${CX} ${NY + 28} ${CX + 28} ${NY + 4}`, c, 10) + rond(CX, NY + 17, 7, OR)
function ailes(c: string): string {
  const une = (s: number) =>
    forme(`M${CX + s * 14} ${NY + 40}C${CX + s * 40} ${NY - 36} ${CX + s * 128} ${NY - 40} ${CX + s * 126} ${NY + 10}C${CX + s * 126} ${NY + 44} ${CX + s * 70} ${NY + 60} ${CX + s * 14} ${NY + 44}Z`, c) +
    forme(`M${CX + s * 14} ${NY + 46}C${CX + s * 60} ${NY + 46} ${CX + s * 108} ${NY + 60} ${CX + s * 100} ${NY + 94}C${CX + s * 92} ${NY + 124} ${CX + s * 40} ${NY + 100} ${CX + s * 14} ${NY + 60}Z`, clair(c, 0.35)) +
    ovale(CX + s * 96, NY + 8, 17, 14, clair(c, 0.6)) + rond(CX + s * 82, NY + 84, 9, fonce(c, 0.12))
  return une(-1) + une(1)
}
const MEDAILLON = NY + 52

function accessoire({ forme: f, couleur: c }: Choix, assis: boolean): Partial<Pick<Habits, 'derriere' | 'buste' | 'cou'>> {
  switch (f) {
    case 'echarpe':
      return { cou: forme(`M${CX + 12} ${NY + 14}L${CX + 20} ${NY + 74}L${CX + 40} ${NY + 70}L${CX + 32} ${NY + 10}Z`, fonce(c, 0.12)) + rayures(contraste(c), CX + 17, CX + 39, NY + 56, NY + 60, 9, 5) + trait(`M${CX - 30} ${NY + 4}Q${CX} ${NY + 28} ${CX + 30} ${NY + 4}`, c, 21) }
    case 'cape':
      return { derriere: cape(c, assis), cou: attacheCape(c) }
    case 'sac':
      return {
        derriere: `<rect x="${CX - 62}" y="${NY + 4}" width="124" height="${T - 8}" rx="30" fill="${c}"/><rect x="${CX - 62}" y="${NY + 48}" width="124" height="34" rx="14" fill="${fonce(c)}"/>`,
        buste: trait(`M${CX - 28} ${NY + 4}Q${CX - 34} ${NY + 40} ${CX - 30} ${NY + 82}M${CX + 28} ${NY + 4}Q${CX + 34} ${NY + 40} ${CX + 30} ${NY + 82}`, fonce(c), 11),
      }
    case 'ailes':
      return { derriere: ailes(c) }
    case 'fusees': {
      const flamme = (x: number, l: number, h: number, q: string) => forme(`M${x - l} ${NY + 74}Q${x - l} ${NY + 74 + h * 0.5} ${x} ${NY + 74 + h}Q${x + l} ${NY + 74 + h * 0.5} ${x + l} ${NY + 74}Z`, q)
      const une = (s: number) => {
        const x = CX + s * 66
        return flamme(x, 15, 50, '#f0803c') + flamme(x, 8, 32, '#ffe08a') + forme(`M${x - 14} ${NY + 62}H${x + 14}L${x + 19} ${NY + 78}H${x - 19}Z`, '#8d95a8') +
          forme(`M${x - 19} ${NY + 8}Q${x - 14} ${NY - 20} ${x} ${NY - 30}Q${x + 14} ${NY - 20} ${x + 19} ${NY + 8}Z`, OR) + `<rect x="${x - 19}" y="${NY + 4}" width="38" height="62" rx="7" fill="${c}"/><rect x="${x - 19}" y="${NY + 16}" width="38" height="8" fill="${contraste(c)}"/>`
      }
      return {
        derriere: `<rect x="${CX - 60}" y="${NY + 26}" width="120" height="24" fill="#8d95a8"/>` + une(-1) + une(1),
        buste: trait(`M${CX - 28} ${NY + 4}Q${CX - 32} ${NY + 40} ${CX - 30} ${NY + 82}M${CX + 28} ${NY + 4}Q${CX + 32} ${NY + 40} ${CX + 30} ${NY + 82}M${CX - 31} ${NY + 52}H${CX + 31}`, fonce(c, 0.35), 9) + rond(CX, NY + 52, 10, OR),
      }
    }
    case 'papillon':
      return { cou: forme(`M${CX} ${NY + 20}L${CX - 25} ${NY + 6}V${NY + 34}ZM${CX} ${NY + 20}L${CX + 25} ${NY + 6}V${NY + 34}Z`, c, ` stroke="${c}" stroke-width="6" stroke-linejoin="round"`) + rond(CX, NY + 20, 7, fonce(c)) }
    case 'collier':
      return { cou: [-3, -2, -1, 0, 1, 2, 3].map((i) => rond(CX + i * 9.5, NY + 33 - i * i * 2.6, 5.6, i % 2 ? clair(c, 0.55) : c)).join('') }
    case 'medaille':
      return { cou: trait(`M${CX - 24} ${NY + 6}L${CX} ${MEDAILLON - 8}L${CX + 24} ${NY + 6}`, c, 8) + rond(CX, MEDAILLON + 4, 16, '#e0a52e') + rond(CX, MEDAILLON + 4, 12, OR) + etoile(CX, MEDAILLON + 4, 8, CREME) }
  }
  return {}
}

// ---------- Déguisements ----------
const ventre = (c: string) => decoupe(BUSTE, ovale(CX, NY + 70, 28, 50, c))
const ceinture = (c: string, boucle: string, y = NY + T - 20) =>
  decoupe(BUSTE, `<rect x="90" y="${y}" width="120" height="14" fill="${c}"/>`) + `<rect x="${CX - 11}" y="${y - 3}" width="22" height="20" rx="5" fill="${boucle}"/>`
const bandes = (y: number) => decoupe(BUSTE, `<rect x="90" y="${y}" width="120" height="13" fill="#f6e27a"/><rect x="90" y="${y + 4}" width="120" height="5" fill="#dfe3ea"/>`)

function deguiser({ forme: f, couleur: c }: Choix, assis: boolean): (Partial<Habits> & Pick<Habits, 'haut' | 'bas' | 'pieds'>) | null {
  const h = (haut: string, bas: string, pieds: string, ch = c, cb = c, cp = fonce(c)): Pick<Habits, 'haut' | 'bas' | 'pieds'> => ({
    haut: { forme: haut, couleur: ch }, bas: { forme: bas, couleur: cb }, pieds: { forme: pieds, couleur: cp },
  })
  switch (f) {
    case 'princesse':
      return {
        ...h('robelongue', 'pantalon', 'ballerines', c, CREME, clair(c, 0.6)),
        chapeau: couronne(OR, TOP - 6),
        buste: ceinture(fonce(c, 0.18), OR, NY + 62) + decoupe(BUSTE, forme(`M${CX - 30} ${NY}L${CX} ${NY + 60}L${CX + 30} ${NY}Z`, clair(c, 0.5))),
      }
    case 'heros': {
      const vif = luminosite(c) > 0.55 ? '#d8402f' : OR
      const masque = `M${CX - 50} ${EY - 8}Q${CX - 24} ${EY - 26} ${CX} ${EY - 11}Q${CX + 24} ${EY - 26} ${CX + 50} ${EY - 8}Q${CX + 44} ${EY + 20} ${CX + 20} ${EY + 18}Q${CX + 6} ${EY + 14} ${CX} ${EY + 6}Q${CX - 6} ${EY + 14} ${CX - 20} ${EY + 18}Q${CX - 44} ${EY + 20} ${CX - 50} ${EY - 8}Z`
      const trou = (x: number) => `M${n(x - 12)} ${EY}a12 11 0 1 0 24 0a12 11 0 1 0 -24 0Z`
      return {
        ...h('pull', 'pantalon', 'bottes', c, fonce(c, 0.3), vif),
        derriere: cape(vif, assis), cou: attacheCape(vif),
        buste: ceinture(vif, CREME) + rond(CX, NY + 52, 20, vif) + etoile(CX, NY + 52, 14, CREME),
        visage: forme(masque + trou(CX - EX) + trou(CX + EX), fonce(c, 0.15), ' fill-rule="evenodd"'),
      }
    }
    case 'dino': {
      const pics = [-2, -1, 0, 1, 2].map((i) => forme(`M${CX + i * 23 - 13} ${TOP - 6 + i * i * 7}L${CX + i * 27} ${TOP - 42 + i * i * 9}L${CX + i * 23 + 13} ${TOP - 6 + i * i * 7}Z`, OR, ` stroke="${OR}" stroke-width="5" stroke-linejoin="round"`)).join('')
      const oeil = (x: number) => rond(x, TOP + 3, 9, CREME) + rond(x, TOP + 4, 4.5, NUIT)
      return {
        ...h('pull', 'pantalon', 'bottes'),
        capuche: c, buste: ventre(clair(c, 0.6)) + decoupe(BUSTE, trait(`M${CX - 24} ${NY + 48}H${CX + 24}M${CX - 26} ${NY + 66}H${CX + 26}M${CX - 25} ${NY + 84}H${CX + 25}`, fonce(c, 0.1), 4)),
        derriere: pics + forme(`M${CX + 20} ${HANCHE - 14}C${CX + 60} ${HANCHE + 10} ${CX + 96} ${HANCHE + 6} ${CX + 112} ${HANCHE - 34}C${CX + 118} ${HANCHE + 34} ${CX + 70} ${HANCHE + 52} ${CX + 16} ${HANCHE + 34}Z`, fonce(c, 0.12)),
        chapeau: oeil(CX - 26) + oeil(CX + 26),
      }
    }
    case 'licorne': {
      const blanc = '#fdfaf4'
      const oreille = (s: number) => forme(`M${CX + s * 34} ${TOP - 2}L${CX + s * 58} ${TOP - 40}L${CX + s * 64} ${TOP + 14}Z`, blanc, ` stroke="${blanc}" stroke-width="8" stroke-linejoin="round"`) + forme(`M${CX + s * 43} ${TOP - 2}L${CX + s * 56} ${TOP - 24}L${CX + s * 59} ${TOP + 8}Z`, '#f6b3cd')
      const corne = `M${CX - 13} ${TOP - 4}L${CX} ${TOP - 57}L${CX + 13} ${TOP - 4}Z`
      return {
        ...h('pull', 'pantalon', 'bottes', blanc, blanc, c),
        capuche: blanc, buste: ventre(clair(c, 0.55)),
        derriere: oreille(-1) + oreille(1) + trait(`M${CX + 24} ${HANCHE}C${CX + 70} ${HANCHE - 14} ${CX + 92} ${HANCHE + 10} ${CX + 84} ${HANCHE + 48}`, c, 20) + trait(`M${CX + 30} ${HANCHE + 8}C${CX + 62} ${HANCHE} ${CX + 74} ${HANCHE + 20} ${CX + 66} ${HANCHE + 50}`, '#7cc7ee', 9),
        chapeau: rond(CX - 32, TOP + 2, 14, c) + rond(CX + 32, TOP + 2, 14, '#7cc7ee') + rond(CX - 17, TOP - 7, 15, '#f08ab8') + rond(CX + 17, TOP - 7, 15, c) + forme(corne, OR) + decoupe(corne, trait(`M${CX - 14} ${TOP - 10}L${CX + 12} ${TOP - 20}M${CX - 12} ${TOP - 25}L${CX + 10} ${TOP - 35}`, '#d99a2b', 4)) + rond(CX, TOP - 1, 13, '#f08ab8'),
      }
    }
    case 'lion': {
      const criniere = Array.from({ length: 16 }, (_, i) => rond(CX + 74 * Math.cos(i * 0.3927), CY - 10 + 76 * Math.sin(i * 0.3927), 21, fonce(c, 0.45))).join('')
      const oreille = (s: number) => rond(CX + s * 46, TOP - 6, 17, c) + rond(CX + s * 46, TOP - 5, 9, '#f6b3a0')
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, fonce(c, 0.45)),
        capuche: c, buste: criniere + ventre(clair(c, 0.6)),
        derriere: trait(`M${CX + 24} ${HANCHE}C${CX + 80} ${HANCHE + 14} ${CX + 96} ${HANCHE - 14} ${CX + 92} ${HANCHE - 44}`, c, 11) + rond(CX + 92, HANCHE - 50, 16, fonce(c, 0.45)),
        chapeau: oreille(-1) + oreille(1),
      }
    }
    case 'pirate':
      return {
        ...h('rayures', 'pantalon', 'bottes', c, '#5a4030', NUIT),
        buste: decoupe(BUSTE, forme(`M90 ${NY - 10}H${CX - 20}L${CX - 14} ${NY + T + 10}H90ZM210 ${NY - 10}H${CX + 20}L${CX + 14} ${NY + T + 10}H210Z`, NUIT)) + ceinture(fonce(c, 0.2), OR),
        chapeau: forme(`M${CX - 82} ${FRONT - 2}C${CX - 78} ${TOP - 26} ${CX - 40} ${TOP - 44} ${CX} ${TOP - 44}C${CX + 40} ${TOP - 44} ${CX + 78} ${TOP - 26} ${CX + 82} ${FRONT - 2}Q${CX} ${FRONT - 34} ${CX - 82} ${FRONT - 2}Z`, NUIT) + trait(`M${CX - 80} ${FRONT - 4}Q${CX} ${FRONT - 36} ${CX + 80} ${FRONT - 4}`, OR, 6) +
          trait(`M${CX - 17} ${TOP - 5}L${CX + 17} ${TOP + 9}M${CX + 17} ${TOP - 5}L${CX - 17} ${TOP + 9}`, CREME, 5) + rond(CX, TOP - 10, 14, CREME) + `<rect x="${CX - 8}" y="${TOP - 3}" width="16" height="11" rx="4" fill="${CREME}"/>` + rond(CX - 5, TOP - 11, 3.4, NUIT) + rond(CX + 5, TOP - 11, 3.4, NUIT),
        couvre: true,
      }
    case 'astronaute': {
      const blanc = '#f1f3f8'
      return {
        ...h('pull', 'pantalon', 'bottes', blanc, blanc, c),
        derriere: `<rect x="${CX - 60}" y="${NY + 8}" width="120" height="${T - 14}" rx="16" fill="#b9c0cf"/>` + rond(CX, CY - 4, 88, blanc) + rond(CX, CY - 4, 78, '#5b78b8'),
        capuche: '#5b78b8',
        buste: `<rect x="${CX - 24}" y="${NY + 40}" width="48" height="32" rx="7" fill="#c6ccda"/>` + rond(CX - 12, NY + 52, 5, '#d8402f') + rond(CX + 1, NY + 52, 5, OR) + rond(CX + 14, NY + 52, 5, '#5fae6f') + `<rect x="${CX - 17}" y="${NY + 61}" width="34" height="5" rx="2.5" fill="#5b78b8"/>` + ceinture(c, CREME, NY + T - 18),
        cou: trait(`M${CX - 42} ${NY + 3}Q${CX} ${NY + 28} ${CX + 42} ${NY + 3}`, c, 13),
        vitre: `<circle cx="${CX}" cy="${CY - 4}" r="81" fill="#bfe3ff" opacity=".1"/><circle cx="${CX}" cy="${CY - 4}" r="83" fill="none" stroke="${blanc}" stroke-width="11"/>` + trait(`M${CX - 62} ${CY - 34}Q${CX - 50} ${CY - 62} ${CX - 24} ${CY - 70}`, '#ffffff', 8, ' opacity=".75"') + rond(CX - 87, CY, 13, c) + rond(CX + 87, CY, 13, c),
      }
    }
    case 'pompier':
      return {
        ...h('pull', 'pantalon', 'bottes', c, NUIT, '#1d1b29'),
        buste: trait(`M${CX} ${NY + 16}V${NY + T}`, fonce(c), 4) + bandes(NY + 44) + bandes(NY + 78),
        chapeau: calotte(68, TOP - 30, c, FRONT - 4) + forme(`M${CX - 9} ${TOP - 32}H${CX + 9}V${FRONT - 14}H${CX - 9}Z`, fonce(c, 0.2)) + forme(`M${CX - 80} ${FRONT + 2}Q${CX} ${FRONT - 40} ${CX + 80} ${FRONT + 2}Q${CX} ${FRONT - 16} ${CX - 80} ${FRONT + 2}Z`, fonce(c, 0.12), ` stroke="${fonce(c, 0.12)}" stroke-width="7" stroke-linejoin="round"`) +
          forme(`M${CX - 17} ${TOP - 14}H${CX + 17}V${TOP + 6}Q${CX + 14} ${TOP + 20} ${CX} ${TOP + 26}Q${CX - 14} ${TOP + 20} ${CX - 17} ${TOP + 6}Z`, OR) + forme(`M${CX} ${TOP - 8}C${CX + 4} ${TOP} ${CX + 11} ${TOP + 2} ${CX + 8} ${TOP + 12}Q${CX} ${TOP + 20} ${CX - 8} ${TOP + 12}C${CX - 10} ${TOP + 4} ${CX - 2} ${TOP + 2} ${CX} ${TOP - 8}Z`, '#d8402f'),
        couvre: true,
      }
    case 'chevalier': {
      const fer = '#b9c0cf'
      const tunique = `M${CX - 30} ${NY + 2}Q${CX} ${NY + 24} ${CX + 30} ${NY + 2}L${CX + 33} ${NY + T - 6}H${CX - 33}Z`
      return {
        ...h('pull', 'pantalon', 'bottes', fer, fer, '#8d95a8'),
        capuche: fer,
        derriere: trait(`M${CX + 4} ${TOP - 26}C${CX + 20} ${TOP - 58} ${CX + 66} ${TOP - 50} ${CX + 78} ${TOP - 6}`, c, 24) + trait(`M${CX + 14} ${TOP - 30}C${CX + 32} ${TOP - 48} ${CX + 56} ${TOP - 40} ${CX + 68} ${TOP - 8}`, clair(c, 0.35), 6),
        buste: forme(tunique, c) + ceinture('#8a5a36', OR) + etoile(CX, NY + 50, 17, OR),
        chapeau: calotte(68, TOP - 26, '#cdd3df', FRONT - 2) + trait(`M${CX - 66} ${FRONT - 4}Q${CX} ${FRONT - 22} ${CX + 66} ${FRONT - 4}`, '#8d95a8', 7) + trait(`M${CX - 34} ${TOP + 8}H${CX - 14}M${CX + 14} ${TOP + 8}H${CX + 34}M${CX - 30} ${TOP - 6}H${CX - 12}M${CX + 12} ${TOP - 6}H${CX + 30}`, '#7b8398', 5) + rond(CX - 65, FRONT - 2, 9, OR) + rond(CX + 65, FRONT - 2, 9, OR),
      }
    }
    case 'magicien': {
      const cone = `M${CX - 48} ${FRONT - 12}C${CX - 30} ${TOP - 10} ${CX - 10} ${TOP - 50} ${CX + 20} ${TOP - 56}C${CX + 16} ${TOP - 30} ${CX + 34} ${TOP} ${CX + 48} ${FRONT - 12}Z`
      return {
        ...h('robelongue', 'pantalon', 'bottes', c, fonce(c), fonce(c, 0.4)),
        derriere: cape(fonce(c, 0.2), assis),
        buste: etoile(CX - 20, NY + 42, 9, OR, 0.2) + etoile(CX + 18, NY + 56, 7, OR) + ceinture(OR, fonce(c, 0.3)),
        cou: attacheCape(fonce(c, 0.2)),
        chapeau: ovale(CX, FRONT - 9, 88, 15, fonce(c, 0.15)) + forme(cone, c) + decoupe(cone, etoile(CX - 10, TOP - 4, 9, OR, 0.2) + etoile(CX + 14, TOP - 28, 6, OR) + etoile(CX + 26, TOP + 8, 7, OR, 0.4)) + trait(`M${CX - 46} ${FRONT - 15}Q${CX} ${FRONT - 4} ${CX + 46} ${FRONT - 15}`, OR, 8),
        couvre: true,
      }
    }
    case 'fee':
      return {
        ...h('robe', 'collant', 'ballerines', c, clair(c, 0.6), fonce(c)),
        derriere: ailes(melange(c, '#c9b8ff', 0.55)),
        buste: ceinture(fonce(c, 0.15), OR, NY + 62) + etoile(CX - 18, NY + 40, 6, CREME) + etoile(CX + 16, NY + 46, 7, CREME, 0.3),
        chapeau: guirlande(c, true),
      }
    case 'robot': {
      const fer = '#c3cad8'
      const gris = '#8d95a8'
      const antenne = (s: number) => trait(`M${CX + s * 30} ${TOP - 8}L${CX + s * 40} ${TOP - 38}`, gris, 6) + rond(CX + s * 41, TOP - 42, 10, s < 0 ? '#d8402f' : OR)
      return {
        ...h('pull', 'pantalon', 'bottes', fer, fer, c),
        capuche: fer,
        derriere: antenne(-1) + antenne(1) + [-1, 1].map((s) => `<rect x="${CX + s * 76 - 11}" y="${CY - 20}" width="22" height="40" rx="8" fill="${c}"/>`).join(''),
        buste: `<rect x="${CX - 28}" y="${NY + 32}" width="56" height="42" rx="8" fill="${c}"/><rect x="${CX - 21}" y="${NY + 38}" width="42" height="15" rx="4" fill="${NUIT}"/>` + trait(`M${CX - 17} ${NY + 46}h8l4 -5l6 9l4 -4h12`, '#8fe39a', 3) +
          rond(CX - 14, NY + 63, 5, '#d8402f') + rond(CX, NY + 63, 5, OR) + rond(CX + 14, NY + 63, 5, '#5fae6f') + ceinture(gris, OR, NY + T - 18),
        chapeau: `<rect x="${CX - 40}" y="${TOP - 10}" width="80" height="20" rx="8" fill="${c}"/>` + [-24, 0, 24].map((x) => rond(CX + x, TOP, 4, clair(c, 0.6))).join(''),
      }
    }
    case 'noel': {
      const blanc = '#fffdf8'
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, NUIT),
        buste: decoupe(BUSTE, `<rect x="${CX - 9}" y="${NY}" width="18" height="${T + 8}" fill="${blanc}"/><rect x="90" y="${NY + T - 10}" width="120" height="20" fill="${blanc}"/>`) + ceinture(NUIT, OR, NY + 62),
        cou: trait(`M${CX - 30} ${NY + 5}Q${CX} ${NY + 28} ${CX + 30} ${NY + 5}`, blanc, 17),
        chapeau: forme(`M${CX - 60} ${FRONT - 6}C${CX - 52} ${TOP - 40} ${CX + 10} ${TOP - 62} ${CX + 52} ${TOP - 28}C${CX + 78} ${TOP - 8} ${CX + 86} ${TOP + 10} ${CX + 88} ${TOP + 30}L${CX + 60} ${FRONT - 6}Z`, c) + `<rect x="${CX - 70}" y="${n(FRONT - 20)}" width="140" height="25" rx="12.5" fill="${blanc}"/>` + rond(CX + 88, TOP + 36, 15, blanc),
        couvre: true,
      }
    }
    case 'panda': {
      const blanc = '#fbfaf6'
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, c),
        capuche: blanc, buste: ventre(blanc),
        derriere: [-1, 1].map((s) => rond(CX + s * 50, TOP - 12, 20, c) + rond(CX + s * 50, TOP - 11, 10, clair(c, 0.25))).join(''),
        chapeau: [-1, 1].map((s) => `<g transform="rotate(${s * 24} ${CX + s * 27} ${TOP + 3})">${ovale(CX + s * 27, TOP + 3, 10, 13, c)}</g>` + rond(CX + s * 26, TOP + 1, 4, blanc)).join('') + ovale(CX, TOP + 10, 6, 4.5, c),
      }
    }
    case 'renard': {
      const oreille = (s: number) => forme(`M${CX + s * 22} ${TOP - 6}L${CX + s * 52} ${TOP - 50}L${CX + s * 66} ${TOP + 16}Z`, c, ` stroke="${c}" stroke-width="8" stroke-linejoin="round"`) + forme(`M${CX + s * 38} ${TOP - 6}L${CX + s * 51} ${TOP - 32}L${CX + s * 58} ${TOP + 8}Z`, CREME) + trait(`M${CX + s * 47} ${TOP - 44}L${CX + s * 52} ${TOP - 50}L${CX + s * 55} ${TOP - 40}`, NUIT, 8)
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, NUIT),
        capuche: c, buste: ventre(CREME),
        derriere: oreille(-1) + oreille(1) + forme(`M${CX + 20} ${HANCHE - 4}C${CX + 60} ${HANCHE + 34} ${CX + 118} ${HANCHE + 14} ${CX + 108} ${HANCHE - 62}C${CX + 88} ${HANCHE - 40} ${CX + 66} ${HANCHE - 40} ${CX + 24} ${HANCHE - 30}Z`, c) + forme(`M${CX + 108} ${HANCHE - 62}C${CX + 116} ${HANCHE - 32} ${CX + 110} ${HANCHE - 10} ${CX + 98} ${HANCHE - 2}Q${CX + 92} ${HANCHE - 22} ${CX + 78} ${HANCHE - 41}Q${CX + 94} ${HANCHE - 46} ${CX + 108} ${HANCHE - 62}Z`, CREME),
        chapeau: [-1, 1].map((s) => rond(CX + s * 21, TOP + 1, 5, NUIT) + rond(CX + s * 21 + 1.5, TOP - 0.5, 1.6, CREME)).join('') + ovale(CX, TOP + 9, 7, 5, NUIT),
      }
    }
    case 'requin': {
      const dents = [-3, -2, -1, 0, 1, 2, 3].map((i) => forme(`M${CX + i * 13 - 7} ${n(TOP + 13 + i * i * 3.1)}L${CX + i * 12} ${n(TOP + 29 + i * i * 2.4)}L${CX + i * 13 + 7} ${n(TOP + 13 + i * i * 3.1)}Z`, '#ffffff', ' stroke="#ffffff" stroke-width="2" stroke-linejoin="round"')).join('')
      return {
        ...h('pull', 'pantalon', 'bottes'),
        capuche: c, buste: ventre('#f4f7fa') + trait(`M${CX - 38} ${NY + 42}q7 8 0 16M${CX - 31} ${NY + 40}q7 9 0 20M${CX + 38} ${NY + 42}q-7 8 0 16M${CX + 31} ${NY + 40}q-7 9 0 20`, fonce(c, 0.25), 3),
        derriere: forme(`M${CX - 22} ${TOP - 6}C${CX - 14} ${TOP - 34} ${CX + 4} ${TOP - 54} ${CX + 24} ${TOP - 56}C${CX + 14} ${TOP - 36} ${CX + 18} ${TOP - 18} ${CX + 28} ${TOP - 4}Z`, fonce(c, 0.12)) + forme(`M${CX + 22} ${HANCHE - 22}C${CX + 54} ${HANCHE - 12} ${CX + 74} ${HANCHE - 18} ${CX + 92} ${HANCHE - 58}Q${CX + 106} ${HANCHE - 22} ${CX + 92} ${HANCHE - 6}Q${CX + 110} ${HANCHE + 6} ${CX + 104} ${HANCHE + 34}C${CX + 78} ${HANCHE + 14} ${CX + 52} ${HANCHE + 24} ${CX + 20} ${HANCHE + 16}Z`, fonce(c, 0.12)),
        chapeau: dents + [-1, 1].map((s) => rond(CX + s * 33, TOP, 8, '#ffffff') + rond(CX + s * 32, TOP + 1, 4.4, NUIT)).join(''),
      }
    }
    case 'cuisinier': {
      const blanc = '#fdfdfb'
      const gris = '#dfe4ec'
      return {
        ...h('pull', 'pantalon', 'chaussons', blanc, '#6d7b93', NUIT),
        buste: trait(`M${CX + 18} ${NY + 16}Q${CX + 22} ${NY + 60} ${CX + 18} ${NY + T}`, gris, 3) + [44, 62, 80].flatMap((y) => [-9, 9].map((x) => rond(CX + x, NY + y, 3.8, c))).join(''),
        cou: trait(`M${CX - 27} ${NY + 5}Q${CX} ${NY + 27} ${CX + 27} ${NY + 5}`, c, 13) + forme(`M${CX} ${NY + 18}L${CX - 14} ${NY + 40}L${CX - 1} ${NY + 34}L${CX + 11} ${NY + 41}Z`, fonce(c, 0.12), ` stroke="${fonce(c, 0.12)}" stroke-width="4" stroke-linejoin="round"`) + rond(CX, NY + 18, 7, c),
        chapeau: [[-42, -14, 25], [42, -14, 25], [-19, -28, 27], [20, -28, 27], [0, -14, 34]].map(([x, y, r]) => rond(CX + x, TOP + y, r, blanc)).join('') + trait(`M${CX - 24} ${TOP - 4}q-3 -15 -11 -21M${CX + 24} ${TOP - 4}q3 -15 11 -21M${CX} ${TOP - 6}v-20`, gris, 4) +
          forme(`M${CX - 57} ${TOP - 4}Q${CX} ${TOP - 18} ${CX + 57} ${TOP - 4}L${CX + 60} ${FRONT}Q${CX} ${FRONT - 17} ${CX - 60} ${FRONT}Z`, blanc, ` stroke="${gris}" stroke-width="3" stroke-linejoin="round"`),
        couvre: true,
      }
    }
    case 'pecheur':
      return {
        ...h('pull', 'pantalon', 'bottes', c, c, fonce(c, 0.5)),
        buste: decoupe(BUSTE, `<rect x="90" y="${NY + T - 9}" width="120" height="14" fill="${fonce(c, 0.14)}"/>`) + trait(`M${CX} ${NY + 16}V${NY + T}`, fonce(c, 0.22), 4) + [40, 60, 80].map((y) => trait(`M${CX - 9} ${NY + y}h18`, '#5a4030', 5) + rond(CX - 9, NY + y, 4, CREME)).join('') + trait(`M${CX - 36} ${NY + 82}h16M${CX + 20} ${NY + 82}h16`, fonce(c, 0.25), 5),
        cou: forme(`M${CX - 31} ${NY - 1}Q${CX} ${NY + 27} ${CX + 31} ${NY - 1}L${CX + 34} ${NY + 13}L${CX + 9} ${NY + 34}L${CX} ${NY + 21}L${CX - 9} ${NY + 34}L${CX - 34} ${NY + 13}Z`, fonce(c, 0.14), ` stroke="${fonce(c, 0.14)}" stroke-width="4" stroke-linejoin="round"`),
        chapeau: calotte(62, TOP - 30, c, FRONT - 6) + trait(`M${CX} ${TOP - 30}V${FRONT - 22}M${CX - 30} ${TOP - 17}Q${CX - 38} ${TOP + 4} ${CX - 40} ${FRONT - 14}M${CX + 30} ${TOP - 17}Q${CX + 38} ${TOP + 4} ${CX + 40} ${FRONT - 14}`, fonce(c, 0.16), 3) + forme(`M${CX - 60} ${FRONT - 16}Q${CX} ${FRONT - 34} ${CX + 60} ${FRONT - 16}Q${CX + 84} ${FRONT + 4} ${CX + 82} ${FRONT + 16}Q${CX + 60} ${FRONT + 4} ${CX} ${FRONT - 4}Q${CX - 60} ${FRONT + 4} ${CX - 82} ${FRONT + 16}Q${CX - 84} ${FRONT + 4} ${CX - 60} ${FRONT - 16}Z`, fonce(c, 0.08)),
        couvre: true,
      }
    case 'sirene': {
      const ecaille = clair(c, 0.35)
      const bas = assis ? HANCHE + 38 : NY + T + L * 0.88
      const queue = formeJupe(bas, assis ? 38 : 34)
      let g = ''
      for (let y = NY + T - 8, j = 0; y < bas - 12; y += 15, j++) for (let i = -6; i < 7; i++) g += trait(`M${CX + i * 20 + (j % 2) * 10 - 9} ${n(y)}q9 12 18 0`, ecaille, 3.4)
      const lilas = '#a78be8'
      return {
        ...h('robelongue', 'pantalon', 'chaussons', c, c, ecaille),
        buste: decoupe(BUSTE, `<rect x="90" y="${NY - 10}" width="120" height="${T - 22}" fill="${lilas}"/>`) + decoupe(queue, g) + trait(`M${CX - 40} ${NY + 71}Q${CX} ${NY + 79} ${CX + 40} ${NY + 71}`, OR, 7) +
          [-24, -12, 0, 12, 24].map((x) => rond(CX + x, NY + 22 - (x * x) / 60, 3.6, CREME)).join('') + forme(`M${CX} ${NY + 62}C${CX - 26} ${NY + 52} ${CX - 17} ${NY + 32} ${CX} ${NY + 33}C${CX + 17} ${NY + 32} ${CX + 26} ${NY + 52} ${CX} ${NY + 62}Z`, '#f6b3cd') + trait(`M${CX} ${NY + 59}V${NY + 38}M${CX} ${NY + 59}L${CX - 10} ${NY + 41}M${CX} ${NY + 59}L${CX + 10} ${NY + 41}`, '#e889b0', 2.2),
        chapeau: trait(`M${CX - 44} ${TOP + 14}Q${CX} ${TOP - 12} ${CX + 44} ${TOP + 14}`, OR, 7) + [-38, -20, 20, 38].map((x) => rond(CX + x, TOP + 3 + Math.abs(x) * 0.16, 6, x % 19 ? '#fbf6ec' : '#f6b3cd')).join('') + etoile(CX, TOP - 4, 17, '#f0803c', 0.1) + rond(CX, TOP - 4, 4, '#ffd9b0'),
      }
    }
    case 'glaces': {
      const argent = '#dbe9f5'
      const pointes = [-2, -1, 0, 1, 2].map((i) => forme(`M${CX + i * 18 - 10} ${TOP + 4 + i * i}L${CX + i * 22} ${TOP - 42 + Math.abs(i) * 13}L${CX + i * 18 + 10} ${TOP + 4 + i * i}Z`, i % 2 ? argent : '#ffffff', ` stroke="${melange(c, '#ffffff', 0.35)}" stroke-width="3" stroke-linejoin="round"`)).join('')
      return {
        ...h('robelongue', 'pantalon', 'ballerines', c, CREME, argent),
        derriere: cape(clair(c, 0.75), assis), cou: trait(`M${CX - 32} ${NY + 5}Q${CX} ${NY + 29} ${CX + 32} ${NY + 5}`, '#ffffff', 17),
        buste: ceinture(argent, '#ffffff', NY + 62) + flocon(CX, NY + 45, 11, '#ffffff') + (assis ? '' : flocon(CX - 24, NY + 126, 11, '#ffffff') + flocon(CX + 22, NY + 146, 13, '#ffffff') + flocon(CX - 14, NY + 166, 8, '#ffffff', 2.4)),
        chapeau: pointes + trait(`M${CX - 46} ${TOP + 8}Q${CX} ${TOP - 6} ${CX + 46} ${TOP + 8}`, argent, 8) + rond(CX, TOP - 1, 6, c),
      }
    }
    case 'ninja': {
      const vif = luminosite(c) > 0.5 ? NUIT : '#d8402f'
      return {
        ...h('pull', 'pantalon', 'chaussons', c, c, NUIT),
        capuche: c,
        derriere: trait(`M${CX + 58} ${TOP + 22}Q${CX + 84} ${TOP + 12} ${CX + 104} ${TOP + 26}M${CX + 58} ${TOP + 24}Q${CX + 80} ${TOP + 34} ${CX + 92} ${TOP + 54}`, vif, 12),
        buste: trait(`M${CX - 24} ${NY + 10}L${CX + 14} ${NY + 74}M${CX + 24} ${NY + 10}L${CX - 6} ${NY + 60}`, fonce(c, 0.35), 6) + ceinture(vif, fonce(vif, 0.2)) + trait(`M${CX - 4} ${NY + T - 6}l-7 22M${CX + 4} ${NY + T - 6}l9 20`, vif, 8),
        chapeau: forme(`M${CX - 66} ${FRONT - 2}Q${CX} ${FRONT - 34} ${CX + 66} ${FRONT - 2}L${CX + 65} ${FRONT - 19}Q${CX} ${FRONT - 53} ${CX - 65} ${FRONT - 19}Z`, vif) + `<rect x="${CX - 21}" y="${n(FRONT - 38)}" width="42" height="19" rx="5" fill="#c6ccda"/>` + etoile(CX, FRONT - 28.5, 7, NUIT),
      }
    }
    case 'aviateur': {
      const foulard = luminosite(c) > 0.75 ? '#d8402f' : CREME
      const verre = (x: number) => ovale(x, TOP + 1, 18, 14.5, '#8fd0f0', ` stroke="${OR}" stroke-width="6"`) + trait(`M${x - 9} ${TOP - 2}q4 -6 10 -6`, '#ffffff', 3)
      return {
        ...h('pull', 'pantalon', 'bottes', c, '#c9b48c', fonce(c, 0.45)),
        buste: trait(`M${CX} ${NY + 16}V${NY + T}`, fonce(c, 0.4), 4) + trait(`M${CX - 34} ${NY + 74}h15M${CX + 19} ${NY + 74}h15`, fonce(c, 0.35), 5) + `<g transform="translate(${CX + 22} ${NY + 50})"><path d="M0-4Q14-12 20-4 12 4 0 3-12 4-20-4-14-12 0-4Z" fill="${OR}"/><circle r="5" fill="${OR}"/></g>`,
        cou: trait(`M${CX - 30} ${NY + 4}Q${CX} ${NY + 28} ${CX + 30} ${NY + 4}`, foulard, 17) + forme(`M${CX - 20} ${NY + 16}L${CX - 34} ${NY + 60}L${CX - 15} ${NY + 62}L${CX - 6} ${NY + 22}Z`, melange(foulard, '#8d95a8', 0.18)),
        chapeau: [-1, 1].map((s) => forme(`M${CX + s * 63} ${FRONT - 8}Q${CX + s * 70} ${CY + 26} ${CX + s * 52} ${CY + 38}Q${CX + s * 43} ${CY + 30} ${CX + s * 49} ${FRONT}Z`, fonce(c, 0.18))).join('') + calotte(66, TOP - 22, fonce(c, 0.08)) + trait(`M${CX - 63} ${FRONT - 11}Q${CX} ${TOP - 12} ${CX + 63} ${FRONT - 11}`, NUIT, 9) + verre(CX - 21) + verre(CX + 21),
        couvre: true,
      }
    }
  }
  return null
}

/** Des cheveux qui prennent de la place autour de la tête. */
export const volumineux = (t: Tenue) => t.cheveux.forme === 'boucles'

function habitsDe(t: Tenue, pose: Pose): Habits {
  const assis = pose === 'lire'
  const rien = { chapeau: '', couvre: false, derriere: '', buste: '', cou: '', visage: '', vitre: '', yeux: t.yeux, sansCol: false }
  const costume = deguiser(t.deguisement, assis)
  if (costume) return { ...rien, ...costume, sansCol: true }
  const [dessin, couvre] = chapeau(t.tete, volumineux(t))
  return { ...rien, haut: t.haut, bas: t.bas, pieds: t.pieds, chapeau: dessin, couvre, ...accessoire(t.plus, assis) }
}

// ---------- Peau ----------
const teinte = (peau: string) => {
  const mat = luminosite(peau) < 0.42
  return { peau, ombre: melange(peau, '#5a2410', 0.24), joue: '#d8603f', trait: mat ? '#2e1810' : '#5a2f1c', bouche: mat ? '#6e2a20' : '#9c3b2a' }
}
type Teinte = ReturnType<typeof teinte>

// ---------- Jambes et pieds ----------
function chaussure({ forme: f, couleur: c }: Choix, x: number, s: number): string {
  const y = NY + T + L + 2
  const px = x + s * 5
  switch (f) {
    case 'baskets':
      return ovale(px, y - 2, 22, 13, c) + `<rect x="${n(px - 23)}" y="${y + 1}" width="46" height="10" rx="5" fill="${contraste(c)}"/>` + trait(`M${n(px - 8)} ${y - 9}h16M${n(px - 7)} ${y - 4}h14`, contraste(c), 3)
    case 'bottes':
      return `<rect x="${n(x - 16.5)}" y="${y - 46}" width="33" height="50" rx="8" fill="${c}"/>` + ovale(px, y, 21.5, 12, c) + `<rect x="${n(x - 17)}" y="${y - 48}" width="34" height="11" rx="5.5" fill="${clair(c, 0.35)}"/>`
    case 'ballerines':
      return ovale(px, y + 1, 21, 9.5, c) + trait(`M${n(x - 14)} ${y - 7}Q${n(x)} ${y - 1} ${n(x + 14)} ${y - 7}`, c, 4) + rond(px, y - 3, 4, clair(c, 0.6))
    case 'lumineuses':
      return ovale(px, y + 8, 31, 9, '#ffe14d', ' opacity=".4"') + `<rect x="${n(px - 21)}" y="${y - 26}" width="36" height="24" rx="10" fill="${c}"/>` + ovale(px, y - 2, 23, 13, c) + `<rect x="${n(px - 24)}" y="${y + 1}" width="48" height="11" rx="5.5" fill="#fff3a0"/>` + ['#e85d9e', '#3a8ee6', '#2fb380'].map((q, i) => rond(px - 13 + i * 13, y + 6.5, 3.4, q)).join('') + trait(`M${n(px + 3)} ${y - 15}l-7 7h9l-7 7`, '#ffe14d', 3.6)
    case 'rollers':
      return `<rect x="${n(x - 16)}" y="${y - 46}" width="32" height="40" rx="9" fill="${c}"/>` + ovale(px, y - 11, 21, 11, c) + trait(`M${n(x - 9)} ${y - 36}h18M${n(x - 9)} ${y - 27}h18`, contraste(c), 4) + `<rect x="${n(px - 22)}" y="${y - 4}" width="44" height="6" rx="3" fill="#8d95a8"/>` + [-15, -5, 5, 15].map((d) => rond(px + d, y + 6, 5.2, d % 10 ? NUIT : contraste(c)) + rond(px + d, y + 6, 1.8, '#c6ccda')).join('')
    case 'neige':
      return `<rect x="${n(x - 16)}" y="${y - 40}" width="32" height="44" rx="10" fill="${c}"/>` + ovale(px, y, 21, 12, c) + `<rect x="${n(px - 22)}" y="${y + 4}" width="44" height="8" rx="4" fill="${fonce(c, 0.45)}"/>` + trait(`M${n(x - 10)} ${y - 24}h20M${n(x - 10)} ${y - 13}h20`, contraste(c), 4) + [-11, -4, 4, 11].map((d) => rond(x + d, y - 40, 6.5, '#fdfaf4')).join('')
    case 'chatons':
      return [-1, 1].map((k) => forme(`M${n(px + k * 5)} ${y - 9}L${n(px + k * 17)} ${y - 24}L${n(px + k * 21)} ${y - 4}Z`, c, ` stroke="${c}" stroke-width="4" stroke-linejoin="round"`) + forme(`M${n(px + k * 10)} ${y - 10}L${n(px + k * 16)} ${y - 18}L${n(px + k * 18)} ${y - 8}Z`, '#f6b3cd')).join('') + ovale(px, y, 23, 13, c) + rond(px - 7, y - 3, 2.6, NUIT) + rond(px + 7, y - 3, 2.6, NUIT) + ovale(px, y + 2, 3.2, 2.4, '#e8687f') + trait(`M${n(px - 11)} ${y + 3}l-8 -1M${n(px - 11)} ${y + 6}l-8 2M${n(px + 11)} ${y + 3}l8 -1M${n(px + 11)} ${y + 6}l8 2`, fonce(c, 0.45), 1.6)
    case 'dinos':
      return [-1, 0, 1].map((k) => forme(`M${n(px + k * 11 - 6)} ${y - 10}L${n(px + k * 12)} ${y - 25 + Math.abs(k) * 4}L${n(px + k * 11 + 6)} ${y - 10}Z`, OR, ` stroke="${OR}" stroke-width="3" stroke-linejoin="round"`)).join('') + ovale(px, y, 23, 13, c) + [-1, 1].map((k) => rond(px + k * 9, y - 5, 4.4, CREME) + rond(px + k * 9, y - 4.5, 2.2, NUIT)).join('') + [-12, 0, 12].map((d) => forme(`M${n(px + d - 4.5)} ${y + 6}h9l-4.500 7Z`, CREME)).join('')
    case 'lapins':
      return [-1, 1].map((k) => `<g transform="rotate(${k * 16} ${n(px + k * 9)} ${y - 8})">${ovale(px + k * 9, y - 18, 6, 14, c)}${ovale(px + k * 9, y - 17, 3, 9, '#f6b3cd')}</g>`).join('') + ovale(px, y, 23, 13, c) + rond(px - 7, y - 3, 2.6, NUIT) + rond(px + 7, y - 3, 2.6, NUIT) + ovale(px, y + 2, 3.4, 2.6, '#e8687f')
  }
  return ovale(px, y, 21.6, 11, c)
}

function jambes(h: Habits, t: Teinte, pose: Pose): string {
  const { forme: f, couleur: c } = h.bas
  const nues = f === 'short' || f === 'jupe' || f === 'tutu'
  const fond = nues ? t.peau : c
  const cote = (s: number): string => {
    if (pose === 'lire') {
      // Assis par terre, jambes vers nous.
      const x = CX + s * (SW * 0.42 + 4)
      const ext = L * 0.46
      const xe = x + s * 36
      const quad = (k: number) => {
        const [xf, w] = [x + (xe - x) * k, 20 + 5 * k]
        return `M${n(x - 20)} ${HANCHE - 30}L${n(x + 20)} ${HANCHE - 30}L${n(xf + w)} ${n(HANCHE + ext * k)}Q${n(xf)} ${n(HANCHE + ext * k + 12)} ${n(xf - w)} ${n(HANCHE + ext * k)}Z`
      }
      const y = HANCHE + ext + 12
      const p = h.pieds
      return forme(quad(1), fond) + (f === 'short' ? forme(quad(0.4), c) : '') + (f === 'collant' ? decoupe(quad(1), rayures(contraste(c), 40, 260, HANCHE - 20, HANCHE + 60, 16, 7)) : '') +
        (f === 'etoiles' ? decoupe(quad(1), [0.35, 0.8].map((k) => etoile(x + (xe - x) * k, HANCHE + ext * k - 6, 8, OR, k)).join('')) : '') +
        (p.forme === 'lapins' ? ovale(xe - 7, y - 24, 6, 13, p.couleur) + ovale(xe + 7, y - 24, 6, 13, p.couleur) : '') +
        ovale(xe, y, LW * 0.58, LW * 0.72, p.forme === 'baskets' ? contraste(p.couleur) : p.couleur) + (p.forme === 'baskets' ? ovale(xe, y - 3, 13, 16, p.couleur) : '') + (p.forme === 'lapins' ? rond(xe - 6, y - 4, 2.6, NUIT) + rond(xe + 6, y - 4, 2.6, NUIT) + ovale(xe, y + 2, 3.4, 2.6, '#e8687f') : '')
    }
    const x = CX + s * SW * 0.4
    const jambe = (y: number, haut: number, l: number, coul: string) => `<rect x="${n(x - l / 2)}" y="${y}" width="${l}" height="${n(haut)}" rx="13.5" fill="${coul}"/>`
    let g = jambe(HANCHE, L + 16, LW, fond)
    if (f === 'short') g += jambe(HANCHE - 6, 56, LW + 7, c)
    if (f === 'jogging') g += `<rect x="${n(x + s * 8 - 3)}" y="${HANCHE + 12}" width="6" height="${L - 22}" fill="${contraste(c)}"/>`
    if (f === 'salopette') g += `<rect x="${n(x - LW / 2 - 2)}" y="${NY + T + L - 26}" width="${LW + 4}" height="13" rx="5" fill="${clair(c, 0.35)}"/>`
    if (f === 'collant') g += rayures(contraste(c), x - LW / 2, x + LW / 2, NY + T + 4, NY + T + L - 6, 17, 8)
    if (f === 'jean') g += trait(`M${n(x + s * 11)} ${HANCHE + 14}V${NY + T + L - 24}`, clair(c, 0.35), 2.4, ' stroke-dasharray="5 6"') + `<rect x="${n(x - LW / 2 - 2.5)}" y="${NY + T + L - 27}" width="${LW + 5}" height="15" rx="5" fill="${clair(c, 0.55)}"/>`
    if (f === 'etoiles') g += [22, 46, 70].map((y, i) => etoile(x + (i % 2 ? 5 : -5) * s, HANCHE + y, 7, luminosite(c) > 0.7 ? '#e85d9e' : OR, i)).join('')
    if (f === 'cargo') g += `<rect x="${n(x + s * 5 - 10)}" y="${HANCHE + 34}" width="20" height="24" rx="4" fill="${fonce(c, 0.14)}"/><rect x="${n(x + s * 5 - 11)}" y="${HANCHE + 32}" width="22" height="9" rx="3.5" fill="${fonce(c, 0.3)}"/>` + rond(x + s * 5, HANCHE + 37, 2.2, OR)
    return g + chaussure(h.pieds, x, s)
  }
  return cote(-1) + cote(1)
}

// ---------- Buste ----------
const MANCHES_COURTES = ['tshirt', 'etoile', 'coeur', 'dinosaure', 'foot', 'robe', 'robepois']

function buste(h: Habits, pose: Pose): string {
  const { forme: f, couleur: c } = h.haut
  const sur = contraste(c)
  const assis = pose === 'lire'
  const colRond = (coul: string) => forme(`M126 ${NY + 4}Q${CX} ${NY + 26} 174 ${NY + 4}L170 ${NY}Q${CX} ${NY + 18} 130 ${NY}Z`, coul)
  const genou = NY + T + L * 0.42
  let g = forme(BUSTE, c)
  let col = colRond(sur === CREME && c === '#2f8f7a' ? OR : sur)

  if (f === 'rayures') g += decoupe(BUSTE, rayures(sur, 90, 210, NY + 16, NY + T, 20, 9))
  if (f === 'pois') g += decoupe(BUSTE, pois(sur))
  if (f === 'etoile') g += etoile(CX, NY + 58, 24, luminosite(c) > 0.55 && luminosite(c) < 0.76 ? CREME : c === OR ? CREME : OR, 0.1)
  if (f === 'coeur') g += coeur(CX, NY + 58, 1.35, c === '#e85d9e' || c === '#d8402f' ? CREME : '#e85d9e')
  if (f === 'dinosaure')
    g += `<g transform="translate(${CX - 2} ${NY + 60}) scale(.27)"><path d="M-120 40C-140 10-100-20-60-10-30-40 40-40 60-10 80-60 90-110 110-120 140-130 150-100 130-95 110-90 105-40 95 10 100 50 80 70 60 70V100H35V75H-30V100H-55V70C-80 70-100 60-120 40Z" fill="${luminosite(c) > 0.5 ? '#2f6f4a' : '#a8e07a'}"/><path d="M-60-10l10-26 12 24 10-26 12 24 10-26 12 24" fill="${OR}"/><circle cx="118" cy="-110" r="7" fill="${CREME}"/></g>`
  if (f === 'foot') g += decoupe(BUSTE, `<rect x="90" y="${NY + 28}" width="120" height="9" fill="${sur}"/>`) + trait(`M${CX - 14} ${NY + 50}H${CX + 12}L${CX - 5} ${NY + 86}`, sur, 9)
  if (f === 'mariniere') g += forme(BUSTE, CREME) + decoupe(BUSTE, rayures(c, 90, 210, NY + 26, NY + T, 13, 5.5))
  if (f === 'arcenciel') g += decoupe(BUSTE, ['#e8483f', '#f0803c', '#ffd23f', '#5fae6f', '#3a8ee6', '#8e6cef'].map((q, i) => `<rect x="90" y="${NY + 30 + i * 10}" width="120" height="10.500" fill="${q}"/>`).join(''))
  if (f === 'planetes')
    g += decoupe(BUSTE, [[-32, 28], [30, 26], [-8, 40], [-34, 84], [34, 88], [6, 90]].map(([x, y]) => etoile(CX + x, NY + y, 3.6, '#fff3b0')).join('') + rond(CX - 21, NY + 58, 10, '#f0803c') + rond(CX - 24, NY + 55, 3, '#f9b384') + rond(CX + 13, NY + 60, 15, OR) + `<g transform="rotate(-18 ${CX + 13} ${NY + 60})">${ovale(CX + 13, NY + 60, 24, 5, 'none', ` stroke="#f6b3cd" stroke-width="4"`)}</g>` + rond(CX - 2, NY + 82, 5, '#7cc7ee'))
  if (f === 'flocons') g += decoupe(BUSTE, `<rect x="90" y="${NY + 34}" width="120" height="3" fill="${sur}"/><rect x="90" y="${NY + 78}" width="120" height="3" fill="${sur}"/>` + [-30, 0, 30].map((x) => flocon(CX + x, NY + 57, x ? 10 : 14, sur)).join('') + [-40, -20, 0, 20, 40].map((x) => rond(CX + x, NY + 27, 2.6, sur) + rond(CX + x, NY + 89, 2.6, sur)).join(''))
  if (f === 'doudoune') {
    g += decoupe(BUSTE, [30, 48, 66, 84].map((y) => trait(`M${CX - 50} ${NY + y}Q${CX} ${NY + y + 9} ${CX + 50} ${NY + y}`, fonce(c, 0.22), 4) + trait(`M${CX - 34} ${NY + y - 7}q8 3 18 3M${CX + 12} ${NY + y - 4}q10 0 18 -3`, clair(c, 0.4), 4, ' opacity=".7"')).join('')) + trait(`M${CX} ${NY + 16}V${NY + T + 2}`, sur, 4)
    col = trait(`M${CX - 29} ${NY + 3}Q${CX} ${NY + 25} ${CX + 29} ${NY + 3}`, fonce(c, 0.12), 18) + rond(CX, NY + 24, 4, sur)
  }
  if (f === 'capuche') {
    const q = fonce(c, 0.18)
    g += forme(`M${CX - 30} ${NY + T - 12}L${CX - 22} ${NY + T - 40}H${CX + 22}L${CX + 30} ${NY + T - 12}Z`, q, ` stroke="${q}" stroke-width="6" stroke-linejoin="round"`)
    col = forme(`M${CX - 36} ${NY - 4}Q${CX} ${NY + 32} ${CX + 36} ${NY - 4}L${CX + 41} ${NY + 12}Q${CX} ${NY + 48} ${CX - 41} ${NY + 12}Z`, q) + trait(`M${CX - 9} ${NY + 30}v24M${CX + 9} ${NY + 30}v24`, sur, 3.5)
  }
  if (f === 'veste') {
    g += decoupe(BUSTE, `<path d="M${CX - 15} ${NY - 10}H${CX + 15}V${NY + T + 10}H${CX - 15}Z" fill="${sur}"/>`) + trait(`M${CX - 38} ${NY + 74}h16M${CX + 22} ${NY + 74}h16`, fonce(c), 5)
    col = forme(`M${CX - 24} ${NY - 4}L${CX - 7} ${NY + 26}L${CX - 34} ${NY + 22}ZM${CX + 24} ${NY - 4}L${CX + 7} ${NY + 26}L${CX + 34} ${NY + 22}Z`, fonce(c, 0.18)) + [44, 62, 80].map((y) => rond(CX - 22, NY + y - 8, 3.4, OR)).join('')
  }

  // Le bas : jupe, salopette, ou la jupe de la robe.
  const { forme: b, couleur: cb } = h.bas
  const enRobe = f === 'robe' || f === 'robepois' || f === 'robelongue'
  if (b === 'jupe' && !enRobe) {
    const d = formeJupe(assis ? HANCHE + 24 : genou - 6, assis ? 30 : 17, NY + T - 14)
    g += forme(d, cb) + decoupe(d, trait(`M${CX - 18} ${NY + T}L${CX - 27} ${genou + 20}M${CX} ${NY + T}V${genou + 20}M${CX + 18} ${NY + T}L${CX + 27} ${genou + 20}`, fonce(cb, 0.16), 4) + `<rect x="80" y="${NY + T - 16}" width="140" height="10" fill="${fonce(cb, 0.16)}"/>`)
  }
  if (b === 'tutu' && !enRobe) {
    const etage = (y: number, ampleur: number, q: string) => {
      const [t0, l, m] = [NY + T - 14, SW + ampleur, 7]
      const pas = (2 * l) / m
      return forme(`M${CX - SW + 5} ${t0}H${CX + SW - 5}L${CX + l} ${n(y)}` + Array.from({ length: m }, () => `q${n(-pas / 2)} 14 ${n(-pas)} 0`).join('') + 'Z', q)
    }
    const y = assis ? HANCHE + 10 : HANCHE + 34
    g += etage(y, 36, clair(cb, 0.45)) + etage(y - 9, 31, clair(cb, 0.22)) + etage(y - 18, 24, cb) + `<rect x="${CX - SW + 5}" y="${NY + T - 18}" width="${2 * SW - 10}" height="11" rx="5" fill="${fonce(cb, 0.18)}"/>`
  }
  if (b === 'salopette' && !enRobe) {
    g += decoupe(BUSTE, `<rect x="90" y="${NY + 78}" width="120" height="40" fill="${cb}"/>`) + `<rect x="${CX - 27}" y="${NY + 42}" width="54" height="52" rx="8" fill="${cb}"/>` + trait(`M${CX - 23} ${NY + 48}L${CX - 29} ${NY + 6}M${CX + 23} ${NY + 48}L${CX + 29} ${NY + 6}`, cb, 10) +
      `<rect x="${CX - 14}" y="${NY + 58}" width="28" height="20" rx="5" fill="${clair(cb, 0.2)}"/>` + rond(CX - 22, NY + 50, 4.5, OR) + rond(CX + 22, NY + 50, 4.5, OR)
  }
  if (enRobe) {
    const longue = f === 'robelongue'
    const d = formeJupe(assis ? HANCHE + (longue ? 38 : 26) : longue ? NY + T + L * 0.88 : genou, assis ? 38 : longue ? 34 : 21)
    const bas = assis ? HANCHE + (longue ? 38 : 26) : longue ? NY + T + L * 0.88 : genou
    g += forme(d, c) + (f === 'robepois' ? decoupe(BUSTE, pois(sur)) + decoupe(d, pois(sur)) : '') + decoupe(d, trait(`M60 ${n(bas - 6)}Q${CX} ${n(bas + 8)} 240 ${n(bas - 6)}`, longue ? clair(c, 0.5) : fonce(c, 0.14), 9))
  }
  return g + h.buste + (h.sansCol ? '' : col) + h.cou
}

// ---------- Bras ----------
interface Bras { devant: string; derriere: string }

function brasDe(h: Habits, t: Teinte, pose: Pose, tenu: string): Bras {
  const courte = MANCHES_COURTES.includes(h.haut.forme)
  // Les manches d'une marinière sont blanches, comme elle.
  const c = h.haut.forme === 'mariniere' ? CREME : h.haut.couleur
  const un = (x0: number, x1: number, y1: number, plie = 0) => {
    const y0 = EPAULE
    const [mx, my] = [(x0 + x1) / 2 + plie, (y0 + y1) / 2 + Math.abs(plie) * 0.3]
    const tout = trait(`M${n(x0)} ${y0}Q${n(mx)} ${n(my)} ${n(x1)} ${n(y1)}`, courte ? t.peau : c, courte ? AW - 3 : AW)
    const main = rond(x1, y1, 12.5, t.peau)
    if (!courte) return tout + main
    // Manche courte : la première partie du bras.
    const k = 0.36
    const [ax, ay] = [x0 + (mx - x0) * k, y0 + (my - y0) * k]
    const [bx, by] = [mx + (x1 - mx) * k, my + (y1 - my) * k]
    return tout + main + trait(`M${n(x0)} ${y0}Q${n(ax)} ${n(ay)} ${n(ax + (bx - ax) * k)} ${n(ay + (by - ay) * k)}`, c, AW + 3)
  }
  const lelong = (x: number, s: number) => un(x, CX + s * (SW + 10), NY + T - 4)
  switch (pose) {
    case 'coucou':
      return { derriere: lelong(XG, -1) + `<g class="bras" style="transform-origin:${n(XD)}px ${EPAULE}px">${un(XD, XD + 84, EPAULE - 66)}</g>`, devant: '' }
    case 'conduire':
      return { derriere: un(XG, XG - 34, EPAULE - 74) + un(XD, XD + 34, EPAULE - 74), devant: '' }
    case 'ecrire':
    case 'peindre': {
      const [hx, hy] = [CX + SW + 56, NY + 10]
      return { derriere: lelong(XG, -1), devant: `<g transform="translate(${hx} ${hy})">${tenu}</g>` + un(XD, hx, hy, 10) }
    }
    case 'lire': {
      const hy = NY + T * 0.55
      const pouce = (x: number) => `<rect x="${x}" y="${hy - 8}" width="12" height="22" rx="6" fill="${t.peau}"/>`
      return { derriere: '', devant: un(XG, CX - 70, hy + 4, -30) + un(XD, CX + 70, hy + 4, 30) + `<g transform="translate(${CX} ${hy})">${tenu}</g>` + pouce(CX - 66) + pouce(CX + 54) }
    }
  }
  return { derriere: lelong(XG, -1) + lelong(XD, 1), devant: '' }
}

// ---------- Tête ----------
const VISAGE = `M${CX - W} ${CY}C${CX - W} ${n(CY - H * 1.33)} ${CX + W} ${n(CY - H * 1.33)} ${CX + W} ${CY}C${CX + W} ${n(CY + H * 0.6)} ${CX + 28} ${CY + H} ${CX} ${CY + H}C${CX - 28} ${CY + H} ${CX - W} ${n(CY + H * 0.6)} ${CX - W} ${CY}Z`

function couronneDeBoucles(rx: number, ry: number, cy: number, nb: number, r: number, de: number, a: number, ecart: number) {
  return Array.from({ length: nb }, (_, i) => {
    const angle = ((de + ((a - de) * i) / (nb - 1)) * Math.PI) / 180
    return [CX + rx * Math.cos(angle), cy + ry * Math.sin(angle), r + (i % 2 ? ecart : -ecart)]
  })
}
const touffe = (x: number, y: number, r: number, c: string) =>
  rond(x, y, r, c) + Array.from({ length: 9 }, (_, i) => rond(x + r * 0.82 * Math.cos(i * 0.698), y + r * 0.82 * Math.sin(i * 0.698), r * 0.4, c)).join('')

/** Cheveux derrière la tête et, à part, ceux qui passent derrière le corps. */
function cheveuxDerriere(t: Tenue, h: Habits): { corps: string; tete: string } {
  const { forme: f, couleur: c } = t.cheveux
  const reflet = clair(c, 0.2)
  if (h.capuche) return { corps: '', tete: ovale(CX, CY - 6, W + 20, H + 20, h.capuche) + ovale(CX, CY - 2, W + 6, H + 6, fonce(h.capuche, 0.3)) }
  const calot = ovale(CX, CY - H * 0.3, W + (f === 'rase' ? 2 : 6), H * 0.78 + (f === 'rase' ? 3 : 10), f === 'rase' ? melange(c, t.peau, 0.3) : c)
  switch (f) {
    case 'boucles': {
      const haut = couronneDeBoucles(W + 12, H + 7.2, CY - 8, 18, 22, -205, 25, 3).filter(([, y]) => !h.couvre || y > CY - 44)
      const bas = couronneDeBoucles(W + 14, H - 14, CY + 18, 6, 16, 10, 170, 2)
      return { corps: '', tete: ovale(CX, CY - 8, W + 12, H + 7.2, c) + [...haut, ...bas].map(([x, y, r]) => rond(x, y, r, c)).join('') }
    }
    case 'afro': {
      const [rx, ry] = h.chapeau && !h.couvre ? [W + 17, H + 11] : [W + 27, H + 23]
      const tour = couronneDeBoucles(rx, ry, CY - 14, 26, 13, -210, 30, 1.5).filter(([, y]) => !h.couvre || y > CY - 40)
      const fond = h.couvre ? ovale(CX, CY + 2, W + 18, H * 0.66, c) : ovale(CX, CY - 14, rx, ry, c)
      return { corps: '', tete: fond + ovale(CX, CY + 14, W + 15, H * 0.6, c) + tour.map(([x, y, r]) => rond(x, y, r, c)).join('') + tour.filter((_, i) => i % 3 === 1).map(([x, y]) => trait(`M${n(x - 5)} ${n(y - 2)}q5 -6 10 0`, reflet, 2.6, ' opacity=".6"')).join('') }
    }
    case 'macarons': {
      const [x, y] = h.couvre ? [W + 12, CY + 30] : [38, TOP - 12]
      const un = (s: number) => rond(CX + s * x, y, 21, c) + trait(`M${n(CX + s * x - 11)} ${n(y + 2)}a11 11 0 1 1 11 11a6 6 0 1 1 3 -11`, reflet, 3.4) + ovale(CX + s * (h.couvre ? x - 6 : x - 5), h.couvre ? y - 17 : y + 17, 11, 5, '#e85d9e')
      return { corps: '', tete: un(-1) + un(1) + calot }
    }
    case 'queue': {
      const haut = h.couvre ? CY + 20 : TOP - 6
      return { corps: forme(`M${CX + 20} ${haut}C${CX + 60} ${haut - 34} ${CX + 104} ${haut + 6} ${CX + 92} ${haut + 70}C${CX + 88} ${haut + 104} ${CX + 96} ${haut + 118} ${CX + 106} ${haut + 130}C${CX + 76} ${haut + 132} ${CX + 58} ${haut + 108} ${CX + 58} ${haut + 74}Q${CX + 58} ${haut + 34} ${CX + 26} ${haut + 24}Z`, c) + trait(`M${CX + 66} ${haut + 6}Q${CX + 82} ${haut + 34} ${CX + 74} ${haut + 84}`, reflet, 4.5, ' opacity=".7"'), tete: calot + (h.couvre ? '' : ovale(CX + 27, TOP + 2, 9, 14, '#e85d9e', ` transform="rotate(-38 ${CX + 27} ${TOP + 2})"`)) }
    }
    case 'perles': {
      const couleurs = ['#e85d9e', '#ffd23f', '#3a8ee6', '#5fae6f']
      const une = (s: number, k: number) => {
        const [x, bas] = [CX + s * (W + 1 + k * 9), CY + 78 - k * 9]
        return trait(`M${CX + s * (W - 6 + k * 3)} ${CY - 24}Q${n(x + s * 4)} ${CY + 10} ${n(x)} ${bas}`, k % 2 ? reflet : c, 9) + [0, 1, 2].map((i) => rond(x, bas + i * 9, 5.4, couleurs[(i + k) % 4])).join('')
      }
      return { corps: '', tete: calot + [2, 1, 0].map((k) => une(-1, k) + une(1, k)).join('') }
    }
    case 'longs':
      return { corps: forme(`M${CX - W - 14} ${CY - 6}C${CX - W - 20} ${TOP - 30} ${CX + W + 20} ${TOP - 30} ${CX + W + 14} ${CY - 6}L${CX + W + 20} ${CY + H + 50}Q${CX} ${CY + H + 66} ${CX - W - 20} ${CY + H + 50}Z`, c), tete: '' }
    case 'carre':
      return { corps: '', tete: ovale(CX, CY - H * 0.3, W + 10, H * 0.78 + 14, c) + forme(`M${CX - W - 13} ${CY - 26}Q${CX - W - 18} ${CY + 40} ${CX - W + 4} ${CY + 52}L${CX - W + 14} ${CY - 10}ZM${CX + W + 13} ${CY - 26}Q${CX + W + 18} ${CY + 40} ${CX + W - 4} ${CY + 52}L${CX + W - 14} ${CY - 10}Z`, c) }
    case 'tresses': {
      const une = (s: number) => [0, 1, 2, 3, 4].map((i) => ovale(CX + s * (W + 9 + (i % 2) * 3), CY + 22 + i * 17, 12 - i * 0.8, 12, i % 2 ? reflet : c)).join('') + rond(CX + s * (W + 10), CY + 104, 7, '#e85d9e') + ovale(CX + s * (W + 11), CY + 114, 8, 10, c)
      return { corps: '', tete: calot + une(-1) + une(1) }
    }
    case 'couettes': {
      const y = h.couvre ? CY + 14 : CY - 44
      return { corps: '', tete: calot + touffe(CX - W - 20, y, 26, c) + touffe(CX + W + 20, y, 26, c) + rond(CX - W - 1, y + 4, 8, '#e85d9e') + rond(CX + W + 1, y + 4, 8, '#e85d9e') }
    }
    case 'chignon':
      return { corps: '', tete: (h.couvre ? '' : touffe(CX, TOP - 18, 25, c)) + calot }
    case 'crete':
      return { corps: '', tete: h.couvre ? '' : [-2, -1, 0, 1, 2].map((i) => forme(`M${CX + i * 13 - 13} ${TOP + 14}L${CX + i * 19} ${TOP - 40 + Math.abs(i) * 11}L${CX + i * 13 + 13} ${TOP + 14}Z`, i % 2 ? reflet : c, ` stroke="${i % 2 ? reflet : c}" stroke-width="7" stroke-linejoin="round"`)).join('') }
  }
  return { corps: '', tete: calot }
}

function cheveuxDevant(t: Tenue, h: Habits): string {
  const { forme: f, couleur: c } = t.cheveux
  const reflet = clair(c, 0.18)
  if (f === 'boucles') {
    const frange = couronneDeBoucles(W * 0.85, H * 0.3, CY - H * 0.72, 7, 17, 195, 345, 2)
    return frange.map(([x, y, r]) => rond(x, y, r, c)).join('') + ovale(CX, TOP + 8, W * 0.9, 18, c) + frange.slice(1, 6).map(([x, y]) => trait(`M${n(x - 8)} ${n(y - 5)}q8 -7 16 0`, reflet, 3, ' opacity=".7"')).join('')
  }
  if (f === 'afro') {
    const frange = couronneDeBoucles(W * 0.88, H * 0.3, CY - H * 0.7, 9, 12, 190, 350, 1.5)
    return ovale(CX, TOP + 6, W * 0.92, 18, c) + frange.map(([x, y, r]) => rond(x, y, r, c)).join('') + frange.slice(1, 8).map(([x, y]) => trait(`M${n(x - 5)} ${n(y - 4)}q5 -6 10 0`, reflet, 2.6, ' opacity=".6"')).join('')
  }
  if (f === 'longs' || f === 'carre')
    return forme(`M${CX - W - 8} ${CY + 16}C${CX - W - 10} ${TOP - 34} ${CX + W + 10} ${TOP - 34} ${CX + W + 8} ${CY + 10}C${CX + W - 5} ${n(CY - H * 0.5)} ${CX + 12} ${n(CY - H * 0.62)} ${CX - 12} ${n(CY - H * 0.55)}C${CX - 34} ${n(CY - H * 0.5)} ${CX - W + 4} ${n(CY - H * 0.2)} ${CX - W - 8} ${CY + 16}Z`, c) + trait(`M${CX - 28} ${TOP + 3}q28 -11 54 3`, reflet, 5, ' opacity=".7"')
  if (f === 'crete' && !h.couvre)
    return forme(`M${CX - 20} ${TOP + 30}L${CX - 24} ${TOP - 4}Q${CX} ${TOP - 16} ${CX + 24} ${TOP - 4}L${CX + 20} ${TOP + 30}Q${CX + 8} ${TOP + 18} ${CX} ${TOP + 34}Q${CX - 8} ${TOP + 18} ${CX - 20} ${TOP + 30}Z`, c) + forme(`M${CX - W} ${CY - 14}Q${CX - W + 2} ${TOP + 16} ${CX - 24} ${TOP + 4}Q${CX - 40} ${TOP + 26} ${CX - W} ${CY - 14}ZM${CX + W} ${CY - 14}Q${CX + W - 2} ${TOP + 16} ${CX + 24} ${TOP + 4}Q${CX + 40} ${TOP + 26} ${CX + W} ${CY - 14}Z`, c, ' opacity=".55"')
  const ras = `M${CX - W} ${CY - 14}C${CX - W} ${n(CY - H * 1.42)} ${CX + W} ${n(CY - H * 1.42)} ${CX + W} ${CY - 14}L${CX + W - 6} ${n(CY - H * 0.45)}Q${CX + W / 2} ${n(CY - H * 0.62)} ${CX} ${n(CY - H * 0.62)}Q${CX - W / 2} ${n(CY - H * 0.62)} ${CX - W + 6} ${n(CY - H * 0.45)}Z`
  // Les coupes de garçon : les côtés presque ras, et le dessus à chacun. Sous un chapeau, il ne reste que les côtés.
  const cotes = forme(ras, melange(c, t.peau, 0.3))
  if (f === 'rase' || (h.couvre && ['bouclettes', 'brosse', 'raie', 'epis', 'houppe', 'locks', 'eclair', 'miniafro'].includes(f))) return cotes
  const front = CY - H * 0.62
  switch (f) {
    case 'bouclettes': {
      const rangs = [...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => [CX + i * 15, TOP - 5 + i * i * 2.6, 13]), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => [CX + i * 14, TOP + 9 + i * i * 1.9, 11])]
      return cotes + ovale(CX, TOP + 8, W * 0.82, 17, c) + rangs.map(([x, y, r]) => rond(n(x), n(y), r, c)).join('') + rangs.map(([x, y], i) => trait(`M${n(x - 6)} ${n(y - 1)}q5 -8 11 -1`, reflet, 2.8, i % 2 ? '' : ' opacity=".6"')).join('')
    }
    case 'brosse':
      return cotes + forme(`M${CX - W + 3} ${n(front + 5)}L${CX - W - 1} ${TOP - 14}Q${CX - W} ${TOP - 25} ${CX - W + 12} ${TOP - 26}Q${CX} ${TOP - 32} ${CX + W - 12} ${TOP - 26}Q${CX + W} ${TOP - 25} ${CX + W + 1} ${TOP - 14}L${CX + W - 3} ${n(front + 5)}Q${CX} ${n(front - 9)} ${CX - W + 3} ${n(front + 5)}Z`, c) +
        Array.from({ length: 9 }, (_, i) => trait(`M${CX - 40 + i * 10} ${TOP - 18 + (i % 2) * 7}v9`, reflet, 3, ' opacity=".6"')).join('')
    case 'raie':
      return cotes + forme(`M${CX - 27} ${n(front + 3)}Q${CX - 34} ${TOP - 6} ${CX - 22} ${TOP - 12}C${CX + 10} ${TOP - 34} ${CX + W + 6} ${TOP - 18} ${CX + W + 4} ${CY - 26}Q${CX + W - 4} ${n(front + 6)} ${CX + W - 16} ${n(front + 7)}Q${CX + 4} ${n(front + 6)} ${CX - 27} ${n(front + 3)}Z`, c) +
        forme(`M${CX - 29} ${n(front + 2)}Q${CX - 36} ${TOP - 4} ${CX - 26} ${TOP - 9}Q${CX - W + 2} ${TOP + 2} ${CX - W} ${CY - 22}Q${CX - 42} ${n(front + 4)} ${CX - 29} ${n(front + 2)}Z`, c) +
        trait(`M${CX - 16} ${TOP + 1}Q${CX + 16} ${TOP - 16} ${CX + 38} ${TOP + 6}M${CX - 12} ${TOP + 12}Q${CX + 14} ${TOP + 1} ${CX + 34} ${TOP + 17}`, reflet, 3.5, ' opacity=".7"')
    case 'epis':
      return cotes + [-3, -2, -1, 0, 1, 2, 3].map((i) => forme(`M${CX + i * 14 - 13} ${n(TOP + 14 + i * i * 1.2)}L${CX + i * 18 + 7} ${n(TOP - 28 + i * i * 3)}L${CX + i * 14 + 13} ${n(TOP + 14 + i * i * 1.2)}Z`, c, ` stroke="${c}" stroke-width="7" stroke-linejoin="round"`)).join('') +
        [-2, -1, 0, 1, 2].map((i) => forme(`M${CX + i * 17 - 10} ${TOP + 8}L${CX + i * 17 + 4} ${n(front + 7)}L${CX + i * 17 + 11} ${TOP + 8}Z`, c, ` stroke="${c}" stroke-width="4" stroke-linejoin="round"`)).join('') +
        [-2, 0, 2].map((i) => trait(`M${CX + i * 15} ${TOP + 6}L${CX + i * 18 + 4} ${n(TOP - 14 + i * i * 3)}`, reflet, 3, ' opacity=".7"')).join('')
    case 'houppe':
      return cotes + forme(`M${CX - W + 6} ${n(front + 4)}C${CX - W - 6} ${TOP - 18} ${CX - 30} ${TOP - 40} ${CX + 8} ${TOP - 42}C${CX + 40} ${TOP - 44} ${CX + 56} ${TOP - 20} ${CX + W - 8} ${n(front + 4)}Q${CX + 26} ${n(front - 6)} ${CX} ${n(front - 5)}Q${CX - 26} ${n(front - 6)} ${CX - W + 6} ${n(front + 4)}Z`, c) +
        trait(`M${CX - 34} ${TOP + 10}C${CX - 36} ${TOP - 14} ${CX - 14} ${TOP - 28} ${CX + 12} ${TOP - 29}M${CX - 14} ${TOP + 8}C${CX - 14} ${TOP - 8} ${CX + 2} ${TOP - 16} ${CX + 24} ${TOP - 15}M${CX + 10} ${TOP + 8}Q${CX + 14} ${TOP - 2} ${CX + 32} ${TOP - 2}`, reflet, 4, ' opacity=".7"')
    case 'locks':
      return cotes + ovale(CX, TOP + 6, W * 0.84, 18, c) + [-3, -2, -1, 0, 1, 2, 3].map((i) => trait(`M${CX + i * 13} ${n(TOP + 2 + i * i * 1.4)}Q${CX + i * 19} ${n(TOP - 24 + i * i * 2)} ${CX + i * 21 + (i < 0 ? -6 : 6)} ${n(TOP - 14 + i * i * 4)}`, i % 2 ? reflet : c, 12)).join('') +
        [-2, -1, 0, 1, 2].map((i) => trait(`M${CX + i * 16} ${TOP + 2}Q${CX + i * 19 + 4} ${TOP + 12} ${CX + i * 18} ${n(front + 2 + Math.abs(i) * 3)}`, i % 2 ? c : reflet, 10)).join('')
    case 'eclair':
      return cotes + forme(`M${CX - W + 3} ${n(front + 3)}C${CX - W} ${TOP - 16} ${CX + W} ${TOP - 16} ${CX + W - 3} ${n(front + 3)}Q${CX} ${n(front - 9)} ${CX - W + 3} ${n(front + 3)}Z`, c) +
        trait(`M${CX + 38} ${TOP - 3}L${CX + 27} ${TOP + 11}L${CX + 40} ${TOP + 12}L${CX + 29} ${TOP + 27}`, luminosite(c) > 0.5 ? NUIT : '#ffd23f', 5) + Array.from({ length: 16 }, (_, i) => rond(CX - 38 + ((i * 29) % 58), TOP + 2 + ((i * 17) % 15), 1.6, reflet)).join('')
    case 'miniafro': {
      const rangs = [...[-3, -2, -1, 0, 1, 2, 3].map((i) => [CX + i * 17, TOP - 12 + i * i * 4.2, 15]), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => [CX + i * 14, TOP + 9 + i * i * 1.8, 11])]
      return cotes + ovale(CX, TOP + 6, W * 0.98, 25, c) + rangs.map(([x, y, r]) => rond(n(x), n(y), r, c)).join('') + rangs.map(([x, y], i) => trait(`M${n(x - 4)} ${n(y - 3)}q4 -5 8 0`, reflet, 2.4, i % 2 ? '' : ' opacity=".6"')).join('')
    }
  }
  // Cheveux courts, ou tirés en arrière (tresses, couettes, chignon).
  const g = forme(ras, c)
  if (f === 'courts') {
    // Petits reflets semés toujours aux mêmes endroits.
    const points = Array.from({ length: 34 }, (_, i) => rond(CX - 40 + ((i * 37) % 81), TOP + 2 + ((i * 53) % 19), 1.6, reflet)).join('')
    return g + points + forme(`M${CX - W - 3} ${CY - 24}l8 -2 -2 24 -5 -2ZM${CX + W + 3} ${CY - 24}l-8 -2 2 24 5 -2Z`, c, ' opacity=".45"')
  }
  return g + trait(`M${CX - 26} ${TOP + 22}Q${CX - 20} ${TOP + 4} ${CX - 4} ${TOP - 4}M${CX + 26} ${TOP + 22}Q${CX + 20} ${TOP + 4} ${CX + 4} ${TOP - 4}`, reflet, 3.5, ' opacity=".7"')
}

function lunettes({ forme: f, couleur: c }: Choix): string {
  if (f === 'rien') return ''
  const [g, d] = [CX - EX, CX + EX]
  const branches = trait(`M${n(g - 16)} ${EY - 3}L${CX - W + 2} ${EY - 6}M${n(d + 16)} ${EY - 3}L${CX + W - 2} ${EY - 6}`, c, 4)
  const pont = trait(`M${n(g + 15.9)} ${EY - 2}Q${CX} ${EY - 7} ${n(d - 15.9)} ${EY - 2}`, c, 4)
  const eclat = trait(`M${n(g - 9.5)} ${EY - 7}q4 -5 10 -6M${n(d - 9.5)} ${EY - 7}q4 -5 10 -6`, '#ffffff', 2.4, ' opacity=".6"')
  const deux = (un: (x: number) => string) => un(g) + un(d)
  switch (f) {
    case 'carrees':
      return pont + branches + deux((x) => `<rect x="${n(x - 16)}" y="${EY - 13}" width="32" height="26" rx="6" fill="#ffffff" fill-opacity=".14" stroke="${c}" stroke-width="4.5"/>`) + eclat
    case 'soleil':
      return pont + branches + deux((x) => `<path d="M${n(x - 17)} ${EY - 11}H${n(x + 17)}Q${n(x + 18)} ${EY + 15} ${n(x)} ${EY + 15}Q${n(x - 18)} ${EY + 15} ${n(x - 17)} ${EY - 11}Z" fill="#2b2838" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`) + eclat
    case 'etoiles':
      return trait(`M${n(g)} ${EY - 2}H${n(d)}`, c, 5) + branches + deux((x) => etoile(x, EY, 21, c) + etoile(x, EY, 13, clair(c, 0.7))) + deux((x) => ovale(x, EY + 1, 4.6, 5.6, '#24170f') + rond(x + 1.6, EY - 1, 1.7, '#ffffff'))
    case 'coeurs':
      return trait(`M${n(g)} ${EY - 5}H${n(d)}`, c, 5) + branches + deux((x) => coeur(x, EY + 2, 1.14, c) + coeur(x, EY + 1, 0.76, clair(c, 0.7))) + deux((x) => ovale(x, EY, 4.6, 5.6, '#24170f') + rond(x + 1.6, EY - 2, 1.7, '#ffffff'))
  }
  return deux((x) => `<circle cx="${n(x)}" cy="${EY}" r="15.9" fill="none" stroke="${c}" stroke-width="4"/>`) + pont + branches + eclat
}

function traits(t: Tenue, p: Teinte, rit: boolean, cils: boolean): string {
  const sourcil = luminosite(t.cheveux.couleur) > 0.6 ? '#8a5f2e' : fonce(t.cheveux.couleur, 0.3)
  const oeil = (s: number) => {
    const x = CX + s * EX
    return (rit
      ? trait(`M${n(x - 7)} ${EY + 2}Q${n(x)} ${EY - 7} ${n(x + 7)} ${EY + 2}`, '#24170f', 3.4)
      : ovale(x, EY, 5.2, 6.2, '#24170f') + rond(x + 2, EY - 2.5, 2, '#ffffff') + trait(`M${n(x - 7.7)} ${EY - 4.2}Q${n(x)} ${EY - 10.2} ${n(x + 7.7)} ${EY - 4.2}`, '#24170f', 2, ' opacity=".55"')) +
      (cils ? trait(`M${n(x + s * 4)} ${EY - 5}l${s * 5} -4`, '#24170f', 2) : '')
  }
  const [bo, bq, bi] = rit ? [-19, -25, -20] : [-17, -23, -18]
  const my = n(CY + H * 0.62)
  const nez = n(CY + H * 0.36 + 4)
  const sourire = `M${CX - 16} ${my - 3}Q${CX} ${my + 26} ${CX + 16} ${my - 3}Z`
  return oeil(-1) + oeil(1) +
    trait(`M${n(CX - EX - 11)} ${EY + bo}Q${n(CX - EX)} ${EY + bq} ${n(CX - EX + 10)} ${EY + bi}M${n(CX + EX - 10)} ${EY + bi}Q${n(CX + EX)} ${EY + bq} ${n(CX + EX + 11)} ${EY + bo}`, sourcil, 3.5) +
    trait(`M${CX - 4} ${nez}q4 4 8 0`, p.trait, 2.6) +
    ovale(CX - EX - 6, CY + H * 0.36, 11, 7, p.joue, ' opacity=".45"') + ovale(CX + EX + 6, CY + H * 0.36, 11, 7, p.joue, ' opacity=".45"') +
    (rit
      ? forme(sourire, '#5a1f18') + decoupe(sourire, `<rect x="${CX - 16}" y="${my - 4}" width="32" height="5" fill="#fbf7ef"/>` + ovale(CX, my + 14, 9, 6, '#e0707a'))
      : forme(`M${CX - 13} ${my}Q${CX} ${my + 15} ${CX + 13} ${my}Q${CX} ${my + 5} ${CX - 13} ${my}Z`, p.bouche, ` stroke="${p.trait}" stroke-width="2.2" stroke-linejoin="round"`))
}

function tete(t: Tenue, h: Habits, p: Teinte, rit: boolean, cils: boolean, cou: boolean): string {
  const chin = CY + H
  return cheveuxDerriere(t, h).tete +
    (cou
      ? forme(`M${CX - 13} ${chin - 24}L${CX - 14} ${NY - 2}Q${CX - 15} ${NY + 8} ${CX - 22} ${NY + 10}Q${CX} ${NY + 22} ${CX + 22} ${NY + 10}Q${CX + 15} ${NY + 8} ${CX + 14} ${NY - 2}L${CX + 13} ${chin - 24}Z`, p.peau) +
        forme(`M${CX - 13} ${chin - 6}Q${CX} ${chin + 10} ${CX + 13} ${chin - 6}L${CX + 14} ${chin + 6}Q${CX} ${chin + 16} ${CX - 14} ${chin + 6}Z`, p.ombre, ' opacity=".85"') + h.cou
      : '') +
    (h.capuche ? '' : ovale(CX - W + 1, CY + 6, 9, 12, p.peau) + ovale(CX + W - 1, CY + 6, 9, 12, p.peau)) +
    forme(VISAGE, p.peau) +
    forme(`M${CX - W + 4} ${n(CY - H * 0.45)}Q${CX} ${n(CY - H * 0.9)} ${CX + W - 4} ${n(CY - H * 0.45)}Q${CX} ${n(CY - H * 0.7)} ${CX - W + 4} ${n(CY - H * 0.45)}Z`, p.ombre, ' opacity=".7"') +
    forme(`M${CX + W - 2} ${CY + 4}C${CX + W - 2} ${n(CY + H * 0.6)} ${CX + 28} ${chin - 2} ${CX + 4} ${chin}C${CX + 25} ${chin - 12} ${CX + W - 10} ${n(CY + H * 0.5)} ${CX + W - 2} ${CY + 4}Z`, p.ombre, ' opacity=".55"') +
    // Sous une capuche, seule la frange dépasse, jamais les boucles.
    (h.capuche ? decoupe(VISAGE, cheveuxDevant(t, h)) : cheveuxDevant(t, h)) +
    // Le bord de la capuche passe par-dessus les cheveux du front.
    (h.capuche ? trait(`M${CX - W - 5} ${CY + 34}C${CX - W - 14} ${TOP - 22} ${CX + W + 14} ${TOP - 22} ${CX + W + 5} ${CY + 34}`, h.capuche, 18) : '') +
    h.visage + traits(t, p, rit, cils) + lunettes(h.yeux) + h.chapeau + h.vitre
}

// ---------- Assemblage ----------
export interface Allure {
  /** Yeux rieurs et grand sourire. */
  rit?: boolean
  cils?: boolean
  /** Ce que l'enfant a dans la main (livre, crayon, pinceau). */
  tenu?: string
}

/** L'enfant en entier, dans le repère décrit en haut de ce fichier. */
export function dessinerEnfant(t: Tenue, pose: Pose, { rit = false, cils = false, tenu = '' }: Allure = {}): string {
  const h = habitsDe(t, pose)
  const p = teinte(t.peau)
  const bras = brasDe(h, p, pose, tenu)
  return h.derriere + cheveuxDerriere(t, h).corps + jambes(h, p, pose) + buste(h, pose) + bras.derriere + tete(t, h, p, rit, cils, true) + bras.devant
}

/** Seulement la tête, sans le cou (le pilote de la course). */
export function dessinerTete(t: Tenue, { rit = false, cils = false }: Allure = {}): string {
  const h = habitsDe(t, 'debout')
  // Derrière la tête, on ne garde que ce qui touche au visage : oreilles, pics, casque.
  const autour = ['dino', 'licorne', 'astronaute', 'chevalier', 'panda', 'renard', 'requin', 'ninja'].includes(t.deguisement.forme) ? decoupe(`M0 0H300V${CY + H + 20}H0Z`, h.derriere) : ''
  const criniere = t.deguisement.forme === 'lion' ? h.buste : ''
  return autour + criniere + cheveuxDerriere(t, h).corps + tete(t, h, teinte(t.peau), rit, cils, false)
}

/** L'enfant a-t-il quelque chose de haut ou de large sur la tête ? (pour cadrer son portrait) */
export const teteHaute = (t: Tenue) =>
  t.deguisement.forme !== 'rien' || !['rien', 'barrette'].includes(t.tete.forme) || ['chignon', 'crete', 'couettes', 'brosse', 'epis', 'bouclettes', 'raie', 'afro', 'macarons', 'queue', 'houppe', 'locks', 'miniafro'].includes(t.cheveux.forme)
