import { CanvasTexture, Group, Mesh, SphereGeometry, SRGBColorSpace, TorusGeometry, type Object3D } from 'three'
import type { Moment } from '../app/moment'
import { image, type ImageId } from '../mondes/images'
import { Atelier } from './atelier'
import { arbres, banc, basilique, bouquiniste, buis, eiffel, etal, fil, herbes, lampadaire, metro, morris, peniche, pont, potelet, terrasse, wallace } from './decor'
import { auLoin, BOUTIQUES, immeuble } from './haussmann'
import { alea, serie, sousLaNeige } from './matieres'

/*
 * Le trajet est une suite de morceaux de Paris posés bout à bout le long de x. Chaque morceau commence en x = 0 et
 * mesure `long` ; `trajet.ts` le pose à sa place et ne montre que ceux qui sont près du vélo. Le trottoir et les
 * immeubles sont du côté des z négatifs, la caméra du côté des z positifs. Le vélo roule en z = 9 vers les x positifs.
 */
export interface Section {
  groupe: Group
  long: number
  /** Jusqu'où il reste visible derrière le vélo. */
  traine: number
  /** Les endroits où quelqu'un peut attendre, et où des pigeons picorent. */
  gens: [x: number, z: number][]
  pigeons: [x: number, z: number][]
  /** La route est pavée : ça secoue. */
  paves?: boolean
  /** Où le vélo s'arrête. */
  arret?: number
  /** Les lampadaires, allumés le soir. */
  lampes: [x: number, y: number, z: number][]
  /** Ce qui bouge tout seul. */
  animer?: (temps: number) => void
}

export const BUTS = ['ecole', 'parc', 'poneys', 'rue', 'plage', 'ski', 'dieppe', 'tour'] as const
export type But = (typeof BUTS)[number]
/** Une travée fait 2,1 de large, et chaque immeuble a deux demi-pilastres. */
const largeur = (travees: number) => travees * 2.1 + 0.53
/** La longueur d'un bout de rue : trois immeubles de quatre travées. */
export const RUE = 3 * largeur(4)

type Immeuble = [travees: number, boutique: number, porte: number]

function morceau(long: number, faire: (at: Atelier, s: Section) => void, traine = 60): Section {
  const at = new Atelier()
  const s: Section = { groupe: new Group(), long, traine, gens: [], pigeons: [], lampes: [] }
  faire(at, s)
  s.groupe.add(at.finir().groupe)
  return s
}

/** La chaussée, ses bordures, ses deux trottoirs et ses feuilles mortes. */
function chaussee(at: Atelier, l: number, pavee = false) {
  const m = l / 2
  if (pavee) at.plan('paves', l, 7.2, '#d3c5b0', m, 0, 9, { rx: -Math.PI / 2 }, [0, 0, l / 3, 2.4])
  else at.plan('bitume', l, 7.2, '#928f8d', m, 0, 9, { rx: -Math.PI / 2 }, [0, 0, l / 5, 1.44])
  const n = Math.round(l / 1.02)
  for (const [z, s] of [[5.25, 1], [12.75, -1]]) {
    serie(n, (i) => at.boite('granit', l / n - 0.02, 0.17, 0.3, ['#b9b1a6', '#a9a298', '#c6beb2'][i % 3], ((i + 0.5) * l) / n, -0.02, z))
    at.boite('granit', l, 0.02, 0.34, '#77736d', m, -0.008, z + s * 0.32)
  }
  at.boite('dalle', l, 0.3, 5.4, '#cbbfae', m, -0.16, 2.4)
  at.boite('dalle', l, 0.3, 6, '#cbbfae', m, -0.16, 15.9)
  if (!pavee) {
    serie(Math.floor(l / 2), (i) => at.plan('uni', 1.05, 0.12, '#f3f0ea', 1 + i * 2, 0.012, 7.55, { rx: -Math.PI / 2 }))
    // Des vélos peints au sol : c'est une piste cyclable.
    for (let q = 6; q < l - 2; q += 15) {
      for (const e of [0, 1.05]) at.geo('uni', new TorusGeometry(0.36, 0.045, 4, 24).rotateX(Math.PI / 2).scale(1, 0.05, 1), '#f3f0ea', q + e, 0.012, 9.9)
      fil(at, 'uni', '#f3f0ea', 0.035, [[q, 0, 9.9], [q + 0.32, 0, 9.35], [q + 0.85, 0, 9.35], [q + 1.05, 0, 9.9]], 12, 4)
    }
  }
  // Les feuilles mortes, sauf sous la neige.
  if (!sousLaNeige()) serie(Math.round(l * 1.4), (i) => {
    const haut = alea(i + 3) > 0.5
    at.plan('feuilles', 0.17, 0.17, ['#d9a441', '#c97a35', '#a9b34f'][i % 3], alea(i) * l, haut ? 0.155 : 0.02, haut ? 3.4 + alea(i + 7) * 1.6 : 5.7 + alea(i + 7) * 0.8, { rx: -Math.PI / 2 + (alea(i) - 0.5) * 0.4, rz: i }, [0.38, 0.38, 0.56, 0.56])
  })
}
/** Des immeubles côte à côte, à partir de `x`. `bout` : on verra le mur du dernier. */
function rangee(at: Atelier, x: number, suite: Immeuble[], decale: number, bout = false): number {
  let q = x
  suite.forEach(([n, boutique, porte], i) => {
    const l = largeur(n)
    at.dans(0, 0.14, 0, 0, () => immeuble(at, q + l / 2, { n, i: i + decale, boutique: boutique < 0 ? undefined : BOUTIQUES[boutique], porte }))
    q += l
  })
  if (bout) pignon(at, q)
  return q
}
/** Le mur de côté du dernier immeuble, avec ses cheminées. */
function pignon(at: Atelier, x: number) {
  at.boite('pierre', 0.3, 18.2, 13, '#e6d7bb', x - 0.18, 0, -6.9)
  at.boite('refend', 0.36, 3.7, 13.02, '#e2d2b4', x - 0.16, 0, -6.9)
  at.boite('moulure', 0.44, 0.24, 13.1, '#f4e6cb', x - 0.14, 3.7, -6.9)
  at.boite('ardoise', 4, 2.4, 12, '#59616d', x - 2.4, 18, -7.4)
  serie(3, (k) => { at.boite('refend', 0.7, 3.2, 1.8, '#d9c8a8', x - 0.6, 18, -3 - k * 3.6); serie(4, (j) => at.tube('uni', 0.1, 0.13, 0.5, '#b8653f', x - 0.6, 21.2, -3.6 - k * 3.6 + j * 0.4)) })
}
function lampe(at: Atelier, s: Section, x: number, z = 4.5) {
  at.dans(0, 0.14, 0, 0, () => lampadaire(at, x, z))
  s.lampes.push([x, 3.8, z])
}

