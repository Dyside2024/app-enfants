/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from 'virtual:pwa-register'
import { garderMediasHorsLigne } from './mediasHorsLigne'

// Mise à jour automatique de l'app installée sur l'écran d'accueil.
// Sur iPhone/iPad, l'app n'est presque jamais vraiment relancée : elle revient
// juste au premier plan. On vérifie donc la nouvelle version à l'ouverture ET
// à chaque retour dans l'app. Si une version est trouvée, elle s'installe et
// l'app se recharge toute seule. Les étoiles et records (IndexedDB / Dexie)
// ne sont pas touchés par la mise à jour.
// La mise à jour ne contient que le code (rapide) ; les sons et les dessins sont
// chargés ensuite, sans la retarder (mediasHorsLigne.ts).

const CLE_NOUVELLE_VERSION = 'app-nouvelle-version'
const ATTENTE_MIN_MS = 30_000 // pas plus d'une vérification toutes les 30 s

function afficherMessageNouvelleVersion() {
  const bulle = document.createElement('div')
  bulle.textContent = '✨ Nouvelle version !'
  bulle.setAttribute('role', 'status')
  Object.assign(bulle.style, {
    position: 'fixed',
    left: '50%',
    top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
    transform: 'translateX(-50%)',
    zIndex: '9999',
    padding: '10px 18px',
    borderRadius: '999px',
    background: '#4a3aa8',
    color: '#fff',
    font: '600 18px system-ui, sans-serif',
    boxShadow: '0 4px 14px rgba(0,0,0,.2)',
    pointerEvents: 'none',
    transition: 'opacity .5s',
  })
  document.body.appendChild(bulle)
  setTimeout(() => { bulle.style.opacity = '0' }, 2500)
  setTimeout(() => bulle.remove(), 3100)
}

/** Ce qu'on ne coupe pas en plein milieu : un dessin, une partie, un exercice, une histoire, le choix de son animal, une sortie, le concert, la garde-robe, un réglage. */
const OCCUPE = '.atelier, .lecteur, .parent, .jeux, .devoirs:not(.dv-classe), .an-adoption, .monde, .train, .concert, .garde-robe, .ap-mini'
/** La liste des jeux, ou l'écran « Bravo » : on peut recharger. */
const FINI = '.jx-grille, .jx-fin, .dv-fin'

/** Attend que l'enfant ait fini, ou qu'il ait quitté l'app. */
function quandFini(faire: () => void) {
  const voir = () => {
    if (document.visibilityState === 'visible' && document.querySelector(OCCUPE) && !document.querySelector(FINI)) return
    clearInterval(n)
    document.removeEventListener('visibilitychange', voir)
    faire()
  }
  const n = window.setInterval(voir, 1000)
  document.addEventListener('visibilitychange', voir)
  voir()
}

export function activerMiseAJourAuto() {
  try {
    if (sessionStorage.getItem(CLE_NOUVELLE_VERSION)) {
      sessionStorage.removeItem(CLE_NOUVELLE_VERSION)
      afficherMessageNouvelleVersion()
    }
  } catch { /* stockage indisponible : pas grave */ }

  if (!('serviceWorker' in navigator)) return

  let recharge = false
  const recharger = () => {
    if (recharge) return
    recharge = true
    quandFini(maintenant)
  }
  const maintenant = () => {
    try { sessionStorage.setItem(CLE_NOUVELLE_VERSION, '1') } catch { /* rien */ }
    window.location.reload()
  }

  // Filet de sécurité : dès qu'une nouvelle version prend la main, on recharge.
  // (Pas à la toute première installation : il n'y avait pas de version avant.)
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', recharger)
  }

  registerSW({
    immediate: true,
    onNeedReload: recharger,
    onRegisteredSW(urlSW, enregistrement) {
      if (!enregistrement) return
      let derniereVerif = 0

      const verifier = async () => {
        if (!navigator.onLine || enregistrement.installing) return
        const maintenant = Date.now()
        if (maintenant - derniereVerif < ATTENTE_MIN_MS) return
        derniereVerif = maintenant
        try {
          // On demande le fichier au serveur sans passer par le cache,
          // pour être sûr de voir la toute dernière version.
          const reponse = await fetch(urlSW, {
            cache: 'no-store',
            headers: { 'cache-control': 'no-cache' },
          })
          if (reponse.status === 200) await enregistrement.update()
        } catch { /* pas de réseau : on réessaiera plus tard */ }
      }

      verifier()
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') verifier()
      })
      window.addEventListener('pageshow', verifier)
      window.addEventListener('online', verifier)
      garderMediasHorsLigne()
    },
  })
}
