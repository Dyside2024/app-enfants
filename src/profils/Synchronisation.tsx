import { useState, useSyncExternalStore } from 'react'
import {
  arreterSynchro,
  codeFamille,
  creerFamille,
  etatSynchro,
  rejoindreFamille,
  suivreSynchro,
  synchroniser,
} from '../stockage/synchro'
import { ESSAI } from '../stockage/essai'
import regles from '../../docs/firebase-regles.json?raw'
import './synchronisation.css'

type Choix = 'premier' | 'autre'

async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte)
    return true
  } catch {
    return false
  }
}

/** Espace parent : partager les données entre l'iPad, l'iPhone et l'ordinateur. */
export function Synchronisation() {
  const etat = useSyncExternalStore(suivreSynchro, etatSynchro)
  const [choix, setChoix] = useState<Choix | null>(null)
  const [saisie, setSaisie] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [code, setCode] = useState('')

  const choisir = (c: Choix | null) => {
    setChoix(c)
    setSaisie('')
    setErreur('')
    setMessage('')
  }

  const valider = async () => {
    setOccupe(true)
    setErreur('')
    try {
      await (choix === 'premier' ? creerFamille(saisie) : rejoindreFamille(saisie))
      choisir(null)
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'La synchronisation n’a pas pu démarrer.')
    } finally {
      setOccupe(false)
    }
  }

  const montrerCode = async () => {
    const c = (await codeFamille()) ?? ''
    setCode(c)
    setMessage((await copier(c)) ? 'Code copié. Collez-le sur l’autre appareil.' : 'Copiez ce code sur l’autre appareil.')
  }

  const arreter = async () => {
    if (!window.confirm('Arrêter la synchronisation sur cet appareil ? Les données déjà présentes y restent.')) return
    await arreterSynchro()
    setCode('')
    setMessage('')
  }

  if (ESSAI) {
    return (
      <section className="synchro">
        <h2>Synchronisation</h2>
        <p className="aide">
          Coupée dans la version d’essai : rien de ce que vous faites ici n’arrive dans l’app des enfants. Pour essayer avec leurs
          données, faites « Sauvegarder les données » dans la vraie app, puis « Restaurer une sauvegarde » ici.
        </p>
      </section>
    )
  }

  if (etat.active) {
    return (
      <section className="synchro">
        <h2>Synchronisation</h2>
        <p className={etat.erreur ? 'synchro-erreur' : 'message'} role="status">
          {etat.enCours
            ? 'Synchronisation en cours…'
            : etat.erreur ??
              (etat.derniere
                ? `Activée. Dernière fois : ${new Date(etat.derniere).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}.`
                : 'Activée.')}
        </p>
        <div className="boutons">
          <button className="bouton-secondaire" disabled={etat.enCours} onClick={() => void synchroniser()}>Synchroniser maintenant</button>
          <button className="bouton-secondaire" onClick={montrerCode}>Ajouter un autre appareil</button>
          <button className="bouton-danger" onClick={arreter}>Arrêter sur cet appareil</button>
        </div>
        {code && (
          <>
            {message && <p>{message}</p>}
            <textarea readOnly rows={4} value={code} aria-label="Code famille" onFocus={(e) => e.target.select()} />
            <p className="aide">
              Sur l’autre appareil : Parents, puis Synchronisation, puis « J’ai déjà un code famille ». Ce code donne accès aux données des
              enfants : ne le partagez qu’avec la famille.
            </p>
          </>
        )}
      </section>
    )
  }

  return (
    <section className="synchro">
      <h2>Synchronisation</h2>
      <p className="aide">Retrouvez les profils, les dessins, les records, les devoirs et les histoires lues sur tous vos appareils.</p>
      <div className="boutons">
        <button className="bouton-secondaire" aria-pressed={choix === 'premier'} onClick={() => choisir('premier')}>C’est le premier appareil</button>
        <button className="bouton-secondaire" aria-pressed={choix === 'autre'} onClick={() => choisir('autre')}>J’ai déjà un code famille</button>
      </div>
      {choix && (
        <>
          {choix === 'premier' && (
            <>
              <p>Dans Firebase, collez ces règles dans l’onglet « Règles » de la base, puis publiez.</p>
              <button
                className="bouton-secondaire"
                onClick={async () => setMessage((await copier(regles)) ? 'Règles copiées.' : 'La copie a échoué.')}
              >
                Copier les règles
              </button>
              {message && <p className="message" role="status">{message}</p>}
            </>
          )}
          <label>
            {choix === 'premier' ? 'Adresse de la base Firebase' : 'Code famille'}
            <textarea
              rows={choix === 'premier' ? 2 : 4}
              value={saisie}
              placeholder={choix === 'premier' ? 'https://….firebasedatabase.app' : 'FAMILLE-…'}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setSaisie(e.target.value)}
            />
          </label>
          {erreur && <p className="synchro-erreur" role="alert">{erreur}</p>}
          <button className="bouton-secondaire" disabled={occupe || !saisie.trim()} onClick={valider}>
            {occupe ? 'Connexion…' : 'Activer la synchronisation'}
          </button>
        </>
      )}
    </section>
  )
}
