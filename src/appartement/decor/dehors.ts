import { BoxGeometry, CylinderGeometry, type BufferGeometry, type CanvasTexture } from 'three'
import { imagePeinte, piece, souder } from '../../modules/jeux/course3d/outils'
import type { Moment } from '../../app/moment'

/* Dehors : une ville inventée, avec des toits et des cheminées. Rien ne ressemble à un vrai quartier. */

const CIELS: Record<Moment, [string, string, string]> = {
  jour: ['#6cc0ee', '#bfe6f8', '#eef8fb'],
  soir: ['#6a62b8', '#f09a86', '#ffd59e'],
  nuit: ['#12173f', '#2a3272', '#4a549a'],
}
const TOITS: Record<Moment, string[]> = {
  jour: ['#9fb4c8', '#8aa2ba', '#b5c4d2', '#d99a78'],
  soir: ['#7d6f9c', '#6d6190', '#94809f', '#a86a6c'],
  nuit: ['#2c3566', '#262e5a', '#364075', '#3a3560'],
}
const FACADES: Record<Moment, string[]> = {
  jour: ['#f6ead6', '#efdfc6', '#fbf3e4'],
  soir: ['#d6a59a', '#c79692', '#e2b3a0'],
  nuit: ['#3b447c', '#343c70', '#434d88'],
}

const alea = (i: number) => {
  const s = Math.sin(i * 53.3 + 7.9) * 43758.5453
  return s - Math.floor(s)
}

/** Ce qu'on voit par les fenêtres. */
export function imageVue(moment: Moment): CanvasTexture {
  return imagePeinte(2048, 220, (ctx) => {
    const [l, h] = [2048, 220]
    const ciel = ctx.createLinearGradient(0, 0, 0, h)
    CIELS[moment].forEach((c, i) => ciel.addColorStop([0, 0.6, 1][i], c))
    ctx.fillStyle = ciel
    ctx.fillRect(0, 0, l, h)
    if (moment === 'nuit') {
      ctx.fillStyle = '#fff4cf'
      for (let i = 0; i < 90; i++) ctx.fillRect(alea(i) * l, alea(i + 200) * h * 0.55, 2 + alea(i + 9) * 2, 2 + alea(i + 9) * 2)
      for (const x of [560, 1600]) {
        ctx.beginPath()
        ctx.arc(x, 48, 19, 0, 7)
        ctx.fill()
      }
    } else {
      ctx.fillStyle = moment === 'jour' ? '#ffffffd0' : '#ffe3cfa0'
      for (let i = 0; i < 9; i++) {
        const [x, y] = [120 + i * 230 + alea(i) * 70, 30 + alea(i + 5) * 42]
        for (const [dx, r] of [[0, 17], [-22, 11], [22, 13]]) {
          ctx.beginPath()
          ctx.ellipse(x + dx, y + (dx ? 4 : 0), r * 1.5, r * 0.8, 0, 0, 7)
          ctx.fill()
        }
      }
    }
    // Deux rangées d'immeubles : loin, puis près.
    for (const rang of [0, 1]) {
      let x = -30
      for (let i = rang * 100; x < l; i++) {
        const large = 74 + alea(i) * 74
        const y = (rang ? 146 : 108) + alea(i + 31) * 26
        ctx.globalAlpha = rang ? 1 : 0.75
        ctx.fillStyle = FACADES[moment][i % 3]
        ctx.fillRect(x, y, large, h)
        ctx.fillStyle = TOITS[moment][Math.floor(alea(i + 77) * 4)]
        ctx.beginPath()
        ctx.moveTo(x - 4, y)
        ctx.lineTo(x + 10, y - 25)
        ctx.lineTo(x + large - 10, y - 25)
        ctx.lineTo(x + large + 4, y)
        ctx.fill()
        // Cheminées
        ctx.fillStyle = FACADES[moment][(i + 1) % 3]
        ctx.fillRect(x + large * 0.28, y - 42, 15, 20)
        ctx.fillStyle = moment === 'nuit' ? '#5a4668' : '#d98d64'
        for (const d of [0, 6, 11]) ctx.fillRect(x + large * 0.28 + d, y - 48, 4, 7)
        // Fenêtres
        for (let fx = x + 11; fx < x + large - 14; fx += 21)
          for (let fy = y + 12; fy < h; fy += 27) {
            const allumee = moment !== 'jour' && alea(fx + fy) > 0.45
            ctx.fillStyle = allumee ? '#ffd98a' : moment === 'jour' ? '#a9c9dc' : moment === 'soir' ? '#8f7596' : '#232b57'
            ctx.fillRect(fx, fy, 10, 15)
          }
        x += large + 2
      }
    }
    ctx.globalAlpha = 1
  })
}

/** Les toits tout en bas, autour de l'appartement : on est en hauteur. */
export function toitsAutour(moment: Moment): BufferGeometry {
  const pieces: BufferGeometry[] = []
  const boite = new BoxGeometry(1, 1, 1)
  const toit = new CylinderGeometry(0.42, 0.7072, 1, 4, 1).rotateY(Math.PI / 4)
  for (let i = -5; i < 10; i++)
    for (let j = -4; j < 11; j++) {
      const k = i * 31 + j * 17 + 400
      const [x, z] = [i * 4.4 - 4 + (alea(k) - 0.5) * 0.7, j * 4.2 - 4 + (alea(k + 3) - 0.5) * 0.7]
      const [l, p] = [3.3 + alea(k + 1) * 0.6, 3.1 + alea(k + 2) * 0.6]
      const y = -10 + alea(k + 4) * 2.6
      pieces.push(piece(boite, FACADES[moment][k % 3], { x, y: y - 3, z, t: [l, 6, p] }))
      pieces.push(piece(toit, TOITS[moment][Math.floor(alea(k + 5) * 4)], { x, y: y + 0.5, z, t: [l * 1.04, 1, p * 1.04] }))
      const [cx, cz] = [x + (alea(k + 6) - 0.5) * l * 0.5, z + (alea(k + 7) - 0.5) * p * 0.5]
      pieces.push(piece(boite, FACADES[moment][(k + 1) % 3], { x: cx, y: y + 1.2, z: cz, t: [0.7, 0.9, 0.34] }))
      for (const d of [-0.2, 0, 0.2]) pieces.push(piece(boite, moment === 'nuit' ? '#5a4668' : '#d98d64', { x: cx + d, y: y + 1.75, z: cz, t: [0.12, 0.26, 0.12] }))
      if (moment !== 'jour' && alea(k + 8) > 0.35) pieces.push(piece(boite, '#ffd98a', { x: x + (alea(k + 9) - 0.5) * l * 0.5, y: y - 0.7, z: z + p / 2, t: [0.42, 0.6, 0.05] }))
    }
  return souder(pieces)
}
