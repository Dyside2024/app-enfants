import { emoji } from './dessin'

/*
 * Les voitures du garage (jeu de course). Chacune est dessinée à la main sur le canvas,
 * vue de côté, roulant vers la droite, avec l'animal de l'enfant au volant.
 * `t` = taille de la voiture (px) ; le centre est en (0, 0) et les roues touchent le sol vers y = 0,35 t.
 */

export type TypeVoiture = 'course' | 'formule' | 'jeep' | 'coccinelle' | 'camion' | 'bus'

export interface ModeleVoiture {
  id: TypeVoiture
  nom: string
  /** Ce que la voix dit quand on la choisit. */
  dit: string
}

export const MODELES: ModeleVoiture[] = [
  { id: 'course', nom: 'Voiture de course', dit: 'La voiture de course !' },
  { id: 'formule', nom: 'Formule 1', dit: 'La formule un !' },
  { id: 'jeep', nom: 'Le 4x4', dit: 'Le quatre-quatre !' },
  { id: 'coccinelle', nom: 'La petite ronde', dit: 'La petite voiture ronde !' },
  { id: 'camion', nom: 'Camion de pompiers', dit: 'Le camion de pompiers !' },
  { id: 'bus', nom: 'Le bus', dit: 'Le bus !' },
]

export const COULEURS_VOITURE = [
  '#e74c3c', // rouge
  '#f39c12', // orange
  '#f5c518', // jaune
  '#2fb380', // vert
  '#3a8ee6', // bleu
  '#8e6cef', // violet
  '#f06aa8', // rose
  '#2d2a3e', // noir
  '#f4f4f4', // blanc
  '#a7b1bd', // gris
]

type Ctx = CanvasRenderingContext2D

function roue(ctx: Ctx, x: number, y: number, r: number, tour: number, t: number) {
  ctx.fillStyle = '#2b2b2b'
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#bbb'
  ctx.beginPath()
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#555'
  ctx.lineWidth = Math.max(1.5, t * 0.02)
  ctx.beginPath()
  for (let k = 0; k < 2; k++) {
    const a = tour + (k * Math.PI) / 2
    ctx.moveTo(x - Math.cos(a) * r * 0.45, y - Math.sin(a) * r * 0.45)
    ctx.lineTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45)
  }
  ctx.stroke()
}

function contour(ctx: Ctx, couleur: string, t: number) {
  ctx.fillStyle = couleur
  ctx.strokeStyle = '#0005'
  ctx.lineWidth = Math.max(2, t * 0.03)
  ctx.fill()
  ctx.stroke()
}

function vitre(ctx: Ctx, x: number, y: number, l: number, h: number, r = 0) {
  ctx.fillStyle = '#bfe6ffcc'
  ctx.beginPath()
  ctx.roundRect(x, y, l, h, r)
  ctx.fill()
}

function phare(ctx: Ctx, x: number, y: number, t: number) {
  ctx.fillStyle = '#ffe680'
  ctx.beginPath()
  ctx.arc(x, y, t * 0.05, 0, Math.PI * 2)
  ctx.fill()
}

