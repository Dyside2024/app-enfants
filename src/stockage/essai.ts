/**
 * Version d'essai : la même app, publiée à part (/app-enfants/essai/) pour que le parent
 * teste une nouveauté avant de la donner aux enfants. Voir « Version d'essai » dans CLAUDE.md.
 * Elle a la même origine que la vraie app : tout ce qu'elle garde sur l'appareil doit
 * porter un autre nom, sinon elle modifierait les données des enfants.
 */
export const ESSAI = import.meta.env.MODE === 'essai'

/** Nom à utiliser pour une base, un cache ou une clé de localStorage. */
export const nomLocal = (nom: string) => (ESSAI ? `essai-${nom}` : nom)

/** Petite étiquette toujours visible, pour ne jamais confondre les deux apps. */
export function afficherEtiquetteEssai() {
  if (!ESSAI) return
  const etiquette = document.createElement('div')
  etiquette.textContent = 'ESSAI'
  Object.assign(etiquette.style, {
    position: 'fixed',
    left: '50%',
    bottom: 'calc(env(safe-area-inset-bottom, 0px) + 2px)',
    transform: 'translateX(-50%)',
    zIndex: '9998',
    padding: '1px 10px',
    borderRadius: '999px',
    background: '#d9480f',
    color: '#fff',
    font: '700 11px system-ui, sans-serif',
    opacity: '.85',
    pointerEvents: 'none',
  })
  document.body.appendChild(etiquette)
}
