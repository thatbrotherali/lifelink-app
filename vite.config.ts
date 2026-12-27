import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { serveMedia } from './scripts/serve-media.ts';

export default defineConfig({
  // Relative, so the built app runs from any folder on any static host.
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0') },
  plugins: [
    react(),
    serveMedia(),
    VitePWA({
      // "prompt": a new version waits until the member chooses to update.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'favicon.svg'],
      manifest: {
        name: 'LifeLink',
        short_name: 'LifeLink',
        description: 'Stay in touch, learn, enjoy and look after yourself. Ads stay in one place, away from your life.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0e2a44',
        theme_color: '#0e2a44',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cacheId: 'lifelink',
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webp,json,wasm}'],
        // Music never comes with the app. The messaging software and the maps for finding a country are large and only some members use them. They are kept when first used, below.
        globIgnores: ['sw-*.js', 'media/**', 'news/**', 'works/**', '**/messaging-*', '**/geolibrary-*', '**/regions-map-*', 'llms.txt', '**/*.wasm'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/((messaging|geolibrary|regions-map)-[^/]+|[^/]+\.wasm)$/.test(url.pathname),
            handler: 'CacheFirst',
            // File names change with their contents, so a kept copy is never out of date. Old versions make room.
            options: { cacheName: 'lifelink-messaging', expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } },
          },
        ],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        importScripts: ['sw-notifications.js', 'sw-music.js'],
      },
    }),
  ],
  // Vite would otherwise move the library away from the .wasm file it looks for beside itself.
  optimizeDeps: { exclude: ['@matrix-org/matrix-sdk-crypto-wasm'] },
  build: {
    rolldownOptions: {
      output: {
        // The name is how the service worker above tells large, seldom used parts from the rest of the app.
        chunkFileNames: ({ moduleIds }) =>
          moduleIds.some((id) => /node_modules[\\/](matrix-js-sdk|@matrix-org)[\\/]/.test(id)) ? 'assets/messaging-[name]-[hash].js'
            : moduleIds.some((id) => /country-coder/.test(id)) ? 'assets/geolibrary-[name]-[hash].js' : 'assets/[name]-[hash].js',
      },
    },
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
  },
});
