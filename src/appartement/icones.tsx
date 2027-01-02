import type { AccesId, CoinId } from './plan'

/** Les images des bulles et des raccourcis : dessinées pour être comprises sans lire. */
const DESSINS: Record<AccesId | CoinId | 'sonnette', React.ReactNode> = {
  histoires: (
    <>
      <path d="M6 14Q19 8 32 14Q45 8 58 14V52Q45 46 32 52Q19 46 6 52Z" fill="#6a4bd0" stroke="#6a4bd0" strokeWidth="4" strokeLinejoin="round" />
      <path d="M9 13Q20 8 31 14V48Q20 42 9 47ZM55 13Q44 8 33 14V48Q44 42 55 47Z" fill="#fffaf0" />
      <path d="M14 21q6-2 12 0M14 28q6-2 12 0M14 35q6-2 9 0" stroke="#c9bdf0" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M44 17l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffc94a" />
    </>
  ),
  jeux: (
    <>
      <rect x="5" y="9" width="54" height="46" rx="8" fill="#2b2c35" />
      <rect x="10" y="14" width="44" height="36" rx="4" fill="#43c79a" />
      <path d="M22 24h20q10 0 10 12 0 9-6 9-4 0-7-6H25q-3 6-7 6-6 0-6-9 0-12 10-12z" fill="#fff" />
      <path d="M23 28v8M19 32h8" stroke="#2b2c35" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="39" cy="34" r="3" fill="#e8483f" />
      <circle cx="45" cy="30" r="3" fill="#3a8ee6" />
    </>
  ),
  dessin: (
    <>
      <path d="M32 8C16 8 5 18 5 32s11 24 25 24c5 0 6-4 4-7-3-5 0-9 6-9h8c7 0 11-4 11-11C59 16 47 8 32 8Z" fill="#f3d9b0" stroke="#d9a866" strokeWidth="3" />
      <circle cx="18" cy="28" r="5.5" fill="#e8483f" />
      <circle cx="29" cy="18" r="5.5" fill="#ffc94a" />
      <circle cx="43" cy="20" r="5.5" fill="#3a8ee6" />
      <circle cx="18" cy="41" r="5.5" fill="#2fb380" />
      <path d="M58 34 38 56l-7 3 2-8 20-21z" fill="#f0803c" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    </>
  ),
  devoirs: (
    <>
      <path d="M23 14v-3q0-5 5-5h8q5 0 5 5v3" fill="none" stroke="#2c74c4" strokeWidth="4.5" />
      <rect x="8" y="13" width="48" height="45" rx="9" fill="#3a8ee6" />
      <path d="M8 22q0-9 9-9h30q9 0 9 9v7q0 8-9 8H17q-9 0-9-8z" fill="#2c74c4" />
      <path d="M20 28v14M44 28v14" stroke="#ffd84d" strokeWidth="5" strokeLinecap="round" />
      <rect x="21" y="43" width="22" height="11" rx="4" fill="#7dbbf7" />
    </>
  ),
  sortir: (
    <>
      <rect x="10" y="4" width="36" height="56" rx="4" fill="#8a5a36" />
      <path d="M15 9h26v51H15z" fill="#a8e0f7" />
      <circle cx="35" cy="20" r="6" fill="#ffc94a" />
      <path d="M15 44q13-9 26 0v16H15z" fill="#7cc46a" />
      <path d="M15 9l15 7v48l-15-4z" fill="#5fae9a" />
      <circle cx="26" cy="39" r="2.6" fill="#ffe08a" />
      <path d="M44 40h12M51 33l7 7-7 7" stroke="#d99a2b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  table: (
    <>
      <circle cx="32" cy="32" r="18" fill="#fff" stroke="#9fd0e6" strokeWidth="4" />
      <circle cx="28" cy="33" r="7" fill="#e8604a" />
      <circle cx="38" cy="29" r="5" fill="#7fb04a" />
      <circle cx="37" cy="38" r="4" fill="#f2c14e" />
      <path d="M8 12v10q0 5 4 5v25M12 12v10M16 12v10q0 5-4 5" stroke="#8d95a8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M53 52V12q6 5 6 14 0 7-6 8" fill="#c3cad8" stroke="#8d95a8" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  balles: (
    <>
      <path d="M4 36h56v8q0 14-14 14H18Q4 58 4 44z" fill="#5fae6f" />
      <circle cx="13" cy="33" r="8.5" fill="#fffdf8" stroke="#d9c4a2" strokeWidth="1.5" />
      <circle cx="29" cy="31" r="8.5" fill="#c39a6b" />
      <circle cx="45" cy="33" r="8.5" fill="#e9d7bb" stroke="#d9c4a2" strokeWidth="1.5" />
      <circle cx="21" cy="17" r="7" fill="#e9d7bb" stroke="#d9c4a2" strokeWidth="1.5" />
      <circle cx="42" cy="11" r="7" fill="#fffdf8" stroke="#d9c4a2" strokeWidth="1.5" />
      <path d="M4 38h56" stroke="#6fc07f" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  lit: (
    <>
      <path d="M6 12v44M58 34v22" stroke="#b98f63" strokeWidth="6" strokeLinecap="round" />
      <path d="M6 46h52" stroke="#b98f63" strokeWidth="8" />
      <rect x="10" y="26" width="17" height="12" rx="5" fill="#fff" stroke="#c9d6e6" strokeWidth="2.5" />
      <path d="M22 42V36q0-7 8-7h19q9 0 9 9v4z" fill="#8e6cef" />
      <path d="M44 6h9l-9 10h9" stroke="#6a62b8" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </>
  ),
  fenetre: (
    <>
      <rect x="8" y="6" width="48" height="50" rx="4" fill="#9adcf7" stroke="#fff" strokeWidth="5" />
      <rect x="5.5" y="3.5" width="53" height="55" rx="6" fill="none" stroke="#c98d52" strokeWidth="3.5" />
      <circle cx="44" cy="18" r="6" fill="#ffd15c" />
      <path d="M11 53V42l8-7 8 7v5l9-8 9 8v6z" fill="#7d8fb3" />
      <path d="M32 8v46M10 30h44" stroke="#fff" strokeWidth="4" />
      <path d="M15 19q4-4 7 0 3-4 7 0" stroke="#4a5f8a" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </>
  ),
  sonnette: (
    <>
      <path d="M32 8a4 4 0 0 1 4 4q12 3 12 17 0 12 6 17H10q6-5 6-17 0-14 12-17a4 4 0 0 1 4-4z" fill="#ffc531" />
      <path d="M22 30q0-9 8-11" stroke="#fff3b8" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="32" cy="53" r="6" fill="#d99a2b" />
      <path d="M7 16q-4 8-2 17M57 16q4 8 2 17" stroke="#e8483f" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </>
  ),
  habiller: (
    <>
      <path d="M32 20v-4q6-2 4-7-4-5-8-1" fill="none" stroke="#7b8398" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M23 20 6 30l6 13 7-3v18h26V40l7 3 6-13-17-10q-9 8-18 0z" fill="#e85d9e" stroke="#e85d9e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 50C20 42 24 32 32 38c8-6 12 4 0 12z" fill="#fff" />
    </>
  ),
  sauter: (
    <>
      <path d="M5 30v28M5 46h54v12" stroke="#a9713f" strokeWidth="5" strokeLinecap="round" fill="none" />
      <rect x="8" y="42" width="50" height="10" rx="5" fill="#fff" stroke="#d9cdbb" strokeWidth="2" />
      <path d="M24 41h30q5 0 5 6v5H24z" fill="#e8704a" />
      <circle cx="34" cy="11" r="7" fill="#8d5637" />
      <path d="M34 19v10M34 20l-10-7M34 20l10-7M34 29l-7 6M34 29l7 6" stroke="#f0803c" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M14 34l-4-5M54 34l4-5" stroke="#ffc94a" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  dents: (
    <>
      <path d="M13 14C20 7 27 13 32 13s12-6 19 1 3 20 0 27c-2 5-4 13-8 13s-4-14-11-14-7 14-11 14-6-8-8-13c-3-7-7-20 0-27z" fill="#fff" stroke="#a9c9dc" strokeWidth="3" />
      <path d="M58 20 30 40" stroke="#2fb380" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M34 28 22 37l4 6 12-9z" fill="#7cc7ee" stroke="#7cc7ee" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 24l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffc94a" />
    </>
  ),
  animaux: (
    <g fill="#e8743a">
      <ellipse cx="32" cy="42" rx="15" ry="13" />
      <ellipse cx="12" cy="29" rx="6.5" ry="8.5" />
      <ellipse cx="25" cy="16" rx="6.5" ry="9" />
      <ellipse cx="40" cy="16" rx="6.5" ry="9" />
      <ellipse cx="53" cy="29" rx="6.5" ry="8.5" />
    </g>
  ),
  guitare: (
    <>
      <path d="M39 21L56 4l5 5-17 17z" fill="#8a5a36" />
      <path d="M40 20q8 2 6 10-2 5-7 7-1 14-12 19Q15 61 7 53 0 45 6 34 11 25 23 24q3-6 8-7 6 0 9 3z" fill="#23232b" />
      <circle cx="25" cy="39" r="6" fill="#e8c766" />
      <path d="M25 39L52 12" stroke="#fff" strokeWidth="2" />
    </>
  ),
  bain: (
    <>
      <circle cx="30" cy="20" r="10" fill="#8d5637" />
      <path d="M20 18q0-11 10-11t10 11q-10-6-20 0z" fill="#2e1a12" />
      <path d="M26 22q4 4 8 0" stroke="#2e1a12" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M6 36h52v5q0 14-14 14H20Q6 55 6 41z" fill="#3a8ee6" />
      <path d="M16 54l-3 5M48 54l3 5" stroke="#2c74c4" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M7 38a6 6 0 0 1 5-9 7 7 0 0 1 12-1 7 7 0 0 1 12 0 7 7 0 0 1 12 0 6 6 0 0 1 9 10z" fill="#fff" stroke="#bfe3f2" strokeWidth="2" />
      <circle cx="50" cy="16" r="4.5" fill="#bfe9f7" />
      <circle cx="57" cy="7" r="3" fill="#bfe9f7" />
    </>
  ),
}

export function Icone({ id }: { id: AccesId | CoinId | 'sonnette' }) {
  return (
    <svg className="ap-icone" viewBox="0 0 64 64" aria-hidden>
      {DESSINS[id]}
    </svg>
  )
}
