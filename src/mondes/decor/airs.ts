import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three'
import type { Moment } from '../../app/moment'
import { SANS_REFLET } from '../../rendu/miroir'
import { alea } from './nature'

/*
 * Ce qui flotte dans l'air d'un monde : du pollen doré dans le soleil, quelques feuilles qui tombent en tournoyant,
 * des lucioles la nuit. Tout est calculé par la carte graphique, dans une boîte qui suit l'enfant.
 */

const [LARGE, HAUT, PROFOND] = [22, 6, 18]
const NOMBRE = 170
const AIRS: Record<Moment, { pollen: string; force: number; clin: number }> = {
  jour: { pollen: '#fff3cf', force: 0.62, clin: 0.25 },
  soir: { pollen: '#ffc98a', force: 0.75, clin: 0.4 },
  nuit: { pollen: '#d8ff8a', force: 1, clin: 1 },
}

export class Airs {
  readonly points: Points<BufferGeometry, ShaderMaterial>
  private u = { t: { value: 0 }, ou: { value: new Vector3() }, taille: { value: 1 }, pollen: { value: new Color() }, force: { value: 1 }, clin: { value: 0 }, nuit: { value: 0 } }

  /** `feuilles` : la part des grains qui sont des feuilles (0 au bord de la mer). */
  constructor(feuilles: number) {
    const [p, g] = [new Float32Array(NOMBRE * 3), new Float32Array(NOMBRE * 2)]
    for (let i = 0; i < NOMBRE; i++) {
      p.set([alea(i) * LARGE, alea(i + 200) * HAUT, alea(i + 400) * PROFOND], i * 3)
      g.set([i < NOMBRE * feuilles ? 1 : 0, alea(i + 600)], i * 2)
    }
    const f = new BufferGeometry()
    f.setAttribute('position', new BufferAttribute(p, 3))
    f.setAttribute('graine', new BufferAttribute(g, 2))
    this.points = new Points(f, new ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec2 graine; uniform float t; uniform vec3 ou; uniform float taille; uniform float clin; uniform float nuit;
        varying float vVie; varying vec2 vGraine; varying float vTour;
        void main() {
          vec3 boite = vec3(${LARGE}.0, ${HAUT}.0, ${PROFOND}.0);
          float g = graine.y * 6.2832;
          vec3 p = position;
          // Le pollen monte et dérive ; une feuille descend en se balançant.
          p += graine.x > 0.5 ? vec3(t * 0.35 + sin(t * 1.3 + g) * 0.5, -t * (0.34 + graine.y * 0.2), cos(t * 0.9 + g) * 0.4)
                              : vec3(t * 0.12 + sin(t * 0.4 + g) * 0.7, sin(t * 0.23 + g * 2.0) * 0.6, cos(t * 0.31 + g) * 0.6);
          p = mod(p - ou + boite * 0.5, boite) - boite * 0.5;
          vec3 bord = smoothstep(boite * 0.5, boite * 0.36, abs(p));
          p += ou; p.y = mod(p.y, boite.y);
          vVie = bord.x * bord.z * smoothstep(0.0, 0.4, p.y) * smoothstep(boite.y, boite.y - 1.2, p.y);
          vVie *= graine.x > 0.5 ? 1.0 - nuit : mix(1.0, smoothstep(0.1, 0.9, sin(t * (0.8 + graine.y) + g * 3.0)), clin);
          vGraine = graine;
          vTour = g + t * (1.2 + graine.y * 1.6);
          vec4 v = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          gl_PointSize = taille * (graine.x > 0.5 ? 0.17 : 0.05 + 0.045 * graine.y + nuit * 0.07) / -v.z;
        }`,
      fragmentShader: `uniform vec3 pollen; uniform float force; uniform float nuit;
        varying float vVie; varying vec2 vGraine; varying float vTour;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          vec3 c; float a;
          if (vGraine.x > 0.5) {
            // Une petite feuille vue de tous les côtés en tournant.
            q = mat2(cos(vTour), -sin(vTour), sin(vTour), cos(vTour)) * q;
            q.y /= 0.25 + 0.55 * abs(sin(vTour * 1.7));
            float bord = abs(q.y) - 0.95 * (1.0 - q.x * q.x);
            a = smoothstep(0.08, -0.08, bord) * 0.95;
            c = mix(vec3(0.44, 0.56, 0.16), vec3(0.86, 0.5, 0.14), fract(vGraine.y * 7.0)) * (0.75 + 0.35 * sin(vTour * 1.7)) * (1.0 - 0.25 * smoothstep(0.1, 0.0, abs(q.y)));
            c *= mix(1.0, 0.8, force - 0.62);
          } else {
            float r = length(q);
            a = (smoothstep(1.0, 0.0, r) * 0.5 + smoothstep(0.42, 0.1, r)) * force * (nuit > 0.5 ? 1.0 : 0.6);
            c = pollen;
          }
          gl_FragColor = vec4(c, clamp(a * vVie, 0.0, 1.0));
          #include <colorspace_fragment>
        }`,
    }))
    this.points.frustumCulled = false
    this.points.renderOrder = 5
    this.points.layers.set(SANS_REFLET)
    this.points.userData.sansOmbre = true
  }

  changerMoment(m: Moment) {
    const a = AIRS[m]
    this.u.pollen.value.set(a.pollen)
    this.u.force.value = a.force
    this.u.clin.value = a.clin
    this.u.nuit.value = m === 'nuit' ? 1 : 0
  }

  /** `points` : combien de points à l'écran pour une unité, à une unité de distance. */
  animer(dt: number, x: number, z: number, points: number) {
    this.u.t.value += dt
    this.u.ou.value.set(x, HAUT / 2, z)
    this.u.taille.value = points
  }
}
