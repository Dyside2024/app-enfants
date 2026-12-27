import {
  Color,
  Matrix4,
  MeshStandardMaterial,
  NeutralToneMapping,
  ShaderChunk,
  Vector3,
  Vector4,
  type DirectionalLight,
  type HemisphereLight,
  type MeshStandardMaterialParameters,
  type Object3D,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { imageReflets } from './ambiance'
import { imageGrain } from './grain'
import { OmbresMobiles } from './ombres'
import type { Lampe, Volume } from './volume'

/*
 * L'éclairage commun à l'appartement et aux mondes en 3D.
 * `matiere()` fabrique une matière qui sait lire le grain (matieres.ts), la lumière qui rebondit (volume.ts)
 * et les ombres des personnages (ombres.ts). `regler()` donne sa lumière à chaque moment de la journée.
 */

export interface Reglage {
  soleil: string
  puissance: number
  /** D'où vient le soleil, vu du milieu du monde. */
  position: [number, number, number]
  ciel: string
  sol: string
  force: number
  /** Force des reflets de l'ambiance. */
  ambiance: number
  haut: string
  horizon: string
  eclat: number
  fenetres: number
  /** Lumière que les objets se renvoient. */
  rebond: number
  lampe: string
  exposition: number
  /** Lumière en plus sur les personnages, la nuit. */
  visage?: number
}

/** Un personnage est doux et un peu lumineux au bord ; le sol reflète ; un mur garde l'éclairage de sa vraie hauteur quand il s'abaisse. */
export type Sorte = 'objet' | 'mur' | 'sol' | 'terrain' | 'perso' | 'eau'

const OUVRE = ShaderChunk.lights_fragment_begin.replace(
  'vDirectionalShadowCoord[ i ] ) : 1.0;',
  'vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= ombreVivante;',
)

const ENTETE_SOMMETS = `
attribute vec4 matiere;
attribute vec2 fil;
varying vec4 vMatiere;
varying vec2 vFil;
varying vec3 vMonde;
varying vec3 vLieu;
`
const SOMMETS = `
vMatiere = matiere;
vFil = fil;
vec4 mondeV = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mondeV = instanceMatrix * mondeV;
#endif
mondeV = modelMatrix * mondeV;
vMonde = mondeV.xyz;
vLieu = mondeV.xyz;
#ifdef MUR
  vLieu.y = position.y;
#endif
`
const ENTETE = `
precision highp sampler3D;
precision highp sampler2DShadow;
uniform sampler2D uGrain;
uniform sampler3D uVolume;
uniform vec3 uVolumeMin;
uniform vec3 uVolumeTaille;
uniform vec4 uLumiere; // pas du volume, force du rebond, force des ombres vivantes, temps
uniform float uVisage; // lumière gardée pour les visages
uniform sampler2DShadow uOmbre;
uniform mat4 uOmbreMatrice;
varying vec4 vMatiere;
varying vec2 vFil;
varying vec3 vMonde;
varying vec3 vLieu;
float grainLu;
float hasard(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec4 lireVolume(vec3 p) { return texture(uVolume, (p - uVolumeMin) / uVolumeTaille); }
`
const COULEUR = `
#include <color_fragment>
grainLu = 0.5;
float pasDeMatiere = step(0.98, vMatiere.w);
#if defined(TERRAIN)
  // L'herbe et le sable se reconnaissent à leur couleur : chacun a son grain, plus une grande nuance qui casse la répétition.
  float vert = smoothstep(0.02, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
  vec4 t1 = texture2D(uGrain, vMonde.xz * vec2(0.62, 0.4));
  vec4 t2 = texture2D(uGrain, vMonde.zx * 0.045 + 0.3);
  grainLu = mix(t1.b, t1.a, vert);
  diffuseColor.rgb *= 1.0 + (grainLu - mix(0.5, 0.46, vert)) * mix(0.13, 0.75, vert) + (t2.b - 0.5) * mix(0.16, 0.4, vert);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.86, 0.8), vert);
  grainLu *= mix(0.3, 1.0, vert);
#elif defined(SOL)
  grainLu = texture2D(uGrain, vMonde.zx * vec2(0.42, 0.62)).r;
  diffuseColor.rgb *= 1.0 + (grainLu - 0.5) * 0.3;
#elif defined(GRAIN)
  if (vMatiere.w > 0.02) {
    vec4 t1 = texture2D(uGrain, vFil);
    grainLu = vMatiere.z < 0.17 ? t1.r : vMatiere.z < 0.5 ? t1.g : vMatiere.z < 0.83 ? t1.b : t1.a;
    diffuseColor.rgb *= 1.0 + (grainLu - 0.5) * 2.0 * vMatiere.w * (1.0 - pasDeMatiere);
  }
#endif
`
const RUGOSITE = `
#include <metalnessmap_fragment>
#if defined(GRAIN) && !defined(TERRAIN) && !defined(SOL)
  roughnessFactor = mix(clamp(vMatiere.x + (0.5 - grainLu) * 0.3, 0.05, 1.0), roughnessFactor, pasDeMatiere);
  metalnessFactor = mix(vMatiere.y, metalnessFactor, pasDeMatiere);
#elif defined(SOL)
  roughnessFactor = clamp(roughnessFactor + (0.5 - grainLu) * 0.45, 0.08, 1.0);
#endif
`
const RELIEF = `
#include <normal_fragment_maps>
#if defined(EAU)
{
  // De petites vagues qui bougent : le ciel et le soleil dansent dedans.
  vec2 w = vMonde.xz;
  float t = uLumiere.w;
  vec2 v = vec2(sin(w.x * 4.1 + t * 1.1 + sin(w.y * 2.7 + t * 0.7) * 1.6), sin(w.y * 4.7 - t * 0.9 + sin(w.x * 3.1 - t * 0.8) * 1.5));
  v += 0.6 * vec2(sin(w.x * 9.3 - t * 1.9 + w.y * 5.0), sin(w.y * 8.1 + t * 1.7 - w.x * 6.0));
  normal = normalize((viewMatrix * vec4(v.x * 0.055, 1.0, v.y * 0.055, 0.0)).xyz);
}
#endif
#if defined(RELIEF)
{
  float creux = grainLu * RELIEF;
  #if !defined(TERRAIN) && !defined(SOL)
    creux *= vMatiere.w * (1.0 - pasDeMatiere) * 1.6;
  #endif
  vec3 bx = dFdx(-vViewPosition);
  vec3 by = dFdy(-vViewPosition);
  vec3 r1 = cross(by, normal);
  vec3 r2 = cross(normal, bx);
  float aire = dot(bx, r1) * faceDirection;
  vec3 pente = sign(aire) * (dFdx(creux) * r1 + dFdy(creux) * r2);
  normal = normalize(abs(aire) * normal - pente);
}
#endif
`
const LUMIERES = `
vec3 normaleMonde = transformNormalByInverseViewMatrix(normal, viewMatrix);
float ombreVivante = 1.0;
#if defined(OMBRE_VIVANTE)
if (uLumiere.z > 0.0) {
  vec3 q = (uOmbreMatrice * vec4(vMonde + normaleMonde * 0.03, 1.0)).xyz;
  vec2 b = abs(q.xy - 0.5);
  float dedans = 1.0 - smoothstep(0.4, 0.5, max(b.x, b.y));
  if (dedans > 0.0) {
    q.z -= 0.0012;
    // Trois lectures tournées au hasard d'un point à l'autre : un bord flou pour presque rien.
    float a = hasard(gl_FragCoord.xy) * 2.0944;
    vec2 e = vec2(cos(a), sin(a)) * 0.0042;
    float o = texture(uOmbre, vec3(q.xy + e, q.z)) + texture(uOmbre, vec3(q.xy + vec2(-0.5 * e.x - 0.866 * e.y, 0.866 * e.x - 0.5 * e.y), q.z))
      + texture(uOmbre, vec3(q.xy + vec2(-0.5 * e.x + 0.866 * e.y, -0.866 * e.x - 0.5 * e.y), q.z));
    ombreVivante = 1.0 - (1.0 - o * 0.3333) * dedans * uLumiere.z;
  }
}
#endif
${OUVRE}
`
/** Ce qui brille lit l'image du ciel ; ce qui est mat se contente de la lumière ambiante : bien moins de calcul. */
const REFLETS = `
#if defined(SANS_REFLET)
  radiance += irradiance * RECIPROCAL_PI;
#else
  if (material.roughness < 0.46) radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
  else radiance += irradiance * RECIPROCAL_PI;
#endif
`
const FIN = `
{
  vec4 autour = lireVolume(vLieu + normaleMonde * uLumiere.x);
  float place = autour.a;
  vec3 renvoi = autour.rgb * autour.rgb * 2.0 * uLumiere.y;
  #if defined(PERSO)
    // Un visage reste toujours lisible, même loin d'une lampe.
    place = mix(place, 1.0, 0.35);
    renvoi += irradiance * uVisage;
  #endif
  irradiance = irradiance * place + renvoi;
  #if defined(SOL)
    // Le parquet ciré : il reflète, en flou, ce qui est posé dessus.
    vec3 rebondi = reflect(normalize(vMonde - cameraPosition), normaleMonde);
    vec4 reflet = lireVolume(vMonde + rebondi * 0.55);
    radiance = mix(reflet.rgb * reflet.rgb * 2.6 * uLumiere.y, radiance, reflet.a) * 1.7;
  #else
    radiance *= mix(place, 1.0, 0.25);
    radiance += renvoi * 0.25;
  #endif
  #if defined(PERSO)
    // La lumière glisse autour des joues et des cheveux : un bord clair détache le personnage du décor.
    float bordure = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0);
    irradiance += (radiance * 0.9 + irradiance * 0.35) * bordure * (0.5 + 0.5 * normaleMonde.y);
  #endif
}
#include <lights_fragment_end>
`

const RIEN = new Vector3(0, 1, 0)

export class Eclairage {
  readonly uniformes = {
    uGrain: { value: imageGrain() },
    uVolume: { value: null as unknown },
    uVolumeMin: { value: new Vector3() },
    uVolumeTaille: { value: new Vector3(1, 1, 1) },
    uLumiere: { value: new Vector4(0.2, 1, 0, 0) },
    uVisage: { value: 0 },
    uOmbre: { value: null as unknown },
    uOmbreMatrice: { value: new Matrix4() },
  }
  private rendu: WebGLRenderer
  private scene: Scene
  private jour: DirectionalLight
  private ciel: HemisphereLight
  private ombres: OmbresMobiles | null
  private reflets: WebGLRenderTarget | null = null
  private volume: Volume
  private direction = new Vector3().copy(RIEN)
  private reglage: Reglage | null = null
  private porteeLampe: number
  /** Les lampes du soir : changer leur `force` puis appeler `rallumer()`. */
  lampes: Lampe[] = []

  constructor(rendu: WebGLRenderer, scene: Scene, jour: DirectionalLight, ciel: HemisphereLight, volume: Volume, demiOmbre: number, porteeLampe: number) {
    this.rendu = rendu
    this.scene = scene
    this.jour = jour
    this.ciel = ciel
    this.volume = volume
    this.porteeLampe = porteeLampe
    this.ombres = new OmbresMobiles(demiOmbre)
    rendu.toneMapping = NeutralToneMapping
    const u = this.uniformes
    u.uVolume.value = volume.image
    u.uVolumeMin.value.copy(volume.min)
    u.uVolumeTaille.value.copy(volume.taille)
    u.uLumiere.value.x = volume.pas * 1.15
    u.uOmbre.value = this.ombres.cible.depthTexture
  }

  /** Une matière prête pour cet éclairage. */
  matiere(sorte: Sorte = 'objet', p: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
    return this.brancher(new MeshStandardMaterial(p), sorte)
  }

  brancher(m: MeshStandardMaterial, sorte: Sorte = 'objet'): MeshStandardMaterial {
    const defs: Record<string, string> = {
      objet: { GRAIN: '', RELIEF: '0.012', OMBRE_VIVANTE: '' },
      mur: { GRAIN: '', MUR: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      sol: { SOL: '', SANS_REFLET: '', RELIEF: '0.004', OMBRE_VIVANTE: '' },
      terrain: { TERRAIN: '', SANS_REFLET: '', RELIEF: '0.03', OMBRE_VIVANTE: '' },
      eau: { EAU: '', OMBRE_VIVANTE: '' },
      perso: { GRAIN: '', RELIEF: '0.006', PERSO: '' },
    }[sorte] as Record<string, string>
    m.defines = { ...m.defines, ...defs }
    m.userData.branche = true
    const avant = m.onBeforeCompile
    m.onBeforeCompile = (s, r) => {
      avant.call(m, s, r)
      Object.assign(s.uniforms, this.uniformes)
      s.vertexShader = ENTETE_SOMMETS + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + SOMMETS)
      s.fragmentShader =
        ENTETE +
        s.fragmentShader
          .replace('#include <color_fragment>', COULEUR)
          .replace('#include <metalnessmap_fragment>', RUGOSITE)
          .replace('#include <normal_fragment_maps>', RELIEF)
          .replace('#include <lights_fragment_begin>', LUMIERES)
          .replace('#include <lights_fragment_maps>', REFLETS)
          .replace('#include <lights_fragment_end>', FIN)
    }
    const cle = m.customProgramCacheKey()
    m.customProgramCacheKey = () => 'eclairage ' + sorte + cle.length
    return m
  }

  /** Les matières des personnages existent avant le monde : on les branche en les ajoutant à la scène. */
  brancherPerso(groupe: Object3D) {
    groupe.traverse((o) => {
      const m = (o as { material?: unknown }).material
      if (m instanceof MeshStandardMaterial && !m.transparent && !m.userData.branche) {
        this.brancher(m, 'perso')
      }
    })
  }

  /** Branche les matières posées à part (façade, tableau…), pour que tout reçoive la même lumière. */
  adopter(scene: Object3D) {
    scene.traverse((o) => {
      const m = (o as { material?: unknown }).material
      if (m instanceof MeshStandardMaterial && !m.userData.branche && !m.transparent && !(o.parent && o.parent !== scene)) this.brancher(m, 'objet')
    })
  }

  regler(r: Reglage) {
    this.reglage = r
    const { scene, jour, ciel } = this
    this.direction.set(...r.position).normalize()
    jour.color.set(r.soleil)
    jour.intensity = r.puissance
    ciel.color.set(r.ciel)
    ciel.groundColor.set(r.sol)
    ciel.intensity = r.force
    this.rendu.toneMappingExposure = r.exposition
    this.reflets?.dispose()
    this.reflets = imageReflets(this.rendu, { haut: r.haut, horizon: r.horizon, sol: r.sol, soleil: r.soleil, eclat: r.eclat, direction: this.direction, fenetres: r.fenetres })
    scene.environment = this.reflets.texture
    scene.environmentIntensity = r.ambiance
    this.uniformes.uLumiere.value.y = r.rebond
    this.uniformes.uVisage.value = r.visage ?? 0
    this.uniformes.uLumiere.value.z = this.ombres ? 0.85 : 0
    this.rallumer()
  }

  /** Recalcule la lumière qui rebondit (le moment ou une lampe a changé). */
  rallumer() {
    const r = this.reglage
    if (!r) return
    this.volume.calculer({
      soleil: this.direction, couleurSoleil: new Color(r.soleil), puissance: r.puissance, couleurCiel: new Color(r.ciel), ciel: r.force * 0.6,
      lampes: this.lampes.filter((l) => l.force > 0), couleurLampe: new Color(r.lampe), porteeLampe: this.porteeLampe,
    })
  }

  /** À chaque image, avant d'afficher : les ombres de ceux qui bougent, autour du point (x, z). */
  image(dt: number, x: number, z: number, qui: Object3D[]) {
    const u = this.uniformes
    u.uLumiere.value.w += dt
    for (const q of qui) if (!q.userData.eclaire) {
      q.userData.eclaire = true
      this.brancherPerso(q)
    }
    // Même sur un appareil lent, on les dessine une fois : une image d'ombre jamais remplie fait disparaître tout le décor.
    if (!this.ombres || (this.sobre && this.remplie)) return
    this.remplie = true
    this.ombres.dessiner(this.rendu, this.direction, x, z, qui)
    u.uOmbreMatrice.value.copy(this.ombres.matrice)
  }

  /** Appareil trop lent : on garde seulement la tache douce sous les pieds. */
  sansOmbresMobiles() {
    this.uniformes.uLumiere.value.z = 0
    this.sobre = true
  }
  private sobre = false
  private remplie = false

  liberer() {
    this.reflets?.dispose()
    this.ombres?.liberer()
    this.ombres = null
    this.volume.liberer()
    this.uniformes.uGrain.value.dispose()
  }
}
