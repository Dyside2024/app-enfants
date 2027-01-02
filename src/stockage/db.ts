import Dexie, { type Table } from 'dexie'
import type { AncienAnimal, Animal, Suiveur } from '../animaux/etat'
import type { Tenue } from '../personnage/tenue'
import { nomLocal } from './essai'

/** Niveau scolaire, utilisé pour filtrer jeux, fiches et histoires. */
export type Niveau = 'maternelle' | 'cp'

export interface Profil {
  id: string
  prenom: string
  /** L'animal de l'enfant : son héros dans Le grand saut et la fusée. */
  avatar: string
  couleur: string
  niveau: Niveau
  /** Devoirs : sons vus à l'école, cochés par les parents (absent = sons des périodes 1 et 2). */
  sonsVus?: string[]
  /** Vêtements, accessoires et déguisement du personnage (absent = tenue de départ, voir personnage/tenue.ts). */
  tenue?: Tenue
  /** Ce qu'il a gagné avec les quêtes (voir personnage/verrous.ts). */
  cadeaux?: string[]
  /** Ses animaux de compagnie, et celui qui le suit (voir animaux/etat.ts). */
  animaux?: Animal[]
  suiveur?: Suiveur
  /** Le seul animal des premières versions : on le lit encore, on ne l'écrit plus. */
  animal?: AncienAnimal
  /** Le carnet de l'animalerie : un jeton par empreinte (absent = pas encore de carnet). */
  empreintes?: string[]
  /** Les quêtes réussies depuis la première adoption, pour gagner des colliers. */
  quetesAnimal?: string[]
  /** Quand il a changé de tenue, de couleur ou d'animal pour la dernière fois : entre deux appareils, le plus récent l'emporte. */
  modifie?: number
}

/** Réglages de l'app, communs à tous les profils (une seule ligne, id 'app'). */
export interface Reglages {
  id: 'app'
  /** Code à 4 chiffres de l'espace parent. Absent tant qu'il n'a pas été créé. */
  codeParent?: string
  /** Lecture à voix haute des boutons et consignes. */
  voix: boolean
  /** Petite musique d'ambiance dans chaque espace (jamais dans les histoires). */
  musique: boolean
}

/** Un dessin de la galerie d'un enfant. */
export interface Dessin {
  id: string
  profilId: string
  /** Coloriage utilisé (nom du fichier dans content/coloriages), absent pour une page blanche. */
  coloriage?: string
  /** La peinture de l'enfant (image PNG transparente, en texte « data URL »). */
  peinture: string
  cree: number
  modifie: number
}

/** Le résultat d'une séance de devoirs (étoiles gagnées, record de lecture…). */
export interface ResultatDevoir {
  id: string
  profilId: string
  /** Nom de l'exercice (son-cache, fabrique, lis-touche, phrase, fluence-mots, histoire:lama…). */
  exercice: string
  date: number
  reussis: number
  total: number
}

/** Le record d'un enfant à un jeu, pour un niveau donné. */
export interface RecordJeu {
  /** profilId:jeu:niveau */
  id: string
  profilId: string
  /** Nom du jeu (paires, ballons, puzzle). */
  jeu: string
  niveau: number
  /** Meilleur score (selon le jeu : le plus petit ou le plus grand). */
  meilleur: number
  parties: number
  date: number
}

/** Le branchement de cet appareil à la famille (une seule ligne, id 'app'). Absent = pas de synchronisation. */
export interface ConfigSynchro {
  id: 'app'
  /** Code famille (secret) : adresse de la base en ligne et clé de chiffrement. */
  code: string
  /** Date (du serveur) de la dernière nouveauté reçue. */
  curseur: number
  derniere?: number
}

/** La dernière version partagée de chaque donnée. */
export interface EtatSynchro {
  /** sorte/id, par exemple « dessins/d-abc » */
  cle: string
  /** Nom de la donnée dans la base en ligne. */
  nom: string
  version: string
  /** null : donnée supprimée. */
  empreinte: string | null
}

export const PROFILS_DE_DEPART: Profil[] = [
  { id: 'chloe', prenom: 'Chloé', avatar: '🦄', couleur: '#e85d9e', niveau: 'cp' },
  { id: 'liam', prenom: 'Liam', avatar: '🦁', couleur: '#f39c12', niveau: 'maternelle' },
]

export const REGLAGES_PAR_DEFAUT: Reglages = { id: 'app', voix: true, musique: true }

/**
 * Base de données locale (IndexedDB) de l'app.
 * Règle : les modules ne lisent et n'écrivent jamais ici directement,
 * ils passent par les fonctions de src/stockage/.
 */
class BaseApp extends Dexie {
  profils!: Table<Profil, string>
  reglages!: Table<Reglages, string>
  dessins!: Table<Dessin, string>
  devoirs!: Table<ResultatDevoir, string>
  jeux!: Table<RecordJeu, string>
  synchro!: Table<ConfigSynchro, string>
  etatSynchro!: Table<EtatSynchro, string>

  constructor() {
    super(nomLocal('app-enfants'))
    this.version(1).stores({
      profils: 'id',
    })
    this.version(2).stores({
      profils: 'id',
      reglages: 'id',
    })
    this.version(3).stores({
      profils: 'id',
      reglages: 'id',
      dessins: 'id, profilId',
    })
    this.version(4).stores({
      profils: 'id',
      reglages: 'id',
      dessins: 'id, profilId',
      devoirs: 'id, profilId',
    })
    this.version(5).stores({
      profils: 'id',
      reglages: 'id',
      dessins: 'id, profilId',
      devoirs: 'id, profilId',
      jeux: 'id, profilId',
    })
    this.version(6).stores({
      synchro: 'id',
      etatSynchro: 'cle, nom',
    })
    // Premier lancement sur cet appareil : on crée les profils de départ.
    this.on('populate', (tx) => {
      tx.table('profils').bulkAdd(PROFILS_DE_DEPART)
      tx.table('reglages').add(REGLAGES_PAR_DEFAUT)
    })
  }
}

export const db = new BaseApp()

/** Demande à iOS de ne pas effacer les données de l'app. */
export async function demanderStockagePersistant(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
