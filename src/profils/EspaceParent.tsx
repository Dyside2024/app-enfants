import { useRef, useState } from 'react'
import type { Niveau, Profil, Reglages } from '../stockage/db'
import { ajouterProfil, supprimerProfil } from '../stockage/profils'
import { creerSauvegarde, restaurerSauvegarde } from '../stockage/sauvegarde'
import { toutDonner } from '../animaux/etat'
import { Tete } from '../personnage/Tete'
import { cadeauxDe } from '../personnage/verrous'
import { AVATARS, COULEURS } from './avatars'
import { SonsVus } from './SonsVus'
import { ChoixVoix } from './ChoixVoix'
import { Synchronisation } from './Synchronisation'
import { etatSynchro } from '../stockage/synchro'
import { sonsVusDe } from '../modules/devoirs/contenu'

interface Props {
  profils: Profil[]
  reglages: Reglages
  onProfilsChanges: () => void
  onModifierProfil: (profil: Profil) => void
  onReglages: (changements: Partial<Omit<Reglages, 'id'>>) => void
  onChangerCode: () => void
  onRestaure: () => void
  onFermer: () => void
}

/** Espace réservé aux parents : profils, réglages, sauvegarde. */
export function EspaceParent(props: Props) {
  const { profils, reglages, onProfilsChanges, onModifierProfil, onReglages, onChangerCode, onRestaure, onFermer } = props
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [devoirsDe, setDevoirsDe] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const fichier = useRef<HTMLInputElement>(null)

  const modifier = onModifierProfil

  const ajouter = async () => {
    const libre = AVATARS.find((a) => !profils.some((p) => p.avatar === a.emoji)) ?? AVATARS[0]
    const nouveau = await ajouterProfil({ prenom: 'Nouveau', avatar: libre.emoji, couleur: COULEURS[5].valeur, niveau: 'maternelle' })
    onProfilsChanges()
    setOuvert(nouveau.id)
  }

  const supprimer = async (profil: Profil) => {
    if (!window.confirm(`Supprimer le profil de ${profil.prenom} et tout ce qui lui appartient ?`)) return
    await supprimerProfil(profil.id)
    onProfilsChanges()
  }

  const sauvegarder = async () => {
    const date = new Date().toISOString().slice(0, 10)
    const blob = await creerSauvegarde()
    const nom = `sauvegarde-app-enfants-${date}.json`
    const file = new File([blob], nom, { type: 'application/json' })
    // Sur iPad : ouvre le menu Partager (« Enregistrer dans Fichiers », AirDrop, mail…).
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: nom })
        setMessage('Sauvegarde prête.')
      } catch {
        /* partage annulé */
      }
      return
    }
    const url = URL.createObjectURL(blob)
    const lien = document.createElement('a')
    lien.href = url
    lien.download = nom
    lien.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Sauvegarde téléchargée.')
  }

  const restaurer = async (f: File | undefined) => {
    if (!f) return
    const partout = etatSynchro().active ? ' Cela changera aussi les autres appareils synchronisés.' : ''
    if (!window.confirm(`Remplacer toutes les données de l’app par celles de cette sauvegarde ?${partout}`)) return
    try {
      await restaurerSauvegarde(f)
      setMessage('Sauvegarde restaurée.')
      onRestaure()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'La restauration a échoué.')
    }
  }

  const profilDevoirs = profils.find((p) => p.id === devoirsDe)
  if (profilDevoirs) {
    return <SonsVus profil={profilDevoirs} onModifier={modifier} onFermer={() => setDevoirsDe(null)} />
  }

  return (
    <main className="ecran parent">
      <header className="barre">
        <h1>Espace parent</h1>
        <button className="bouton-retour" onClick={onFermer}>Fermer</button>
      </header>

      <section>
        <h2>Les enfants</h2>
        {profils.map((p) => (
          <div key={p.id} className="carte-profil" style={{ '--couleur': p.couleur } as React.CSSProperties}>
            <button className="carte-entete" onClick={() => setOuvert(ouvert === p.id ? null : p.id)}>
              <span className="carte-avatar"><Tete profil={p} /></span>
              <span className="carte-nom">{p.prenom}</span>
              <span className="carte-niveau">{p.niveau === 'cp' ? 'CP' : 'Maternelle'}</span>
              <span aria-hidden>{ouvert === p.id ? '▲' : '▼'}</span>
            </button>
            {ouvert === p.id && (
              <div className="carte-detail">
                <label>
                  Prénom
                  <input
                    value={p.prenom}
                    maxLength={20}
                    onChange={(e) => modifier({ ...p, prenom: e.target.value })}
                  />
                </label>
                <div className="champ">
                  Niveau
                  <div className="choix-niveau">
                    {(['maternelle', 'cp'] as Niveau[]).map((n) => (
                      <button key={n} className={p.niveau === n ? 'choisi' : ''} onClick={() => modifier({ ...p, niveau: n })}>
                        {n === 'cp' ? 'CP' : 'Maternelle'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="champ">
                  Animal dans Le grand saut et la fusée
                  <div className="grille-animaux petite">
                    {AVATARS.map((a) => (
                      <button
                        key={a.emoji}
                        className={'case-animal' + (a.emoji === p.avatar ? ' choisi' : '')}
                        aria-label={a.nom}
                        onClick={() => modifier({ ...p, avatar: a.emoji })}
                      >
                        {a.emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="champ">
                  Couleur
                  <div className="rangee-couleurs">
                    {COULEURS.map((c) => (
                      <button
                        key={c.valeur}
                        className={'pastille' + (c.valeur === p.couleur ? ' choisi' : '')}
                        style={{ background: c.valeur }}
                        aria-label={c.nom}
                        onClick={() => modifier({ ...p, couleur: c.valeur })}
                      />
                    ))}
                  </div>
                </div>
                <div className="champ">
                  Devoirs
                  <button className="bouton-secondaire" onClick={() => setDevoirsDe(p.id)}>
                    {p.niveau === 'cp' ? `Sons vus à l’école (${sonsVusDe(p).size}) et résultats ›` : 'Résultats des devoirs ›'}
                  </button>
                </div>
                <div className="champ">
                  Cadeaux gagnés avec les quêtes, les histoires et les devoirs ({cadeauxDe(p).filter((c) => p.cadeaux?.includes(c)).length} sur {cadeauxDe(p).length})
                  <div className="boutons">
                    <button className="bouton-secondaire" onClick={() => {
                      modifier({ ...p, cadeaux: cadeauxDe(p) })
                      toutDonner(p.id)
                    }}>Tout débloquer</button>
                    <button
                      className="bouton-secondaire"
                      onClick={() => window.confirm(`Reprendre tous les cadeaux de ${p.prenom} et recommencer les quêtes ?`) && modifier({ ...p, cadeaux: [] })}
                    >
                      Recommencer
                    </button>
                  </div>
                  <small>« Tout débloquer » remplit aussi le carnet de l’animalerie, pour un animal de plus, et donne tous les colliers. « Recommencer » ne reprend jamais ses animaux.</small>
                </div>
                {profils.length > 1 && (
                  <button className="bouton-danger" onClick={() => supprimer(p)}>Supprimer ce profil</button>
                )}
              </div>
            )}
          </div>
        ))}
        <button className="bouton-secondaire" onClick={ajouter}>+ Ajouter un enfant</button>
      </section>

      <section>
        <h2>Réglages</h2>
        <label className="ligne-reglage">
          <span>Lire les boutons à voix haute</span>
          <input type="checkbox" checked={reglages.voix} onChange={(e) => onReglages({ voix: e.target.checked })} />
        </label>
        <label className="ligne-reglage">
          <span>Musique d’ambiance</span>
          <input type="checkbox" checked={reglages.musique} onChange={(e) => onReglages({ musique: e.target.checked })} />
        </label>
        <ChoixVoix />
        <button className="bouton-secondaire" onClick={onChangerCode}>Changer le code parent</button>
      </section>

      <Synchronisation />

      <section>
        <h2>Sauvegarde</h2>
        <p className="aide">
          Faites une sauvegarde de temps en temps et rangez-la dans Fichiers ou iCloud.
        </p>
        <div className="boutons">
          <button className="bouton-secondaire" onClick={sauvegarder}>Sauvegarder les données</button>
          <button className="bouton-secondaire" onClick={() => fichier.current?.click()}>Restaurer une sauvegarde</button>
        </div>
        <input
          ref={fichier}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            restaurer(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {message && <p className="message">{message}</p>}
      </section>
    </main>
  )
}
