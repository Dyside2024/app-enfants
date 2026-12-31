import { COLLIERS } from './dessinsColliers'

/* Les petites images de l'écran : les colliers, et les empreintes du carnet. SVG de 64 sur 64. */

const PENDENTIFS: Record<string, string> = {
  grelot: '<circle cx="32" cy="48" r="10" fill="#ffc531" stroke="#c98a1c" stroke-width="2"/><path d="M25 49h14" stroke="#8a5a14" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="53" r="2.500" fill="#8a5a14"/>',
  foulard: '<path d="M14 34q18 10 36 0L32 60z" fill="#e0342f"/><circle cx="26" cy="42" r="2.500" fill="#fff"/><circle cx="38" cy="42" r="2.500" fill="#fff"/><circle cx="32" cy="50" r="2.500" fill="#fff"/>',
  coeur: '<path d="M32 60Q18 49 21 42q5-7 11 1 6-8 11-1 3 7-11 18z" fill="#ef3f6f"/>',
  fleurs: [['#c79bff', 17, 40], ['#ff7fb0', 32, 47], ['#fff', 47, 40]].map(([c, x, y]) => [0, 1, 2, 3, 4].map((i) => `<circle cx="${(+x + Math.sin(i * 1.257) * 5).toFixed(1)}" cy="${(+y - Math.cos(i * 1.257) * 5).toFixed(1)}" r="4" fill="${c}" stroke="#0002"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3.500" fill="#ffd84d"/>`).join(''),
  noeud: '<path d="M32 46L15 36q-3 10 0 20zM32 46l17-10q3 10 0 20z" fill="#2f7fe0"/><circle cx="32" cy="46" r="5" fill="#ffc531"/>',
  etoiles: [[32, 48, 11], [14, 37, 5], [50, 37, 5]].map(([x, y, r]) => `<path d="M${Array.from({ length: 10 }, (_, i) => `${(x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.5 : 1)).toFixed(1)} ${(y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.5 : 1)).toFixed(1)}`).join('L')}z" fill="#ffc531" stroke="#c98a1c" stroke-width="1.500" stroke-linejoin="round"/>`).join(''),
  royal: '<ellipse cx="32" cy="49" rx="9" ry="11" fill="#ffc531" stroke="#c98a1c" stroke-width="2"/><ellipse cx="32" cy="49" rx="5" ry="7" fill="#e0204f"/><circle cx="30" cy="46" r="1.800" fill="#fff"/>',
}
/** Un collier, vu un peu d'en haut. */
export function imageCollier(id: string): string {
  const { couleurs, perles } = COLLIERS[id] ?? COLLIERS.rouge
  const tour = perles
    ? Array.from({ length: 18 }, (_, i) => `<circle cx="${(32 - Math.sin((i / 18) * Math.PI * 2) * 23).toFixed(1)}" cy="${(24 - Math.cos((i / 18) * Math.PI * 2) * 13).toFixed(1)}" r="5" fill="${couleurs[i % couleurs.length]}" stroke="#0002"/>`).join('')
    : `<ellipse cx="32" cy="24" rx="23" ry="13" fill="none" stroke="#0003" stroke-width="10"/><ellipse cx="32" cy="24" rx="23" ry="13" fill="none" stroke="${couleurs[0]}" stroke-width="7.500"/>`
  return tour + (PENDENTIFS[id] ?? (perles ? '' : '<circle cx="32" cy="45" r="7" fill="#ffc531" stroke="#c98a1c" stroke-width="2"/>'))
}

export const empreinte = (c: string) =>
  `<g fill="${c}"><ellipse cx="32" cy="43" rx="15" ry="12"/><ellipse cx="13" cy="29" rx="6" ry="8"/><ellipse cx="25" cy="18" rx="6.500" ry="9"/><ellipse cx="39" cy="18" rx="6.500" ry="9"/><ellipse cx="51" cy="29" rx="6" ry="8"/></g>`
/** Bleu : une quête. Orange : un devoir. Rose : une histoire. */
export const ENCRES = { quete: '#3a8ee6', devoirs: '#f0903c', histoire: '#e85d9e' }
export const PALES = { quete: '#d3e4f5', devoirs: '#f8e0c6', histoire: '#f8d5e3' }
