import { parler } from '../ui/parler'

/** Phrase de l'app déjà enregistrée, pour écouter la voix. */
const ESSAI = 'Choisis ton animal et ta couleur, puis appuie sur le bouton vert.'

/** Petit rappel sur la voix (espace parent) : il n'y a plus de voix à choisir. */
export function ChoixVoix() {
  return (
    <div className="champ choix-voix">
      <button className="bouton-voix choisi" onClick={() => parler(ESSAI)}>
        🔊 Écouter la voix de l’app
      </button>
      <p className="aide-voix">
        Tout ce que l’app dit est enregistré d’avance avec une voix naturelle. La voix robot de l’iPad n’est jamais utilisée.
      </p>
    </div>
  )
}
