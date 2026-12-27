import { lazy, useState } from 'react'
import type { MondeId } from '../mondes/base/types'
import { Destinations } from '../mondes/Destinations'
import type { Profil } from '../stockage/db'
import { AvecChargement } from '../ui/Chargement'
import { Filet } from './Filet'
import { useMoment } from './moment'

const Balade = lazy(() => import('../velo/Balade'))

interface Props {
  profil: Profil
  autres: Profil[]
  onAller: (id: MondeId) => void
  onRentrer: () => void
}

/** Retenu jusqu'à la fermeture de l'app : inutile de réessayer la balade à chaque sortie. */
let sansBalade = false

/** On sort de l'appartement : Papa nous emmène à vélo. Si la 3D ne démarre pas, on choisit simplement où aller. */
export function Sortie({ profil, autres, onAller, onRentrer }: Props) {
  const [secours, setSecours] = useState(sansBalade)
  const moment = useMoment()
  if (secours) return <Destinations onAller={onAller} onRetour={onRentrer} />
  const passer = () => {
    sansBalade = true
    setSecours(true)
  }
  return (
    <Filet secours={passer}>
      <AvecChargement profil={profil} fond={`ch-chez-nous ${moment}`}>
        <Balade profil={profil} autres={autres} onAller={onAller} onRentrer={onRentrer} onSecours={passer} />
      </AvecChargement>
    </Filet>
  )
}
