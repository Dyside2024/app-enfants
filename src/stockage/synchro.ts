import { db, type Dessin, type EtatSynchro } from './db'
import { ecrireCode, hasard, lireAdresse, lireCode, ouvrirCoffre, type CodeFamille, type Coffre } from './coffre'
import { empreinte, estProfilDeDepart, fusionner, type Sorte } from './fusion'
import { nouvelIdDessin } from './dessins'
import { ESSAI } from './essai'

/*
 * Synchronisation entre les appareils de la famille, par une base Firebase (Realtime Database).
 *
 * - Chaque appareil garde toutes ses données : l'app marche toujours sans internet.
 * - Pour chaque donnée, on retient sa dernière version partagée (table etatSynchro).
 *   En comparant avec les données actuelles, on sait ce qui a été ajouté, changé ou
 *   supprimé ici, sans que les modules aient à s'en occuper.
 * - À chaque passage : on reçoit d'abord les nouveautés, puis on envoie les nôtres.
 * - Les réglages (voix, musique, code parent) restent propres à chaque appareil.
 *
 * Dans la base : familles/<famille>/lignes/<nom> = { m: date du serveur, v: version, d: données chiffrées }
 * Les grosses données (dessins) sont à part, dans familles/<famille>/contenu/<nom>.
 */

const TABLES = ['profils', 'dessins', 'devoirs', 'jeux'] as const
const LISTES: { sorte: Sorte; prefixe: string }[] = [
  { sorte: 'lues', prefixe: 'app-enfants-histoires-lues-' },
  { sorte: 'garage', prefixe: 'garage:' },
]
const PETIT = 20_000 // au-delà, la donnée est rangée dans « contenu »
const ENVOI_MAX = 2_000_000 // taille d'un envoi, en caractères
const APRES_CHANGEMENT_MS = 4_000
const ECART_MIN_MS = 20_000 // entre deux synchronisations automatiques
const REGULIER_MS = 60_000
const DEMANDE_MAX_MS = 60_000

interface Ligne {
  m: number
  v: string
  d?: string
}

/** Ce qui est chiffré : la clé de la donnée et sa valeur (null = supprimée). */
interface Contenu {
  cle: string
  valeur: unknown
}

export interface EtatAffiche {
  active: boolean
  enCours: boolean
  derniere?: number
  erreur?: string
}

let etat: EtatAffiche = { active: false, enCours: false }
const abonnes = new Set<() => void>()
const abonnesDonnees = new Set<() => void>()

function publier(changements: Partial<EtatAffiche>) {
  etat = { ...etat, ...changements }
  abonnes.forEach((f) => f())
}

export const etatSynchro = () => etat
export function suivreSynchro(f: () => void): () => void {
  abonnes.add(f)
  return () => abonnes.delete(f)
}
/** Prévient quand des données d'un autre appareil viennent d'arriver. */
export function suivreDonneesRecues(f: () => void): () => void {
  abonnesDonnees.add(f)
  return () => abonnesDonnees.delete(f)
}

// ---------- Les données de cet appareil ----------

const decouper = (cle: string): [Sorte, string] => {
  const i = cle.indexOf('/')
  return [cle.slice(0, i) as Sorte, cle.slice(i + 1)]
}
const tableDe = (sorte: Sorte) => TABLES.find((t) => t === sorte)
const listeDe = (sorte: Sorte) => LISTES.find((l) => l.sorte === sorte)

async function lireIci(cle: string): Promise<unknown> {
  const [sorte, id] = decouper(cle)
  const table = tableDe(sorte)
  if (table) return db.table(table).get(id)
  const brut = localStorage.getItem(listeDe(sorte)!.prefixe + id)
  try {
    return brut === null ? undefined : JSON.parse(brut)
  } catch {
    return undefined
  }
}

async function ecrireIci(cle: string, valeur: unknown): Promise<void> {
  const [sorte, id] = decouper(cle)
  const table = tableDe(sorte)
  if (table) await (valeur === null ? db.table(table).delete(id) : db.table(table).put(valeur))
  else if (valeur !== null) localStorage.setItem(listeDe(sorte)!.prefixe + id, JSON.stringify(valeur))
}

