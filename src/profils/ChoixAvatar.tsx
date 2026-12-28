import { useState } from 'react'
import type { Profil } from '../stockage/db'
import { useMoment } from '../app/moment'
import { imageEnfant, type Cadrage } from '../personnage/scenes'
import {
  COULEURS_CHEVEUX, COULEURS_HABITS, COULEURS_PEAU, habiller, peauAuChoix, rayonsDe, tenueDe, tenueSurprise,
  type FicheRayon, type Rayon, type Tenue,
} from '../personnage/tenue'
import { Dessin } from '../appartement/Bulles'
import { MOYENS, Verrou } from '../personnage/Cadeau'
import { neufs, servi } from '../personnage/neufs'
import { souhaiter } from '../personnage/souhait'
import { formeOuverte, garderPortes, idTenue, moyenDe, vetementDe, type Moyen } from '../personnage/verrous'
import { jouerPop } from '../ui/bruitages'
import { Chambre } from './Chambre'
import { AVATARS, COULEURS } from './avatars'
import '../app/accueil.css'
import './garde-robe.css'

interface Props {
  profil: Profil
  /** Chaque essayage est gardé tout de suite : rien à valider, rien à perdre. */
  onModifier: (profil: Profil) => void
  onRetour: () => void
  /** Aller faire ce qui ouvre un vêtement verrouillé. */
  onGagner: (moyen: Moyen) => void
}

/** La partie du corps montrée en gros dans chaque rayon. */
const CADRAGES: Record<Rayon, Cadrage> = {
  deguisement: 'tout', haut: 'haut', bas: 'bas', pieds: 'pieds', tete: 'tete', yeux: 'visage', plus: 'tout', cheveux: 'tete',
}
/** Rayons cachés par un déguisement. */
const SOUS_DEGUISEMENT: Rayon[] = ['haut', 'bas', 'pieds', 'tete', 'plus']

/** La garde-robe : l'enfant habille son personnage, sans avoir besoin de lire. */
export function ChoixAvatar({ profil, onModifier, onRetour, onGagner }: Props) {
  const moment = useMoment()
  /** Les vêtements tout juste gagnés : on ouvre leur rayon, et une étoile les montre tant qu'ils n'ont pas été mis. */
  const [nouveaux, setNouveaux] = useState(() => neufs(profil).filter((id) => vetementDe(id)))
  const [ouvert, setOuvert] = useState<Rayon | 'jeux'>(() => vetementDe(nouveaux.at(-1) ?? '')?.rayon ?? 'deguisement')
  const [verrou, setVerrou] = useState<string | null>(null)
  const montrerVerrou = (id: string) => {
    jouerPop()
    souhaiter(profil, id)
    setVerrou(id)
  }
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
              <button key={r.id} className={(r.id === ouvert ? 'choisi' : '') + (nouveaux.some((n) => vetementDe(n)?.rayon === r.id) ? ' neuf' : '')} aria-label={r.nom} aria-pressed={r.id === ouvert} onClick={() => setOuvert(r.id)}>
                {r.icone}
              </button>
            ))}
          </nav>
          {rayon ? (
            <Etagere key={rayon.id} profil={profil} tenue={tenue} rayon={rayon} nouveaux={nouveaux} onPorter={(t) => {
              const id = idTenue(rayon.id, t[rayon.id].forme)
              servi(profil, id)
              setNouveaux((l) => l.filter((n) => n !== id))
              porter(t)
            }} onVerrou={montrerVerrou} />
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
      {verrou && <Verrou profil={profil} cadeau={verrou} onAller={onGagner} onFermer={() => setVerrou(null)} />}
    </main>
  )
}

/** Un rayon : l'enfant porte déjà chaque vêtement sur le bouton, puis choisit la couleur. */
function Etagere({ profil, tenue, rayon, nouveaux, onPorter, onVerrou }: { profil: Profil; tenue: Tenue; rayon: FicheRayon; nouveaux: string[]; onPorter: (t: Tenue) => void; onVerrou: (cadeau: string) => void }) {
  const actuel = tenue[rayon.id]
  const cache = tenue.deguisement.forme !== 'rien' && SOUS_DEGUISEMENT.includes(rayon.id)
  const fiche = rayon.formes.find((f) => f.id === actuel.forme)
  // Ce qui était neuf en arrivant est rangé devant, et y reste.
  const [devant] = useState(nouveaux)
  const rang = (id: string) => (devant.includes(idTenue(rayon.id, id)) ? 0 : 1)
  const ouvertes = rayon.formes.filter((f) => formeOuverte(profil, rayon.id, f.id)).sort((a, b) => rang(a.id) - rang(b.id))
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
            const neuf = nouveaux.includes(idTenue(rayon.id, f.id))
            return (
              <button key={f.id} className={(choisi ? 'choisi' : '') + (neuf ? ' neuf' : '')} aria-label={f.nom} aria-pressed={choisi} onClick={() => onPorter(essai)}>
                <img src={imageEnfant(profil, essai, CADRAGES[rayon.id])} alt="" draggable={false} />
                {neuf && <span className="gr-neuf"><Dessin id="etoile" /></span>}
              </button>
            )
          })}
          {fermees.map((f) => (
            <Verrouille
              key={f.id}
              nom={f.nom}
              moyen={moyenDe(idTenue(rayon.id, f.id))}
              image={imageEnfant(profil, habiller(tenue, rayon.id, { forme: f.id, couleur: f.couleur ?? actuel.couleur }), CADRAGES[rayon.id])}
              onToucher={() => onVerrou(idTenue(rayon.id, f.id))}
            />
          ))}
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

/** Pas encore gagné : grisé, avec un cadenas et l'image de ce qu'il faut faire. */
function Verrouille({ image, nom, moyen, onToucher }: { image: string; nom: string; moyen: Moyen; onToucher: () => void }) {
  return (
    <button className="gr-verrouille" aria-label={`${nom}, verrouillé. ${MOYENS[moyen].mots}`} onClick={onToucher}>
      <img src={image} alt="" draggable={false} />
      <span className={'gr-moyen par-' + moyen}><Dessin id={MOYENS[moyen].image} /></span>
      <span className="gr-cadenas"><Dessin id="cadenas" /></span>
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
