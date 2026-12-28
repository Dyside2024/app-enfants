import { DoubleSide, InstancedMesh, type Camera, type Light, type Material, type Mesh, type Object3D, type Scene, type WebGLRenderer, type WebGLRenderTarget } from 'three'

/*
 * Rien ne doit être préparé en pleine partie : la première fois qu'une matière apparaît, la carte graphique fabrique son
 * programme et l'image se fige un instant, surtout sur iPad. Tout est donc montré une fois, à l'ouverture, sur un seul
 * point de l'image, y compris ce qui est caché, hors du cadre, ou qui n'arrivera que plus tard.
 */

/** Les matières qui deviennent transparentes en cours de route (un mur, un arbre devant nous) ont deux programmes. */
export const S_EFFACE = 'sEfface'

const matieres = (o: Object3D): Material[] => {
  const m = (o as Mesh).material
  return Array.isArray(m) ? m : m ? [m] : []
}

/** Une matière transparente à deux faces serait refabriquée deux fois par image : un seul passage suffit ici. */
export function unSeulPassage(scene: Scene) {
  scene.traverse((o) => {
    for (const m of matieres(o)) if (m.side === DoubleSide) m.forceSinglePass = true
  })
}

/** Montre toute la scène, même ce qui est caché ou hors du cadre, le temps de `faire`. Les lampes ne changent pas : leur nombre est écrit dans les programmes. */
export function toutMontrer(scene: Scene, faire: () => void) {
  const allumees = new Set<Object3D>()
  scene.traverseVisible((o) => {
    if ((o as Light).isLight) allumees.add(o)
  })
  const remettre: (() => void)[] = []
  scene.traverse((o) => {
    const { visible, frustumCulled } = o
    const lampe = (o as Light).isLight
    const but = lampe ? allumees.has(o) : true
    if (visible !== but || frustumCulled) {
      remettre.push(() => {
        o.visible = visible
        o.frustumCulled = frustumCulled
      })
      o.visible = but
      o.frustumCulled = false
    }
    if (o instanceof InstancedMesh && o.count === 0) {
      remettre.push(() => (o.count = 0))
      o.count = 1
    }
  })
  try {
    faire()
  } finally {
    for (const r of remettre) r()
  }
}

/** Les mêmes matières, dans leur autre état : effacées à moitié. */
function aMoitieEffacees(scene: Scene, faire: () => void) {
  const vues = new Map<Material, () => void>()
  scene.traverse((o) => {
    for (const m of matieres(o)) {
      if (!m.userData[S_EFFACE] || m.transparent || vues.has(m)) continue
      const { alphaToCoverage } = m
      vues.set(m, () => {
        m.transparent = false
        m.alphaToCoverage = alphaToCoverage
        m.needsUpdate = true
      })
      m.transparent = true
      m.alphaToCoverage = false
      m.needsUpdate = true
    }
  })
  if (!vues.size) return
  try {
    faire()
  } finally {
    for (const r of vues.values()) r()
  }
}

/** Demande tous les programmes d'un coup : la carte graphique les fabrique en parallèle pendant que l'app reste vivante. */
export async function demanderProgrammes(rendu: WebGLRenderer, scene: Scene, camera: Camera, cible: WebGLRenderTarget | null) {
  const attentes: Promise<unknown>[] = []
  const demander = () => {
    const avant = rendu.getRenderTarget()
    rendu.setRenderTarget(cible) // l'arrivée compte : les couleurs finales sont écrites dans le programme
    attentes.push(rendu.compileAsync(scene, camera))
    rendu.setRenderTarget(avant)
  }
  demander()
  aMoitieEffacees(scene, demander)
  // Un appareil qui ne répond pas ne doit jamais bloquer l'ouverture.
  await Promise.race([Promise.all(attentes), new Promise((r) => setTimeout(r, 6000))])
}

/** Dessine tout une fois, sur un seul point : images, formes et programmes sont prêts pour de bon. */
export function toutDessiner(rendu: WebGLRenderer, scene: Scene, camera: Camera, cible: WebGLRenderTarget | null) {
  const dessiner = () => {
    if (cible) {
      cible.scissorTest = true
      cible.scissor.set(0, 0, 1, 1)
    }
    rendu.setRenderTarget(cible)
    rendu.render(scene, camera)
    rendu.setRenderTarget(null)
    if (cible) {
      cible.scissorTest = false
      cible.scissor.set(0, 0, cible.width, cible.height)
    }
  }
  toutMontrer(scene, () => {
    aMoitieEffacees(scene, dessiner)
    dessiner()
  })
}
