import { useState } from 'react'
import type { Profil } from '../stockage/db'
import { useMoment } from '../app/moment'
import { imageEnfant, type Cadrage } from '../personnage/scenes'
import {
  COULEURS_CHEVEUX, COULEURS_HABITS, COULEURS_PEAU, habiller, peauAuChoix, rayonsDe, tenueDe, tenueSurprise,
  type FicheRayon, type Rayon, type Tenue,
} from '../personnage/tenue'
import { formeOuverte, garderPortes } from '../personnage/verrous'
import { jouerBille } from '../ui/bruitages'
import { Chambre } from './Chambre'
import { PAQUET } from '../ui/paquet'
import { AVATARS, COULEURS } from './avatars'
import '../app/accueil.css'
import './garde-robe.css'

interface Props {
  profil: Profil
  /** Chaque essayage est gardé tout de suite : rien à valider, rien à perdre. */
  onModifier: (profil: Profil) => void
  onRetour: () => void
}

/** La partie du corps montrée en gros dans chaque rayon. */
const CADRAGES: Record<Rayon, Cadrage> = {
  deguisement: 'tout', haut: 'haut', bas: 'bas', pieds: 'pieds', tete: 'tete', yeux: 'visage', plus: 'tout', cheveux: 'tete',
}
/** Rayons cachés par un déguisement. */
const SOUS_DEGUISEMENT: Rayon[] = ['haut', 'bas', 'pieds', 'tete', 'plus']

/** La garde-robe : l'enfant habille son personnage, sans avoir besoin de lire. */
export function ChoixAvatar({ profil, onModifier, onRetour }: Props) {
  const moment = useMoment()
  const [ouvert, setOuvert] = useState<Rayon | 'jeux'>('deguisement')
  const tenue = tenueDe(profil)
  const rayons = rayonsDe(profil)
  const rayon = rayons.find((r) => r.id === ouvert)
  const porter = (t: Tenue) => onModifier({ ...garderPortes(profil), tenue: t })
  const image = imageEnfant(profil, tenue, 'tout')

  return (
    <main className="ecran accueil garde-robe" data-moment={moment} style={{ '--couleur': profil.couleur } as React.CSSProperties}>
      <Chambre />
      <header className="barre">
        <button className="bouton-retour" onClick={onRetour} aria-label="Retour">⬅️</button>
        <button className="bouton-valider" onClick={onRetour} aria-label="C'est fini">✅</button>
      </header>

      <div className="gr-corps">
        <div className="gr-miroir">
          <img key={image} src={image} alt="" draggable={false} />
          <button className="gr-surprise" onClick={() => porter(tenueSurprise(profil, tenue, (r, f) => formeOuverte(profil, r, f)))} aria-label="Tenue surprise">🎲</button>
        </div>

        <section className="gr-armoire">
          <nav className="gr-rayons">
            {[...rayons, { id: 'jeux' as const, nom: 'Mon animal et ma couleur', icone: '🐾' }].map((r) => (
              <button key={r.id} className={r.id === ouvert ? 'choisi' : ''} aria-label={r.nom} aria-pressed={r.id === ouvert} onClick={() => setOuvert(r.id)}>
                {r.icone}
              </button>
            ))}
          </nav>
          {rayon ? (
            <Etagere key={rayon.id} profil={profil} tenue={tenue} rayon={rayon} onPorter={porter} />
          ) : (
            <>
              <div key="jeux" className="gr-etagere">
                <h2>Mon animal dans Le grand saut et la fusée</h2>
                <div className="grille-animaux">
                  {AVATARS.map((a) => (
                    <button
                      key={a.emoji}
                      className={'case-animal' + (a.emoji === profil.avatar ? ' choisi' : '')}
                      aria-label={a.nom}
                      onClick={() => onModifier({ ...profil, avatar: a.emoji })}
                    >
                      {a.emoji}
                    </button>
                  ))}
                </div>
              </div>
              <Couleurs liste={COULEURS.map((c) => c.valeur)} choisie={profil.couleur} nom="Ma couleur" onChoisir={(couleur) => onModifier({ ...profil, couleur })} />
            </>
          )}
        </section>
      </div>
    </main>
  )
}

