import { alea, arbre, collines, immeuble, mouette, suite, vague, voilier } from './dessinsTrain'

/* Le voyage de Paris à Dieppe : les toits de Paris, les prés verts et leurs vaches, les pommiers, les maisons à colombages, puis les falaises blanches et la mer. */

/** Une maison normande : murs clairs, poutres de bois, toit de chaume. */
function colombages(x: number, y: number, l: number, h: number, bois = '#7a4a2c') {
  const n = Math.round(l / 24)
  return `<path d="M${x} ${y}v${-h}h${l}v${h}z" fill="#fbf1dc"/><g stroke="${bois}" stroke-width="5" fill="none"><path d="M${x} ${y - h}h${l}M${x} ${y - h * 0.5}h${l}M${x} ${y}h${l}"/>${suite(n + 1, (i) => `<path d="M${x + (l / n) * i} ${y}v${-h}"/>`)}${suite(n, (i) => `<path d="M${x + (l / n) * i} ${y - (i % 2 ? h : h * 0.5)}l${l / n} ${i % 2 ? h * 0.5 : -h * 0.5}"/>`)}</g>
<path d="M${x - 14} ${y - h + 5}Q${x + 4} ${y - h - l * 0.4} ${x + l * 0.24} ${y - h - l * 0.42}h${l * 0.52}Q${x + l - 4} ${y - h - l * 0.4} ${x + l + 14} ${y - h + 5}z" fill="#b08a55"/><path d="M${x + l * 0.22} ${y - h - l * 0.42}h${l * 0.56}v8h${-l * 0.56}z" fill="#6f9a4c"/>
<path d="M${x + l * 0.4} ${y}v${-h * 0.46}h${l * 0.2}v${h * 0.46}z" fill="#5f8f6a"/><path d="M${x + l * 0.1} ${y - h * 0.86}h${l * 0.17}v${h * 0.28}h${-l * 0.17}zM${x + l * 0.72} ${y - h * 0.86}h${l * 0.17}v${h * 0.28}h${-l * 0.17}z" fill="#8fb7d6"/>`
}
/** Une vache normande, blanche à taches brunes. */
const vache = (x: number, y: number, k: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${k * s} ${k})"><path d="M-26 -4v-16M-16 -4v-16M14 -4v-16M24 -4v-16" stroke="#f0e6d6" stroke-width="6"/><rect x="-32" y="-44" width="62" height="28" rx="12" fill="#fffaf0"/><path d="M-22 -44q12 16 22 4l2 -4zM8 -28q12 -8 18 4l-4 8H10z" fill="#8a5232"/><path d="M28 -46q18 -8 22 4l2 12q-10 8 -18 -2z" fill="#fffaf0"/><path d="M30 -46q8 -6 14 0l-4 10q-8 0 -10 -10z" fill="#8a5232"/><circle cx="42" cy="-38" r="2" fill="#2b2733"/><path d="M46 -32q6 0 6 4l-8 2z" fill="#f0b3a0"/><path d="M-32 -38q-8 8 -5 20" stroke="#8a5232" stroke-width="3" fill="none"/></g>`
const pommier = (x: number, y: number, r: number) => arbre(x, y, r) + suite(9, (i) => `<circle cx="${(x + (alea(i + x) - 0.5) * r * 2.2).toFixed(0)}" cy="${(y - r * 1.5 + (alea(i + x + 40) - 0.5) * r * 1.2).toFixed(0)}" r="${r * 0.11}" fill="#e8483f"/>`)
/** Une falaise de craie, avec son herbe dessus. */
const falaise = (x0: number, x1: number, y: number, h: number) => `<path d="M${x0} ${y}V${y - h * 0.8}Q${(x0 + x1) / 2} ${y - h * 1.25} ${x1 - 40} ${y - h}L${x1} ${y}z" fill="#f3ecdc"/>${suite(4, (i) => `<path d="M${x0} ${y - h * (0.14 + i * 0.17)}L${x1 - 6 - i * 7} ${y - h * (0.12 + i * 0.19)}" stroke="#d8cdb6" stroke-width="4"/>`)}<path d="M${x0} ${y - h * 0.8}Q${(x0 + x1) / 2} ${y - h * 1.25} ${x1 - 40} ${y - h}l4 13Q${(x0 + x1) / 2} ${y - h * 1.12} ${x0} ${y - h * 0.68}z" fill="#79b55c"/>`
const chalutier = (x: number, y: number, k: number, c: string) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-44 -14l88 -6 -12 26h-66z" fill="${c}"/><path d="M-44 -14l88 -6 -3 7 -83 6z" fill="#ffc531"/><path d="M-4 -18v-24h26v22z" fill="#fff"/><path d="M0 -37h7v8H0zM11 -37h7v8h-7z" fill="#5f8fb0"/><path d="M-24 -16v-44M-24 -58l34 24M-24 -58l-18 42" stroke="#8a5a36" stroke-width="3"/></g>`
const phare = (x: number, y: number, h: number) => `<path d="M${x - h * 0.1} ${y}l${h * 0.03} ${-h * 0.8}h${h * 0.14}l${h * 0.03} ${h * 0.8}z" fill="#fff"/><path d="M${x - h * 0.085} ${y - h * 0.4}l${h * 0.009} ${-h * 0.2}h${h * 0.152}l${h * 0.009} ${h * 0.2}zM${x - h * 0.1} ${y - h * 0.8}h${h * 0.2}v${-h * 0.03}h${-h * 0.2}zM${x - h * 0.05} ${y - h * 0.94}h${h * 0.1}l${-h * 0.05} ${-h * 0.06}z" fill="#e8483f"/><path d="M${x - h * 0.045} ${y - h * 0.83}h${h * 0.09}v${-h * 0.11}h${-h * 0.09}z" fill="#ffe08a"/>`

