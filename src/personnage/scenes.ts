import type { Profil } from '../stockage/db'
import { dessinerEnfant, dessinerTete, PIEDS, PIEDS_ASSIS, teteHaute, volumineux, type Pose } from './dessin'
import { tenueDe, type Tenue } from './tenue'

/** L'enfant habillé dans une scène : il fait coucou, il lit, il conduit, il travaille, il peint. */
export type SceneEnfant = 'bonjour' | 'histoires' | 'jeux' | 'devoirs' | 'dessin'

// ---------- Objets des scènes ----------
const LIVRE =
  '<path d="M-84-50Q-42-64 0-50Q42-64 84-50V50Q42 38 0 52Q-42 38-84 50Z" fill="#fffaf0"/><path d="M-78-42Q-40-54-5-42V56Q-40 44-78 56ZM78-42Q40-54 5-42V56Q40 44 78 56Z" fill="#ffc94a" stroke="#ffc94a" stroke-width="8" stroke-linejoin="round"/><path d="M-6-44H6V60H-6Z" fill="#e59f22"/><path transform="translate(42 4)" d="M0-24L7-8 24-7 11 4 15 21 0 12-15 21-11 4-24-7-7-8Z" fill="#fffaf0"/><path d="M-60-14H-24M-60 4H-24M-60 22H-36" stroke="#fffaf0" stroke-width="7" stroke-linecap="round"/>'
const CRAYON =
  '<g transform="rotate(14)"><path d="M-11-96H11V40H-11Z" fill="#ffc94a"/><path d="M-3.5-96H4V40H-3.5Z" fill="#e59f22"/><path d="M-11-96L0-128 11-96Z" fill="#f6dcb4"/><path d="M-4-116L0-128 4-116Z" fill="#2d2a3e"/><rect x="-11" y="40" width="22" height="9" fill="#b8bcc4"/><rect x="-11" y="49" width="22" height="14" rx="5" fill="#f08aa8"/></g>'
const PINCEAU =
  '<g transform="rotate(34)"><rect x="-5" y="-70" width="10" height="112" rx="5" fill="#b9793f"/><rect x="-7" y="-84" width="14" height="22" fill="#c9ccd4"/><path d="M-9-84Q-12-106 0-122Q12-106 9-84Z" fill="#3a8ee6"/></g>'
const roue = (x: number) =>
  `<g transform="translate(${x} -42)"><circle r="42" fill="#2d2a3e"/><circle r="21" fill="#f4f1ea"/><path d="M0-21V21M-21 0H21" stroke="#b9b4c4" stroke-width="6"/><circle r="7" fill="#2d2a3e"/></g>`
const VOITURE =
  '<g transform="translate(240 424)"><path d="M-226-150H-160V-126H-184L-176-80H-206L-200-126H-226Z" fill="#2d2a3e"/><path d="M-206-54L-198-104Q-196-122-176-124L96-124Q170-118 214-76Q222-54 206-46H-196Z" fill="#f0433a"/><path d="M60-124L96-124Q170-118 214-76L206-72Q140-100 60-100Z" fill="#fff" opacity=".28"/><path d="M-206-60H214L206-46H-196Z" opacity=".18"/><path d="M66-124Q86-160 112-168" stroke="#2d2a3e" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="-4" cy="-88" r="30" fill="#fffaf0"/><path d="M-10-98L0-106V-70" fill="none" stroke="#2d2a3e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="196" cy="-84" r="11" fill="#ffe08a"/>' +
  roue(-128) + roue(124) + '</g>'
const pileDeLivres = [['#e85d9e', 96, 0], ['#2fb380', 84, -4]]
  .map(([c, l, dx], k) => {
    const [w, x, y] = [Number(l), Number(dx), -26 * (k + 1)]
    return `<rect x="${-w / 2 + x}" y="${y}" width="${w}" height="24" rx="5" fill="${c}"/><rect x="${w / 2 + x - 22}" y="${y + 5}" width="22" height="14" fill="#fffaf0"/>`
  })
  .join('')
const BUREAU =
  '<g transform="translate(240 424)"><path d="M-190-112h22V0h-22ZM168-112h22V0h-22Z" fill="#b9793f"/><rect x="-176" y="-112" width="352" height="56" fill="#d89550"/><rect x="-34" y="-96" width="68" height="12" rx="6" fill="#b9793f"/><rect x="-214" y="-134" width="428" height="26" rx="10" fill="#f0b46a"/></g>' +
  '<g transform="translate(220 296)"><path d="M-66 0L-52-34Q-26-42 0-32Q26-42 52-34L66 0Q32-10 0 2Q-32-10-66 0Z" fill="#fffaf0" stroke="#cfe0f3" stroke-width="3" stroke-linejoin="round"/><path d="M0-32V2" stroke="#cfe0f3" stroke-width="4"/><path d="M-46-20q18-6 34 0M-50-10q18-6 36 0M14-20q18-6 32 0" stroke="#3a8ee6" stroke-width="4" fill="none" stroke-linecap="round"/></g>' +
  `<g transform="translate(92 290) scale(.9)">${pileDeLivres}</g>` +
  '<g transform="translate(92 244)"><path d="M0-38C-34-54-42 0-12 0Q0-5 12 0C42 0 34-54 0-38Z" fill="#e8483f"/><path d="M0-38Q0-50 8-56" stroke="#7a4a2e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M6-48q16-10 22 2q-14 8-22-2Z" fill="#5fae6f"/></g>'
