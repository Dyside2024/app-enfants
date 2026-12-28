import { BufferGeometry, CapsuleGeometry, ConeGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, type CanvasTexture, type Object3D, type Scene } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { imagePeinte, piece, souder } from '../course3d/outils'
import { cylindre } from './animaux'
import { boule, imageHalo, reserve } from './base'
import { formeCoeur } from './monstres'
import { SANS_REFLET } from '../../../rendu/miroir'
import { matiereGrain } from './textures'

/*
 * Ce qui permet de prendre de la hauteur dans le grand saut : plateformes (une allure par paysage),
 * toboggans arc-en-ciel et trésors ; et les rivières à sauter. Les règles sont dans Sauts.tsx et parcoursSaut.ts.
 */

const UNITES = 10 // unités 3D pour 1 H (comme saut.ts)

export interface PlateformeVue {
  x: number // bord gauche (H)
  l: number // longueur (H)
  y: number // hauteur du dessus, au bord gauche (H)
  /** `mobile` monte et descend ; `fragile` tremble puis tombe quand on a marché dessus. */
  sorte: 'fixe' | 'mobile' | 'fragile' | 'toboggan'
  pente: number // descente par H parcouru (toboggan)
  /** Secondes depuis qu'on a marché dessus (-1 = jamais). */
  depuis: number
}
export interface RiviereVue {
  x: number
  l: number
  depuis: number
}
export interface TresorVu {
  x: number
  y: number
  e: 'coeur' | 'etoile'
  pris: boolean
}
/** Une plateforme fragile tient ce temps-là (s) après le premier pas. */
export const TENUE_FRAGILE = 0.7

const forme = reserve()
const boite = (l: number, h: number, p: number, r = 0.08) => new RoundedBoxGeometry(l, h, p, 3, r)
const MORCEAU = 2 // les plateformes se construisent par morceaux de 2 unités : les formes resservent
const LARGE = 2.5 // profondeur
const pseudo = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1

export type StylePlateforme = 'herbe' | 'bonbon' | 'ponton' | 'glace' | 'neon' | 'lave' | 'pierre' | 'jungle' | 'gres' | 'lune'