// ---------- La rue ----------
const RUES: { suite: Immeuble[]; decale: number; meubles: (at: Atelier, s: Section) => void; arbres: [number, number, number][] }[] = [
  {
    suite: [[4, 0, 0], [4, 2, 3], [4, 4, -1]], decale: 0, arbres: [[1.4, 4.1, 1], [23.9, 4.1, 1]],
    meubles: (at) => { etal(at, 4.4, 1.1, 3.6); terrasse(at, 13.2, 1.9, 3); wallace(at, 8, 4.2); buis(at, 10.4, 0.75, 1); buis(at, 16.8, 0.75, 2); terrasse(at, 21.6, 1.7, 2) },
  },
  {
    suite: [[4, 5, 0], [4, 3, -1], [4, 1, 3]], decale: 1, arbres: [[2, 4.1, 1.05], [14.2, 4.1, 1.05]],
    meubles: (at) => { metro(at, 8.6, 2.8); morris(at, 20.6, 3.9); banc(at, 17.6, 4); etal(at, 23, 1.1, 3.6); buis(at, 13.4, 0.75, 4); buis(at, 9.6, 0.75, 5) },
  },
  {
    suite: [[4, 2, -1], [4, 0, 3], [4, 3, 0]], decale: 2, arbres: [[8.6, 4.1, 1.1], [20, 4.1, 0.95]],
    meubles: (at) => { terrasse(at, 4.6, 1.7, 3); banc(at, 11.8, 4); etal(at, 13.4, 1.1, 3.6); wallace(at, 17.4, 4.2); buis(at, 18.4, 0.75, 7); buis(at, 25.8, 0.75, 8) },
  },
]
/** Un bout de rue parmi trois. `bout` : la rue s'ouvre juste après. */
export function rue(k: number, bout = false): Section {
  const r = RUES[k]
  return morceau(RUE, (at, s) => {
    chaussee(at, RUE)
    rangee(at, 0, r.suite, r.decale, bout)
    at.dans(0, 0.14, 0, 0, () => {
      r.meubles(at, s)
      serie(8, (i) => potelet(at, 1.6 + i * 3.2, 5))
    })
    for (const x of [4.6, 17.8]) lampe(at, s, x)
    s.groupe.add(arbres(at, r.arbres))
    s.gens = [[6.4, 4.3], [15.6, 4.3], [25.4, 4.3]]
    s.pigeons = [[10.6, 6.4], [11.3, 6.9], [11.1, 4.7], [21.6, 6.3], [22.4, 6.8]]
  }, 58)
}
/** Une copie d'un morceau déjà fabriqué : les formes sont partagées. */
export const copie = (s: Section): Section => ({ ...s, groupe: s.groupe.clone() })