const arc = ['#f0433a', '#ffc94a', '#4fb878', '#3a8ee6'].map((c, k) => `<circle cy="-128" r="${62 - k * 11}" fill="none" stroke="${c}" stroke-width="11"/>`).join('')
const CHEVALET =
  '<g transform="translate(346 424)"><path d="M-64-60L-92 0M64-60L92 0M0-240V-262" stroke="#a86b38" stroke-width="15" stroke-linecap="round"/><rect x="-104" y="-242" width="208" height="176" rx="8" fill="#fffdf6" stroke="#e6d3b4" stroke-width="5"/>' +
  `<clipPath id="toile"><path d="M-98-236H98V-114H-98Z"/></clipPath><g clip-path="url(#toile)">${arc}</g><rect x="-98" y="-116" width="196" height="44" fill="#8fd18a"/>` +
  '<path d="M-22-96V-128L0-150L22-128V-96Z" fill="#e85d9e"/><rect x="-7" y="-116" width="14" height="20" fill="#fffdf6"/><circle cx="72" cy="-210" r="15" fill="#ffc94a"/><rect x="-116" y="-70" width="232" height="16" rx="6" fill="#c98546"/></g>'
const POTS = ['#f0433a', '#3a8ee6', '#4fb878']
  .map((c, k) => `<g transform="translate(${212 + k * 44} 428)"><path d="M-18-32Q-18-38-12-38H12Q18-38 18-32V-6Q18 0 12 0H-12Q-18 0-18-6Z" fill="#fffaf0"/><path d="M-18-32Q-18-38-12-38H12Q18-38 18-32V-21H-18Z" fill="${c}"/></g>`)
  .join('')
/** Alma, le chat, assise à côté du livre. */
const ALMA =
  '<g transform="translate(279 174.8) scale(.62)"><path d="M210 330C270 330 280 270 250 250C240 244 232 252 240 262C258 280 245 310 205 312Z" fill="#e0873a"/><path d="M248 262l10-4M256 282l12-2M252 302l12 4" stroke="#b9612a" stroke-width="5" stroke-linecap="round"/><ellipse cx="150" cy="282" rx="72" ry="74" fill="#e0873a"/><ellipse cx="150" cy="292" rx="40" ry="56" fill="#f8eedc"/><ellipse cx="118" cy="346" rx="24" ry="14" fill="#f8eedc"/><ellipse cx="182" cy="346" rx="24" ry="14" fill="#f8eedc"/><path d="M84 250q10 6 20 4M80 276q12 6 22 2M216 250q-10 6-20 4M220 276q-12 6-22 2" stroke="#b9612a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M92 120L104 52 142 104ZM208 120L196 52 158 104Z" fill="#e0873a"/><path d="M104 108L108 72 128 102ZM196 108L192 72 172 102Z" fill="#f2a7a0"/><ellipse cx="150" cy="160" rx="72" ry="62" fill="#e0873a"/><path d="M136 104q4 14 0 26M150 100v30M164 104q-4 14 0 26" stroke="#b9612a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M120 186Q150 168 180 186Q180 214 150 216Q120 214 120 186Z" fill="#f8eedc"/><ellipse cx="122" cy="160" rx="14" ry="16" fill="#7bb661"/><ellipse cx="178" cy="160" rx="14" ry="16" fill="#7bb661"/><ellipse cx="122" cy="161" rx="4.5" ry="12" fill="#1d140f"/><ellipse cx="178" cy="161" rx="4.5" ry="12" fill="#1d140f"/><circle cx="126" cy="154" r="3.5" fill="#fff"/><circle cx="182" cy="154" r="3.5" fill="#fff"/><path d="M143 184H157L150 192Z" fill="#e07a7a"/><path d="M150 192Q150 200 142 202M150 192Q150 200 158 202" fill="none" stroke="#7a3d22" stroke-width="2.4" stroke-linecap="round"/><path d="M118 192L82 186M118 198L84 202M182 192L218 186M182 198L216 202" stroke="#7a3d22" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><ellipse cx="108" cy="190" rx="9" ry="6" fill="#f2a7a0" opacity=".5"/><ellipse cx="192" cy="190" rx="9" ry="6" fill="#f2a7a0" opacity=".5"/><path d="M120 236Q150 252 180 236" fill="none" stroke="#5b8fd6" stroke-width="8" stroke-linecap="round"/><circle cx="150" cy="250" r="7" fill="#f2c14e"/></g>'

const COUCOU =
  '<style>.bras{animation:coucou .5s ease-in-out .9s 6 alternate}@keyframes coucou{from{transform:rotate(0)}to{transform:rotate(-16deg)}}@media (prefers-reduced-motion:reduce){.bras{animation:none}}</style>'

