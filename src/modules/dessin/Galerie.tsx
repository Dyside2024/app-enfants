import { useEffect, useState } from 'react'
import type { Dessin, Profil } from '../../stockage/db'
import { listerDessins, supprimerDessin } from '../../stockage/dessins'
import { personnage } from '../../app/dessinsAccueil'
import { Vignette } from './Vignette'
import { ConfirmerPoubelle } from '../../ui/Confirmer'

interface Props {
  profil: Profil
  onContinuer: (dessin: Dessin) => void
  onRetour: () => void
  /** Ouvre une page blanche (quand la galerie est encore vide). */
  onDessiner: () => void
}

/** La galerie de l'enfant : tous ses dessins, à regarder, continuer ou jeter. */
export function Galerie({ profil, onContinuer, onRetour, onDessiner }: Props) {
  const [dessins, setDessins] = useState<Dessin[] | null>(null)
  const [ouvert, setOuvert] = useState<Dessin | null>(null)
  const [jeter, setJeter] = useState(false)

  useEffect(() => {
    let actif = true
    void listerDessins(profil.id).then((d) => actif && setDessins(d))
    return () => {
      actif = false
    }
  }, [profil.id])

  if (ouvert) {
    return (
      <main className="ecran galerie-grand">
        <header className="barre">
          <button
            className="bouton-retour"
            aria-label="Retour à la galerie"
            onClick={() => {
              setOuvert(null)
              setJeter(false)
            }}
          >
            ⬅️
          </button>
          <div className="confirmer">
            <button className="bouton-rond" aria-label="Jeter le dessin" onClick={() => setJeter(true)}>
              🗑️
            </button>
            <button className="bouton-rond continuer" aria-label="Continuer le dessin" onClick={() => onContinuer(ouvert)}>
              🖍️
            </button>
          </div>
        </header>
        <div className="grand-dessin">
          <Vignette dessin={ouvert} />
        </div>
        {jeter && (
          <ConfirmerPoubelle
            question="Jeter ce dessin ?"
            apercu={<Vignette dessin={ouvert} />}
            onOui={async () => {
              await supprimerDessin(ouvert.id)
              setDessins((l) => l?.filter((d) => d.id !== ouvert.id) ?? null)
              setOuvert(null)
              setJeter(false)
            }}
            onNon={() => setJeter(false)}
          />
        )}
      </main>
    )
  }

  return (
    <main className="ecran galerie" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" aria-label="Retour" onClick={onRetour}>⬅️</button>
        <h1 className="pancarte"><span aria-hidden>🖼️</span> Ma galerie</h1>
      </header>
      {dessins?.length === 0 && (
        <div className="galerie-vide">
          <img src={personnage(profil, 'dessin')} alt="" draggable={false} />
          <p>Pas encore de dessin</p>
          <button className="gros-bouton orange" onClick={onDessiner}><span aria-hidden>🖍️</span> Dessiner</button>
        </div>
      )}
      <div className="grille-dessins">
        {dessins?.map((d) => (
          <button
            key={d.id}
            className="case-dessin"
            aria-label="Regarder ce dessin"
            onClick={() => setOuvert(d)}
          >
            <Vignette dessin={d} />
          </button>
        ))}
      </div>
    </main>
  )
}
