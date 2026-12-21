import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { verrouillerDefilement } from './ui/verrouDefilement'
import { afficherQuandEcranStable } from './ui/ecranStable'
import { activerMiseAJourAuto } from './ui/miseAJour'
import { activerTicBoutons } from './ui/bruitages'

verrouillerDefilement()
afficherQuandEcranStable()
activerMiseAJourAuto()
activerTicBoutons()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
