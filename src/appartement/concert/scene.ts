import {
  AdditiveBlending, Box3, BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight, RepeatWrapping, Shape, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3,
  type BufferGeometry, type Material, type Texture,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { meteoDe } from '../../app/meteo'
import { imageHalo, Monde3D, Particules, reglage } from '../../modules/jeux/scene3d/base'
import { Eclairage, type Reglage } from '../../rendu/eclairage'
import { STYLE } from '../../rendu/finition'
import { souderMatieres } from '../../rendu/matieres'
import { Volume } from '../../rendu/volume'
import type { Profil } from '../../stockage/db'
import { Dehors } from '../decor/dehors'
import { boite, tube } from '../decor/formes'
import { animerMurs, fabriquerMurs } from '../decor/murs'
import { mobilier } from '../decor/pieces'
import { formeSol, imageSolAppartement } from '../decor/sol'
import { Souffle } from '../decor/souffle'
import { Chat } from '../famille/chat'
import { fabriquerMaman } from '../famille/maman'
import type { Personnage } from '../famille/pantin'
import { fabriquerPapa } from '../famille/papa'
import { fabriquerEnfant } from '../personnages/enfant'
import { PIECES } from '../plan'
import { marche } from './gestes'
import { voiesDe, type Note } from './partie'

/*
 * La salle de concert : le salon, la nuit, sans ses meubles, avec une estrade où joue la famille. Devant, la guitare de Papa ;
 * les notes descendent le long du manche jusqu'aux touches rondes. Une couleur ET une forme par corde.
 */

export const COULEURS = ['#ff4338', '#ffc21f', '#25c46b', '#2f8dff']
const FETE = [...COULEURS, '#a45cff']
const RATEE = '#8d8a99'

/** L'écart entre deux cordes, et le milieu de la scène. */
const ECART = 0.62
const X0 = 2.85
/** Le long du manche : la tête de la guitare, la ligne où l'on joue, le bas du manche. */
const LOIN = -3.9
const JEU = 0.42
const PRES = 0.95
/** Notes à l'écran en même temps, par corde. */
const RESERVE = 9
/** L'ardeur (0 à 1) qui allume chaque projecteur : celui du milieu d'abord. */
const SEUILS = [0.75, 0.25, 0, 0.5, 0.95]
const FLAMMES = 0.8

const NUIT: Reglage = {
  soleil: '#93a6f5', puissance: 0.7, position: [-6, 15, 7], ciel: '#8c98e6', sol: '#4a4470', force: 0.8,
  ambiance: 0.35, haut: '#26306e', horizon: '#6a70b0', eclat: 3, fenetres: 0.35, rebond: 4.6, lampe: '#ffbe78', exposition: 0.963, visage: 0.3,
}

interface Vue {
  angle: number
  /** Hauteur et recul de la caméra, puis ce qu'elle regarde. */
  ou: [y: number, z: number, vy: number, vz: number]
}
const VUES: Record<'large' | 'trois' | 'quatre' | 'fin' | 'finHaut', Vue> = {
  large: { angle: 40, ou: [3.55, 11.35, 1.05, 4.7] },
  trois: { angle: 56, ou: [3.75, 10.75, 1, 5] },
  quatre: { angle: 56, ou: [4.2, 12.1, 0.9, 5.2] },
  fin: { angle: 40, ou: [2.5, 9.2, 1.6, 2.4] },
  finHaut: { angle: 56, ou: [2.7, 10.4, 1.7, 2.4] },
}

// ---------- Les formes ----------
function forme(n: number, r: number): Shape {
  const s = new Shape()
  if (n === 0) s.absarc(0, 0, r, 0, Math.PI * 2)
  else if (n === 1) {
    for (let i = 0; i < 10; i++) {
      const [a, q] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? r * 0.6 : r * 1.16]
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q)
    }
    s.closePath()
  } else if (n === 2) {
    const q = r * 1.18
    s.moveTo(0, q * 0.95)
    s.lineTo(q, -q * 0.7)
    s.lineTo(-q, -q * 0.7)
    s.closePath()
  } else {
    const q = r * 0.88
    s.moveTo(-q, -q)
    s.lineTo(q, -q)
    s.lineTo(q, q)
    s.lineTo(-q, q)
    s.closePath()
  }
  return s
}
const plat = (g: BufferGeometry) => g.rotateX(-Math.PI / 2)
const relief = (s: Shape, h: number, bord: number, haut = bord, courbe = 28) =>
  plat(new ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: bord, bevelThickness: haut, bevelSegments: 4, curveSegments: courbe }))

/** Le corps de la guitare, agrandi `k` fois ; `demi` : la moitié de la largeur du manche. */
function corpsGuitare(demi: number, k: number): Shape {
  const s = new Shape()
  const w = demi + 0.95
  const p = (x: number, y: number): [number, number] => [x * k * w, y * k]
  const courbe = (a: [number, number], b: [number, number], c: [number, number]) => s.bezierCurveTo(...p(...a), ...p(...b), ...p(...c))
  s.moveTo(...p(0, -2.15))
  courbe([0.9, -2.2], [1.28, -1.5], [1.05, -0.75])
  courbe([0.92, -0.35], [1.12, -0.05], [1.1, 0.42])
  courbe([1.02, 0.62], [0.78, 0.36], [0.7, 0.05])
  courbe([0.64, -0.12], [0.5, 0.1], [0.46, 0.5])
  s.lineTo(...p(-0.52, 0.62))
  courbe([-0.95, 0.72], [-1.2, 0.3], [-1.02, -0.4])
  courbe([-0.92, -0.75], [-1.28, -1.4], [-1, -1.85])
  courbe([-0.8, -2.15], [-0.4, -2.2], [0, -2.15])
  return s
}

