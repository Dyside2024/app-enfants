import { lazy } from 'react'
import type { MondeId } from '../mondes/base/types'
import type { Profil } from '../stockage/db'
import { AvecChargement } from '../ui/Chargement'
import { Filet } from './Filet'
import { useMoment } from './moment'

const Monde = lazy(() => import('../mondes/Monde'))

interface Props {
  id: MondeId
  profil: Profil
  autres: Profil[]
  onDevoirs: () => void
  onRentrer: () => void
}

/** Un lieu dehors, en 3D. S'il ne démarre pas, on rentre à la maison. */
export function Dehors(props: Props) {
  const moment = useMoment()
  return (
    <Filet secours={props.onRentrer}>
      <AvecChargement profil={props.profil} fond={`ch-chez-nous ${moment}`}>
        <Monde {...props} onSecours={props.onRentrer} />
      </AvecChargement>
    </Filet>
  )
}
