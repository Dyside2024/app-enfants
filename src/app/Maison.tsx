import { lazy, useState } from 'react'
import type { MondeId } from '../mondes/base/types'
import { Destinations } from '../mondes/Destinations'
import type { Espace } from '../modules/espaces'
import { toutOuvrir } from '../personnage/verrous'
import type { Profil } from '../stockage/db'
import { AvecChargement } from '../ui/Chargement'
import { Filet } from './Filet'
import { Menu } from './Menu'
import { useMoment } from './moment'

const charger = () => import('../appartement/Appartement')
const Appartement = lazy(charger)
/** Charge l'appartement pendant que l'enfant choisit son personnage : il s'ouvre ensuite tout de suite. */
export const preparerAppartement = () => void charger().catch(() => {})

interface Props {
  profil: Profil
  /** Les autres enfants, qui vivent aussi dans l'appartement. */
  autres: Profil[]
  onOuvrir: (espace: Espace) => void
  onChangerProfil: () => void
  onHabiller: () => void
  onAller: (id: MondeId) => void
  /** Un cadeau gagné, ou un vêtement gagné mis tout de suite. */
  onModifier: (profil: Profil) => void
}

/** Retenu jusqu'à la fermeture de l'app : inutile de réessayer la 3D à chaque retour. */
let sans3D = false

/** Chez nous : l'appartement en 3D, ou l'ancien menu si la 3D ne démarre pas. */
export function Maison({ profil, autres, onOuvrir, onChangerProfil, onHabiller, onAller, onModifier }: Props) {
  const [secours, setSecours] = useState(sans3D)
  const [sortie, setSortie] = useState(false)
  const moment = useMoment()
  if (secours) return <Menu profil={profil} onOuvrir={onOuvrir} onChangerProfil={onChangerProfil} onChoisirAvatar={onHabiller} />
  const passerAuMenu = () => {
    sans3D = true
    toutOuvrir()
    setSecours(true)
  }
  return (
    <Filet secours={passerAuMenu}>
      <AvecChargement profil={profil} fond={`ch-chez-nous ${moment}`} maison>
        <Appartement profil={profil} autres={autres} onOuvrir={onOuvrir} onHabiller={onHabiller} onSortir={() => setSortie(true)} onChangerProfil={onChangerProfil} onSecours={passerAuMenu} onModifier={onModifier} />
      </AvecChargement>
      {sortie && <Destinations onAller={onAller} onRetour={() => setSortie(false)} />}
    </Filet>
  )
}
