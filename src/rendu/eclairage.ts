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
  /** Force de l'ombre des nuages qui passent, de 0 à 1. */
  nuages?: number
}

/** Un personnage est doux et un peu lumineux au bord ; le sol reflète ; un mur garde l'éclairage de sa vraie hauteur quand il s'abaisse. */
export type Sorte = 'objet' | 'mur' | 'sol' | 'terrain' | 'perso' | 'eau' | 'feuilles' | 'herbe'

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
uniform vec4 uLumiere;
uniform vec4 uPied; // x et z de l'enfant : l'herbe s'écarte sous ses pieds
`
const SOMMETS = `
vMatiere = matiere;
vFil = fil;
vec4 mondeV = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mondeV = instanceMatrix * mondeV;
#endif
mondeV = modelMatrix * mondeV;
#if defined(VENT)
{
  // Le vent : de grandes risées lentes qui traversent tout le monde, et un petit frisson propre à chaque feuille.
  float t = uLumiere.w;
  float risee = sin(mondeV.x * 0.35 + mondeV.z * 0.22 - t * 1.15) * 0.5 + 0.5;
  risee = 0.35 + 0.65 * risee * (0.6 + 0.4 * sin(mondeV.z * 0.5 - t * 0.6));
  vec3 depl = vec3(0.0);
  #if defined(HERBE)
    vec3 pied = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float leve = mondeV.y * mondeV.y * 14.0;
    depl.x = (risee * 0.13 + sin(t * 3.1 + pied.x * 5.0 + pied.z * 3.0) * 0.035) * leve;
    depl.z = sin(t * 2.3 + pied.x * 3.0) * 0.03 * leve;
    vec2 ecart = pied.xz - uPied.xy;
    float pres = 1.0 - smoothstep(0.12, 0.62, length(ecart));
    depl.xz += normalize(ecart + 0.001) * pres * 0.16 * min(1.0, mondeV.y * 9.0);
    depl.y -= pres * mondeV.y * 0.55;
  #else
    float leve = max(0.0, mondeV.y - 0.4);
    leve = leve * leve * 0.011;
    depl.x = (risee * 1.2 + sin(t * 1.7 + mondeV.x * 0.8) * 0.45) * leve;
    depl.z = sin(t * 1.3 + mondeV.z * 0.7 + 1.0) * 0.5 * leve;
    #if defined(FEUILLES)
      float f = t * 4.3 + dot(mondeV.xyz, vec3(3.1, 4.7, 2.3));
      depl += vec3(sin(f), sin(f * 1.3 + 1.0), cos(f * 0.9)) * 0.014 * (0.4 + risee);
    #endif
  #endif
  mondeV.xyz += depl;
  mvPosition.xyz += mat3(viewMatrix) * depl;
  gl_Position = projectionMatrix * mvPosition;
}
#endif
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
uniform float uNuages; // force de l'ombre des nuages
uniform float uVisage; // lumière gardée pour les visages
uniform sampler2DShadow uOmbre;
uniform mat4 uOmbreMatrice;
varying vec4 vMatiere;
varying vec2 vFil;
varying vec3 vMonde;
varying vec3 vLieu;
float grainLu;
float hasard(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
#if defined(EAU)
// x et y : la pente ; z : la hauteur.
vec3 houles(vec2 p, float t) {
  p += vec2(sin(p.y * 0.61 + t * 0.21), sin(p.x * 0.53 - t * 0.17)) * 0.55;
  vec3 r = vec3(0.0);
  vec2 d = vec2(0.42, 0.91);
  float k = 1.7;
  float a = 0.034;
  for (int i = 0; i < 6; i++) {
    float f = dot(p, d) * k + t * (0.7 + sqrt(k) * 0.62) + float(i) * 1.9;
    r += vec3(d * cos(f) * a * k, sin(f) * a);
    d = vec2(d.x * -0.62 - d.y * 0.785, d.x * 0.785 - d.y * 0.62);
    k *= 1.53;
    a *= 0.58;
  }
  return r;
}
// Le filet de lumière que le soleil dessine dans l'eau claire.
float filet(vec2 p, float t) {
  p = p * 1.35 + vec2(sin(p.y * 1.7 + t * 0.7), cos(p.x * 1.5 - t * 0.6)) * 0.42;
  vec2 q = p * mat2(0.8, -0.6, 0.6, 0.8) * 1.27 + vec2(t * 0.13, -t * 0.1);
  float a = abs(sin(p.x * 1.9 + t * 0.35) + sin(p.y * 2.1 - t * 0.3));
  float b = abs(sin(q.x * 1.8 - t * 0.27) + sin(q.y * 2.3 + t * 0.33));
  return pow(clamp(1.0 - min(a, b) * 0.95, 0.0, 1.0), 3.0);
}
#endif
#if defined(DEHORS)
// L'ombre des nuages qui passent, très douce.
float nuages(vec2 p, float t) {
  p = p * 0.115 + vec2(t * 0.035, t * 0.014);
  float n = sin(p.x * 1.7 + sin(p.y * 1.3) * 1.4) + sin(p.y * 2.1 + sin(p.x * 1.1 + 2.0) * 1.6) + 0.5 * sin((p.x + p.y) * 3.7);
  return 1.0 - uNuages * smoothstep(0.35, 1.5, n);
}
#endif
vec4 lireVolume(vec3 p) { return texture(uVolume, (p - uVolumeMin) / uVolumeTaille); }
`
const COULEUR = `
#include <color_fragment>
#if defined(FEUILLES)
  // Le bord découpé reste lisse, et un arbre qui s'efface garde ses feuilles.
  if (sampledDiffuseColor.a < 0.32) discard;
  diffuseColor.a = opacity;
#endif
#if defined(EAU) && defined(DEHORS)
{
  vec3 h = houles(vMonde.xz, uLumiere.w);
  float pres = 1.0 / (1.0 + length(vViewPosition) * 0.04);
  diffuseColor.rgb *= 1.0 + h.z * 3.2 * pres;
  diffuseColor.rgb += vec3(0.75, 1.0, 0.95) * filet(vMonde.xz, uLumiere.w) * 0.34 * pres * pres;
}
#endif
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
  // Six houles qui se croisent sans jamais se répéter : le ciel et le soleil dansent dedans. Au loin, la surface se calme.
  float loin = 1.0 / (1.0 + length(vViewPosition) * 0.035);
  vec3 vagues = houles(vMonde.xz, uLumiere.w);
  normal = normalize((viewMatrix * vec4(-vagues.x * loin, 1.0, -vagues.y * loin, 0.0)).xyz);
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
#if defined(DEHORS)
  ombreVivante = nuages(vMonde.xz, uLumiere.w);
#endif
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
    ombreVivante *= 1.0 - (1.0 - o * 0.3333) * dedans * uLumiere.z;
  }
}
#endif
${OUVRE}
#if (defined(FEUILLES) || defined(HERBE)) && NUM_DIR_LIGHTS > 0
  // Le soleil passe à travers les feuilles : elles s'allument quand on les regarde à contre-jour.
  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ombreVivante * (0.045 + 0.1 * saturate(-dot(geometryNormal, directionalLights[0].direction) + 0.35));