// ---------- Les matières ----------
function toile(l: number, h: number, peindre: (x: CanvasRenderingContext2D, hasard: () => number) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  let g = 7
  peindre(c.getContext('2d')!, () => (g = (g * 16807) % 2147483647) / 2147483647)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}
const nacre = () =>
  toile(256, 256, (x, h) => {
    x.fillStyle = '#cfe9e2'
    x.fillRect(0, 0, 256, 256)
    const teintes = ['#7fd9c8', '#f3b9d6', '#b7e6a6', '#9cc4f5', '#fff6e0', '#58b8b0', '#d9a8ef']
    x.globalAlpha = 0.45
    for (let i = 0; i < 260; i++) {
      x.fillStyle = teintes[i % 7]
      x.beginPath()
      x.ellipse(h() * 256, h() * 256, 6 + h() * 26, 2 + h() * 7, h() * 3, 0, 7)
      x.fill()
    }
  })
const palissandre = () =>
  toile(256, 1024, (x, h) => {
    x.fillStyle = '#4a2b20'
    x.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 900; i++) {
      x.strokeStyle = h() > 0.5 ? '#2c1710' : '#6d4231'
      x.globalAlpha = 0.12 + h() * 0.25
      x.lineWidth = 0.6 + h() * 1.8
      const [a, y] = [h() * 256, h() * 1024]
      x.beginPath()
      x.moveTo(a, y)
      x.bezierCurveTo(a + 4, y + 60, a - 5, y + 120, a + h() * 8, y + 120 + h() * 200)
      x.stroke()
    }
  })

