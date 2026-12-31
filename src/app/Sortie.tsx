import { lazy, useState } from 'react'
import type { MondeId } from '../mondes/base/types'
import { Destinations } from '../mondes/Destinations'
import type { Profil } from '../stockage/db'
import { dejaMarche } from '../rendu/reprise'
import { AvecChargement } from '../ui/Chargement'
import { Filet } from './Filet'
import { useMoment } from './moment'
import { Train, type EnTrain } from './Train'

const Balade = lazy(() => import('../velo/Balade'))

interface Props {
  profil: Profil
  autres: Profil[]
  onAller: (id: MondeId) => void
  onRentrer: () => void
}

/** La 3D n'a jamais marché ici : retenu jusqu'à la fermeture de l'app, inutile de réessayer la balade à chaque sortie. */
let sansBalade = false

/** On sort de l'appartement : Papa nous emmène à vélo. Si la 3D ne démarre pas, on choisit simplement où aller. */
export function Sortie({ profil, autres, onAller, onRentrer }: Props) {
  const [secours, setSecours] = useState(sansBalade)
  /** La mer et la montagne sont loin : Papa pédale jusqu'à la gare, puis on prend le train. */
  const [train, setTrain] = useState<EnTrain | null>(null)
  const moment = useMoment()
  const partir = (id: MondeId) => (id === 'plage' || id === 'ski' || id === 'dieppe' ? setTrain(id) : onAller(id))
  if (train) return <Train vers={train} profils={[profil, ...autres]} moment={moment} onArriver={() => onAller(train)} onRentrer={onRentrer} />
  if (secours) return <Destinations onAller={partir} onRetour={onRentrer} />
  const passer = () => {
    sansBalade = !dejaMarche()
    setSecours(true)
  }
  return (
    <Filet secours={passer}>
      <AvecChargement profil={profil} fond={`ch-chez-nous ${moment}`}>
        <Balade profil={profil} autres={autres} onAller={partir} onRentrer={onRentrer} onSecours={passer} />
      </AvecChargement>
    </Filet>
  )
}