/** Tout au bout de la rue, derrière le vélo au départ : des immeubles simples et l'Arc de triomphe. */
export function auBout(): Section {
  return morceau(0, (at) => {
    at.dans(-60, 0, 0, 0, () => chaussee(at, 60))
    serie(5, (i) => at.dans(-6.4 - i * 12.7, 0.14, 0, 0, () => auLoin(at, 12.6, i)))
    serie(8, (i) => at.dans(20 - i * 12.7, 0.14, 18.4, Math.PI, () => auLoin(at, 12.6, i + 1)))
    at.dans(-66, 0, 9, Math.PI / 2, () => {
      at.mur('pierre', 15, 16, 7, '#efdfc0', [{ x: 0, y: 0, l: 5, h: 10, arc: 2 }], 0, 0, 3.5)
      for (const y of [12.4, 15.7]) at.boite('moulure', 16, 0.7, 8.2, '#f8ecd4', 0, y, 0)
      at.boite('pierre', 14.4, 1, 6.8, '#efdfc0', 0, 16.4, 0)
      for (const s of [-1, 1]) { at.boite('moulure', 3.2, 4.6, 0.7, '#f4e6cb', s * 4.9, 2.4, 3.6); at.boite('moulure', 3.6, 2, 0.3, '#f4e6cb', s * 4.9, 9.4, 3.6) }
      serie(18, (i) => at.boite('moulure', 0.4, 0.5, 0.3, '#f8ecd4', -7.2 + i * 0.85, 13.6, 3.7))
    })
  }, 70)
}

// ---------- Les quais ----------
/** L'autre rive : un mur de pierre, des immeubles, des arbres. */
function rive(at: Atelier) {
  at.boite('quai', 250, 2, 1, '#d9c8a6', -20, -1.2, -50) // jamais sous l'eau : il croiserait son reflet
  at.boite('moulure', 250, 0.2, 1.3, '#f4e6cb', -20, 0.8, -50)
  at.boite('dalle', 250, 0.2, 40, '#cbbfae', -20, 0.55, -70)
  serie(19, (i) => {
    const x = -136 + i * 12.75
    if (Math.abs(x + 21) > 10) at.dans(x, 0.8, -60, 0, () => auLoin(at, 12.6, i, 8.6 + (i % 3) * 0.5))
  })
}
export function quai(nuit: boolean): Section {
  const long = 66
  return morceau(long, (at, s) => {
    chaussee(at, long)
    at.boite('quai', long, 4, 0.4, '#d9c8a6', long / 2, -3.9, -0.35)
    at.plan('eau', 270, 50, '#ffffff', -25, -1.2, -25, { rx: -Math.PI / 2 }, [0, 0, 42, 8])
    rive(at)
    // Son reflet dans l'eau
    const r = new Atelier()
    rive(r)
    const reflet = r.finir().groupe
    reflet.scale.y = -1
    reflet.position.y = -2.4
    reflet.traverse((o) => void (o.castShadow = false))
    at.boite('quai', long, 0.95, 0.42, '#ecdcbc', long / 2, 0.1, 0.1)
    at.boite('moulure', long, 0.13, 0.6, '#f8ecd4', long / 2, 1.05, 0.1)
    at.dans(0, 1.18, 0, 0, () => [5.4, 7.6, 9.8, 24, 26.2, 40.4, 42.6, 44.8, 58, 60.2].forEach((x, i) => bouquiniste(at, x, 0.12, i * 3)))
    pont(at, -34, 0, -50, -1.2)
    for (const x of [2.4, 15.4, 30, 48, 64]) lampe(at, s, x, 4.4)
    at.dans(0, 0.14, 0, 0, () => {
      for (const x of [18.6, 35.4, 52]) banc(at, x, 1.3)
      wallace(at, 33, 2.6)
      serie(20, (i) => potelet(at, 1.6 + i * 3.3, 5))
    })
    s.groupe.add(reflet, arbres(at, [12.4, 21.6, 38, 55].map((x) => [x, 3.4, 1.05] as [number, number, number])), eiffel(at, -21, -80, 19, nuit))
    const loin = new Atelier()
    const bosquet = arbres(loin, serie(32, (i) => [-124 + i * 6, -54, 0.8] as [number, number, number]), false)
    const troncs = loin.finir().groupe
    bosquet.position.y = troncs.position.y = 0.8
    bosquet.castShadow = false
    // La péniche avance doucement sur la Seine.
    const b = new Atelier()
    peniche(b, 0, -1.3, -13)
    const bateau = b.finir().groupe
    s.animer = (t) => void (bateau.position.x = 4 + t * 0.8)
    s.animer(0)
    s.groupe.add(bosquet, troncs, bateau)
    s.gens = [[14.4, 4], [28, 4.2], [46.6, 4]]
    s.pigeons = [[22.6, 6.4], [23.4, 6.9], [24.2, 6.3], [50, 6.6], [50.8, 6.2], [36.6, 4.4]]
  }, 52)
}

