/**
 * Affiche le texte d'une page avec un petit arc sous chaque syllabe
 * et les lettres muettes en fin de mot en gris, comme dans les livres de CP.
 *
 * Écriture dans histoire.json (champ "syllabes") :
 *   « | » sépare les syllabes, « {…} » entoure les lettres muettes.
 *   Exemple : "C’es{t} sa|me|di." → C’es(t) sa‿me‿di.
 */

const PONCTUATION = /^([^\p{L}’'{]*)(.*?)([^\p{L}’'}]*)$/u

function Syllabe({ s }: { s: string }) {
  // Sépare la partie qu'on entend et les lettres muettes.
  const morceaux = s.split(/(\{[^}]*\})/).filter(Boolean)
  const sonore = morceaux.filter((m) => !m.startsWith('{')).join('')
  const muettes = morceaux.filter((m) => m.startsWith('{')).map((m) => m.slice(1, -1)).join('')
  return (
    <>
      {sonore && <span className="syl">{sonore}</span>}
      {muettes && <span className="muette">{muettes}</span>}
    </>
  )
}

function Mot({ mot, onToucher }: { mot: string; onToucher?: (mot: string) => void }) {
  const [, avant, coeur, apres] = mot.match(PONCTUATION) ?? ['', '', mot, '']
  // Les mots à trait d'union (cherchent-ils, ron-ron) : chaque partie a ses arcs.
  const parties = coeur.split('-')
  return (
    <span className="mot" onClick={() => onToucher?.(mot.replace(/[|{}]/g, ''))}>
      {avant && <span className="ponct">{avant}</span>}
      {parties.map((p, i) => (
        <span key={i}>
          {i > 0 && '-'}
          {p.split('|').map((s, j) => (
            <Syllabe key={j} s={s} />
          ))}
        </span>
      ))}
      {apres && <span className="ponct">{apres}</span>}
    </span>
  )
}

interface Props {
  syllabes?: string
  texte: string
  /** Appelé avec le mot (sans les marques de syllabes) quand l'enfant le touche. */
  onMot?: (mot: string) => void
}

export function TexteSyllabes({ syllabes, texte, onMot }: Props) {
  const mots = (syllabes ?? texte).split(/\s+/)
  return (
    <>
      {mots.map((m, i) => (
        <Mot key={i} mot={m} onToucher={onMot} />
      ))}
    </>
  )
}