/** Toutes les données de l'appareil : clé → empreinte. */
async function empreintesIci(): Promise<Map<string, string>> {
  const toutes = new Map<string, string>()
  for (const table of TABLES) {
    // Une ligne à la fois : les dessins prennent beaucoup de mémoire.
    await db.table(table).each((ligne: { id: string }) => {
      toutes.set(`${table}/${ligne.id}`, empreinte(table, ligne))
    })
  }
  for (const { sorte, prefixe } of LISTES) {
    for (let i = 0; i < localStorage.length; i++) {
      const nom = localStorage.key(i)!
      if (!nom.startsWith(prefixe)) continue
      const cle = `${sorte}/${nom.slice(prefixe.length)}`
      const valeur = await lireIci(cle)
      if (valeur && typeof valeur === 'object') toutes.set(cle, empreinte(sorte, valeur))
    }
  }
  return toutes
}

// ---------- La base en ligne ----------

async function demander(serveur: string, chemin: string, options?: RequestInit): Promise<unknown> {
  let reponse: Response
  // iOS peut geler une demande quand on quitte l'app : sans limite de temps, on attendrait pour toujours.
  const arret = new AbortController()
  const limite = window.setTimeout(() => arret.abort(), DEMANDE_MAX_MS)
  try {
    reponse = await fetch(`https://${serveur}/${chemin}`, {
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: arret.signal,
      ...options,
    })
    if (reponse.ok) return await reponse.json()
  } catch {
    throw new Error("Pas de connexion à la base. L'appareil est peut-être hors ligne : on réessaiera tout seul.")
  } finally {
    window.clearTimeout(limite)
  }
  if (reponse.status === 401 || reponse.status === 403 || reponse.status === 400) {
    throw new Error('La base refuse l’accès : collez les règles dans l’onglet « Règles » de Firebase, puis touchez « Publier ».')
  }
  if (reponse.status === 404 || reponse.status === 423) throw new Error('Cette base est introuvable ou désactivée dans Firebase.')
  throw new Error(`La base ne répond pas bien (erreur ${reponse.status}). On réessaiera tout seul.`)
}

const lignesDepuis = async (serveur: string, famille: string, depuis: number) =>
  ((await demander(serveur, `familles/${famille}/lignes.json?orderBy=%22m%22&startAt=${depuis}`)) ?? {}) as Record<string, Ligne>

// ---------- Recevoir, puis envoyer ----------

async function recevoir(serveur: string, coffre: Coffre): Promise<boolean> {
  const config = await db.synchro.get('app')
  if (!config) return false
  const lignes = Object.entries(await lignesDepuis(serveur, coffre.famille, config.curseur + 1)).sort((a, b) => a[1].m - b[1].m)
  let recu = false
  for (const [nom, ligne] of lignes) {
    const connu = await db.etatSynchro.where('nom').equals(nom).first()
    if (connu?.version !== ligne.v) {
      const chiffre = ligne.d ?? ((await demander(serveur, `familles/${coffre.famille}/contenu/${nom}.json`)) as string | null)
      // Contenu déjà remplacé par une version plus récente : elle arrivera au prochain passage.
      if (chiffre) {
        let contenu: Contenu
        try {
          contenu = (await coffre.ouvrir(nom, chiffre)) as Contenu
          if (typeof contenu?.cle !== 'string') throw new Error('contenu inattendu')
        } catch (e) {
          // Une donnée abîmée ne doit pas bloquer toutes les autres : on la saute.
          console.warn('Synchronisation : une donnée illisible est ignorée.', e)
          continue
        }
        const { cle, valeur } = contenu
        if (await ranger(nom, ligne.v, cle, valeur)) recu = true
      }
    }
  }
  if (lignes.length) await db.synchro.update('app', { curseur: lignes[lignes.length - 1][1].m })
  return recu
}

