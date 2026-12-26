import { BoxGeometry, BufferAttribute, Color, Group, Mesh, PlaneGeometry, type BufferGeometry, type Material } from 'three'
import { souder } from '../../modules/jeux/course3d/outils'
import { habiller, souderMatieres } from '../../rendu/matieres'
import { boitesDe, type Boite } from '../../rendu/volume'
import { ACCROCHES, EPAISSEUR, HAUTEUR_MUR, MURS, PIECES, PLACARDS, pieceEn, type Cote, type Mur, type PieceId } from '../plan'
import { ACCROCHABLES } from './accroches'
import type { Pieces } from './formes'

/*
 * Les murs. Chacun est un objet à part qui s'abaisse quand il cacherait l'enfant : on voit alors
 * la pièce comme dans une maison de poupée. Ce qui est accroché dessus disparaît avec lui.
 */

const MUR = '#f7f3ec'
const TRANCHE = '#cbb9a2'
const CADRE = '#ffffff'
const PORTE = '#e7d3b3'
const HAUT_PORTE = 2.05
const APPUI = 0.85
const HAUT_FENETRE = 2.15
/** Hauteur d'un mur abaissé. */
const BAS = 0.24

/** Une boîte entre deux coins ; le dessus a sa propre couleur (la tranche du mur). */
function bloc(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, couleur: string, dessus = couleur): BufferGeometry {
  const g = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed()
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  g.deleteAttribute('uv')
  const [c, d] = [new Color(couleur), new Color(dessus)]
  const teintes = new Float32Array(36 * 3)
  for (let i = 0; i < 36; i++) (i >= 12 && i < 18 ? d : c).toArray(teintes, i * 3) // faces : droite, gauche, dessus…
  g.setAttribute('color', new BufferAttribute(teintes, 3))
  return g
}

/** Tourne un objet dessiné vers les z positifs. */
export const TOUR: Record<Cote, number> = { bas: 0, haut: Math.PI, droite: Math.PI / 2, gauche: -Math.PI / 2 }

export interface MurVivant {
  groupe: Group
  /** Les objets accrochés, cachés quand le mur est bas. */
  accroches: Mesh[]
  fixe: boolean
  /** Cache la vue seulement si l'enfant est plus haut sur l'écran que ce mur. */
  z: number
  couche: boolean
  voisines: Set<PieceId | null>
  hauteur: number
  boites: Boite[]
}

export interface MatieresMurs {
  mur: Material
  /** Ce qui est accroché aux murs. */
  objet: Material
  lumiere: Material
  vue: Material
}

