import { DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import { fonce, luminosite, melange } from '../../personnage/dessin'
import { avecCils } from '../../personnage/scenes'
import { tenueDe, type Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { lunettes, TETE, YEUX } from './chapeaux'
import { cheveux } from './cheveux'
import { anneau, boule, capsule, deux, perle, surface, type Pieces } from './formes'
import { bras, corps, habitsDe, jambe } from './habits'

/*
 * Un enfant en 3D, tout rond comme les animaux du Grand saut, avec sa peau, ses cheveux, ses lunettes et la tenue
 * choisie dans la garde-robe. Marche pour n'importe quel profil. Il regarde vers les z positifs, les pieds en y = 0.
 */

function visage(t: Tenue, cils: boolean): Pieces {
  const { peau } = t
  const mat = luminosite(peau) < 0.42
  const trait = mat ? '#2e1810' : '#5a2f1c'
  const sourcil = luminosite(t.cheveux.couleur) > 0.6 ? '#8a5f2e' : fonce(t.cheveux.couleur, 0.3)
  const z = (x: number, y: number) => surface(TETE, x, y)
  const { x: ex, y: ey } = YEUX
  return [
    boule(peau, 0, 0, 0, TETE),
    ...deux((s) => [
      boule(peau, s * 0.53, -0.06, 0, [0.085, 0.115, 0.075]), boule(melange(peau, '#5a2410', 0.24), s * 0.56, -0.06, 0.03, [0.045, 0.065, 0.045]),
      boule(melange(peau, '#e8604a', 0.42), s * 0.31, -0.19, z(0.31, 0.19) - 0.012, [0.09, 0.062, 0.03], { ry: s * 0.6 }),
      capsule(sourcil, 0.02, 0.12, { x: s * ex, y: ey + 0.175, z: z(ex, ey + 0.175) + 0.008, rz: Math.PI / 2 - s * 0.14, ry: s * 0.1 }),
      ...(cils ? [capsule('#24170f', 0.011, 0.055, { x: s * (ex + 0.085), y: ey + 0.075, z: z(ex + 0.085, ey + 0.075) + 0.02, rz: -s * 0.95 })] : []),
    ]),
    boule(melange(peau, '#5a2410', 0.13), 0, -0.13, z(0, -0.13) + 0.005, [0.052, 0.042, 0.042]),
    anneau(trait, 0.1, 0.018, { y: -0.225, z: z(0, -0.29) + 0.022, rz: Math.PI + 0.45, rx: 0.18 }, Math.PI - 0.9),
    boule(mat ? '#8a3a30' : '#b04a3c', 0, -0.322, z(0, -0.322) + 0.006, [0.055, 0.02, 0.016]),
  ]
}

const yeux = (): Pieces =>
  deux((s) => {
    const z = surface(TETE, YEUX.x, YEUX.y)
    return [boule('#24170f', s * YEUX.x, 0, z - 0.002, [0.066, 0.088, 0.045], { ry: s * 0.3 }), perle('#ffffff', s * YEUX.x + 0.026, 0.034, z + 0.036, 0.024), perle('#ffffff', s * YEUX.x - 0.02, -0.03, z + 0.038, 0.011)]
  })

/** Ce que tout personnage de l'appartement sait faire (les parents et Alma suivront le même modèle). */
export interface Personnage {
  groupe: Group
  /** `pas` : avancée des pas ; `elan` de 0 (arrêté) à 1 (il marche). */
  animer: (temps: number, pas: number, elan: number) => void
}

/** Les formes d'une tenue sont gardées : revenir dans l'appartement est immédiat. */
let gardees: { cle: string; formes: Record<string, BufferGeometry> } | null = null

export function fabriquerEnfant(profil: Profil): Personnage {
  const t = tenueDe(profil)
  const h = habitsDe(t)
  const cle = profil.id + JSON.stringify(t)
  if (gardees?.cle !== cle) {
    gardees = {
      cle,
      formes: {
        corps: souder(corps(h, t.peau)),
        tete: souder([...visage(t, avecCils(profil.id)), ...cheveux(t.cheveux, t.peau, h.couvre, h.capuche), ...h.tete, ...lunettes(t.yeux)]),
        yeux: souder(yeux()),
        bras: souder(bras(h, t.peau)),
        gauche: souder(jambe(h, t.peau, -1)),
        droite: souder(jambe(h, t.peau, 1)),
      },
    }
  }
  const f = gardees.formes
  const matiere = new MeshStandardMaterial({ fog: false, vertexColors: true, roughness: 0.62, side: DoubleSide })
  const groupe = new Group()
  const montrer = (g: BufferGeometry, parent: Group, x = 0, y = 0, z = 0) => {
    const m = new Mesh(g, matiere)
    m.receiveShadow = true
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const buste = new Group()
  const tete = new Group()
  buste.position.y = 0.84
  tete.position.set(0, 0.93, 0.02)
  groupe.add(buste)
  buste.add(tete)
  montrer(f.corps, buste)
  montrer(f.tete, tete)
  // Des lunettes de soleil ou à motif cachent les vrais yeux.
  const regard = ['soleil', 'etoiles', 'coeurs'].includes(t.yeux.forme) ? null : montrer(f.yeux, tete, 0, YEUX.y)
  const jambes = [montrer(f.gauche, groupe, -0.165, 0.5), montrer(f.droite, groupe, 0.165, 0.5)]
  const lesBras = [-1, 1].map((c) => montrer(f.bras, buste, c * 0.345, 0.22))
  if (h.vitre) {
    const v = new Mesh(new SphereGeometry(0.76, 28, 20), new MeshPhysicalMaterial({ color: '#cfeaff', transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false }))
    v.position.set(0, 0.03, 0.02)
    tete.add(v)
  }

  return {
    groupe,
    animer(temps, pas, elan) {
      jambes.forEach((j, i) => {
        j.rotation.x = Math.sin(pas + i * Math.PI) * 0.75 * elan
        j.position.y = 0.5 + Math.max(0, Math.cos(pas + i * Math.PI)) * 0.07 * elan
      })
      lesBras.forEach((b, i) => {
        const c = i ? 1 : -1
        b.rotation.x = -Math.sin(pas + i * Math.PI) * 0.8 * elan
        b.rotation.z = c * (0.3 + Math.sin(temps * 1.8) * 0.03 * (1 - elan))
      })
      buste.position.y = 0.84 + Math.abs(Math.sin(pas)) * 0.06 * elan + Math.sin(temps * 2.2) * 0.012 * (1 - elan)
      buste.rotation.set(0.07 * elan, Math.sin(pas) * 0.09 * elan, 0)
      // À l'arrêt, l'enfant regarde un peu autour de lui. Il lève un peu le nez : vu d'en haut, on voit mieux son visage.
      tete.rotation.set(-0.24 - 0.05 * elan, Math.sin(temps * 0.7) * 0.22 * (1 - elan), Math.sin(temps * 1.1) * 0.035)
      // Un clignement d'yeux toutes les quatre secondes environ.
      if (regard) regard.scale.y = Math.max(0.08, Math.min(1, Math.abs((temps % 3.9) - 0.12) * 11))
    },
  }
}