/** Un rayon : l'enfant porte déjà chaque vêtement sur le bouton, puis choisit la couleur. */
function Etagere({ profil, tenue, rayon, onPorter }: { profil: Profil; tenue: Tenue; rayon: FicheRayon; onPorter: (t: Tenue) => void }) {
  const actuel = tenue[rayon.id]
  const cache = tenue.deguisement.forme !== 'rien' && SOUS_DEGUISEMENT.includes(rayon.id)
  const fiche = rayon.formes.find((f) => f.id === actuel.forme)
  const ouvertes = rayon.formes.filter((f) => formeOuverte(profil, rayon.id, f.id))
  const fermees = rayon.formes.filter((f) => !ouvertes.includes(f))
  // La couleur de départ reste toujours proposée, même si elle n'est pas dans la palette.
  const depart = fiche?.couleur ?? tenueDe({ ...profil, tenue: undefined })[rayon.id].couleur
  const palette = [...new Set([depart, ...(rayon.id === 'cheveux' ? COULEURS_CHEVEUX : COULEURS_HABITS)])]

  return (
    <>
      <div className="gr-etagere">
        <h2>{rayon.nom}</h2>
        <div className={'gr-habits cadre-' + CADRAGES[rayon.id]}>
          {ouvertes.map((f) => {
            const choisi = f.id === actuel.forme && !cache
            const essai = habiller(tenue, rayon.id, { forme: f.id, couleur: choisi ? actuel.couleur : (f.couleur ?? actuel.couleur) })
            return (
              <button key={f.id} className={choisi ? 'choisi' : ''} aria-label={f.nom} aria-pressed={choisi} onClick={() => onPorter(essai)}>
                <img src={imageEnfant(profil, essai, CADRAGES[rayon.id])} alt="" draggable={false} />
              </button>
            )
          })}
          {fermees.map((f) => <Mystere key={f.id} image={imageEnfant(profil, habiller(tenue, rayon.id, { forme: f.id, couleur: f.couleur ?? actuel.couleur }), CADRAGES[rayon.id])} />)}
        </div>
      </div>
      {actuel.forme !== 'rien' && !cache && (
        <Couleurs liste={palette} choisie={actuel.couleur} nom="Couleur" onChoisir={(couleur) => onPorter(habiller(tenue, rayon.id, { ...actuel, couleur }))} />
      )}
      {rayon.id === 'cheveux' && peauAuChoix(profil) && (
        <Couleurs liste={COULEURS_PEAU} choisie={tenue.peau} nom="Couleur de peau" onChoisir={(peau) => onPorter({ ...tenue, peau })} />
      )}
    </>
  )
}

/** Pas encore gagné : une ombre dans un paquet cadeau. Touché, le paquet remue ; il s'ouvrira avec une quête. */
function Mystere({ image }: { image: string }) {
  const [fois, setFois] = useState(0)
  return (
    <button
      className="gr-mystere"
      data-muet
      aria-label="Cadeau surprise, à gagner dans l'appartement"
      onClick={() => {
        jouerBille(0.7)
        setFois(fois + 1)
      }}
    >
      <img src={image} alt="" draggable={false} />
      <svg key={fois} className={fois ? 'remue' : ''} viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: PAQUET }} />
    </button>
  )
}

function Couleurs({ liste, choisie, nom, onChoisir }: { liste: string[]; choisie: string; nom: string; onChoisir: (c: string) => void }) {
  return (
    <div className="gr-couleurs" role="group" aria-label={nom}>
      {liste.map((c, i) => (
        <button key={c} className={'pastille' + (c === choisie ? ' choisi' : '')} style={{ background: c }} aria-label={`${nom} ${i + 1}`} aria-pressed={c === choisie} onClick={() => onChoisir(c)} />
      ))}
    </div>
  )
}