/** Range une donnée reçue. Renvoie vrai si quelque chose a changé sur l'appareil. */
async function ranger(nom: string, version: string, cle: string, valeur: unknown): Promise<boolean> {
  const [sorte] = decouper(cle)
  if (!tableDe(sorte) && !listeDe(sorte)) return false // donnée d'une version plus récente de l'app
  return db.transaction('rw', db.tables, async () => {
    const ici = await lireIci(cle)
    const avant = await db.etatSynchro.get(cle)
    const empreinteIci = ici === undefined ? null : empreinte(sorte, ici)
    const empreinteRecue = valeur === null ? null : empreinte(sorte, valeur)
    // L'état retient toujours la version en ligne : si l'appareil garde autre chose, ce sera envoyé ensuite.
    await db.etatSynchro.put({ cle, nom, version, empreinte: empreinteRecue })
    if (empreinteIci === empreinteRecue) return false

    const changeIci = avant ? avant.empreinte !== empreinteIci : ici !== undefined
    if (ici === undefined) {
      // Supprimé ici : on ne le remet que s'il a été modifié ailleurs entre-temps.
      await ecrireIci(cle, valeur)
      return true
    }
    if (valeur === null) {
      // Supprimé ailleurs, mais modifié ici : on le garde (sauf un profil de départ jamais touché).
      if (changeIci && !(sorte === 'profils' && !avant && estProfilDeDepart(ici))) return false
      await ecrireIci(cle, null)
      return true
    }
    if (changeIci && sorte === 'dessins') {
      // Le même dessin continué sur deux appareils : on garde les deux.
      await db.dessins.add({ ...(ici as Dessin), id: nouvelIdDessin() })
    }
    // Records et histoires lues : toujours réunis, même si rien n'a changé ici.
    const reunir = changeIci || sorte === 'jeux' || sorte === 'lues'
    const garde = reunir ? fusionner(sorte, ici, valeur) : valeur
    if (empreinte(sorte, garde) === empreinteIci) return false
    await ecrireIci(cle, garde)
    return true
  })
}

async function envoyer(serveur: string, coffre: Coffre): Promise<void> {
  const ici = await empreintesIci()
  const etats = new Map((await db.etatSynchro.toArray()).map((e) => [e.cle, e]))
  const aEnvoyer = [...ici].filter(([cle, e]) => etats.get(cle)?.empreinte !== e).map(([cle]) => cle)
  for (const [cle, e] of etats) {
    // Une liste absente (localStorage vidé) n'est pas une suppression.
    if (e.empreinte !== null && !ici.has(cle) && tableDe(decouper(cle)[0])) aEnvoyer.push(cle)
  }

  let paquet: Record<string, unknown> = {}
  let faits: EtatSynchro[] = []
  let taille = 0
  const expedier = async () => {
    if (!faits.length) return
    await demander(serveur, `familles/${coffre.famille}.json`, {
      method: 'PATCH',
      body: JSON.stringify(paquet),
    })
    await db.etatSynchro.bulkPut(faits)
    paquet = {}
    faits = []
    taille = 0
  }
  for (const cle of aEnvoyer) {
    const [sorte] = decouper(cle)
    const valeur = (await lireIci(cle)) ?? null
    const nom = await coffre.nomDe(cle)
    const version = hasard(9)
    const chiffre = await coffre.fermer(nom, { cle, valeur } satisfies Contenu)
    const petit = chiffre.length <= PETIT
    if (faits.length && taille + chiffre.length > ENVOI_MAX) await expedier()
    paquet[`lignes/${nom}`] = { m: { '.sv': 'timestamp' }, v: version, ...(petit ? { d: chiffre } : {}) }
    paquet[`contenu/${nom}`] = petit ? null : chiffre
    faits.push({ cle, nom, version, empreinte: valeur === null ? null : empreinte(sorte, valeur) })
    taille += chiffre.length
  }
  await expedier()
}

// ---------- Déroulement ----------

let passage: Promise<void> | null = null
let dernierEssai = 0
let minuterie: number | undefined

