import type { Profil } from '../../stockage/db'
import { HISTOIRES } from '../histoires/histoires'
import type { JeuId } from './jeux'

/**
 * L'image d'un jeu sur sa tuile : on y voit vraiment le jeu.
 * Les jeux en 3D ont une photo prise dans la partie : avec l'animal de l'enfant pour le grand saut
 * et la fusée (content/vignettes/<jeu>-<animal>.jpg), la même pour tous pour la course (course.jpg).
 * Les autres sont dessinés ici.
 */
const photos = import.meta.glob('../../../content/vignettes/*.jpg', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Le nom de fichier de chaque animal de profils/avatars.ts. */
const ANIMAUX: Record<string, string> = {
  '🦄': 'licorne', '🦁': 'lion', '🐱': 'chat', '🐶': 'chien', '🐼': 'panda', '🦊': 'renard',
  '🐸': 'grenouille', '🐰': 'lapin', '🐯': 'tigre', '🐻': 'ours', '🐨': 'koala', '🐵': 'singe',
  '🦖': 'dinosaure', '🐬': 'dauphin', '🦋': 'papillon', '🐧': 'pingouin', '🐢': 'tortue', '🦉': 'chouette',
}
const photo = (jeu: JeuId, avatar: string) =>
  photos[`../../../content/vignettes/${jeu === 'course' ? 'course' : `${jeu}-${ANIMAUX[avatar] ?? 'ours'}`}.jpg`]

const couverture = (HISTOIRES.find((h) => h.id === 'ou-est-alma') ?? HISTOIRES[0])
const imagePuzzle = couverture.images[couverture.couverture]

export function VignetteJeu({ jeu, profil }: { jeu: JeuId; profil: Profil }) {
  if (jeu === 'paires') return <Cartes />
  if (jeu === 'ballons') return <DesBallons />
  if (jeu === 'puzzle') return <Morceaux />
  if (jeu === 'blocs') return <DesBlocs />
  return <img className={`jx-vignette ${jeu}`} src={photo(jeu, profil.avatar)} alt="" draggable={false} />
}

function Cartes() {
  return (
    <span className="jx-vignette jx-v-cartes" aria-hidden>
      {['🐱', '', '🦊', '', '🐱', ''].map((animal, i) => (
        <i key={i} className={animal ? 'face' : ''}>{animal || '🐾'}</i>
      ))}
    </span>
  )
}

const BALLONS = [
  { x: 92, y: 96, r: 34, n: 2, c: '#e8506a' },
  { x: 160, y: 60, r: 38, n: 5, c: '#3a8ee6' },
  { x: 228, y: 104, r: 34, n: 3, c: '#f0a020' },
]
function DesBallons() {
  return (
    <svg className="jx-vignette" viewBox="0 0 320 220" preserveAspectRatio="xMidYMin slice" aria-hidden>
      <path fill="#a9dcfb" d="M-300-300H620V520H-300z" />
      <path fill="#fff" opacity=".9" d="M10 190a18 18 0 0 1 4-36 28 28 0 0 1 52-6 22 22 0 0 1 34 18 13 13 0 0 1 0 24zM226 40a13 13 0 0 1 3-26 20 20 0 0 1 38-4 16 16 0 0 1 24 13 9 9 0 0 1 0 17z" />
      {BALLONS.map((b) => (
        <g key={b.n}>
          <path d={`M${b.x} ${b.y + b.r}q10 26-2 48t2 50`} fill="none" stroke="#5d5a70" strokeWidth="2.5" />
          <ellipse cx={b.x} cy={b.y} rx={b.r * 0.9} ry={b.r} fill={b.c} />
          <path d={`M${b.x - 8} ${b.y + b.r + 8}h16l-8-12z`} fill={b.c} />
          <ellipse cx={b.x - b.r * 0.35} cy={b.y - b.r * 0.45} rx={b.r * 0.16} ry={b.r * 0.24} fill="#fff" opacity=".6" />
          <text x={b.x} y={b.y + 13} textAnchor="middle" fontSize="38" fontWeight="800" fill="#fff">{b.n}</text>
        </g>
      ))}
    </svg>
  )
}

function Morceaux() {
  return (
    <span className="jx-vignette jx-v-puzzle" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <i key={i} style={{ backgroundImage: `url("${imagePuzzle}")`, backgroundPosition: `${(i % 2) * 100}% ${i > 1 ? 100 : 0}%` }} />
      ))}
    </span>
  )
}

/** Colonne, ligne et couleur de chaque cube. */
const CUBES: [number, number, string][] = [
  [3, 0, '#8e6cef'], [4, 0, '#8e6cef'], [5, 0, '#8e6cef'], [4, 1, '#8e6cef'],
  [0, 3, '#e8506a'], [0, 4, '#e8506a'], [1, 4, '#e8506a'], [0, 5, '#3a8ee6'], [1, 5, '#3a8ee6'], [2, 5, '#3a8ee6'], [2, 4, '#3a8ee6'],
  [3, 5, '#f5c518'], [5, 5, '#2fb380'], [6, 5, '#2fb380'], [3, 4, '#f5c518'], [6, 4, '#2fb380'], [7, 4, '#f0803c'], [7, 5, '#f0803c'], [7, 3, '#f0803c'], [5, 4, '#2fb380'],
]
function DesBlocs() {
  return (
    <svg className="jx-vignette" viewBox="0 0 320 240" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path fill="#2c2850" d="M-300-300H620V240H-300z" />
      <path stroke="#fff" opacity=".07" strokeWidth="2" d="M0-300V240M40-300V240M80-300V240M120-300V240M160-300V240M200-300V240M240-300V240M280-300V240M320-300V240M0 0H320M0 40H320M0 80H320M0 120H320M0 160H320M0 200H320" />
      {CUBES.map(([c, l, couleur]) => (
        <g key={`${c}-${l}`} transform={`translate(${c * 40} ${l * 40})`}>
          <rect x="1.5" y="1.5" width="37" height="37" rx="8" fill={couleur} />
          <path d="M9 9h22" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".45" />
        </g>
      ))}
    </svg>
  )
}