/** Une plateforme de `n` morceaux, dessus à y = 0, bord gauche à x = 0. */
const PLATEFORMES: Record<StylePlateforme, (n: number) => BufferGeometry> = {
  // Campagne : une île d'herbe et de terre.
  herbe: (n) => ile(n, '#63c043', '#8fdc5c', '#a8703f', '#8a5830', (l, p) => {
    for (let i = 0; i < n * 2; i++) {
      const [x, c] = [0.5 + i * (l - 1) / Math.max(1, n * 2 - 1), ['#ff5c7a', '#ffd23f', '#ffffff'][i % 3]]
      for (let k = 0; k < 5; k++) p.push(boule(c, x + Math.sin(k * 1.257) * 0.08, 0.2 + Math.cos(k * 1.257) * 0.08, 1.05, [0.055, 0.055, 0.03]))
      p.push(boule('#ffb02e', x, 0.2, 1.08, 0.04), piece(cylindre(0.015, 0.015, 0.2, 5), '#3f9a30', { x, y: 0.08, z: 1.04 }))
    }
  }),
  // Bonbons : un gâteau au glaçage rose.
  bonbon: (n) => ile(n, '#ff9ccb', '#ffd0e6', '#f2c078', '#d99a4e', (l, p) => {
    for (let i = 0; i < n * 7; i++) p.push(piece(new CapsuleGeometry(0.035, 0.12, 3, 6), ['#5cc8ff', '#ffe14d', '#ffffff', '#a77bff'][i % 4], { x: 0.3 + pseudo(i) * (l - 0.6), y: 0.03, z: (pseudo(i + 99) - 0.5) * 2.1, ry: i, rz: 1.57 }))
  }),
  // Plage : un ponton de planches et de cordes.
  ponton: (n) => {
    const l = n * MORCEAU
    const p: BufferGeometry[] = []
    const planches = n * 4
    for (let i = 0; i < planches; i++) p.push(piece(boite(l / planches - 0.05, 0.2, LARGE + (pseudo(i) - 0.5) * 0.2, 0.05), ['#d9a566', '#c98f50', '#e3b67c'][i % 3], { x: (i + 0.5) * (l / planches), y: -0.1 }))
    for (const z of [-0.85, 0.85]) p.push(piece(boite(l - 0.2, 0.22, 0.24, 0.06), '#8d5a33', { x: l / 2, y: -0.3, z }))
    for (const x of [0.25, l - 0.25]) for (const z of [-1.05, 1.05]) {
      p.push(piece(cylindre(0.13, 0.15, 0.75, 12), '#8d5a33', { x, y: -0.1, z }))
      for (const y of [0.06, 0.13]) p.push(piece(cylindre(0.165, 0.165, 0.06, 12), '#fff3dc', { x, y, z }))
    }
    p.push(boule('#ff6f61', l / 2, -0.32, 1.02, [0.16, 0.16, 0.05]), boule('#fff3dc', l / 2, -0.32, 1.07, [0.07, 0.07, 0.03]))
    return souder(p)
  },
  // Neige : un bloc de glace couvert de neige.
  glace: (n) => ile(n, '#ffffff', '#ffffff', '#9fdcff', '#6fbdf0', (l, p) => {
    for (let i = 0; i < n * 3; i++) p.push(piece(new ConeGeometry(0.09, 0.35 + pseudo(i) * 0.4, 7), '#d8f3ff', { x: 0.3 + (i + 0.5) * (l - 0.6) / (n * 3), y: -0.62, z: 1.02, rx: Math.PI }))
  }),
  // Ville la nuit : une poutre aux néons.
  neon: (n) => {
    const l = n * MORCEAU
    const p = [piece(boite(l, 0.26, LARGE, 0.1), '#59639c', { x: l / 2, y: -0.13 }), piece(boite(l - 0.5, 0.26, LARGE - 0.7, 0.1), '#3d4576', { x: l / 2, y: -0.38 })]
    p.push(piece(boite(l - 0.2, 0.09, 0.08, 0.03), '#ff5cc8', { x: l / 2, y: -0.13, z: LARGE / 2 }, 2.2), piece(boite(l - 0.7, 0.07, 0.07, 0.03), '#4de1ff', { x: l / 2, y: -0.38, z: LARGE / 2 - 0.35 }, 2.2))
    for (let i = 0; i < n * 2; i++) p.push(boule('#ffe58a', 0.5 + i, 0.01, 1.05, [0.09, 0.05, 0.09]))
    return souder(p)
  },
  // Volcan : de la roche noire, et de la lave qui goutte.
  lave: (n) => ile(n, '#5a4a4e', '#77646a', '#3d3136', '#2c2328', (l, p) => {
    for (let i = 0; i < n * 3; i++) {
      const x = 0.4 + (i + 0.5) * (l - 0.8) / (n * 3)
      p.push(boule(i % 2 ? '#ff7a1f' : '#ffb02e', x, -0.42 - pseudo(i) * 0.2, 1.08, [0.09, 0.2 + pseudo(i) * 0.25, 0.07]))
      p.push(piece(boule('#ffa02e', 0, 0, 0, [0.28, 0.03, 0.09]), '#ff8a1f', { x: 0.3 + pseudo(i + 20) * (l - 0.6), z: (pseudo(i + 40) - 0.5) * 2, ry: i * 1.3 }, 1.5))
    }
  }),
  // Château : un morceau de rempart.
  pierre: (n) => rempart(n, ['#b9bac4', '#a5a7b4', '#cbccd4'], '#5b6ad0'),
  // Dinosaures : une île de jungle, avec des lianes.
  jungle: (n) => ile(n, '#4aa845', '#86cf4e', '#8a5f3c', '#6f4a2c', (l, p) => {
    for (let i = 0; i < n * 2; i++) {
      const x = 0.4 + pseudo(i + 3) * (l - 0.8)
      const long = 0.5 + pseudo(i) * 0.7
      p.push(piece(cylindre(0.03, 0.03, long, 5), '#3a8f3c', { x, y: -0.3 - long / 2, z: 1.16 }))
      for (let k = 0; k < 3; k++) p.push(boule('#66c95a', x + (k % 2 ? 0.07 : -0.07), -0.4 - long * (k / 3), 1.18, [0.09, 0.05, 0.05], k % 2 ? 0.5 : -0.5))
    }
  }),
  // Désert : des blocs de grès, comme les pyramides.
  gres: (n) => rempart(n, ['#e6bc72', '#d9a95e', '#f0cb88'], '#3aa8a0'),
  // Lune : un morceau d'astéroïde, avec ses cratères.
  lune: (n) => ile(n, '#c3c6d8', '#dfe2ef', '#9a9fb8', '#7f849f', (l, p) => {
    for (let i = 0; i < n * 2; i++) {
      const [x, z, t] = [0.5 + pseudo(i) * (l - 1), (pseudo(i + 9) - 0.5) * 1.5, 0.14 + pseudo(i + 5) * 0.16]
      p.push(piece(cylindre(t, t, 0.04, 18), '#dfe2ef', { x, y: 0.005, z }), piece(cylindre(t * 0.75, t * 0.75, 0.05, 18), '#8d92ad', { x, y: 0.005, z }))
    }
  }),
}

