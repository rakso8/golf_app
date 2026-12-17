import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates the app icons in public/ from public/icon.svg:
//   npx pwa-assets-generator
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#0F5A37' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#0F5A37' } },
  },
  images: ['public/icon.svg'],
})
