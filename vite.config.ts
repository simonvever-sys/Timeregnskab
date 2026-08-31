import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({ strategies: 'injectManifest', srcDir: 'src', filename: 'sw.ts', registerType: 'autoUpdate', includeAssets: ['favicon.svg'], manifest: { id: '/', name: 'Timeregnskab', short_name: 'Timer', description: 'En enkel app til registrering og overblik over arbejdstimer.', theme_color: '#4f46e5', background_color: '#f8fafc', display: 'standalone', start_url: '/', scope: '/', lang: 'da', icons: [{ src: 'pwa-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' }, { src: 'pwa-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' }] } })]
});
