import {
  DepthTexture,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type DirectionalLight,
  type IUniform,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three'

/*
 * La dernière main, commune à l'appartement, aux mondes et aux jeux en 3D. La scène est d'abord dessinée dans une image
 * à part, aux contours lissés ; puis, en quelques petits passages :
 *  1. « creux » (demi-taille) : l'ombre dans les recoins, et les rayons de lumière dans l'air ;
 *  2. « halo » (quart de taille et moins) : ce qui est très clair déborde un peu ;
 *  3. le dernier passage : flou de mouvement, contours, creux, rayons, halo, puis les couleurs (l'étalonnage).
 * Les scènes gardent leur propre passage au blanc (toneMapping) : les couleurs choisies ailleurs ne changent pas.
 */

/** L'étalonnage et la force de chaque effet. Tout est à 0 ou neutre par défaut. */
export interface Style {
  /** L'ombre dans les recoins, de 0 à 1, et jusqu'où elle cherche (en unités du monde). */
  creux: number
  rayonCreux: number
  /** La lumière qui déborde de ce qui brille. */
  halo: number
  /** Les rayons de lumière dans l'air : leur force, leur couleur. */
  rayons: number
  couleurRayons: [number, number, number]
  /** Le flou quand tout défile, de 0 à 1 (part de l'image pendant laquelle « l'obturateur » est ouvert). */
  flou: number
  contraste: number
  saturation: number
  /** Ce qu'on ajoute aux parties sombres, puis aux parties claires. */
  ombres: [number, number, number]
  clairs: [number, number, number]
  vignette: number
}
export const STYLE: Style = {
  creux: 0.75, rayonCreux: 0.45, halo: 0.3, rayons: 0, couleurRayons: [1, 0.93, 0.78], flou: 0.4,
  contraste: 0.2, saturation: 1.07, ombres: [-0.004, 0, 0.014], clairs: [0.006, 0.002, -0.004], vignette: 0.1,
}

/** Au-delà, l'image est un peu moins fine : sur les plus grands iPad, on ne voit pas la différence. */
const POINTS_MAX = 3.4e6

const SOMMETS = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const LIRE = `
precision highp float;
uniform sampler2D tProf;
uniform vec4 uCamera; // près, loin, puis l'ouverture en largeur et en hauteur
varying vec2 vUv;
float versFond(float d) { return uCamera.x * uCamera.y / (uCamera.y - d * (uCamera.y - uCamera.x)); }
vec3 vue(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uCamera.zw * z, -z); }
float hasard(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// La distance, rangée sur une échelle qui serre au loin : elle tient dans une seule couche de l'image.
float ranger(float z) { return clamp(log2(z + 1.0) * 0.1, 0.0, 1.0); }
`
/** Demi-taille. Rouge : la place laissée à la lumière. Vert : les rayons. Bleu : la distance. */
const CREUX = `
${LIRE}
#ifdef OMBRE
  precision highp sampler2DShadow;
  uniform sampler2DShadow tOmbre;
  uniform mat4 uOmbre;
  uniform mat4 uVersMonde;
  uniform vec3 uOeil;
  uniform vec2 uCouche; // hauteur où l'air commence à être visible, et sur quelle longueur il compte
#endif
uniform vec2 uPas;
uniform vec2 uCreux; // rayon, combien de points à l'écran pour une unité à une unité de distance
uniform vec3 uAstre; // où est le soleil à l'écran, et sa force
void main() {
  // Le milieu d'un point de la grande image, exactement : entre deux points, la carte graphique choisirait au hasard.
  vec2 ici = (floor(vUv / uPas - 0.25) + 0.5) * uPas;
  float d = texture2D(tProf, ici).r;
  float z = versFond(d);
  vec3 p = vue(ici, z);
  float grain = hasard(gl_FragCoord.xy);
  float place = 1.0;
  float large = uCreux.x * uCreux.y / z;
  if (d < 1.0 && large > 1.2) {
    // Le sens de la surface, pris du côté où elle continue vraiment.
    vec2 ex = vec2(uPas.x, 0.0), ey = vec2(0.0, uPas.y);
    float zd = versFond(texture2D(tProf, ici + ex).r), zg = versFond(texture2D(tProf, ici - ex).r);
    float zh = versFond(texture2D(tProf, ici + ey).r), zb = versFond(texture2D(tProf, ici - ey).r);
    vec3 dx = abs(zd - z) < abs(zg - z) ? vue(ici + ex, zd) - p : p - vue(ici - ex, zg);
    vec3 dy = abs(zh - z) < abs(zb - z) ? vue(ici + ey, zh) - p : p - vue(ici - ey, zb);
    vec3 n = normalize(cross(dx, dy));
    large = min(large, 46.0);
    float somme = 0.0;
    float r2 = uCreux.x * uCreux.x;
    for (int i = 0; i < 8; i++) {
      float k = (float(i) + 0.5 + grain * 0.5) / 8.5;
      float a = float(i) * 2.4 + grain * 6.2832;
      vec2 uv = (floor(ici / uPas + vec2(cos(a), sin(a)) * k * large * 0.5) + 0.5) * uPas;
      vec3 v = vue(uv, versFond(texture2D(tProf, uv).r)) - p;
      float vv = dot(v, v);
      float loin = max(0.0, 1.0 - vv / r2);
      somme += loin * loin * max(0.0, dot(v, n) / sqrt(vv + 0.0004) - 0.04 - 0.0006 * z);
    }
    place = clamp(1.0 - somme * 0.62, 0.0, 1.0);
  }
  float rayons = 0.0;
  #ifdef OMBRE
  {
    // On avance dans l'air, du haut jusqu'à la surface : à chaque pas, le soleil passe-t-il ?
    vec3 bout = (uVersMonde * vec4(p, 1.0)).xyz;
    vec3 sens = bout - uOeil;
    float debut = clamp((uCouche.x - uOeil.y) / min(-0.001, sens.y), 0.0, 1.0);
    if (sens.y > -0.001) debut = 0.0;
    vec3 a = uOeil + sens * debut;
    vec3 pas = (bout - a) / 10.0;
    float longueur = length(pas) * 10.0;
    if (longueur > uCouche.y * 3.0) { pas *= uCouche.y * 3.0 / longueur; longueur = uCouche.y * 3.0; }
    for (int i = 0; i < 10; i++) {
      vec3 q = (uOmbre * vec4(bout - pas * (float(i) + grain), 1.0)).xyz;
      vec2 dans = step(abs(q.xy - 0.5), vec2(0.5));
      rayons += mix(1.0, texture(tOmbre, vec3(q.xy, q.z - 0.002)), dans.x * dans.y); // hors de la carte : au soleil
    }
    rayons *= 0.1 * min(1.0, longueur / uCouche.y);
  }
  #endif
  #ifdef ASTRE
  if (uAstre.z > 0.0) {
    // Le soleil est dans l'image : sa lumière file entre les objets.
    vec2 vers = uAstre.xy - vUv;
    float reste = 1.0;
    for (int i = 0; i < 10; i++) {
      float k = (float(i) + grain) / 10.0;
      vec2 uv = vUv + vers * k;
      rayons += step(0.9999, texture2D(tProf, uv).r) * smoothstep(0.55, 0.0, length((uAstre.xy - uv) * vec2(uCamera.z / uCamera.w, 1.0)));
    }
    rayons = rayons * 0.1 * uAstre.z * smoothstep(1.1, 0.1, length(vers * vec2(uCamera.z / uCamera.w, 1.0)));
  }
  #endif
  gl_FragColor = vec4(place, rayons, ranger(z), 1.0);
}`
/** Lisse le grain du passage précédent, sans passer par-dessus les bords des objets. */
const LISSER = `
precision highp float;
uniform sampler2D tCreux;
uniform vec2 uPas;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tCreux, vUv);
  vec3 s = vec3(c.rg, 1.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    if (i == 0 && j == 0) continue;
    vec4 v = texture2D(tCreux, vUv + vec2(float(i), float(j)) * 1.5 * uPas);
    float w = max(0.0, 1.0 - abs(v.b - c.b) * 60.0);
    s += vec3(v.rg, 1.0) * w;
  }
  gl_FragColor = vec4(s.rg / s.b, c.b, 1.0);
}`
/** Garde ce qui est très clair, ou rapetisse, ou agrandit. */
const HALO = `
precision highp float;
uniform sampler2D tImage;
uniform vec2 uPas;
uniform float uSeuil;
varying vec2 vUv;
void main() {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) c += texture2D(tImage, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * 2.0 * uPas).rgb;
  c *= 0.25;
  if (uSeuil > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil, 1.0, l) * l; }
  gl_FragColor = vec4(c, 1.0);
}`
const DERNIER = `
${LIRE}
uniform sampler2D tImage;
uniform sampler2D tCreux;
uniform sampler2D tHalo;
uniform vec2 uPas;
uniform vec4 uForces; // creux, rayons, halo, flou
uniform vec3 uRayons;
uniform vec4 uCouleurs; // contraste, saturation, vignette
uniform vec3 uOmbres;
uniform vec3 uClairs;
uniform mat4 uAvant;
uniform mat4 uVersMonde;
uniform vec4 uNet; // ce qui reste net : un point et son rayon
uniform vec3 uNetForme; // un petit nombre étire cette zone dans un sens
uniform vec4 uVoile; // un arbre à demi effacé : ses feuilles ne font pas d'ombre
float clarte(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
/** Les contours : là où deux teintes se touchent en escalier, on les fond dans le sens du bord. */
vec3 contour(vec2 uv, vec3 c) {
  float no = clarte(texture2D(tImage, uv + vec2(-0.75, 0.75) * uPas).rgb), ne = clarte(texture2D(tImage, uv + vec2(0.75, 0.75) * uPas).rgb);
  float so = clarte(texture2D(tImage, uv + vec2(-0.75, -0.75) * uPas).rgb), se = clarte(texture2D(tImage, uv + vec2(0.75, -0.75) * uPas).rgb);
  float m = clarte(c);
  float bas = min(m, min(min(no, ne), min(so, se))), haut = max(m, max(max(no, ne), max(so, se)));
  if (haut - bas < max(0.05, haut * 0.13)) return c;
  vec2 sens = vec2((so + se) - (no + ne), (no + so) - (ne + se));
  float petit = 1.0 / (min(abs(sens.x), abs(sens.y)) + max((no + ne + so + se) * 0.03, 0.008));
  sens = clamp(sens * petit, -6.0, 6.0) * uPas;
  vec3 a = 0.5 * (texture2D(tImage, uv - sens * 0.1667).rgb + texture2D(tImage, uv + sens * 0.1667).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tImage, uv - sens * 0.5).rgb + texture2D(tImage, uv + sens * 0.5).rgb);
  float l = clarte(b);
  return l < bas || l > haut ? a : b;
}
void main() {
  vec3 c = texture2D(tImage, vUv).rgb;
  float grain = hasard(gl_FragCoord.xy);
  bool file = false;
  #ifdef COMPLET
  float d = texture2D(tProf, vUv).r;
  float z = versFond(d);
  vec4 monde = uVersMonde * vec4(vue(vUv, min(z, 400.0)), 1.0);
  if (uForces.w > 0.0) {
    vec4 q = uAvant * monde;
    vec2 v = (vUv - (q.xy / q.w * 0.5 + 0.5)) * uForces.w;
    v *= smoothstep(uNet.w, uNet.w * 2.0, length((monde.xyz - uNet.xyz) * uNetForme));
    float l = length(v / uPas);
    if (l > 1.0) {
      file = true;
      v *= min(1.0, 26.0 / l);
      float n = 1.0;
      for (int i = 0; i < 6; i++) {
        vec2 uv = vUv + v * ((float(i) + grain) / 6.0 - 0.5);
        // Ce qui est devant ne bave pas sur le fond.
        float w = step(z * 0.82, versFond(texture2D(tProf, uv).r));
        c += texture2D(tImage, uv).rgb * w;
        n += w;
      }
      c /= n;
    }
  }
  if (!file) c = contour(vUv, c);
  {
    float b = ranger(z);
    vec3 s = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec3 v = texture2D(tCreux, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * 2.0 * uPas).rgb;
      float w = max(0.002, 1.0 - abs(v.b - b) * 50.0);
      s += vec3(v.rg * w, w);
    }
    s.rg /= s.b;
    // Une surface en pleine lumière garde son éclat ; l'ombre des creux est un peu chaude, jamais noire.
    float creux = (1.0 - s.r) * uForces.x * (1.0 - 0.45 * smoothstep(0.7, 1.0, clarte(c))) * smoothstep(uVoile.w, uVoile.w + 0.5, distance(monde.xyz, uVoile.xyz));
    c *= 1.0 - creux * vec3(0.86, 0.95, 1.0);
    c += uRayons * s.g * uForces.y * (1.0 - c);
  }
  #endif
  c += texture2D(tHalo, vUv).rgb * uForces.z * (1.0 - c * 0.7);
  float l = clarte(c);
  c = mix(vec3(l), c, uCouleurs.y);
  c = clamp(c, 0.0, 1.0);
  c = mix(c, c * c * (3.0 - 2.0 * c), uCouleurs.x);
  c += uOmbres * (1.0 - l) * (1.0 - l) + uClairs * l * l;
  vec2 bord = vUv - 0.5;
  c *= 1.0 - uCouleurs.z * smoothstep(0.12, 0.62, dot(bord, bord) * 1.4);
  // Un grain invisible : les grands dégradés du ciel ne font plus de marches.
  gl_FragColor = vec4(c + (grain - 0.5) / 255.0, 1.0);
}`

const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
const carre = new PlaneGeometry(2, 2)
let possible: boolean | null = null

export class Finition {
  /** L'appareil sait-il le faire ? Sinon la scène est dessinée directement, comme avant. */
  static possible(): boolean {
    if (possible !== null) return possible
    const gl = document.createElement('canvas').getContext('webgl2')
    possible = !!gl && gl.getParameter(gl.MAX_SAMPLES) >= 4
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return possible
  }

  style: Style = { ...STYLE }
  /** Ce qui reste net pendant le flou de mouvement : un point du monde, et le rayon autour. */
  readonly net = new Vector4(0, 0, 0, 1)
  /** Étire la zone nette : 0,05 en z, elle couvre toute la longueur de la route. */
  readonly netForme = new Vector3(1, 1, 1)
  /** Un feuillage à demi transparent (centre, rayon) : pas d'ombre dans ses creux, elle le rendrait opaque. */
  readonly voile = new Vector4(0, -99, 0, 0)
  /** De combien le décor a glissé depuis l'image d'avant, quand c'est lui qui avance et pas la caméra. */
  readonly glisse = new Vector3()
  /** L'ombre du soleil, pour voir ses rayons dans l'air ; `couche` : hauteur du haut de l'air éclairé, et sa longueur. */
  soleil: DirectionalLight | null = null
  readonly couche = new Vector2(3, 5)
  /** Un soleil visible dans le ciel : où il est dans le monde. */
  astre: Vector3 | null = null

  private rendu: WebGLRenderer
  readonly image: WebGLRenderTarget
  private demi = [0, 1].map(() => new WebGLRenderTarget(1, 1, { depthBuffer: false }))
  private halos = [0, 1, 2].map(() => new WebGLRenderTarget(1, 1, { depthBuffer: false }))
  private quad = new Mesh(carre)
  private passages: Record<'creux' | 'brume' | 'contreJour' | 'lisser' | 'halo' | 'dernier' | 'leger', ShaderMaterial>
  private taille = new Vector2()
  /** Il ne reste que les contours, le halo et les couleurs. */
  leger = false
  private avant = new Matrix4()
  private derniere = new Matrix4()
  private deplace = new Matrix4()
  private vec = new Vector3()
  private pret = false

  constructor(rendu: WebGLRenderer) {
    this.rendu = rendu
    this.image = new WebGLRenderTarget(1, 1, { samples: 4, type: UnsignedByteType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter })
    this.image.texture.colorSpace = SRGBColorSpace
    this.image.texture.internalFormat = 'RGBA8' // lue telle quelle, sans conversion
    // Comme sur l'écran : chaque matière fait elle-même son passage au blanc et ses couleurs finales.
    ;(this.image as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
    const p = new DepthTexture(1, 1, UnsignedIntType)
    p.minFilter = p.magFilter = NearestFilter
    this.image.depthTexture = p
    const u = <T>(value: T): IUniform<T> => ({ value })
    const commun = { tProf: u(p), uCamera: u(new Vector4()) }
    const m = (fragmentShader: string, uniforms: Record<string, IUniform>, defines: Record<string, string> = {}) =>
      new ShaderMaterial({ vertexShader: SOMMETS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false })
    const versMonde = u(new Matrix4())
    // Chaque réglage a sa matière, prête dès l'ouverture : en changer ne fige jamais l'image.
    const uCreux = { ...commun, tOmbre: u(null), uOmbre: u(new Matrix4()), uVersMonde: versMonde, uOeil: u(new Vector3()), uCouche: u(this.couche), uPas: u(new Vector2()), uCreux: u(new Vector2()), uAstre: u(new Vector3()) }
    const uDernier = {
      ...commun, tImage: u(this.image.texture), tCreux: u(this.demi[1].texture), tHalo: u(this.halos[0].texture), uPas: u(new Vector2()), uForces: u(new Vector4()), uRayons: u(new Vector3()),
      uCouleurs: u(new Vector4()), uOmbres: u(new Vector3()), uClairs: u(new Vector3()), uAvant: u(this.avant), uVersMonde: versMonde, uNet: u(this.net), uNetForme: u(this.netForme), uVoile: u(this.voile),
    }
    this.passages = {
      creux: m(CREUX, uCreux),
      brume: m(CREUX, uCreux, { OMBRE: '' }),
      contreJour: m(CREUX, uCreux, { ASTRE: '' }),
      lisser: m(LISSER, { tCreux: u(this.demi[0].texture), uPas: u(new Vector2()) }),
      halo: m(HALO, { tImage: u(null), uPas: u(new Vector2()), uSeuil: u(0) }),
      dernier: m(DERNIER, uDernier, { COMPLET: '' }),
      leger: m(DERNIER, uDernier),
    }
    this.quad.frustumCulled = false
  }

  /** La finesse à ne pas dépasser pour une surface de `l` sur `h`. */
  static finesse(voulue: number, l: number, h: number) {
    return Math.min(voulue, Math.max(1, Math.sqrt(POINTS_MAX / Math.max(1, l * h))))
  }

  /** L'appareil peine : on garde les contours lissés, le halo et les couleurs. */
  alleger() {
    this.leger = true
  }

  /** Tous les effets reviennent. */
  retablir() {
    this.leger = this.pret = false
  }

  /** Chaque passage fait une fois, avec tous ses réglages : plus rien à fabriquer ensuite. À appeler une fois la scène dessinée dans `image`. */
  preparer(cam: PerspectiveCamera) {
    const { leger, astre, soleil } = this
    const { rayons } = this.style
    this.leger = false
    if (soleil) {
      this.style.rayons = rayons || 0.1
      this.finir(cam)
      this.soleil = null
    }
    if (astre) {
      this.style.rayons = rayons || 0.1
      this.finir(cam)
    }
    this.style.rayons = 0
    this.finir(cam)
    this.leger = true
    this.finir(cam)
    Object.assign(this, { leger, soleil })
    this.style.rayons = rayons
    this.pret = false
  }

  /** Après un saut de caméra (changement de lieu) : pas de flou sur cette image. */
  couper() {
    this.pret = false
  }

  dimensionner() {
    const t = this.rendu.getDrawingBufferSize(this.vec2)
    if (t.equals(this.taille)) return
    this.taille.copy(t)
    const { x, y } = t
    this.image.setSize(x, y)
    const part = (r: WebGLRenderTarget, k: number) => r.setSize(Math.max(1, Math.ceil(x / k)), Math.max(1, Math.ceil(y / k)))
    for (const r of this.demi) part(r, 2)
    this.halos.forEach((r, i) => part(r, 4 << i))
  }
  private vec2 = new Vector2()

  private passer(m: ShaderMaterial, vers: WebGLRenderTarget | null) {
    this.quad.material = m
    this.rendu.setRenderTarget(vers)
    this.rendu.render(this.quad, camera)
  }

  afficher(scene: Scene, cam: PerspectiveCamera) {
    this.dimensionner()
    this.rendu.setRenderTarget(this.image)
    this.rendu.render(scene, cam)
    this.finir(cam)
  }

  private finir(cam: PerspectiveCamera) {
    const { rendu, style: s, taille: t } = this
    const p = this.passages

    // Rien de ce qui suit n'a d'ombre à calculer.
    const [attente, auto] = [rendu.shadowMap.needsUpdate, rendu.shadowMap.autoUpdate]
    rendu.shadowMap.autoUpdate = rendu.shadowMap.needsUpdate = false

    const e = cam.projectionMatrix.elements
    p.creux.uniforms.uCamera.value.set(cam.near, cam.far, 1 / e[0], 1 / e[5])
    p.creux.uniforms.uVersMonde.value.copy(cam.matrixWorld)
    const f = p.dernier.uniforms
    if (!this.leger) {
      const u = p.creux.uniforms
      const ombre = s.rayons > 0 ? (this.soleil?.shadow.map?.depthTexture ?? null) : null
      const c = ombre ? p.brume : this.astre && s.rayons > 0 ? p.contreJour : p.creux
      if (ombre) {
        u.tOmbre.value = ombre
        u.uOmbre.value.copy(this.soleil!.shadow.matrix)
        u.uOeil.value.setFromMatrixPosition(cam.matrixWorld)
      }
      if (this.astre) {
        const v = this.vec.copy(this.astre).applyMatrix4(cam.matrixWorldInverse)
        const devant = v.z < 0
        v.applyMatrix4(cam.projectionMatrix)
        const loin = Math.max(Math.abs(v.x), Math.abs(v.y))
        u.uAstre.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, devant ? Math.max(0, Math.min(1, (1.7 - loin) / 0.7)) : 0)
      }
      u.uPas.value.set(1 / t.x, 1 / t.y)
      u.uCreux.value.set(s.rayonCreux, t.y * 0.5 * e[5])
      this.passer(c, this.demi[0])
      p.lisser.uniforms.uPas.value.set(1 / this.demi[0].width, 1 / this.demi[0].height)
      this.passer(p.lisser, this.demi[1])

      // D'où venait chaque point de l'image ?
      f.uForces.value.w = this.pret ? s.flou : 0
      this.deplace.makeTranslation(-this.glisse.x, -this.glisse.y, -this.glisse.z)
      this.avant.copy(this.derniere).multiply(this.deplace)
      this.derniere.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      this.pret = true
    }

    const [h0, h1, h2] = this.halos
    const halo = (de: WebGLRenderTarget, vers: WebGLRenderTarget, seuil = 0) => {
      const u = p.halo.uniforms
      u.tImage.value = de.texture
      u.uPas.value.set(1 / de.width, 1 / de.height)
      u.uSeuil.value = seuil
      this.passer(p.halo, vers)
    }
    if (s.halo > 0) {
      halo(this.image, h0, 0.9)
      halo(h0, h1)
      halo(h1, h2)
      halo(h2, h1)
      halo(h1, h0)
    }

    f.uPas.value.set(1 / t.x, 1 / t.y)
    f.uForces.value.set(s.creux, s.rayons, s.halo, f.uForces.value.w)
    f.uRayons.value.set(...s.couleurRayons)
    f.uCouleurs.value.set(s.contraste, s.saturation, s.vignette, 0)
    f.uOmbres.value.set(...s.ombres)
    f.uClairs.value.set(...s.clairs)
    this.passer(this.leger ? p.leger : p.dernier, null)
    rendu.shadowMap.needsUpdate = attente
    rendu.shadowMap.autoUpdate = auto
  }

  liberer() {
    for (const r of [this.image, ...this.demi, ...this.halos]) r.dispose()
    this.image.depthTexture?.dispose()
    for (const m of Object.values(this.passages)) m.dispose()
  }
}
