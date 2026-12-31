import type { PlanMonde } from '../base/monde'
import { alea } from '../decor/nature'

/* Le plan du parc : où l'on marche, ce qui gêne, et la place de chaque jeu. */

export const [LARGE, PROFOND] = [34, 26]
export const MANEGE = { x: 7.6, z: 4.7, r: 3 }
export const GUIGNOL = { x: 17, z: 1.7 }
export const KIOSQUE = { x: 27.2, z: 4.4, r: 2.4 }
export const BASSIN = { x: 17, z: 12.2, r: 3.7 }
export const TOBOGGAN = { x: 2.6, z: 12, haut: 1.85, fin: 7.3 }
export const BALANCOIRE = { x: 4.4, z: 18.6, haut: 2.7 }
export const SABLE = { x: 12.2, z: 20.6, l: 4.6, p: 3.4 }
export const TRAMPOLINES: [number, number][] = [[21.6, 20.4], [24.7, 20.4]]
export const GLACIER = { x: 29.4, z: 11.6 }
/** Les arbres : [x, z, taille]. */
export const ARBRES: [number, number, number][] = [[12.6, 1.5, 1], [21.8, 1.4, 1.1], [1.7, 1.5, 0.95], [32.2, 1.8, 1], [24.4, 9.2, 0.95], [10.2, 9.4, 0.95], [31.6, 17.4, 1.05], [28.6, 22.4, 1], [8.8, 15.7, 0.9], [1.5, 23.2, 0.9]]
/** Les bancs : [x, z, angle]. */
export const BANCS: [number, number, number][] = [[12.2, 6.4, 0], [21.6, 6.4, 0], [28, 16.4, 0], [16.6, 17.6, Math.PI]]
export const LAMPES: [number, number][] = [[11.4, 12.8], [22.6, 13.4], [14.6, 24.4], [19.4, 24.4], [24, 1.2], [3.4, 8.6], [31.8, 9]]

function peindre(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#e4d3ac'
  ctx.fillRect(0, 0, LARGE, PROFOND)
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = i % 2 ? '#a88d5a2e' : '#ffffff40'
    ctx.fillRect(alea(i) * LARGE, alea(i + 4000) * PROFOND, 0.05, 0.05)
  }
  const pelouse = (tracer: () => void) => {
    ctx.beginPath()
    tracer()
    ctx.fillStyle = '#8fc66a'
    ctx.fill()
    ctx.lineWidth = 0.16
    ctx.strokeStyle = '#6f9f52'
    ctx.stroke()
    ctx.save()
    ctx.clip()
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = ['#7db55a', '#a3d67d', '#86bd62'][i % 3]
      ctx.fillRect(alea(i + 11) * LARGE, alea(i + 7000) * PROFOND, 0.045, 0.15)
    }
    for (let i = 0; i < 170; i++) {
      ctx.fillStyle = ['#ffffff', '#ffe27a', '#ffc4dc'][i % 3]
      ctx.beginPath()
      ctx.arc(alea(i + 50) * LARGE, alea(i + 900) * PROFOND, 0.055, 0, 7)
      ctx.fill()
    }
    ctx.restore()
  }
  const rond = (x: number, z: number, rx: number, rz = rx) => () => ctx.ellipse(x, z, rx, rz, 0, 0, 7)
  const carre = (x0: number, z0: number, x1: number, z1: number) => () => ctx.roundRect(x0, z0, x1 - x0, z1 - z0, 1)
  pelouse(carre(-2, -2, LARGE + 2, 0.75))
  pelouse(rond(12.6, 1.2, 1.7, 1.9))
  pelouse(rond(21.9, 1.1, 1.9))
  pelouse(rond(1.4, 1.2, 2.2, 2.6))
  pelouse(rond(32.6, 1.4, 2.4, 2.8))
  pelouse(rond(24.6, 9.3, 1.9, 1.5))
  pelouse(rond(10.2, 9.5, 1.6, 1.4))
  pelouse(carre(26.2, 17, LARGE + 2, 24.9))
  pelouse(rond(8.9, 15.8, 1.3, 1.2))
  pelouse(carre(-2, 22.4, 8.6, 24.9))
  // Le sol souple sous les jeux
  const souple = (c: string, x: number, z: number, l: number, p: number) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(x, z, l, p, 0.7)
    ctx.fill()
    for (let i = 0; i < l * p * 9; i++) {
      ctx.fillStyle = i % 2 ? '#00000014' : '#ffffff26'
      ctx.fillRect(x + 0.2 + alea(i + x) * (l - 0.4), z + 0.2 + alea(i + 333) * (p - 0.4), 0.07, 0.07)
    }
  }
  souple('#5f9fc4', 1, 10.2, 7.8, 3.7)
  souple('#d9825f', 1, 16.6, 6.8, 4.9)
  souple('#7fb98c', 19.8, 18.6, 6.7, 3.7)
  ctx.fillStyle = '#ffffff66'
  for (const [x, z] of [[8, 13.2], [1.8, 13.1], [1.8, 20.6], [7, 17.2]]) {
    ctx.beginPath()
    ctx.arc(x, z, 0.3, 0, 7)
    ctx.fill()
  }
  // Les pavés autour du manège, du bassin et du kiosque
  for (const [{ x, z, r }, plus] of [[MANEGE, 0.75], [BASSIN, 0.85], [KIOSQUE, 0.7]] as const) {
    ctx.fillStyle = '#d2c5ae'
    ctx.beginPath()
    ctx.arc(x, z, r + plus, 0, 7)
    ctx.fill()
    ctx.strokeStyle = '#b5a68b'
    ctx.lineWidth = 0.05
    const n = Math.round((r + plus) * 9)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(x + Math.sin(a) * r, z + Math.cos(a) * r)
      ctx.lineTo(x + Math.sin(a) * (r + plus), z + Math.cos(a) * (r + plus))
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(x, z, r + plus, 0, 7)
    ctx.stroke()
  }
}

