import { Color } from 'three'
import type { Meteo } from '../app/meteo'
import type { Moment } from '../app/moment'
import type { Reglage } from './eclairage'

/*
 * Le temps qu'il fait, dans la lumière et dans les couleurs. Le ciel se couvre quand il pleut ; quand il neige, il est
 * pâle et le sol renvoie la lumière. La forme de la neige sur les choses est dans eclairage.ts (`NEIGE`) et velo/matieres.ts.
 */

/** Vers quelle couleur le ciel se couvre, et à quel point. */
const VOILES: Record<Exclude<Meteo, 'soleil'>, Record<Moment, [couleur: string, part: number]>> = {
  pluie: { jour: ['#a3b0bd', 0.85], soir: ['#8a8098', 0.6], nuit: ['#20264a', 0.6] },
  neige: { jour: ['#d3dfeb', 0.72], soir: ['#d3b4c6', 0.5], nuit: ['#46508a', 0.45] },
}
const c = new Color()
const v = new Color()
/** Une couleur du ciel, vue par ce temps. `plus` : 1 = autant que le ciel. */
export function couvrir(couleur: string, meteo: Meteo, moment: Moment, plus = 1): string {
  if (meteo === 'soleil') return couleur
  const [vers, part] = VOILES[meteo][moment]
  return '#' + c.set(couleur).lerp(v.set(vers), part * plus).getHexString()
}

/** La couleur de la neige sur un toit ou une colline, à chaque moment. */
export const BLANCS: Record<Moment, string> = { jour: '#f6faff', soir: '#f3d3d6', nuit: '#7f8bc4' }

/** La lumière d'un moment, par ce temps. */
export function eclairerSelon<T extends Reglage & { brume?: string }>(l: T, meteo: Meteo, moment: Moment): T {
  if (meteo === 'soleil') return l
  const pluie = meteo === 'pluie'
  const r = (x: string, plus = 1) => couvrir(x, meteo, moment, plus)
  return {
    ...l,
    soleil: r(l.soleil, 0.6), puissance: l.puissance * (pluie ? 0.4 : 0.72), ciel: r(l.ciel, 0.6), force: l.force * (pluie ? 1.1 : 0.95),
    sol: pluie ? l.sol : r(l.sol, 0.9), haut: r(l.haut), horizon: r(l.horizon, 0.7), eclat: l.eclat * (pluie ? 0.15 : 0.6), nuages: 0,
    ...(l.brume ? { brume: r(l.brume) } : {}),
  }
}

/** La neige posée : bien blanche au soleil, un peu bleue à l'ombre, jamais brûlée. */
export const NEIGE_GLSL = 'vec3(0.8, 0.845, 0.92)'