/** Des gros blocs taillés, bien rangés, avec un tapis de couleur qui dépasse. */
function rempart(n: number, pierres: string[], tapis: string): BufferGeometry {
  const l = n * MORCEAU
  const p: BufferGeometry[] = [piece(boite(l, 0.16, LARGE, 0.05), pierres[2], { x: l / 2, y: -0.08 })]
  for (let rang = 0; rang < 2; rang++) {
    const nombre = n * 2 - rang
    const pas = (l - 0.1) / (n * 2)
    for (let i = 0; i < nombre; i++) p.push(piece(boite(pas - 0.05, 0.36, LARGE - 0.15 - rang * 0.4, 0.07), pierres[(i + rang) % 2], { x: 0.05 + (i + 0.5 + rang * 0.5) * pas, y: -0.34 - rang * 0.38 }))
  }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * MORCEAU
    p.push(piece(boite(0.62, 0.62, 0.05, 0.02), tapis, { x, y: -0.3, z: LARGE / 2 + 0.01 }), piece(new ConeGeometry(0.31, 0.3, 3), tapis, { x, y: -0.7, z: LARGE / 2 + 0.01, rx: Math.PI, t: [1.15, 1, 0.12] }), boule('#ffd23f', x, -0.3, LARGE / 2 + 0.04, [0.13, 0.13, 0.03]))
  }
  p.push(piece(boite(l - 0.1, 0.03, 0.9, 0.01), tapis, { x: l / 2, y: 0.005 }))
  return souder(p)
}

/** Une île qui flotte : un dessus bombé qui déborde, et de la matière qui s'amincit dessous. */
function ile(n: number, dessus: string, clair: string, corps: string, fonce: string, orner: (l: number, p: BufferGeometry[]) => void): BufferGeometry {
  const l = n * MORCEAU
  const p = [piece(boite(l, 0.34, LARGE, 0.15), dessus, { x: l / 2, y: -0.17 }), piece(boite(l - 0.24, 0.5, LARGE - 0.3, 0.2), corps, { x: l / 2, y: -0.42 })]
  // Le bord du dessus coule un peu, en gouttes irrégulières.
  for (let i = 0; i < n * 5; i++) {
    const x = 0.2 + (i + 0.5) * (l - 0.4) / (n * 5)
    p.push(boule(i % 3 ? dessus : clair, x, -0.26, LARGE / 2 - 0.06, [0.24, 0.13 + pseudo(i) * 0.14, 0.12]))
  }
  for (let i = 0; i < n * 2; i++) {
    const x = (i + 0.5) * (l / (n * 2))
    const milieu = 1 - Math.abs(x / l - 0.5) * 1.5
    p.push(boule(i % 2 ? corps : fonce, x, -0.62 - milieu * 0.12, (pseudo(i) - 0.5) * 0.5, [0.72, 0.28 + milieu * 0.38, 0.85]))
  }
  orner(l, p)
  return souder(p)
}

/** Un toboggan de cette hauteur (unités), 1 de long : un arc-en-ciel, sur le dessus comme sur la tranche. */
const ARC = ['#ff4d6d', '#ff9f3d', '#ffe14d', '#5cd97a', '#4db4ff', '#a77bff']
const N_COURBE = 16
const toboggan = (haut: number) => {
  const p: BufferGeometry[] = []
  const bande = (z1: number, z2: number, y1: number, y2: number, couleur: string) => {
    const g = new BufferGeometry()
    const s: number[] = []
    for (let i = 0; i < N_COURBE; i++) {
      const [a, b] = [i / N_COURBE, (i + 1) / N_COURBE]
      const [A, B, C, D] = [[a, (1 - a) * haut + y1, z1], [b, (1 - b) * haut + y1, z1], [a, (1 - a) * haut + y2, z2], [b, (1 - b) * haut + y2, z2]]
      s.push(...A, ...C, ...B, ...C, ...D, ...B)
    }
    g.setAttribute('position', new Float32BufferAttribute(s, 3))
    g.computeVertexNormals()
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((s.length / 3) * 2), 2))
    p.push(piece(g, couleur))
  }
  ARC.forEach((c, i) => {
    bande(-1.05 + i * 0.35, -0.7 + i * 0.35, 0, 0, c)
    bande(1.05, 1.05, -0.12 * i, -0.12 * (i + 1), c)
  })
  bande(-1.05, -1.05, 0.14, -0.1, '#ffffff')
  bande(1.05, 1.12, 0.06, 0.06, '#ffffff')
  bande(1.12, 1.12, 0.06, -0.05, '#ffffff')
  return souder(p)
}