export const LOIN_DIEPPE = `<defs><linearGradient id="tr-manche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb4c8"/><stop offset="1" stop-color="#4f93b4"/></linearGradient></defs>
${suite(26, (i) => { const [x, h, l] = [i * 44 - 20, 90 + alea(i) * 90, 48]; return `<path d="M${x} 600v${-150 - h}h${l}v600z" fill="${i % 2 ? '#c3cddd' : '#d0d8e4'}"/><path d="M${x} ${450 - h}l8 -16h${l - 16}l8 16z" fill="#aab8cc"/>` })}
<g fill="#a68a78"><path d="M516 470q72 -150 84 -396h12q12 246 84 396h-46q-8 -62 -44 -62t-44 62z"/><path d="M556 384h100v14H556zM578 290h56v11h-56zM604 40h4v40h-4z"/></g>
${collines(1080, 2500, 410, 40, 260, '#b5d6b0')}${collines(1000, 2560, 460, 46, 210, '#9ccb8c', 7)}
<path d="M2480 600V452H4000V600z" fill="url(#tr-manche)"/>
${falaise(2440, 2960, 456, 130)}${falaise(2380, 2760, 470, 90)}
${vague(2760, 3980, 500, '#fff', 0.35)}${vague(2700, 3980, 540, '#fff', 0.45)}
${phare(3180, 470, 150)}<path d="M3080 476q90 -16 200 0z" fill="#a49a8c"/>
${voilier(2900, 500, 0.6, '#e8483f')}${chalutier(3420, 500, 0.9, '#2f5f9f')}${chalutier(3720, 516, 1.1, '#e0453a')}`

export const MILIEU_DIEPPE = `${suite(11, (i) => immeuble(i * 172 - 30, 560, 166, 190 + (i % 3) * 46, i))}
${collines(1850, 7000, 520, 34, 260, '#86c268')}
${[1960, 2090, 2210].map((x, i) => arbre(x, 524, 44 - i * 5)).join('')}
${vache(2330, 552, 1.2)}${vache(2450, 566, 1.35, -1)}${vache(2590, 546, 1.1)}
${suite(4, (i) => pommier(2720 + i * 120, 540 + (i % 2) * 14, 46))}
${colombages(3230, 548, 150, 92)}${colombages(3430, 552, 110, 74, '#8a5a36')}${arbre(3610, 536, 48)}
${vache(3740, 562, 1.4)}${vache(3880, 550, 1.2, -1)}
${suite(3, (i) => pommier(4010 + i * 130, 546, 48))}${colombages(4420, 550, 170, 96)}
<path d="M4640 600q60 -52 200 -54H7000V600z" fill="#c9c2b6"/>${suite(120, (i) => `<ellipse cx="${(4760 + alea(i) * 2200).toFixed(0)}" cy="${(562 + alea(i + 200) * 34).toFixed(0)}" rx="${(5 + alea(i + 9) * 6).toFixed(0)}" ry="4" fill="${['#a9a297', '#e4dfd5', '#8f8a84'][i % 3]}"/>`)}
${suite(9, (i) => { const [x, c] = [4900 + i * 150, ['#e8483f', '#3a8ee6', '#ffb52e', '#2fb380'][i % 4]]; return `<path d="M${x} 572v-66h70v66z" fill="#fffdf6"/><path d="M${x + 8} 572v-66h12v66zM${x + 50} 572v-66h12v66zM${x - 8} 508l43 -36 43 36z" fill="${c}"/><path d="M${x + 25} 572v-44h20v44z" fill="${c}"/>` })}
${phare(6480, 580, 330)}
${mouette(4760, 250, 1)}${mouette(4920, 200, 1.3)}${mouette(5350, 270, 1.1)}${mouette(5800, 210, 1.4)}${mouette(6200, 260, 1.2)}`
