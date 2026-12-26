import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three'

/* Ce que les objets brillants reflètent : le ciel du moment, le sol, le soleil, et les fenêtres quand on est dedans. */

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
      void main() {
        vec3 n = normalize(d);
        vec3 c = mix(horizon, haut, smoothstep(0.0, 0.65, n.y));
        c = mix(c, sol, smoothstep(0.03, -0.12, n.y));
        float s = max(0.0, dot(n, direction));
        c += soleil * (pow(s, 90.0) * eclat + pow(s, 6.0) * eclat * 0.035);
        // Trois grandes fenêtres au fond, une verrière au-dessus.
        vec2 f = n.xy / max(0.001, -n.z);
        float battant = step(0.0, -n.z) * step(abs(f.x), 1.25) * step(0.16, f.y) * step(f.y, 0.95) * step(0.05, abs(fract(f.x * 1.2 + 0.5) - 0.5));
        c += vec3(1.0, 0.98, 0.94) * battant * fenetres;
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