/** Une étoile bien ronde, à cinq branches. */
const etoile = () => {
  const p: BufferGeometry[] = [boule('#ffd91a', 0, 0, 0, [0.42, 0.42, 0.24])]
  for (let i = 0; i < 5; i++) p.push(piece(new ConeGeometry(0.33, 0.72, 20), '#ffd91a', { x: Math.sin(i * 1.257) * 0.5, y: Math.cos(i * 1.257) * 0.5, rz: -i * 1.257, t: [1, 1, 0.62] }))
  for (const x of [-0.13, 0.13]) p.push(boule('#3a2a1a', x, 0.06, 0.24, [0.05, 0.08, 0.03]), boule('#ff9aa8', x * 2, -0.08, 0.2, [0.06, 0.04, 0.03]))
  return souder(p)
}

/** L'ombrelle qui s'ouvre quand on plane. */
export const formeOmbrelle = () =>
  forme('ombrelle', () => {
    const p = [piece(new SphereGeometry(1.15, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), '#ff5c8a', { y: 0.5, t: [1, 0.75, 1] }, 1, ['#fff3dc', 10]), piece(cylindre(0.035, 0.035, 1.5, 8), '#8d5a33', { y: 0.55 }), boule('#ffd23f', 0, 1.42, 0, 0.09)]
    for (let i = 0; i < 10; i++) p.push(boule('#ffd23f', Math.sin(i * 0.628) * 1.1, 0.71, Math.cos(i * 0.628) * 1.1, 0.06))
    return souder(p)
  })

/** L'eau, plus sombre au milieu et bordée d'écume. */
function mare(l: number, p: number, r: number): Shape {
  const s = new Shape()
  s.moveTo(-l / 2 + r, -p)
  s.quadraticCurveTo(0, -p - 0.5, l / 2 - r, -p)
  s.quadraticCurveTo(l / 2, -p, l / 2, -p + r)
  s.bezierCurveTo(l / 2 - 0.12, -p / 3, l / 2 + 0.12, p / 3, l / 2, p - r)
  s.quadraticCurveTo(l / 2, p, l / 2 - r, p)
  s.quadraticCurveTo(0, p + 0.5, -l / 2 + r, p)
  s.quadraticCurveTo(-l / 2, p, -l / 2, p - r)
  s.bezierCurveTo(-l / 2 - 0.12, p / 3, -l / 2 + 0.12, -p / 3, -l / 2, -p + r)
  return s
}
export const DEMI_MARE = 4.3 // jusqu'où va l'eau, devant et derrière le chemin

