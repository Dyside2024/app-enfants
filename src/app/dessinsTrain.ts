import type { Moment } from './moment'

/*
 * Le voyage en train, de Paris à la mer : trois longues bandes de paysage qui défilent à des vitesses différentes,
 * et le TGV. Tout est dessiné en SVG, comme les écrans d'attente.
 */

export const suite = (n: number, faire: (i: number) => string) => Array.from({ length: n }, (_, i) => faire(i)).join('')
export const alea = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
/** Une ligne de collines, de `x0` à `x1`. */
export function collines(x0: number, x1: number, y: number, haut: number, pas: number, c: string, g = 0) {
  let d = `M${x0} 600V${y}`
  for (let x = x0, i = g; x < x1; x += pas, i++) d += `Q${x + pas / 2} ${(y - haut * (0.5 + alea(i))).toFixed(0)} ${Math.min(x1, x + pas)} ${(y - alea(i + 40) * haut * 0.3).toFixed(0)}`
  return `<path d="${d}V600z" fill="${c}"/>`
}
const cypres = (x: number, y: number, h: number) => `<path d="M${x} ${y - h}q${h * 0.17} ${h * 0.55} ${h * 0.05} ${h}h${-h * 0.1}q${-h * 0.12} ${-h * 0.45} ${h * 0.05} ${-h}z" fill="#3f7a4a"/><path d="M${x} ${y - h}q${h * 0.17} ${h * 0.55} ${h * 0.05} ${h}h${-h * 0.05}z" fill="#2f6340"/>`
export const arbre = (x: number, y: number, r: number, c = '#6aa84f') => `<path d="M${x - r * 0.12} ${y}h${r * 0.24}v${-r * 1.1}h${-r * 0.24}z" fill="#8a6246"/><circle cx="${x}" cy="${y - r * 1.6}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.65}" cy="${y - r * 1.2}" r="${r * 0.62}" fill="${c}"/><circle cx="${x + r * 0.65}" cy="${y - r * 1.25}" r="${r * 0.66}" fill="${c}"/><circle cx="${x - r * 0.25}" cy="${y - r * 1.9}" r="${r * 0.5}" fill="#ffffff" opacity=".16"/>`
const pinParasol = (x: number, y: number, h: number) => `<path d="M${x - 5} ${y}q8 ${-h * 0.5} 0 ${-h * 0.8}M${x + 1} ${y - h * 0.55}l${h * 0.2} ${-h * 0.25}M${x} ${y - h * 0.6}l${-h * 0.2} ${-h * 0.2}" stroke="#8a5a3c" stroke-width="${h * 0.06}" fill="none"/><ellipse cx="${x}" cy="${y - h * 0.86}" rx="${h * 0.46}" ry="${h * 0.15}" fill="#4c8a48"/><ellipse cx="${x - h * 0.1}" cy="${y - h * 0.93}" rx="${h * 0.3}" ry="${h * 0.1}" fill="#63a457"/>`
/** Un immeuble haussmannien. */
export function immeuble(x: number, y: number, l: number, h: number, i: number) {
  const [n, r] = [Math.round(l / 34), Math.round(h / 46)]
  const mur = ['#f1e2c4', '#ead7b4', '#f6ead0'][i % 3]
  return `<path d="M${x} ${y}v${-h}h${l}v${h}z" fill="${mur}"/><path d="M${x - 4} ${y - h}h${l + 8}l-14 -40h${-l + 20}z" fill="#7f8ea3"/><path d="M${x - 5} ${y - h - 4}h${l + 10}v8h${-l - 10}z" fill="#fff6e2"/>
${suite(n, (k) => { const q = x + (l / n) * (k + 0.5); return `<rect x="${q - 7}" y="${y - h - 32}" width="14" height="20" rx="3" fill="#fff6e2"/><rect x="${q - 4.500}" y="${y - h - 28}" width="9" height="16" fill="#8fb7d6"/>` + suite(r, (j) => `<rect x="${q - 8}" y="${y - h + 12 + j * 46}" width="16" height="28" rx="2" fill="#8fb7d6"/><path d="M${q - 8} ${y - h + 26 + j * 46}h16M${q} ${y - h + 12 + j * 46}v28" stroke="#fffaf0" stroke-width="2"/><path d="M${q - 11} ${y - h + 41 + j * 46}h22" stroke="#4b4f58" stroke-width="3"/>`) })}
<path d="M${x + l * 0.2} ${y - h - 38}h12v-16h-12zM${x + l * 0.7} ${y - h - 38}h12v-16h-12z" fill="#d98a62"/>`
}
const maison = (x: number, y: number, l: number, h: number, c: string) => `<path d="M${x} ${y}v${-h}h${l}v${h}z" fill="${c}"/><path d="M${x - 7} ${y - h + 3}L${x + l / 2} ${y - h - l * 0.32}L${x + l + 7} ${y - h + 3}z" fill="#d0704c"/><rect x="${x + l * 0.16}" y="${y - h * 0.72}" width="${l * 0.18}" height="${h * 0.3}" fill="#5f8fb0"/><rect x="${x + l * 0.62}" y="${y - h * 0.72}" width="${l * 0.18}" height="${h * 0.3}" fill="#5f8fb0"/><rect x="${x + l * 0.4}" y="${y - h * 0.5}" width="${l * 0.2}" height="${h * 0.5}" rx="3" fill="#8a5a36"/>`
export const vague = (x0: number, x1: number, y: number, c: string, o = 1) => `<path d="M${x0} ${y}${suite(Math.ceil((x1 - x0) / 40), () => 'q10 -8 20 0t20 0')}" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round" opacity="${o}"/>`
export const voilier = (x: number, y: number, k: number, c: string) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-2 -8V-70L-34 -10zM3 -10V-60L30 -12z" fill="#fff"/><path d="M-36 -5h72l-10 16h-52z" fill="${c}"/></g>`
export const mouette = (x: number, y: number, k: number) => `<path d="M${x - 18 * k} ${y}q${9 * k} ${-12 * k} ${18 * k} 0q${9 * k} ${-12 * k} ${18 * k} 0" stroke="#fff" stroke-width="${4 * k}" fill="none" stroke-linecap="round"/>`

