import { useEffect, useState } from 'react'
import type { Profil } from '../stockage/db'
import { demanderStockagePersistant } from '../stockage/db'
import { chargerProfils } from '../stockage/profils'
import type { Espace } from '../modules/espaces'
import { QuiJoue } from '../profils/QuiJoue'
import { Menu } from './Menu'
import { EspaceBientot } from './EspaceBientot'

export function App() {
  const [profils, setProfils] = useState<Profil[]>([])
  const [profil, setProfil] = useState<Profil | null>(null)
  const [espace, setEspace] = useState<Espace | null>(null)

  useEffect(() => {
    chargerProfils().then(setProfils)
    demanderStockagePersistant()
  }, [])

  if (!profil) {
    return <QuiJoue profils={profils} onChoisir={setProfil} />
  }
  if (!espace) {
    return (
      <Menu
        profil={profil}
        onOuvrir={setEspace}
        onChangerProfil={() => setProfil(null)}
      />
    )
  }
  return <EspaceBientot espace={espace} onRetour={() => setEspace(null)} />
}
