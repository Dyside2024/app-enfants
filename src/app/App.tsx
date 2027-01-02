import '../ui/lieux.css'
import '../ui/vivant.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Profil, Reglages } from '../stockage/db'
import { demanderStockagePersistant, REGLAGES_PAR_DEFAUT } from '../stockage/db'
import { chargerProfils, dater, enregistrerChangements } from '../stockage/profils'
import { lireReglages, modifierReglages } from '../stockage/reglages'
import { suivreDonneesRecues } from '../stockage/synchro'
import { ESPACES, type Espace } from '../modules/espaces'
import { QuiJoue } from '../profils/QuiJoue'
import { ChoixAvatar } from '../profils/ChoixAvatar'
import { CodeParent } from '../profils/CodeParent'
import { EspaceParent } from '../profils/EspaceParent'
import { reglerVoix } from '../ui/parler'
import { reglerMusique, useMusique } from '../ui/musique'
import { Maison } from './Maison'
import { Dehors } from './Dehors'
import { Sortie } from './Sortie'
import type { MondeId } from '../mondes/base/types'
import { EspaceBientot } from './EspaceBientot'
import { Annonces } from '../animaux/Annonces'
import { adopter, changerCollier, prendre, laisser, donnerCarnet, etatDe, toutDonner, aJour, brancher, compterEffort, lireProfils } from '../animaux/etat'
import { Dessin } from '../modules/dessin/Dessin'
import { Histoires } from '../modules/histoires/Histoires'
import { Devoirs } from '../modules/devoirs/Devoirs'
import { Jeux } from '../modules/jeux/Jeux'
import { Cadeau } from '../personnage/Cadeau'
import { aMontrer, ajouterNeuf, servi } from '../personnage/neufs'
import { cadeauDeQuete, cadeauDuTravail, suivreEfforts } from '../personnage/souhait'
import { avecCadeau, garderPortes, type Moyen } from '../personnage/verrous'
import { ChangerEnfant } from '../ui/ChangerEnfant'

/** Écrans hors profil : l'accueil, ou l'espace parent (code puis réglages). */
type EcranParent = 'aucun' | 'code' | 'nouveau-code' | 'reglages'

