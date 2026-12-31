/*
 * Les gestes des personnages. Chaque geste reçoit le temps écoulé et change la pose de repos.
 * d = main droite, g = main gauche ; `x` négatif = le bras monte devant, `z` positif = il s'écarte du corps.
 */

export interface Pose {
  dx: number; dz: number; gx: number; gz: number
  /** Le buste : penché en avant, tourné, incliné. */
  bx: number; by: number; bz: number
  /** La tête. */
  tx: number; ty: number; tz: number
  /** Les jambes (négatif = devant), et leur écart. */
  jd: number; jg: number; jz: number
  /** Monte ou descend tout le corps. */
  y: number
  /** L'objet tenu dans la main bascule vers l'avant (la fourchette, vers l'assiette). */
  o: number
}
export const REPOS: Pose = { dx: 0, dz: 0.3, gx: 0, gz: 0.3, bx: 0, by: 0, bz: 0, tx: -0.24, ty: 0, tz: 0, jd: 0, jg: 0, jz: 0, y: 0, o: 0 }

export type Geste = (t: number, p: Pose) => void
const { sin, cos, abs, max, PI } = Math
const mettre = (p: Pose, q: Partial<Pose>) => Object.assign(p, q)
/** Va de 0 à 1 puis revient, une fois toutes les `tour` secondes, pendant `part` du tour. */
const parfois = (t: number, tour: number, part: number) => {
  const v = (t % tour) / tour
  return v < part ? sin((v / part) * PI) : 0
}
const assis = (p: Pose) => mettre(p, { jd: -1.42, jg: -1.42, jz: 0.1 })

