import { Component, lazy, useState, type ReactNode } from 'react'
import type { Espace } from '../modules/espaces'
import type { Profil } from '../stockage/db'
import { AvecChargement } from '../ui/Chargement'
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
}

/** Une panne pendant l'affichage de la 3D ne doit jamais laisser un écran vide. */
class Filet extends Component<{ secours: () => void; children: ReactNode }, { panne: boolean }> {
  state = { panne: false }
  static getDerivedStateFromError = () => ({ panne: true })
  componentDidCatch() {
    this.props.secours()
  }
  render() {
    return this.state.panne ? null : this.props.children
  }
}

/** Retenu jusqu'à la fermeture de l'app : inutile de réessayer la 3D à chaque retour. */
let sans3D = false

/** Chez nous : l'appartement en 3D, ou l'ancien menu si la 3D ne démarre pas. */
export function Maison({ profil, autres, onOuvrir, onChangerProfil, onHabiller }: Props) {
  const [secours, setSecours] = useState(sans3D)
  const moment = useMoment()
  if (secours) return <Menu profil={profil} onOuvrir={onOuvrir} onChangerProfil={onChangerProfil} onChoisirAvatar={onHabiller} />
  const passerAuMenu = () => {
    sans3D = true
    setSecours(true)
  }
  return (
    <Filet secours={passerAuMenu}>
      <AvecChargement profil={profil} fond={`ch-chez-nous ${moment}`} maison>
        <Appartement profil={profil} autres={autres} onOuvrir={onOuvrir} onHabiller={onHabiller} onChangerProfil={onChangerProfil} onSecours={passerAuMenu} />
      </AvecChargement>
    </Filet>
  )
}
