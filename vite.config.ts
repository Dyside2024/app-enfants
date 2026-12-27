import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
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

// La page gardée sur l'appareil porte un nom nouveau à chaque version. Après une publication, GitHub peut
// distribuer l'ancien index.html pendant 10 minutes : l'app gardait alors cette ancienne page, dont le code
// n'existait plus en ligne, et restait blanche.
const PAGE = `page-${Date.now().toString(36)}.html`
function pageUnique(): Plugin {
  return {
    name: 'page-unique',
    writeBundle: ({ dir }) => copyFileSync(join(dir!, 'index.html'), join(dir!, PAGE)),
  }
}

const NOM = 'Le monde de Chloé et Liam'
const NOM_COURT = 'Chloé & Liam'

// La version d'essai porte un autre nom, pour ne pas la confondre avec la vraie app.
function nomEssai(): Plugin {
  return {
    name: 'nom-essai',
    transformIndexHtml: (html) =>
      html.replace(`<title>${NOM}`, `<title>ESSAI, ${NOM}`).replace(`content="${NOM_COURT}"`, 'content="Essai"'),
  }
}

// L'app est publiée sur GitHub Pages à l'adresse /app-enfants/, et la version d'essai
// (vite build --mode essai) à l'adresse /app-enfants/essai/. Voir CLAUDE.md.
export default defineConfig(({ mode }) => {
  const essai = mode === 'essai'
  return {
    base: essai ? '/app-enfants/essai/' : '/app-enfants/',
    publicDir: essai ? 'public-essai' : 'public', // mêmes noms de fichiers, icônes marquées « ESSAI »
    build: { outDir: essai ? 'dist-essai' : 'dist' },
    plugins: [
      react(),
      essai && nomEssai(),
      listeMedias(),
      pageUnique(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icone-apple-v2.png'],
        workbox: {
          navigateFallback: PAGE,
          globIgnores: ['index.html'], // remplacé par PAGE, voir plus haut
          // La vraie app ne doit pas répondre à la place de la version d'essai.
          navigateFallbackDenylist: essai ? [] : [/^\/app-enfants\/essai(\/|$)/],
          // La mise à jour ne contient QUE le code : elle s'installe en quelques secondes.
          // Ne pas y remettre les mp3 ni les svg (plus de 3 600 fichiers) : la nouvelle
          // version attendait qu'ils soient tous chargés, et l'iPad n'y arrivait jamais.
          // Seule exception : la vingtaine de petits dessins de l'accueil, visibles dès l'ouverture.
          globPatterns: ['**/*.{js,css,html,png}', 'assets/accueil-*.svg'],
          // Sons et dessins : gardés sur l'appareil dès leur première utilisation.
          // Leur nom change quand leur contenu change, donc la copie gardée est toujours bonne.
          runtimeCaching: [
            {
              urlPattern: essai ? /\/app-enfants\/essai\/assets\/.*\.(?:mp3|svg|jpg)$/ : /\/app-enfants\/assets\/.*\.(?:mp3|svg|jpg)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: essai ? 'essai-medias' : 'medias', // mêmes noms dans src/ui/mediasHorsLigne.ts
                cacheableResponse: { statuses: [200] },
                rangeRequests: true, // Safari demande les sons par morceaux
              },
            },
          ],
        },
        manifest: {
          name: essai ? `ESSAI, ${NOM}` : NOM,
          short_name: essai ? 'Essai' : NOM_COURT,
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
  }
})
