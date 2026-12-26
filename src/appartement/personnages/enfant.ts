import { Mesh, MeshPhysicalMaterial, SphereGeometry } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import { fonce, luminosite, melange } from '../../personnage/dessin'
import { avecCils } from '../../personnage/scenes'
import { tenueDe, type Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { Pantin, type Corps } from '../famille/pantin'
import { lunettes, TETE, YEUX } from './chapeaux'
import { cheveux } from './cheveux'
import { anneau, boule, capsule, deux, perle, surface, type Pieces } from './formes'
import { bras, corps, habitsDe, jambe } from './habits'

/*
 * Un enfant en 3D, tout rond comme les animaux du Grand saut, avec sa peau, ses cheveux, ses lunettes et la tenue
 * choisie dans la garde-robe. Marche pour n'importe quel profil. Il regarde vers les z positifs, les pieds en y = 0.
 */

export function visage(t: Pick<Tenue, 'peau' | 'cheveux'>, cils: boolean): Pieces {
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

export const yeux = (): Pieces =>
  deux((s) => {
    const z = surface(TETE, YEUX.x, YEUX.y)
    return [boule('#24170f', s * YEUX.x, 0, z - 0.002, [0.066, 0.088, 0.045], { ry: s * 0.3 }), perle('#ffffff', s * YEUX.x + 0.026, 0.034, z + 0.036, 0.024), perle('#ffffff', s * YEUX.x - 0.02, -0.03, z + 0.038, 0.011)]
  })

/** Les formes d'une tenue sont gardées : revenir dans l'appartement est immédiat. */
const gardees = new Map<string, { cle: string; formes: Corps }>()
const TAILLE = { cp: 0.7, maternelle: 0.64 }

export function fabriquerEnfant(profil: Profil): Pantin {
  const t = tenueDe(profil)
  const h = habitsDe(t)
  const cle = JSON.stringify(t)
  let g = gardees.get(profil.id)
  if (g?.cle !== cle) {
    // Des lunettes de soleil ou à motif cachent les vrais yeux.
    const caches = ['soleil', 'etoiles', 'coeurs'].includes(t.yeux.forme)
    g = {
      cle,
      formes: {
        corps: souder(corps(h, t.peau)),
        tete: souder([...visage(t, avecCils(profil.id)), ...cheveux(t.cheveux, t.peau, h.couvre, h.capuche), ...h.tete, ...lunettes(t.yeux)]),
        yeux: caches ? null : souder(yeux()),
        bras: souder(bras(h, t.peau)),
        gauche: souder(jambe(h, t.peau, -1)),
        droite: souder(jambe(h, t.peau, 1)),
      },
    }
    gardees.set(profil.id, g)
  }
  const e = new Pantin(g.formes, { echelle: TAILLE[profil.niveau], hanche: 0.5, buste: 0.84, tete: 0.93, tailleTete: 1, epaule: [0.345, 0.22], bras: 0.37, yeux: YEUX.y })
  if (h.vitre) {
    const v = new Mesh(new SphereGeometry(0.76, 28, 20), new MeshPhysicalMaterial({ color: '#cfeaff', transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false }))
    v.position.set(0, 0.03, 0.02)
    e.tete.add(v)
  }
  return e
}