export function App() {
  const [profils, setProfils] = useState<Profil[]>([])
  const [reglages, setReglages] = useState<Reglages>(REGLAGES_PAR_DEFAUT)
  const [profilId, setProfilId] = useState<string | null>(null)
  const [espace, setEspace] = useState<Espace | null>(null)
  /** Où est l'enfant : chez lui, sur le vélo de Papa, ou dehors. */
  const [lieu, setLieu] = useState<'maison' | 'velo' | MondeId>('maison')
  const [choixAvatar, setChoixAvatar] = useState(false)
  const [parent, setParent] = useState<EcranParent>('aucun')
  /** Le cadeau gagné avec une histoire ou un devoir. */
  const [gagne, setGagne] = useState<{ profilId: string; cadeau: string } | null>(null)
  /** Il ne s'ouvre que chez celui qui l'a gagné : si l'on change d'enfant avant, il attend. */
  const cadeau = gagne?.profilId === profilId ? gagne.cadeau : null
  const fermerCadeau = () => setGagne(null)

  /** Les profils tels qu'ils sont vraiment : un écran peut en rendre une copie d'il y a un instant. */
  const derniers = useRef<Profil[]>([])
  /** Les écritures en cours : on ne relit pas les profils au milieu, la dernière tenue choisie serait perdue. */
  const ecritures = useRef<Promise<unknown>>(Promise.resolve())
  const recharger = useCallback(async () => {
    let lus: Profil[]
    let vu: Promise<unknown>
    do {
      vu = ecritures.current
      await vu
      lus = await chargerProfils()
    } while (vu !== ecritures.current)
    setProfils((derniers.current = lireProfils(lus)))
    const r = await lireReglages()
    setReglages(r)
    reglerVoix(r.voix)
    reglerMusique(r.musique)
  }, [])

  useEffect(() => {
    // Lecture de la base locale au démarrage (système externe à React).
    // oxlint-disable-next-line react/set-state-in-effect
    void recharger()
    demanderStockagePersistant()
    // Des données d'un autre appareil sont arrivées : on relit les profils.
    return suivreDonneesRecues(() => void recharger())
  }, [recharger])

  const modifierProfil = useCallback((change: Profil) => {
    const avant = derniers.current.find((x) => x.id === change.id)
    if (!avant) return
    const p = dater(avant, aJour(change))
    setProfils((derniers.current = derniers.current.map((x) => (x.id === p.id ? p : x))))
    ecritures.current = ecritures.current.then(() => enregistrerChangements(avant, p)).catch((e) => console.warn('Profil pas enregistré', e))
  }, [])
  // L'animal d'un enfant change (carnet, collier…) depuis n'importe quel écran.
  useEffect(() => brancher((id) => {
    const p = derniers.current.find((x) => x.id === id)
    if (p) modifierProfil(p)
  }), [modifierProfil])

  useEffect(() =>
    suivreEfforts(({ profilId: id, moyen }) => {
      // Les quêtes, elles, se comptent toutes dans leur carnet (appartement/quetes/carnet.ts).
      if (moyen !== 'quete') compterEffort(id, moyen)
      const p = derniers.current.find((x) => x.id === id)
      const nouveau = p && (moyen === 'quete' ? cadeauDeQuete(p) : cadeauDuTravail(p, moyen))
      if (!nouveau) return
      const riche = avecCadeau(p, nouveau)
      modifierProfil(riche)
      ajouterNeuf(riche, nouveau)
      setGagne({ profilId: id, cadeau: nouveau })
    }),
  )

  const changerReglages = async (changements: Partial<Omit<Reglages, 'id'>>) => {
    const r = await modifierReglages(changements)
    setReglages(r)
    reglerVoix(r.voix)
    reglerMusique(r.musique)
  }

  // Une musique par espace et par monde ; silence dans les histoires et dans l'espace parent.
  const joue = profils.some((p) => p.id === profilId)
  const dansEspace = joue && !choixAvatar ? espace?.id : undefined
  const ici = !joue ? 'accueil' : lieu === 'maison' ? 'appartement' : lieu
  useMusique(parent !== 'aucun' || dansEspace === 'histoires' ? null : (dansEspace ?? ici))

  // Espace parent
  if (parent === 'code' || parent === 'nouveau-code') {
    return (
      <CodeParent
        codeActuel={parent === 'code' ? reglages.codeParent : undefined}
        onAnnuler={() => setParent(parent === 'code' ? 'aucun' : 'reglages')}
        onReussi={async (nouveauCode) => {
          if (nouveauCode) await changerReglages({ codeParent: nouveauCode })
          setParent('reglages')
        }}
      />
    )
  }
  if (parent === 'reglages') {
    return (
      <EspaceParent
        profils={profils}
        reglages={reglages}
        onProfilsChanges={recharger}
        onModifierProfil={modifierProfil}
        onReglages={changerReglages}
        onChangerCode={() => setParent('nouveau-code')}
        onRestaure={recharger}
        onFermer={() => setParent('aucun')}
      />
    )
  }

  if (import.meta.env.VITE_ROBOT) Object.assign(window, { allerA: setLieu, ouvrirEspace: (id: string) => setEspace(ESPACES.find((e) => e.id === id) ?? null), animaux: { adopter, compterEffort, donnerCarnet, changerCollier, prendre, laisser, etatDe, toutDonner } })

  const profil = profils.find((p) => p.id === profilId)
  if (!profil) {
    return <QuiJoue profils={profils} onChoisir={(p) => setProfilId(p.id)} onParent={() => setParent('code')} />
  }
  /** Depuis la garde-robe : là où se gagne le vêtement verrouillé. */
  const gagner = (m: Moyen) => {
    setChoixAvatar(false)
    if (m === 'quete') setLieu('maison')
    setEspace(m === 'quete' ? null : ESPACES.find((e) => e.id === (m === 'histoire' ? 'histoires' : 'devoirs'))!)
  }
  if (choixAvatar) {
    return (
      <ChoixAvatar
        profil={profil}
        onRetour={() => setChoixAvatar(false)}
        onModifier={modifierProfil}
        onGagner={gagner}
      />
    )
  }
  const ecranEspace = (espace: Espace) => {
    if (espace.id === 'dessin') {
      return <Dessin key={profil.id} profil={profil} onRetour={() => setEspace(null)} />
    }
    if (espace.id === 'histoires') {
      return <Histoires key={profil.id} profil={profil} onRetour={() => setEspace(null)} />
    }
    if (espace.id === 'devoirs') {
      return <Devoirs key={profil.id} profil={profil} onRetour={() => setEspace(null)} />
    }
    if (espace.id === 'jeux') {
      return <Jeux key={profil.id} profil={profil} onRetour={() => setEspace(null)} />
    }
    return <EspaceBientot espace={espace} onRetour={() => setEspace(null)} />
  }

  const changerEnfant = (
    <ChangerEnfant
      profils={profils}
      profil={profil}
      onChoisir={(p) => {
        setEspace(null)
        setLieu('maison')
        setProfilId(p.id)
      }}
    />
  )
  return (
    <>
      {espace ? (
        ecranEspace(espace)
      ) : lieu === 'velo' ? (
        <Sortie
          key={profil.id}
          profil={profil}
          autres={profils.filter((p) => p.id !== profil.id)}
          onAller={setLieu}
          onRentrer={() => setLieu('maison')}
        />
      ) : lieu !== 'maison' ? (
        <Dehors
          key={`${profil.id} ${lieu}`}
          id={lieu}
          profil={profil}
          autres={profils.filter((p) => p.id !== profil.id)}
          onDevoirs={() => setEspace(ESPACES.find((e) => e.id === 'devoirs')!)}
          onRentrer={() => setLieu('maison')}
        />
      ) : (
        <Maison
          key={profil.id}
          profil={profil}
          autres={profils.filter((p) => p.id !== profil.id)}
          onOuvrir={setEspace}
          onChangerProfil={() => setProfilId(null)}
          onHabiller={() => setChoixAvatar(true)}
          onSortir={() => setLieu('velo')}
          onModifier={modifierProfil}
        />
      )}
      {changerEnfant}
      <Annonces
        profil={profil}
        onAller={(m) => {
          // Dehors aussi, il y a des quêtes : on y reste.
          if (m !== 'quete' || espace) gagner(m)
        }}
      />
      {cadeau && (
        <Cadeau
          key={cadeau}
          profil={profil}
          cadeau={cadeau}
          tard
          onFermer={fermerCadeau}
          onAller={() => {
            // Chez lui, l'enfant ira tout droit vers son cadeau.
            aMontrer.set(profil.id, cadeau)
            fermerCadeau()
            setEspace(null)
            setLieu('maison')
          }}
          onPorter={(tenue) => {
            servi(profil, cadeau)
            fermerCadeau()
            modifierProfil({ ...garderPortes(profil), tenue })
          }}
        />
      )}
    </>
  )
}
