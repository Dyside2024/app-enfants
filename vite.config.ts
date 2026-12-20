import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// L'app est publiée sur GitHub Pages à l'adresse /app-enfants/
export default defineConfig({
  base: '/app-enfants/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      // Garde aussi les dessins des histoires pour que l'app marche sans internet.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,mp3}'] },
      manifest: {
        name: 'Le monde de Chloé et Liam',
        short_name: 'Chloé & Liam',
        lang: 'fr',
        display: 'standalone',
        orientation: 'any',
        background_color: '#fff8ec',
        theme_color: '#fff8ec',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
