import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Same-origin API calls in dev: no CORS surprises, mirrors the Nginx setup in production.
    proxy: {
      '/api': { target: process.env.VITE_DEV_API_TARGET || 'https://bike-rental-backend-rst4.onrender.comhttp://localhost:8080', changeOrigin: true },
      '/uploads': { target: process.env.VITE_DEV_API_TARGET || 'https://bike-rental-backend-rst4.onrender.com', changeOrigin: true },
    },
  },
  test: { environment: 'jsdom', globals: true },
});
