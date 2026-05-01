import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Inject build timestamp so every build produces a unique bundle hash,
  // ensuring browsers never serve stale cached JS after a deploy.
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  // Load env vars from repo root so frontend picks the latest .env
  envDir: '..',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:8088',
        changeOrigin: true,
      },
    },
  },
});
