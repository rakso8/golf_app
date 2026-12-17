/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Served from GitHub Pages at https://<user>.github.io/golf_app/
  base: '/golf_app/',
  plugins: [
    react(),
    VitePWA({
      // A new version installs itself and reloads the app. Safe mid-round:
      // every tap is already saved and the address keeps your place.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Umbriago',
        short_name: 'Umbriago',
        description: 'Poängräkning för golfspelet Umbriago, 2 mot 2.',
        lang: 'sv',
        start_url: '/golf_app/',
        scope: '/golf_app/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#EDF2EE',
        theme_color: '#0F5A37',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: '/golf_app/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