// ---------- La butte ----------
/** Le grand escalier, la pelouse et la basilique tout en haut. */
export function butte(): Section {
  const [a, b] = [largeur(3) + largeur(4), 15] // le bord gauche de la trouée, et sa largeur
  const long = a + b + 2 * largeur(4)
  return morceau(long, (at, s) => {
    chaussee(at, long, true)
    s.paves = true
    rangee(at, 0, [[4, 0, 3], [3, 3, 0]], 1, true)
    rangee(at, a + b, [[4, 2, 3], [4, 5, 0]], 2, true)
    at.dans(a, 0.14, 0, 0, () => {
      serie(34, (i) => at.boite('dalle', 4.6, 0.24, 0.5, i % 2 ? '#e6dac6' : '#d6c9b4', 5.6 - i * 0.12, i * 0.22 - 0.1, -0.2 - i * 0.46))
      for (const c of [-1, 1]) serie(17, (i) => at.boite('quai', 0.4, 0.75, 1, '#ecdcbc', 5.6 - i * 0.24 + c * 2.5, i * 0.44 - 0.1, -0.4 - i * 0.92))
      for (const [k, c] of [[4, -1], [13, 1], [23, -1]]) at.dans(5.6 - k * 0.12 + c * 2.5, k * 0.22 + 0.6, -0.2 - k * 0.46, 0, () => lampadaire(at, 0, 0))
      const colline = (x: number, y: number, z: number, t: [number, number, number], c: string) => at.geo('herbe', new SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(...t), c, x, y, z)
      colline(-0.8, -0.3, -21, [17, 7.6, 17], '#6c9a45')
      colline(11.2, -0.4, -9.5, [7, 4.6, 8], '#77a34d')
      at.boite('quai', b - 8.4, 0.7, 0.4, '#ecdcbc', (b + 8.4) / 2, 0, 0)
      for (const x of [9.6, 10.8, 12, 13.2]) buis(at, x, 0.7, x)
      banc(at, 11.4, 2.2)
      serie(4, (i) => potelet(at, i * 3.2 + 2, 5))
    })
    at.dans(a, 0, 0, 0, () => basilique(at, -9.3, 6.6, -30, 0.72))
    for (const x of [8, a - 1.4, a + b + 2, long - 6]) lampe(at, s, x, 4.4)
    at.dans(0, 0.14, 0, 0, () => { terrasse(at, a + b + 5, 1.7, 3); etal(at, 5, 1.1, 3.4) })
    s.groupe.add(arbres(at, [[a + 12.6, -5, 0.8], [a + 9.8, -8.5, 0.85], [a - 3.4, 4, 1.05], [3, 4, 1.05], [long - 9.6, 4, 1]], false))
    const t = new Atelier()
    const hauts = arbres(t, [[a + 7.7, -13, 0.8], [a + 6.7, -17, 0.9], [a - 12.8, -13, 0.9]], false)
    const troncs = t.finir().groupe
    hauts.position.y = troncs.position.y = 4.4
    s.groupe.add(hauts, troncs, herbes((i) => {
      const [x, z] = [a + 8.2 + alea(i) * 7, -2.4 - alea(i + 9e4) * 5]
      return [x, Math.sqrt(Math.max(0, 1 - ((x - a - 11.2) / 7) ** 2 - ((z + 9.5) / 8) ** 2)) * 4.6 - 0.28, z]
    }, 2000))
    s.gens = [[11.4, 4.1], [a + 3.4, 3.6], [a + 14, 4], [long - 5, 4.2]]
    s.pigeons = [[a + 6, 6.3], [a + 6.7, 6.8], [a + 5.4, 4.6], [a + 7.6, 6.2]]
  }, 56)
}

// ---------- L'arrivée ----------
/** Un dessin SVG de l'app sur un panneau rond. */
function dessin(id: ImageId, fond: string): CanvasTexture {
  const e = document.createElement('canvas')
  e.width = e.height = 256
  const c = e.getContext('2d')!
  c.fillStyle = fond
  c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(128, 128, 112, 0, 7)
  c.fill()
  const t = new CanvasTexture(e)
  t.colorSpace = SRGBColorSpace
  const i = new Image()
  i.onload = () => {
    c.drawImage(i, 56, 56, 144, 144)
    t.needsUpdate = true
  }
  i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 64 64">${image(id)}</svg>`)
  return t
}
const COULEURS: Record<Exclude<But, 'tour'>, string> = { ecole: '#e8685a', parc: '#2fb380', poneys: '#c98d52', rue: '#e0a030', plage: '#2f9fd0', ski: '#4f8fe0', dieppe: '#3f6f9f' }
/** Trop loin pour le vélo : Papa s'arrête à la gare, puis on prend le train. */
export const EN_TRAIN: readonly But[] = ['plage', 'ski', 'dieppe']