/** Dessine la voiture choisie en (x, y). */
export function dessinerVoiture(
  ctx: Ctx,
  type: TypeVoiture,
  x: number,
  y: number,
  t: number,
  couleur: string,
  pilote: string,
  tour: number,
) {
  ctx.save()
  ctx.translate(x, y)
  // Ombre
  ctx.fillStyle = '#0003'
  ctx.beginPath()
  ctx.ellipse(0, t * 0.34, t * 0.78, t * 0.07, 0, 0, Math.PI * 2)
  ctx.fill()

  switch (type) {
    case 'formule': {
      // Aileron arrière
      ctx.fillStyle = '#2d2a3e'
      ctx.fillRect(-t * 0.74, -t * 0.2, t * 0.08, t * 0.3)
      ctx.beginPath()
      ctx.roundRect(-t * 0.86, -t * 0.26, t * 0.3, t * 0.08, t * 0.02)
      contour(ctx, couleur, t)
      emoji(ctx, pilote, -t * 0.12, -t * 0.08, t * 0.34, true)
      // Corps long et bas, nez pointu
      ctx.beginPath()
      ctx.moveTo(-t * 0.72, t * 0.2)
      ctx.lineTo(-t * 0.72, 0)
      ctx.lineTo(-t * 0.3, -t * 0.02)
      ctx.quadraticCurveTo(-t * 0.12, t * 0.04, t * 0.05, 0)
      ctx.lineTo(t * 0.82, t * 0.12)
      ctx.lineTo(t * 0.82, t * 0.2)
      ctx.closePath()
      contour(ctx, couleur, t)
      // Aileron avant et numéro
      ctx.fillStyle = '#2d2a3e'
      ctx.fillRect(t * 0.6, t * 0.18, t * 0.3, t * 0.05)
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(t * 0.3, t * 0.1, t * 0.07, 0, Math.PI * 2)
      ctx.fill()
      roue(ctx, -t * 0.5, t * 0.2, t * 0.16, tour, t)
      roue(ctx, t * 0.52, t * 0.22, t * 0.13, tour, t)
      break
    }
    case 'jeep': {
      // Roue de secours à l'arrière
      roue(ctx, -t * 0.78, 0, t * 0.13, 0, t)
      emoji(ctx, pilote, -t * 0.05, -t * 0.32, t * 0.36, true)
      // Arceau
      ctx.strokeStyle = '#2d2a3e'
      ctx.lineWidth = Math.max(3, t * 0.04)
      ctx.beginPath()
      ctx.moveTo(-t * 0.35, -t * 0.08)
      ctx.lineTo(-t * 0.35, -t * 0.42)
      ctx.lineTo(t * 0.2, -t * 0.42)
      ctx.lineTo(t * 0.3, -t * 0.08)
      ctx.stroke()
      // Carrosserie haute et carrée
      ctx.beginPath()
      ctx.roundRect(-t * 0.68, -t * 0.1, t * 1.4, t * 0.3, t * 0.05)
      contour(ctx, couleur, t)
      ctx.fillStyle = '#0002'
      ctx.fillRect(-t * 0.68, t * 0.12, t * 1.4, t * 0.06)
      phare(ctx, t * 0.66, -t * 0.02, t)
      roue(ctx, -t * 0.42, t * 0.2, t * 0.2, tour, t)
      roue(ctx, t * 0.44, t * 0.2, t * 0.2, tour, t)
      break
    }
    case 'coccinelle': {
      // Grosse bulle arrondie
      ctx.beginPath()
      ctx.moveTo(-t * 0.68, t * 0.2)
      ctx.bezierCurveTo(-t * 0.72, -t * 0.25, -t * 0.4, -t * 0.42, 0, -t * 0.42)
      ctx.bezierCurveTo(t * 0.35, -t * 0.42, t * 0.5, -t * 0.15, t * 0.7, 0)
      ctx.quadraticCurveTo(t * 0.78, t * 0.1, t * 0.72, t * 0.2)
      ctx.closePath()
      contour(ctx, couleur, t)
      // Fenêtres rondes (l'animal se voit à travers)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(t * 0.02, -t * 0.2, t * 0.24, t * 0.15, 0, 0, Math.PI * 2)
      ctx.clip()
      vitre(ctx, -t * 0.3, -t * 0.4, t * 0.6, t * 0.4)
      emoji(ctx, pilote, 0, -t * 0.2, t * 0.34, true)
      ctx.restore()
      ctx.strokeStyle = '#0004'
      ctx.lineWidth = Math.max(2, t * 0.02)
      ctx.beginPath()
      ctx.ellipse(t * 0.02, -t * 0.2, t * 0.24, t * 0.15, 0, 0, Math.PI * 2)
      ctx.stroke()
      // Pois blancs
      ctx.fillStyle = '#ffffff88'
      for (const [px, py] of [[-t * 0.45, -t * 0.02], [t * 0.4, 0], [-t * 0.2, t * 0.08]]) {
        ctx.beginPath()
        ctx.arc(px, py, t * 0.05, 0, Math.PI * 2)
        ctx.fill()
      }
      phare(ctx, t * 0.66, t * 0.06, t)
      roue(ctx, -t * 0.42, t * 0.2, t * 0.15, tour, t)
      roue(ctx, t * 0.42, t * 0.2, t * 0.15, tour, t)
      break
    }
    case 'camion': {
      // Benne longue avec l'échelle
      ctx.beginPath()
      ctx.roundRect(-t * 0.82, -t * 0.16, t * 1.05, t * 0.36, t * 0.03)
      contour(ctx, couleur, t)
      ctx.strokeStyle = '#ddd'
      ctx.lineWidth = Math.max(2, t * 0.025)
      ctx.beginPath()
      ctx.moveTo(-t * 0.85, -t * 0.22)
      ctx.lineTo(t * 0.15, -t * 0.22)
      ctx.moveTo(-t * 0.85, -t * 0.3)
      ctx.lineTo(t * 0.15, -t * 0.3)
      for (let k = 0; k <= 8; k++) {
        ctx.moveTo(-t * 0.85 + k * t * 0.125, -t * 0.3)
        ctx.lineTo(-t * 0.85 + k * t * 0.125, -t * 0.22)
      }
      ctx.stroke()
      // Cabine
      ctx.beginPath()
      ctx.moveTo(t * 0.2, t * 0.2)
      ctx.lineTo(t * 0.2, -t * 0.34)
      ctx.lineTo(t * 0.55, -t * 0.34)
      ctx.lineTo(t * 0.8, -t * 0.02)
      ctx.lineTo(t * 0.8, t * 0.2)
      ctx.closePath()
      contour(ctx, couleur, t)
      vitre(ctx, t * 0.28, -t * 0.28, t * 0.3, t * 0.2, t * 0.03)
      emoji(ctx, pilote, t * 0.42, -t * 0.18, t * 0.26, true)
      // Gyrophare
      ctx.fillStyle = '#3a8ee6'
      ctx.beginPath()
      ctx.roundRect(t * 0.3, -t * 0.42, t * 0.12, t * 0.08, t * 0.02)
      ctx.fill()
      ctx.fillStyle = '#ffffffaa'
      ctx.fillRect(-t * 0.8, t * 0.04, t * 1.58, t * 0.04)
      phare(ctx, t * 0.76, t * 0.06, t)
      roue(ctx, -t * 0.55, t * 0.2, t * 0.15, tour, t)
      roue(ctx, -t * 0.22, t * 0.2, t * 0.15, tour, t)
      roue(ctx, t * 0.55, t * 0.2, t * 0.15, tour, t)
      break
    }
    case 'bus': {
      ctx.beginPath()
      ctx.roundRect(-t * 0.85, -t * 0.4, t * 1.65, t * 0.6, t * 0.1)
      contour(ctx, couleur, t)
      // Fenêtres en rang, le conducteur devant
      for (let k = 0; k < 4; k++) vitre(ctx, -t * 0.75 + k * t * 0.3, -t * 0.32, t * 0.24, t * 0.2, t * 0.03)
      vitre(ctx, t * 0.48, -t * 0.32, t * 0.26, t * 0.24, t * 0.03)
      emoji(ctx, pilote, t * 0.6, -t * 0.2, t * 0.24, true)
      ctx.fillStyle = '#ffffffaa'
      ctx.fillRect(-t * 0.85, -t * 0.04, t * 1.65, t * 0.05)
      phare(ctx, t * 0.74, t * 0.1, t)
      roue(ctx, -t * 0.5, t * 0.2, t * 0.15, tour, t)
      roue(ctx, t * 0.48, t * 0.2, t * 0.15, tour, t)
      break
    }
    default: {
      // La voiture de course d'origine
      emoji(ctx, pilote, -t * 0.05, -t * 0.22, t * 0.42, true)
      ctx.beginPath()
      ctx.moveTo(-t * 0.72, t * 0.2)
      ctx.lineTo(-t * 0.72, -t * 0.02)
      ctx.quadraticCurveTo(-t * 0.7, -t * 0.12, -t * 0.5, -t * 0.12)
      ctx.lineTo(t * 0.15, -t * 0.12)
      ctx.quadraticCurveTo(t * 0.4, -t * 0.1, t * 0.7, t * 0.02)
      ctx.quadraticCurveTo(t * 0.78, t * 0.08, t * 0.75, t * 0.2)
      ctx.closePath()
      contour(ctx, couleur, t)
      ctx.fillStyle = '#ffffffaa'
      ctx.fillRect(-t * 0.6, t * 0.02, t * 1.2, t * 0.05)
      phare(ctx, t * 0.66, t * 0.06, t)
      roue(ctx, -t * 0.45, t * 0.2, t * 0.15, tour, t)
      roue(ctx, t * 0.45, t * 0.2, t * 0.15, tour, t)
    }
  }
  ctx.restore()
}
