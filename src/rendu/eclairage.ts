import {
  Color,
  Matrix4,
  MeshStandardMaterial,
  NeutralToneMapping,
  ShaderChunk,
  SphericalHarmonics3,
  Vector2,
  Vector3,
  Vector4,
  type DirectionalLight,
  type HemisphereLight,
  type MeshStandardMaterialParameters,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import type { Meteo } from '../app/meteo'
import type { Abri } from './averse'
import { eclairerParLeCiel, imageReflets } from './ambiance'
import { imageGrain } from './grain'
import { DECODER, Miroir, SANS_REFLET } from './miroir'
import { OmbresMobiles } from './ombres'
import { NEIGE_GLSL } from './temps'
import { toutMontrer } from './preparation'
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

/** La part de la lumière ambiante qui vient du ciel calculé, dans sa vraie direction. */
const PART_CIEL = 0.6
const OUVRE = ShaderChunk.lights_fragment_begin.replace(
  /getShadow\( directionalShadowMap\[ i \]([\s\S]*?)vDirectionalShadowCoord\[ i \] \) : 1\.0;/,
  'ombreDouce( directionalShadowMap[ i ]$1vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= ombreVivante;',
)
/** L'ombre du décor : nette au pied d'un objet, de plus en plus floue quand ce qui la fait est haut. */
const OMBRE_DOUCE = `
#include <shadowmap_pars_fragment>
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform float uPortee; // une unité du monde, dans la profondeur de l'image d'ombre
float ombreDouce(sampler2DShadow carte, vec2 taille, float force, float biais, float rayon, vec4 ou) {
  vec3 p = ou.xyz / ou.w;
  p.z += biais;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float a = hasard(gl_FragCoord.xy) * 6.2832;
  vec2 e = vec2(cos(a), sin(a)) / taille;
  mat2 tour = mat2(-0.7374, 0.6755, -0.6755, -0.7374); // l'angle d'or : les points ne s'alignent jamais
  // Y a-t-il, tout autour, quelque chose de nettement plus haut ?
  vec2 d = e * rayon * 3.2;
  float haut = texture(carte, vec3(p.xy + d, p.z - uPortee * 1.1));
  d = tour * d; haut += texture(carte, vec3(p.xy + d * 0.8, p.z - uPortee * 1.1));
  d = tour * d; haut += texture(carte, vec3(p.xy + d * 0.5, p.z - uPortee * 1.1));
  float r = rayon * mix(2.5, 0.75, haut * 0.3333);
  float o = 0.0;
  for (int i = 0; i < 6; i++) {
    o += texture(carte, vec3(p.xy + e * r * sqrt((float(i) + 0.5) / 6.0), p.z));
    e = tour * e;
    // En plein soleil, trois lectures suffisent : c'est presque toute l'image.
    if (i == 2 && o > 2.99 && haut > 2.99) return 1.0;
  }
  return mix(1.0, o / 6.0, force);
}
#endif
`

const ENTETE_SOMMETS = `
attribute vec4 matiere;
attribute vec2 fil;
varying vec4 vMatiere;
varying vec2 vFil;
varying vec3 vMonde;
varying vec3 vLieu;
uniform vec4 uLumiere;
uniform vec4 uPied; // x et z de l'enfant : l'herbe s'écarte sous ses pieds
#ifdef NEIGE
varying float vPose;
#endif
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
#ifdef NEIGE
  // La neige tient sur ce qui est posé pour de bon (le décor est soudé à l'origine), pas sur ce qui bouge.
  #ifdef NEIGE_PARTOUT
    vPose = 1.0;
  #else
    vPose = 1.0 - step(0.001, dot(modelMatrix[3].xyz, modelMatrix[3].xyz));
  #endif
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
uniform mediump sampler2DArray uGrain;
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
vec4 grainLu; // hauteur, pente (2), usure
vec3 penteMonde; // la pente du sol, dans le monde
float page;
uniform sampler2D uMiroir; // ce que le sol ou l'eau reflète vraiment
uniform mat4 uMiroirMatrice;
uniform vec2 uMiroirForce; // force, et netteté
uniform vec3 uCiel[9]; // la lumière du ciel, de tous les côtés (ambiance.ts)
uniform vec4 uCire; // le sol ciré d'une pièce, dans un monde en plein air
#if defined(NEIGE) || defined(PLUIE)
#if ABRIS > 0
uniform vec4 uAbris[ABRIS]; // sous un toit, ou balayé
uniform float uAbriHaut[ABRIS];
#endif
float aDecouvert(vec3 p) {
  float d = 1.0;
  #if ABRIS > 0
  for (int i = 0; i < ABRIS; i++) {
    vec2 e = max(uAbris[i].xy - p.xz, p.xz - uAbris[i].zw);
    d = min(d, max(smoothstep(0.0, 0.3, max(e.x, e.y)), step(uAbriHaut[i], p.y)));
  }
  #endif
  return d;
}
#endif
#ifdef NEIGE
varying float vPose;
#endif
float couche = 0.0; // l'épaisseur de neige, ou l'eau d'une flaque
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
vec3 lumiereDuCiel(vec3 n) {
  return max(vec3(0.0), uCiel[0] * 0.886227 + 1.023328 * (uCiel[1] * n.y + uCiel[2] * n.z + uCiel[3] * n.x)
    + 0.858086 * (uCiel[4] * n.x * n.y + uCiel[5] * n.y * n.z + uCiel[7] * n.x * n.z)
    + uCiel[6] * (0.743125 * n.z * n.z - 0.247708) + uCiel[8] * 0.429043 * (n.x * n.x - n.y * n.y));
}
${DECODER}// Le vrai reflet du décor, un peu tordu par la surface ; « avant » reste là où il n'y a rien à refléter.
vec3 refleter(vec3 avant, vec3 n, float tordre, float gain) {
  if (uMiroirForce.x <= 0.0) return avant;
  vec4 q = uMiroirMatrice * vec4(vMonde, 1.0);
  vec2 uv = q.xy / q.w + (n - (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz).xy * tordre;
  vec4 m = textureLod(uMiroir, uv, uMiroirForce.y);
  vec2 b = abs(uv - 0.5);
  vec3 vu = decoder(m.rgb / max(m.a, 0.01));
  #ifdef TONE_MAPPING
    vu /= toneMappingExposure; // l'exposition sera appliquée une seule fois, à la fin
  #endif
  return mix(avant, vu * gain, m.a * uMiroirForce.x * (1.0 - smoothstep(0.46, 0.5, max(b.x, b.y))));
}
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
grainLu = vec4(0.5, 0.5, 0.5, 0.5);
penteMonde = vec3(0.0);
float pasDeMatiere = step(0.98, vMatiere.w);
float code = floor(vMatiere.z * 255.0 + 0.5);
float voile = step(127.5, code) * (1.0 - pasDeMatiere);
page = floor(mod(code, 128.0) / 16.0 + 0.5);
#if defined(TERRAIN)
  // L'herbe et le sable se reconnaissent à leur couleur : chacun a son grain, plus une grande nuance qui casse la répétition.
  float vert = smoothstep(0.02, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
  grainLu = texture(uGrain, vec3(vMonde.xz * vec2(0.62, 0.4), vert > 0.5 ? 3.0 : 2.0));
  vec4 t2 = texture(uGrain, vec3(vMonde.zx * 0.045 + 0.3, 2.0));
  vec2 loinDuGrain = 2.0 * grainLu.yz - 1.0;
  diffuseColor.rgb *= 1.0 + (grainLu.x - mix(0.5, 0.46, vert)) * mix(0.16, 0.75, vert) + (t2.r - 0.5) * mix(0.16, 0.4, vert);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.86, 0.8), vert);
  penteMonde = vec3(loinDuGrain.x, 0.0, loinDuGrain.y) * mix(0.7, 1.1, vert);
#elif defined(SOL)
  grainLu = texture(uGrain, vec3(vMonde.zx * vec2(0.42, 0.62), 0.0));
  diffuseColor.rgb *= 1.0 + (grainLu.x - 0.5) * 0.32;
  penteMonde = vec3(2.0 * grainLu.z - 1.0, 0.0, 2.0 * grainLu.y - 1.0) * 0.16;
#elif defined(GRAIN)
  if (vMatiere.w > 0.02) {
    grainLu = texture(uGrain, vec3(vFil, page));
    diffuseColor.rgb *= 1.0 + (grainLu.x - 0.5) * 2.0 * vMatiere.w * (1.0 - pasDeMatiere);
  } else if (page < 5.5) {
    // Une surface lisse n'est jamais parfaite : quelques traces, que seule la lumière montre.
    grainLu.a = texture(uGrain, vec3(vFil * 0.31, 2.0)).a;
  }
#endif
#if defined(NEIGE)
{
  #if defined(TERRAIN)
    // Épaisse sur l'herbe, plus fine là où l'on marche : on devine encore les chemins.
    couche = mix(0.88 + 0.12 * smoothstep(0.42, 0.56, t2.r), 1.0, vert) * aDecouvert(vMonde);
    penteMonde = mix(penteMonde, vec3(2.0 * t2.y - 1.0, 0.0, 2.0 * t2.z - 1.0) * 0.5, couche);
  #else
    float dessus = transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix).y;
    if (vPose > 0.5 && dessus > 0.1) {
      float bord = texture(uGrain, vec3(vMonde.xz * 0.4, 2.0)).r - 0.5;
      #if defined(FEUILLES)
        couche = smoothstep(0.15, 0.6, dessus + bord * 0.9) * 0.95;
      #else
        couche = smoothstep(0.5, 0.75, dessus + bord * 0.4);
      #endif
      couche *= aDecouvert(vMonde);
    }
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, ${NEIGE_GLSL}, couche);
}
#elif defined(PLUIE) && defined(TERRAIN)
{
  // Le sol mouillé est plus sombre ; l'eau reste dans les creux.
  float mouille = aDecouvert(vMonde);
  couche = smoothstep(0.6, 0.72, texture(uGrain, vec3(vMonde.xz * vec2(0.021, 0.03) + 0.17, 2.0)).r) * (1.0 - vert) * mouille;
  diffuseColor.rgb *= 1.0 - 0.27 * mouille - 0.12 * couche;
  penteMonde *= 1.0 - couche;
  if (couche > 0.05) {
    // Des ronds là où tombent les gouttes.
    vec2 c = vMonde.xz * 2.6, k = floor(c), o = fract(c) - 0.5;
    float h = hasard(k * 7.3), f = fract(uLumiere.w * 0.9 + h * 9.0), r = length(o);
    float rond = smoothstep(0.07, 0.0, abs(r - f * 0.45)) * (1.0 - f);
    penteMonde += vec3(o.x, 0.0, o.y) / max(r, 0.02) * rond * couche * 0.5;
  }
}
#endif
`
const RUGOSITE = `
#include <metalnessmap_fragment>
#if defined(GRAIN) && !defined(TERRAIN) && !defined(SOL)
  roughnessFactor = mix(clamp(vMatiere.x + (grainLu.a - 0.5) * (0.26 + 0.3 * vMatiere.w) * (0.35 + vMatiere.x), 0.05, 1.0), roughnessFactor, pasDeMatiere);
  metalnessFactor = mix(vMatiere.y, metalnessFactor, pasDeMatiere);
#elif defined(SOL)
  roughnessFactor = clamp(roughnessFactor + (grainLu.a - 0.5) * 0.5, 0.08, 1.0);
#endif
#if defined(NEIGE)
  roughnessFactor = mix(roughnessFactor, 0.85, couche);
  metalnessFactor *= 1.0 - couche;
#elif defined(PLUIE) && defined(TERRAIN)
  roughnessFactor = mix(roughnessFactor, 0.12, couche);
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
#if defined(TERRAIN) || defined(SOL)
  // Au loin, les creux se fondent : rien ne scintille.
  normal = normalize(normal - (viewMatrix * vec4(penteMonde, 0.0)).xyz / (1.0 + dot(vViewPosition, vViewPosition) * 0.0016));
#elif defined(RELIEF)
if (vMatiere.w > 0.02) {
  // La carte de relief, posée dans le sens du grain.
  vec2 pente = (2.0 * grainLu.yz - 1.0) * RELIEF * vMatiere.w * (1.0 - pasDeMatiere);
  vec3 bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition);
  vec2 fx = dFdx(vFil), fy = dFdy(vFil);
  vec3 r1 = cross(by, normal), r2 = cross(normal, bx);
  vec3 t = r1 * fx.x + r2 * fy.x, b = r1 * fx.y + r2 * fy.y;
  float taille = max(dot(t, t), dot(b, b));
  if (taille > 0.0) normal = normalize(normal - (t * pente.x + b * pente.y) * faceDirection * inversesqrt(taille));
}
#endif
`
const LUMIERES = `
vec3 normaleMonde = transformNormalByInverseViewMatrix(normal, viewMatrix);
float ombreVivante = 1.0;
#if defined(DEHORS) && !defined(NEIGE) && !defined(PLUIE) // ciel couvert : pas d'ombre de nuage, et autant de calcul en moins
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
irradiance = irradiance * ${(1 - PART_CIEL).toFixed(2)} + lumiereDuCiel(normaleMonde);
#if defined(GRAIN) && NUM_DIR_LIGHTS > 0
{
  float face = dot(geometryNormal, directionalLights[0].direction);
  // Une toile éclairée par-derrière s'allume.
  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ombreVivante * voile * 0.17 * saturate(0.25 - face);
  #if defined(PERSO)
    // La lumière entre un peu sous la peau et ressort plus rouge : le passage de la lumière à l'ombre est doux et chaud.
    if (page > 5.5) reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ombreVivante * vec3(0.3, 0.085, 0.045) * max(0.0, saturate((face + 0.45) / 1.45) - saturate(face));
  #endif
}
#endif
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
    radiance = refleter(radiance, normal, 0.05, 2.6);
  #else
    radiance *= mix(place, 1.0, 0.25);
    radiance += renvoi * 0.25;
  #endif
  #if defined(TERRAIN)
    // Le sol d'une classe ou d'une boutique est lisse, lui.
    if (vMonde.x > uCire.x && vMonde.z > uCire.y && vMonde.x < uCire.z && vMonde.z < uCire.w)
      reflectedLight.indirectSpecular += refleter(vec3(0.0), normal, 0.05, 1.0) * (0.09 + 0.6 * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0));
  #endif
  #if defined(PLUIE) && defined(TERRAIN)
    // Le ciel gris dans les flaques.
    reflectedLight.indirectSpecular += lumiereDuCiel(normaleMonde) * couche * 0.16;
  #endif
  #if defined(EAU)
    radiance = refleter(radiance, normal, 0.16, 1.0);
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
    uPortee: { value: 0.02 },
    uMiroir: { value: null as unknown },
    uMiroirMatrice: { value: new Matrix4() },
    uMiroirForce: { value: new Vector2(0, 2) },
    uCire: { value: new Vector4() },
    uCiel: { value: [] as Vector3[] },
    uAbris: { value: [] as Vector4[] },
    uAbriHaut: { value: [] as number[] },
  }
  private rendu: WebGLRenderer
  private scene: Scene
  private jour: DirectionalLight
  private ciel: HemisphereLight
  private ombres: OmbresMobiles | null
  private reflets: WebGLRenderTarget | null = null
  /** Ce que le ciel envoie de chaque côté. */
  private voute = new SphericalHarmonics3()
  private miroir: Miroir | null = null
  private tour = false
  private volume: Volume
  private direction = new Vector3().copy(RIEN)
  private reglage: Reglage | null = null
  private porteeLampe: number
  private dehors: boolean
  /** Les lampes du soir : changer leur `force` puis appeler `rallumer()`. */
  lampes: Lampe[] = []

  private meteo: Meteo
  /**
   * `dehors` : les nuages passent, l'eau et les feuilles vivent.
   * `meteo`, `abris` : la neige ou la pluie sur le décor, et les endroits qui y échappent. Se règle une fois, à l'ouverture.
   */
  constructor(rendu: WebGLRenderer, scene: Scene, jour: DirectionalLight, ciel: HemisphereLight, volume: Volume, demiOmbre: number, porteeLampe: number, dehors = false, meteo: Meteo = 'soleil', abris: Abri[] = []) {
    this.meteo = meteo
    this.uniformes.uAbris.value = abris.map((a) => new Vector4(...a.zone))
    this.uniformes.uAbriHaut.value = abris.map((a) => a.haut)
    this.dehors = dehors
    this.rendu = rendu
    this.scene = scene
    this.jour = jour
    this.ciel = ciel
    this.volume = volume
    this.porteeLampe = porteeLampe
    this.ombres = new OmbresMobiles(demiOmbre)
    rendu.toneMapping = NeutralToneMapping
    this.uniformes.uCiel.value = this.voute.coefficients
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
      objet: { GRAIN: '', RELIEF: '1.15', OMBRE_VIVANTE: '' },
      mur: { GRAIN: '', MUR: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      sol: { SOL: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      terrain: { TERRAIN: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      eau: { EAU: '', OMBRE_VIVANTE: '' },
      // Pas d'ombre mobile dans les feuilles : personne ne la verrait.
      feuilles: { FEUILLES: '', VENT: '', SANS_REFLET: '' },
      herbe: { HERBE: '', VENT: '', SANS_REFLET: '', OMBRE_VIVANTE: '' },
      perso: { GRAIN: '', RELIEF: '1.3', PERSO: '' },
    }[sorte] as Record<string, string>
    if (this.dehors && sorte !== 'perso') defs.DEHORS = ''
    // Sans neige ni pluie, rien n'est ajouté au calcul.
    if (this.dehors && this.meteo !== 'soleil' && ['objet', 'terrain', 'feuilles'].includes(sorte)) {
      defs[this.meteo === 'neige' ? 'NEIGE' : 'PLUIE'] = ''
      defs.ABRIS = String(this.uniformes.uAbris.value.length)
    }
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
          .replace('#include <shadowmap_pars_fragment>', OMBRE_DOUCE)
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
    const autour = { haut: r.haut, horizon: r.horizon, sol: r.sol, soleil: r.soleil, eclat: r.eclat, direction: this.direction, fenetres: r.fenetres }
    this.reflets = imageReflets(this.rendu, autour)
    eclairerParLeCiel(this.voute, autour, ciel.color, ciel.groundColor, r.force * PART_CIEL)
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
    const c = this.jour.shadow.camera
    u.uPortee.value = 1 / (c.far - c.near)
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

  /**
   * Le reflet du décor dans un sol lisse ou dans l'eau, à la hauteur `y`. À appeler à chaque image, juste avant d'afficher ;
   * `force` 0 : rien à refléter ici. `flou` : de 0 (eau calme) à 5 (parquet).
   */
  refleter(cam: PerspectiveCamera, y: number, force: number, flou: number) {
    const u = this.uniformes
    u.uMiroirForce.value.set(this.terne ? 0 : force, flou)
    if (this.terne || force <= 0) return
    // Une image sur deux : flou et tordu par la surface, le reflet n'a pas besoin de plus.
    this.tour = !this.tour
    if (this.tour && this.miroir) return
    this.miroir ??= new Miroir()
    u.uMiroir.value = null // une image ne peut pas se refléter dans elle-même
    const garde = u.uMiroirForce.value.x
    u.uMiroirForce.value.x = 0
    this.miroir.dessiner(this.rendu, this.scene, cam, y)
    u.uMiroirForce.value.x = garde
    u.uMiroir.value = this.miroir.cible.texture
    u.uMiroirMatrice.value.copy(this.miroir.matrice)
  }
  /** Le reflet dessiné une fois avec toute la scène, à l'ouverture : la première flaque ne fige plus l'image. */
  preparerMiroir(cam: PerspectiveCamera) {
    if (this.terne) return
    this.miroir ??= new Miroir()
    this.uniformes.uMiroir.value = null
    toutMontrer(this.scene, () => this.miroir!.dessiner(this.rendu, this.scene, cam, 0))
  }
  /** Le sol lisse d'une pièce : `x0, z0, x1, z1`. */
  cirer(zone?: readonly [number, number, number, number]) {
    if (zone) this.uniformes.uCire.value.set(...zone)
    else this.uniformes.uCire.value.set(0, 0, 0, 0)
  }
  /** Ce qui ne se voit pas dans les reflets (le sol, l'herbe, les bulles) : cela évite de le dessiner deux fois. */
  static cacherDuReflet(...objets: (Object3D | null | undefined)[]) {
    for (const o of objets) o?.traverse((e) => e.layers.set(SANS_REFLET))
  }

  /** Première aide à un appareil qui peine : le sol garde un reflet flou, calculé d'avance. */
  sansMiroir(oui = true) {
    this.terne = oui
  }
  private terne = false

  /** Appareil trop lent : on garde seulement la tache douce sous les pieds. */
  sansOmbresMobiles() {
    this.uniformes.uLumiere.value.z = 0
    this.sobre = this.terne = true
  }
  private sobre = false
  private remplie = false

  liberer() {
    this.reflets?.dispose()
    this.miroir?.liberer()
    this.ombres?.liberer()
    this.ombres = null
    this.volume.liberer()
    this.uniformes.uGrain.value.dispose()
  }
}