/** Une voie de lumière : forte près des touches, elle s'efface vers la tête de la guitare. */
function lueurDeVoie(c: string) {
  const m = new MeshBasicMaterial({ color: c, transparent: true, blending: AdditiveBlending, depthWrite: false })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vQ;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= pow(1.0 - vQ.y, 1.5) * (1.0 - pow(abs(vQ.x - 0.5) * 2.0, 3.0));')
  }
  m.customProgramCacheKey = () => 'voie de lumière'
  return m
}
const FAISCEAU = 3.6
/** Le faisceau d'un projecteur : doux sur les bords, il s'efface vers le sol. */
function faisceau(c: string) {
  const m = new MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vL;\nvarying vec3 vN2;\nvarying vec3 vV2;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvL = position.z / ${FAISCEAU.toFixed(1)};\nvN2 = normalize(normalMatrix * normal);\nvV2 = normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz);`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vL;\nvarying vec3 vN2;\nvarying vec3 vV2;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= pow(abs(dot(vN2, vV2)), 1.6) * pow(1.0 - clamp(vL, 0.0, 1.0), 1.1) * 2.2;')
  }
  m.customProgramCacheKey = () => 'faisceau'
  return m
}
const vif = (c: string, blanc: number, force: number) => new Color(c).lerp(new Color('#ffffff'), blanc).multiplyScalar(force)

/** Une corde : sa touche ronde, sa voie, ses notes. */
interface Corde {
  x: number
  corde: MeshStandardMaterial
  voie: MeshBasicMaterial
  touche: Group
  pastille: MeshPhysicalMaterial
  signe: MeshStandardMaterial
  anneau: Mesh<BufferGeometry, MeshBasicMaterial>
  halo: Sprite
  notes: { groupe: Group; corps: Mesh; barre: Mesh; halo: Sprite }[]
  couleur: Material
  barre: Material
  /** Le doigt est posé ; l'éclat d'une note jouée retombe de 1 à 0. */
  appui: number
  eclat: number
  tient: boolean
}

export class Concert3D extends Monde3D {
  private eclairage: Eclairage
  private dehors = new Dehors()
  private voies: number
  private guitare = new Group()
  private cordes: Corde[] = []
  private gens: { corps: Personnage; geste: string; objets: string[]; fin: string; objetsFin: string[] }[] = []
  private spots: { faisceau: MeshBasicMaterial; halo: Sprite; force: number }[] = []
  private etincelles = new Particules(70, true, 0.9)
  private feu = new Particules(60, true, 0.5)
  private confettis: InstancedMesh
  private papiers: { x: number; y: number; z: number; v: number; r: number }[] = []
  private pose = new Object3D()
  private gris = new MeshPhysicalMaterial({ color: RATEE, roughness: 0.4, clearcoat: 0.5 })
  private lueur: Texture = imageHalo()
  private temps = 0
  private enFete = false
  private recul = 0
  private flamme = 0
  private joue = false

  constructor(profil: Profil, autres: Profil[]) {
    super(40, 0.35, true, null)
    this.voies = voiesDe(profil.niveau)
    const { scene } = this
    const [jour, ciel] = [new DirectionalLight('#ffffff', 1), new HemisphereLight('#ffffff', '#ffffff', 1)]
    jour.target.position.set(X0, 0, 4)
    jour.castShadow = true
    jour.shadow.mapSize.set(2048, 2048)
    Object.assign(jour.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 45 })
    jour.shadow.normalBias = 0.05
    jour.shadow.radius = 3
    this.rendu.shadowMap.autoUpdate = false
    const volume = new Volume(new Vector3(-0.6, 0, -0.6), new Vector3(8.4, 3.2, 9), 0.2)
    const e = (this.eclairage = new Eclairage(this.rendu, scene, jour, ciel, volume, 6, 6))
    e.sansMiroir()
    if (reglage.sobre) this.alleger()
    scene.add(jour, jour.target, ciel)
    this.salon(volume)
    e.lampes = PIECES.filter((p) => p.id === 'sejour').map(({ lampe: [x, y, z] }) => ({ x, y, z, force: 0.32 }))
    this.estrade()
    this.famille(autres)
    this.instrument()
    e.adopter(this.guitare)

    this.confettis = new InstancedMesh(new BoxGeometry(0.075, 0.006, 0.045), new MeshStandardMaterial({ roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.12 }), 170)
    this.confettis.frustumCulled = false
    this.confettis.count = 0
    for (let i = 0; i < 170; i++) this.confettis.setColorAt(i, new Color(FETE[i % FETE.length]))
    scene.add(this.confettis)
    this.guitare.add(this.etincelles.mesh, this.feu.mesh)

    scene.background = new Color('#0d0a20')
    e.regler(NUIT)
    this.dehors.changerMoment('nuit', meteoDe('paris'))
    if (this.finition) {
      this.finition.soleil = jour
      this.finition.net.set(X0, 1, 6, 9)
      this.finition.style = { ...STYLE, halo: 0.3, creux: 0.6, vignette: 0.28, saturation: 1.12, contraste: 0.14, ombres: [-0.004, 0, 0.022], clairs: [0.014, 0.006, -0.01] }
    }
  }

  // ---------- Fabriquer ----------
  private ajouter(g: BufferGeometry, m: Material, parent: Object3D = this.scene, x = 0, y = 0, z = 0, ombre = true): Mesh {
    const o = new Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = ombre
    parent.add(o)
    return o
  }
  private peint(g: BufferGeometry[]) {
    return this.ajouter(souderMatieres(g), new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))
  }
  /** Le même objet à plusieurs endroits, dessiné d'un coup. */
  private repeter(g: BufferGeometry, m: Material, ou: [number, number, number][], parent: Object3D = this.scene) {
    const o = new InstancedMesh(g, m, ou.length)
    ou.forEach((p, i) => o.setMatrixAt(i, new Matrix4().setPosition(...p)))
    o.castShadow = o.receiveShadow = true
    parent.add(o)
  }
  private halo(c: string, taille: number, opacite: number, x: number, y: number, z: number, parent: Object3D = this.scene) {
    const s = new Sprite(new SpriteMaterial({ map: this.lueur, color: c, transparent: true, opacity: opacite, blending: AdditiveBlending, depthWrite: false }))
    s.scale.setScalar(taille)
    s.position.set(x, y, z)
    parent.add(s)
    return s
  }

  /** Le vrai salon : ses murs, ses fenêtres et son parquet. Les meubles sont poussés pour faire de la place. */
  private salon(volume: Volume) {
    const e = this.eclairage
    const bois = e.matiere('objet', { vertexColors: true, roughness: 0.6 })
    const eteinte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
    const sol = new Mesh(formeSol(), e.matiere('sol', { map: imageSolAppartement(), roughness: 0.42 }))
    sol.receiveShadow = true
    this.scene.add(sol)
    for (const p of PIECES) if (p.id === 'sejour') for (const z of p.zones) volume.teindreSol('#c49763', z)
    const murs = fabriquerMurs({ mur: e.matiere('mur', { vertexColors: true, roughness: 0.9 }), objet: bois, lumiere: eteinte, vue: this.dehors.matiere })
    animerMurs(murs, 'sejour', 5, 10)
    const [place, centre, taille] = [new Box3(), new Vector3(), new Vector3()]
    for (const m of murs) {
      place.setFromObject(m.groupe)
      place.getCenter(centre)
      place.getSize(taille)
      // Ce qui est derrière nous ou de l'autre côté du mur ne se voit pas.
      if ((centre.z > 7.4 && taille.z < 14) || (centre.x > 6.2 && taille.x < 9)) continue
      this.scene.add(m.groupe)
      volume.occuper(m.boites)
    }
    // Les rideaux, sans la poussière ni les taches de soleil.
    const souffle = new Souffle(this.scene, e)
    souffle.changerMoment('nuit', 0)
    souffle.alleger()
    for (const o of mobilier().hauts) {
      if (o.meuble?.piece !== 'sejour') continue
      this.ajouter(o.corps, bois)
      if (o.lumieres) this.scene.add(new Mesh(o.lumieres, eteinte))
      volume.occuper(o.boites)
    }
  }

  private estrade() {
    const { scene } = this
    this.peint([boite(4.7, 0.34, 2.5, '#2a2038', X0, 0, 1.75, {}, 0.05), boite(4.78, 0.06, 2.58, '#c08d5b', X0, 0.33, 1.75, {}, 0.02), marche(X0, 0.38, 1.3)])
    const ampoule = new SphereGeometry(0.055, 14, 10)
    for (let k = 0; k < FETE.length; k++) {
      const ou = Array.from({ length: 13 }, (_, i) => i).filter((i) => i % FETE.length === k).map((i): [number, number, number] => [X0 - 2.2 + i * 0.367, 0.19, 3.03])
      this.repeter(ampoule, new MeshBasicMaterial({ color: vif(FETE[k], 0, 1.5) }), ou)
      for (const [x, y] of ou) this.halo(FETE[k], 0.42, 0.55, x, y, 3.08)
    }
    // La poutre et ses projecteurs.
    const poutre: BufferGeometry[] = [[3.55, 1.1], [3.55, 1.45], [3.85, 1.27]].map(([y, z]) => tube(0.035, 0.035, 6.4, '#c3c8d0', X0 + 3.2, y, z, { rz: Math.PI / 2 }, 10))
    for (let i = 0; i < 16; i++) poutre.push(tube(0.016, 0.016, 0.46, '#c3c8d0', X0 - 3 + i * 0.4, 3.52, 1.1, { rz: i % 2 ? 0.7 : -0.7 }, 6))
    this.peint(poutre)
    const noir = new MeshPhysicalMaterial({ color: '#1a1826', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 })
    const cone = new ConeGeometry(0.72, FAISCEAU, 40, 1, true).translate(0, -FAISCEAU / 2, 0).rotateX(-Math.PI / 2)
    const capot = new CylinderGeometry(0.17, 0.13, 0.36, 24).rotateX(Math.PI / 2)
    const verre = new SphereGeometry(0.13, 20, 14)
    ;['#ff4fa0', '#ffb52e', '#38c8ff', '#8d5cff', '#3ee08a'].forEach((c, i) => {
      const g = new Group()
      g.position.set(X0 - 2.3 + i * 1.15, 3.42, 1.3)
      g.lookAt(X0 + (i - 2) * 0.62 * (i % 2 ? -1 : 1), 0.4, 2.1)
      scene.add(g)
      this.ajouter(capot, noir, g)
      this.ajouter(verre, new MeshBasicMaterial({ color: vif(c, 0.6, 1.6) }), g, 0, 0, 0.14, false)
      const m = faisceau(c)
      g.add(new Mesh(cone, m))
      this.spots.push({ faisceau: m, halo: this.halo(c, 1.3, 0, 0, 0, 0.3, g), force: 0 })
    })
    for (const [c, x, f] of [['#ff6fae', X0 - 2, 17], ['#6fb4ff', X0 + 2, 17], ['#fff0d8', X0, 20]] as const) {
      const s = new SpotLight(c, f, 14, 0.75, 0.7, 1.6)
      s.position.set(x, 3.6, 5.6)
      s.target.position.set(X0, 0.9, 1.7)
      scene.add(s, s.target)
    }
    const devant = new PointLight('#ffe0ba', 5, 9, 1.4)
    devant.position.set(X0, 3.2, 7.4)
    scene.add(devant)
    this.batterie()
    // Les amplis.
    for (const s of [-1, 1]) {
      const x = X0 + s * 2.02
      this.peint([boite(0.62, 0.72, 0.4, '#23232b', x, 0.39, 1.05, {}, 0.04), boite(0.62, 0.2, 0.36, '#23232b', x, 1.12, 1.05, {}, 0.03), boite(0.54, 0.52, 0.02, '#4b4f59', x, 0.45, 1.26, {}, 0.01), boite(0.54, 0.05, 0.02, '#e8c766', x, 1.03, 1.26, {}, 0.005)])
    }
    this.repeter(new CylinderGeometry(0.02, 0.02, 0.03, 12).rotateX(Math.PI / 2), this.or, [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i): [number, number, number] => [X0 + s * 2.02 - 0.18 + i * 0.12, 1.22, 1.25])))
  }
  private or = new MeshStandardMaterial({ color: '#f0bf55', roughness: 0.22, metalness: 1, envMapIntensity: 2.4, emissive: '#5a3a08', emissiveIntensity: 0.5 })

  private batterie() {
    const fut = (r: number, h: number, x: number, y: number, z: number) => [tube(r, r, h, '#2f8dff', x, y, z, {}, 32), tube(r * 1.03, r * 1.03, 0.03, '#e8c766', x, y + h * 0.97, z, {}, 32), tube(r * 0.95, r * 0.95, 0.02, '#fffaf0', x, y + h, z, {}, 32)]
    const caisse = new Group()
    caisse.position.set(X0, 0.73, 1.98)
    this.scene.add(caisse)
    this.ajouter(new CylinderGeometry(0.3, 0.3, 0.3, 40).rotateX(Math.PI / 2), new MeshPhysicalMaterial({ color: '#2f8dff', roughness: 0.25, clearcoat: 1 }), caisse)
    this.ajouter(new TorusGeometry(0.3, 0.025, 10, 48), this.or, caisse, 0, 0, 0.15)
    this.ajouter(new CylinderGeometry(0.285, 0.285, 0.02, 40).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#fff7e8', roughness: 0.6 }), caisse, 0, 0, 0.15)
    this.ajouter(new ExtrudeGeometry(forme(1, 0.13), { depth: 0.01, bevelEnabled: false }), new MeshStandardMaterial({ color: '#ffc21f' }), caisse, 0, -0.01, 0.165)
    this.peint([...fut(0.17, 0.18, X0 - 0.36, 0.86, 1.85), ...fut(0.17, 0.18, X0 + 0.36, 0.86, 1.85), tube(0.015, 0.015, 1, '#c3c8d0', X0 - 0.62, 0.38, 1.55), tube(0.015, 0.015, 1, '#c3c8d0', X0 + 0.62, 0.38, 1.55)])
    for (const s of [-1, 1]) {
      const c = this.ajouter(new CylinderGeometry(0.02, 0.24, 0.03, 40), this.or, this.scene, X0 + s * 0.62, 1.38, 1.55)
      c.rotation.set(0.15, 0, s * -0.18)
    }
  }

  private famille(autres: Profil[]) {
    const placer = (corps: Personnage, x: number, y: number, z: number, angle: number, geste: string, objets: string[], fin: string, objetsFin: string[] = []) => {
      corps.groupe.position.set(x, y, z)
      corps.groupe.rotation.y = angle
      // Tout ce qu'ils tiendront est fabriqué tout de suite : rien ne se fige à la fin du morceau.
      corps.faire(fin, objetsFin)
      corps.faire(geste, objets)
      this.scene.add(corps.groupe)
      this.gens.push({ corps, geste, objets, fin, objetsFin })
    }
    placer(fabriquerPapa(), X0 + 1.5, 0.39, 2.15, -0.28, 'guitareDebout', ['guitareRouge'], 'guitareDebout', ['guitareRouge'])
    placer(fabriquerMaman(), X0 - 1.62, 0.39, 2, 0.34, 'chanter', ['micro'], 'saluer')
    if (autres[0]) placer(fabriquerEnfant(autres[0]), X0, 0.73, 1.35, 0, 'tambour', ['baguetteD', 'baguetteG'], 'brasHaut')
    const alma = new Chat()
    alma.groupe.scale.multiplyScalar(1.12)
    placer(alma, X0 - 0.74, 0.39, 2.62, 0.55, '', [], '')
  }

  private instrument() {
    const large = this.voies * ECART + 0.34
    const demi = large / 2
    const G = this.guitare
    G.position.set(X0, 1.02, 7.05)
    G.rotation.x = -0.075
    this.scene.add(G)
    const { or } = this
    const noir = new MeshPhysicalMaterial({ color: '#1a1826', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 })
    const acier = new MeshStandardMaterial({ color: '#dfe3ea', roughness: 0.2, metalness: 1, envMapIntensity: 2.2, emissive: '#3a3d45', emissiveIntensity: 0.5 })
    const image = nacre()
    const nacree = (n: Texture, plus = {}) => new MeshPhysicalMaterial({ map: n, roughness: 0.18, clearcoat: 1, iridescence: 0.7, emissive: '#ffffff', emissiveMap: n, emissiveIntensity: 0.04, ...plus })
    const serree = image.clone()
    serree.repeat.set(1, 14)
    const milieu = (PRES + LOIN) / 2
    this.ajouter(new BoxGeometry(large, 0.08, PRES - LOIN), new MeshPhysicalMaterial({ map: palissandre(), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }), G, 0, 0, milieu)
    this.repeter(new RoundedBoxGeometry(0.07, 0.11, PRES - LOIN, 3, 0.03), nacree(serree), [[-demi - 0.03, 0, milieu], [demi + 0.03, 0, milieu]], G)
    const frettes = Array.from({ length: 14 }, (_, i) => 0.78 - i * 0.375)
    this.repeter(new CylinderGeometry(0.014, 0.014, large, 10).rotateZ(Math.PI / 2), acier, frettes.map((z) => [0, 0.045, z]), G)
    // Les repères de nacre entre les frettes.
    const a = large * 0.26
    const repere = new Shape()
    repere.moveTo(-a, -0.12)
    repere.lineTo(a * 0.55, -0.12)
    repere.lineTo(a, 0.12)
    repere.lineTo(-a * 0.55, 0.12)
    repere.closePath()
    this.repeter(plat(new ExtrudeGeometry(repere, { depth: 0.004, bevelEnabled: false })), nacree(image, { emissiveIntensity: 0.12, opacity: 0.75, transparent: true, depthWrite: false }), [2, 4, 6, 8, 11].map((i) => [0, 0.04, frettes[i] - 0.19]), G)
    // Le corps noir, avec son liseré.
    this.ajouter(relief(corpsGuitare(demi, 1), 0.2, 0.05), noir, G, 0, -0.34, 0.42)
    this.ajouter(relief(corpsGuitare(demi, 1.045), 0.05, 0.02), nacree(image), G, 0, -0.16, 0.42)
    this.ajouter(relief(corpsGuitare(demi, 0.985), 0.03, 0.03), noir, G, 0, -0.1, 0.42)
    // Le micro, le chevalet et les boutons.
    this.ajouter(new RoundedBoxGeometry(large * 0.86, 0.12, 0.3, 4, 0.05), noir, G, 0, 0, 1.32)
    this.ajouter(new RoundedBoxGeometry(large * 0.9, 0.07, 0.36, 4, 0.03), or, G, 0, -0.03, 1.32)
    this.ajouter(new RoundedBoxGeometry(large * 0.95, 0.09, 0.12, 4, 0.04), or, G, 0, 0.02, 1.78)
    this.repeter(new CylinderGeometry(0.09, 0.09, 0.14, 24), or, [[-large * 0.46, 0, 1.78], [large * 0.46, 0, 1.78]], G)
    this.repeter(new CylinderGeometry(0.11, 0.13, 0.14, 28), or, [[demi + 0.5, 0.03, 1.05], [demi + 0.42, 0.03, 1.55]], G)
    this.repeter(new CylinderGeometry(0.115, 0.115, 0.02, 28), noir, [[demi + 0.5, 0.11, 1.05], [demi + 0.42, 0.11, 1.55]], G)
    // La tête, et ses clés.
    const tete = new Group()
    tete.position.set(0, -0.02, LOIN)
    tete.rotation.x = -0.3
    G.add(tete)
    const st = new Shape()
    st.moveTo(-demi * 0.8, 0)
    for (const [x, y] of [[0.8, 0], [1.12, 0.85], [0.3, 0.98], [-0.1, 0.84], [-1.12, 0.92]]) st.lineTo(demi * x, y)
    st.closePath()
    this.ajouter(relief(st, 0.06, 0.03), noir, tete, 0, -0.04)
    this.ajouter(new RoundedBoxGeometry(large, 0.09, 0.07, 3, 0.02), new MeshStandardMaterial({ color: '#f7efdc', roughness: 0.4 }), G, 0, 0.03, LOIN + 0.02)
    const cles = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => [s, i]))
    this.repeter(new CylinderGeometry(0.05, 0.06, 0.12, 18), or, cles.map(([s, i]) => [s * demi * 0.68, 0.08, -0.2 - i * 0.24]), tete)
    this.repeter(new RoundedBoxGeometry(0.16, 0.07, 0.12, 3, 0.03), or, cles.map(([s, i]) => [s * (demi * 1.02 + 0.12 + i * 0.03), 0, -0.2 - i * 0.24]), tete)
    for (let i = 0; i < this.voies; i++) this.cordes.push(this.fabriquerCorde(i))
  }

  private fabriquerCorde(i: number): Corde {
    const G = this.guitare
    const c = COULEURS[i]
    const x = (i - (this.voies - 1) / 2) * ECART
    const corde = new MeshStandardMaterial({ color: '#f4e6c8', metalness: 0.9, roughness: 0.25, emissive: c, emissiveIntensity: 0.5 })
    const epais = 0.013 + (this.voies - i) * 0.002
    this.ajouter(new CylinderGeometry(epais, epais, 1.8 - LOIN, 8).rotateX(Math.PI / 2), corde, G, x, 0.085, (1.8 + LOIN) / 2)
    const voie = lueurDeVoie(c)
    this.ajouter(plat(new PlaneGeometry(ECART * 0.94, JEU - LOIN)), voie, G, x, 0.052, (JEU + LOIN) / 2, false)
    // La touche ronde où poser le doigt.
    const touche = new Group()
    touche.position.set(x, 0.09, JEU)
    touche.rotation.x = 0.12
    G.add(touche)
    const pastille = new MeshPhysicalMaterial({ color: c, emissive: c, roughness: 0.3, clearcoat: 1 })
    const signe = new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75, roughness: 0.4 })
    this.ajouter(new CylinderGeometry(0.285, 0.3, 0.1, 48), this.or, touche)
    this.ajouter(new CylinderGeometry(0.255, 0.255, 0.11, 48), pastille, touche, 0, 0.004)
    this.ajouter(relief(forme(i, 0.135), 0.012, 0.012, 0.006), signe, touche, 0, 0.056)
    const anneau = new Mesh(new TorusGeometry(0.4, 0.028, 10, 60).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: vif(c, 0.35, 1.5), transparent: true, opacity: 0, depthWrite: false }))
    anneau.position.set(x, 0.12, JEU)
    G.add(anneau)
    const halo = this.halo(c, 1.5, 0, x, 0.32, JEU, G)
    // Les notes de cette corde, prêtes d'avance.
    const couleur = new MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, emissive: c, emissiveIntensity: 0.5, envMapIntensity: 1.8 })
    const blanc = new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.35 })
    const brille = new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.1, roughness: 0.3 })
    const [bord, corps, long] = [relief(forme(i, 0.248), 0.05, 0.022, 0.02), relief(forme(i, 0.2), 0.07, 0.03, 0.045), new RoundedBoxGeometry(0.17, 0.05, 1, 4, 0.024)]
    for (const m of [corde, pastille, signe, couleur, blanc, brille]) this.eclairage.brancher(m, 'objet')
    const notes = Array.from({ length: RESERVE }, () => {
      const groupe = new Group()
      groupe.position.set(x, 0.14, LOIN)
      groupe.rotation.x = 0.3
      groupe.visible = false
      G.add(groupe)
      this.ajouter(bord, blanc, groupe, 0, -0.03, 0, false)
      const dessus = this.ajouter(corps, couleur, groupe, 0, 0.03, 0, false)
      const barre = this.ajouter(long, brille, G, x, 0.115, 0, false)
      barre.visible = false
      return { groupe, corps: dessus, barre, halo: this.halo(c, 0.95, 0.42, 0, 0.1, 0, groupe) }
    })
    return { x, corde, voie, touche, pastille, signe, anneau, halo, notes, couleur, barre: brille, appui: 0, eclat: 0, tient: false }
  }

  // ---------- Jouer ----------
  /** La note est jouée : la touche s'illumine et des étincelles s'envolent. */
  bonne(voie: number) {
    const c = this.cordes[voie]
    c.eclat = 1
    for (let k = 0; k < 9; k++) {
      const a = Math.random() * Math.PI * 2
      const v = 0.5 + Math.random() * 1.1
      this.etincelles.lancer({ x: c.x, y: 0.2, z: JEU, vx: Math.cos(a) * v, vy: 1.4 + Math.random() * 1.6, vz: Math.sin(a) * v * 0.5, duree: 0.35 + Math.random() * 0.35, taille: 0.026 + Math.random() * 0.022, grossit: 0, gravite: 4 }, k % 3 ? COULEURS[voie] : '#fff6cf')
    }
  }
  /** Une corde touchée sans note. */
  touchee(voie: number) {
    this.cordes[voie].eclat = Math.max(this.cordes[voie].eclat, 0.25)
  }

  /** La famille salue sous les confettis ; ou bien le concert (re)commence. */
  fete(oui: boolean) {
    if (oui === this.enFete) return
    this.enFete = oui
    for (const g of this.gens) g.corps.faire(...(oui ? [g.fin, g.objetsFin] as const : [g.geste, g.objets] as const))
    this.confettis.count = oui ? 170 : 0
    if (oui) this.papiers = Array.from({ length: 170 }, () => ({ x: X0 + (Math.random() - 0.5) * 6, y: 3.4 + Math.random() * 3.4, z: 1.4 + Math.random() * 4.4, v: 0.55 + Math.random() * 0.5, r: Math.random() * 9 }))
  }

  /** Où est une touche à l'écran, et la largeur d'une corde, en points. */
  touche(voie: number) {
    const c = this.cordes[Math.min(voie, this.voies - 1)]
    const p = this.guitare.localToWorld(new Vector3(c.x, 0.1, JEU)).project(this.camera)
    const q = this.guitare.localToWorld(new Vector3(c.x + ECART, 0.1, JEU)).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.largeur, y: ((1 - p.y) / 2) * this.hauteur, large: ((q.x - p.x) / 2) * this.largeur }
  }
  /** La corde sous un doigt : la plus proche, il n'a pas besoin de viser juste. Rien tout en haut de l'écran. */
  voieSous(x: number, y: number): number | null {
    const a = this.touche(0)
    if (y < a.y - a.large * 2.2) return null
    const n = Math.round((x - a.x) / a.large)
    return n < -1 || n > this.voies ? null : Math.max(0, Math.min(this.voies - 1, n))
  }

  protected override get enMarche() {
    return this.joue
  }
  protected override get enJeu() {
    return true
  }
  protected override simplifier() {}
  protected override alleger() {
    this.eclairage.sansOmbresMobiles()
  }

  /** `t` : l'heure du morceau. `appuis` : les cordes sous les doigts. `ardeur` : de 0 à 1, plus on enchaîne. */
  image(dt: number, l: number, h: number, jeu: { t: number; trajet: number; notes: Note[]; appuis: ReadonlySet<number>; ardeur: number; joue: boolean }) {
    this.temps += dt
    this.joue = jeu.joue || this.enFete
    this.dimensionner(l, h)
    this.placerNotes(jeu.t, jeu.trajet, jeu.notes)
    this.cordes.forEach((c, i) => this.animerCorde(c, i, jeu.appuis.has(i), dt))
    const ardeur = this.enFete ? 1 : jeu.ardeur
    this.spots.forEach((s, i) => {
      s.force += ((ardeur >= SEUILS[i] ? 1 : 0) - s.force) * Math.min(1, dt * 5)
      s.faisceau.opacity = s.force * (0.13 + ardeur * 0.1) * (0.92 + 0.08 * Math.sin(this.temps * 3 + i))
      s.halo.material.opacity = s.force * 0.9
    })
    if (ardeur >= FLAMMES && !this.enFete) this.bruler(dt)
    this.etincelles.animer(dt)
    this.feu.animer(dt)
    if (this.enFete) this.pleuvoir(dt)
    for (const g of this.gens) g.corps.animer(dt, this.temps, 0, 0)
    this.cadrer(dt, l / h)
    this.dehors.animer(dt, this.camera, { x: X0, z: 6 })
    this.eclairage.image(dt, X0, 2, this.gens.map((g) => g.corps.groupe))
    this.afficher()
  }

  private placerNotes(t: number, trajet: number, notes: Note[]) {
    const long = JEU - LOIN
    const pris = this.cordes.map(() => 0)
    const ou = (quand: number) => JEU - ((quand - t) / trajet) * long
    for (const c of this.cordes) c.tient = false
    for (const n of notes) {
      const z = ou(n.t)
      if (z < LOIN) break
      const fin = n.longue ? ou(n.t + n.longue) : z
      if (n.etat === 'bonne' || Math.min(z, fin) > PRES + 0.5) continue
      const c = this.cordes[n.voie]
      const o = c.notes[pris[n.voie]]
      if (!o) continue
      pris[n.voie]++
      const ratee = n.etat === 'ratee'
      const tenue = n.etat === 'tenue'
      if (tenue) c.tient = true
      o.groupe.visible = !tenue && z < PRES + 0.5
      // Elle naît petite à la tête de la guitare ; ratée, elle s'efface en bas du manche.
      const taille = Math.min(1, 0.25 + (z - LOIN) * 1.6) * (z > PRES ? Math.max(0.01, 1 - (z - PRES) * 2) : 1)
      o.groupe.position.z = z
      o.groupe.scale.setScalar(taille)
      o.corps.material = ratee ? this.gris : c.couleur
      o.halo.visible = !ratee
      const [z0, z1] = [Math.max(LOIN, fin), tenue ? JEU : Math.min(PRES, z)]
      o.barre.visible = n.longue > 0 && z1 - z0 > 0.02
      if (!o.barre.visible) continue
      o.barre.material = ratee ? this.gris : c.barre
      o.barre.scale.z = z1 - z0
      o.barre.position.z = (z0 + z1) / 2
    }
    this.cordes.forEach((c, i) => {
      for (let k = pris[i]; k < RESERVE; k++) c.notes[k].groupe.visible = c.notes[k].barre.visible = false
    })
  }

  private animerCorde(c: Corde, i: number, appui: boolean, dt: number) {
    c.appui += ((appui ? 1 : 0) - c.appui) * Math.min(1, dt * 22)
    c.eclat = Math.max(c.tient ? 0.75 + 0.15 * Math.sin(this.temps * 18) : 0, c.eclat - dt * 3.2)
    if (c.tient && Math.random() < dt * 22) this.etincelles.lancer({ x: c.x + (Math.random() - 0.5) * 0.3, y: 0.2, z: JEU, vx: (Math.random() - 0.5) * 0.8, vy: 1.2 + Math.random(), vz: 0, duree: 0.4, taille: 0.024, grossit: 0, gravite: 2 }, COULEURS[i])
    const f = Math.max(c.appui * 0.55, c.eclat)
    c.corde.emissiveIntensity = 0.5 + f * 0.8
    c.voie.opacity = 0.16 + f * 0.28
    c.touche.position.y = 0.09 - c.appui * 0.045
    c.pastille.color.set(COULEURS[i]).multiplyScalar(0.32 + f * 0.68)
    c.pastille.emissiveIntensity = 0.12 + f * 0.63
    c.signe.color.set(COULEURS[i]).lerp(BLANC, f)
    c.signe.emissive.copy(c.signe.color)
    c.halo.material.opacity = c.eclat * 0.6
    c.anneau.material.opacity = c.eclat * 0.9
    c.anneau.scale.setScalar(c.tient ? 1 : 1 + (1 - c.eclat) * 0.45)
  }

  /** Plus on enchaîne, plus le manche s'enflamme. */
  private bruler(dt: number) {
    this.flamme += dt
    const demi = (this.voies * ECART + 0.34) / 2 + 0.06
    while (this.flamme > 0.026) {
      this.flamme -= 0.026
      const s = Math.random() < 0.5 ? -1 : 1
      this.feu.lancer({ x: s * (demi + Math.random() * 0.08), y: 0.05, z: PRES - 0.1 - Math.random() * 4.4, vx: s * 0.08, vy: 0.45 + Math.random() * 0.5, vz: 0, duree: 0.5 + Math.random() * 0.5, taille: 0.045 + Math.random() * 0.03, grossit: -0.02 }, Math.random() < 0.35 ? '#ffd84a' : '#ff8a1f')
    }
  }

  private pleuvoir(dt: number) {
    this.papiers.forEach((p, i) => {
      p.y -= p.v * dt
      p.r += dt * (1.5 + (i % 5) * 0.6)
      if (p.y < 0.1) p.y = 4.2 + Math.random()
      this.pose.position.set(p.x + Math.sin(p.r * 0.7) * 0.15, p.y, p.z)
      this.pose.rotation.set(p.r, p.r * 1.7, p.r * 0.6)
      this.pose.updateMatrix()
      this.confettis.setMatrixAt(i, this.pose.matrix)
    })
    this.confettis.instanceMatrix.needsUpdate = true
  }

  /** Le manche remplit la largeur d'un téléphone tenu debout. À la fin, on s'approche de la famille. */
  private cadrer(dt: number, aspect: number) {
    this.recul += ((this.enFete ? 1 : 0) - this.recul) * Math.min(1, dt * 1.6)
    const debout = aspect < 1
    const a = debout ? VUES[this.voies === 4 ? 'quatre' : 'trois'] : VUES.large
    const b = debout ? VUES.finHaut : VUES.fin
    const k = this.recul * this.recul * (3 - 2 * this.recul)
    const [y, z, vy, vz] = a.ou.map((q, i) => q + (b.ou[i] - q) * k)
    const { camera } = this
    if (Math.abs(camera.fov - a.angle) > 0.01) {
      camera.fov = a.angle
      camera.updateProjectionMatrix()
    }
    camera.position.set(X0, y, z)
    camera.lookAt(X0, vy, vz)
  }

  override liberer() {
    this.scene.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      const matiere = m.material as (Material & { map?: Texture | null }) | undefined
      matiere?.map?.dispose()
      matiere?.dispose()
    })
    this.eclairage.liberer()
    this.dehors.liberer()
    super.liberer()
  }
}
const BLANC = new Color('#ffffff')
