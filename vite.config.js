import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// DEV SERVER ONLY (npm run dev). Vercel/production builds ignore this block: there, vercel.json forwards /api and /uploads.
const API_TARGET = process.env.VITE_DEV_API_TARGET || 'https://bike-rental-backend-rst4.onrender.com';   // or http://localhost:8080 for a local backend

const proxyOptions = {
  target: API_TARGET,
  changeOrigin: true,
  // The deployed backend only accepts your Vercel address as a browser "Origin" and answers 403 "Invalid CORS request" to anything else
  // (including http://localhost:5173). Dropping the header makes these proxied calls look same-origin to it. Nothing here ships to production.
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': proxyOptions, '/uploads': proxyOptions },
  },
  test: { environment: 'jsdom', globals: true },
});