const ombre = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="13" opacity=".16"/>`

/** Place l'enfant : `x` = son milieu, `y` = sous ses pieds, `s` = sa taille. */
function pose(t: Tenue, p: Pose, x: number, y: number, s: number, allure: Parameters<typeof dessinerEnfant>[2]) {
  const pieds = p === 'lire' ? PIEDS_ASSIS : PIEDS
  return `<g transform="translate(${(x - 150 * s).toFixed(1)} ${(y - pieds * s).toFixed(1)}) scale(${s})">${dessinerEnfant(t, p, allure)}</g>`
}

const cadre = (x: number, y: number, l: number, h: number, dedans: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${l} ${h}" width="${l}" height="${h}">${dedans}</svg>`

function scene(t: Tenue, s: SceneEnfant, cils: boolean): string {
  switch (s) {
    case 'bonjour':
      return cadre(0, 0, 330, 470, COUCOU + ombre(160, 452, 86) + pose(t, 'coucou', 155, 452, 1.1, { rit: true, cils }))
    case 'histoires':
      return cadre(0, 0, 460, 410, ombre(170, 386, 100) + pose(t, 'lire', 170, 392, 1.06, { cils, tenu: LIVRE }) + ombre(372, 392, 56) + ALMA)
    case 'jeux':
      return cadre(0, 30, 480, 400, ombre(240, 420, 214) + `<clipPath id="hab"><path d="M0 0H480V330H0Z"/></clipPath><g clip-path="url(#hab)">${pose(t, 'conduire', 236, 520, 1.12, { rit: true, cils })}</g>` + VOITURE)
    case 'devoirs':
      return cadre(0, 30, 480, 400, ombre(240, 422, 200) + `<clipPath id="tab"><path d="M0 0H480V306H0Z"/></clipPath><g clip-path="url(#tab)">${pose(t, 'ecrire', 220, 482, 1.12, { cils, tenu: CRAYON })}</g>` + BUREAU)
    case 'dessin':
      return cadre(0, 20, 480, 410, ombre(330, 422, 120) + CHEVALET + ombre(128, 422, 70) + pose(t, 'peindre', 128, 424, 0.98, { cils, tenu: PINCEAU }) + POTS)
  }
}

/** Partie du corps montrée en gros sur les boutons de la garde-robe (x, y, côté). */
const CADRES = {
  tout: [-10, 38, 320, 420],
  tete: [40, 34, 220, 220],
  visage: [70, 88, 160, 160],
  haut: [70, 214, 160, 160],
  bas: [80, 300, 140, 155],
  pieds: [82, 372, 136, 82],
} as const
export type Cadrage = keyof typeof CADRES

const adresse = (svg: string) => 'data:image/svg+xml,' + encodeURIComponent(svg)

/** Garde les derniers dessins : le même enfant est souvent affiché plusieurs fois. */
const dejaFaits = new Map<string, string>()
function garder(cle: string, faire: () => string): string {
  let url = dejaFaits.get(cle)
  if (!url) {
    if (dejaFaits.size > 300) dejaFaits.clear()
    url = adresse(faire())
    dejaFaits.set(cle, url)
  }
  return url
}

export const avecCils = (id: string) => id === 'chloe'
const cleDe = (profil: Profil, t: Tenue) => (avecCils(profil.id) ? 'c' : '') + JSON.stringify(t)

/** Adresse de l'image de l'enfant dans une scène. */
export function imageScene(profil: Profil, s: SceneEnfant): string {
  const t = tenueDe(profil)
  return garder(s + cleDe(profil, t), () => scene(t, s, avecCils(profil.id)))
}

/** Adresse de l'image de l'enfant debout, en entier ou cadré sur ce qu'on lui met. */
export function imageEnfant(profil: Profil, t: Tenue, cadrage: Cadrage): string {
  const [x, y, l, h] = CADRES[cadrage]
  return garder(cadrage + cleDe(profil, t), () => cadre(x, y, l, h, (cadrage === 'tout' ? ombre(150, 440, 78) : '') + dessinerEnfant(t, 'debout', { cils: avecCils(profil.id) })))
}

/** Adresse du portrait de l'enfant (carré). */
export function imagePortrait(profil: Profil): string {
  const t = tenueDe(profil)
  const [x, y, c] = teteHaute(t) ? [40, 38, 220] : volumineux(t) ? [47, 54, 206] : [62, 84, 176]
  return garder('portrait' + cleDe(profil, t), () => cadre(x, y, c, c, dessinerEnfant(t, 'debout', { cils: avecCils(profil.id) })))
}

/** Adresse de la tête toute seule, sur fond transparent : le pilote de la course (carré de 256). */
export function imagePilote(profil: Profil): string {
  const t = tenueDe(profil)
  const [x, y, c] = teteHaute(t) || volumineux(t) ? [42, 40, 216] : [66, 72, 168]
  return garder('pilote' + cleDe(profil, t), () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${c} ${c}" width="256" height="256">${dessinerTete(t, { rit: true, cils: avecCils(profil.id) })}</svg>`)
}
