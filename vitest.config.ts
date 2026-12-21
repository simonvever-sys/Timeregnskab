import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Vite resolves a leading slash against the project root.
    alias: { 'virtual:pwa-register': '/src/test/pwa-register.stub.ts' },
  },
  test: { environment: 'jsdom', globals: true },
});
