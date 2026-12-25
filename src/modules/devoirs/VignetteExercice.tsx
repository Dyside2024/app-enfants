import type { ReactNode } from 'react'

/** Un petit exemple de chaque exercice, pour le reconnaître sans lire son nom. */
const EXEMPLES: Record<string, ReactNode> = {
  'lis-touche': <><b className="dv-v-mot">lune</b><i>🌙</i></>,
  phrase: <><b className="dv-v-mot un">dort</b><b className="dv-v-mot deux">Alma</b></>,
  fluence: (
    <svg viewBox="0 0 100 100">
      <path d="M42 4h16v12H42zM76 16l9 9-8 8-9-9z" fill="#5d5a70" />
      <circle cx="50" cy="56" r="38" fill="#fff" stroke="#e8506a" strokeWidth="8" />
      <path d="M50 56V28A28 28 0 0 1 78 56z" fill="#ffd45e" />
      <path d="M50 56V30" stroke="#2d2a3e" strokeWidth="6" strokeLinecap="round" />
      <circle cx="50" cy="56" r="5" fill="#2d2a3e" />
    </svg>
  ),
  histoires: (
    <svg viewBox="0 0 140 100">
      <path d="M6 18Q38 6 70 20 102 6 134 18V92Q102 82 70 94 38 82 6 92z" fill="#1d7d58" />
      <path d="M13 16Q42 6 70 20V86Q42 74 13 84zM127 16Q98 6 70 20V86Q98 74 127 84z" fill="#fffaf0" />
      <path d="M24 32q18-4 34 2M24 46q18-4 34 2M24 60q14-3 24 0" stroke="#a9a4bc" strokeWidth="5" strokeLinecap="round" fill="none" />
      <text x="98" y="60" textAnchor="middle" fontSize="38">🦙</text>
    </svg>
  ),
  'cp-additions': <b className="dv-v-calcul">2<em>+</em>3</b>,
  'gs-syllabes': <><i>🥁</i><i className="petit">👏👏</i></>,
  'gs-rimes': <><i>🐰</i><i className="petit">🎵</i><i>🎄</i></>,
  'gs-premier-son': <><i>🐱</i><i className="petit">👂</i><i>🎩</i></>,
  'gs-lettres': <b className="dv-v-lettres"><em>A</em><em>B</em><em>C</em></b>,
  'gs-compter': <><i className="petit">🍎🍎🍎</i><b className="dv-v-calcul">3</b></>,
  'gs-ajouter': <><i className="petit">🍓🍓</i><b className="dv-v-calcul"><em>+</em></b><i className="petit">🍓</i></>,
  'gs-suites': <><i className="petit">🔴🔵🔴</i><b className="dv-v-trou">?</b></>,
}

export function VignetteExercice({ id, icone }: { id: string; icone: string }) {
  return <span className="dv-vignette" aria-hidden>{EXEMPLES[id] ?? <i>{icone}</i>}</span>
}