/** Très loin : les toits de Paris et la tour Eiffel, les montagnes, puis la mer. */
export const LOIN = `<defs><linearGradient id="tr-mer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb8dc"/><stop offset="1" stop-color="#2fa3c8"/></linearGradient></defs>
${suite(26, (i) => { const [x, h, l] = [i * 44 - 20, 90 + alea(i) * 90, 48]; return `<path d="M${x} 600v${-150 - h}h${l}v600z" fill="${i % 2 ? '#c3cddd' : '#d0d8e4'}"/><path d="M${x} ${450 - h}l8 -16h${l - 16}l8 16z" fill="#aab8cc"/>` })}
<g fill="#a68a78"><path d="M516 470q72 -150 84 -396h12q12 246 84 396h-46q-8 -62 -44 -62t-44 62z"/><path d="M556 384h100v14H556zM578 290h56v11h-56zM604 40h4v40h-4z"/><path d="M572 380l68 -76M640 380l-68 -76" stroke="#c3a994" stroke-width="4"/></g>
<path d="M330 455q-6 -50 0 -62 2 -44 32 -56 30 12 32 56 6 12 0 62z" fill="#eef1f6"/><circle cx="362" cy="330" r="7" fill="#eef1f6"/>
${collines(1080, 2250, 400, 60, 230, '#b9d2c4')}
${collines(1000, 2260, 460, 60, 190, '#a5c9a0', 7)}
<path d="M1560 440L1690 285l54 60 92 -118 80 96 62 -52 150 170z" fill="#93b0cc"/><path d="M1690 285l54 60 -22 8 -18 -14 -20 22 -30 -18zM1836 227l80 96 -30 6 -22 -20 -24 26 -26 -26 -36 12zM1978 271l44 50 -26 -4 -14 14 -28 -22z" fill="#fff"/>
${collines(1900, 2330, 470, 40, 140, '#a5c9a0', 3)}
<path d="M2240 600V452H4000V600z" fill="url(#tr-mer)"/>
<path d="M2300 454q60 -34 150 -26t190 14 120 12zM3050 454q90 -40 210 -30t240 30z" fill="#8fb39a"/>
<path d="M2480 452v-26h260v26z" fill="#d8bd90"/>${suite(8, (i) => `<path d="M${2492 + i * 30} 428v${-26 - alea(i) * 22}h26v60z" fill="${['#f0c39a', '#e9a98a', '#f6ddb0'][i % 3]}"/>`)}<path d="M2560 428v-84h24v84zM2620 428v-66h20v66z" fill="#d0b488"/><path d="M2616 364l14 -20 14 20z" fill="#c9714f"/>
${vague(2260, 3980, 500, '#fff', 0.35)}${vague(2300, 3980, 540, '#fff', 0.45)}
${voilier(2400, 492, 0.6, '#e8483f')}${voilier(2850, 508, 0.9, '#3a8ee6')}${voilier(3300, 496, 0.7, '#ffb52e')}${voilier(3640, 520, 1, '#2fb380')}`