/** La grande horloge d'une gare, son milieu à la hauteur `y`. */
function horloge(at: Atelier, y: number, z: number) {
  at.tube('or', 1.55, 1.55, 0.12, '#d9b25a', 0, y, z, { rx: Math.PI / 2 }, 36); at.tube('uni', 1.4, 1.4, 0.14, '#fffdf4', 0, y - 0.01, z + 0.04, { rx: Math.PI / 2 }, 36)
  serie(12, (i) => at.boite('uni', 0.08, 0.24, 0.03, '#23262b', Math.sin(i * 0.5236) * 1.15, y - 0.06 + Math.cos(i * 0.5236) * 1.15, z + 0.13, { rz: -i * 0.5236 }))
  at.boite('uni', 0.12, 1, 0.04, '#23262b', 0, y, z + 0.14); at.boite('uni', 0.72, 0.13, 0.04, '#23262b', 0.33, y, z + 0.14)
}
/** Une petite place plantée d'arbres, devant l'école, le parc, le poney-club, la rue des boutiques ou la gare. Le lieu continue ensuite dans son monde. */
export function place(id: Exclude<But, 'tour'>): Section {
  const long = 62
  return morceau(long, (at, s) => {
    s.arret = 36
    chaussee(at, long)
    at.plan('herbe', 150, 46, '#6c9a45', long - 75, -0.02, -23, { rx: -Math.PI / 2 }, [0, 0, 37, 11])
    serie(9, (i) => at.dans(-40 + i * 12.7, 0, -40, 0, () => auLoin(at, 12.6, i, 14 + (i % 3))))
    const x = 31.4
    if (id === 'ecole') {
      // Un bâtiment d'école : briques claires, grandes fenêtres, horloge et drapeau
      at.dans(x, 0.1, -3, 0, () => {
        at.boite('pierre', 20, 6.4, 8, '#e9b48f', 0, 0, -4.2)
        at.mur('pierre', 20, 6.4, 0.3, '#e9b48f', [-8, -5.6, -3.2, 3.2, 5.6, 8].flatMap((q) => [{ x: q, y: 0.9, l: 1.7, h: 1.8 }, { x: q, y: 3.7, l: 1.7, h: 1.8 }]).concat([{ x: 0, y: 0, l: 2.4, h: 2.9 }]), 0, 0, 0.1)
        for (const q of [-8, -5.6, -3.2, 3.2, 5.6, 8]) for (const y of [0.9, 3.7]) {
          at.plan('fenetre', 1.7, 1.8, '#ffffff', q, y + 0.9, -0.12, {}, [0.27, 0.2, 0.36, 0.8])
          at.boite('moulure', 2, 0.16, 0.3, '#fbf1dd', q, y - 0.16, 0.16); at.boite('moulure', 2, 0.2, 0.22, '#fbf1dd', q, y + 1.8, 0.14)
          at.boite('uni', 0.07, 1.8, 0.06, '#ffffff', q, y, -0.05); at.boite('uni', 1.7, 0.07, 0.06, '#ffffff', q, y + 1, -0.05)
        }
        at.boite('bois', 2.4, 2.9, 0.1, '#3a6fb0', 0, 0, -0.15); at.boite('bois', 0.06, 2.9, 0.12, '#24507f', 0, 0, -0.08)
        for (const q of [-0.6, 0.6]) at.plan('fenetre', 0.8, 1, '#ffffff', q, 2.1, -0.08, {}, [0.27, 0.3, 0.36, 0.7])
        at.boite('moulure', 3.6, 0.3, 0.5, '#fbf1dd', 0, 2.95, 0.2); at.boite('moulure', 20.4, 0.3, 0.6, '#fbf1dd', 0, 6.4, -0.1)
        at.boite('ardoise', 20.4, 0.3, 6, '#7a5a52', 0, 7.6, -2.6, { rx: 0.42 })
        at.boite('pierre', 3.4, 2.2, 1, '#e9b48f', 0, 6.4, -0.3); at.tube('uni', 0.7, 0.7, 0.1, '#ffffff', 0, 7.55, 0.22, { rx: Math.PI / 2 }, 28)
        at.boite('uni', 0.07, 0.42, 0.04, '#23262b', 0, 7.6, 0.3); at.boite('uni', 0.32, 0.07, 0.04, '#23262b', 0.14, 7.57, 0.3)
        at.tube('fer', 0.04, 0.05, 3, '#8d95a8', 0, 8.4, -0.3); for (const [k, c] of ['#2f55a4', '#ffffff', '#e8483f'].entries()) at.boite('uni', 0.45, 0.9, 0.03, c, 0.28 + k * 0.45, 10.4, -0.3)
      })
      at.boite('dalle', 5, 0.06, 5, '#d8cbb2', x, 0.1, -0.6)
    }
    if (id === 'parc') {
      // La grille et ses deux piliers, une allée, des massifs de fleurs
      for (const c of [-1, 1]) { at.boite('quai', 0.9, 3.2, 0.9, '#ecdcbc', x + c * 2.6, 0.1, -0.3); at.bille('moulure', '#f4e6cb', x + c * 2.6, 3.7, -0.3, 0.42, 14); at.boite('moulure', 1.1, 0.18, 1.1, '#f4e6cb', x + c * 2.6, 3.3, -0.3) }
      for (const [x0, x1] of [[4, x - 3], [x + 3, 60]]) {
        at.boite('quai', x1 - x0, 0.6, 0.4, '#ecdcbc', (x0 + x1) / 2, 0.1, -0.3)
        for (const y of [0.95, 2.05]) at.boite('fer', x1 - x0, 0.06, 0.06, '#1f4a38', (x0 + x1) / 2, y, -0.3)
        serie(Math.floor((x1 - x0) / 0.36), (i) => { const q = x0 + 0.2 + i * 0.36; at.boite('fer', 0.035, 1.65, 0.035, '#1f4a38', q, 0.7, -0.3); at.boite('or', 0.05, 0.12, 0.05, '#d9b25a', q, 2.35, -0.3) })
      }
      at.plan('dalle', 4.4, 34, '#e0cfae', x, 0.03, -17, { rx: -Math.PI / 2 }, [0, 0, 1.1, 8.5])
      for (const c of [-1, 1]) serie(120, (i) => at.bille('terre', ['#ffffff', '#ffd23c', '#e8343f', '#e85d9e'][Math.floor(i / 12) % 4], x + c * (3 + alea(i + 2) * 1.1), 0.2 + alea(i) * 0.14, -1.2 - Math.floor(i / 12) * 1.2 - alea(i + 4) * 0.9, 0.07, 5))
    }
    if (id === 'poneys') {
      // Une barrière en bois, un portique, une écurie au fond
      for (const [x0, x1] of [[4, x - 2.6], [x + 2.6, 60]]) {
        for (const y of [0.55, 1.05]) at.boite('bois', x1 - x0, 0.13, 0.07, '#c49a6b', (x0 + x1) / 2, y, -0.3)
        serie(Math.floor((x1 - x0) / 2) + 1, (i) => at.boite('bois', 0.16, 1.35, 0.16, '#a8764a', x0 + (i * (x1 - x0)) / Math.floor((x1 - x0) / 2), 0.05, -0.3))
      }
      for (const c of [-1, 1]) at.boite('bois', 0.3, 4, 0.3, '#a8764a', x + c * 2.4, 0.05, -0.3)
      at.boite('bois', 6, 0.7, 0.24, '#8a5a36', x, 3.7, -0.3)
      at.plan('dalle', 4, 14, '#e2cfa0', x, 0.03, -7, { rx: -Math.PI / 2 }, [0, 0, 1, 3.5])
      at.dans(x + 1, 0, -14, 0, () => {
        at.mur('bois', 18, 3.4, 0.3, '#b97a4a', [-6, -2, 2, 6].map((q) => ({ x: q, y: 0, l: 1.9, h: 2.5 })))
        for (const q of [-6, -2, 2, 6]) { at.boite('uni', 1.9, 2.5, 0.05, '#3a2a22', q, 0, -0.3); at.boite('bois', 1.86, 1.15, 0.12, '#e3c293', q, 0, 0); at.boite('moulure', 2.2, 0.2, 0.2, '#fbf1dd', q, 2.5, 0.05) }
        at.boite('ardoise', 19, 0.24, 6, '#a3543a', 0, 4.4, -2, { rx: 0.45 })
      })
    }
    if (EN_TRAIN.includes(id)) {
      // La gare de Lyon : de grandes arches vitrées, et sa tour à l'horloge. De là partent les trains pour Antibes et pour le ski.
      // Pour Dieppe, c'est la gare Saint-Lazare : pas de tour, l'horloge est sur la façade.
      at.dans(x - 2, 0.1, -3, 0, () => {
        const arches = [-11.2, -6.7, -2.2, 2.3, 6.8]
        at.boite('pierre', 23, 6.6, 7, '#eadcc0', -2.2, 0, -4.2)
        at.mur('pierre', 23, 6.6, 0.5, '#f0e3c8', arches.map((q) => ({ x: q + 2.2, y: 0, l: 3, h: 5, arc: 1.2 })), -2.2, 0, 0.3)
        for (const q of arches) {
          at.plan('fenetre', 3, 5.6, '#ffffff', q, 2.9, -0.1, {}, [0.27, 0.2, 0.36, 0.8])
          for (const d of [-0.75, 0, 0.75]) at.boite('fer', 0.07, 5.2, 0.08, '#2f5a48', q + d, 0, 0)
          for (const y of [2.5, 3.8]) at.boite('fer', 3, 0.1, 0.1, '#2f5a48', q, y, 0)
        }
        for (const q of [-13.5, -8.95, -4.45, 0.05, 4.55]) { at.boite('pierre', 0.8, 6.2, 0.35, '#fbf0d8', q, 0, 0.45); at.boite('moulure', 1.05, 0.3, 0.5, '#fff6e2', q, 5.9, 0.45); at.bille('or', '#d9b25a', q, 5.4, 0.68, 0.16, 10) }
        at.boite('moulure', 23.6, 0.35, 0.9, '#fff6e2', -2.2, 6.5, 0.2)
        at.boite('ardoise', 23.4, 0.3, 5, '#6b7480', -2.2, 7.7, -1.9, { rx: 0.5 })
        // La marquise de verre, au-dessus des portes
        at.boite('fer', 23, 0.1, 2.2, '#2f5a48', -2.2, 3.05, 1.5); serie(12, (i) => at.boite('fer', 0.07, 0.2, 2.3, '#24483a', -13.4 + i * 2.04, 3.1, 1.5))
        // La tour : son horloge est plus basse que la vraie, pour bien la voir depuis la rue
        if (id === 'dieppe') at.dans(-2.2, 2.2, 0.55, 0, () => {
          at.boite('pierre', 3.6, 3.4, 0.6, '#f0e3c8', 0, 4.4, -0.3); at.boite('moulure', 4, 0.3, 0.9, '#fff6e2', 0, 7.7, -0.3)
          horloge(at, 6.1, 0.02)
        })
        else at.dans(2.3, 0, 0.7, 0, () => {
          at.boite('pierre', 4.4, 6.5, 4.4, '#eadcc0', 0, 0, -2); at.boite('moulure', 4.8, 0.3, 4.8, '#fff6e2', 0, 6.4, -2)
          at.boite('pierre', 4, 5, 4, '#f0e3c8', 0, 6, -2); at.boite('moulure', 4.6, 0.35, 4.6, '#fff6e2', 0, 10.9, -2)
          for (const c of [-1, 1]) at.boite('pierre', 0.5, 10.8, 0.4, '#fbf0d8', c * 1.9, 0, 0.1)
          at.boite('bois', 1.7, 2.8, 0.1, '#7a4a2c', 0, 0, 0.24)
          horloge(at, 4.8, 0.06)
          at.tour('ardoise', [[2.3, 0], [2.1, 0.9], [1.4, 1.7], [0.5, 2.3], [0.3, 3.2], [0, 3.9]], '#6b7480', 0, 11.2, -2)
        })
      })
      at.plan('dalle', 34, 5, '#e2d6c0', x, 0.12, 0, { rx: -Math.PI / 2 }, [0, 0, 8.5, 1.25])
    }
    if (id === 'rue') {
      // La rue des boutiques : des immeubles, leurs vitrines, des étals et une terrasse
      rangee(at, 0, [[4, 0, 0], [4, 4, -1], [4, 2, 3], [4, 1, 0], [4, 5, -1], [4, 3, 3]], 1, true)
      at.dans(0, 0.14, 0, 0, () => { etal(at, 24.6, 1.1, 3.6); terrasse(at, 39.6, 1.7, 3); wallace(at, 29, 4.2); buis(at, 31.6, 0.75, 2); buis(at, 37, 0.75, 3) })
    }
    // Le panneau rond, avec l'image du lieu
    const c = COULEURS[id]
    at.dans(35.6, 0.14, 4.2, 0, () => {
      at.tube('fer', 0.05, 0.06, 2.4, '#e4e8ed'); at.tube('uni', 0.84, 0.84, 0.08, c, 0, 2.95, 0, { rx: Math.PI / 2 }, 40)
      const nom = at.avec('panneau ' + id, () => ({ map: dessin(id, c), emissif: 0.35 }))
      at.disque(nom, 0.76, '#ffffff', 0, 2.99, 0.05)
    })
    for (const q of [6, 17, 28, 40, 52]) lampe(at, s, q, 4.4)
    at.dans(0, 0.14, 0, 0, () => { banc(at, 11, 2.6); banc(at, 22, 2.6); banc(at, 43, 2.6); serie(18, (i) => potelet(at, 1.6 + i * 3.3, 5)) })
    s.groupe.add(arbres(at, id === 'rue' ? [[8, 4.1, 1], [19.6, 4.1, 1.05], [48, 4.1, 1]] : [[8, 3.6, 1], [19.6, 3.6, 1.05], [46, 3.6, 1], [14, -5, 1.1], [6, -9, 1.15], [20, -11, 1.1], [44, -7, 1.1], [51, -12, 1.1], [-3, -14, 1.2], [-9, -20, 1.2], [12, -20, 1.2]], false))
    if (id !== 'rue') s.groupe.add(herbes((i) => [alea(i) * 56, 0, -0.8 - alea(i + 9e4) * 7], 2600))
    s.gens = [[13.6, 4.2], [33.4, 4], [37.6, 4]]
    s.pigeons = [[24.6, 6.3], [25.4, 6.8], [26, 4.5]]
  }, 70)
}

