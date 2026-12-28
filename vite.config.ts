import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate', includeAssets: ['icon.svg'],
    manifest: { name: 'Chalkline', short_name: 'Chalkline', description: 'Habits, training, food, focus and posture.', theme_color: '#1D3A6B', background_color: '#E6EBF1', display: 'standalone', start_url: './', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
    // Pose files are large, so they are cached the first time Posture is opened.
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['pose/**'], runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.includes('/pose/'), handler: 'CacheFirst', options: { cacheName: 'pose' } }] },
  })],
});
