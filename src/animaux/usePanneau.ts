import { useRef } from 'react'

/** Un toucher commencé avant l'arrivée du panneau ne compte pas : seul un toucher commencé ici (ou le clavier) agit. */
export function usePanneau() {
  const commence = useRef(false)
  return {
    commencer: () => void (commence.current = true),
    vrai: (f: () => void) => (e: React.MouseEvent) => void ((commence.current || e.detail === 0) && f()),
  }
}