/** Une synchronisation complète (une seule à la fois). */
export function synchroniser(): Promise<void> {
  passage ??= (async () => {
    dernierEssai = Date.now()
    try {
      const config = await db.synchro.get('app')
      if (!config) return
      publier({ active: true, enCours: true })
      const code = lireCode(config.code)
      const coffre = await ouvrirCoffre(code.secret)
      if (await recevoir(code.serveur, coffre)) abonnesDonnees.forEach((f) => f())
      await envoyer(code.serveur, coffre)
      const derniere = Date.now()
      await db.synchro.update('app', { derniere })
      publier({ derniere, erreur: undefined })
    } catch (e) {
      publier({ erreur: e instanceof Error && e.message ? e.message : 'La synchronisation a échoué. On réessaiera tout seul.' })
    } finally {
      publier({ enCours: false })
      passage = null
    }
  })()
  return passage
}

function programmer() {
  if (!etat.active || minuterie !== undefined) return
  const attente = Math.max(APRES_CHANGEMENT_MS, dernierEssai + ECART_MIN_MS - Date.now())
  minuterie = window.setTimeout(() => {
    minuterie = undefined
    void synchroniser()
  }, attente)
}

/** À appeler une fois au lancement de l'app. */
export function activerSynchro(): void {
  if (ESSAI) return // la version d'essai n'envoie jamais rien à la famille
  for (const table of TABLES) {
    db.table(table).hook('creating', () => programmer())
    db.table(table).hook('updating', () => programmer())
    db.table(table).hook('deleting', () => programmer())
  }
  void db.synchro.get('app').then((config) => {
    if (!config) return
    publier({ active: true, derniere: config.derniere })
    void synchroniser()
  })
  // On envoie en quittant l'app, on reçoit en y revenant, et régulièrement entre les deux.
  document.addEventListener('visibilitychange', () => {
    if (etat.active) void synchroniser()
  })
  window.addEventListener('online', () => {
    if (etat.active) void synchroniser()
  })
  window.setInterval(() => {
    if (etat.active && document.visibilityState === 'visible' && Date.now() - dernierEssai > ECART_MIN_MS) void synchroniser()
  }, REGULIER_MS)
}

async function brancher(code: CodeFamille): Promise<void> {
  if (ESSAI) throw new Error('Pas de synchronisation dans la version d’essai.')
  await db.transaction('rw', [db.synchro, db.etatSynchro], async () => {
    await db.etatSynchro.clear()
    await db.synchro.put({ id: 'app', code: ecrireCode(code), curseur: 0 })
  })
  publier({ active: true, erreur: undefined, derniere: undefined })
  await synchroniser()
}

/** Premier appareil : crée la famille dans la base dont on donne l'adresse. */
export async function creerFamille(adresse: string): Promise<void> {
  const code = { serveur: lireAdresse(adresse), secret: hasard(32) }
  const { famille } = await ouvrirCoffre(code.secret)
  await lignesDepuis(code.serveur, famille, 0) // vérifie l'adresse et les règles avant d'activer
  await brancher(code)
}

/** Autres appareils : rejoint la famille avec le code du premier. */
export async function rejoindreFamille(texte: string): Promise<void> {
  const code = lireCode(texte)
  const { famille } = await ouvrirCoffre(code.secret)
  const lignes = await lignesDepuis(code.serveur, famille, 0)
  if (Object.keys(lignes).length === 0) {
    throw new Error('Aucune donnée pour ce code. Sur le premier appareil, touchez « Synchroniser maintenant », puis réessayez.')
  }
  await brancher(code)
}

export async function codeFamille(): Promise<string | undefined> {
  return (await db.synchro.get('app'))?.code
}

/** Arrête la synchronisation sur cet appareil. Les données y restent. */
export async function arreterSynchro(): Promise<void> {
  await passage
  await db.transaction('rw', [db.synchro, db.etatSynchro], async () => {
    await db.synchro.clear()
    await db.etatSynchro.clear()
  })
  publier({ active: false, erreur: undefined, derniere: undefined })
}