/** À mi-chemin : les immeubles, les champs de tournesols et de lavande, puis les pins et la plage. */
export const MILIEU = `${suite(11, (i) => immeuble(i * 172 - 30, 560, 166, 190 + (i % 3) * 46, i))}
${collines(1850, 4500, 520, 34, 260, '#8fbf6a')}
${[1960, 2100, 2210].map((x, i) => arbre(x, 520, 42 - i * 5)).join('')}
<path d="M2320 600q160 -96 520 -84l60 84z" fill="#f2c53a"/>${suite(46, (i) => { const [x, y] = [2400 + alea(i) * 440, 534 + alea(i + 60) * 50]; return `<path d="M${x} ${y}v20" stroke="#5f9e4a" stroke-width="4"/><circle cx="${x}" cy="${y}" r="10" fill="#ffd23c"/><circle cx="${x}" cy="${y}" r="4.500" fill="#7a4a1c"/>` })}
${maison(2960, 528, 96, 62, '#f3dcb6')}${maison(3070, 532, 74, 86, '#eec59a')}${maison(3160, 528, 100, 56, '#f7e6c8')}<path d="M3112 446v-62h30v62z" fill="#e8d3a8"/><path d="M3106 386l21 -34 21 34z" fill="#c9714f"/>
${cypres(2930, 530, 120)}${cypres(3285, 530, 136)}${cypres(3320, 534, 104)}
<path d="M3360 600q150 -100 560 -84l80 84z" fill="#b79be0"/>${suite(9, (i) => `<path d="M${3400 + i * 62} 600Q${3480 + i * 48} 550 ${3560 + i * 36} 518" stroke="#8a66c4" stroke-width="${13 - i * 0.4}" fill="none" stroke-dasharray="1 13" stroke-linecap="round"/>`)}
${cypres(3990, 528, 128)}${cypres(4034, 530, 96)}${pinParasol(4180, 540, 190)}${pinParasol(4390, 548, 150)}
<path d="M4440 600q60 -58 240 -60H7000V600z" fill="#f2dba2"/>
${pinParasol(4620, 556, 200)}${maison(4760, 556, 84, 70, '#f6c9a0')}${maison(4860, 556, 70, 96, '#f3dcb6')}${pinParasol(5060, 560, 170)}
${suite(7, (i) => { const [x, c] = [5230 + i * 230, ['#e8483f', '#ffb52e', '#2f9fd0', '#2fb380'][i % 4]]; return `<path d="M${x} 584L${x - 8} 500" stroke="#fff" stroke-width="6"/><path d="M${x - 66} 514q6 -52 58 -54 50 2 58 54z" fill="${c}"/><path d="M${x - 30} 514q2 -44 22 -54 18 8 22 54z" fill="#fff"/><path d="M${x + 26} 584h64v-8h-64z" fill="${c}"/>` })}
${mouette(4560, 260, 1)}${mouette(4720, 210, 1.3)}${mouette(5150, 270, 1.1)}${mouette(5600, 220, 1.4)}`

