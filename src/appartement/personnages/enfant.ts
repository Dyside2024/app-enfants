import { Mesh, MeshPhysicalMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { clair, fonce, luminosite, melange } from '../../personnage/dessin'
import { avecCils } from '../../personnage/scenes'
import { tenueDe, type Tenue } from '../../personnage/tenue'
import type { Profil } from '../../stockage/db'
import { separer } from '../famille/etoffes'
import { Pantin, volumeDe } from '../famille/pantin'
import { chacune, dUnCoup, Moule, petitAPetit, plusTard, Travail } from '../famille/reserve'
import { lunettes, TETE, YEUX } from './chapeaux'
import { cheveux } from './cheveux'
import { anneau, boule, capsule, deux, perle, surface, type Pieces } from './formes'
import { bras, contraintes, corps, habitsDe, jambe } from './habits'
import { coiffer, en, tete, vetir } from './soin'
import { souderMatieres as souder } from '../../rendu/matieres'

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
  return en('peau', [
    tete(peau, TETE),
    ...deux((s) => [
      boule(peau, s * 0.53, -0.06, 0, [0.085, 0.115, 0.075]), boule(melange(peau, '#5a2410', 0.24), s * 0.56, -0.06, 0.03, [0.045, 0.065, 0.045]),
      boule(sourcil, 0, 0, 0, [0.021, 0.082, 0.02], { x: s * ex, y: ey + 0.175, z: z(ex, ey + 0.175) + 0.008, rz: Math.PI / 2 - s * 0.14, ry: s * 0.1 }),
      ...(cils ? [capsule('#24170f', 0.011, 0.055, { x: s * (ex + 0.085), y: ey + 0.075, z: z(ex + 0.085, ey + 0.075) + 0.02, rz: -s * 0.95 })] : []),
    ]),
    boule(melange(peau, '#5a2410', 0.13), 0, -0.13, z(0, -0.13) + 0.005, [0.052, 0.042, 0.042]),
    anneau(trait, 0.1, 0.018, { y: -0.225, z: z(0, -0.29) + 0.022, rz: Math.PI + 0.45, rx: 0.18 }, Math.PI - 0.9),
    boule(mat ? '#8a3a30' : '#b04a3c', 0, -0.322, z(0, -0.322) + 0.006, [0.055, 0.02, 0.016]),
  ])
}

/** Le blanc de l'œil, un iris brun avec du clair en bas, la pupille, deux éclats de lumière et le trait des cils. */
export const yeux = (iris = '#6a3c1e'): Pieces =>
  deux((s) => {
    const z = surface(TETE, YEUX.x, YEUX.y)
    const [x, ry] = [s * YEUX.x, s * 0.3]
    return [
      ...en('oeil', [
        boule('#fffaf2', x, 0, z - 0.012, [0.08, 0.098, 0.045], { ry }), boule(iris, x - s * 0.004, -0.002, z + 0.004, [0.061, 0.079, 0.038], { ry }), boule(clair(iris, 0.28), x - s * 0.004, -0.034, z + 0.01, [0.04, 0.034, 0.033], { ry }),
        boule('#160d08', x - s * 0.004, 0.002, z + 0.013, [0.038, 0.052, 0.034], { ry }), perle('#ffffff', x + 0.024, 0.036, z + 0.042, [0.021, 0.024, 0.012]), perle('#ffffff', x - 0.022, -0.036, z + 0.038, 0.01),
      ]),
      ...en('peau', [anneau('#24150d', 0.083, 0.0105, { x, y: 0.012, z: z + 0.014, ry, rz: 0.42, t: [1, 1.1, 1] }, Math.PI - 0.84, 14)]),
    ]
  })

/** Les formes d'une tenue sont gardées : revenir dans l'appartement est immédiat. */
const gardees = new Map<string, { cle: string; moule: Moule; casquee: Travail<BufferGeometry> }>()
const TAILLE = { cp: 0.7, maternelle: 0.64 }

function moulerEnfant(profil: Profil) {
  const t = tenueDe(profil)
  const cle = JSON.stringify(t)
  const deja = gardees.get(profil.id)
  if (deja?.cle === cle) return deja
  const h = habitsDe(t)
  // Des lunettes de soleil ou à motif cachent les vrais yeux.
  const caches = ['soleil', 'etoiles', 'coeurs'].includes(t.yeux.forme)
  const habits = new Travail(function* () {
    const pieces = corps(h, t.peau)
    yield
    return separer(yield* chacune(pieces, vetir))
  })
  function* tete(coiffure: () => Pieces, chapeau: Pieces) {
    const v = visage(t, avecCils(profil.id))
    yield
    const meches = coiffure()
    yield
    const c = yield* chacune(meches, coiffer)
    return souder([...v, ...c, ...en('habit', chapeau), ...lunettes(t.yeux)])
  }
  const g = {
    cle,
    moule: new Moule({
      *corps() {
        const { fixes } = yield* habits.suite()
        yield
        return souder(fixes)
      },
      *souple() {
        const { souples } = yield* habits.suite()
        return souples.length ? souder(souples) : null
      },
      tete: () => tete(() => cheveux(t.cheveux, t.peau, contraintes(t, h)), h.tete),
      yeux: dUnCoup(() => caches ? null : souder(yeux())),
      bras: dUnCoup(() => souder(bras(h, t.peau), 'habit')),
      gauche: dUnCoup(() => souder(jambe(h, t.peau, -1), 'habit')),
      droite: dUnCoup(() => souder(jambe(h, t.peau, 1), 'habit')),
    }),
    // À poney, le casque remplace le chapeau : la tête est refaite sans lui.
    casquee: new Travail(() => tete(() => cheveux(t.cheveux, t.peau, { couvert: true, dos: h.dos }), [])),
  }
  gardees.set(profil.id, g)
  return g
}
/** Il arrive bientôt : on le prépare petit à petit. */
export const prevoirEnfant = (profil: Profil) => moulerEnfant(profil).moule.prevoir(volumeDe)
/** Il va mettre un casque. */
export const prevoirCasque = (profil: Profil) => {
  const { casquee } = moulerEnfant(profil)
  petitAPetit(casquee)
  plusTard(() => volumeDe(casquee.tout))
}

export function fabriquerEnfant(profil: Profil): Pantin {
  const h = habitsDe(tenueDe(profil))
  const g = moulerEnfant(profil)
  const e = new Pantin(g.moule.formes, { echelle: TAILLE[profil.niveau], hanche: 0.5, buste: 0.84, tete: 0.93, tailleTete: 1, epaule: [0.345, 0.22], bras: 0.37, yeux: YEUX.y })
  e.sousCasque = () => g.casquee.tout
  if (h.vitre) {
    const v = new Mesh(new SphereGeometry(0.76, 28, 20), new MeshPhysicalMaterial({ color: '#cfeaff', transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false }))
    v.position.set(0, 0.03, 0.02)
    e.tete.add(v)
  }
  return e
}
