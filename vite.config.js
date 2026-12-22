import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'og_image.png',
        'Rovexn_lg.png',
        'Rovexn_dg.png',
        'ios/180.png',
        'android/launchericon-192x192.png',
        'android/launchericon-512x512.png',
        'screenshots/desktop-track.png',
        'screenshots/mobile-track.png',
      ],
      manifest: {
        name: 'Rovexn — Book Shipping & Parcel Tracking',
        short_name: 'Rovexn',
        description:
          'Book shipments, print waybills, manage customs holds, and follow every air, sea, and road freight scan in real time.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#071B49',
        theme_color: '#071B49',
        icons: [
          {
            src: '/android/launchericon-48x48.png',
            sizes: '48x48',
            type: 'image/png',
          },
          {
            src: '/android/launchericon-72x72.png',
            sizes: '72x72',
            type: 'image/png',
          },
          {
            src: '/android/launchericon-96x96.png',
            sizes: '96x96',
            type: 'image/png',
          },
          {
            src: '/android/launchericon-144x144.png',
            sizes: '144x144',
            type: 'image/png',
          },
          {
            src: '/android/launchericon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/android/launchericon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/android/launchericon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/ios/1024.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'any',
          },
        ],
        screenshots: [
          {
            src: '/screenshots/desktop-track.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Rovexn Hub-to-Hub Tracking & Customs Console',
          },
          {
            src: '/screenshots/mobile-track.png',
            sizes: '390x844',
            type: 'image/png',
            label: 'Rovexn Mobile Shipment Tracker',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
});
