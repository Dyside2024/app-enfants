import { BufferAttribute, BufferGeometry, LineSegments, Points, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { Meteo } from '../app/meteo'
import type { Moment } from '../app/moment'
import { SANS_REFLET } from './miroir'

/*
 * La pluie ou la neige qui tombe. Un seul objet, tout petit, animé par la carte graphique dans une boîte qui suit l'enfant :
 * elle remplace le pollen et les feuilles (`Airs`), elle ne s'y ajoute pas.
 */

/** Un endroit à l'abri ou balayé : ni pluie ni neige au-dessous de `haut`. */
export interface Abri {
  zone: readonly [x0: number, z0: number, x1: number, z1: number]
  haut: number
}

const TEINTES: Record<Moment, [number, number, number]> = { jour: [1, 1, 1], soir: [1, 0.88, 0.88], nuit: [0.72, 0.78, 1] }
const alea = (i: number) => {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}

export class Averse {
  readonly objet: Points<BufferGeometry, ShaderMaterial> | LineSegments<BufferGeometry, ShaderMaterial>
  private u = { t: { value: 0 }, ou: { value: new Vector3() }, taille: { value: 1 }, teinte: { value: new Vector3(1, 1, 1) }, uAbris: { value: [] as Vector4[] }, uAbriHaut: { value: [] as number[] } }
  private haut: number

  /** `boite` : la taille de l'endroit où ça tombe, en unités du monde. */
  constructor(meteo: Exclude<Meteo, 'soleil'>, abris: Abri[] = [], boite: [number, number, number] = [24, 9, 20]) {
    this.haut = boite[1]
    const neige = meteo === 'neige'
    const [nombre, bouts] = neige ? [560, 1] : [520, 2]
    const [p, g] = [new Float32Array(nombre * bouts * 3), new Float32Array(nombre * bouts * 2)]
    for (let i = 0; i < nombre; i++)
      for (let b = 0; b < bouts; b++) {
        p.set([alea(i) * boite[0], alea(i + 2000) * boite[1], alea(i + 4000) * boite[2]], (i * bouts + b) * 3)
        g.set([b, alea(i + 6000)], (i * bouts + b) * 2)
      }
    const f = new BufferGeometry()
    f.setAttribute('position', new BufferAttribute(p, 3))
    f.setAttribute('graine', new BufferAttribute(g, 2))
    this.u.uAbris.value = abris.map((a) => new Vector4(...a.zone))
    this.u.uAbriHaut.value = abris.map((a) => a.haut)
    const matiere = new ShaderMaterial({
      uniforms: this.u,
      defines: { ABRIS: abris.length, ...(neige ? { FLOCON: '' } : {}) },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec2 graine; uniform float t; uniform vec3 ou; uniform float taille;
        #if ABRIS > 0
          uniform vec4 uAbris[ABRIS]; uniform float uAbriHaut[ABRIS];
        #endif
        varying float vVie;
        void main() {
          vec3 boite = vec3(${boite.map((x) => x.toFixed(1)).join(', ')});
          float g = graine.y * 6.2832;
          vec3 p = position;
          #ifdef FLOCON
            // Un flocon descend lentement en se balançant.
            p += vec3(t * 0.3 + sin(t * 0.9 + g) * 0.4, -t * (0.75 + graine.y * 0.55), cos(t * 0.7 + g * 2.0) * 0.35);
          #else
            p += vec3(-t * 1.3, -t * (10.0 + graine.y * 3.0), 0.0);
          #endif
          p = mod(p - ou + boite * 0.5, boite) - boite * 0.5;
          vec2 bord = smoothstep(boite.xz * 0.5, boite.xz * 0.38, abs(p.xz));
          p += ou;
          vVie = bord.x * bord.y * smoothstep(0.0, 0.25, p.y) * smoothstep(boite.y, boite.y - 1.5, p.y);
          #if ABRIS > 0
            for (int i = 0; i < ABRIS; i++) {
              vec4 a = uAbris[i];
              if (p.x > a.x && p.z > a.y && p.x < a.z && p.z < a.w && p.y < uAbriHaut[i]) vVie = 0.0;
            }
          #endif
          #ifndef FLOCON
            p += graine.x * vec3(0.05, 0.4, 0.0); // le trait de la goutte
            vVie *= 1.0 - graine.x * 0.8;
          #endif
          vec4 v = modelViewMatrix * vec4(p, 1.0); // l'objet monte avec l'enfant sur une piste de ski
          gl_Position = projectionMatrix * v;
          gl_PointSize = taille * (0.07 + 0.07 * graine.y) / -v.z;
        }`,
      fragmentShader: `uniform vec3 teinte; varying float vVie;
        void main() {
          #ifdef FLOCON
            float a = smoothstep(1.0, 0.35, length(gl_PointCoord * 2.0 - 1.0)) * 0.95;
            vec3 c = vec3(1.0);
          #else
            float a = 0.5;
            vec3 c = vec3(0.82, 0.9, 1.0);
          #endif
          gl_FragColor = vec4(c * teinte, a * vVie);
          if (gl_FragColor.a < 0.01) discard;
          #include <colorspace_fragment>
        }`,
    })
    this.objet = neige ? new Points(f, matiere) : new LineSegments(f, matiere)
    this.objet.frustumCulled = false
    this.objet.renderOrder = 5
    this.objet.layers.set(SANS_REFLET)
    this.objet.userData.sansOmbre = true
  }

  changerMoment(m: Moment) {
    this.u.teinte.value.set(...TEINTES[m])
  }

  /** `points` : combien de points à l'écran pour une unité, à une unité de distance. */
  animer(dt: number, x: number, z: number, points: number) {
    this.u.t.value += dt
    this.u.ou.value.set(x, this.haut / 2, z)
    this.u.taille.value = points
  }

  /** L'appareil peine : deux fois moins. */
  alleger() {
    this.objet.geometry.setDrawRange(0, 280)
  }
}
