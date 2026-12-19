import { useEffect, useState } from 'react'
import type { Dessin, Profil } from '../../stockage/db'
import { listerDessins, supprimerDessin } from '../../stockage/dessins'
import { parler } from '../../ui/parler'
import { Vignette } from './Vignette'

interface Props {
  profil: Profil
  onContinuer: (dessin: Dessin) => void
  onRetour: () => void
}

/** La galerie de l'enfant : tous ses dessins, à regarder, continuer ou jeter. */
export function Galerie({ profil, onContinuer, onRetour }: Props) {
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
          {jeter ? (
            <div className="confirmer">
              <button
                className="bouton-rond oui"
                aria-label="Oui, jeter le dessin"
                onClick={async () => {
                  await supprimerDessin(ouvert.id)
                  parler('Le dessin est parti à la poubelle')
                  setDessins((l) => l?.filter((d) => d.id !== ouvert.id) ?? null)
                  setOuvert(null)
                  setJeter(false)
                }}
              >
                ✅
              </button>
              <button className="bouton-rond non" aria-label="Non, garder le dessin" onClick={() => setJeter(false)}>
                ❌
              </button>
            </div>
          ) : (
            <div className="confirmer">
              <button
                className="bouton-rond"
                aria-label="Jeter le dessin"
                onClick={() => {
                  parler('Jeter ce dessin à la poubelle ? Appuie sur le vert pour dire oui.')
                  setJeter(true)
                }}
              >
                🗑️
              </button>
              <button
                className="bouton-rond continuer"
                aria-label="Continuer le dessin"
                onClick={() => {
                  parler('On continue !')
                  onContinuer(ouvert)
                }}
              >
                🖍️
              </button>
            </div>
          )}
        </header>
        <div className="grand-dessin">
          <Vignette dessin={ouvert} />
        </div>
      </main>
    )
  }

  return (
    <main className="ecran galerie" style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <header className="barre">
        <button className="bouton-retour" aria-label="Retour" onClick={onRetour}>⬅️</button>
        <button className="titre-parle petit" onClick={() => parler(`La galerie de ${profil.prenom}`)}>
          🖼️ <span className="titre-texte">{profil.prenom}</span>
        </button>
        <span className="espace-vide" />
      </header>
      {dessins?.length === 0 && (
        <div className="galerie-vide">
          <span aria-hidden>🎨</span>
          <p>Pas encore de dessin</p>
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
