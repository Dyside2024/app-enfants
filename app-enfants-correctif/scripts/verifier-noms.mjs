// Vérifie que tous les fichiers du projet ont un nom accepté par Windows
// (sinon le dépôt ne se clone plus sur un PC). Lancé avant chaque construction.
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const RACINE = new URL('..', import.meta.url).pathname
const IGNORES = new Set(['node_modules', '.git', 'dist'])
const RESERVE = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/i
const INTERDIT = /[<>:"\\|?*\x00-\x1f]/

const erreurs = []
const vus = new Map()

function parcourir(dossier) {
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    if (IGNORES.has(e.name)) continue
    const chemin = join(dossier, e.name)
    const rel = relative(RACINE, chemin)
    if (RESERVE.test(e.name)) erreurs.push(`${rel} : nom réservé par Windows (ajouter un « _ »)`)
    if (INTERDIT.test(e.name)) erreurs.push(`${rel} : caractère interdit sous Windows`)
    if (/[ .]$/.test(e.name)) erreurs.push(`${rel} : finit par un espace ou un point`)
    const bas = rel.toLowerCase()
    if (vus.has(bas)) erreurs.push(`${rel} et ${vus.get(bas)} : ne diffèrent que par les majuscules`)
    else vus.set(bas, rel)
    if (e.isDirectory()) parcourir(chemin)
  }
}

parcourir(RACINE)
if (erreurs.length) {
  console.error('Noms de fichiers refusés par Windows :\n- ' + erreurs.join('\n- '))
  process.exit(1)
}
