import { imagePeinte } from '../../modules/jeux/course3d/outils'

/*
 * Ce qui vole ou se pose derrière les fenêtres, dessiné dans une seule image de 4 cases sur 3.
 * Tout regarde vers la droite.
 * 0 pigeon debout, 1 pigeon qui picore, 2 et 3 pigeon en vol, 4 avion, 5 montgolfière,
 * 6 et 7 oiseaux au loin, 8 et 9 avion de nuit (feux éteints, allumés), 10 étoile filante.
 */
export type Volant = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

const CASE = 256

type Ctx = CanvasRenderingContext2D
const forme = (ctx: Ctx, couleur: string, chemin: string) => {
  ctx.fillStyle = couleur
  ctx.fill(new Path2D(chemin))
}
const rond = (ctx: Ctx, couleur: string, x: number, y: number, rx: number, ry = rx, angle = 0) => {
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, 7)
  ctx.fill()
}

function tetePigeon(ctx: Ctx, x: number, y: number) {
  rond(ctx, '#6f7f9f', x, y, 27)
  forme(ctx, '#f0b35a', `M${x + 22} ${y - 5}l24 9l-24 8z`)
  rond(ctx, '#ffffff', x + 9, y - 6, 9)
  rond(ctx, '#2b2c35', x + 11, y - 6, 5)
}

function pigeonPose(ctx: Ctx, picore: boolean) {
  ctx.strokeStyle = '#e8735e'
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D('M112 200v32h14M140 200v32h14'))
  forme(ctx, '#7c8aa8', 'M66 150L14 178L24 196L90 184z')
  rond(ctx, '#a9b4cb', 122, 158, 66, 48, -0.12)
  if (picore) {
    forme(ctx, '#62a08f', 'M146 128Q190 130 204 168L176 186Q160 160 136 160z')
    ctx.save()
    ctx.translate(196, 184)
    ctx.rotate(0.9)
    tetePigeon(ctx, 0, 0)
    ctx.restore()
  } else {
    forme(ctx, '#62a08f', 'M138 124Q150 96 150 78H196Q198 128 178 158z')
    tetePigeon(ctx, 172, 70)
  }
  forme(ctx, '#8391b0', 'M66 142Q110 108 150 148Q136 188 84 180Q62 172 66 142z')
  ctx.strokeStyle = '#5d6a8a'
  ctx.lineWidth = 7
  ctx.stroke(new Path2D('M84 170Q108 174 128 160M78 156Q104 160 126 146'))
}

function pigeonVole(ctx: Ctx, haut: boolean) {
  forme(ctx, '#8391b0', haut ? 'M100 134Q70 60 92 22Q134 50 156 128z' : 'M98 134Q60 190 84 232Q132 204 158 138z')
  forme(ctx, '#7c8aa8', 'M74 130L20 120L26 150L82 156z')
  rond(ctx, '#a9b4cb', 128, 140, 62, 30, 0)
  forme(ctx, '#62a08f', 'M160 122Q184 104 204 116L200 146Q180 160 158 158z')
  tetePigeon(ctx, 206, 122)
  forme(ctx, '#95a2c0', haut ? 'M112 136Q104 60 134 18Q168 62 162 134z' : 'M112 138Q88 196 118 240Q162 204 164 140z')
}

function avion(ctx: Ctx, corps: string, bande: string, hublots: string) {
  forme(ctx, bande, 'M34 116L14 58H44L78 112z')
  forme(ctx, corps, 'M22 112Q120 96 196 104Q240 110 244 128Q236 146 190 150H90Q44 148 22 122z')
  forme(ctx, bande, 'M30 128H242Q234 146 190 150H90Q50 148 30 128z')
  forme(ctx, corps, 'M104 134L62 202H94L160 136z')
  forme(ctx, corps, 'M116 106L92 66H112L152 104z')
  ctx.fillStyle = hublots
  for (let x = 84; x < 196; x += 18) ctx.fillRect(x, 113, 9, 10)
  forme(ctx, hublots, 'M206 111Q226 113 230 122H208z')
}

function montgolfiere(ctx: Ctx) {
  const tranches = ['#f0629a', '#ffd15c', '#4bb7d8', '#ffd15c', '#f0629a']
  ctx.save()
  ctx.clip(new Path2D('M128 14C196 14 214 66 206 104C198 142 164 164 150 184H106C92 164 58 142 50 104C42 66 60 14 128 14z'))
  tranches.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.fillRect(46 + i * 33, 0, 34, 200)
  })
  ctx.fillStyle = '#ffffff40'
  ctx.fillRect(46, 0, 50, 200)
  ctx.restore()
  ctx.strokeStyle = '#8a6a4a'
  ctx.lineWidth = 4
  ctx.stroke(new Path2D('M108 184L114 212M148 184L142 212'))
  forme(ctx, '#b07a48', 'M108 210H148L144 242H112z')
}

function oiseaux(ctx: Ctx, haut: boolean) {
  ctx.strokeStyle = '#4b566e'
  ctx.lineWidth = 9
  ctx.lineCap = ctx.lineJoin = 'round'
  // Ils partent vers la gauche, en pointe.
  for (const [x, y] of [[50, 128], [96, 92], [104, 164], [150, 62], [162, 196]]) {
    const d = haut ? -20 : 10
    ctx.stroke(new Path2D(`M${x - 24} ${y + d}Q${x - 10} ${y + d * 0.2} ${x} ${y + 4}Q${x + 10} ${y + d * 0.2} ${x + 24} ${y + d}`))
  }
}

function feu(ctx: Ctx, couleur: string, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.3, couleur)
  g.addColorStop(1, couleur + '00')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

export function peindreVolants() {
  return imagePeinte(CASE * 4, CASE * 3, (ctx) => {
    const cases: ((c: Ctx) => void)[] = [
      (c) => pigeonPose(c, false),
      (c) => pigeonPose(c, true),
      (c) => pigeonVole(c, true),
      (c) => pigeonVole(c, false),
      (c) => avion(c, '#ffffff', '#ef6a5b', '#5b8fb5'),
      montgolfiere,
      (c) => oiseaux(c, true),
      (c) => oiseaux(c, false),
      (c) => avion(c, '#7f8bc4', '#5a65a3', '#ffe39a'),
      (c) => {
        avion(c, '#7f8bc4', '#5a65a3', '#ffe39a')
        feu(c, '#ff5a4a', 34, 62, 32)
        feu(c, '#7dff9a', 82, 198, 34)
      },
      (c) => {
        const g = c.createLinearGradient(20, 40, 230, 214)
        g.addColorStop(0, '#fff4cf00')
        g.addColorStop(1, '#fffbe8')
        forme(c, '#fff', '')
        c.fillStyle = g
        c.fill(new Path2D('M20 40L234 206L222 220z'))
        feu(c, '#fff4cf', 226, 212, 28)
      },
    ]
    cases.forEach((dessiner, i) => {
      ctx.save()
      ctx.translate((i % 4) * CASE, Math.floor(i / 4) * CASE)
      dessiner(ctx)
      ctx.restore()
    })
  })
}