function construire(mur: Mur): { plein: Pieces; vitres: BufferGeometry[] } {
  const e = EPAISSEUR / 2
  const plein: Pieces = []
  const vitres: BufferGeometry[] = []
  /** `u` = le long du mur, `w` = dans son épaisseur. */
  const pose = (u0: number, y0: number, w0: number, u1: number, y1: number, w1: number, c: string, d?: string) =>
    plein.push(mur.sens === 'couche' ? bloc(u0, y0, mur.en + w0, u1, y1, mur.en + w1, c, d) : bloc(mur.en + w0, y0, u0, mur.en + w1, y1, u1, c, d))
  // Les murs debout s'arrêtent au bord des murs couchés, pour que leurs tranches ne se mélangent pas.
  const bord = mur.sens === 'couche' ? e : -e
  let debut = mur.de - bord
  const plinthe = (u0: number, u1: number) => {
    if (u1 - u0 > 0.1) pose(u0, 0, -e - 0.02, u1, 0.1, e + 0.02, CADRE)
  }
  for (const t of mur.trous ?? []) {
    pose(debut, 0, -e, t.de, HAUTEUR_MUR, e, MUR, TRANCHE)
    plinthe(debut, t.de)
    debut = t.a
    const haut = t.sorte === 'fenetre' ? HAUT_FENETRE : t.sorte === 'passage' ? HAUT_PORTE + 0.12 : HAUT_PORTE
    pose(t.de, haut, -e, t.a, HAUTEUR_MUR, e, MUR, TRANCHE)
    const f = e + 0.025
    if (t.sorte === 'fenetre') {
      pose(t.de, 0, -e, t.a, APPUI, e, MUR, TRANCHE)
      plinthe(t.de, t.a)
      const vers = mur.en < 1 ? 1 : -1
      pose(t.de - 0.06, APPUI - 0.03, vers > 0 ? -e : -e - 0.12, t.a + 0.06, APPUI + 0.03, vers > 0 ? e + 0.12 : e, CADRE)
      const g = new PlaneGeometry(t.a - t.de, haut - APPUI)
      const uv = g.getAttribute('uv')
      for (let i = 0; i < 4; i++) uv.setX(i, (t.de + (t.a - t.de) * uv.getX(i)) / 14)
      vitres.push(g.rotateY(vers > 0 ? 0 : Math.PI).translate((t.de + t.a) / 2, (haut + APPUI) / 2, mur.en - vers * 0.02))
      const battants = Math.max(2, Math.round((t.a - t.de) / 1.05))
      for (let i = 0; i <= battants; i++) {
        const u = t.de + ((t.a - t.de) * i) / battants
        pose(u - 0.035, APPUI, -0.05, u + 0.035, haut, 0.05, CADRE)
      }
      for (const y of [APPUI + 0.03, haut - 0.03]) pose(t.de, y - 0.035, -0.05, t.a, y + 0.035, 0.05, CADRE)
      continue
    }
    // Encadrement
    pose(t.de - 0.05, 0, -f, t.de + 0.03, haut + 0.06, f, CADRE)
    pose(t.a - 0.03, 0, -f, t.a + 0.05, haut + 0.06, f, CADRE)
    pose(t.de - 0.05, haut - 0.02, -f, t.a + 0.05, haut + 0.06, f, CADRE)
    if (t.sorte === 'fermee') {
      pose(t.de, 0, -0.05, t.a, haut, 0.05, '#7f9f94')
      pose(t.de + 0.16, 0.25, -0.07, t.a - 0.16, 0.9, 0.07, '#8fb0a4')
      pose(t.de + 0.16, 1.05, -0.07, t.a - 0.16, 1.85, 0.07, '#8fb0a4')
      pose(t.a - 0.16, 0.95, -0.12, t.a - 0.08, 1.02, 0.12, '#e8c766')
    }
    if (t.sorte === 'porte') {
      // Le battant, grand ouvert contre son gond.
      const u = t.gond === 'a' ? t.a + 0.01 : t.de - 0.01
      const [w0, w1] = t.vers === 1 ? [e, e + (t.a - t.de) * 0.62] : [-e - (t.a - t.de) * 0.62, -e]
      pose(u - 0.035, 0.02, w0, u + 0.035, haut - 0.04, w1, PORTE)
      const bout = t.vers === 1 ? w1 - 0.1 : w0 + 0.1
      pose(u - 0.08, 0.95, bout - 0.05, u + 0.08, 1, bout + 0.03, '#b98f63')
    }
  }
  pose(debut, 0, -e, mur.a + bord, HAUTEUR_MUR, e, MUR, TRANCHE)
  plinthe(debut, mur.a + bord)
  return { plein, vitres }
}

/** Le socle sous les pièces : l'appartement est posé comme une maison de poupée. */
export function formeSocle(): BufferGeometry {
  const zones = [...PIECES.flatMap((p) => p.zones), ...PLACARDS.map((p) => p.zone)]
  return souderMatieres(zones.map(([x0, z0, x1, z1], i) => bloc(x0 - 0.16, -0.4, z0 - 0.16, x1 + 0.16, -0.02 - i * 0.001, z1 + 0.16, '#b98f66', '#d9bb94')))
}

let formes: { plein: BufferGeometry; boites: Boite[]; vitres: BufferGeometry | null }[] | null = null

