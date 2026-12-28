import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SphericalHarmonics3, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three'

/*
 * Le ciel « en haute lumière » de chaque lieu, calculé par le code à la place d'une photo HDRI : le soleil y est des dizaines
 * de fois plus clair que le reste. Les objets brillants le reflètent (`imageReflets`), et il éclaire les objets mats de tous
 * les côtés, chacun de la bonne couleur (`eclairerParLeCiel`).
 */

export interface Reflets {
  haut: string
  horizon: string
  sol: string
  soleil: string
  /** Force de la tache de soleil (ou de lune). */
  eclat: number
  direction: Vector3
  /** Force des grandes fenêtres claires ; 0 dehors. */
  fenetres: number
}

export function imageReflets(rendu: WebGLRenderer, r: Reflets): WebGLRenderTarget {
  const matiere = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      haut: { value: new Color(r.haut) }, horizon: { value: new Color(r.horizon) }, sol: { value: new Color(r.sol) }, soleil: { value: new Color(r.soleil) },
      direction: { value: r.direction.clone().normalize() }, eclat: { value: r.eclat }, fenetres: { value: r.fenetres },
    },
    vertexShader: 'varying vec3 d;\nvoid main() {\n  d = position;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
    fragmentShader: `
      uniform vec3 haut, horizon, sol, soleil, direction;
      uniform float eclat, fenetres;
      varying vec3 d;
      float alea(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(alea(i), alea(i + vec2(1.0, 0.0)), f.x), mix(alea(i + vec2(0.0, 1.0)), alea(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec3 n = normalize(d);
        // L'air est plus épais à l'horizon : le ciel y pâlit, et se colore du côté du soleil.
        float air = exp(-max(n.y, 0.0) * 3.4);
        float s = max(0.0, dot(n, direction));
        vec3 c = mix(haut, horizon, air);
        c += soleil * (0.32 * pow(s, 3.0) * air + 0.2 * pow(s, 24.0)) * min(1.0, eclat * 0.12);
        if (fenetres <= 0.0 && n.y > 0.02) {
          // Des nuages : clairs du côté du soleil, gris dessous.
          vec2 p = n.xz / (n.y + 0.22) * 1.5;
          float nuage = bruit(p) * 0.55 + bruit(p * 2.3 + 4.0) * 0.28 + bruit(p * 5.1) * 0.17;
          float epais = smoothstep(0.48, 0.78, nuage) * smoothstep(0.02, 0.2, n.y);
          c = mix(c, mix(horizon * 0.8, soleil * (0.9 + 1.3 * pow(s, 4.0)), 0.45 + 0.4 * (nuage - 0.5)), epais * 0.75);
        }
        // Le disque du soleil, puis la ligne sombre des arbres et des maisons, et le sol.
        c += soleil * (pow(s, 90.0) * eclat + smoothstep(0.9985, 0.9995, s) * eclat * 5.0);
        float cime = 0.025 + 0.05 * bruit(vec2(atan(n.x, n.z) * 9.0, 1.0)) + 0.025 * bruit(vec2(atan(n.x, n.z) * 31.0, 5.0));
        c = mix(c, mix(sol, haut, 0.25) * 0.42, fenetres > 0.0 ? 0.0 : smoothstep(cime + 0.01, cime - 0.01, n.y));
        c = mix(c, sol * (0.75 + 0.25 * smoothstep(-0.9, -0.1, n.y)), smoothstep(0.01, -0.05, n.y));
        if (fenetres > 0.0) {
          // Dans une pièce : des murs clairs, plus sombres dans les angles, et trois grandes fenêtres au fond.
          float angle = max(abs(n.x), abs(n.z)) / length(n.xz);
          c = mix(c, mix(sol, horizon, 0.6) * (0.35 + 0.5 * angle), smoothstep(-0.1, 0.0, n.y) * 0.55);
          vec2 f = n.xy / max(0.001, -n.z);
          float battant = step(0.0, -n.z) * step(abs(f.x), 1.25) * step(0.16, f.y) * step(f.y, 0.95) * step(0.05, abs(fract(f.x * 1.2 + 0.5) - 0.5)) * step(0.02, abs(f.y - 0.62));
          c += mix(vec3(1.0), haut, 0.3 * f.y) * battant * fenetres * 1.5;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const scene = new Scene()
  const dome = new Mesh(new SphereGeometry(10, 32, 24), matiere)
  scene.add(dome)
  const pmrem = new PMREMGenerator(rendu)
  const image = pmrem.fromScene(scene, 0.02)
  pmrem.dispose()
  dome.geometry.dispose()
  matiere.dispose()
  return image
}

const NB = 512
/** La lumière que le ciel envoie de chaque côté : chaude vers le soleil, bleue à l'opposé, teintée par le sol en dessous. */
export function eclairerParLeCiel(sh: SphericalHarmonics3, r: Reflets, ciel: Color, sol: Color, force: number) {
  for (const c of sh.coefficients) c.set(0, 0, 0)
  const [d, c, vif, bord] = [new Vector3(), new Color(), new Color(r.soleil), new Color(r.horizon)]
  const soleil = r.direction.clone().normalize()
  const base: number[] = []
  let [somme, attendu] = [0, 0]
  for (let i = 0; i < NB; i++) {
    const y = 1 - ((i + 0.5) / NB) * 2
    const [a, l] = [i * 2.39996, Math.sqrt(1 - y * y)]
    d.set(Math.cos(a) * l, y, Math.sin(a) * l)
    c.copy(sol).lerp(ciel, Math.min(1, Math.max(0, y * 4 + 0.5)))
    attendu += c.r + c.g + c.b
    if (y > 0) c.lerp(bord, 0.4 * Math.exp(-y * 3.4))
    const s = Math.max(0, d.dot(soleil))
    c.lerp(vif, 0.55 * s * s).multiplyScalar(0.8 + 0.75 * s * s)
    somme += c.r + c.g + c.b
    SphericalHarmonics3.getBasisAt(d, base)
    for (let k = 0; k < 9; k++) {
      const q = sh.coefficients[k]
      q.set(q.x + c.r * base[k], q.y + c.g * base[k], q.z + c.b * base[k])
    }
  }
  // En tout, la même quantité de lumière qu'avant : seule sa direction change.
  sh.scale(((4 * Math.PI) / NB) * (attendu / somme) * force / Math.PI)
}
