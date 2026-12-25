import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Écrit la liste des sons et des dessins (medias.json). L'app s'en sert pour les
// garder sur l'appareil petit à petit, après son ouverture (voir src/ui/mediasHorsLigne.ts).
function listeMedias(): Plugin {
  return {
    name: 'liste-medias',
    generateBundle(_options, bundle) {
      const medias = Object.keys(bundle).filter((nom) => /^assets\/.*\.(mp3|svg|jpg)$/.test(nom)).sort()
      this.emitFile({ type: 'asset', fileName: 'medias.json', source: JSON.stringify(medias) })
    },
  }
}

// L'app est publiée sur GitHub Pages à l'adresse /app-enfants/
export default defineConfig({
  base: '/app-enfants/',
  plugins: [
    react(),
    listeMedias(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone-apple-v2.png'],
      workbox: {
        // La mise à jour ne contient QUE le code : elle s'installe en quelques secondes.
        // Ne pas y remettre les mp3 ni les svg (plus de 3 600 fichiers) : la nouvelle
        // version attendait qu'ils soient tous chargés, et l'iPad n'y arrivait jamais.
        // Seule exception : la vingtaine de petits dessins de l'accueil, visibles dès l'ouverture.
        globPatterns: ['**/*.{js,css,html,png}', 'assets/accueil-*.svg'],
        // Sons et dessins : gardés sur l'appareil dès leur première utilisation.
        // Leur nom change quand leur contenu change, donc la copie gardée est toujours bonne.
        runtimeCaching: [
          {
            urlPattern: /\/app-enfants\/assets\/.*\.(?:mp3|svg|jpg)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'medias', // même nom dans src/ui/mediasHorsLigne.ts
              cacheableResponse: { statuses: [200] },
              rangeRequests: true, // Safari demande les sons par morceaux
            },
          },
        ],
      },
      manifest: {
        name: 'Le monde de Chloé et Liam',
        short_name: 'Chloé & Liam',
        lang: 'fr',
        display: 'standalone',
        orientation: 'any',
        background_color: '#fff8ec',
        theme_color: '#fff8ec',
        icons: [
          { src: 'icone-192-v2.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512-v2.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
