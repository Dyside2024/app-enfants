import { arreterEnregistree, fichiersPour, jouerEnregistree, preparerEnregistree } from './voixEnregistrees'

/**
 * Tout ce que l'app dit vient des voix enregistrées d'avance (content/voix/*.mp3).
 * La voix de synthèse de l'iPad/iPhone n'est plus jamais utilisée : une phrase
 * qui n'a pas d'enregistrement est dite morceau par morceau, et ce qui manque reste muet.
 */

let voixActive = true

/** Active ou coupe la voix (réglage de l'espace parent). */
export function reglerVoix(active: boolean) {
  voixActive = active
  if (!active) taire()
}

/** La voix est-elle activée par les parents ? */
export function voixDisponible() {
  return voixActive
}

/** Prépare la voix de ce texte, qui sera sans doute demandée bientôt. */
export function preparerVoix(texte: string) {
  const urls = fichiersPour(texte)
  if (urls) preparerEnregistree(urls)
}

/**
 * Lit un texte à voix haute avec les voix enregistrées.
 * `demande` : l'enfant l'a demandé lui-même (haut-parleur, mot touché dans une histoire). On le lit
 * même si les parents ont coupé la lecture des boutons.
 */
export function parler(texte: string, demande = false) {
  if (!voixActive && !demande) return
  taire()
  const urls = fichiersPour(texte)
  if (urls) jouerEnregistree(urls, { echec: () => {} })
}

/**
 * Lit un texte, puis appelle `fin` quand la voix a terminé.
 * Renvoie une fonction qui annule (la voix se tait et `fin` n'est pas appelée).
 * Si la voix est coupée ou s'il n'y a rien à dire, `fin` est appelée un peu plus tard.
 * `demande` : comme pour `parler`.
 */
export function parlerPuis(texte: string, fin: () => void, demande = false): () => void {
  let fini = false
  const terminer = () => {
    if (fini) return
    fini = true
    clearTimeout(secours)
    fin()
  }
  const active = voixActive || demande
  const urls = active ? fichiersPour(texte) : null
  // Filet de sécurité si le son ne se charge pas ou ne signale pas sa fin.
  let secours = setTimeout(terminer, urls ? 5000 + texte.length * 110 : active ? 300 : 1000 + texte.length * 60)
  if (!urls) {
    return () => {
      fini = true
      clearTimeout(secours)
    }
  }
  taire()
  jouerEnregistree(urls, {
    // Le son se charge : on recale le filet de sécurité sur sa vraie durée.
    debut: (duree) => {
      clearTimeout(secours)
      secours = setTimeout(terminer, duree * 1000 + 1500)
    },
    fin: terminer,
    echec: terminer,
  })
  return () => {
    fini = true
    clearTimeout(secours)
    arreterEnregistree()
  }
}

/** Fait taire la voix. */
export function taire() {
  arreterEnregistree()
}
