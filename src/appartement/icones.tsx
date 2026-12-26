import type { AccesId } from './plan'

/** Les images des bulles et des raccourcis : dessinées pour être comprises sans lire. */
const DESSINS: Record<AccesId, React.ReactNode> = {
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
  habiller: (
    <>
      <path d="M32 20v-4q6-2 4-7-4-5-8-1" fill="none" stroke="#7b8398" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M23 20 6 30l6 13 7-3v18h26V40l7 3 6-13-17-10q-9 8-18 0z" fill="#e85d9e" stroke="#e85d9e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 50C20 42 24 32 32 38c8-6 12 4 0 12z" fill="#fff" />
    </>
  ),
}

export function Icone({ id }: { id: AccesId }) {
  return (
    <svg className="ap-icone" viewBox="0 0 64 64" aria-hidden>
      {DESSINS[id]}
    </svg>
  )
}