export class Hauteurs {
  private objets = new Map<object, Group>()
  private matiere = matiereGrain('peau', { echelle: 0.5, force: 0.22, relief: 0.05, mat: 0.6 })
  private matiereBois = matiereGrain('bois', { echelle: 0.5, force: 0.5, relief: 0.06, mat: 0.8 })
  private matiereTerre = matiereGrain('pierre', { echelle: 0.55, force: 0.4, relief: 0.1, mat: 0.85 })
  private matiereNeon = matiereGrain('metal', { echelle: 0.6, force: 0.2, relief: 0.04, mat: 0.4 })
  private matiereArc = new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.06 })
  private matiereTresor = new MeshStandardMaterial({ vertexColors: true, roughness: 0.22, emissive: '#ff9a2e', emissiveIntensity: 0.18 })
  private matiereBord = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })
  private matiereEau: MeshStandardMaterial
  private eau: CanvasTexture
  private matiereHalo = new MeshBasicMaterial({ map: imageHalo(), color: '#ffe98a', transparent: true, depthWrite: false, opacity: 0.9 })
  private matiereFleche = new MeshBasicMaterial({
    transparent: true, depthWrite: false, opacity: 0.95,
    map: imagePeinte(64, 128, (ctx) => {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 11
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const y of [12, 116]) {
        const s = y < 60 ? 1 : -1
        ctx.beginPath()
        ctx.moveTo(12, y + 24 * s)
        ctx.lineTo(32, y)
        ctx.lineTo(52, y + 24 * s)
        ctx.stroke()
      }
    }),
  })
  private scene: Scene

  /** `mouiller` : donne à l'eau le reflet du décor. */
  constructor(scene: Scene, eau: CanvasTexture, mouiller: (m: MeshStandardMaterial) => void) {
    this.scene = scene
    this.eau = eau.clone()
    this.eau.repeat.set(0.22, 0.22)
    this.matiereEau = new MeshStandardMaterial({ color: '#38b6ee', map: this.eau, roughness: 0.12, emissive: '#0b5c86', emissiveIntensity: 0.3 })
    mouiller(this.matiereEau)
  }

  private fabriquer(p: PlateformeVue, theme: StylePlateforme): Group {
    const g = new Group()
    const l = p.l * UNITES
    let m: Mesh
    if (p.sorte === 'toboggan') {
      m = new Mesh(forme('toboggan' + p.y.toFixed(2), () => toboggan(p.y * UNITES)), this.matiereArc)
      m.scale.x = l
    } else {
      const n = Math.max(2, Math.round(l / MORCEAU))
      // Une plateforme fragile est toujours en planches usées : on apprend à la reconnaître.
      const fragile = p.sorte === 'fragile'
      m = new Mesh(fragile ? forme('fragile' + n, () => planches(n)) : forme('p' + theme + '-' + n, () => PLATEFORMES[theme](n)), fragile || theme === 'ponton' ? this.matiereBois : theme === 'neon' ? this.matiereNeon : theme === 'bonbon' || theme === 'glace' ? this.matiere : this.matiereTerre)
      m.scale.x = l / (n * MORCEAU)
      if (p.sorte === 'mobile') {
        // Des flèches : elle monte et elle descend.
        const f = new Mesh(new PlaneGeometry(0.55, 1.1), this.matiereFleche)
        f.position.set(l / 2, -0.45, LARGE / 2 + 0.14)
        g.add(f)
      }
    }
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return g
  }

  maj(e: { dt: number; temps: number; distance: number; plateformes: PlateformeVue[]; rivieres: RiviereVue[]; tresors: TresorVu[] }, theme: (x: number) => StylePlateforme) {
    const encore = new Set<object>()
    const objet = (cle: object, creer: () => Group) => {
      encore.add(cle)
      let g = this.objets.get(cle)
      if (!g) {
        g = creer()
        this.scene.add(g)
        this.objets.set(cle, g)
      }
      return g
    }
    for (const p of e.plateformes) {
      const g = objet(p, () => this.fabriquer(p, theme(p.x)))
      const x = (p.x - e.distance) * UNITES
      if (p.sorte === 'toboggan') {
        g.position.set(x, 0, 0)
        continue
      }
      // Elle s'enfonce un peu sous les pas ; la fragile tremble, puis tombe.
      const pas = p.depuis >= 0 ? Math.sin(Math.min(1, p.depuis * 4) * Math.PI) * 0.12 : 0
      const chute = p.sorte === 'fragile' ? p.depuis - TENUE_FRAGILE : -1
      const tremble = p.sorte === 'fragile' && p.depuis >= 0 && chute < 0 ? Math.sin(e.temps * 60) * 0.05 : 0
      g.position.set(x + tremble, p.y * UNITES - pas + tremble - (chute > 0 ? chute * chute * 22 : 0) + Math.sin(e.temps * 1.7 + p.x * 5) * 0.03, 0)
      g.rotation.z = chute > 0 ? -chute * 0.5 : 0
      g.visible = chute < 1.2
    }
    this.eau.offset.set(e.temps * 0.03, e.temps * 0.06)
    for (const r of e.rivieres) {
      const g = objet(r, () => {
        const groupe = new Group()
        const l = r.l * UNITES
        const plat = (bord: number, y: number, matiere: MeshBasicMaterial | MeshStandardMaterial) => {
          const m = new Mesh(new ShapeGeometry(mare(l + bord * 2, DEMI_MARE + bord, Math.min(0.9, l / 3)), 10).rotateX(-Math.PI / 2), matiere)
          m.position.set(l / 2, y, 0)
          m.receiveShadow = true
          m.userData.jetable = true
          m.layers.set(SANS_REFLET)
          groupe.add(m)
        }
        plat(0.14, 0.03, this.matiereBord)
        plat(0, 0.045, this.matiereEau)
        for (const [i, z] of [-3.2, 2.9, -1.1].entries()) {
          // Des nénuphars.
          const m = new Mesh(forme('nenuphar', nenuphar), this.matiere)
          m.position.set(l * (0.3 + 0.2 * i), 0.07, z)
          m.rotation.y = i * 2
          m.scale.setScalar(Math.min(1, l / 4) * (0.8 + i * 0.12))
          m.receiveShadow = true
          groupe.add(m)
        }
        return groupe
      })
      g.position.x = (r.x - e.distance) * UNITES
      g.children.slice(2).forEach((m, i) => (m.position.y = 0.07 + Math.sin(e.temps * 2 + i * 2) * 0.02))
    }
    for (const t of e.tresors) {
      const g = objet(t, () => {
        const groupe = new Group()
        const m = new Mesh(t.e === 'coeur' ? formeCoeur() : forme('etoile', etoile), this.matiereTresor)
        m.castShadow = true
        const halo = new Mesh(new PlaneGeometry(3.4, 3.4), this.matiereHalo)
        halo.position.z = -0.5
        halo.userData.jetable = true
        groupe.add(m, halo)
        return groupe
      })
      g.visible = !t.pris
      g.position.set((t.x - e.distance) * UNITES, t.y * UNITES + Math.sin(e.temps * 3 + t.x) * 0.12, 0)
      g.children[0].rotation.y = Math.sin(e.temps * 2.2) * 0.7
      g.children[0].scale.setScalar((t.e === 'coeur' ? 0.62 : 0.78) * (1 + Math.sin(e.temps * 7) * 0.05))
      g.children[1].scale.setScalar(1 + Math.sin(e.temps * 4) * 0.1)
    }
    for (const [cle, g] of this.objets) {
      if (encore.has(cle)) continue
      this.scene.remove(g)
      for (const m of g.children) if (m.userData.jetable) (m as Mesh).geometry.dispose()
      this.objets.delete(cle)
    }
  }

  /** Une pièce de chaque matière, pour tout préparer à l'ouverture. */
  echantillons(): Object3D[] {
    const g = forme('p-essai', () => boule('#ffffff', 0, 0, 0, 0.1))
    return [this.matiere, this.matiereBois, this.matiereTerre, this.matiereNeon, this.matiereArc, this.matiereTresor, this.matiereBord, this.matiereEau, this.matiereHalo, this.matiereFleche].map((matiere) => {
      const m = new Mesh(g, matiere)
      m.castShadow = m.receiveShadow = true
      if (matiere === this.matiereEau) m.layers.set(SANS_REFLET)
      return m
    })
  }

  liberer() {
    for (const m of [this.matiere, this.matiereBois, this.matiereTerre, this.matiereNeon, this.matiereArc, this.matiereTresor, this.matiereBord, this.matiereEau, this.matiereHalo, this.matiereFleche]) m.dispose()
    this.matiereFleche.map?.dispose()
    this.eau.dispose()
  }
}

