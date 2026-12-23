/*
 * Le « coffre » de la synchronisation : code famille et chiffrement.
 *
 * Le code famille contient l'adresse de la base en ligne et un secret tiré au hasard.
 * Tout est chiffré sur l'appareil avec ce secret avant de partir : la base en ligne
 * ne contient ni prénom, ni dessin lisible, et le code n'y est jamais envoyé.
 */

export interface CodeFamille {
  /** Serveur de la base Firebase, par exemple « xxx-default-rtdb.europe-west1.firebasedatabase.app ». */
  serveur: string
  secret: string
}

const PREFIXE = 'FAMILLE-'
const SERVEUR = /^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebasedatabase\.app|firebaseio\.com)$/

const encodeur = new TextEncoder()
const decodeur = new TextDecoder()

export function enBase64Url(octets: Uint8Array): string {
  let texte = ''
  for (let i = 0; i < octets.length; i += 0x8000) texte += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(texte).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function depuisBase64Url(texte: string): Uint8Array<ArrayBuffer> {
  const brut = atob(texte.replace(/-/g, '+').replace(/_/g, '/'))
  const octets = new Uint8Array(brut.length)
  for (let i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i)
  return octets
}

export function hasard(octets: number): string {
  return enBase64Url(crypto.getRandomValues(new Uint8Array(octets)))
}

/** Lit l'adresse de la base copiée depuis Firebase. */
export function lireAdresse(texte: string): string {
  const serveur = texte.trim().toLowerCase().replace(/^https:\/\//, '').replace(/[/?#].*$/, '')
  if (!SERVEUR.test(serveur)) {
    throw new Error("Ce n'est pas l'adresse de la base. Elle finit par « firebasedatabase.app » ou « firebaseio.com ».")
  }
  return serveur
}

export function ecrireCode({ serveur, secret }: CodeFamille): string {
  return PREFIXE + enBase64Url(encodeur.encode(`${secret}.${serveur}`))
}

export function lireCode(texte: string): CodeFamille {
  const erreur = new Error('Ce code famille est incomplet ou incorrect. Copiez-le en entier depuis le premier appareil.')
  const net = texte.replace(/\s+/g, '')
  if (!net.startsWith(PREFIXE)) throw erreur
  let clair: string
  try {
    clair = decodeur.decode(depuisBase64Url(net.slice(PREFIXE.length)))
  } catch {
    throw erreur
  }
  const point = clair.indexOf('.')
  const secret = clair.slice(0, point)
  const serveur = clair.slice(point + 1)
  if (!/^[\w-]{43}$/.test(secret) || !SERVEUR.test(serveur)) throw erreur
  return { serveur, secret }
}

export interface Coffre {
  /** Adresse (impossible à deviner) des données de la famille dans la base. */
  famille: string
  /** Nom d'une donnée dans la base, sans rien révéler de ce que c'est. */
  nomDe: (cle: string) => Promise<string>
  fermer: (nom: string, valeur: unknown) => Promise<string>
  ouvrir: (nom: string, texte: string) => Promise<unknown>
}

export async function ouvrirCoffre(secret: string): Promise<Coffre> {
  const base = await crypto.subtle.importKey('raw', depuisBase64Url(secret), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const pour = (usage: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encodeur.encode(`app-enfants ${usage}`) })
  const famille = enBase64Url(new Uint8Array(await crypto.subtle.deriveBits(pour('famille'), base, 256)))
  const cleNoms = await crypto.subtle.deriveKey(pour('noms'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign'])
  const cleDonnees = await crypto.subtle.deriveKey(pour('donnees'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

  return {
    famille,
    nomDe: async (cle) => enBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', cleNoms, encodeur.encode(cle)))),
    fermer: async (nom, valeur) => {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const chiffre = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: encodeur.encode(nom) },
        cleDonnees,
        encodeur.encode(JSON.stringify(valeur)),
      )
      const tout = new Uint8Array(12 + chiffre.byteLength)
      tout.set(iv)
      tout.set(new Uint8Array(chiffre), 12)
      return enBase64Url(tout)
    },
    ouvrir: async (nom, texte) => {
      const tout = depuisBase64Url(texte)
      const clair = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: tout.subarray(0, 12), additionalData: encodeur.encode(nom) },
        cleDonnees,
        tout.subarray(12),
      )
      return JSON.parse(decodeur.decode(clair))
    },
  }
}
