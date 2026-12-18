import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt', 'apple-touch-icon.png'],
      manifest: {
        name: 'Rovexn — Fast Shipping & Tracking',
        short_name: 'Rovexn',
        description: 'Book shipments, calculate rates, and track parcels in real time.',
        theme_color: '#071B49', // Deep Navy primary brand color
        background_color: '#071B49',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ],
        // Home-screen long-press shortcuts (huge UX win for riders/admins & customers)
        shortcuts: [
          { name: 'Track Parcel', url: '/track', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Admin Console', url: '/admin', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] }
        ]
      },
      workbox: {
        // Cache app shell & static assets; never cache Supabase auth/mutations aggressively
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/rates.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'rates-cache',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 } // 24h
            }
          }
        ]
      }
    })
  ]
});