export const PLAN_PARC: PlanMonde = {
  taille: [LARGE, PROFOND],
  sol: peindre,
  autour: '#a5cb84',
  horizon: 'paris',
  zones: [[0, 0, LARGE, PROFOND]],
  murs: [
    [-1, -1, LARGE + 1, 0.9], [-1, 0, 0.5, PROFOND], [LARGE - 0.5, 0, LARGE + 1, PROFOND], [0, PROFOND - 0.6, LARGE, PROFOND + 1],
    [GUIGNOL.x - 1.8, 0.5, GUIGNOL.x + 1.8, 2.3], [GUIGNOL.x - 1.9, 4.75, GUIGNOL.x + 1.9, 5.15],
    [TOBOGGAN.x - 0.5, TOBOGGAN.z - 0.5, TOBOGGAN.fin, TOBOGGAN.z + 0.5],
    [BALANCOIRE.x - 2.2, BALANCOIRE.z - 0.35, BALANCOIRE.x + 2.2, BALANCOIRE.z + 0.35],
    [GLACIER.x - 1.4, GLACIER.z - 0.6, GLACIER.x + 1.4, GLACIER.z + 0.5],
    [SABLE.x - SABLE.l / 2, SABLE.z - SABLE.p / 2, SABLE.x + SABLE.l / 2, SABLE.z + SABLE.p / 2],
    ...BANCS.map(([x, z]): [number, number, number, number] => [x - 0.9, z - 0.3, x + 0.9, z + 0.3]),
  ],
  ronds: [
    { x: MANEGE.x, z: MANEGE.z, r: MANEGE.r + 0.25 }, { x: BASSIN.x, z: BASSIN.z, r: BASSIN.r + 0.3 }, { x: KIOSQUE.x, z: KIOSQUE.z, r: KIOSQUE.r + 0.15 },
    ...TRAMPOLINES.map(([x, z]) => ({ x, z, r: 1.2 })), ...ARBRES.map(([x, z]) => ({ x, z, r: 0.35 })),
  ],
  // Le kiosque, le manège et le glacier ont un toit ; le bac à sable et le toboggan sont dégagés pour jouer.
  abris: [
    { zone: [KIOSQUE.x - 1.7, KIOSQUE.z - 1.7, KIOSQUE.x + 1.7, KIOSQUE.z + 1.7], haut: 2.9 }, { zone: [MANEGE.x - 2.1, MANEGE.z - 2.1, MANEGE.x + 2.1, MANEGE.z + 2.1], haut: 2.6 }, { zone: [GLACIER.x - 1.5, GLACIER.z - 0.6, GLACIER.x + 1.5, GLACIER.z + 0.7], haut: 2.3 },
    { zone: [SABLE.x - SABLE.l / 2, SABLE.z - SABLE.p / 2, SABLE.x + SABLE.l / 2, SABLE.z + SABLE.p / 2], haut: 1 }, { zone: [TOBOGGAN.x - 0.6, TOBOGGAN.z - 0.5, TOBOGGAN.fin + 0.2, TOBOGGAN.z + 0.5], haut: 2.6 },
  ],
  bonshommes: [[24.6, 16.4, -0.4], [6.4, 23.4, 0.4]],
  depart: [18.4, 19.4, Math.PI],
}
