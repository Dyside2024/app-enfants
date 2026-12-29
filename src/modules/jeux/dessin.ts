/** Outils de dessin communs aux jeux animés (Sauts, Course, Blocs, Fusée) : une boucle d'animation sur un canvas, et des emojis. */

import { Rythme } from '../../rendu/rythme'

/**
 * Lance l'animation d'un canvas : `etape` est appelée à chaque image avec le temps écoulé (en secondes)
 * et la taille du canvas en pixels « CSS ». Le canvas suit la taille de son parent (rotation de l'iPad comprise).
 * `pret` : tant que le décor en 3D se prépare, le temps ne passe pas dans le jeu.
 * `calme` : rien ne file à l'écran ; sans toucher, 30 images par seconde suffisent.
 * Renvoie la fonction qui arrête tout.
 */
export function demarrerBoucle(
  canvas: HTMLCanvasElement,
  etape: (dt: number, ctx: CanvasRenderingContext2D, largeur: number, hauteur: number) => void,
  pret: () => boolean = () => true,
  calme = false,
): () => void {
  const ctx = canvas.getContext('2d')!
  let largeur = 0
  let hauteur = 0
  const ajuster = () => {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    largeur = r.width
    hauteur = r.height
    canvas.width = Math.round(r.width * dpr)
    canvas.height = Math.round(r.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  ajuster()
  const obs = new ResizeObserver(ajuster)
  obs.observe(canvas)

  let avant = performance.now()
  let id = 0
  const rythme = new Rythme()
  const image = (maintenant: number) => {
    id = requestAnimationFrame(image)
    if (!rythme.passe(maintenant, Rythme.voulu(!calme))) return
    // Pas de grand saut dans le temps si l'app était en arrière-plan.
    const dt = Math.min((maintenant - avant) / 1000, 0.05)
    avant = maintenant
    if (largeur > 0 && hauteur > 0) etape(pret() ? dt : 0, ctx, largeur, hauteur)
  }
  id = requestAnimationFrame(image)
  return () => {
    cancelAnimationFrame(id)
    obs.disconnect()
  }
}

const cacheEmojis = new Map<string, HTMLCanvasElement>()

/** Dessine un emoji centré en (x, y). Chaque emoji est préparé une seule fois en image (plus fluide sur iPad). */
export function emoji(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number, miroir = false) {
  const px = Math.max(8, Math.round(taille / 8) * 8)
  const cle = texte + px
  let img = cacheEmojis.get(cle)
  if (!img) {
    img = document.createElement('canvas')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    img.width = img.height = Math.ceil(px * 1.3 * dpr)
    const c = img.getContext('2d')!
    c.scale(dpr, dpr)
    c.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(texte, (px * 1.3) / 2, (px * 1.3) / 2 + px * 0.06)
    cacheEmojis.set(cle, img)
  }
  const cote = taille * 1.3
  ctx.save()
  ctx.translate(x, y)
  if (miroir) ctx.scale(-1, 1)
  ctx.drawImage(img, -cote / 2, -cote / 2, cote, cote)
  ctx.restore()
}
