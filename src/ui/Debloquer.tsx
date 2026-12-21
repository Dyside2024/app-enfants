import { useEffect, useState } from 'react'
import type { Profil } from '../stockage/db'
import { debloquer, soldeEtoiles } from '../stockage/etoiles'
import { parler } from './parler'
import { jouerDebloque } from './bruitages'
import './debloquer.css'

interface Props {
  profil: Profil
  /** Clé de ce qu'on débloque, par exemple « histoire:volcan ». */
  cle: string
  prix: number
  /** Ce qu'on montre et ce que dit la voix (« cette histoire », « ce jeu »…). */
  icone: string
  nom: string
  onDebloque: (profil: Profil) => void
  onAnnuler: () => void
}

/** Fenêtre « Débloquer pour N étoiles ? », utilisable sans savoir lire. */
export function Debloquer({ profil, cle, prix, icone, nom, onDebloque, onAnnuler }: Props) {
  const [solde, setSolde] = useState<number | null>(null)

  useEffect(() => {
    void soldeEtoiles(profil).then((s) => {
      setSolde(s)
      parler(
        s >= prix
          ? `Tu veux débloquer ${nom} pour ${prix} étoiles ? Tu as ${s} étoiles.`
          : `Pour débloquer ${nom}, il faut ${prix} étoiles. Tu en as ${s}. Fais tes devoirs pour gagner des étoiles !`,
      )
    })
  }, [profil, prix, nom])

  const acheter = async () => {
    const p = await debloquer(profil, cle, prix)
    if (!p) return
    jouerDebloque()
    parler('Bravo, c’est débloqué !')
    onDebloque(p)
  }

  const assez = solde !== null && solde >= prix
  return (
    <div className="debloquer-fond" onClick={onAnnuler}>
      <div className="debloquer" onClick={(e) => e.stopPropagation()}>
        <span className="debloquer-icone" aria-hidden>{icone}</span>
        <p className="debloquer-prix">🔒 {prix} ⭐</p>
        {solde !== null && (
          <p className="debloquer-solde">
            Tu as {solde} ⭐{!assez && <><br />Il t’en manque {prix - solde}.</>}
          </p>
        )}
        <div className="debloquer-boutons">
          {assez && (
            <button className="debloquer-oui" onClick={acheter} aria-label="Oui, débloquer">✅ Oui</button>
          )}
          <button className="debloquer-non" onClick={onAnnuler} aria-label={assez ? 'Non' : 'D’accord'}>
            {assez ? '❌ Non' : '👍 D’accord'}
          </button>
        </div>
      </div>
    </div>
  )
}