export function fabriquerMurs(mat: MatieresMurs): MurVivant[] {
  formes ??= MURS.map((mur) => {
    const { plein, vitres } = construire(mur)
    return { plein: souderMatieres(plein), boites: boitesDe(plein), vitres: vitres.length ? souder(vitres) : null }
  })
  const murs = MURS.map((mur, i): MurVivant => {
    const groupe = new Group()
    const corps = new Mesh(formes![i].plein, mat.mur)
    corps.castShadow = corps.receiveShadow = true
    groupe.add(corps)
    if (formes![i].vitres) groupe.add(new Mesh(formes![i].vitres!, mat.vue))
    const couche = mur.sens === 'couche'
    // Les pièces de chaque côté.
    const voisines = new Set<PieceId | null>()
    for (let u = mur.de + 0.3; u < mur.a; u += 0.4) for (const c of [-0.3, 0.3]) voisines.add(couche ? pieceEn(u, mur.en + c) : pieceEn(mur.en + c, u))
    return { groupe, accroches: [], fixe: !!mur.fixe, z: mur.en, couche, voisines, hauteur: 1, boites: formes![i].boites }
  })
  for (const a of ACCROCHES) {
    const i = MURS.findIndex((mur) => (mur.sens === 'couche' ? mur.en === a.z && a.x > mur.de && a.x < mur.a : mur.en === a.x && a.z > mur.de && a.z < mur.a))
    const forme = ACCROCHABLES[a.forme](a.largeur)
    const d = EPAISSEUR / 2
    const [dx, dz] = { bas: [0, d], haut: [0, -d], droite: [d, 0], gauche: [-d, 0] }[a.face]
    const poser = (pieces: Pieces, matiere: Material) => {
      const o = new Mesh(souderMatieres(pieces), matiere)
      o.position.set(a.x + dx, 0, a.z + dz)
      o.rotation.y = TOUR[a.face]
      o.receiveShadow = true
      murs[i].groupe.add(o)
      murs[i].accroches.push(o)
    }
    poser(forme.pieces, mat.objet)
    if (forme.lumieres) poser(forme.lumieres, mat.lumiere)
  }
  // Les placards fermés se comportent comme des murs épais.
  for (const { zone: [x0, z0, x1, z1] } of PLACARDS) {
    const corps = new Mesh(habiller(bloc(x0 + 0.02, 0, z0 + 0.02, x1 - 0.02, HAUTEUR_MUR - 0.02, z1 - 0.02, MUR, '#d8cab5')), mat.mur)
    corps.castShadow = corps.receiveShadow = true
    const groupe = new Group()
    groupe.add(corps)
    murs.push({ groupe, accroches: [], fixe: false, z: z0, couche: true, voisines: new Set<PieceId | null>(['entree']), hauteur: 1, boites: boitesDe([corps.geometry]) })
  }
  return murs
}

/** Quels murs montrer en entier ? Ceux de la pièce de l'enfant, sauf ceux qui sont entre lui et la caméra. */
function voulue(m: MurVivant, piece: PieceId | null, z: number): number {
  const visible = m.fixe || (m.voisines.has(piece) && (!m.couche || z > m.z + 0.12))
  return visible ? 1 : BAS / HAUTEUR_MUR
}

/** Fait monter ou descendre les murs en douceur. Vrai si quelque chose a bougé. */
export function animerMurs(murs: MurVivant[], piece: PieceId | null, z: number, dt: number): boolean {
  let bouge = false
  for (const m of murs) {
    const but = voulue(m, piece, z)
    if (m.hauteur === but) continue
    bouge = true
    m.hauteur += (but - m.hauteur) * Math.min(1, dt * 8)
    if (Math.abs(but - m.hauteur) < 0.004) m.hauteur = but
    m.groupe.scale.y = m.hauteur
    for (const a of m.accroches) a.visible = m.hauteur > 0.5
  }
  return bouge
}
