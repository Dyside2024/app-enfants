import { lazy, useState } from 'react'
import type { Espace } from '../modules/espaces'
import { toutOuvrir } from '../personnage/verrous'
import type { Profil } from '../stockage/db'
import { dejaMarche } from '../rendu/reprise'
import { AvecChargement } from '../ui/Chargement'
import { Filet } from './Filet'
import { Menu } from './Menu'
import { useMoment } from './moment'

const charger = () => import('../appartement/Appartement')
const Appartement = lazy(charger)
const Concert = lazy(() => import('../appartement/concert/Concert'))
/** Charge l'appartement pendant que l'enfant choisit son personnage : il s'ouvre ensuite tout de suite. */
export const preparerAppartement = () => void charger().catch(() => {})

interface Props {
  profil: Profil
  /** Les autres enfants, qui vivent aussi dans l'appartement. */
  autres: Profil[]
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
  onHabiller: () => void
  /** L'enfant ouvre la porte d'entrée pour sortir. */
  onSortir: () => void
  /** Un cadeau gagné, ou un vêtement gagné mis tout de suite. */
  onModifier: (profil: Profil) => void
}

/** La 3D n'a jamais marché ici : retenu jusqu'à la fermeture de l'app, inutile de réessayer à chaque retour. */
let sans3D = false

/** Chez nous : l'appartement en 3D, ou l'ancien menu si la 3D ne démarre pas. */
export function Maison({ profil, autres, onOuvrir, onChangerProfil, onHabiller, onSortir, onModifier }: Props) {
  const [secours, setSecours] = useState(sans3D)
  /** L'enfant joue de la guitare : la salle de concert remplace l'appartement, qui revient ensuite à la même place. */
  const [concert, setConcert] = useState(false)
  const moment = useMoment()
  if (secours) return <Menu profil={profil} onOuvrir={onOuvrir} onChangerProfil={onChangerProfil} onChoisirAvatar={onHabiller} />
  const passerAuMenu = () => {
    // Une panne passagère : on retrouvera l'appartement au prochain retour.
    if (!dejaMarche()) {
      sans3D = true
      toutOuvrir()
    }
    setSecours(true)
  }
  if (concert) {
    const rentrer = () => setConcert(false)
    return (
      <Filet key="concert" secours={rentrer}>
        <AvecChargement profil={profil} fond="ch-chez-nous nuit">
          <Concert profil={profil} autres={autres} onRetour={rentrer} onSecours={rentrer} />
        </AvecChargement>
      </Filet>
    )
  }
  return (
    <Filet key="maison" secours={passerAuMenu}>
      <AvecChargement profil={profil} fond={`ch-chez-nous ${moment}`} maison>
        <Appartement profil={profil} autres={autres} onOuvrir={onOuvrir} onHabiller={onHabiller} onConcert={() => setConcert(true)} onSortir={onSortir} onChangerProfil={onChangerProfil} onSecours={passerAuMenu} onModifier={onModifier} />
      </AvecChargement>
    </Filet>
  )
}
