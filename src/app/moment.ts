import { useEffect, useState } from 'react'

export type Moment = 'jour' | 'soir' | 'nuit'

function momentActuel(): Moment {
  const h = new Date().getHours()
  if (h >= 7 && h < 18) return 'jour'
  return h >= 18 && h < 20 ? 'soir' : 'nuit'
}

/** Le moment de la journée, d'après l'heure de l'appareil (relu au retour dans l'app). */
export function useMoment(): Moment {
  const [moment, setMoment] = useState(momentActuel)
  useEffect(() => {
    const relire = () => setMoment(momentActuel())
    const minuterie = setInterval(relire, 60_000)
    document.addEventListener('visibilitychange', relire)
    return () => {
      clearInterval(minuterie)
      document.removeEventListener('visibilitychange', relire)
    }
  }, [])
  return moment
}