/** Le TGV : la motrice, puis une voiture. L'avant est à droite. Les enfants sont aux deux grandes fenêtres. */
export const TGV = `<defs><linearGradient id="tr-gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef1f5"/><stop offset="1" stop-color="#c3cad6"/></linearGradient><linearGradient id="tr-vitre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d2"/><stop offset="1" stop-color="#ffdf9f"/></linearGradient></defs>
<g><path d="M-900 34h1660q24 0 24 24v150H-900z" fill="url(#tr-gv)"/><path d="M-900 34h1660q18 0 23 14H-900z" fill="#9aa6b8"/><path d="M-900 172H784v18H-900z" fill="#b5305c"/><path d="M-900 190H784v16H-900z" fill="#4b5468"/>
${suite(4, (i) => `<rect x="${-860 + i * 190}" y="66" width="150" height="84" rx="16" fill="#33405c"/><path d="M${-846 + i * 190} 80h40l-36 56h-4z" fill="#ffffff" opacity=".16"/>`)}
<rect x="-88" y="58" width="96" height="150" rx="10" fill="#dfe4ea" stroke="#aab4c2" stroke-width="4"/><rect x="-68" y="74" width="56" height="60" rx="8" fill="#33405c"/>
${[60, 300, 540].map((x) => `<rect x="${x}" y="52" width="200" height="112" rx="24" fill="#3a465e"/><rect x="${x + 9}" y="61" width="182" height="94" rx="17" fill="url(#tr-vitre)"/>`).join('')}</g>
<path d="M790 52h18v150h-18z" fill="#3a465e"/>
<g><path d="M812 34h330q118 6 210 96 34 34 32 78H812z" fill="url(#tr-gv)"/><path d="M812 34h330q22 0 42 6l-10 8H812z" fill="#9aa6b8"/><path d="M1182 54q74 16 130 70l-96 6q-28 0 -34 -26z" fill="#33405c"/><path d="M1200 64q46 12 84 44l-60 4z" fill="#ffffff" opacity=".18"/><path d="M812 172h560q9 9 11 18H812z" fill="#b5305c"/><path d="M812 190h571q2 8 1 16H812z" fill="#4b5468"/><path d="M1318 150q24 8 36 22h-30q-12 -8 -6 -22z" fill="#fff3c2"/>
${suite(6, (i) => `<rect x="${846 + i * 46}" y="80" width="30" height="58" rx="5" fill="#c9d0da"/>`)}</g>
<path d="M900 34l40 -30 46 30M925 4h60" stroke="#4b5468" stroke-width="6" fill="none"/>
<path d="M-900 206H1376l-14 16H-900z" fill="#39425a"/>
${[-780, -690, -190, -110, 90, 180, 610, 700, 880, 970, 1170, 1260].map((x) => `<g class="tr-roue" style="transform-origin:${x}px 226px"><circle cx="${x}" cy="226" r="25" fill="#4b5468"/><circle cx="${x}" cy="226" r="14" fill="#c3cad6"/><path d="M${x - 14} 226h28M${x} 212v28" stroke="#4b5468" stroke-width="5"/></g>`).join('')}`

export const CIELS: Record<Moment, string> = { jour: 'linear-gradient(#7cc4ee, #dff2fb 62%)', soir: 'linear-gradient(#7a6bc0, #ffb98a 58%, #ffd9ae)', nuit: 'linear-gradient(#1b2358, #45539f 65%)' }
