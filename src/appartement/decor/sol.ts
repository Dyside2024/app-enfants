import { BufferAttribute, PlaneGeometry, type BufferGeometry, type CanvasTexture } from 'three'
import { imagePeinte, souder } from '../../modules/jeux/course3d/outils'
import { ACCES, MEUBLES, MURS, PIECES, PLACARDS, type Rect } from '../plan'

/*
 * Le sol : une seule image pour tout l'appartement (parquet, carreaux noirs de la salle de bain),
 * avec l'ombre douce au pied des murs et des meubles peinte dedans. Un seul objet à afficher.
 */

const [LARGE, HAUT] = [14.2, 22.5]
const PX = 92 // points par unité

const alea = (i: number) => {
  const s = Math.sin(i * 91.7 + 12.3) * 43758.5453
  return s - Math.floor(s)
}

function parquet(ctx: CanvasRenderingContext2D) {
  const [lame, long] = [0.24, 1.9]
  const teintes = ['#c79a68', '#bf9160', '#cca170', '#bb8d5d', '#c4966a']
  for (let i = 0; i * lame < LARGE; i++) {
    for (let j = -1; j * long < HAUT; j++) {
      const k = i * 57 + j
      const [x, y] = [i * lame * PX, (j + alea(i)) * long * PX]
      ctx.fillStyle = teintes[Math.floor(alea(k) * teintes.length)]
      ctx.fillRect(x, y, lame * PX, long * PX)
      // Les veines du bois
      ctx.strokeStyle = '#8a5a2e'
      ctx.lineWidth = 1
      for (let v = 0; v < 4; v++) {
        ctx.globalAlpha = 0.07 + alea(k + v * 7) * 0.09
        const u = x + (0.12 + alea(k * 3 + v) * 0.76) * lame * PX
        ctx.beginPath()
        ctx.moveTo(u, y)
        ctx.quadraticCurveTo(u + (alea(k + v) - 0.5) * 9, y + (long * PX) / 2, u, y + long * PX)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.34
      ctx.strokeStyle = '#7d5128'
      ctx.lineWidth = 1.4
      ctx.strokeRect(x, y, lame * PX, long * PX)
      ctx.globalAlpha = 1
    }
  }
}

function carreaux(ctx: CanvasRenderingContext2D, [x0, z0, x1, z1]: Rect) {
  const c = 0.42
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0 * PX, z0 * PX, (x1 - x0) * PX, (z1 - z0) * PX)
  ctx.clip()
  ctx.fillStyle = '#4d4d57'
  ctx.fillRect(x0 * PX, z0 * PX, (x1 - x0) * PX, (z1 - z0) * PX)
  for (let i = 0; i * c < x1 - x0; i++)
    for (let j = 0; j * c < z1 - z0; j++) {
      ctx.fillStyle = ['#25252c', '#2a2a32', '#222229'][Math.floor(alea(i * 13 + j) * 3)]
      ctx.fillRect((x0 + i * c) * PX + 1.5, (z0 + j * c) * PX + 1.5, c * PX - 3, c * PX - 3)
    }
  ctx.restore()
}

/** Une ombre floue de la forme d'un meuble. L'ombre est dessinée seule : la forme, elle, est loin hors de l'image. */
function ombre(ctx: CanvasRenderingContext2D, [x0, z0, x1, z1]: Rect, rond: boolean, flou: number, force: number) {
  const loin = 9000
  ctx.save()
  ctx.shadowColor = `rgba(58, 34, 18, ${force})`
  ctx.shadowBlur = flou * PX
  ctx.shadowOffsetX = loin
  ctx.fillStyle = '#000'
  ctx.beginPath()
  if (rond) ctx.arc(((x0 + x1) / 2) * PX - loin, ((z0 + z1) / 2) * PX, ((x1 - x0) / 2) * PX, 0, 7)
  else ctx.rect(x0 * PX - loin, z0 * PX, (x1 - x0) * PX, (z1 - z0) * PX)
  ctx.fill()
  ctx.restore()
}

let image: CanvasTexture | null = null
export function imageSolAppartement(): CanvasTexture {
  image ??= imagePeinte(Math.round(LARGE * PX), Math.round(HAUT * PX), (ctx) => {
    ctx.translate(0.1 * PX, 0.1 * PX)
    parquet(ctx)
    for (const p of PIECES) if (p.sol === 'noir') for (const z of p.zones) carreaux(ctx, z)
    for (const mur of MURS) {
      let debut = mur.de
      const bouts: Rect[] = []
      const bout = (a: number, b: number) => bouts.push(mur.sens === 'couche' ? [a, mur.en - 0.1, b, mur.en + 0.1] : [mur.en - 0.1, a, mur.en + 0.1, b])
      for (const t of mur.trous ?? []) {
        if (t.sorte === 'fenetre' || t.sorte === 'fermee') continue
        bout(debut, t.de)
        debut = t.a
      }
      bout(debut, mur.a)
      for (const b of bouts) ombre(ctx, b, false, 0.45, 0.5)
    }
    for (const { zone } of PLACARDS) ombre(ctx, zone, false, 0.4, 0.4)
    for (const o of [...MEUBLES, ...ACCES.map((a) => a.meuble)]) {
      if (!o.libre) ombre(ctx, o.zone, !!o.rond, 0.35, 0.62)
    }
  })
  return image
}

let forme: BufferGeometry | null = null
/** Un rectangle par pièce, tous soudés. */
export function formeSol(): BufferGeometry {
  forme ??= souder(
    PIECES.flatMap((p) => p.zones).map(([x0, z0, x1, z1]) => {
      const g = new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
      const pos = g.getAttribute('position')
      const uv = new Float32Array(pos.count * 2)
      for (let i = 0; i < pos.count; i++) uv.set([(pos.getX(i) + 0.1) / LARGE, 1 - (pos.getZ(i) + 0.1) / HAUT], i * 2)
      g.setAttribute('uv', new BufferAttribute(uv, 2))
      return g
    }),
  )
  return forme
}