#endif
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
    uNuages: { value: 0 },
    uPied: { value: new Vector4(-99, -99, 0, 0) },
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
  private dehors: boolean
  /** Les lampes du soir : changer leur `force` puis appeler `rallumer()`. */
  lampes: Lampe[] = []

  /** `dehors` : les nuages passent, l'eau et les feuilles vivent. */
  constructor(rendu: WebGLRenderer, scene: Scene, jour: DirectionalLight, ciel: HemisphereLight, volume: Volume, demiOmbre: number, porteeLampe: number, dehors = false) {
    this.dehors = dehors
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
      // Pas d'ombre mobile dans les feuilles : personne ne la verrait.
      feuilles: { FEUILLES: '', VENT: '', SANS_REFLET: '' },
      herbe: { HERBE: '', VENT: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      perso: { GRAIN: '', RELIEF: '0.006', PERSO: '' },
    }[sorte] as Record<string, string>
    if (this.dehors && sorte !== 'perso') defs.DEHORS = ''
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
      // Les feuilles : la même lumière des deux côtés, et leur propre découpe.
      if (sorte === 'feuilles' || sorte === 'herbe') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <alphatest_fragment>', '')
    }
    const cle = m.customProgramCacheKey()
    m.customProgramCacheKey = () => 'eclairage ' + sorte + cle.length + ('VENT' in (m.defines ?? {}))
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
    this.uniformes.uNuages.value = r.nuages ?? 0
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
    u.uPied.value.set(x, z, 0, 0)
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