/** Des planches usées et disjointes, retenues par une corde. */
function planches(n: number): BufferGeometry {
  const l = n * MORCEAU
  const p: BufferGeometry[] = []
  const nombre = n * 3
  for (let i = 0; i < nombre; i++) p.push(piece(boite(l / nombre - 0.13, 0.17, LARGE - 0.2 + pseudo(i) * 0.3, 0.05), ['#b98d62', '#a37750', '#c79d72'][i % 3], { x: (i + 0.5) * (l / nombre), y: -0.09 - pseudo(i + 7) * 0.05, rz: (pseudo(i + 3) - 0.5) * 0.09, ry: (pseudo(i + 5) - 0.5) * 0.08 }))
  for (const z of [-0.8, 0.8]) p.push(piece(cylindre(0.05, 0.05, l - 0.1, 8), '#f0dcb4', { x: l / 2, y: -0.22, z, rz: Math.PI / 2 }))
  return souder(p)
}

function nenuphar(): BufferGeometry {
  const p = [piece(cylindre(0.6, 0.56, 0.05, 26), '#3fae5a', {}), piece(cylindre(0.4, 0.4, 0.06, 22), '#5cc772', {})]
  for (let k = 0; k < 7; k++) p.push(boule('#ffb3d9', 0.1 + Math.sin(k * 0.9) * 0.13, 0.12, Math.cos(k * 0.9) * 0.13, [0.08, 0.11, 0.08]))
  p.push(boule('#ffe14d', 0.1, 0.14, 0, 0.08))
  return souder(p)
}