export const GESTES: Record<string, Geste> = {
  // ---------- Debout ----------
  remuer: (t, p) => mettre(p, { dx: -1.25 + sin(t * 4) * 0.1, dz: -0.1 + cos(t * 4) * 0.18, gx: -0.35, gz: 0.6, by: sin(t * 0.8) * 0.12, tx: -0.05 }),
  danserCuisine: (t, p) => mettre(p, { dx: -1.4 + sin(t * 5) * 0.25, dz: cos(t * 5) * 0.2, gx: -1.6 + sin(t * 2.5) * 0.5, gz: 0.7, by: sin(t * 2.5) * 0.45, bz: sin(t * 5) * 0.1, y: abs(sin(t * 5)) * 0.07, tz: sin(t * 5) * 0.14 }),
  boire: (t, p) => {
    const k = parfois(t, 5, 0.4)
    mettre(p, { dx: -1.05 - k * 1.15, dz: -0.1 - k * 0.3, tx: -0.2 - k * 0.2, gx: -0.2, gz: 0.4 })
  },
  /** Debout, un biscuit à la main. */
  croquer: (t, p) => {
    const k = parfois(t, 2.2, 0.6)
    mettre(p, { dx: -1.05 - k * 1.1, dz: -0.1 - k * 0.25, gx: -0.2, gz: 0.35, tx: -0.2 - k * 0.1 })
  },
  mettreTable: (t, p) => {
    const k = parfois(t, 3.2, 0.5)
    mettre(p, { dx: -1.15 - k * 0.15, dz: -0.12, gx: -1.15, gz: -0.12, bx: 0.06 + k * 0.3, by: sin(t * 0.6) * 0.4 })
  },
  arroser: (t, p) => mettre(p, { dx: -1.35 + sin(t * 1.4) * 0.1, dz: 0.05 + sin(t * 0.8) * 0.12, gx: -0.2, bx: 0.1, tx: -0.05, ty: 0 }),
  frotter: (t, p) => mettre(p, { dx: -1.15 + sin(t * 6) * 0.13, dz: -0.15 + cos(t * 6) * 0.13, gx: -1.1, gz: -0.12, bx: 0.14, tx: 0 }),
  maquiller: (t, p) => mettre(p, { dx: -2.2 + sin(t * 3) * 0.05, dz: -0.32 + sin(t * 3) * 0.07, gx: -0.9, gz: 0.1, tx: -0.12, ty: sin(t * 0.7) * 0.3, tz: sin(t * 0.9) * 0.1 }),
  telephoner: (t, p) => mettre(p, { dx: -2.3, dz: 0.42, gx: -0.8 + sin(t * 2.2) * 0.35, gz: 0.35 + sin(t * 1.3) * 0.2, tz: -0.12, tx: -0.2 + sin(t * 2.5) * 0.06, by: sin(t * 0.6) * 0.15 }),
  choisir: (t, p) => mettre(p, { dx: -1.35, dz: -0.05, gx: -1.35, gz: -0.05, by: sin(t * 0.9) * 0.6, tx: 0.05, tz: sin(t * 0.9) * 0.12 }),
  melanger: (t, p) => mettre(p, { dx: -1.25 + sin(t * 6) * 0.12, dz: -0.25 + cos(t * 6) * 0.14, gx: -1.05, gz: -0.3, tx: -0.02, bz: sin(t * 3) * 0.03 }),
  danser: (t, p) => mettre(p, { dx: -1.2 + sin(t * 4) * 0.7, dz: 0.8, gx: -1.2 - sin(t * 4) * 0.7, gz: 0.8, by: sin(t * 2) * 0.5, bz: sin(t * 4) * 0.12, y: abs(sin(t * 4)) * 0.09, tz: sin(t * 4) * 0.15, jd: max(0, sin(t * 4)) * -0.35, jg: max(0, -sin(t * 4)) * -0.35 }),
  valser: (t, p) => mettre(p, { dx: -1.35, dz: 0.25, gx: -1.45, gz: 0.35, bz: sin(t * 2.4) * 0.1, y: abs(sin(t * 2.4)) * 0.05, ty: 0, jd: sin(t * 2.4) * 0.2, jg: -sin(t * 2.4) * 0.2 }),
  etirer: (t, p) => {
    const k = 0.5 - 0.5 * cos(t * 0.9)
    mettre(p, { dx: -0.1, gx: -0.1, dz: 0.4 + k * 2.4, gz: 0.4 + k * 2.4, bz: sin(t * 0.45) * 0.28 * k, tx: -0.24 - k * 0.15, y: k * 0.05 })
  },
  halteres: (t, p) => mettre(p, { dx: -1 + sin(t * 3) * 0.95, gx: -1 - sin(t * 3) * 0.95, dz: 0.18, gz: 0.18, y: abs(sin(t * 3)) * 0.02 }),
  gym: (t, p) => {
    const k = 0.5 - 0.5 * cos(t * 5)
    mettre(p, { dx: 0, gx: 0, dz: 0.25 + k * 2.4, gz: 0.25 + k * 2.4, jz: k * 0.42, y: abs(sin(t * 5)) * 0.12, ty: 0 })
  },
  sport: (t, p) => GESTES[t % 12 < 6 ? 'gym' : 'etirer'](t, p),
  saluer: (t, p) => mettre(p, { dx: -0.2, dz: 2.5 + sin(t * 9) * 0.25, ty: 0, tz: 0.08 }),
  parler: (t, p) => mettre(p, { dx: -0.9 + sin(t * 3.1) * 0.4, dz: 0.25, gx: -0.7 + sin(t * 2.3 + 1) * 0.4, gz: 0.3, tx: -0.2 + sin(t * 4) * 0.07, ty: sin(t * 1.1) * 0.12 }),
  ecouter: (t, p) => mettre(p, { dz: 0.2, gz: 0.2, tx: -0.42 + sin(t * 2.6) * 0.06, ty: 0, tz: sin(t * 0.9) * 0.1 }),
  /** Une grosse peur pour rire : les mains au visage, il recule en tremblant. */
  peur: (t, p) => mettre(p, { dx: -2.25, gx: -2.25, dz: -0.3, gz: -0.3, bx: -0.16, bz: sin(t * 30) * 0.03, tx: -0.2, ty: sin(t * 26) * 0.05, jz: 0.12, y: abs(sin(t * 9)) * 0.05 * max(0, 1 - t * 0.7) }),
  // ---------- Avec quelqu'un ----------
  calin: (t, p) => mettre(p, { dx: -1.35, dz: -0.18, gx: -1.35, gz: -0.18, bx: 0.12, bz: sin(t * 2) * 0.08, ty: 0.35, tx: -0.15 }),
  calinBaisse: (t, p) => mettre(p, { dx: -0.95, dz: -0.1, gx: -0.95, gz: -0.1, bx: 0.42, bz: sin(t * 2) * 0.08, ty: 0.3, tx: -0.1 }),
  porter: (t, p) => mettre(p, { dx: -2.75 + sin(t * 2.4) * 0.12, dz: 0.12, gx: -2.75 + sin(t * 2.4) * 0.12, gz: 0.12, by: sin(t * 1.2) * 0.3, tx: -0.45 }),
  avion: (t, p) => mettre(p, { dx: -0.2, dz: 1.55 + sin(t * 3) * 0.2, gx: -0.2, gz: 1.55 - sin(t * 3) * 0.2, bx: 0.5, bz: sin(t * 1.6) * 0.2, jd: 0.5 + sin(t * 6) * 0.15, jg: 0.5 - sin(t * 6) * 0.15, tx: -0.5 }),
  tapeMain: (t, p) => {
    const k = parfois(t, 1.1, 0.55)
    mettre(p, { dx: -1 - k * 1.05, dz: 0.25 - k * 0.3, ty: 0, y: k * 0.06 })
  },
  grimace: (t, p) => mettre(p, { dx: -0.3, dz: 2.35 + sin(t * 12) * 0.12, gx: -0.3, gz: 2.35 - sin(t * 12) * 0.12, tz: sin(t * 5) * 0.3, ty: 0, bx: 0.12, y: abs(sin(t * 5)) * 0.05 }),
  rire: (t, p) => mettre(p, { dx: -0.9, dz: -0.35, gx: -0.9, gz: -0.35, bx: 0.1 + sin(t * 11) * 0.06, tx: -0.4 + sin(t * 11) * 0.05, ty: 0, y: abs(sin(t * 11)) * 0.02 }),
  lancer: (t, p) => {
    const k = parfois(t, 2, 0.4)
    mettre(p, { dx: -0.7 - k * 1.6, dz: 0.1, gx: -0.7 - k * 1.2, gz: 0.1, bx: k * 0.12, ty: 0, y: k * 0.06 })
  },
  coiffer: (t, p) => mettre(p, { dx: -1.55 + sin(t * 2.6) * 0.3, dz: -0.05, gx: -1.35, gz: -0.1, bx: 0.12, tx: 0.02, ty: 0 }),
  epaules: (t, p) => mettre(p, { jd: -1.25, jg: -1.25, jz: 0.5, dx: -0.4, gx: -0.4, dz: 2.2 + sin(t * 4) * 0.3, gz: 2.2 - sin(t * 4) * 0.3, bz: sin(t * 2) * 0.05 }),
  porterEpaules: (t, p) => mettre(p, { dx: -2.2, dz: 0.35, gx: -2.2, gz: 0.35, tx: -0.2 + sin(t) * 0.02 }),
  gratter: (t, p) => mettre(p, { dx: -1.35 + sin(t * 7) * 0.2, dz: -0.05, gx: -0.5, gz: 0.4, bx: 0.08, tx: -0.1, ty: 0, tz: sin(t * 3.5) * 0.12 }),
  taper: (t, p) => mettre(p, { dx: -1.45 + sin(t * 9) * 0.14, dz: -0.08, gx: -1.45 + sin(t * 8 + 2) * 0.14, gz: -0.08, tx: -0.1, ty: 0 }),
  // Accroupi près d'Alma
  caresser: (t, p) => mettre(p, { y: -0.2, bx: 0.62, jd: -0.75, jg: 0.35, dx: -1.35 + sin(t * 3) * 0.22, dz: -0.05, gx: -0.4, gz: 0.2, tx: -0.35, ty: 0 }),
  plumeau: (t, p) => mettre(p, { bx: 0.12, dx: -1.35 + sin(t * 3.4) * 0.32, dz: 0.1 + sin(t * 2.1) * 0.35, gz: 0.4, tx: -0.05, ty: sin(t * 2.1) * -0.15 }),
  servir: (t, p) => mettre(p, { bx: 0.45, y: -0.08, jd: -0.4, dx: -1.35, dz: 0.05 + sin(t * 9) * 0.06, tx: -0.2, ty: 0 }),
  // ---------- Avec les jouets et les mini-jeux ----------
  tenir: (_, p) => mettre(p, { dx: -1.12, dz: -0.22, gx: -1.12, gz: -0.22 }),
  guitareDebout: (t, p) => mettre(p, { gx: -1.25 + sin(t * 0.8) * 0.05, gz: 0.3 + sin(t * 0.8) * 0.1, dx: -0.72 + sin(t * 7) * 0.16, dz: -0.28, tx: -0.12 + sin(t * 3.5) * 0.06, tz: 0.08, by: sin(t * 1.7) * 0.1, y: abs(sin(t * 3.5)) * 0.015 }),
  brasHaut: (t, p) => mettre(p, { dx: -2.9 + sin(t * 6) * 0.12, gx: -2.9 - sin(t * 6) * 0.12, dz: 0.25, gz: 0.25, y: max(0, sin(t * 6)) * 0.1, tx: -0.35, ty: 0 }),
  accroupi: (t, p) => {
    const k = 0.5 - cos(t * 4) * 0.5
    mettre(p, { y: -0.2 * k, jd: -0.95 * k, jg: -0.95 * k, jz: 0.22, bx: 0.25 * k, dx: -1.45 * k, gx: -1.45 * k, dz: 0.05, gz: 0.05, tx: -0.24 - 0.2 * k, ty: 0 })
  },
  etoileSaut: (t, p) => {
    const k = abs(sin(t * 5))
    mettre(p, { y: k * 0.22, jz: k * 0.6, dz: 0.3 + k * 2.1, gz: 0.3 + k * 2.1, ty: 0 })
  },
  flamant: (t, p) => mettre(p, { dz: 1.5, gz: 1.5, jg: -1.1, bz: sin(t * 3) * 0.12, tz: sin(t * 3) * -0.1, ty: 0 }),
  cache: (t, p) => mettre(p, { y: -0.24, jd: -1.2, jg: -1.2, bx: 0.4, dx: -1.9, gx: -1.9, dz: -0.3, gz: -0.3, tx: -0.2, ty: sin(t * 1.3) * 0.4 }),
  yeuxCaches: (t, p) => mettre(p, { dx: -2.35, gx: -2.35, dz: -0.42, gz: -0.42, tx: 0.1, ty: 0, bz: sin(t * 3) * 0.05 }),
  regarderDehors: (t, p) => mettre(p, { dx: -1.15, dz: 0.12, gx: -1.15, gz: 0.12, tx: -0.2, ty: sin(t * 0.6) * 0.5, y: max(0, sin(t * 0.9)) * 0.03 }),
  // ---------- Assis ----------
  guitare: (t, p) => {
    assis(p)
    mettre(p, { gx: -1.25 + sin(t * 0.8) * 0.05, gz: 0.3 + sin(t * 0.8) * 0.1, dx: -0.72 + sin(t * 7) * 0.16, dz: -0.28, tx: 0.02 + sin(t * 3.5) * 0.07, tz: 0.1, bx: sin(t * 3.5) * 0.02 })
  },
  clavier: (t, p) => {
    assis(p)
    mettre(p, { dx: -1.2 + sin(t * 11) * 0.06, dz: -0.12 + sin(t * 1.7) * 0.1, gx: -1.2 + sin(t * 9 + 1) * 0.06, gz: -0.12 + sin(t * 1.3) * 0.1, tx: -0.12, ty: sin(t * 0.5) * 0.12, bz: sin(t * 2) * 0.03 })
  },
  lire: (t, p) => {
    assis(p)
    const k = parfois(t, 7, 0.1)
    mettre(p, { dx: -1.05 - k * 0.3, dz: -0.12 - k * 0.3, gx: -1.05, gz: -0.12, tx: 0.08, ty: sin(t * 0.9) * 0.1 })
  },
  manger: (t, p) => {
    assis(p)
    // Il pique dans l'assiette, porte la fourchette à la bouche, puis regarde les autres en mâchant.
    const v = (t % 4.6) / 4.6
    const doux = (a: number, b: number) => {
      const k = max(0, Math.min(1, (v - a) / (b - a)))
      return k * k * (3 - 2 * k)
    }
    const bouche = doux(0.22, 0.36) * (1 - doux(0.48, 0.62))
    const pique = v < 0.22 ? sin((v / 0.22) * PI) : 0
    const mache = doux(0.55, 0.65) * (1 - doux(0.92, 1))
    mettre(p, { jd: -1.18, jg: -1.18, dx: -1.24 + pique * 0.08 - bouche * 0.88, dz: -0.1 - bouche * 0.2, o: 0.72 * (1 - bouche) + pique * 0.12, gx: -1.26, gz: 0.02, bx: 0.05 + pique * 0.05, tx: -0.08 - bouche * 0.1 + sin(t * 9) * 0.02 * mache, ty: sin(t * 0.5) * 0.5 * mache })
  },
  /** Une tasse à la main, assis à table. */
  boireAssis: (t, p) => {
    assis(p)
    const k = parfois(t, 5, 0.4)
    mettre(p, { jd: -1.18, jg: -1.18, dx: -1.36 - k * 0.84, dz: -0.1 - k * 0.3, tx: -0.12 - k * 0.2, gx: -1.26, gz: 0.02, ty: sin(t * 0.5) * 0.4 * (1 - k) })
  },
  regarder: (t, p) => {
    assis(p)
    mettre(p, { dx: -0.55, dz: 0.05, gx: -0.55, gz: 0.05, tx: -0.2, ty: sin(t * 0.35) * 0.12, y: parfois(t, 9, 0.12) * sin(t * 20) * 0.02 })
  },
  musique: (t, p) => {
    assis(p)
    mettre(p, { dx: -0.6 + sin(t * 4) * 0.12, dz: 0.05, gx: -0.6 - sin(t * 4) * 0.12, gz: 0.05, tz: sin(t * 2) * 0.2, bz: sin(t * 2) * 0.07, tx: -0.2 + sin(t * 4) * 0.05 })
  },
  dessiner: (t, p) => {
    assis(p)
    mettre(p, { dx: -1.2 + sin(t * 5) * 0.07, dz: -0.2 + sin(t * 3.1) * 0.12, gx: -1.1, gz: -0.05, bx: 0.16, tx: 0.02, ty: sin(t * 0.6) * 0.1 })
  },
  jouerSol: (t, p) => {
    assis(p)
    mettre(p, { jz: 0.4, dx: -0.95 + sin(t * 2) * 0.1, dz: 0.1 + sin(t * 1.6) * 0.45, gx: -0.7, gz: 0.1, bx: 0.14, by: sin(t * 1.6) * -0.25, tx: -0.02, ty: 0 })
  },
  raconter: (t, p) => {
    GESTES.lire(t, p)
    p.ty = parfois(t, 5, 0.4) * 0.6
    p.tx = -0.05
  },
  ecouterAssis: (t, p) => {
    assis(p)
    mettre(p, { dx: -0.6, dz: 0, gx: -0.6, gz: 0, tx: -0.35, tz: sin(t * 0.8) * 0.1 })
  },
  sauterBalles: (t, p) => {
    const k = abs(sin(t * 3.2))
    mettre(p, { y: k * 0.45, dz: 1.2 + k * 1.2, gz: 1.2 + k * 1.2, jd: -k * 0.7, jg: -k * 0.7, by: sin(t * 1.1) * 0.6 })
  },
  photo: (t, p) => mettre(p, { dx: -1.85, dz: -0.25, gx: -1.85, gz: -0.25, tx: -0.1, ty: 0, bx: sin(t) * 0.04 }),
  // ---------- Dans les coins de l'appartement ----------
  sauterLit: (t, p) => {
    const k = abs(sin(t * 4.2))
    const grand = sin(t * 1.05) > 0.3 ? 1 : 0
    mettre(p, { y: k * 0.62, dz: 1.1 + k * 1.5, gz: 1.1 + k * 1.5, jz: grand * k * 0.55, jd: -k * 0.5 * (1 - grand), jg: -k * 0.5 * (1 - grand), by: sin(t * 0.8) * 0.5, tx: -0.24, tz: sin(t * 2.1) * 0.08 })
  },
  dents: (t, p) => mettre(p, { dx: -1.95 + sin(t * 11) * 0.12, dz: -0.1 + sin(t * 11) * 0.05, gx: -0.3, gz: 0.35, tz: sin(t * 5.5) * 0.05, ty: 0.05 + sin(t * 1.2) * 0.12, tx: -0.26 }),
  bain: (t, p) => mettre(p, { y: sin(t * 1.6) * 0.02, dz: 0.05, gz: 0.05, tx: -0.42 + sin(t * 1.1) * 0.05, ty: sin(t * 0.7) * 0.35, tz: sin(t * 1.3) * 0.1 }),
  // ---------- Couché ----------
  dormir: (t, p) => mettre(p, { dx: -0.1, gx: -0.1, dz: 0.12, gz: 0.12, tx: -0.04, ty: -0.42, tz: 0, y: 0, bx: 0.17 + sin(t * 1.4) * 0.015 }),
}