/** Le Champ-de-Mars et la tour Eiffel : la grande balade finit par une photo. */
export function champ(moment: Moment): Section {
  const [long, d] = [92, 30] // `d` : la place du premier dessin, gardée telle quelle
  return morceau(long, (at, s) => {
    s.arret = 60
    chaussee(at, long)
    at.dans(d, 0, 0, 0, () => {
      at.plan('herbe', 190, 70, '#6c9a45', -15, -0.02, -35, { rx: -Math.PI / 2 }, [0, 0, 47, 17])
      at.plan('dalle', 7, 60, '#e0cfae', 14, 0.02, -32, { rx: -Math.PI / 2 }, [0, 0, 1.7, 15])
      at.boite('quai', long, 0.28, 0.3, '#ecdcbc', long / 2 - d, 0.1, 0.4)
      at.dans(0, 0.14, 0, 0, () => {
        banc(at, 26.5, 2.6); banc(at, 16, 2.6)
        serie(16, (i) => buis(at, 54 - i * 5, 1, i))
        serie(260, (i) => at.bille('terre', ['#ffffff', '#ffd23c', '#e8343f', '#e85d9e'][Math.floor(i / 9) % 4], 11 + Math.floor(i / 9) * 0.82 + alea(i) * 0.6, 0.2 + alea(i + 2) * 0.16, -0.15 - alea(i + 4) * 0.7, 0.055, 5))
      })
      // Des guirlandes d'ampoules entre les lampadaires
      const poteaux = [45.6, 33.6, 21.6, 9.6, -3, -15]
      poteaux.slice(1).forEach((b, i) => {
        const a = poteaux[i]
        const pli = (k: number): [number, number, number] => [a + (b - a) * k, 3.9 - Math.sin(k * Math.PI) * 0.8, 4.4]
        fil(at, 'fer', '#23262b', 0.012, serie(9, (k) => pli(k / 8)), 20, 4)
        serie(15, (k) => { const [x, y, z] = pli((k + 0.5) / 15); at.bille('lueur', '#ffe2a0', x, y - 0.08, z, 0.07, 7) })
      })
      serie(3, (i) => at.dans(37 + i * 2, 0, -14 - i * 13, -0.62, () => auLoin(at, 12.6, i, 13)))
      serie(5, (i) => at.dans(-14 - i * 11, 0, -30 + i * 4, 0.7, () => auLoin(at, 12.6, i, 13)))
      serie(11, (i) => at.dans(-62 + i * 12.8, 0, -92 - (i % 2) * 3, 0.15, () => auLoin(at, 12.6, i, 12 + (i % 3))))
    })
    for (const x of [45.6, 33.6, 21.6, 9.6, -3, -15]) lampe(at, s, x + d, 4.4)
    const plante = (ou: [number, number, number][]) => s.groupe.add(arbres(at, ou.map(([x, z, t]) => [x + d, z, t]), false))
    plante([[33.5, -3, 1], [31.5, -9, 1], [30, -15, 1], [28.5, -22, 1], [3, -4, 1.1], [0, -10, 1.1], [-1.5, -17, 1.1], [-5, -3, 1.1], [36, -8, 1.1], [-14, -4, 1.1], [-22, -6, 1.1], [44, -5, 1]])
    plante(serie(16, (i) => [-30 + i * 4.6, -76 + (i % 2) * 3, 1.1]))
    s.groupe.add(eiffel(at, 11.5 + d, -48, 25, moment !== 'jour'), herbes((i) => [d - 24 + alea(i) * 62, 0, 0.1 - alea(i + 9e4) * 8], 4200))
    s.gens = [[18, 4], [40, 4], [62.8, 4.2]]
    s.pigeons = [[30, 6.4], [30.8, 6.8], [49, 6.3], [49.8, 6.7], [50.4, 4.6]]
  }, 80)
}

/** Rend à l'appareil les formes d'un morceau. */
export function oublierFormes(o: Object3D) {
  o.traverse((q) => (q as Mesh).geometry?.dispose())
}
