// Vérifie les textes des histoires avant chaque construction :
// le texte découpé en syllabes (champ « syllabes ») doit s'afficher
// exactement comme le texte normal (champ « texte »).
// Exemple de faute attrapée : « cher|che{n}t » s'affichait « cherchetn ».
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RACINE = fileURLToPath(new URL('..', import.meta.url))
const HISTOIRES = join(RACINE, 'content', 'histoires')
const PONCTUATION = /^([^\p{L}’'{]*)(.*?)([^\p{L}’'}]*)$/u

// Même règle que src/modules/histoires/TexteSyllabes.tsx :
// dans une syllabe, les lettres muettes {…} sont affichées à la fin.
function syllabe(s) {
  const morceaux = s.split(/(\{[^}]*\})/).filter(Boolean)
  const sonore = morceaux.filter((m) => !m.startsWith('{')).join('')
  const muettes = morceaux.filter((m) => m.startsWith('{')).map((m) => m.slice(1, -1)).join('')
  return sonore + muettes
}

function affiche(syllabes) {
  return syllabes
    .split(/\s+/)
    .filter(Boolean)
    .map((mot) => {
      const [, avant, coeur, apres] = mot.match(PONCTUATION) ?? ['', '', mot, '']
      const parties = coeur.split('-').map((p) => p.split('|').map(syllabe).join(''))
      return avant + parties.join('-') + apres
    })
    .join(' ')
}

const erreurs = []
for (const dossier of readdirSync(HISTOIRES)) {
  const fichier = join(HISTOIRES, dossier, 'histoire.json')
  if (!existsSync(fichier)) continue
  const histoire = JSON.parse(readFileSync(fichier, 'utf8'))
  for (const page of histoire.pages ?? []) {
    if (!page.syllabes) continue
    const texte = page.texte.split(/\s+/).filter(Boolean).join(' ')
    const vu = affiche(page.syllabes)
    if (vu !== texte) {
      erreurs.push(`${dossier}, page ${page.id} :\n    texte    : ${texte}\n    affiché  : ${vu}`)
    }
    // Une lettre muette doit être en fin de syllabe : « che{nt} », pas « che{n}t ».
    const milieu = page.syllabes.match(/\{[^}]*\}\p{L}/u)
    if (milieu) erreurs.push(`${dossier}, page ${page.id} : lettre muette au milieu d'une syllabe (« ${milieu[0]} »)`)
  }
}

if (erreurs.length) {
  console.error('Fautes dans les textes des histoires :\n  ' + erreurs.join('\n  '))
  process.exit(1)
}
console.log('Textes des histoires : tout est juste.')
