import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { suivreBande } from './ui/bandePaysage'
import { verrouillerDefilement } from './ui/verrouDefilement'
import { afficherQuandEcranStable } from './ui/ecranStable'
import { activerMiseAJourAuto } from './ui/miseAJour'
import { activerTicBoutons } from './ui/bruitages'
import { activerBoutonsRetour } from './ui/boutonRetour'
import { activerToucherSur } from './ui/toucherSur'
import { activerSynchro } from './stockage/synchro'
import { afficherEtiquetteEssai } from './stockage/essai'

verrouillerDefilement()
afficherQuandEcranStable()
suivreBande()
activerMiseAJourAuto()
activerTicBoutons()
activerBoutonsRetour()
activerToucherSur()
activerSynchro()
afficherEtiquetteEssai()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
